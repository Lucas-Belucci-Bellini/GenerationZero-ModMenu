import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import '../js/logica.js'
import '../js/dados-simulados.js'

const { GZMM } = globalThis

function armazemFalso(inicial = {}) {
  const dados = new Map(Object.entries(inicial))
  return { getItem: (k) => dados.get(k) ?? null, setItem: (k, v) => dados.set(k, String(v)) }
}

async function lerCenario(id) {
  const provedor = GZMM.criarProvedorSimulado({ demoraMs: 0 })
  provedor.usarCenario(id)
  return GZMM.normalizarCatalogo(await GZMM.criarConsulta(provedor)(), GZMM.descricoesSimuladas)
}

const nomes = (itens) => itens.map((i) => i.nome)

test('aceita o exemplo de contrato do CLAUDE.md', () => {
  const r = GZMM.normalizarCatalogo({
    estado: 'simulacao',
    funcoes: [{ nome: 'exemploPosicao', parametros: [] }],
    variaveis: [{ nome: 'exemploEscala', tipo: 'float' }]
  })
  assert.equal(r.estado, 'simulacao')
  assert.deepEqual(r.erros, {})
  assert.deepEqual(nomes(r.itens), ['exemploEscala', 'exemploPosicao'])
})

test('busca ignora acentos e maiúsculas, em nome, descrição e tipo', async () => {
  const { itens } = await lerCenario('completo')
  assert.ok(nomes(GZMM.filtrar(itens, 'posição')).includes('exemploPosicao'))
  assert.deepEqual(GZMM.filtrar(itens, 'POSICAO'), GZMM.filtrar(itens, 'posição'))
  assert.deepEqual(nomes(GZMM.filtrar(itens, 'bussola')), ['exemploMostrarBussola'])
  assert.ok(GZMM.filtrar(itens, 'variavel bool').every((i) => i.tipo === 'bool'))
  assert.equal(GZMM.filtrar(itens, 'variavel bool').length, 3)
  assert.equal(GZMM.filtrar(itens, 'zzz').length, 0)
  assert.equal(GZMM.filtrar(itens, '   ').length, itens.length)
  assert.ok(GZMM.filtrar(itens, '', 'funcao').every((i) => i.tipoItem === 'funcao'))
})

test('favoritos voltam após recarregar e guardam só nomes', () => {
  const armazem = armazemFalso()
  const antes = GZMM.criarFavoritos(() => armazem, 'fav')
  antes.alternar('funcao:exemploPosicao')
  antes.alternar('variavel:exemploEscala')
  antes.alternar('variavel:exemploEscala')
  const depois = GZMM.criarFavoritos(() => armazem, 'fav')
  assert.deepEqual(depois.lista(), ['funcao:exemploPosicao'])
  assert.equal(armazem.getItem('fav'), '["funcao:exemploPosicao"]')
})

test('favoritos de outra aba não são apagados', () => {
  const armazem = armazemFalso()
  const a = GZMM.criarFavoritos(() => armazem, 'fav')
  const b = GZMM.criarFavoritos(() => armazem, 'fav')
  a.alternar('funcao:um')
  b.alternar('funcao:dois')
  assert.deepEqual(GZMM.criarFavoritos(() => armazem, 'fav').lista(), ['funcao:um', 'funcao:dois'])
})

test('armazenamento corrompido ou bloqueado não derruba os favoritos', () => {
  const corrompido = GZMM.criarFavoritos(() => armazemFalso({ fav: '{quebrado' }), 'fav')
  assert.deepEqual(corrompido.lista(), [])
  assert.equal(corrompido.persistente, true)

  const bloqueado = GZMM.criarFavoritos(() => {
    throw new Error('bloqueado')
  }, 'fav')
  bloqueado.alternar('funcao:um')
  bloqueado.alternar('funcao:dois')
  assert.deepEqual(bloqueado.lista(), ['funcao:um', 'funcao:dois'])
  assert.equal(bloqueado.persistente, false)
})

test('cada cenário leva ao estado esperado', async () => {
  const esperado = {
    completo: 'simulacao',
    vazio: 'simulacao',
    grande: 'simulacao',
    conectado: 'conectado',
    parcial: 'parcial',
    incompleto: 'parcial',
    semArc: 'desconectado',
    fechado: 'desconectado',
    outroProcesso: 'desconectado',
    desconectado: 'desconectado',
    http: 'erro',
    html: 'erro',
    excecao: 'erro'
  }
  for (const [id, estado] of Object.entries(esperado)) assert.equal((await lerCenario(id)).estado, estado, id)
  assert.equal((await lerCenario('vazio')).itens.length, 0)
  assert.equal((await lerCenario('grande')).itens.length, 3000)
})

test('campos ausentes são ignorados e contados', async () => {
  const r = await lerCenario('incompleto')
  assert.deepEqual(r.erros, { funcoes: 'itens_invalidos:2', variaveis: 'itens_invalidos:1' })
  assert.equal(r.itens.find((i) => i.nome === 'exemploSemTipo').tipo, 'tipo não informado')
})

test('respostas fora do contrato viram erro em vez de exceção', () => {
  for (const ruim of [null, undefined, 'texto', 7, [], {}, { estado: 'inventado' }, { estado: 'toString' }]) {
    assert.equal(GZMM.normalizarCatalogo(ruim).estado, 'erro')
  }
  assert.equal(GZMM.normalizarCatalogo({ estado: 'conectado', funcoes: [] }).estado, 'parcial')
})

test('funções com o mesmo nome continuam separadas na lista', () => {
  const f = { nome: 'repetida', parametros: [] }
  const { itens } = GZMM.normalizarCatalogo({ estado: 'conectado', funcoes: [f, f], variaveis: [] })
  assert.equal(new Set(itens.map((i) => i.id)).size, 2)
  assert.equal(new Set(itens.map((i) => i.chave)).size, 1)
})

test('consulta respeita o prazo e descarta resposta antiga', async () => {
  const mudo = { listarCatalogo: () => new Promise(() => {}) }
  assert.equal((await GZMM.criarConsulta(mudo, { limiteMs: 10 })()).erros.catalogo, 'tempo_esgotado')

  const esperas = [30, 1]
  let n = 0
  const consultar = GZMM.criarConsulta({
    listarCatalogo: async () => {
      const vez = n++
      await new Promise((r) => setTimeout(r, esperas[vez]))
      return { vez }
    }
  })
  assert.deepEqual(await Promise.all([consultar(), consultar()]), [null, { vez: 1 }])
})

test('a causa informada pela verificação da Steam aparece no lugar do texto geral', async () => {
  assert.match(GZMM.explicarEstado(await lerCenario('semArc')), /está aberto, mas não oferece/)
  assert.match(GZMM.explicarEstado(await lerCenario('fechado')), /Abra o jogo/)
  assert.equal(GZMM.explicarEstado(await lerCenario('desconectado')), GZMM.ESTADOS.desconectado.texto)
  for (const c of ['jogo_fechado', 'arc_indisponivel', 'outro_processo', 'assinatura_invalida', 'verificacao_falhou', 'requer_node_windows']) {
    assert.doesNotMatch(GZMM.descreverErro(c), /não identificada/, c)
  }
})

test('explica os códigos de erro usados pela integração', () => {
  assert.match(GZMM.descreverErro('http_500'), /HTTP 500/)
  assert.match(GZMM.descreverErro('itens_invalidos:3'), /^3 itens/)
  assert.match(GZMM.descreverErro('rede'), /Sem resposta/)
  assert.match(GZMM.descreverErro('constructor'), /não identificada/)
})

test('a página não usa rede, endereços externos nem HTML dinâmico', async () => {
  const ler = (nome) => readFile(new URL(`../${nome}`, import.meta.url), 'utf8')
  const html = await ler('index.html')
  assert.match(html, /connect-src 'none'/)
  assert.doesNotMatch(html, /(src|href)="(https?:)?\/\//)
  assert.doesNotMatch(await ler('estilo.css'), /@import|url\(/)
  for (const js of ['logica', 'dados-simulados', 'painel']) {
    assert.doesNotMatch(
      await ler(`js/${js}.js`),
      /\bfetch\b|XMLHttpRequest|WebSocket|EventSource|sendBeacon|https?:\/\/|localhost|127\.0\.0\.1|innerHTML|insertAdjacentHTML/
    )
  }
})
