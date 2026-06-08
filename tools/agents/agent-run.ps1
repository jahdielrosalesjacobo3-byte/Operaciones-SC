param(
  [Parameter(Mandatory = $true)]
  [string]$Task,

  [switch]$SkipClaude,

  [switch]$NoValidation
)

$ErrorActionPreference = "Stop"

function Assert-ProjectRoot {
  $required = @(
    "tools/agents/qwen-context.ps1",
    "tools/agents/qwen-memory-propose.ps1",
    ".agents/policy.md",
    ".agents/memory/project-map.md",
    ".agents/reports"
  )

  foreach ($path in $required) {
    if (-not (Test-Path -LiteralPath $path)) {
      throw "This script must be run from the project root. Missing: $path"
    }
  }
}

function Clear-ClaudeProxyEnvironment {
  $names = @(
    "ANTHROPIC_BASE_URL",
    "ANTHROPIC_API_KEY",
    "ANTHROPIC_AUTH_TOKEN",
    "ANTHROPIC_MODEL",
    "ANTHROPIC_DEFAULT_OPUS_MODEL",
    "ANTHROPIC_DEFAULT_SONNET_MODEL",
    "ANTHROPIC_DEFAULT_HAIKU_MODEL"
  )

  foreach ($name in $names) {
    Remove-Item -LiteralPath "Env:$name" -ErrorAction SilentlyContinue
  }
}

function New-TaskSlug {
  param([string]$Text)
  $slug = $Text.ToLowerInvariant()
  $slug = $slug -replace "[^a-z0-9]+", "-"
  $slug = $slug.Trim("-")
  if ($slug.Length -gt 48) {
    $slug = $slug.Substring(0, 48).Trim("-")
  }
  if (-not $slug) {
    $slug = "task"
  }
  return $slug
}

function Write-SkippedClaudeReport {
  param([string]$TaskText)

  $path = ".agents/reports/claude/SKIPPED-latest.md"
  $content = @"
# Claude Run Skipped

## Task
$TaskText

## Reason
`-SkipClaude` was provided. Claude Code was not executed and no functional files were modified by the orchestrator.

## Next Step
Review `.agents/reports/latest-context.md` and `.agents/reports/memory-update-proposal.md`.
"@

  Set-Content -LiteralPath $path -Encoding UTF8 -Value $content
  return (Resolve-Path -LiteralPath $path).Path
}

function Invoke-QwenContext {
  param([string]$TaskText)
  & ".\tools\agents\qwen-context.ps1" -Task $TaskText
  if ($LASTEXITCODE -ne 0) {
    throw "qwen-context.ps1 failed with exit code $LASTEXITCODE."
  }
}

function Invoke-QwenMemoryProposal {
  & ".\tools\agents\qwen-memory-propose.ps1"
  if ($LASTEXITCODE -ne 0) {
    throw "qwen-memory-propose.ps1 failed with exit code $LASTEXITCODE."
  }
}

function Invoke-ClaudeCode {
  param([string]$TaskText)

  if (-not (Get-Command claude -ErrorAction SilentlyContinue)) {
    throw "The 'claude' command was not found. Install or expose Claude Code CLI before running without -SkipClaude."
  }

  $settingsPath = Join-Path $HOME ".claude\settings-opus.json"
  if (-not (Test-Path -LiteralPath $settingsPath)) {
    throw "Claude Opus settings file not found: $settingsPath"
  }

  Clear-ClaudeProxyEnvironment

  $context = Get-Content -LiteralPath ".agents/reports/latest-context.md" -Raw
  $policy = Get-Content -LiteralPath ".agents/policy.md" -Raw
  $date = Get-Date -Format "yyyy-MM-dd"
  $slug = New-TaskSlug $TaskText
  $reportPath = ".agents/reports/claude/$date-$slug.md"

  $prompt = @"
You are Claude Code using real Anthropic Claude, not Qwen/Ollama.

Do not set or rely on ANTHROPIC_BASE_URL, ANTHROPIC_MODEL, or settings-qwen.
Use the provided Opus settings file from the command invocation.

ROLE: This is a report-only handshake run. Read the context, analyze the task, then write the report. Do NOT apply functional changes to project files.

Task:
$TaskText

Qwen context pack:
$context

Agent policy:
$policy

Requirements:
- Respect all denylist and safety boundaries in `.agents/policy.md`.
- You may use Read and Write only.
- Do not use Bash. Do not execute commands.
- Write ONLY to `.agents/reports/claude/`. Do not write to any other path.
- Do not modify functional code, `.agents/memory/**`, `.claude/**`, `.env*`, package files, config files, Prisma files, data files, scripts, or src.
- Create a report at:
  $reportPath
- The report must include: task summary, analysis, risks, suggested next steps, suggested memory updates, and any blockers.
- If functional changes are needed, describe them as "Suggested edits" in the report — do not apply them.
"@

  claude -p $prompt --settings $settingsPath --allowedTools "Read,Write"
  if ($LASTEXITCODE -ne 0) {
    throw "Claude Code failed with exit code $LASTEXITCODE."
  }
}

Assert-ProjectRoot

Write-Output "Step 1: generating Qwen context..."
Invoke-QwenContext -TaskText $Task

if ($SkipClaude) {
  Write-Output "Step 2: skipping Claude Code because -SkipClaude was provided..."
  $skippedReport = Write-SkippedClaudeReport -TaskText $Task
  Write-Output "Skipped Claude report written to: $skippedReport"
  Write-Output "Step 3: generating Qwen memory proposal..."
  Invoke-QwenMemoryProposal
} else {
  Write-Output "Step 2: running Claude Code (report-only handshake — no functional edits)..."
  Invoke-ClaudeCode -TaskText $Task
  Write-Output "Step 3: generating Qwen memory proposal..."
  Invoke-QwenMemoryProposal
}

if (-not $NoValidation) {
  Write-Output ""
  Write-Output "Suggested safe validation commands:"
  Write-Output "npx tsc --noEmit --incremental false"
  Write-Output "npm run db:status"
}

Write-Output ""
Write-Output "Done. Memory was not applied automatically."
