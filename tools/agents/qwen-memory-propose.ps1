param(
  [string]$ClaudeReport,

  [string]$OutFile = ".agents/reports/memory-update-proposal.md"
)

$ErrorActionPreference = "Stop"

$Endpoint = "http://10.0.2.65:11434/v1/messages"
$Model = "qwen3.6:35b"
$MaxPromptChars = 60000
$MaxFileChars = 12000
$DebugDir = ".agents/reports/debug"
$PayloadDebugPath = "$DebugDir/last-qwen-memory-payload.json"
$MetaDebugPath = "$DebugDir/last-qwen-memory-meta.txt"
$ResponseDebugPath = "$DebugDir/last-qwen-memory-response.json"

function Resolve-ProjectPath {
  param([string]$Path)
  return [System.IO.Path]::GetFullPath((Join-Path (Get-Location) $Path))
}

function Assert-ProjectRoot {
  $required = @(".agents/policy.md", ".agents/memory")
  foreach ($path in $required) {
    if (-not (Test-Path -LiteralPath $path)) {
      throw "This script must be run from the project root. Missing: $path"
    }
  }
}

function Assert-ReportOutFile {
  param([string]$Path)
  $reportsRoot = Resolve-ProjectPath ".agents/reports"
  $target = Resolve-ProjectPath $Path
  if (-not ($target.StartsWith($reportsRoot + [System.IO.Path]::DirectorySeparatorChar) -or $target -eq $reportsRoot)) {
    throw "OutFile must be inside .agents/reports/. Refusing: $Path"
  }
  return $target
}

function Get-LatestClaudeReport {
  $report = Get-ChildItem -LiteralPath ".agents/reports/claude" -Filter "*.md" -File -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -ne "SKIPPED-latest.md" } |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1
  if ($report) {
    return $report.FullName
  }
  return $null
}

function Read-PrioritizedFile {
  param(
    [string]$Label,
    [string]$Path
  )

  if (-not $Path -or -not (Test-Path -LiteralPath $Path)) {
    return $null
  }

  $content = Get-Content -LiteralPath $Path -Raw
  $wasTruncated = $false
  if ($content.Length -gt $MaxFileChars) {
    $content = $content.Substring(0, $MaxFileChars)
    $wasTruncated = $true
  }

  $note = if ($wasTruncated) { "`n[TRUNCATED: included first $MaxFileChars characters only]" } else { "" }
  [pscustomobject]@{
    Label = $Label
    Path = $Path
    Length = $content.Length
    Truncated = $wasTruncated
    Text = "## FILE: $Label`nPath: $Path$note`n$content"
  }
}

function Add-SectionWithinLimit {
  param(
    [System.Collections.Generic.List[string]]$Sections,
    [pscustomobject]$FileInfo,
    [ref]$CurrentLength
  )

  if (-not $FileInfo) {
    return
  }

  $separator = "`n`n---`n`n"
  $remaining = $MaxPromptChars - $CurrentLength.Value - $separator.Length
  if ($remaining -le 0) {
    $Sections.Add("## FILE: $($FileInfo.Label)`nPath: $($FileInfo.Path)`n[OMITTED: combined prompt exceeded $MaxPromptChars characters]") | Out-Null
    return
  }

  $text = $FileInfo.Text
  if ($text.Length -gt $remaining) {
    $text = $text.Substring(0, [Math]::Max(0, $remaining))
    $text += "`n[TRUNCATED: combined prompt exceeded $MaxPromptChars characters]"
  }

  $Sections.Add($text) | Out-Null
  $CurrentLength.Value += $text.Length + $separator.Length
}

function Get-HttpErrorBody {
  param($ErrorRecord)

  $response = $ErrorRecord.Exception.Response
  if (-not $response) {
    return $null
  }

  try {
    $stream = $response.GetResponseStream()
    if (-not $stream) {
      return $null
    }
    $reader = New-Object System.IO.StreamReader($stream)
    return $reader.ReadToEnd()
  } catch {
    return $null
  }
}

function Get-HttpStatus {
  param($ErrorRecord)

  $response = $ErrorRecord.Exception.Response
  if (-not $response) {
    return "unknown"
  }

  try {
    return "$([int]$response.StatusCode) $($response.StatusDescription)"
  } catch {
    return "unknown"
  }
}

function Get-ResponseMarkdown {
  param($Response)

  if ($Response.content -is [array] -and $Response.content.Count -gt 0 -and $Response.content[0].text) {
    return [string]$Response.content[0].text
  }

  if ($Response.content -is [array]) {
    $parts = $Response.content | ForEach-Object {
      if ($_.text) { $_.text } elseif ($_ -is [string]) { $_ }
    }
    $joined = ($parts | Where-Object { $_ }) -join "`n"
    if ($joined) {
      return $joined
    }
  }

  if ($Response.content -and $Response.content -is [string]) {
    return [string]$Response.content
  }

  if ($Response.message -and $Response.message.content) {
    return [string]$Response.message.content
  }

  return $null
}

function Write-Utf8NoBomFile {
  param(
    [string]$Path,
    [string]$Value
  )

  $encoding = New-Object System.Text.UTF8Encoding($false)
  [System.IO.File]::WriteAllText((Resolve-ProjectPath $Path), $Value, $encoding)
}

Assert-ProjectRoot
$resolvedOutFile = Assert-ReportOutFile $OutFile
New-Item -ItemType Directory -Force -Path ".agents/reports", $DebugDir | Out-Null

if (-not $ClaudeReport) {
  $ClaudeReport = Get-LatestClaudeReport
}

$priorityFiles = @(
  @{ Label = "Policy"; Path = ".agents/policy.md" },
  @{ Label = "Latest Claude Report"; Path = $ClaudeReport },
  @{ Label = "Latest Context"; Path = ".agents/reports/latest-context.md" },
  @{ Label = "Project Map"; Path = ".agents/memory/project-map.md" },
  @{ Label = "Context Memory"; Path = ".agents/memory/context.md" },
  @{ Label = "Decisions Memory"; Path = ".agents/memory/decisions.md" },
  @{ Label = "Tasks Memory"; Path = ".agents/memory/tasks.md" },
  @{ Label = "Change Log Memory"; Path = ".agents/memory/change-log.md" },
  @{ Label = "Qwen Notes Memory"; Path = ".agents/memory/qwen-notes.md" }
)

$readFiles = New-Object System.Collections.Generic.List[string]
$sections = New-Object System.Collections.Generic.List[string]
$currentLength = 0

foreach ($item in $priorityFiles) {
  $fileInfo = Read-PrioritizedFile -Label $item.Label -Path $item.Path
  if ($fileInfo) {
    $readFiles.Add($fileInfo.Path) | Out-Null
    Add-SectionWithinLimit -Sections $sections -FileInfo $fileInfo -CurrentLength ([ref]$currentLength)
  }
}

$prompt = @"
Eres Qwen, archivista. Propón actualizaciones de memoria, pero no edites memoria final. Solo devuelve una propuesta.

Expected Markdown output:
# Memory Update Proposal
## Files Proposed
## Proposed Updates
## Rationale
## Warnings

Rules:
- Do not modify `.agents/memory/*.md`.
- Do not include secrets or .env values.
- Do not mark tasks as done unless the Claude report confirms completion.
- Keep the proposal concise and factual.
- Prefer summaries over transcripts.

Prioritized context follows. Some files may be truncated; if so, treat the visible content as partial.

$($sections -join "`n`n---`n`n")
"@

if ($prompt.Length -gt $MaxPromptChars) {
  $prompt = $prompt.Substring(0, $MaxPromptChars) + "`n[TRUNCATED: total prompt limited to $MaxPromptChars characters]"
}

$bodyObject = [ordered]@{
  model = $Model
  max_tokens = 4096
  messages = @(
    [ordered]@{
      role = "user"
      content = $prompt
    }
  )
}

$body = $bodyObject | ConvertTo-Json -Depth 20
$bodyBytes = (New-Object System.Text.UTF8Encoding($false)).GetBytes($body)

try {
  $null = $body | ConvertFrom-Json
} catch {
  throw "Generated request body is not valid JSON: $($_.Exception.Message)"
}

Write-Utf8NoBomFile -Path $PayloadDebugPath -Value $body

$meta = @(
  "timestamp=$(Get-Date -Format o)"
  "endpoint=$Endpoint"
  "model=$Model"
  "prompt_length=$($prompt.Length)"
  "max_prompt_chars=$MaxPromptChars"
  "max_file_chars=$MaxFileChars"
  "out_file=$resolvedOutFile"
  "files_read:"
  ($readFiles | ForEach-Object { "- $_" })
) -join "`n"
Write-Utf8NoBomFile -Path $MetaDebugPath -Value $meta

try {
  $response = Invoke-RestMethod -Uri $Endpoint -Method Post -ContentType "application/json; charset=utf-8" -Body $bodyBytes
} catch {
  $status = Get-HttpStatus $_
  $errorBody = Get-HttpErrorBody $_
  if (-not $errorBody) {
    $errorBody = "<no response body available>"
  }
  throw "Qwen/Ollama request failed. Status: $status. Body: $errorBody"
}

$responseJson = $response | ConvertTo-Json -Depth 30
$markdown = Get-ResponseMarkdown -Response $response
if (-not $markdown) {
  Write-Utf8NoBomFile -Path $ResponseDebugPath -Value $responseJson
  throw "Qwen response did not contain recognizable Markdown content. Full response saved to $ResponseDebugPath"
}

[System.IO.File]::WriteAllText($resolvedOutFile, $markdown, (New-Object System.Text.UTF8Encoding($false)))
Write-Output "Qwen memory proposal written to: $resolvedOutFile"
