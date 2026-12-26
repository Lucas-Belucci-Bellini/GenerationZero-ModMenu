param([Parameter(Mandatory=$true)][ValidateSet('analisar','instalar','ativar','desativar')][string]$Acao,[string]$Pasta)
. "$PSScriptRoot\instalacao.ps1"
if ($Acao -in @('instalar','analisar')) {
    if (!$Pasta) { throw 'Informe a pasta dropzone do pacote extraido' }
    $Pasta = (Resolve-Path -LiteralPath $Pasta).Path
}
node "$PSScriptRoot\perfil.mjs" $raiz $Acao $Pasta
exit $LASTEXITCODE
