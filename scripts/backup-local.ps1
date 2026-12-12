$ErrorActionPreference = 'Stop'
$runtimeRoot = 'C:/sepehr/traveli/traveli-web/.local/traveli-website-runtime'
$pgControl = Join-Path $runtimeRoot 'bin/pg_ctl.exe'
$dataPath = Join-Path $runtimeRoot 'data'
$backupRoot = Join-Path $runtimeRoot ('backups/' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
if (Test-Path -LiteralPath $backupRoot) { throw 'Backup destination already exists.' }
& $pgControl status -D $dataPath
$wasRunning = $LASTEXITCODE -eq 0
if (-not $wasRunning -and $LASTEXITCODE -ne 3) { throw 'Unknown database status.' }
if ($wasRunning) {
    & $pgControl stop -D $dataPath -m fast -w
    if ($LASTEXITCODE -ne 0) { throw 'Database did not stop safely.' }
}
try {
    New-Item -ItemType Directory -Path $backupRoot | Out-Null
    Copy-Item -LiteralPath $dataPath -Destination (Join-Path $backupRoot 'data') -Recurse
    $manifest = Get-ChildItem -LiteralPath (Join-Path $backupRoot 'data') -File -Recurse | ForEach-Object {
        [pscustomobject]@{
            Path = [System.IO.Path]::GetRelativePath((Join-Path $backupRoot 'data'), $_.FullName)
            Length = $_.Length
            SHA256 = (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash
        }
    }
    $manifest | ConvertTo-Json -Depth 3 | Set-Content -LiteralPath (Join-Path $backupRoot 'manifest.json')
    [pscustomobject]@{CreatedAt=(Get-Date).ToString('o');Method='clean-shutdown-physical-copy';Source=$dataPath;FileCount=@($manifest).Count;PostgresMajor=18} |
        ConvertTo-Json | Set-Content -LiteralPath (Join-Path $backupRoot 'backup.json')
} finally {
    if ($wasRunning) {
        & $pgControl start -D $dataPath -l (Join-Path $runtimeRoot 'postgres.log') -o '-p 53987 -h 127.0.0.1' -w
        if ($LASTEXITCODE -ne 0) { throw 'Database restart failed. Inspect postgres.log.' }
    }
}
Write-Output "Backup completed: $backupRoot"
