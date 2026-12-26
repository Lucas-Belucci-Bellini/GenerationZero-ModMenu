// Leitura das tabelas de baús do jogo. Só abre arquivos para leitura.
// O formato foi deduzido dos arquivos da Steam. Qualquer diferença interrompe a leitura.
import { open, readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

export const PACOTE = 'gdc/global.gdcc'
export const TABELA = 'settings/all_loot_crates.lootcrates'
export const TIPO_TABELA = 0x5edd698f
export const TAMANHO = { entrada: 32, colocado: 32, grupo: 80, item: 64 }
// Posição de cada campo editável dentro de um grupo ou item.
export const CAMPO = { min: 24, max: 28, limite: 32, peso: 36 }

export class FormatoDesconhecido extends Error {
  constructor(motivo) {
    super(`Formato do arquivo não reconhecido: ${motivo}. O jogo pode ter sido atualizado.`)
  }
}

const exigir = (condicao, motivo) => {
  if (!condicao) throw new FormatoDesconhecido(motivo)
}

// Hash dos caminhos usado pelo jogo: lookup3 de Bob Jenkins, com semente zero.
export function hashCaminho(texto) {
  const k = Buffer.from(texto, 'utf8')
  const girar = (x, n) => (x << n) | (x >>> (32 - n))
  let resto = k.length
  let a = (0xdeadbeef + resto) | 0
  let b = a
  let c = a
  let i = 0
  while (resto > 12) {
    a = (a + k.readInt32LE(i)) | 0
    b = (b + k.readInt32LE(i + 4)) | 0
    c = (c + k.readInt32LE(i + 8)) | 0
    a = (a - c) ^ girar(c, 4); c = (c + b) | 0
    b = (b - a) ^ girar(a, 6); a = (a + c) | 0
    c = (c - b) ^ girar(b, 8); b = (b + a) | 0
    a = (a - c) ^ girar(c, 16); c = (c + b) | 0
    b = (b - a) ^ girar(a, 19); a = (a + c) | 0
    c = (c - b) ^ girar(b, 4); b = (b + a) | 0
    i += 12
    resto -= 12
  }
  if (!resto) return c >>> 0
  const fim = Buffer.alloc(12)
  k.copy(fim, 0, i)
  a = (a + fim.readInt32LE(0)) | 0
  b = (b + fim.readInt32LE(4)) | 0
  c = (c + fim.readInt32LE(8)) | 0
  c = ((c ^ b) - girar(b, 14)) | 0
  a = ((a ^ c) - girar(c, 11)) | 0
  b = ((b ^ a) - girar(a, 25)) | 0
  c = ((c ^ b) - girar(b, 16)) | 0
  a = ((a ^ c) - girar(c, 4)) | 0
  b = ((b ^ a) - girar(a, 14)) | 0
  c = ((c ^ b) - girar(b, 24)) | 0
  return c >>> 0
}

// Localiza um arquivo nos índices .tab e devolve uma cópia em memória.
export async function extrair(jogo, caminho = PACOTE) {
  const alvo = hashCaminho(caminho)
  const achados = []
  for (const pasta of ['initial', 'supplemental', 'optional']) {
    const dir = join(jogo, 'archives_win64', pasta)
    const nomes = await readdir(dir).catch((e) => {
      if (e.code === 'ENOENT') return []
      throw e
    })
    for (const nome of nomes.filter((n) => n.endsWith('.tab'))) {
      const indice = await readFile(join(dir, nome))
      exigir(indice.length >= 12 && indice.toString('latin1', 0, 4) === 'TAB\0', `índice ${nome}`)
      for (let p = 12; p + 12 <= indice.length; p += 12) {
        if (indice.readUInt32LE(p) !== alvo) continue
        achados.push({
          arquivo: join(dir, nome.replace(/\.tab$/, '.arc')),
          inicio: indice.readUInt32LE(p + 4),
          tamanho: indice.readUInt32LE(p + 8)
        })
      }
    }
  }
  if (!achados.length) throw new Error(`${caminho} não foi encontrado em ${jogo}. Confira a pasta do jogo.`)
  exigir(achados.length === 1, `${caminho} aparece em mais de um pacote`)
  const [{ arquivo, inicio, tamanho }] = achados
  exigir(tamanho > 0 && tamanho < 256 * 1024 * 1024, 'tamanho inesperado')
  const leitor = await open(arquivo, 'r')
  try {
    const buf = Buffer.alloc(tamanho)
    const { bytesRead } = await leitor.read(buf, 0, tamanho, inicio)
    exigir(bytesRead === tamanho, 'pacote incompleto')
    return buf
  } finally {
    await leitor.close()
  }
}

// Interpreta a tabela inteira. Devolve a árvore com a posição de cada registro no arquivo.
export function lerTabela(buf) {
  try {
    return interpretar(buf)
  } catch (e) {
    if (e instanceof RangeError) throw new FormatoDesconhecido('ponteiro fora do arquivo')
    throw e
  }
}

function interpretar(buf) {
  exigir(buf.toString('latin1', 0, 4) === ' FDA' && buf.readUInt32LE(4) === 4, 'cabeçalho')
  exigir(buf.readUInt32LE(8) === 1, 'quantidade de instâncias')
  const base = buf.readUInt32LE(buf.readUInt32LE(12) + 8)

  const texto = (ponteiro) => {
    const inicio = base + ponteiro
    const fim = buf.indexOf(0, inicio)
    exigir(ponteiro > 0 && fim > inicio && fim - inicio < 200, 'texto')
    return buf.toString('latin1', inicio, fim)
  }
  // Uma lista ocupa 16 bytes: ponteiro, marcação e quantidade.
  const lista = (pos, tamanho, maximo) => {
    const ponteiro = buf.readUInt32LE(pos)
    const total = buf.readUInt32LE(pos + 8)
    exigir(total <= maximo && buf.readUInt32LE(pos + 12) === 0, 'quantidade em uma lista')
    exigir(!total || (ponteiro > 0 && base + ponteiro + total * tamanho <= buf.length), 'limite de uma lista')
    return Array.from({ length: total }, (_, i) => base + ponteiro + i * tamanho)
  }

  const entrada = lista(base, TAMANHO.entrada, 10000).find((p) => texto(buf.readUInt32LE(p + 16)) === TABELA)
  exigir(entrada !== undefined, `${TABELA} ausente`)
  exigir(buf.readUInt32LE(entrada + 8) === TIPO_TABELA, 'versão da tabela de baús')
  const raiz = base + buf.readUInt32LE(entrada)

  const vistos = new Set()
  const numeros = (pos) => {
    exigir(!vistos.has(pos), 'registro repetido')
    vistos.add(pos)
    const r = {
      pos,
      min: buf.readInt32LE(pos + CAMPO.min),
      max: buf.readInt32LE(pos + CAMPO.max),
      limite: buf.readInt32LE(pos + CAMPO.limite),
      peso: buf.readFloatLE(pos + CAMPO.peso)
    }
    exigir(r.min >= -1 && r.min <= 100000 && r.max >= -1 && r.max <= 100000, 'mínimo ou máximo')
    exigir(r.limite >= -1 && r.limite <= 100000 && r.peso >= 0 && r.peso <= 1e6, 'limite ou peso')
    return r
  }
  const lerItem = (pos) => {
    const nome = texto(buf.readUInt32LE(pos))
    exigir(/^[\w.\- ]+$/.test(nome), 'nome de item')
    return { nome, ...numeros(pos) }
  }
  const lerGrupo = (pos, nivel = 0) => {
    exigir(nivel < 20, 'profundidade')
    return {
      hash: buf.readUInt32LE(pos),
      ...numeros(pos),
      itens: lista(pos + 40, TAMANHO.item, 5000).map(lerItem),
      filhos: lista(pos + 56, TAMANHO.grupo, 5000).map((p) => lerGrupo(p, nivel + 1))
    }
  }

  const colocados = new Map()
  for (const p of lista(raiz + 8, TAMANHO.colocado, 1e6)) {
    const tipo = buf.readUInt32LE(p + 8)
    colocados.set(tipo, (colocados.get(tipo) ?? 0) + 1)
  }
  const baus = lista(raiz + 24, TAMANHO.grupo, 5000).map((p) => lerGrupo(p))
  exigir(baus.length > 0, 'nenhum baú')
  const tipos = new Set(baus.map((b) => b.hash))
  exigir([...colocados.keys()].every((t) => tipos.has(t)), 'baú do mapa sem tabela')
  return { baus, colocados }
}
