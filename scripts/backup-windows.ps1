# Καθημερινό backup από τον υπολογιστή (μέχρι να στηθεί ο server). Τρέχει το scripts/backup-db.sh
# με Git Bash και γράφει log δίπλα στα αντίγραφα (%USERPROFILE%\frontistirio-backups).
$app = Split-Path -Parent $PSScriptRoot
$dir = Join-Path $env:USERPROFILE "frontistirio-backups"
New-Item -ItemType Directory -Force $dir | Out-Null

$env:PATH = "C:\Program Files\PostgreSQL\18\bin;$env:PATH"
$env:BACKUP_DIR = $dir -replace '\\', '/'
$env:RETENTION_DAYS = "30"

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$bash = "C:\Program Files\Git\bin\bash.exe"
$script = ($app -replace '\\', '/') + "/scripts/backup-db.sh"
& $bash $script 2>&1 | ForEach-Object { "$_" } | Out-File -Append -Encoding utf8 (Join-Path $dir "backup.log")
exit $LASTEXITCODE
