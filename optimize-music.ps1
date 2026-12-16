# Optional local helper; it never overwrites original files.
param(
  [string]$Source = (Join-Path $PSScriptRoot "public\music"),
  [string]$Destination = (Join-Path (Split-Path -Parent $PSScriptRoot) "thuanmai-optimized-music"),
  [ValidateSet(128,160)][int]$Bitrate = 128
)
$ErrorActionPreference = "Stop"
if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) {
  throw "Install FFmpeg and add it to PATH first. Or convert to MP3 128-160 kbps with your audio editor."
}
$sourcePath = (Resolve-Path -LiteralPath $Source).Path
$destPath = [System.IO.Path]::GetFullPath($Destination)
if ($sourcePath.TrimEnd('\','/') -eq $destPath.TrimEnd('\','/')) {
  throw "Destination must be different from the original folder."
}
New-Item -ItemType Directory -Path $destPath -Force | Out-Null
Get-ChildItem -LiteralPath $sourcePath -Filter *.mp3 -File | ForEach-Object {
  $target = Join-Path $destPath $_.Name
  if (Test-Path -LiteralPath $target) { Write-Host "SKIP: $target"; return }
  & ffmpeg -hide_banner -loglevel error -i $_.FullName -map 0:a:0 -map_metadata -1 -vn -c:a libmp3lame -b:a "${Bitrate}k" -n $target
  if ($LASTEXITCODE -ne 0) { throw "FFmpeg failed: $($_.Name)" }
  Write-Host "OK: $target"
}
Write-Host "Upload the optimized files via Admin > Nhac nen. Check playback before removing original MP3s from the repository."
