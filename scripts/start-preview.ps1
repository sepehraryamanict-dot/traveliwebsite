# Local disposable preview only. Does not modify production data.
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
if (Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue) {
    Write-Host 'Port 3000 is already in use; no duplicate server started.'
    exit 1
}
$previewBin = Join-Path ([System.IO.Path]::GetTempPath()) 'traveli-pg-native-18.4/bin'
if (-not $env:TRAVELI_TEST_POSTGRES_BIN -and (Test-Path -LiteralPath (Join-Path $previewBin 'initdb.exe'))) {
    $env:TRAVELI_TEST_POSTGRES_BIN = $previewBin
}
New-Item -ItemType Directory -Path '.local' -Force | Out-Null
$previewNode = (Get-Command node -ErrorAction Stop).Source
$env:TRAVELI_DESTINATION_PREVIEW='1'
$previewProcess = Start-Process -FilePath $previewNode -ArgumentList @('node_modules/tsx/dist/cli.mjs', 'scripts/dev-local.ts') -WorkingDirectory (Get-Location).Path -WindowStyle Hidden -RedirectStandardOutput '.local/preview.stdout.log' -RedirectStandardError '.local/preview.stderr.log' -PassThru
Write-Host "Preview starting (PID $($previewProcess.Id)): http://127.0.0.1:3000/fa"
Write-Host 'Read .local/preview.stdout.log for Ready; .local/preview.stderr.log for failures.'
