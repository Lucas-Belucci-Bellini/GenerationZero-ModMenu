import { perfil } from './dropzone.mjs'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

async function fechado() {
  const {stdout}=await promisify(execFile)('powershell.exe',['-NoProfile','-NonInteractive','-Command',
    "if (Get-Process -Name GenerationZero* -ErrorAction SilentlyContinue) { 'aberto' } else { 'fechado' }"
  ],{windowsHide:true,timeout:15000})
  if(stdout.trim()!=='fechado') throw Error('Feche o jogo antes de mudar o perfil')
}
try {
  const [raiz,acao,pasta]=process.argv.slice(2)
  console.log(await perfil(raiz,acao,pasta,fechado))
} catch(e) {
  console.error(e.message)
  process.exitCode=1
}
