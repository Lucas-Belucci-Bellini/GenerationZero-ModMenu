import test from 'node:test'
import assert from 'node:assert/strict'
import { criarProvedor } from './arc.mjs'
import { setTimeout as esperar } from 'node:timers/promises'

const f = { name: 'Exemplo', parameters: 'x, y' }
const v = { name: 'escala', type: 'float' }
const ok = (functions = [f], variables = [v]) => Response.json({ result: { functions, variables } })
const consultar = requisitar => criarProvedor({ requisitar }).listarCatalogo()

test('duas leituras locais, sem credenciais nem redirecionamento', async () => {
  const chamadas = []
  const r = await consultar(async (url, opts) => {
    chamadas.push(url)
    assert.equal(opts.method, 'GET')
    assert.equal(opts.credentials, 'omit')
    assert.equal(opts.redirect, 'error')
    return ok([f, { name: 'Sem', parameters: [] }])
  })
  assert.deepEqual(chamadas.sort(), ['http://127.0.0.1:8000/function_list','http://127.0.0.1:8000/variable_list'])
  assert.deepEqual(r, { estado:'conectado', funcoes:[{ nome:'Exemplo', parametros:['x, y'] },{ nome:'Sem', parametros:[] }], variaveis:[{ nome:'escala', tipo:'float' }], erros:{} })
})

test('catálogo vazio é válido', async () => {
  assert.equal((await consultar(() => ok([], []))).estado, 'conectado')
})
test('falha HTTP isolada preserva as variáveis', async () => {
  const r = await consultar(url => url.endsWith('/function_list') ? new Response(null,{ status:503 }) : ok())
  assert.equal(r.estado,'parcial')
  assert.equal(r.erros.funcoes,'http_503')
  assert.equal(r.variaveis.length,1)
})
test('preserva entradas válidas e sinaliza descartes', async () => {
  const r = await consultar(() => ok([null,f],[v,{}]))
  assert.equal(r.estado,'parcial')
  assert.deepEqual(r.erros,{ funcoes:'itens_invalidos:1', variaveis:'itens_invalidos:1' })
})
for (const [nome, resposta, erro] of [
  ['HTML', () => new Response('<html>'), 'json_invalido'],
  ['sem result', () => Response.json({}), 'formato'],
  ['tipos incorretos', () => ok({},false), 'formato'],
  ['entradas inválidas', () => ok([{}],[null]), 'formato']
]) test(nome, async () => {
  const r = await consultar(resposta)
  assert.equal(r.estado,'erro')
  assert.equal(r.erros.funcoes,erro)
  assert.equal(r.erros.variaveis,erro)
})
test('tempo esgotado cancela a espera', async () => {
  const p = criarProvedor({ limiteMs:15, requisitar: (_, { signal }) => esperar(500, null, { signal }) })
  const r = await p.listarCatalogo()
  assert.equal(r.estado,'desconectado')
  assert.equal(r.erros.funcoes,'tempo_esgotado')
})
test('nova leitura após desconexão não reutiliza dados antigos', async () => {
  let online = true
  const p = criarProvedor({ requisitar: () => { if (!online) throw new TypeError(); return ok() } })
  assert.equal((await p.listarCatalogo()).estado,'conectado')
  online = false
  const r = await p.listarCatalogo()
  assert.equal(r.estado,'desconectado')
  assert.deepEqual(r.funcoes,[])
  online = true
  assert.equal((await p.listarCatalogo()).estado,'conectado')
})

test('sem ARC oficial o provedor não envia HTTP', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', () => ok())
  for (const motivo of ['jogo_fechado','arc_indisponivel','outro_processo','assinatura_invalida']) {
    const r = await criarProvedor({ verificar: async () => motivo }).listarCatalogo()
    assert.equal(r.erros.steam, motivo)
    assert.equal(r.estado,'desconectado')
  }
  assert.equal(fetch.mock.callCount(),0)
})
