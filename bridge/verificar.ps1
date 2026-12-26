$ErrorActionPreference = 'Stop'
node "$PSScriptRoot\diagnostico.mjs"
exit $LASTEXITCODE
