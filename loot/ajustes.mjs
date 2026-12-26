// Aplica os ajustes em uma cópia da tabela. O arquivo mantém tamanho, itens e estrutura.
import { CAMPO, lerTabela } from './formato.mjs'

// A primeira regra que combina com o nome do item decide a categoria.
export const CATEGORIAS = {
  esquemas: /^schematic_/,
  municao: /^equipment_ammo_/,
  armas: /^wpn_/,
  acessorios: /^(attachment_|equipment_(sight|vision|optics)_)/,
  cura: /^(equipment_consumable_|health_station)/,
  roupas: /^(apparel_|char_part_|facepaint_)/,
  materiais: /^(plastic|tungsten|phosphorus|ethanol|steel|lead|adhesive|aluminium|cloth|thread|copper|rubber|accelerant)(_|$)/,
  equipamentos: /^(equipment_|field_radio|ammo_station)/
}

export const FAIXAS = { quantidade: [0.5, 5], raridade: [0.5, 4], categoria: [0.1, 10] }

export function categoria(nome) {
  for (const [id, regra] of Object.entries(CATEGORIAS)) if (regra.test(nome)) return id
  return null
}

export function nivel(nome) {
  const m = /_q([1-6])$/.exec(nome)
  return m ? Number(m[1]) : null
}

// Entrega sempre tudo o que tem: recompensas, missões e baús especiais.
export function conteudoFixo(bau) {
  const opcoes = [...bau.itens, ...bau.filhos]
  if (!opcoes.length) return true
  if (opcoes.some((o) => o.limite < 0)) return false
  return bau.min === bau.max && bau.max === opcoes.reduce((s, o) => s + o.limite, 0)
}

export function validarAjustes({ quantidade = 1, raridade = 1, categorias = {} } = {}) {
  const conferir = (nome, valor, [min, max]) => {
    if (typeof valor !== 'number' || !(valor >= min && valor <= max)) {
      throw new RangeError(`${nome} deve ficar entre ${min} e ${max}.`)
    }
  }
  conferir('quantidade', quantidade, FAIXAS.quantidade)
  conferir('raridade', raridade, FAIXAS.raridade)
  for (const [id, valor] of Object.entries(categorias)) {
    if (!Object.hasOwn(CATEGORIAS, id)) throw new RangeError(`Categoria desconhecida: ${id}.`)
    conferir(id, valor, FAIXAS.categoria)
  }
  if (quantidade === 1 && raridade === 1 && Object.values(categorias).every((v) => v === 1)) {
    throw new RangeError('Nenhum ajuste foi pedido. Mude ao menos um valor.')
  }
  return { quantidade, raridade, categorias }
}

export function aplicar(original, ajustes) {
  const { quantidade, raridade, categorias } = validarAjustes(ajustes)
  const { baus } = lerTabela(original)
  const buf = Buffer.from(original)
  const permitidos = new Set()
  const escrever = (registro, campo, valor) => {
    const pos = registro.pos + CAMPO[campo]
    if (campo === 'peso') buf.writeFloatLE(valor, pos)
    else buf.writeInt32LE(valor, pos)
    for (let i = 0; i < 4; i++) permitidos.add(pos + i)
  }

  const ajustarQuantidade = (bau) => {
    if (quantidade === 1 || bau.max < 1) return
    const vezes = (n) => (n > 0 ? Math.max(1, Math.round(n * quantidade)) : n)
    // O jogo limita quantas vezes cada opção repete. Sem subir o limite, o máximo novo não caberia.
    if (quantidade > 1) {
      for (const o of [...bau.itens, ...bau.filhos]) {
        if (o.limite > 0) escrever(o, 'limite', Math.ceil(o.limite * quantidade))
      }
    }
    escrever(bau, 'min', vezes(bau.min))
    escrever(bau, 'max', vezes(bau.max))
  }

  const ajustarPesos = (grupo) => {
    const pesos = new Map()
    if (raridade !== 1) {
      const comNivel = grupo.itens.filter((i) => nivel(i.nome))
      const novo = (i) => i.peso * raridade ** (nivel(i.nome) - 1)
      const antes = comNivel.reduce((s, i) => s + i.peso, 0)
      const depois = comNivel.reduce((s, i) => s + novo(i), 0)
      // A soma continua igual, para a raridade não mudar a chance de outros tipos de item.
      if (depois > 0) for (const i of comNivel) pesos.set(i, (novo(i) * antes) / depois)
    }
    // Grupos misturam categorias. Cada um recebe o fator médio do que contém, para a chance
    // final de um item ser a original vezes o fator, em qualquer profundidade.
    let antes = 0
    let depois = 0
    for (const o of [...grupo.itens, ...grupo.filhos]) {
      const fator = o.nome === undefined ? ajustarPesos(o) : (categorias[categoria(o.nome)] ?? 1)
      const peso = pesos.get(o) ?? o.peso
      antes += peso
      depois += peso * fator
      if (fator !== 1) pesos.set(o, peso * fator)
    }
    for (const [o, peso] of pesos) escrever(o, 'peso', peso)
    return antes > 0 ? depois / antes : 1
  }

  for (const bau of baus) {
    if (conteudoFixo(bau)) continue
    ajustarQuantidade(bau)
    ajustarPesos(bau)
  }
  conferir(original, buf, permitidos)
  return buf
}

// Última barreira antes de gravar: relê o resultado e recusa qualquer mudança fora do previsto.
export function conferir(original, novo, permitidos) {
  if (original.length !== novo.length) throw new Error('O tamanho do arquivo mudou.')
  for (let i = 0; i < novo.length; i++) {
    if (original[i] !== novo[i] && !permitidos.has(i)) throw new Error(`Mudança inesperada na posição ${i}.`)
  }
  const visitar = (g) => {
    const opcoes = [...g.itens, ...g.filhos]
    if (g.max >= 0 && g.min > g.max) throw new Error('Um mínimo ficou maior que o máximo.')
    if (opcoes.length && !opcoes.some((o) => o.peso > 0)) throw new Error('Um grupo ficou sem opções.')
    g.filhos.forEach(visitar)
  }
  lerTabela(novo).baus.forEach(visitar)
}

// Estimativa por baú do mapa: segue mínimos, máximos e pesos, sem simular os limites de repetição.
export function resumir(buf) {
  const { baus, colocados } = lerTabela(buf)
  const r = { baus: 0, fixos: 0, sorteios: 0, niveis: Array(6).fill(0), categorias: {} }
  const somar = (grupo, vezes) => {
    const opcoes = [...grupo.itens, ...grupo.filhos]
    const total = opcoes.reduce((s, o) => s + o.peso, 0)
    if (!total) return
    const sorteios = vezes * (grupo.max < 0 ? grupo.min : (grupo.min + grupo.max) / 2)
    for (const i of grupo.itens) {
      const parte = (sorteios * i.peso) / total
      const n = nivel(i.nome)
      if (n) r.niveis[n - 1] += parte
      const c = categoria(i.nome) ?? 'outros'
      r.categorias[c] = (r.categorias[c] ?? 0) + parte
    }
    for (const f of grupo.filhos) somar(f, (sorteios * f.peso) / total)
  }
  const contados = new Set()
  for (const bau of baus) {
    // Alguns tipos aparecem repetidos na tabela. O mapa conta uma vez só.
    const n = contados.has(bau.hash) ? 0 : (colocados.get(bau.hash) ?? 0)
    contados.add(bau.hash)
    if (conteudoFixo(bau)) {
      r.fixos += n
      continue
    }
    r.baus += n
    r.sorteios += (n * (Math.max(bau.min, 0) + Math.max(bau.max, 0))) / 2
    if (n) somar(bau, n)
  }
  const fracoes = (valores) => {
    const total = valores.reduce((s, v) => s + v, 0)
    return valores.map((v) => (total ? v / total : 0))
  }
  const nomes = Object.keys(r.categorias)
  const partes = fracoes(Object.values(r.categorias))
  return {
    baus: r.baus,
    fixos: r.fixos,
    sorteiosPorBau: r.baus ? r.sorteios / r.baus : 0,
    niveis: fracoes(r.niveis),
    categorias: Object.fromEntries(nomes.map((n, i) => [n, partes[i]]))
  }
}
