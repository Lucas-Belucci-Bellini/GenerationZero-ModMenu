import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'

export async function verificarSteam() {
  const arquivo = fileURLToPath(new URL('./steam.ps1', import.meta.url))
  const { stdout } = await promisify(execFile)('powershell.exe',
    ['-NoProfile', '-NonInteractive', '-File', arquivo],
    { windowsHide: true, timeout: 45000 })
  return stdout.trim()
}
