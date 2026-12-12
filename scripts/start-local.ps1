$ErrorActionPreference = 'Stop'
$projectRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$runtimeRoot = 'C:/sepehr/traveli/traveli-web/.local/traveli-website-runtime'
$pgControl = Join-Path $runtimeRoot 'bin/pg_ctl.exe'
$dataPath = Join-Path $runtimeRoot 'data'
& $pgControl status -D $dataPath
if ($LASTEXITCODE -eq 3) {
    & $pgControl start -D $dataPath -l (Join-Path $runtimeRoot 'postgres.log') -o '-p 53987 -h 127.0.0.1' -w
    if ($LASTEXITCODE -ne 0) { throw 'PostgreSQL startup failed. Review the runtime postgres.log.' }
} elseif ($LASTEXITCODE -ne 0) {
    throw 'Cannot determine PostgreSQL status.'
}
$listener = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
if (-not $listener) {
    Push-Location -LiteralPath $projectRoot
    try { node .local/start-protected-B-preview.mjs } finally { Pop-Location }
    if ($LASTEXITCODE -ne 0) { throw 'Website startup failed.' }
}
Write-Output 'TRAVELI official address: http://127.0.0.1:3000/fa'
