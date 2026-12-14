# Shrinks a WSL distro's ext4.vhdx. Run from an elevated Windows PowerShell after closing
# every WSL terminal, VS Code WSL window and app that starts WSL. nixos/wsl/configuration.nix
# installs it at /etc; x-clean copies it to %TEMP% and prints the command to run it.
#Requires -RunAsAdministrator
param([string]$Distro = 'NixOS')
$ErrorActionPreference = 'Stop'

$reg = Get-ChildItem 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Lxss' |
  Get-ItemProperty | Where-Object DistributionName -eq $Distro
if (-not $reg) { throw "WSL distro '$Distro' not found in the registry." }
$vhdx = Join-Path $reg.BasePath 'ext4.vhdx'
$script = Join-Path $env:TEMP 'compact.txt'

function Test-Free {
  try { [IO.File]::Open($vhdx, 'Open', 'ReadWrite', 'None').Close(); $true } catch { $false }
}

$before = (Get-Item $vhdx).Length
"select vdisk file=`"$vhdx`"", 'attach vdisk readonly', 'compact vdisk', 'detach vdisk' | Set-Content $script

for ($i = 0; -not (Test-Free); $i++) {
  if ($i -ge 30) { throw "ext4.vhdx is still in use after 30 s: something keeps restarting WSL. Close it and rerun." }
  wsl --shutdown
  Start-Sleep 1
}

$out = diskpart /s $script | Out-String
$code = $LASTEXITCODE
$out
$after = (Get-Item $vhdx).Length
'{0:N1} GB -> {1:N1} GB' -f ($before / 1GB), ($after / 1GB)
if ($code -ne 0) { Write-Warning "diskpart failed (exit $code); see its output above." }
Read-Host 'Press Enter to close'
