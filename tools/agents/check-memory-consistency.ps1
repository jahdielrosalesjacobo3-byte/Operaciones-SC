param()

$ErrorActionPreference = "SilentlyContinue"

Write-Output "# Memory Consistency Check"
Write-Output ""

# Recent commits
Write-Output "## Recent commits"
$recentCommits = git log --oneline -5 2>&1
if ($recentCommits) {
  $recentCommits | ForEach-Object { Write-Output "  $_" }
} else {
  Write-Output "  (no commits found)"
}
Write-Output ""

$issues = @()

# Extract short hashes from recent commits (7+ chars)
$commitHashes = @()
if ($recentCommits) {
  foreach ($line in $recentCommits) {
    if ($line -match "^([0-9a-f]{7,})") {
      $commitHashes += $matches[1]
    }
  }
}

# Read memory files
$tasksPath    = ".agents/memory/tasks.md"
$changelogPath = ".agents/memory/change-log.md"

function Find-OrphanCommits {
  param([string]$Content, [string]$SourceFile)
  $hashPattern = [regex]"[0-9a-f]{7,40}"
  $matches = $hashPattern.Matches($Content)
  foreach ($m in $matches) {
    $hash = $m.Value
    $inRecent = $commitHashes | Where-Object { $_.StartsWith($hash) -or $hash.StartsWith($_) }
    if (-not $inRecent) {
      $verified = git cat-file -e "$hash^{commit}" 2>&1
      if ($LASTEXITCODE -ne 0) {
        $script:issues += "  [WARN]  $SourceFile references commit $hash which was not found in git."
      }
    }
  }
}

function Find-PendingWithCommit {
  param([string]$Content)
  $lines = $Content -split "`n"
  $inPending = $false
  foreach ($line in $lines) {
    if ($line -match "^##\s+Pending") { $inPending = $true }
    elseif ($line -match "^##\s+") { $inPending = $false }
    if ($inPending -and $line -match "[0-9a-f]{7,}") {
      $script:issues += "  [WARN]  tasks.md has a 'Pending' entry that references a commit hash. Consider marking it Done if the commit confirms completion."
    }
  }
}

Write-Output "## Potential issues"

if (Test-Path -LiteralPath $tasksPath) {
  $tasksContent = Get-Content -LiteralPath $tasksPath -Raw
  Find-OrphanCommits $tasksContent $tasksPath
  Find-PendingWithCommit $tasksContent
} else {
  $issues += "  [INFO]  $tasksPath not found - skipping."
}

if (Test-Path -LiteralPath $changelogPath) {
  $changelogContent = Get-Content -LiteralPath $changelogPath -Raw
  Find-OrphanCommits $changelogContent $changelogPath
} else {
  $issues += "  [INFO]  $changelogPath not found - skipping."
}

if ($issues.Count -eq 0) {
  Write-Output "  (none detected)"
} else {
  $issues | ForEach-Object { Write-Output $_ }
}

Write-Output ""
Write-Output "## Result"
$warns = $issues | Where-Object { $_ -match "\[WARN\]" }
if ($warns.Count -eq 0) {
  Write-Output "  OK - no consistency issues detected."
} else {
  Write-Output "  REVIEW - $($warns.Count) potential issue(s) found. Check warnings above."
}
