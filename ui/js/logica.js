// Regras do painel sem acesso à tela. Script clássico para abrir por file:// sem servidor.
(function (raiz) {
  'use strict'

  const GZMM = (raiz.GZMM = raiz.GZMM || {})

  const ESTADOS = {
    simulacao: {
      titulo: 'Simulação',
      texto: 'Os dados são fictícios. O painel não se comunica com o jogo.'
    },
    conectando: {
      titulo: 'Conectando',
      texto: 'Aguardando a resposta do catálogo.'
    },
    conectado: {
      titulo: 'Conectado',
      texto: 'As duas listas do catálogo foram lidas.'
    },
    parcial: {
      titulo: 'Suporte parcial',
      texto: 'Só parte do catálogo pôde ser lida. Veja os detalhes em Diagnóstico.'
    },
    desconectado: {
      titulo: 'Desconectado',
      texto: 'O jogo não respondeu à consulta.'
    },
    erro: {
      titulo: 'Erro na consulta',
      texto: 'O catálogo não pôde ser lido. Veja os detalhes em Diagnóstico.'
    }
  }

  const ERROS = {
    rede: 'Sem resposta: o serviço está fechado ou o navegador bloqueou o acesso.',
    tempo_esgotado: 'A resposta demorou mais que o limite.',
    json_invalido: 'A resposta não é um JSON válido.',
    formato: 'A resposta não tem os campos esperados.',
    falha_provedor: 'O provedor falhou antes de devolver o catálogo.',
    // Verificação do processo da Steam feita por bridge/ antes de qualquer consulta.
    jogo_fechado: 'O jogo da Steam não está aberto. Abra o jogo e consulte de novo.',
    arc_indisponivel: 'O jogo está aberto, mas não oferece o serviço que lista funções e variáveis.',
    outro_processo: 'Outro programa ocupa a porta do serviço. Nada foi consultado.',
    assinatura_invalida: 'O executável aberto não tem uma assinatura válida. Nada foi consultado.',
    verificacao_falhou: 'Não foi possível conferir o processo do jogo. Nada foi consultado.',
    requer_node_windows: 'A consulta ao jogo só funciona pelo aplicativo local no Windows.'
  }

  const ehTexto = (v) => typeof v === 'string' && v.trim().length > 0

  function semAcentos(valor) {
    return String(valor)
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
  }

  function descreverErro(codigo) {
    const c = String(codigo)
    if (Object.hasOwn(ERROS, c)) return ERROS[c]
    const http = /^http_(\d{3})$/.exec(c)
    if (http) return `O serviço respondeu com o erro HTTP ${http[1]}.`
    const itens = /^itens_invalidos:(\d+)$/.exec(c)
    if (itens) {
      return itens[1] === '1'
        ? '1 item veio incompleto e foi ignorado.'
        : `${itens[1]} itens vieram incompletos e foram ignorados.`
    }
    return `Falha não identificada (${c}).`
  }

  // Quando a causa é conhecida, ela explica melhor que o texto geral do estado.
  function explicarEstado({ estado, erros = {} }) {
    return erros.steam ? descreverErro(erros.steam) : ESTADOS[estado].texto
  }

  function textoParametro(p) {
    if (typeof p === 'string') return p
    try {
      return JSON.stringify(p) ?? String(p)
    } catch {
      return String(p)
    }
  }

  // Converte a resposta do provedor no formato usado pela tela. Nunca lança erro.
  function normalizarCatalogo(bruto, descricoes = {}) {
    if (!bruto || typeof bruto !== 'object' || !Object.hasOwn(ESTADOS, bruto.estado)) {
      return { estado: 'erro', itens: [], erros: { catalogo: 'formato' } }
    }

    const erros = {}
    if (bruto.erros && typeof bruto.erros === 'object') {
      for (const [lista, codigo] of Object.entries(bruto.erros)) erros[lista] = String(codigo)
    }

    const itens = []
    const repeticoes = new Map()
    const adicionar = (lista, tipoItem, montar) => {
      const origem = bruto[lista]
      if (!Array.isArray(origem)) {
        erros[lista] ??= 'formato'
        return
      }
      let descartados = 0
      for (const item of origem) {
        if (!ehTexto(item?.nome)) {
          descartados++
          continue
        }
        const nome = item.nome.trim()
        const chave = `${tipoItem}:${nome}`
        const vez = (repeticoes.get(chave) ?? 0) + 1
        repeticoes.set(chave, vez)
        const descricao = Object.hasOwn(descricoes, nome) ? descricoes[nome] : ''
        const extra = montar(item)
        itens.push({
          id: `${chave}#${vez}`,
          chave,
          tipoItem,
          nome,
          descricao,
          ...extra,
          indice: semAcentos(
            [nome, descricao, tipoItem === 'funcao' ? 'função' : 'variável', extra.tipo ?? '', ...(extra.parametros ?? [])].join(' ')
          )
        })
      }
      if (descartados) erros[lista] ??= `itens_invalidos:${descartados}`
    }

    adicionar('funcoes', 'funcao', (f) => ({
      parametros: Array.isArray(f.parametros) ? f.parametros.map(textoParametro) : []
    }))
    adicionar('variaveis', 'variavel', (v) => ({
      tipo: ehTexto(v.tipo) ? v.tipo.trim() : 'tipo não informado'
    }))

    itens.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR') || a.id.localeCompare(b.id))

    let estado = bruto.estado
    if (estado === 'conectado' && Object.keys(erros).length) estado = 'parcial'
    return { estado, itens, erros }
  }

  // Cada palavra da busca precisa aparecer em algum campo do item.
  function filtrar(itens, busca = '', tipoItem = 'todos') {
    const palavras = semAcentos(busca).split(/\s+/).filter(Boolean)
    return itens.filter(
      (i) => (tipoItem === 'todos' || i.tipoItem === tipoItem) && palavras.every((p) => i.indice.includes(p))
    )
  }

  // Favoritos ficam no armazenamento do navegador, só com nomes. Nenhuma ação é guardada.
  // obterArmazem é uma função porque ler localStorage já pode lançar erro quando está bloqueado.
  function criarFavoritos(obterArmazem, chaveArmazem) {
    let chaves = new Set()
    let persistente = true

    function carregar() {
      let texto
      try {
        texto = obterArmazem().getItem(chaveArmazem) ?? '[]'
      } catch {
        persistente = false
        return
      }
      try {
        const lido = JSON.parse(texto)
        chaves = new Set(Array.isArray(lido) ? lido.filter((c) => /^(funcao|variavel):./.test(c)) : [])
      } catch {
        chaves = new Set()
      }
    }

    function alternar(chave) {
      // Relê antes de gravar para não apagar o que outra aba salvou.
      if (persistente) carregar()
      if (!chaves.delete(chave)) chaves.add(chave)
      try {
        obterArmazem().setItem(chaveArmazem, JSON.stringify([...chaves]))
        persistente = true
      } catch {
        persistente = false
      }
      return chaves.has(chave)
    }

    carregar()
    return {
      alternar,
      recarregar: carregar,
      tem: (chave) => chaves.has(chave),
      lista: () => [...chaves],
      get persistente() {
        return persistente
      }
    }
  }

  // Aplica prazo e descarta respostas antigas quando há mais de uma consulta.
  function criarConsulta(provedor, { limiteMs = 60000 } = {}) {
    let atual = 0
    const falha = (codigo) => ({ estado: 'erro', funcoes: [], variaveis: [], erros: { catalogo: codigo } })
    return async function consultar() {
      const vez = ++atual
      let relogio
      let bruto
      try {
        bruto = await Promise.race([
          Promise.resolve().then(() => provedor.listarCatalogo()),
          new Promise((resolver) => {
            relogio = setTimeout(() => resolver(falha('tempo_esgotado')), limiteMs)
          })
        ])
      } catch {
        bruto = falha('falha_provedor')
      } finally {
        clearTimeout(relogio)
      }
      return vez === atual ? bruto : null
    }
  }

  Object.assign(GZMM, {
    ESTADOS,
    semAcentos,
    descreverErro,
    explicarEstado,
    normalizarCatalogo,
    filtrar,
    criarFavoritos,
    criarConsulta
  })
})(globalThis)
