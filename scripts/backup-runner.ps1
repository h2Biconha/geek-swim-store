$ErrorActionPreference = 'Stop'
$taskWorkspace = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $taskWorkspace
$taskBackupLog = Join-Path $taskWorkspace '.store\backup.log'
& (Get-Command node.exe).Source (Join-Path $PSScriptRoot 'backup-store.mjs') *>> $taskBackupLog
if ($LASTEXITCODE -ne 0) { throw 'O backup falhou. Consulte .store\backup.log.' }
