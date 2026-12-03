# 在桌面建立「靜謐星河」捷徑：以獨立視窗（無網址列、無分頁）開啟線上的 Pages 網址，並使用專案圖示。
# 指向 https 網址（而非 file://），才能定位與使用 Google 雲端備份；桌面與手機用同一個網址。
# 用法（在專案根目錄）：
#   powershell -ExecutionPolicy Bypass -File scripts\make-desktop-shortcut.ps1
# 想改成本機測試：加參數 -Url http://localhost:8000
param([string]$Url = 'https://sylvia-h.github.io/nebula-sanctuary/')
$root = Split-Path -Parent $PSScriptRoot
$ico  = Join-Path $root 'assets\icon\nebula-sanctuary.ico'

$edge = @(
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $edge) { Write-Error '找不到 Microsoft Edge'; exit 1 }

$lnk = Join-Path ([Environment]::GetFolderPath('Desktop')) '靜謐星河.lnk'
$sh  = New-Object -ComObject WScript.Shell
$s   = $sh.CreateShortcut($lnk)
$s.TargetPath   = $edge
$s.Arguments    = "--app=`"$Url`""
$s.IconLocation = $ico
$s.Description  = '靜謐星河 Nebula Sanctuary'
$s.Save()
Write-Host "已建立：$lnk（$Url）"
