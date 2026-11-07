Set-Location -LiteralPath $PSScriptRoot
if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'node_modules/sharp'))) {
    npm.cmd ci --omit=dev --no-fund --no-audit
    if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed.' }
}
Write-Host 'ASTRA studio: http://127.0.0.1:4174'
Write-Host 'Press Ctrl+C to stop. This does not publish the site.'
node server/index.mjs
