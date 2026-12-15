# Builds PixelWallpaper.exe into wallpaper\bin with the C# compiler that ships with Windows.
# The first run downloads the WebView2 SDK (Microsoft.Web.WebView2 from nuget.org) into wallpaper\lib.
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot
$ver  = '1.0.2903.40'
$lib  = Join-Path $here "lib\$ver"
$bin  = Join-Path $here 'bin'
$need = 'Microsoft.Web.WebView2.Core.dll', 'Microsoft.Web.WebView2.WinForms.dll', 'WebView2Loader.dll'

if (-not (Test-Path (Join-Path $lib 'WebView2Loader.dll'))) {
  Write-Host "Downloading the WebView2 SDK $ver"
  New-Item -ItemType Directory -Force $lib | Out-Null
  $zip = Join-Path $env:TEMP "webview2-$ver.zip"
  $out = Join-Path $env:TEMP "webview2-$ver"
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  Invoke-WebRequest "https://www.nuget.org/api/v2/package/Microsoft.Web.WebView2/$ver" -OutFile $zip -UseBasicParsing
  if (Test-Path $out) { Remove-Item -Recurse -Force $out }
  Expand-Archive $zip $out
  Copy-Item (Join-Path $out 'lib\net462\Microsoft.Web.WebView2.Core.dll') $lib
  Copy-Item (Join-Path $out 'lib\net462\Microsoft.Web.WebView2.WinForms.dll') $lib
  Copy-Item (Join-Path $out 'runtimes\win-x64\native\WebView2Loader.dll') $lib
  Remove-Item -Recurse -Force $out, $zip
}

$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
New-Item -ItemType Directory -Force $bin | Out-Null
& $csc /nologo /target:winexe /platform:x64 /optimize+ `
  "/out:$bin\PixelWallpaper.exe" "/win32manifest:$here\app.manifest" `
  /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:System.Web.Extensions.dll `
  "/r:$lib\Microsoft.Web.WebView2.Core.dll" "/r:$lib\Microsoft.Web.WebView2.WinForms.dll" `
  "$here\PixelWallpaper.cs" "$here\SnowOverlay.cs"
if ($LASTEXITCODE -ne 0) { throw 'The build failed.' }
foreach ($f in $need) { Copy-Item (Join-Path $lib $f) $bin -Force }
Write-Host "Built $bin\PixelWallpaper.exe"
