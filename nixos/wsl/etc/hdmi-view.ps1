# Shows a USB HDMI capture card (a UVC webcam, "USB Video" for MS2109 adapters) in an ffplay
# window. WSL2 has no uvcvideo driver, so it runs on Windows. nixos/wsl/configuration.nix
# installs it at /etc; run it from WSL with x-hdmi, or from PowerShell:
#   powershell -ExecutionPolicy Bypass -File \\wsl.localhost\NixOS\etc\hdmi-view.ps1
# Colour bars mean the card works but no HDMI signal arrives: wake the source computer.
param(
  [string]$Device = 'USB Video',
  [string]$Size = '1920x1080',
  [int]$Fps = 30
)
$ErrorActionPreference = 'Stop'

$ffplay = (Get-Command ffplay -ErrorAction SilentlyContinue).Source
if (-not $ffplay) { $ffplay = Join-Path $env:LOCALAPPDATA 'Microsoft\WinGet\Links\ffplay.exe' }
if (-not (Test-Path $ffplay)) { throw 'ffplay not found. Install it: winget install --id Gyan.FFmpeg -e' }
if (-not (Get-PnpDevice -FriendlyName $Device -PresentOnly -ErrorAction SilentlyContinue)) {
  throw "No '$Device' device. Plug the capture card in; list cameras: Get-PnpDevice -Class Camera -PresentOnly"
}

# MJPEG is required: raw YUYV over USB 2 manages 5 fps at 1080p. 60 fps fails to decode.
& $ffplay -hide_banner -loglevel error -window_title "HDMI: $Device" `
  -f dshow -vcodec mjpeg -video_size $Size -framerate $Fps -rtbufsize 100M -i "video=$Device"
