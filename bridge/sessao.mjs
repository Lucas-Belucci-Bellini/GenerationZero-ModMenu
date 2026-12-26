import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'

export async function lerSessao() {
  const script = fileURLToPath(new URL('./sessao.ps1', import.meta.url))
  const { stdout } = await promisify(execFile)('powershell.exe',
    ['-NoProfile','-NonInteractive','-File',script], { timeout: 20000, windowsHide: true })
  return JSON.parse(stdout)
}

export function criarServidor(ler = lerSessao) {
  let pendente
  return createServer(async (req,res) => {
    const host = '127.0.0.1:' + req.socket.localPort
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
    const fim = (status, tipo, corpo) => res.writeHead(status,{'Content-Type':tipo+'; charset=utf-8'}).end(corpo)
    if (req.headers.host !== host || (req.headers.origin && req.headers.origin !== 'http://' + host)
      || req.headers['sec-fetch-site'] === 'cross-site') return fim(403,'text/plain','Origem recusada')
    if (req.method !== 'GET') return fim(405,'text/plain','Somente GET')
    try {
      if (req.url === '/api/sessao') {
        pendente ??= ler().finally(() => { pendente = null })
        return fim(200,'application/json',JSON.stringify(await pendente))
      }
      if (req.url === '/' || req.url === '/painel.js') {
        const html = req.url === '/'
        const arquivo = new URL(html ? './painel.html' : './painel.js', import.meta.url)
        return fim(200,html ? 'text/html' : 'text/javascript',await readFile(arquivo))
      }
      fim(404,'text/plain','Rota inexistente')
    } catch { fim(503,'application/json',JSON.stringify({erro:'leitura_indisponivel'})) }
  })
}
