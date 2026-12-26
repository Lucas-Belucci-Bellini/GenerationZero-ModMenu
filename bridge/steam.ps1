$ErrorActionPreference = 'Stop'
$jogo = @(Get-Process -Name GenerationZero_F -ErrorAction SilentlyContinue)
if (!$jogo.Count) { 'jogo_fechado'; exit 0 }
$ouvintes = @(Get-NetTCPConnection -State Listen | Where-Object {
    $_.LocalPort -eq 8000 -and $_.LocalAddress -in @('127.0.0.1','0.0.0.0','::','::ffff:127.0.0.1')
})
if (!$ouvintes.Count) { 'arc_indisponivel'; exit 0 }
foreach ($item in $ouvintes) {
    $p = Get-Process -Id $item.OwningProcess
    if ($p.Id -notin $jogo.Id -or $p.ProcessName -ne 'GenerationZero_F') { 'outro_processo'; exit 0 }
    if ((Get-AuthenticodeSignature -LiteralPath $p.Path).Status -ne 'Valid') { 'assinatura_invalida'; exit 0 }
}
'steam_ok'
