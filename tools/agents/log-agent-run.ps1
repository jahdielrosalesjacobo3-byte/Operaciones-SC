param(
  [Parameter(Mandatory = $true)]
  [string]$Task,

  [Parameter(Mandatory = $true)]
  [ValidateSet("qwen", "claude", "script", "human")]
  [string]$Actor,

  [Parameter(Mandatory = $true)]
  [ValidateSet("context", "patch", "apply", "validate", "memory", "manual")]
  [string]$Flow,

  [string[]]$Files = @(),

  [Parameter(Mandatory = $true)]
  [bool]$ClaudeUsed,

  [Parameter(Mandatory = $true)]
  [bool]$QwenUsed,

  [Parameter(Mandatory = $true)]
  [string]$Outcome,

  [string]$Notes = ""
)

$ErrorActionPreference = "Stop"

$MetricsDir  = ".agents/reports/metrics"
$MetricsFile = "$MetricsDir/agent-runs.jsonl"

function Assert-ProjectRoot {
  if (-not (Test-Path -LiteralPath "package.json") -or -not (Test-Path -LiteralPath ".agents/policy.md")) {
    throw "Must be run from the project root."
  }
}

function Resolve-ProjectPath {
  param([string]$Path)
  return [System.IO.Path]::GetFullPath((Join-Path (Get-Location) $Path))
}

function Write-Utf8NoBomAppend {
  param([string]$Path, [string]$Line)
  $encoding = New-Object System.Text.UTF8Encoding($false)
  $fullPath  = Resolve-ProjectPath $Path
  [System.IO.File]::AppendAllText($fullPath, $Line + "`n", $encoding)
}

Assert-ProjectRoot

New-Item -ItemType Directory -Force -Path (Resolve-ProjectPath $MetricsDir) | Out-Null

$entry = [ordered]@{
  ts         = (Get-Date -Format "o")
  task       = $Task
  actor      = $Actor
  flow       = $Flow
  files      = $Files
  claude_used = $ClaudeUsed
  qwen_used  = $QwenUsed
  outcome    = $Outcome
  notes      = $Notes
}

$line = $entry | ConvertTo-Json -Compress -Depth 5

Write-Utf8NoBomAppend -Path $MetricsFile -Line $line

Write-Output "Logged to $MetricsFile"
Write-Output $line
