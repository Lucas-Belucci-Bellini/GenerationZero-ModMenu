$ErrorActionPreference = 'Stop'
$steam = (Get-ItemProperty 'HKCU:\Software\Valve\Steam').SteamPath
$pastas = @($steam)
$libs = Join-Path $steam 'steamapps\libraryfolders.vdf'
if (Test-Path -LiteralPath $libs) {
    foreach ($linha in Get-Content -LiteralPath $libs) {
        if ($linha -match '^\s*"path"\s+"([^"]+)"') { $pastas += $Matches[1].Replace('\\','\') }
    }
}
$exe = $null
foreach ($pasta in $pastas) {
    $apps = Join-Path $pasta 'steamapps'
    $manifesto = Join-Path $apps 'appmanifest_704270.acf'
    if (!(Test-Path -LiteralPath $manifesto)) { continue }
    $dados = Get-Content -LiteralPath $manifesto -Raw
    if ($dados -notmatch '"installdir"\s+"([^"\\/]+)"') { continue }
    $raiz = Join-Path $apps ('common\' + $Matches[1])
    $candidato = Join-Path $raiz 'GenerationZero_F.exe'
    if (Test-Path -LiteralPath $candidato -PathType Leaf) {
        $exe = (Get-Item -LiteralPath $candidato).FullName
        break
    }
}
if (!$exe) { throw 'Instalacao Steam nao localizada' }
