param(
  [string[]]$AllowFiles,
  [switch]$Staged
)

$ErrorActionPreference = "SilentlyContinue"

$alwaysBlocked = @(
  "^\.env",
  "^data/",
  "^prisma/dev\.db$",
  "\.db$",
  "\.xlsx$",
  "^\.claude/settings\.local\.json$",
  "^package-lock\.json$"
)

$conditionallyBlocked = @(
  "^package\.json$",
  "^src/",
  "^scripts/",
  "^prisma/"
)

function Test-AlwaysBlocked {
  param([string]$File)
  $normalized = $File.Replace("\", "/")
  foreach ($pattern in $alwaysBlocked) {
    if ($normalized -match $pattern) { return $true }
  }
  return $false
}

function Test-ConditionallyBlocked {
  param([string]$File, [string[]]$Allowed)
  $normalized = $File.Replace("\", "/")
  foreach ($pattern in $conditionallyBlocked) {
    if ($normalized -match $pattern) {
      if ($Allowed -and ($Allowed | Where-Object { $_.Replace("\", "/") -eq $normalized })) {
        return $false
      }
      return $true
    }
  }
  return $false
}

if ($Staged) {
  $changedFiles = git diff --cached --name-only 2>&1
} else {
  $changedFiles = git diff --name-only 2>&1
}

Write-Output "# Safe Diff Check"
Write-Output ""

Write-Output "## Files changed"
if (-not $changedFiles) {
  Write-Output "  (none)"
} else {
  $changedFiles | ForEach-Object { Write-Output "  $_" }
}

Write-Output ""

$blocked = @()
foreach ($file in $changedFiles) {
  if (-not $file) { continue }
  if (Test-AlwaysBlocked $file) {
    $blocked += "  [BLOCKED always]  $file"
  } elseif (Test-ConditionallyBlocked $file $AllowFiles) {
    $blocked += "  [BLOCKED conditional]  $file"
  }
}

Write-Output "## Blocked files"
if ($blocked.Count -eq 0) {
  Write-Output "  (none)"
} else {
  $blocked | ForEach-Object { Write-Output $_ }
}

Write-Output ""

Write-Output "## Result"
if ($blocked.Count -eq 0) {
  Write-Output "  SAFE - no blocked files detected."
  exit 0
} else {
  Write-Output "  UNSAFE - $($blocked.Count) blocked file(s) detected. Review before proceeding."
  exit 1
}
