import test from 'node:test'
import assert from 'node:assert/strict'
import { criarServidor } from './sessao.mjs'
import { once } from 'node:events'
async function abrir(t,ler) {
  const s = criarServidor(ler).listen(0,'127.0.0.1')
  await once(s,'listening')
  t.after(()=>{ s.close(); s.closeAllConnections() })
  const base = 'http://127.0.0.1:' + s.address().port
  return (rota,opts)=>fetch(base + rota,opts)
}
test('monitor local serve página, script e sessão sem ARC', async t=>{
  const dados = { jogo:'fechado', perfis:[] }
  const get = await abrir(t,async()=>dados)
  assert.match(await (await get('/')).text(),/Sessão local/)
  assert.match(await (await get('/painel.js')).text(),/api\/sessao/)
  assert.deepEqual(await (await get('/api/sessao')).json(),dados)
})
test('não aceita outra origem, escrita ou leitura de arquivos arbitrários', async t=>{
  let chamadas=0
  const get = await abrir(t,async()=>{ chamadas++ })
  assert.equal((await get('/api/sessao',{headers:{Origin:'https://example.com'}})).status,403)
  assert.equal((await get('/api/sessao',{method:'POST'})).status,405)
  assert.equal((await get('/sessao.ps1')).status,404)
  assert.equal(chamadas,0)
})
test('erro do processo não expõe caminhos',async t=>{
  const get = await abrir(t,async()=>{ throw Error('privado') })
  const r = await get('/api/sessao')
  assert.equal(r.status,503)
  assert.deepEqual(await r.json(),{erro:'leitura_indisponivel'})
})
