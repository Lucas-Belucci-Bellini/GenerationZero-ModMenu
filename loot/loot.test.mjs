// Usa um arquivo sintético montado aqui. Nenhum dado do jogo entra no repositório.
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { CATEGORIAS, aplicar, categoria, conferir, nivel, resumir, validarAjustes } from './ajustes.mjs'
import { FormatoDesconhecido, PACOTE, TABELA, TAMANHO, TIPO_TABELA, extrair, hashCaminho, lerTabela } from './formato.mjs'
import { gravar, localizarJogo, numero, principal } from './gerar.mjs'

const BASE = 96

const item = (nome, peso = 1, resto = {}) => ({ nome, peso, min: 1, max: 1, limite: 1, ...resto })
const grupo = (opcoes, resto = {}) => ({
  min: 1, max: 1, limite: 1, peso: 1, ...resto,
  itens: opcoes.filter((o) => o.nome), filhos: opcoes.filter((o) => !o.nome)
})

// Monta um global.gdcc mínimo com os mesmos registros que o jogo usa.
function montar(baus, { tipo = TIPO_TABELA, mapa } = {}) {
  const buf = Buffer.alloc(64 * 1024)
  let livre = 32
  const reservar = (n) => {
    const p = livre
    livre += Math.ceil(n / 8) * 8
    return p
  }
  const u32 = (rel, v) => buf.writeUInt32LE(v >>> 0, BASE + rel)
  const texto = (t) => {
    const p = reservar(t.length + 1)
    buf.write(t, BASE + p, 'latin1')
    return p
  }
  const lista = (rel, inicio, total) => {
    u32(rel, inicio)
    u32(rel + 4, 16)
    u32(rel + 8, total)
  }
  const numeros = (rel, r) => {
    buf.writeInt32LE(r.min, BASE + rel + 24)
    buf.writeInt32LE(r.max, BASE + rel + 28)
    buf.writeInt32LE(r.limite, BASE + rel + 32)
    buf.writeFloatLE(r.peso, BASE + rel + 36)
  }
  const escreverGrupo = (rel, g, hash) => {
    u32(rel, hash)
    numeros(rel, g)
    if (g.itens.length) {
      const p = reservar(g.itens.length * TAMANHO.item)
      lista(rel + 40, p, g.itens.length)
      g.itens.forEach((i, n) => {
        u32(p + n * TAMANHO.item, texto(i.nome))
        numeros(p + n * TAMANHO.item, i)
      })
    }
    if (g.filhos.length) {
      const p = reservar(g.filhos.length * TAMANHO.grupo)
      lista(rel + 56, p, g.filhos.length)
      g.filhos.forEach((f, n) => escreverGrupo(p + n * TAMANHO.grupo, f, 0))
    }
  }

  buf.write(' FDA', 0, 'latin1')
  buf.writeUInt32LE(4, 4)
  buf.writeUInt32LE(1, 8)
  buf.writeUInt32LE(64, 12)
  buf.writeUInt32LE(BASE, 64 + 8)

  const entradas = reservar(2 * TAMANHO.entrada)
  lista(0, entradas, 2)
  const raiz = reservar(72)
  for (const [i, tp, nome] of [[0, 1, 'settings/outro.bin'], [1, tipo, TABELA]]) {
    u32(entradas + i * TAMANHO.entrada, raiz)
    u32(entradas + i * TAMANHO.entrada + 8, tp)
    u32(entradas + i * TAMANHO.entrada + 16, texto(nome))
  }
  const usados = mapa ?? baus.map((_, i) => 100 + i)
  const mapaPos = reservar(usados.length * TAMANHO.colocado)
  usados.forEach((h, i) => u32(mapaPos + i * TAMANHO.colocado + 8, h))
  lista(raiz + 8, mapaPos, usados.length)
  const inicio = reservar(baus.length * TAMANHO.grupo)
  lista(raiz + 24, inicio, baus.length)
  baus.forEach((b, i) => escreverGrupo(inicio + i * TAMANHO.grupo, b, 100 + i))
  return buf.subarray(0, BASE + livre)
}

const pistola = (pesos) => pesos.map((p, i) => item(`wpn_pistola_q${i + 1}`, p))
const sorteavel = () => [
  grupo(
    [
      grupo([...pistola([32, 16, 8, 4, 2]), item('equipment_lockpick_01', 38)]),
      grupo([item('equipment_consumable_kit', 3), item('equipment_ammo_9mm', 1, { min: 5, max: 9 })])
    ],
    { min: 1, max: 2, limite: -1 }
  )
]
const fixo = () => [grupo([item('tyrant_key_01'), item('wpn_unica_q1')], { min: 2, max: 2, limite: -1 })]
const perto = (a, b) => assert.ok(Math.abs(a - b) < 1e-3, `${a} difere de ${b}`)

test('hash dos caminhos confere com valores dos índices do jogo', () => {
  assert.equal(hashCaminho('gdc/global.gdcc'), 0x9918acfa)
  assert.equal(hashCaminho('settings/hp_settings/equipment.bin'), 0x4a6c4e5)
  assert.equal(hashCaminho('editor/entities/loot/loot_containers/loot_container_backpack.ee'), 0x90275e81)
  assert.equal(hashCaminho(''), 0xdeadbeef)
})

test('lê baús, grupos, itens e quantidade no mapa', () => {
  const { baus, colocados } = lerTabela(montar(sorteavel(), { mapa: [100, 100, 100] }))
  assert.equal(colocados.get(100), 3)
  assert.deepEqual([baus[0].min, baus[0].max, baus[0].limite], [1, 2, -1])
  assert.equal(baus[0].filhos[0].itens[4].nome, 'wpn_pistola_q5')
  assert.equal(baus[0].filhos[1].itens[1].max, 9)
})

test('quantidade dobra os sorteios e o limite de repetição junto', () => {
  const antes = montar(sorteavel())
  const [b] = lerTabela(aplicar(antes, { quantidade: 2 })).baus
  assert.deepEqual([b.min, b.max], [2, 4])
  assert.deepEqual(b.filhos.map((f) => f.limite), [2, 2])
  assert.deepEqual([b.filhos[1].itens[1].min, b.filhos[1].itens[1].max], [5, 9])
  assert.equal(lerTabela(antes).baus[0].min, 1, 'o original não pode mudar')
})

test('quantidade menor nunca esvazia o baú e preserva mínimo zero', () => {
  const [a, b] = lerTabela(
    aplicar(montar([...sorteavel(), grupo(pistola([1, 1, 1]), { min: 0, max: 1 })]), { quantidade: 0.5 })
  ).baus
  assert.deepEqual([a.min, a.max], [1, 1])
  assert.deepEqual([b.min, b.max], [0, 1])
})

test('raridade favorece níveis altos sem mudar a chance dos outros itens', () => {
  const itens = lerTabela(aplicar(montar(sorteavel()), { raridade: 2 })).baus[0].filhos[0].itens
  itens.slice(0, 5).forEach((i) => perto(i.peso, 62 / 5))
  assert.equal(itens[5].peso, 38)
})

test('categoria multiplica a chance relativa mesmo em grupos misturados', () => {
  const chance = (buf, nome) => {
    const [bau] = lerTabela(buf).baus
    const total = (l) => l.reduce((s, o) => s + o.peso, 0)
    for (const f of bau.filhos) {
      const i = f.itens.find((x) => x.nome === nome)
      if (i) return (f.peso / total(bau.filhos)) * (i.peso / total(f.itens))
    }
  }
  const antes = montar(sorteavel())
  const depois = aplicar(antes, { categorias: { armas: 3 } })
  const ganho = (n) => chance(depois, n) / chance(antes, n)
  perto(ganho('wpn_pistola_q1') / ganho('equipment_lockpick_01'), 3)
  perto(ganho('wpn_pistola_q5') / ganho('equipment_consumable_kit'), 3)
  perto(ganho('equipment_ammo_9mm') / ganho('equipment_lockpick_01'), 1)
})

test('baú de conteúdo fixo não muda', () => {
  const antes = montar(fixo())
  assert.deepEqual(aplicar(antes, { quantidade: 3, raridade: 3, categorias: { armas: 5 } }), antes)
})

test('resumo reflete os ajustes e separa os baús fixos', () => {
  const antes = montar([...sorteavel(), ...fixo()], { mapa: [100, 100, 101] })
  const a = resumir(antes)
  const d = resumir(aplicar(antes, { quantidade: 2, raridade: 2 }))
  assert.deepEqual([a.baus, a.fixos], [2, 1])
  assert.deepEqual([a.sorteiosPorBau, d.sorteiosPorBau], [1.5, 3])
  perto(a.niveis[4], 2 / 62)
  perto(d.niveis[4], 1 / 5)
})

test('recusa ajustes inválidos', () => {
  for (const ruim of [{}, { quantidade: 1 }, { quantidade: 6 }, { raridade: 0 }, { raridade: NaN }, { categorias: { armas: 0 } }, { categorias: { naves: 2 } }]) {
    assert.throws(() => validarAjustes(ruim), RangeError)
  }
  assert.equal(numero('1,5', 'x'), 1.5)
  for (const ruim of ['', 'dois', '-1', '1e9', 'Infinity']) assert.throws(() => numero(ruim, 'x'), RangeError)
})

test('recusa arquivos com formato diferente', () => {
  const bom = montar(sorteavel())
  const { baus } = lerTabela(bom)
  const mexer = (f) => {
    const b = Buffer.from(bom)
    f(b)
    return b
  }
  const ruins = [
    Buffer.alloc(0),
    Buffer.from('<html></html>'.repeat(20)),
    bom.subarray(0, bom.length - 400),
    montar(sorteavel(), { tipo: 123 }),
    montar(sorteavel(), { mapa: [999] }),
    mexer((b) => b.writeUInt32LE(5, 4)),
    mexer((b) => b.writeFloatLE(NaN, baus[0].pos + 36)),
    mexer((b) => b.writeUInt32LE(0x7fffffff, baus[0].pos + 56)),
    // Um grupo que aponta para o próprio baú criaria uma volta sem fim.
    mexer((b) => {
      b.writeUInt32LE(baus[0].pos - BASE, baus[0].filhos[0].pos + 56)
      b.writeUInt32LE(1, baus[0].filhos[0].pos + 64)
    })
  ]
  for (const [i, r] of ruins.entries()) assert.throws(() => lerTabela(r), FormatoDesconhecido, `caso ${i}`)
})

test('conferência final acusa mudança fora do previsto', () => {
  const a = montar(sorteavel())
  const b = Buffer.from(a)
  b[a.length - 1] ^= 1
  assert.throws(() => conferir(a, b, new Set()), /inesperada/)
  assert.throws(() => conferir(a, a.subarray(1), new Set()), /tamanho/)
})

test('categorias reconhecem os nomes do jogo', () => {
  const casos = {
    schematic_equipment_ammo_12ga_slug_alpha_01_q6: 'esquemas',
    equipment_ammo_9mm_fmj_01: 'municao',
    wpn_rifle_hunting_243_01_q2: 'armas',
    attachment_muzzle_choke_shotgun_01_q3: 'acessorios',
    'equipment_sight_rifle_scope_4-8x_42mm_01_q3': 'acessorios',
    equipment_consumable_firstaid_simple_01: 'cura',
    char_part_jacket_16_raid_e: 'roupas',
    plastic: 'materiais',
    equipment_lockpick_01: 'equipamentos',
    tyrant_key_fnix_01: null
  }
  for (const [nome, esperado] of Object.entries(casos)) assert.equal(categoria(nome), esperado, nome)
  assert.equal(nivel('attachment_muzzle_choke_shotgun_01_q3'), 3)
  assert.equal(nivel('plastic'), null)
  assert.equal(Object.keys(CATEGORIAS).length, 8)
})

async function jogoFalso(t) {
  const raiz = await mkdtemp(join(tmpdir(), 'gzmm-loot-'))
  t.after(() => rm(raiz, { recursive: true, force: true }))
  const jogo = join(raiz, 'steamapps', 'common', 'GenerationZero')
  const dir = join(jogo, 'archives_win64', 'initial')
  await mkdir(dir, { recursive: true })
  const dados = montar(sorteavel())
  const tab = Buffer.alloc(24)
  tab.write('TAB\0', 'latin1')
  tab.writeUInt32LE(hashCaminho(PACOTE), 12)
  tab.writeUInt32LE(2048, 16)
  tab.writeUInt32LE(dados.length, 20)
  await writeFile(join(dir, 'game0.tab'), tab)
  await writeFile(join(dir, 'game0.arc'), Buffer.concat([Buffer.alloc(2048, 7), dados]))
  return { raiz, jogo, dados }
}

test('gera o pacote completo sem tocar na pasta do jogo', async (t) => {
  const { raiz, jogo, dados } = await jogoFalso(t)
  t.mock.method(console, 'log', () => {})
  assert.equal(await localizarJogo(raiz), jogo)
  assert.deepEqual(await extrair(jogo), dados)
  const antes = await readdir(jogo, { recursive: true })
  const saida = join(raiz, 'saida')

  await principal(['--jogo', jogo, '--saida', saida, '--quantidade', '2', '--simular'])
  await assert.rejects(readdir(saida), { code: 'ENOENT' })

  for (const q of ['2', '3']) await principal(['--jogo', jogo, '--saida', saida, '--quantidade', q])
  const gerado = await readFile(join(saida, 'dropzone', 'gdc', 'global.gdcc'))
  assert.deepEqual(gerado, aplicar(dados, { quantidade: 3 }))
  assert.equal(JSON.parse(await readFile(join(saida, 'gerado.json'), 'utf8')).ajustes.quantidade, 3)
  assert.deepEqual(await readdir(join(saida, 'dropzone', 'gdc')), ['global.gdcc'])
  assert.deepEqual(await readdir(jogo, { recursive: true }), antes)
  assert.deepEqual(await extrair(jogo), dados)
})

test('recusa gravar no jogo ou por cima de outros arquivos', async (t) => {
  const { raiz, jogo } = await jogoFalso(t)
  for (const p of [jogo, join(jogo, 'dropzone'), join(jogo, 'a', '..', 'novo')]) {
    await assert.rejects(gravar(p, jogo, Buffer.from('x'), {}), /pasta do jogo/)
  }
  const ocupada = join(raiz, 'ocupada')
  await mkdir(ocupada)
  await writeFile(join(ocupada, 'meu.txt'), 'importante')
  await assert.rejects(gravar(ocupada, jogo, Buffer.from('x'), {}), /outros arquivos/)
  assert.deepEqual(await readdir(ocupada), ['meu.txt'])
})
