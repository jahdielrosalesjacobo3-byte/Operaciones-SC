param(
  [string]$Json = ".agents/reports/patches/latest-edit.json",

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

function Resolve-ProjectPath {
  param([string]$Path)
  return [System.IO.Path]::GetFullPath((Join-Path (Get-Location) $Path))
}

function Assert-ProjectRoot {
  if (-not (Test-Path -LiteralPath "package.json") -or -not (Test-Path -LiteralPath ".agents/policy.md")) {
    throw "Must be run from the project root."
  }
}

function Test-AlwaysBlocked {
  param([string]$File)
  $n = $File.Replace("\", "/") -replace "^\./", ""
  foreach ($p in $AlwaysBlocked) { if ($n -match $p) { return $true } }
  return $false
}

function Get-LineNumber {
  param([string]$Content, [int]$Index)
  return ($Content.Substring(0, $Index) -split "`n").Count
}

function Find-InText {
  param([string]$Haystack, [string]$Needle)
  $count = 0
  $first = -1
  if ($Needle.Length -eq 0) {
    return [PSCustomObject]@{ Count = 0; FirstIndex = -1 }
  }
  $pos = 0
  $idx = $Haystack.IndexOf($Needle, $pos)
  while ($idx -ge 0) {
    if ($first -lt 0) { $first = $idx }
    $count++
    $pos = $idx + $Needle.Length
    $idx = $Haystack.IndexOf($Needle, $pos)
  }
  return [PSCustomObject]@{ Count = $count; FirstIndex = $first }
}

function Get-Preview {
  param([string]$Text, [int]$MaxLen = 60)
  $s = $Text -replace "`r`n", '\n' -replace "`n", '\n'
  if ($s.Length -gt $MaxLen) { return $s.Substring(0, $MaxLen) + '...' }
  return $s
}

Assert-ProjectRoot

# ── load JSON ──────────────────────────────────────────────────────────────

$jsonFullPath = Resolve-ProjectPath $Json
if (-not (Test-Path -LiteralPath $jsonFullPath)) {
  throw "JSON file not found: $Json"
}

$parsed = Get-Content -LiteralPath $jsonFullPath -Raw -Encoding UTF8 | ConvertFrom-Json

if (-not $parsed.PSObject.Properties['edits']) {
  throw "JSON missing required field 'edits'."
}

$edits = @($parsed.edits)

Write-Output "# Apply Agent Edit JSON"
Write-Output ""
Write-Output "## JSON file"
Write-Output "  $Json"
Write-Output ""
Write-Output "## Summary"
Write-Output "  $($parsed.summary)"
Write-Output ""
Write-Output "## Edits ($($edits.Count))"

# ── validate each edit ─────────────────────────────────────────────────────

$normalizedAllow = $AllowFiles | ForEach-Object { $_.Replace("\", "/") -replace "^\./", "" }
$editErrors      = @()
$validEdits      = @()

$i = 0
foreach ($edit in $edits) {
  $i++
  $file    = $edit.file
  $find    = $edit.find
  $replace = $edit.replace
  $norm    = $file.Replace("\", "/") -replace "^\./", ""

  Write-Output ""
  Write-Output "  [$i] $file"

  if (Test-AlwaysBlocked $norm) {
    Write-Output "    STATUS: BLOCKED (always-blocked path)"
    $editErrors += "[$i] $file : always-blocked"
    continue
  }

  $inAllow = $normalizedAllow | Where-Object { $_ -eq $norm }
  if (-not $inAllow) {
    Write-Output "    STATUS: BLOCKED (not in -AllowFiles)"
    $editErrors += "[$i] $file : not in -AllowFiles"
    continue
  }

  $fullPath = Resolve-ProjectPath $file
  if (-not (Test-Path -LiteralPath $fullPath)) {
    Write-Output "    STATUS: FILE NOT FOUND"
    $editErrors += "[$i] $file : file not found"
    continue
  }

  $content   = Get-Content -LiteralPath $fullPath -Raw -Encoding UTF8
  $contentLF = $content.Replace("`r`n", "`n")
  $findLF    = $find.Replace("`r`n", "`n")
  $result    = Find-InText -Haystack $contentLF -Needle $findLF

  if ($result.Count -eq 0) {
    Write-Output "    STATUS: find text NOT FOUND"
    Write-Output "    find   : $(Get-Preview $find)"
    $editErrors += "[$i] $file : find text not found"
    continue
  }

  if ($result.Count -gt 1) {
    Write-Output "    STATUS: AMBIGUOUS ($($result.Count) occurrences - must be exactly 1)"
    $editErrors += "[$i] $file : find text found $($result.Count) times"
    continue
  }

  $lineNum = Get-LineNumber -Content $contentLF -Index $result.FirstIndex
  Write-Output "    STATUS: OK  (line ~$lineNum, 1 occurrence)"
  Write-Output "    find   : $(Get-Preview $find)"
  Write-Output "    replace: $(Get-Preview $replace)"
  $validEdits += $edit
}

Write-Output ""

# ── abort if any validation error ─────────────────────────────────────────

if ($editErrors.Count -gt 0) {
  Write-Output "## Errors"
  $editErrors | ForEach-Object { Write-Output "  $_" }
  Write-Output ""
  Write-Output "## Result"
  Write-Output "  FAILED - resolve issues above before applying."
  exit 1
}

if (-not $Apply) {
  Write-Output "## Result"
  Write-Output "  DRY RUN - all edits valid. Re-run with -Apply to apply."
  exit 0
}

# ── apply edits ────────────────────────────────────────────────────────────

Write-Output "## Applying"
$encoding    = New-Object System.Text.UTF8Encoding($false)
$editedFiles = @()

foreach ($edit in $validEdits) {
  $fullPath   = Resolve-ProjectPath $edit.file
  $content    = Get-Content -LiteralPath $fullPath -Raw -Encoding UTF8
  $contentLF  = $content.Replace("`r`n", "`n")
  $findLF     = $edit.find.Replace("`r`n", "`n")
  $replaceLF  = $edit.replace.Replace("`r`n", "`n")
  $newContent = $contentLF.Replace($findLF, $replaceLF)
  [System.IO.File]::WriteAllText($fullPath, $newContent, $encoding)
  Write-Output "  Applied: $($edit.file)"
  $editedFiles += $edit.file
}

# ── show diff ──────────────────────────────────────────────────────────────

Write-Output ""
Write-Output "## Diff"
$uniqueFiles = $editedFiles | Select-Object -Unique
$diffArgs    = @("diff", "--") + $uniqueFiles
$diffOutput  = & git @diffArgs 2>$null
if ($diffOutput) {
  $diffOutput | ForEach-Object { Write-Output "  $_" }
} else {
  Write-Output "  (no diff)"
}

Write-Output ""
Write-Output "## Result"
Write-Output "  APPLIED - $($editedFiles.Count) edit(s). Review diff above, then stage and commit manually."
