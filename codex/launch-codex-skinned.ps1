# chat-skin-kit for Codex (Windows): start the Codex desktop app with a LOCAL-ONLY debug port, then start the skin watcher.
# Unofficial. If Codex is already running WITHOUT the port, nothing is closed unless you pass -Restart
# (the port can only be added when the app starts).
#   powershell -ExecutionPolicy Bypass -File .\launch-codex-skinned.ps1            # start / attach
#   powershell -ExecutionPolicy Bypass -File .\launch-codex-skinned.ps1 -Restart   # close a running Codex first (unsaved work is lost)
param([switch]$Restart)
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$port = (Get-Content -Raw -LiteralPath (Join-Path $here 'config.json') | ConvertFrom-Json).debugPort
if (-not $port) { $port = 9333 }

function PortUp { try { Invoke-RestMethod "http://127.0.0.1:$port/json/version" -TimeoutSec 1 | Out-Null; $true } catch { $false } }
function Get-CodexMain {
  @(Get-CimInstance Win32_Process -Filter "Name='ChatGPT.exe'" | Where-Object {
    $_.ExecutablePath -like '*\WindowsApps\OpenAI.Codex_*\app\ChatGPT.exe' -and $_.CommandLine -notmatch '--type='
  })
}

$node = (Get-Command node -ErrorAction Stop).Source
$package = Get-AppxPackage OpenAI.Codex
if (-not $package) { throw 'Codex desktop app (Microsoft Store package OpenAI.Codex) not found' }
$exe = Join-Path $package.InstallLocation 'app\ChatGPT.exe'

if ((Get-CodexMain).Count -gt 0 -and -not (PortUp)) {
  if (-not $Restart) {
    Write-Output 'Codex is running without the debug port. Close it and run this again, or pass -Restart.'
    exit 2
  }
  Get-Process ChatGPT -ErrorAction SilentlyContinue | Where-Object { $_.Path -like '*\WindowsApps\OpenAI.Codex_*\app\ChatGPT.exe' } | Stop-Process -Force
  Start-Sleep -Seconds 3
}
if (-not (PortUp)) {
  # 127.0.0.1 only: the port must never be reachable from other machines.
  Start-Process -FilePath $exe -ArgumentList "--remote-debugging-port=$port", '--remote-debugging-address=127.0.0.1' | Out-Null
}
$deadline = (Get-Date).AddSeconds(45)
while (-not (PortUp)) {
  if ((Get-Date) -ge $deadline) { throw "Debug port $port did not open within 45 s" }
  Start-Sleep -Seconds 1
}

$watching = @(Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like "*$here\inject.mjs*--watch*" })
if ($watching.Count -eq 0) {
  Start-Process -FilePath $node -ArgumentList ('"{0}"' -f (Join-Path $here 'inject.mjs')), '--watch' -WorkingDirectory $here -WindowStyle Hidden | Out-Null
  Write-Output 'Skin watcher started (checks every 5 s, stops about a minute after Codex closes).'
} else {
  Write-Output 'Skin watcher already running.'
}
