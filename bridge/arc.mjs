// Adaptador ESM para navegador e Node. Sem efeitos ao importar.
const origem = 'http://127.0.0.1:8000'
const texto = v => typeof v === 'string' && v.trim().length > 0

function normalizar(item, chave) {
  if (!texto(item?.name)) return null
  const nome = item.name.trim()
  if (chave === 'variables') {
    return texto(item.type) ? { nome, tipo: item.type.trim() } : null
  }
  const p = item.parameters
  if (!Array.isArray(p) && typeof p !== 'string') return null
  // Não separar por vírgulas sem conhecer a gramática das assinaturas.
  return { nome, parametros: Array.isArray(p) ? p : (p.trim() ? [p.trim()] : []) }
}

export function criarProvedor({ requisitar, verificar = verificarLocal, limiteMs = 2500 } = {}) {
  if (!Number.isInteger(limiteMs) || limiteMs < 1 || limiteMs > 60000) {
    throw new RangeError('Prazo inválido')
  }
  async function consultar(chave, rota) {
    const signal = AbortSignal.timeout(limiteMs)
    try {
      const resposta = await (requisitar ?? globalThis.fetch)(origem + rota, {
        method: 'GET', credentials: 'omit', redirect: 'error',
        cache: 'no-store', referrerPolicy: 'no-referrer', signal
      })
      if (!resposta.ok) return { erro: 'http_' + resposta.status }
      const dados = await resposta.json()
      const itens = dados?.result?.[chave]
      if (!Array.isArray(itens)) return { erro: 'formato' }
      const lista = itens.map(i => normalizar(i, chave)).filter(Boolean)
      if (itens.length && !lista.length) return { erro: 'formato' }
      return { lista, descartados: itens.length - lista.length }
    } catch (e) {
      if (signal.aborted) return { erro: 'tempo_esgotado' }
      if (e instanceof SyntaxError) return { erro: 'json_invalido' }
      return { erro: 'rede' }
    }
  }

  async function listarCatalogo() {
    if (!requisitar) {
      const motivo = await verificar().catch(() => 'verificacao_falhou')
      if (motivo !== 'steam_ok') {
        return { estado: 'desconectado', funcoes: [], variaveis: [], erros: { steam: motivo } }
      }
    }
    const [f, v] = await Promise.all([
      consultar('functions', '/function_list'),
      consultar('variables', '/variable_list')
    ])
    const erros = {}
    for (const [nome, r] of [['funcoes', f], ['variaveis', v]]) {
      if (r.erro) erros[nome] = r.erro
      else if (r.descartados) erros[nome] = 'itens_invalidos:' + r.descartados
    }
    let estado = 'conectado'
    if (!f.lista && !v.lista) {
      estado = Object.values(erros).every(e => ['rede', 'tempo_esgotado'].includes(e))
        ? 'desconectado' : 'erro'
    } else if (Object.keys(erros).length) estado = 'parcial'
    return { estado, funcoes: f.lista ?? [], variaveis: v.lista ?? [], erros }
  }
  return { listarCatalogo }
}

export const { listarCatalogo } = criarProvedor()

async function verificarLocal() {
  if (globalThis.process?.platform !== 'win32' || !globalThis.process?.versions?.node) {
    return 'requer_node_windows'
  }
  const { verificarSteam } = await import('./steam.mjs')
  return verificarSteam()
}
