param(
  [Parameter(Mandatory = $true)]
  [string]$Task,

  [Parameter(Mandatory = $true)]
  [string[]]$Files,

  [string]$OutJson = ".agents/reports/patches/latest-edit.json",
  [int]$MaxCharsPerFile = 20000
)

$ErrorActionPreference = "Stop"

$Endpoint          = "http://10.0.2.65:11434/v1/messages"
$Model             = "qwen3.6:35b"
$DebugDir          = ".agents/reports/debug"
$PatchesDir        = ".agents/reports/patches"
$PayloadDebugPath  = "$DebugDir/last-qwen-edit-json-payload.json"
$MetaDebugPath     = "$DebugDir/last-qwen-edit-json-meta.txt"
$ResponseDebugPath = "$DebugDir/last-qwen-edit-json-response.json"

$script:BlockedPathPatterns = @(
  ".env", ".env.*", ".git/*", "node_modules/*", ".next/*", "dist/*",
  "backups/*", "data/*", "prisma/dev.db", "*.db", "*.xlsx", "*.pen",
  ".claude/settings.local.json", ".claude/settings.json",
  ".agents/memory/*", ".agents/policy.md"
)

# ── helpers ────────────────────────────────────────────────────────────────

function Resolve-ProjectPath {
  param([string]$Path)
  return [System.IO.Path]::GetFullPath((Join-Path (Get-Location) $Path))
}

function Assert-ProjectRoot {
  $required = @("package.json", ".agents/policy.md")
  foreach ($path in $required) {
    if (-not (Test-Path -LiteralPath $path)) {
      throw "Must be run from the project root. Missing: $path"
    }
  }
}

function Assert-ReportPath {
  param([string]$Path)
  $reportsRoot = Resolve-ProjectPath ".agents/reports"
  $target      = Resolve-ProjectPath $Path
  $sep         = [System.IO.Path]::DirectorySeparatorChar
  if (-not ($target.StartsWith($reportsRoot + $sep) -or $target -eq $reportsRoot)) {
    throw "Output path must be inside .agents/reports/. Refusing: $Path"
  }
  return $target
}

function Test-BlockedPath {
  param([string]$RelativePath)
  $normalized = $RelativePath.Replace("\", "/") -replace "^\./", ""
  foreach ($pattern in $script:BlockedPathPatterns) {
    $p = $pattern.Replace("\", "/")
    if ($p.EndsWith("/*")) {
      $prefix = $p.Substring(0, $p.Length - 2) + "/"
      if ($normalized -eq $p.Substring(0, $p.Length - 2) -or $normalized.StartsWith($prefix)) { return $true }
    } elseif ($p.StartsWith("*.")) {
      if ($normalized.EndsWith($p.Substring(1))) { return $true }
    } elseif ($p.Contains("*")) {
      if ($normalized -match ("^" + [regex]::Escape($p).Replace("\*", ".*") + "$")) { return $true }
    } else {
      if ($normalized -eq $p) { return $true }
    }
  }
  return $false
}

function Get-HttpErrorBody {
  param($ErrorRecord)
  $resp = $ErrorRecord.Exception.Response
  if (-not $resp) { return $null }
  try { $reader = New-Object System.IO.StreamReader($resp.GetResponseStream()); return $reader.ReadToEnd() } catch { return $null }
}

function Get-HttpStatus {
  param($ErrorRecord)
  $resp = $ErrorRecord.Exception.Response
  if (-not $resp) { return "unknown" }
  try { return "$([int]$resp.StatusCode) $($resp.StatusDescription)" } catch { return "unknown" }
}

function Get-ResponseText {
  param($Response)
  if ($Response.content -is [array]) {
    $textBlocks = $Response.content | Where-Object { $_.type -eq "text" -and $_.text }
    if ($textBlocks) { return ($textBlocks | ForEach-Object { [string]$_.text }) -join "`n" }
    $parts = $Response.content | ForEach-Object { if ($_.text) { $_.text } elseif ($_ -is [string]) { $_ } }
    $joined = ($parts | Where-Object { $_ }) -join "`n"
    if ($joined) { return $joined }
  }
  if ($Response.content -and $Response.content -is [string]) { return [string]$Response.content }
  if ($Response.message -and $Response.message.content) { return [string]$Response.message.content }
  return $null
}

function Write-Utf8NoBom {
  param([string]$Path, [string]$Value)
  $encoding = New-Object System.Text.UTF8Encoding($false)
  [System.IO.File]::WriteAllText((Resolve-ProjectPath $Path), $Value, $encoding)
}

function Get-JsonFromText {
  param([string]$Text)
  try { return $Text.Trim() | ConvertFrom-Json } catch {}
  $cleaned = $Text -replace '(?s)```+json\s*', '' -replace '(?s)```+\s*', ''
  try { return $cleaned.Trim() | ConvertFrom-Json } catch {}
  $start = $cleaned.IndexOf('{')
  $end   = $cleaned.LastIndexOf('}')
  if ($start -ge 0 -and $end -gt $start) {
    try { return $cleaned.Substring($start, $end - $start + 1) | ConvertFrom-Json } catch {}
  }
  return $null
}

# ── bootstrap ──────────────────────────────────────────────────────────────

Assert-ProjectRoot

if (-not $Files -or $Files.Count -eq 0) {
  throw "-Files is required and must not be empty."
}

$resolvedOutJson = Assert-ReportPath $OutJson
New-Item -ItemType Directory -Force -Path $PatchesDir, $DebugDir | Out-Null

# ── validate and read files ────────────────────────────────────────────────

$repoRoot     = (Get-Location).Path
$validFiles   = @()
$skippedFiles = @()

foreach ($f in $Files) {
  $normalized = $f.Replace("\", "/") -replace "^\./", ""
  if (Test-BlockedPath $normalized) {
    Write-Warning "Blocked path skipped: $f"; $skippedFiles += $f; continue
  }
  $fullPath = Resolve-ProjectPath $f
  $sep = [System.IO.Path]::DirectorySeparatorChar
  if (-not ($fullPath.StartsWith($repoRoot + $sep) -or $fullPath -eq $repoRoot)) {
    Write-Warning "Path outside repo skipped: $f"; $skippedFiles += $f; continue
  }
  if (-not (Test-Path -LiteralPath $fullPath)) {
    Write-Warning "File not found: $f"; $skippedFiles += $f; continue
  }
  $validFiles += $f
}

if ($validFiles.Count -eq 0) {
  throw "No valid files to process. All requested files were blocked, outside the repo, or not found."
}

if ($skippedFiles.Count -gt 0) { Write-Output "Skipped files: $($skippedFiles -join ', ')" }

$fileSections = foreach ($f in $validFiles) {
  $raw = Get-Content -LiteralPath $f -Raw -Encoding UTF8
  $truncated = $false
  if ($raw.Length -gt $MaxCharsPerFile) { $raw = $raw.Substring(0, $MaxCharsPerFile); $truncated = $true }
  $note  = if ($truncated) { "`n[TRUNCATED: first $MaxCharsPerFile chars only]" } else { "" }
  $lines = $raw -split "`n"
  $n = 1
  $numbered = ($lines | ForEach-Object { "{0,5}: {1}" -f $n++, $_ }) -join "`n"
  "### FILE: $f$note`nLine numbers shown as '  NNN: content'. Actual content is everything after ': '.`n$numbered"
}

# ── build prompt ───────────────────────────────────────────────────────────

$fileList = ($validFiles | ForEach-Object { "- $_" }) -join "`n"

$prompt = @"
Task:
$Task

Files to edit (ONLY these files):
$fileList

Return ONLY a valid JSON object. No markdown. No code blocks. No text before or after the JSON.

Required format:
{
  "summary": "Brief description of proposed changes (1-3 sentences)",
  "edits": [
    {"file": "relative/path/to/file", "find": "exact text to find", "replace": "exact replacement text"}
  ]
}

Rules:
- "file" must be one of the files listed above.
- "find" must be an exact substring of the file content, including all whitespace.
- Each "find" value must appear exactly once in the file.
- If no changes are needed, return "edits": [].
- Do NOT invent content. Only edit existing text.
- Encode newlines inside "find" and "replace" as \n in the JSON string.

File contents with line numbers follow. The format is "  NNN: actual_file_content".

$($fileSections -join "`n`n---`n`n")
"@

# ── call Qwen ──────────────────────────────────────────────────────────────

$bodyObject = [ordered]@{
  model      = $Model
  max_tokens = 16000
  messages   = @([ordered]@{ role = "user"; content = $prompt })
}
$body      = $bodyObject | ConvertTo-Json -Depth 20
$bodyBytes = (New-Object System.Text.UTF8Encoding($false)).GetBytes($body)

Write-Utf8NoBom -Path $PayloadDebugPath -Value $body
Write-Utf8NoBom -Path $MetaDebugPath -Value (
  @("timestamp=$(Get-Date -Format o)", "endpoint=$Endpoint", "model=$Model", "task=$Task",
    "valid_files:", ($validFiles | ForEach-Object { "- $_" }),
    "skipped_files:", ($skippedFiles | ForEach-Object { "- $_" })) -join "`n"
)

try {
  $response = Invoke-RestMethod -Uri $Endpoint -Method Post -ContentType "application/json; charset=utf-8" -Body $bodyBytes
} catch {
  throw "Qwen/Ollama request failed. Status: $(Get-HttpStatus $_). Body: $(Get-HttpErrorBody $_)"
}

# ── parse response ─────────────────────────────────────────────────────────

$rawText = Get-ResponseText -Response $response
if (-not $rawText) {
  Write-Utf8NoBom -Path $ResponseDebugPath -Value ($response | ConvertTo-Json -Depth 30)
  throw "Qwen response did not contain recognizable text. Full response saved to $ResponseDebugPath"
}

$parsed = Get-JsonFromText -Text $rawText
if (-not $parsed) {
  Write-Utf8NoBom -Path $ResponseDebugPath -Value ($response | ConvertTo-Json -Depth 30)
  Write-Utf8NoBom -Path "$PatchesDir/failed-latest-edit-raw.txt" -Value $rawText
  Write-Output "Qwen response could not be parsed as JSON."
  Write-Output "  Raw response  : $ResponseDebugPath"
  Write-Output "  Raw text dump : $PatchesDir/failed-latest-edit-raw.txt"
  exit 1
}

if (-not $parsed.PSObject.Properties['summary'] -or -not $parsed.PSObject.Properties['edits']) {
  Write-Utf8NoBom -Path $ResponseDebugPath -Value ($response | ConvertTo-Json -Depth 30)
  Write-Output "JSON response missing required fields 'summary' or 'edits'."
  Write-Output "  Raw response: $ResponseDebugPath"
  exit 1
}

# ── write output ───────────────────────────────────────────────────────────

$outContent = $parsed | ConvertTo-Json -Depth 10
Write-Utf8NoBom -Path $OutJson -Value $outContent

Write-Output "Qwen edit JSON written."
Write-Output "  Output : $resolvedOutJson"
Write-Output "  Summary: $($parsed.summary)"
Write-Output "  Edits  : $(@($parsed.edits).Count)"
