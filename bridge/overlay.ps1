param([switch]$Teste)
. "$PSScriptRoot\instalacao.ps1"
Add-Type -Path "$PSScriptRoot\Overlay.cs" -ReferencedAssemblies System.Windows.Forms,System.Drawing,System
if ($Teste) { [GZOverlay]::Testar(); return }
[GZOverlay]::Executar($exe)
