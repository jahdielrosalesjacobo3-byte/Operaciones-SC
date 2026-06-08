param()

$ErrorActionPreference = "SilentlyContinue"

$requiredFiles = @(
  ".agents/policy.md",
  ".claude/skills/qwen-plan/SKILL.md",
  ".claude/skills/agent-router/SKILL.md",
  "tools/agents/qwen-context.ps1",
  "tools/agents/qwen-memory-propose.ps1"
)

$requiredDirs = @(
  ".agents/memory"
)

Write-Output "# Agent State Check"
Write-Output ""

# Required files
Write-Output "## Required files"
$allPresent = $true
foreach ($f in $requiredFiles) {
  if (Test-Path -LiteralPath $f) {
    Write-Output "  [OK]  $f"
  } else {
    Write-Output "  [MISSING]  $f"
    $allPresent = $false
  }
}
foreach ($d in $requiredDirs) {
  if (Test-Path -LiteralPath $d -PathType Container) {
    Write-Output "  [OK]  $d/"
  } else {
    Write-Output "  [MISSING]  $d/"
    $allPresent = $false
  }
}

Write-Output ""

# Git status
Write-Output "## Git status"
$gitStatus = git status --short 2>&1
if ($gitStatus) {
  $gitStatus | ForEach-Object { Write-Output "  $_" }
} else {
  Write-Output "  (clean)"
}

Write-Output ""

# Warnings
Write-Output "## Warnings"
$warnings = @()

$settingsLocal = ".claude/settings.local.json"
$gitStatusLines = git status --short 2>&1
if ($gitStatusLines -match [regex]::Escape($settingsLocal)) {
  $warnings += "  [WARN]  $settingsLocal is modified locally. Do not stage or commit."
}

$reportsStaged = git diff --cached --name-only 2>&1 | Where-Object { $_ -match "^\.agents/reports/" }
if ($reportsStaged) {
  $warnings += "  [WARN]  Runtime report files are staged:"
  foreach ($r in $reportsStaged) {
    $warnings += "          $r"
  }
}

if ($warnings.Count -eq 0) {
  Write-Output "  (none)"
} else {
  $warnings | ForEach-Object { Write-Output $_ }
}

Write-Output ""

# Result
Write-Output "## Result"
if ($allPresent -and $warnings.Count -eq 0) {
  Write-Output "  OK - ecosystem files present, no warnings."
} elseif (-not $allPresent) {
  Write-Output "  INCOMPLETE - one or more required files are missing."
} else {
  Write-Output "  OK with warnings - review warnings above before proceeding."
}
