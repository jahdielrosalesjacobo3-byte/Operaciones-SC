param(
  [Parameter(Mandatory = $true)]
  [string]$Task,

  [Parameter(Mandatory = $true)]
  [string[]]$Files,

  [string]$OutPatch   = ".agents/reports/patches/latest.patch",
  [string]$OutSummary = ".agents/reports/patches/latest-summary.md",
  [int]$MaxCharsPerFile = 20000
)

$ErrorActionPreference = "Stop"

$Endpoint          = "http://10.0.2.65:11434/v1/messages"
$Model             = "qwen3.6:35b"
$DebugDir          = ".agents/reports/debug"
$PatchesDir        = ".agents/reports/patches"
$PayloadDebugPath  = "$DebugDir/last-qwen-edit-payload.json"
$MetaDebugPath     = "$DebugDir/last-qwen-edit-meta.txt"
$ResponseDebugPath = "$DebugDir/last-qwen-edit-response.json"

$script:BlockedPathPatterns = @(
  ".env",
  ".env.*",
  ".git/*",
  "node_modules/*",
  ".next/*",
  "dist/*",
  "backups/*",
  "data/*",
  "prisma/dev.db",
  "*.db",
  "*.xlsx",
  "*.pen",
  ".claude/settings.local.json",
  ".claude/settings.json",
  ".agents/memory/*",
  ".agents/policy.md"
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
  $target = Resolve-ProjectPath $Path
  $sep = [System.IO.Path]::DirectorySeparatorChar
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
      if ($normalized -eq $p.Substring(0, $p.Length - 2) -or $normalized.StartsWith($prefix)) {
        return $true
      }
    } elseif ($p.StartsWith("*.")) {
      $ext = $p.Substring(1)
      if ($normalized.EndsWith($ext)) { return $true }
    } elseif ($p.Contains("*")) {
      $regexPattern = "^" + [regex]::Escape($p).Replace("\*", ".*") + "$"
      if ($normalized -match $regexPattern) { return $true }
    } else {
      if ($normalized -eq $p) { return $true }
    }
  }
  return $false
}

function Get-HttpErrorBody {
  param($ErrorRecord)
  $response = $ErrorRecord.Exception.Response
  if (-not $response) { return $null }
  try {
    $stream = $response.GetResponseStream()
    if (-not $stream) { return $null }
    $reader = New-Object System.IO.StreamReader($stream)
    return $reader.ReadToEnd()
  } catch { return $null }
}

function Get-HttpStatus {
  param($ErrorRecord)
  $response = $ErrorRecord.Exception.Response
  if (-not $response) { return "unknown" }
  try { return "$([int]$response.StatusCode) $($response.StatusDescription)" } catch { return "unknown" }
}

function Get-ResponseText {
  param($Response)
  # Prefer explicit type:text blocks (skip thinking blocks produced by extended-reasoning models)
  if ($Response.content -is [array]) {
    $textBlocks = $Response.content | Where-Object { $_.type -eq "text" -and $_.text }
    if ($textBlocks) {
      return ($textBlocks | ForEach-Object { [string]$_.text }) -join "`n"
    }
    # Fallback: any block that has a .text property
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

# ── bootstrap ──────────────────────────────────────────────────────────────

Assert-ProjectRoot

if (-not $Files -or $Files.Count -eq 0) {
  throw "-Files is required and must not be empty."
}

$resolvedOutPatch   = Assert-ReportPath $OutPatch
$resolvedOutSummary = Assert-ReportPath $OutSummary

New-Item -ItemType Directory -Force -Path $PatchesDir, $DebugDir | Out-Null

# ── validate and read files ────────────────────────────────────────────────

$repoRoot      = (Get-Location).Path
$validFiles    = @()
$skippedFiles  = @()

foreach ($f in $Files) {
  $normalized = $f.Replace("\", "/") -replace "^\./", ""

  if (Test-BlockedPath $normalized) {
    Write-Warning "Blocked path skipped: $f"
    $skippedFiles += $f
    continue
  }

  $fullPath = Resolve-ProjectPath $f
  $sep = [System.IO.Path]::DirectorySeparatorChar
  if (-not ($fullPath.StartsWith($repoRoot + $sep) -or $fullPath -eq $repoRoot)) {
    Write-Warning "Path outside repo skipped: $f"
    $skippedFiles += $f
    continue
  }

  if (-not (Test-Path -LiteralPath $fullPath)) {
    Write-Warning "File not found: $f"
    $skippedFiles += $f
    continue
  }

  $validFiles += $f
}

if ($validFiles.Count -eq 0) {
  throw "No valid files to process. All requested files were blocked, outside the repo, or not found."
}

if ($skippedFiles.Count -gt 0) {
  Write-Output "Skipped files: $($skippedFiles -join ', ')"
}

$fileSections = foreach ($f in $validFiles) {
  $raw = Get-Content -LiteralPath $f -Raw -Encoding UTF8
  $truncated = $false
  if ($raw.Length -gt $MaxCharsPerFile) {
    $raw = $raw.Substring(0, $MaxCharsPerFile)
    $truncated = $true
  }
  $note = if ($truncated) { "`n[TRUNCATED: first $MaxCharsPerFile chars only]" } else { "" }

  # Number every line so Qwen can derive exact hunk line numbers from the content
  $lines = $raw -split "`n"
  $n = 1
  $numbered = ($lines | ForEach-Object { "{0,5}: {1}" -f $n++, $_ }) -join "`n"

  "### FILE: $f$note`nLine numbers are shown as '  NNN: content'. The actual file content is everything after the ': '.`n$numbered"
}

# ── build prompt ───────────────────────────────────────────────────────────

$fileList = ($validFiles | ForEach-Object { "- $_" }) -join "`n"

$prompt = @"
Task:
$Task

Files to edit (ONLY these files — do not touch any other file):
$fileList

Return your response using EXACTLY this format — no extra text outside the markers:

---SUMMARY---
Brief description of proposed changes (2-5 lines). If no changes are needed, explain why.
---PATCH---
Unified diff in git apply format. If no changes are needed, leave this section empty.

PATCH FORMAT RULES — follow these exactly or the patch will be rejected:

1. Use standard unified diff headers:
   --- a/<filepath>
   +++ b/<filepath>

2. Each hunk must start with: @@ -OLD_LINE,OLD_COUNT +NEW_LINE,NEW_COUNT @@
   - OLD_LINE and NEW_LINE are the 1-based line numbers from the numbered file content below.
   - Do NOT invent line numbers. Derive them from the "  NNN: content" format shown in the file.
   - The line number in "  NNN: content" is the exact 1-based line number.

3. Every hunk MUST include exactly 3 unchanged context lines BEFORE the first change
   and exactly 3 unchanged context lines AFTER the last change.
   - Context lines start with a single space: " content"
   - Removed lines start with: "-content"
   - Added lines start with: "+content"
   - Do NOT include the "  NNN: " prefix in the diff lines.

4. COUNT in @@ -OLD_LINE,OLD_COUNT +NEW_LINE,NEW_COUNT @@ must equal the actual number of
   lines in that hunk section (context + removed for OLD_COUNT, context + added for NEW_COUNT).

5. The diff must be applicable with: git apply <patchfile>
   Do not use --ignore-whitespace or -C0 tricks. The patch must apply cleanly at standard context.

6. If no change is needed, leave the PATCH section completely empty.

File contents with line numbers follow. The format is "  NNN: actual_file_content".
Do NOT include "  NNN: " in the diff — use only the actual_file_content part.

$($fileSections -join "`n`n---`n`n")
"@

# ── build and validate request body ───────────────────────────────────────

$bodyObject = [ordered]@{
  model      = $Model
  max_tokens = 16000
  messages   = @(
    [ordered]@{ role = "user"; content = $prompt }
  )
}

$body = $bodyObject | ConvertTo-Json -Depth 20
$bodyBytes = (New-Object System.Text.UTF8Encoding($false)).GetBytes($body)

try {
  $null = $body | ConvertFrom-Json
} catch {
  throw "Generated request body is not valid JSON: $($_.Exception.Message)"
}

# ── write debug ────────────────────────────────────────────────────────────

Write-Utf8NoBom -Path $PayloadDebugPath -Value $body

$meta = @(
  "timestamp=$(Get-Date -Format o)"
  "endpoint=$Endpoint"
  "model=$Model"
  "task=$Task"
  "max_chars_per_file=$MaxCharsPerFile"
  "out_patch=$resolvedOutPatch"
  "out_summary=$resolvedOutSummary"
  "valid_files:"
  ($validFiles | ForEach-Object { "- $_" })
  "skipped_files:"
  ($skippedFiles | ForEach-Object { "- $_" })
) -join "`n"
Write-Utf8NoBom -Path $MetaDebugPath -Value $meta

# ── call Qwen ──────────────────────────────────────────────────────────────

try {
  $response = Invoke-RestMethod -Uri $Endpoint -Method Post -ContentType "application/json; charset=utf-8" -Body $bodyBytes
} catch {
  $status    = Get-HttpStatus $_
  $errorBody = Get-HttpErrorBody $_
  if (-not $errorBody) { $errorBody = "<no response body available>" }
  throw "Qwen/Ollama request failed. Status: $status. Body: $errorBody"
}

# ── parse response ─────────────────────────────────────────────────────────

$rawText = Get-ResponseText -Response $response
if (-not $rawText) {
  $responseJson = $response | ConvertTo-Json -Depth 30
  Write-Utf8NoBom -Path $ResponseDebugPath -Value $responseJson
  throw "Qwen response did not contain recognizable text content. Full response saved to $ResponseDebugPath"
}

$summaryMarker = "---SUMMARY---"
$patchMarker   = "---PATCH---"

$summaryIndex = $rawText.IndexOf($summaryMarker)
$patchIndex   = $rawText.IndexOf($patchMarker)

if ($summaryIndex -lt 0 -or $patchIndex -lt 0 -or $patchIndex -le $summaryIndex) {
  $responseJson = $response | ConvertTo-Json -Depth 30
  Write-Utf8NoBom -Path $ResponseDebugPath -Value $responseJson
  throw "Qwen response did not match expected format (---SUMMARY--- ... ---PATCH--- ...). Raw response saved to $ResponseDebugPath"
}

$summary = $rawText.Substring($summaryIndex + $summaryMarker.Length, $patchIndex - $summaryIndex - $summaryMarker.Length).Trim()
$patch   = $rawText.Substring($patchIndex + $patchMarker.Length).Trim()

# ── post-generation validation ─────────────────────────────────────────────

if ($patch.Length -gt 0) {
  $checkPatchPath = "$DebugDir/last-qwen-edit-check.patch"
  # git apply requires a trailing newline; Trim() may have removed it
  $patchForCheck = if ($patch.EndsWith("`n")) { $patch } else { $patch + "`n" }
  Write-Utf8NoBom -Path $checkPatchPath -Value $patchForCheck

  $checkOutput = git apply --check (Resolve-ProjectPath $checkPatchPath) 2>&1
  if ($LASTEXITCODE -ne 0) {
    $responseJson = $response | ConvertTo-Json -Depth 30
    Write-Utf8NoBom -Path $ResponseDebugPath -Value $responseJson

    $failedPatchPath   = "$PatchesDir/failed-latest.patch"
    $failedSummaryPath = "$PatchesDir/failed-latest-summary.md"
    Write-Utf8NoBom -Path $failedPatchPath   -Value $patchForCheck
    Write-Utf8NoBom -Path $failedSummaryPath -Value $summary

    Write-Output "Qwen patch failed git apply --check:"
    $checkOutput | ForEach-Object { Write-Output "  $_" }
    Write-Output ""
    Write-Output "Failed patch saved to  : $(Resolve-ProjectPath $failedPatchPath)"
    Write-Output "Failed summary saved to: $(Resolve-ProjectPath $failedSummaryPath)"
    Write-Output "Raw response saved to  : $ResponseDebugPath"
    Write-Output ""
    Write-Output "The patch was NOT written to $resolvedOutPatch."
    exit 1
  }

  # ── validate patch only touches files within -Files scope ─────────────────
  $patchedInPatch = @()
  foreach ($line in ($patchForCheck -split "`n")) {
    if ($line -match '^\+\+\+ b/(.+)$') {
      $pf = $matches[1].Trim()
      if ($pf -ne '/dev/null') { $patchedInPatch += $pf }
    }
  }
  $patchedInPatch = $patchedInPatch | Select-Object -Unique

  $normalizedAllowed = $validFiles | ForEach-Object { $_.Replace("\", "/") -replace "^\./", "" }

  $outOfScope    = @()
  $blockedInPatch = @()
  foreach ($pf in $patchedInPatch) {
    $pfNorm = $pf.Replace("\", "/") -replace "^\./", ""
    if (Test-BlockedPath $pfNorm) {
      $blockedInPatch += $pf
    } elseif (-not ($normalizedAllowed | Where-Object { $_ -eq $pfNorm })) {
      $outOfScope += $pf
    }
  }

  if ($outOfScope.Count -gt 0 -or $blockedInPatch.Count -gt 0) {
    $responseJson = $response | ConvertTo-Json -Depth 30
    Write-Utf8NoBom -Path $ResponseDebugPath -Value $responseJson

    $failedPatchPath   = "$PatchesDir/failed-latest.patch"
    $failedSummaryPath = "$PatchesDir/failed-latest-summary.md"
    Write-Utf8NoBom -Path $failedPatchPath   -Value $patchForCheck
    Write-Utf8NoBom -Path $failedSummaryPath -Value $summary

    if ($blockedInPatch.Count -gt 0) {
      Write-Output "Qwen patch touches always-blocked paths:"
      $blockedInPatch | ForEach-Object { Write-Output "  BLOCKED: $_" }
    }
    if ($outOfScope.Count -gt 0) {
      Write-Output "Qwen patch touches files outside the -Files scope:"
      $outOfScope | ForEach-Object { Write-Output "  OUT OF SCOPE: $_" }
      Write-Output "Allowed (from -Files):"
      $normalizedAllowed | ForEach-Object { Write-Output "  $_" }
    }
    Write-Output ""
    Write-Output "Failed patch saved to  : $(Resolve-ProjectPath $failedPatchPath)"
    Write-Output "Failed summary saved to: $(Resolve-ProjectPath $failedSummaryPath)"
    Write-Output "Raw response saved to  : $ResponseDebugPath"
    Write-Output ""
    Write-Output "The patch was NOT written to $resolvedOutPatch."
    exit 1
  }
}

# ── write outputs ──────────────────────────────────────────────────────────

$patchOut = if ($patch.EndsWith("`n")) { $patch } else { $patch + "`n" }
Write-Utf8NoBom -Path $OutSummary -Value $summary
Write-Utf8NoBom -Path $OutPatch   -Value $patchOut

Write-Output "Qwen edit proposal written."
Write-Output "  Summary : $resolvedOutSummary"
Write-Output "  Patch   : $resolvedOutPatch"
if ($patch.Length -eq 0) {
  Write-Output "  (patch is empty - Qwen found no changes needed)"
} else {
  Write-Output "  (patch passed git apply --check)"
}
