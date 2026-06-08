param(
  [Parameter(Mandatory = $true)]
  [string]$Task,

  [string[]]$Files,

  [string]$OutFile = ".agents/reports/latest-context.md"
)

$ErrorActionPreference = "Stop"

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
  "*.pen"
)

function Resolve-ProjectPath {
  param([string]$Path)
  return [System.IO.Path]::GetFullPath((Join-Path (Get-Location) $Path))
}

function Assert-ProjectRoot {
  $required = @("package.json", ".agents/policy.md")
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

function Get-FilteredProjectTree {
  $excludeDirs  = @(".git", "node_modules", ".next", "dist", "backups", "data")
  $excludeFiles = @("*.db", "*.xlsx", "*.pen")

  if (Get-Command git -ErrorAction SilentlyContinue) {
    try {
      $files = git ls-files
      if ($LASTEXITCODE -eq 0 -and $files) {
        return $files |
          Where-Object {
            $file = $_
            -not ($excludeDirs | Where-Object { $file -eq $_ -or $file.StartsWith("$_/") -or $file.StartsWith("$_\") }) -and
            $file -ne "prisma/dev.db" -and
            -not ($excludeFiles | Where-Object { $file -like $_ })
          } |
          Sort-Object
      }
    } catch { }
  }

  Get-ChildItem -Recurse -File -Force |
    Where-Object {
      $relative = [System.IO.Path]::GetRelativePath((Get-Location), $_.FullName)
      -not ($excludeDirs | Where-Object { $relative -eq $_ -or $relative.StartsWith("$_\") -or $relative.StartsWith("$_/") }) -and
      $relative -ne "prisma\dev.db" -and
      $relative -ne "prisma/dev.db" -and
      -not ($excludeFiles | Where-Object { $_ -and $relative -like $_ })
    } |
    ForEach-Object { [System.IO.Path]::GetRelativePath((Get-Location), $_.FullName) } |
    Sort-Object
}

function Read-ContextFile {
  param([string]$Path)
  if (Test-Path -LiteralPath $Path) {
    $content = Get-Content -LiteralPath $Path -Raw -Encoding UTF8
    return "## FILE: $Path`n$content"
  }
  return $null
}

Assert-ProjectRoot
$resolvedOutFile = Assert-ReportOutFile $OutFile
New-Item -ItemType Directory -Force -Path ".agents/reports" | Out-Null

$tree = Get-FilteredProjectTree

if ($Files -and $Files.Count -gt 0) {
  $repoRoot      = (Get-Location).Path
  $resolvedFiles = @()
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

    $resolvedFiles += $f
  }

  if ($resolvedFiles.Count -eq 0) {
    throw "No valid files to include in context. All requested files were blocked, outside the repo, or not found."
  }

  if ($skippedFiles.Count -gt 0) {
    Write-Output "Skipped files: $($skippedFiles -join ', ')"
  }

  $contextFiles = $resolvedFiles | ForEach-Object { Read-ContextFile $_ } | Where-Object { $_ }
} else {
  $contextFiles = @(
    "README.md",
    "CLAUDE.md",
    ".agents/policy.md",
    ".agents/memory/project-map.md",
    ".agents/memory/context.md",
    "package.json",
    "prisma/schema.prisma"
  ) | ForEach-Object { Read-ContextFile $_ } | Where-Object { $_ }
}

$systemPrompt = "Eres Qwen, agente lector. Solo puedes analizar y resumir. No puedes modificar archivos. Genera un context pack conciso para Claude Code."

$userPrompt = @"
Task:
$Task

Expected Markdown output:
# Qwen Context Pack
## Task
## Relevant Files
## Constraints
## Risks
## Suggested Plan
## Questions or Blockers

Rules:
- Do not suggest editing memory directly.
- Do not include secrets or .env values.
- Keep the response concise and factual.

Project file tree:
$($tree -join "`n")

Context files:
$($contextFiles -join "`n`n---`n`n")
"@

$body = @{
  model      = "qwen3.6:35b"
  max_tokens = 4000
  messages   = @(
    @{ role = "system"; content = $systemPrompt },
    @{ role = "user";   content = $userPrompt }
  )
} | ConvertTo-Json -Depth 20

try {
  $response = Invoke-RestMethod -Uri "http://10.0.2.65:11434/v1/messages" -Method Post -ContentType "application/json" -Body $body
} catch {
  throw "Could not connect to Qwen/Ollama at http://10.0.2.65:11434/v1/messages. Details: $($_.Exception.Message)"
}

$markdown = if ($response.content -is [array]) {
  ($response.content | ForEach-Object {
    if ($_.text) { $_.text } elseif ($_ -is [string]) { $_ }
  }) -join "`n"
} elseif ($response.content) {
  [string]$response.content
} elseif ($response.message.content) {
  [string]$response.message.content
} else {
  throw "Qwen response did not contain recognizable Markdown content."
}

Set-Content -LiteralPath $resolvedOutFile -Encoding UTF8 -Value $markdown
Write-Output "Qwen context report written to: $resolvedOutFile"
