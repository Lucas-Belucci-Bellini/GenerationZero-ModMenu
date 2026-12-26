$ErrorActionPreference = 'Stop'
$ouvintes = @(Get-NetTCPConnection -State Listen | Where-Object {
    $_.LocalPort -eq 8000 -and $_.LocalAddress -in @('127.0.0.1','0.0.0.0','::','::ffff:127.0.0.1')
})
if (!$ouvintes.Count) {
    Write-Output 'Desconectado. Nenhum servico local compativel na porta 8000. Nenhuma consulta enviada.'
    exit 1
}
foreach ($item in $ouvintes) {
    $processo = Get-Process -Id $item.OwningProcess
    if ($processo.ProcessName -notin @('GenerationZero_R_nokey','GenerationZero_R','GenerationZero_F')) {
        throw 'Porta ocupada por outro programa. Consulta cancelada.'
    }
    Write-Output "Processo: $($processo.ProcessName)"
}
node "$PSScriptRoot\diagnostico.mjs"
exit $LASTEXITCODE
