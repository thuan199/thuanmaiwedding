$ErrorActionPreference = "Stop"

$source = $PSScriptRoot
$date = Get-Date -Format "yyyyMMdd-HHmmss"
$output = "D:\thuanmai-wedding-baseline-$date.zip"

Write-Host "Compressing source code..." -ForegroundColor Cyan

tar.exe -a -cf "$output" `
    --exclude="./node_modules" `
    --exclude="./.next" `
    --exclude="./.git" `
    --exclude="./.vercel" `
    --exclude="./.env" `
    --exclude="./.env.*" `
    --exclude="./coverage" `
    --exclude="./dist" `
    --exclude="./build" `
    --exclude="./public/music" `
    --exclude="./tsconfig.tsbuildinfo" `
    --exclude="*.zip" `
    --exclude="*.log" `
    -C "$source" .

if ($LASTEXITCODE -ne 0) {
    Remove-Item "$output" -ErrorAction SilentlyContinue
    throw "Backup failed."
}

$size = (Get-Item $output).Length / 1MB

Write-Host ""
Write-Host "============================" -ForegroundColor Green
Write-Host "BACKUP SUCCESS!" -ForegroundColor Green
Write-Host "============================" -ForegroundColor Green
Write-Host "File: $output"
Write-Host ("Size: {0:N2} MB" -f $size)