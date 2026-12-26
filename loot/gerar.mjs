// Comando do gerador. Lê o jogo e grava somente na pasta de saída.
import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, realpath, rename, stat, writeFile } from 'node:fs/promises'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { stdin, stdout } from 'node:process'
import { createInterface } from 'node:readline/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { CATEGORIAS, aplicar, resumir, validarAjustes } from './ajustes.mjs'
import { PACOTE, extrair } from './formato.mjs'

export const OPCOES_STEAM =
  '--vfs-fs dropzone --vfs-archive archives_win64/initial --vfs-archive archives_win64/supplemental --vfs-archive archives_win64/optional --vfs-fs .'
const REGISTRO = 'gerado.json'
const PROJETO = dirname(dirname(fileURLToPath(import.meta.url)))
const NOMES = {
  armas: 'Armas', municao: 'Munição', acessorios: 'Acessórios', cura: 'Cura', roupas: 'Roupas',
  esquemas: 'Esquemas', materiais: 'Materiais', equipamentos: 'Equipamentos', outros: 'Outros'
}

const AJUDA = `Uso: node loot/gerar.mjs [opções]

Sem opções, o gerador faz as perguntas na tela. 1 significa manter como está.

  --quantidade N   Sorteios por baú, de 0.5 a 5
  --raridade N     Quanto cada nível acima ganha de chance, de 0.5 a 4
  --CATEGORIA N    Peso de um tipo de item, de 0.1 a 10
                   ${Object.keys(CATEGORIAS).join(', ')}
  --simular        Mostra o resultado sem gravar
  --jogo PASTA     Pasta do Generation Zero, se não for encontrada
  --saida PASTA    Onde gravar. Padrão: dist/loot`

export function numero(texto, nome) {
  const limpo = String(texto).trim().replace(',', '.')
  if (!/^\d+(\.\d+)?$/.test(limpo)) throw new RangeError(`${nome} precisa ser um número, como 2 ou 1,5.`)
  return Number(limpo)
}

async function existe(p) {
  return stat(p).then(() => true, (e) => {
    if (e.code === 'ENOENT') return false
    throw e
  })
}

export async function localizarJogo(steam = 'C:\\Program Files (x86)\\Steam') {
  const vdf = await readFile(join(steam, 'steamapps', 'libraryfolders.vdf'), 'utf8').catch(() => '')
  const bibliotecas = [steam, ...[...vdf.matchAll(/"path"\s+"([^"]+)"/g)].map((m) => m[1].replaceAll('\\\\', '\\'))]
  for (const b of bibliotecas) {
    const pasta = join(b, 'steamapps', 'common', 'GenerationZero')
    if (await existe(join(pasta, 'archives_win64'))) return pasta
  }
  throw new Error('Não encontrei o Generation Zero. Informe a pasta com --jogo.')
}

// Resolve atalhos de pasta mesmo quando o destino ainda não existe.
async function caminhoReal(p) {
  const completo = resolve(p)
  if (await existe(completo)) return realpath(completo)
  const pai = dirname(completo)
  return pai === completo ? completo : join(await caminhoReal(pai), relative(pai, completo))
}

export async function gravar(saida, jogo, dados, registro) {
  const destino = await caminhoReal(saida)
  const caminho = relative(await caminhoReal(jogo), destino)
  if (!caminho || (!caminho.startsWith('..') && !isAbsolute(caminho))) {
    throw new Error('A saída não pode ficar dentro da pasta do jogo.')
  }
  if ((await existe(destino)) && (await readdir(destino)).length && !(await existe(join(destino, REGISTRO)))) {
    throw new Error(`A pasta ${destino} já tem outros arquivos. Escolha outra com --saida.`)
  }
  const arquivo = join(destino, 'dropzone', ...PACOTE.split('/'))
  await mkdir(dirname(arquivo), { recursive: true })
  // O registro vai primeiro: se a gravação falhar no meio, a pasta continua reconhecida como do gerador.
  await writeFile(join(destino, REGISTRO), JSON.stringify(registro, null, 2) + '\n')
  await writeFile(arquivo + '.parcial', dados)
  await rename(arquivo + '.parcial', arquivo)
  return arquivo
}

async function perguntar() {
  const tela = createInterface({ input: stdin, output: stdout })
  try {
    const pedir = async (pergunta, nome) => {
      const r = await tela.question(pergunta)
      return r.trim() ? numero(r, nome) : 1
    }
    console.log('Enter mantém como está.\n')
    const quantidade = await pedir('Quantidade por baú, de 0,5 a 5 (2 = o dobro): ', 'Quantidade')
    const raridade = await pedir('Raridade, de 0,5 a 4 (2 = bem mais itens raros): ', 'Raridade')
    const ids = Object.keys(CATEGORIAS)
    const tipo = (await tela.question(`Tipo de item para favorecer (${ids.join(', ')}): `)).trim().toLowerCase()
    const categorias = tipo ? { [tipo]: await pedir('Peso desse tipo, de 0,1 a 10 (3 = três vezes): ', 'Peso') } : {}
    return { quantidade, raridade, categorias }
  } finally {
    tela.close()
  }
}

const pct = (v) => `${(v * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`

export function relatorio(antes, depois) {
  const linha = (nome, a, b) => `  ${nome.padEnd(20)}${a.padStart(9)}${b.padStart(9)}`
  const n = (v) => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
  return [
    linha('Estimativa', 'Antes', 'Depois'),
    linha('Sorteios por baú', n(antes.sorteiosPorBau), n(depois.sorteiosPorBau)),
    '',
    '  Entre os itens com nível de raridade:',
    ...antes.niveis.map((v, i) => linha(`Nível ${i + 1}`, pct(v), pct(depois.niveis[i]))),
    '',
    '  Entre todos os itens:',
    ...Object.keys(NOMES)
      .filter((c) => antes.categorias[c])
      .map((c) => linha(NOMES[c], pct(antes.categorias[c]), pct(depois.categorias[c] ?? 0))),
    '',
    `  Baús do mapa alterados: ${n(depois.baus)}. Mantidos por terem conteúdo fixo: ${n(depois.fixos)}.`
  ].join('\n')
}

export async function principal(args) {
  const texto = { type: 'string' }
  const { values } = parseArgs({
    args,
    options: {
      ajuda: { type: 'boolean', short: 'h' },
      simular: { type: 'boolean' },
      jogo: texto,
      saida: texto,
      quantidade: texto,
      raridade: texto,
      ...Object.fromEntries(Object.keys(CATEGORIAS).map((c) => [c, texto]))
    }
  })
  const ajustesPedidos = ['quantidade', 'raridade', ...Object.keys(CATEGORIAS)].some((o) => values[o] !== undefined)
  if (values.ajuda || (!ajustesPedidos && !stdin.isTTY)) {
    console.log(AJUDA)
    return
  }
  const ler = (o) => (values[o] === undefined ? 1 : numero(values[o], o))
  const ajustes = validarAjustes(
    ajustesPedidos
      ? {
          quantidade: ler('quantidade'),
          raridade: ler('raridade'),
          categorias: Object.fromEntries(Object.keys(CATEGORIAS).filter((c) => values[c] !== undefined).map((c) => [c, ler(c)]))
        }
      : await perguntar()
  )

  const jogo = values.jogo ? resolve(values.jogo) : await localizarJogo()
  const original = await extrair(jogo)
  const novo = aplicar(original, ajustes)
  console.log(`\n${relatorio(resumir(original), resumir(novo))}\n`)
  if (values.simular) {
    console.log('Simulação. Nada foi gravado.')
    return
  }
  const sha = (b) => createHash('sha256').update(b).digest('hex')
  const arquivo = await gravar(values.saida ?? join(PROJETO, 'dist', 'loot'), jogo, novo, {
    ajustes,
    criadoEm: new Date().toISOString(),
    origemSha256: sha(original),
    resultadoSha256: sha(novo),
    opcoesSteam: OPCOES_STEAM
  })
  console.log(`Gravado em ${arquivo}\nO jogo não foi alterado. Veja como instalar em loot/README.md.`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  principal(process.argv.slice(2)).catch((e) => {
    console.error(`Erro: ${e.message}`)
    process.exitCode = 1
  })
}
