param(
  [string]$Version = "1.0.0.0",
  [string]$OutputPath = "dist-msix\RetroCut_x64.msix"
)

$ErrorActionPreference = "Stop"

Write-Host "==> Building RetroCut frontend + Tauri release binary..." -ForegroundColor Cyan
npm ci
npm run tauri build -- --no-bundle

$exePath = "src-tauri\target\release\retrocut.exe"
if (-not (Test-Path $exePath)) {
  throw "Release binary not found at $exePath"
}

$staging = "dist-msix\staging"
if (Test-Path $staging) { Remove-Item -Recurse -Force $staging }
New-Item -ItemType Directory -Path "$staging\Assets" -Force | Out-Null

Copy-Item $exePath "$staging\retrocut.exe"
Copy-Item "packaging\msix\AppxManifest.xml" "$staging\AppxManifest.xml"

# Copy MSIX Visual Assets generated from RetroCut icon
$tiles = @(
  "StoreLogo.png",
  "Square44x44Logo.png",
  "Square71x71Logo.png",
  "Square150x150Logo.png",
  "Square310x310Logo.png",
  "Wide310x150Logo.png"
)
foreach ($tile in $tiles) {
  Copy-Item "src-tauri\icons\$tile" "$staging\Assets\$tile"
}

# Stamp version
$manifest = Get-Content "$staging\AppxManifest.xml" -Raw
$manifest = $manifest -replace 'Version="[^"]+"', "Version=`"$Version`""
Set-Content "$staging\AppxManifest.xml" $manifest -Encoding UTF8

# Locate MakeAppx.exe from Windows 10/11 SDK
$makeAppx = Get-ChildItem "C:\Program Files (x86)\Windows Kits\10\bin" -Recurse -Filter "makeappx.exe" -ErrorAction SilentlyContinue |
  Where-Object { $_.FullName -like "*\x64\*" } |
  Sort-Object FullName -Descending |
  Select-Object -First 1

if (-not $makeAppx) {
  throw "Windows SDK MakeAppx.exe not found. Install the Windows 10/11 SDK."
}

New-Item -ItemType Directory -Path (Split-Path $OutputPath) -Force | Out-Null
Write-Host "==> Packing MSIX using $($makeAppx.FullName)..." -ForegroundColor Cyan
& $makeAppx.FullName pack /d $staging /p $OutputPath /o

Write-Host "==> MSIX ready for Partner Center / WACK: $OutputPath" -ForegroundColor Green
