param(
  [string]$Patch = ".agents/reports/patches/latest.patch",

  [Parameter(Mandatory = $true)]
  [string[]]$AllowFiles,

  [switch]$Apply
)

$ErrorActionPreference = "Stop"

$AlwaysBlocked = @(
  "^\.env",
  "^\.claude/settings",
  "^\.agents/memory/",
  "^\.agents/policy\.md$",
  "^data/",
  "\.db$",
  "\.xlsx$",
  "^package\.json$",
  "^package-lock\.json$"
)

function Test-AlwaysBlocked {
  param([string]$File)
  $n = $File.Replace("\", "/")
  foreach ($p in $AlwaysBlocked) { if ($n -match $p) { return $true } }
  return $false
}

function Get-PatchedFiles {
  param([string]$PatchContent)
  $files = @()
  foreach ($line in ($PatchContent -split "`n")) {
    if ($line -match "^\+\+\+ b/(.+)$") {
      $files += $matches[1].Trim()
    }
  }
  return $files | Select-Object -Unique
}

# ── validate patch file ────────────────────────────────────────────────────

if (-not (Test-Path -LiteralPath $Patch)) {
  throw "Patch file not found: $Patch"
}

$patchContent = Get-Content -LiteralPath $Patch -Raw -Encoding UTF8
if ([string]::IsNullOrWhiteSpace($patchContent)) {
  Write-Output "Patch file is empty - nothing to do."
  exit 0
}

$patchedFiles = Get-PatchedFiles -PatchContent $patchContent

if ($patchedFiles.Count -eq 0) {
  Write-Output "No target files detected in patch."
  exit 0
}

# ── validate files ─────────────────────────────────────────────────────────

$normalizedAllow = $AllowFiles | ForEach-Object { $_.Replace("\", "/") }

$blocked = @()
foreach ($f in $patchedFiles) {
  $n = $f.Replace("\", "/")
  if (Test-AlwaysBlocked $n) {
    $blocked += "  [ALWAYS BLOCKED]  $f"
  } elseif (-not ($normalizedAllow | Where-Object { $_ -eq $n })) {
    $blocked += "  [NOT IN AllowFiles]  $f"
  }
}

Write-Output "# Apply Agent Patch"
Write-Output ""
Write-Output "## Patch file"
Write-Output "  $Patch"
Write-Output ""
Write-Output "## Files in patch"
$patchedFiles | ForEach-Object { Write-Output "  $_" }
Write-Output ""
Write-Output "## Blocked files"
if ($blocked.Count -eq 0) {
  Write-Output "  (none)"
} else {
  $blocked | ForEach-Object { Write-Output $_ }
  Write-Output ""
  Write-Output "## Result"
  Write-Output "  BLOCKED - patch touches files not in AllowFiles or always-blocked. Aborting."
  exit 1
}

# ── git apply --check ──────────────────────────────────────────────────────

Write-Output ""
Write-Output "## Dry-run check (git apply --check)"
$checkOutput = git apply --check $Patch 2>&1
if ($LASTEXITCODE -ne 0) {
  Write-Output "  FAILED:"
  $checkOutput | ForEach-Object { Write-Output "  $_" }
  Write-Output ""
  Write-Output "## Result"
  Write-Output "  UNSAFE - patch does not apply cleanly."
  exit 1
}
Write-Output "  OK - patch applies cleanly."

# ── apply if requested ─────────────────────────────────────────────────────

if (-not $Apply) {
  Write-Output ""
  Write-Output "## Result"
  Write-Output "  DRY RUN - patch is safe. Re-run with -Apply to apply."
  exit 0
}

Write-Output ""
Write-Output "## Applying patch"
$applyOutput = git apply --whitespace=warn $Patch 2>&1
if ($LASTEXITCODE -ne 0) {
  $applyOutput | ForEach-Object { Write-Output "  $_" }
  throw "git apply failed."
}
$applyOutput | ForEach-Object { Write-Output "  $_" }
Write-Output "  OK"

# ── show result ────────────────────────────────────────────────────────────

Write-Output ""
Write-Output "## Diff"
$diffArgs = @("diff", "--") + $patchedFiles
& git @diffArgs

Write-Output ""
Write-Output "## Git status"
git status --short | ForEach-Object { Write-Output "  $_" }

Write-Output ""
Write-Output "## Result"
Write-Output "  APPLIED - review diff above, then stage and commit manually."
