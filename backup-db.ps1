New-Item -ItemType Directory -Path .\backups -Force | Out-Null

Copy-Item `
  .\prisma\dev.db `
  ".\backups\dev_$(Get-Date -Format 'yyyyMMdd_HHmmss').db"

Write-Host "Backup completado."
