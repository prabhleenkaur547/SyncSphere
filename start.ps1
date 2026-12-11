$PSScriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$env:Path = "$PSScriptRoot\.tools\node;" + $env:Path
Set-Location "$PSScriptRoot\server"
Write-Host "=======================================================" -ForegroundColor Cyan
Write-Host "  SyncSphere Real-Time Collaborative Workspace" -ForegroundColor Green
Write-Host "  Opening at: http://localhost:4000" -ForegroundColor Yellow
Write-Host "=======================================================" -ForegroundColor Cyan
node src\server.js
