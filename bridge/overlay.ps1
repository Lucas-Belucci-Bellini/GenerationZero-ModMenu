param([switch]$Teste,[switch]$Abrir)
. "$PSScriptRoot\instalacao.ps1"
$dir = Join-Path $PSScriptRoot '..\build'
$v = '1.0.4443.33'
$web = Join-Path $dir "webview-$v"
if (![Environment]::Is64BitProcess) { throw 'Use PowerShell de 64 bits' }
if (!(Test-Path "$web\lib\net462\Microsoft.Web.WebView2.WinForms.dll")) {
    New-Item -ItemType Directory -Force $dir | Out-Null
    $zip=Join-Path $dir 'w.zip'
    $hash='A570CB0767DB31C525040C4F889AA32CEDBD71FF92D5FC2E0E98B85F9530D44B'
    if (!(Test-Path $zip) -or (Get-FileHash $zip).Hash -ne $hash) {
        Invoke-WebRequest -UseBasicParsing "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$v/microsoft.web.webview2.$v.nupkg" -OutFile $zip
    }
    if ((Get-FileHash $zip).Hash -ne $hash) { throw 'Pacote WebView2 divergente' }
    Expand-Archive -LiteralPath $zip -DestinationPath $web -Force
}
$env:PATH=(Resolve-Path "$web\runtimes\win-x64\native").Path + ';' + $env:PATH
$refs = @('System.Windows.Forms','System.Drawing','System','System.Core')
foreach($tipo in 'Core','WinForms') {
    $dll = (Resolve-Path "$web\lib\net462\Microsoft.Web.WebView2.$tipo.dll").Path
    [void][Reflection.Assembly]::LoadFrom($dll)
    $refs += $dll
}
Add-Type -Path "$PSScriptRoot\Overlay.cs" -ReferencedAssemblies $refs
if ($Teste) { [GZOverlay]::Testar(); return }
[GZOverlay]::Pagina = (Resolve-Path "$PSScriptRoot\..\ui\index.html").Path
[GZOverlay]::Inicio = $Abrir.IsPresent
[GZOverlay]::Executar($exe)
