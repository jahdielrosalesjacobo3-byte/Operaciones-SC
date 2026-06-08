param(
  [Parameter(Mandatory = $true)]
  [string]$Task,

  [Parameter(Mandatory = $true)]
  [string[]]$Files,

  [switch]$Apply,
  [switch]$UseLatest
)

$ErrorActionPreference = "Stop"

$ScriptDir    = Split-Path -Parent $MyInvocation.MyCommand.Path
$ManifestPath = ".agents/reports/patches/latest-agent-auto.json"
$LatestJsonPath  = ".agents/reports/patches/latest-edit.json"
$LatestPatchPath = ".agents/reports/patches/latest.patch"

function Assert-ProjectRoot {
  if (-not (Test-Path -LiteralPath "package.json") -or -not (Test-Path -LiteralPath ".agents/policy.md")) {
    throw "Must be run from the project root."
  }
}

function Assert-NoMemoryFiles {
  param([string[]]$Paths)
  foreach ($f in $Paths) {
    $normalized = $f.Replace("\", "/") -replace "^\./", ""
    if ($normalized -match "^\.?agents/memory/") {
      throw "agent-auto does not support .agents/memory/** files. Use qwen-memory-propose.ps1 instead."
    }
  }
}

function Resolve-ProjectPath {
  param([string]$Path)
  return [System.IO.Path]::GetFullPath((Join-Path (Get-Location) $Path))
}

function Write-Manifest {
  param([string]$Task, [string[]]$Files, [string]$Method, [string]$Artifact, [bool]$Empty)
  $obj = [ordered]@{
    task         = $Task
    files        = $Files
    method       = $Method
    artifact     = $Artifact
    validated_at = (Get-Date -Format "o")
    empty        = $Empty
  }
  $json     = $obj | ConvertTo-Json -Depth 5
  $encoding = New-Object System.Text.UTF8Encoding($false)
  [System.IO.File]::WriteAllText((Resolve-ProjectPath $ManifestPath), $json, $encoding)
  Write-Output "  Manifest written: $ManifestPath"
}

Assert-ProjectRoot

if ($Files.Count -eq 0) {
  Write-Error "-Files must not be empty."
  exit 1
}

Assert-NoMemoryFiles $Files

New-Item -ItemType Directory -Force -Path ".agents/reports/patches" | Out-Null

$escapedTask = $Task -replace "'", "''"
$filesArg    = $Files | ForEach-Object { "'$_'" }
$filesArgStr = $filesArg -join ","

$method  = $null
$applied = $false

# ── USE-LATEST BRANCH (no Qwen calls) ─────────────────────────────────────

if ($UseLatest) {
  Write-Output ""
  Write-Output "==> [use-latest] reading manifest..."

  if (-not (Test-Path -LiteralPath $ManifestPath)) {
    Write-Output "  ERROR: No manifest found at $ManifestPath"
    Write-Output "  Run agent-auto without -UseLatest first to generate and validate an artifact."
    & "$ScriptDir\log-agent-run.ps1" `
      -Task $Task -Actor qwen -Flow apply -Files $Files `
      -ClaudeUsed $false -QwenUsed $false `
      -Outcome "edit_failed" -Notes "-UseLatest: manifest not found"
    exit 1
  }

  $manifest     = Get-Content -LiteralPath $ManifestPath -Raw -Encoding UTF8 | ConvertFrom-Json
  $method       = $manifest.method
  $artifactPath = $manifest.artifact
  $isEmpty      = $manifest.empty

  Write-Output "  Method      : $method"
  Write-Output "  Artifact    : $artifactPath"
  Write-Output "  Validated at: $($manifest.validated_at)"
  Write-Output "  Empty       : $isEmpty"

  # ── noop if artifact was empty ────────────────────────────────────────────

  if ($isEmpty) {
    Write-Output ""
    Write-Output "  Nothing to apply — previous run produced an empty artifact."
    & "$ScriptDir\log-agent-run.ps1" `
      -Task $Task -Actor qwen -Flow apply -Files $Files `
      -ClaudeUsed $false -QwenUsed $false `
      -Outcome "patch_noop_from_latest" `
      -Notes "-UseLatest: artifact was empty (no changes needed)"
    Write-Output ""
    Write-Output "## agent-auto summary"
    Write-Output "  files        : $($Files -join ', ')"
    Write-Output "  method       : $method (from latest)"
    Write-Output "  artifact     : $artifactPath"
    Write-Output "  applied      : false (noop)"
    Write-Output "  metric logged: true"
    exit 0
  }

  # ── dry-run ───────────────────────────────────────────────────────────────

  Write-Output ""
  Write-Output "==> [use-latest dry-run] validating $method artifact..."

  if ($method -eq "json") {
    $dryOutput = & powershell.exe -NoProfile -Command `
      "& '$ScriptDir\apply-agent-edit-json.ps1' -Json '$artifactPath' -AllowFiles $filesArgStr" 2>&1
  } else {
    $dryOutput = & powershell.exe -NoProfile -Command `
      "& '$ScriptDir\apply-agent-patch.ps1' -Patch '$artifactPath' -AllowFiles $filesArgStr" 2>&1
  }
  $dryCode = $LASTEXITCODE
  $dryOutput | ForEach-Object { Write-Output "  $_" }
  Write-Output "  exit code: $dryCode"

  if ($dryCode -ne 0) {
    Write-Output ""
    Write-Output "  Dry-run failed."
    & "$ScriptDir\log-agent-run.ps1" `
      -Task $Task -Actor qwen -Flow apply -Files $Files `
      -ClaudeUsed $false -QwenUsed $false `
      -Outcome "${method}_validation_failed_from_latest" `
      -Notes "-UseLatest dry-run failed (exit $dryCode)"
    exit 1
  }

  # ── apply or stop ─────────────────────────────────────────────────────────

  if (-not $Apply) {
    & "$ScriptDir\log-agent-run.ps1" `
      -Task $Task -Actor qwen -Flow apply -Files $Files `
      -ClaudeUsed $false -QwenUsed $false `
      -Outcome "${method}_validated_from_latest" `
      -Notes "-UseLatest dry-run passed; -Apply not provided"
  } else {
    Write-Output ""
    Write-Output "==> [use-latest apply] applying $method artifact..."

    if ($method -eq "json") {
      $applyOutput = & powershell.exe -NoProfile -Command `
        "& '$ScriptDir\apply-agent-edit-json.ps1' -Json '$artifactPath' -AllowFiles $filesArgStr -Apply" 2>&1
    } else {
      $applyOutput = & powershell.exe -NoProfile -Command `
        "& '$ScriptDir\apply-agent-patch.ps1' -Patch '$artifactPath' -AllowFiles $filesArgStr -Apply" 2>&1
    }
    $applyCode = $LASTEXITCODE
    $applyOutput | ForEach-Object { Write-Output "  $_" }
    Write-Output "  exit code: $applyCode"

    if ($applyCode -ne 0) {
      & "$ScriptDir\log-agent-run.ps1" `
        -Task $Task -Actor qwen -Flow apply -Files $Files `
        -ClaudeUsed $false -QwenUsed $false `
        -Outcome "${method}_apply_failed_from_latest" `
        -Notes "-UseLatest apply failed (exit $applyCode)"
      exit 1
    }

    $applied = $true
    & "$ScriptDir\log-agent-run.ps1" `
      -Task $Task -Actor qwen -Flow apply -Files $Files `
      -ClaudeUsed $false -QwenUsed $false `
      -Outcome "${method}_applied_from_latest" `
      -Notes "-UseLatest applied $method artifact without calling Qwen"
  }

  Write-Output ""
  Write-Output "## agent-auto summary"
  Write-Output "  files        : $($Files -join ', ')"
  Write-Output "  method       : $method (from latest)"
  Write-Output "  artifact     : $artifactPath"
  Write-Output "  applied      : $($applied.ToString().ToLower())"
  Write-Output "  metric logged: true"
  exit 0
}

# ── PATCH FLOW ─────────────────────────────────────────────────────────────

Write-Output ""
Write-Output "==> [patch 1/2] qwen-edit-propose: generating patch..."
& powershell.exe -NoProfile -Command "& '$ScriptDir\qwen-edit-propose.ps1' -Task '$escapedTask' -Files $filesArgStr"
$proposeExitCode = $LASTEXITCODE

if ($proposeExitCode -ne 0) {
  Write-Output ""
  Write-Output "  Patch generation failed. Checking evidence..."
  $failedPatch   = ".agents/reports/patches/failed-latest.patch"
  $failedSummary = ".agents/reports/patches/failed-latest-summary.md"
  $debugResponse = ".agents/reports/debug/last-qwen-edit-response.json"
  if (Test-Path -LiteralPath $failedPatch)   { Write-Output "  Failed patch  : $failedPatch" }
  if (Test-Path -LiteralPath $failedSummary) { Write-Output "  Failed summary: $failedSummary" }
  if (Test-Path -LiteralPath $debugResponse) { Write-Output "  Debug response: $debugResponse" }
  Write-Output ""
  Write-Output "  Trying JSON fallback..."
} else {
  Write-Output ""
  Write-Output "==> [patch 2/2] apply-agent-patch: dry-run..."
  & powershell.exe -NoProfile -Command "& '$ScriptDir\apply-agent-patch.ps1' -AllowFiles $filesArgStr"
  if ($LASTEXITCODE -eq 0) {
    $method = "patch"
    $patchContent = if (Test-Path -LiteralPath $LatestPatchPath) {
      Get-Content -LiteralPath $LatestPatchPath -Raw -Encoding UTF8
    } else { "" }
    $isEmpty = [string]::IsNullOrWhiteSpace($patchContent)
    Write-Manifest -Task $Task -Files $Files -Method "patch" -Artifact $LatestPatchPath -Empty $isEmpty
  } else {
    Write-Output ""
    Write-Output "  Patch dry-run failed."
    & "$ScriptDir\log-agent-run.ps1" `
      -Task $Task -Actor qwen -Flow patch -Files $Files `
      -ClaudeUsed $false -QwenUsed $true `
      -Outcome "patch_validation_failed" `
      -Notes "apply-agent-patch dry-run failed after successful propose"
    exit 1
  }
}

# ── JSON FALLBACK (only if patch propose failed) ───────────────────────────

if ($proposeExitCode -ne 0) {
  Write-Output ""
  Write-Output "==> [json 1/2] qwen-edit-json: generating edits..."
  & powershell.exe -NoProfile -Command "& '$ScriptDir\qwen-edit-json.ps1' -Task '$escapedTask' -Files $filesArgStr"
  if ($LASTEXITCODE -ne 0) {
    Write-Output ""
    Write-Output "  JSON generation failed. Both methods failed."
    $debugJson = ".agents/reports/debug/last-qwen-edit-json-response.json"
    if (Test-Path -LiteralPath $debugJson) { Write-Output "  Debug response: $debugJson" }
    & "$ScriptDir\log-agent-run.ps1" `
      -Task $Task -Actor qwen -Flow patch -Files $Files `
      -ClaudeUsed $false -QwenUsed $true `
      -Outcome "edit_failed" `
      -Notes "both qwen-edit-propose and qwen-edit-json failed"
    exit 1
  }

  Write-Output ""
  Write-Output "==> [json 2/2] apply-agent-edit-json: dry-run..."
  & powershell.exe -NoProfile -Command "& '$ScriptDir\apply-agent-edit-json.ps1' -AllowFiles $filesArgStr"
  if ($LASTEXITCODE -ne 0) {
    Write-Output ""
    Write-Output "  JSON dry-run failed."
    & "$ScriptDir\log-agent-run.ps1" `
      -Task $Task -Actor qwen -Flow patch -Files $Files `
      -ClaudeUsed $false -QwenUsed $true `
      -Outcome "edit_failed" `
      -Notes "qwen-edit-propose failed; qwen-edit-json validation failed"
    exit 1
  }

  $method = "json"
  $jsonParsed = Get-Content -LiteralPath $LatestJsonPath -Raw -Encoding UTF8 | ConvertFrom-Json
  $isEmpty    = (@($jsonParsed.edits).Count -eq 0)
  Write-Manifest -Task $Task -Files $Files -Method "json" -Artifact $LatestJsonPath -Empty $isEmpty
}

# ── APPLY OR STOP ──────────────────────────────────────────────────────────

if (-not $Apply) {
  $outcome = if ($method -eq "patch") { "patch_validated" } else { "json_validated" }
  & "$ScriptDir\log-agent-run.ps1" `
    -Task $Task -Actor qwen -Flow patch -Files $Files `
    -ClaudeUsed $false -QwenUsed $true `
    -Outcome $outcome `
    -Notes "dry-run passed via $method; use -UseLatest -Apply to apply without re-calling Qwen"
} else {
  if ($method -eq "patch") {
    Write-Output ""
    Write-Output "==> [apply] apply-agent-patch: applying..."
    & powershell.exe -NoProfile -Command "& '$ScriptDir\apply-agent-patch.ps1' -AllowFiles $filesArgStr -Apply"
    if ($LASTEXITCODE -ne 0) {
      & "$ScriptDir\log-agent-run.ps1" `
        -Task $Task -Actor qwen -Flow patch -Files $Files `
        -ClaudeUsed $false -QwenUsed $true `
        -Outcome "patch_apply_failed" -Notes "apply-agent-patch -Apply failed"
      exit 1
    }
  } else {
    Write-Output ""
    Write-Output "==> [apply] apply-agent-edit-json: applying..."
    & powershell.exe -NoProfile -Command "& '$ScriptDir\apply-agent-edit-json.ps1' -AllowFiles $filesArgStr -Apply"
    if ($LASTEXITCODE -ne 0) {
      & "$ScriptDir\log-agent-run.ps1" `
        -Task $Task -Actor qwen -Flow patch -Files $Files `
        -ClaudeUsed $false -QwenUsed $true `
        -Outcome "json_apply_failed" -Notes "apply-agent-edit-json -Apply failed"
      exit 1
    }
  }

  $applied = $true
  $outcome = if ($method -eq "patch") { "patch_applied" } else { "json_applied" }
  & "$ScriptDir\log-agent-run.ps1" `
    -Task $Task -Actor qwen -Flow patch -Files $Files `
    -ClaudeUsed $false -QwenUsed $true `
    -Outcome $outcome -Notes "agent-auto full flow via $method"
}

# ── Summary ────────────────────────────────────────────────────────────────

$artifactPath = if ($method -eq "patch") { $LatestPatchPath } else { $LatestJsonPath }

Write-Output ""
Write-Output "## agent-auto summary"
Write-Output "  files        : $($Files -join ', ')"
Write-Output "  method       : $method"
Write-Output "  artifact     : $artifactPath"
Write-Output "  applied      : $($applied.ToString().ToLower())"
Write-Output "  metric logged: true"
