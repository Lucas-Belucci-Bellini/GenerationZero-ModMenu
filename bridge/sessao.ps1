. "$PSScriptRoot\instalacao.ps1"
$build = if ($dados -match '"buildid"\s+"(\d+)"') { $Matches[1] }
$p = Get-Process -Name GenerationZero_F -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $exe } | Select-Object -First 1
$estado = if (!$p) { 'fechado' } elseif ($p.Responding) { 'aberto' } else { 'sem_resposta' }
$saves = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'Avalanche Studios\GenerationZero\Saves'
$perfis = @()
if (Test-Path -LiteralPath $saves) {
    $perfis = @(Get-ChildItem -LiteralPath $saves -Directory | Where-Object { $_.Name -match '^\d{17}$' } | ForEach-Object {
        $save = Join-Path $_.FullName 'savegame'
        if (Test-Path -LiteralPath $save -PathType Leaf) {
            $f = Get-Item -LiteralPath $save
            [ordered]@{ bytes = $f.Length; gravadoUtc = $f.LastWriteTimeUtc.ToString('yyyy-MM-ddTHH:mm:ssZ'); temBac = (Test-Path -LiteralPath ($save + '.bac') -PathType Leaf) }
        }
    })
}
[ordered]@{
    jogo = $estado
    build = $build
    inicioUtc = if ($p) { $p.StartTime.ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ') } else { $null }
    dropzone = (Test-Path -LiteralPath (Join-Path $raiz 'dropzone') -PathType Container)
    perfis = $perfis
} | ConvertTo-Json -Depth 4 -Compress
