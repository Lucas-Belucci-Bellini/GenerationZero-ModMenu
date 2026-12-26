// Tela do painel. Todo texto vindo do provedor entra por textContent, nunca como HTML.
(function (raiz) {
  'use strict'

  const GZMM = raiz.GZMM
  const { ESTADOS, normalizarCatalogo, filtrar, semAcentos, descreverErro, explicarEstado } = GZMM
  const SECOES = { inicio: 'Início', catalogo: 'Catálogo', favoritos: 'Favoritos', diagnostico: 'Diagnóstico' }
  const POR_PAGINA = 200

  const $ = (id) => document.getElementById(id)

  function el(nome, atributos = {}, ...filhos) {
    const no = document.createElement(nome)
    for (const [chave, valor] of Object.entries(atributos)) {
      if (valor === undefined || valor === null || valor === false) continue
      if (chave === 'aoClicar') no.addEventListener('click', valor)
      else no.setAttribute(chave, valor)
    }
    no.append(...filhos)
    return no
  }

  const par = (termo, ...valor) => el('div', {}, el('dt', {}, termo), el('dd', {}, ...valor))
  const contar = (n, um, varios) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`

  function iniciar({ provedor, simulado, nomeSessao, descricoes = {}, limiteMs }) {
    const consulta = GZMM.criarConsulta(provedor, { limiteMs })
    const favoritos = GZMM.criarFavoritos(() => raiz.localStorage, `gzmm.favoritos.${simulado ? 'simulacao' : 'jogo'}`)

    const st = {
      secao: 'inicio',
      catalogo: { estado: 'conectando', itens: [], erros: {} },
      carregando: true,
      ultima: null,
      filtros: { catalogo: { busca: '', tipo: 'todos' }, favoritos: { busca: '', tipo: 'todos' } },
      selecionado: null,
      foco: null,
      limite: POR_PAGINA
    }

    const emLista = () => st.secao === 'catalogo' || st.secao === 'favoritos'

    // ---- Dados da seção aberta

    function itensFavoritos() {
      const presentes = st.catalogo.itens.filter((i) => favoritos.tem(i.chave))
      const chaves = new Set(presentes.map((i) => i.chave))
      const ausentes = favoritos
        .lista()
        .filter((c) => !chaves.has(c))
        .map((chave) => {
          const corte = chave.indexOf(':')
          const nome = chave.slice(corte + 1)
          const descricao = Object.hasOwn(descricoes, nome) ? descricoes[nome] : ''
          const tipoItem = chave.slice(0, corte)
          const indice = semAcentos(`${nome} ${descricao} ${tipoItem === 'funcao' ? 'função' : 'variável'}`)
          // Mesmo id do item presente, para manter a seleção quando a conexão cai ou volta.
          return { id: `${chave}#1`, chave, tipoItem, nome, descricao, ausente: true, indice }
        })
      return [...presentes, ...ausentes].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    }

    const base = () => (st.secao === 'favoritos' ? itensFavoritos() : st.catalogo.itens)

    function visiveis() {
      const { busca, tipo } = st.filtros[st.secao]
      return filtrar(base(), busca, tipo)
    }

    // ---- Topo, início e diagnóstico

    function desenharTopo() {
      const chave = st.carregando ? 'conectando' : st.catalogo.estado
      const titulo = ESTADOS[chave].titulo
      const estado = $('estado')
      estado.dataset.estado = chave
      const texto = simulado && chave !== 'simulacao' ? `Simulação: ${titulo.toLowerCase()}` : titulo
      if (estado.textContent !== texto) estado.textContent = texto
      $('sessao').textContent = nomeSessao
      $('consultar').setAttribute('aria-disabled', String(st.carregando))
    }

    function totais() {
      const funcoes = st.catalogo.itens.filter((i) => i.tipoItem === 'funcao').length
      return { funcoes, variaveis: st.catalogo.itens.length - funcoes }
    }

    function desenharInicio() {
      const visto = st.carregando ? { estado: 'conectando' } : st.catalogo
      const { funcoes, variaveis } = totais()
      const nFavoritos = favoritos.lista().length
      $('titulo-inicio').textContent = ESTADOS[visto.estado].titulo
      $('texto-inicio').textContent = explicarEstado(visto)
      $('contagens').replaceChildren(
        par(funcoes === 1 ? 'função' : 'funções', funcoes.toLocaleString('pt-BR')),
        par(variaveis === 1 ? 'variável' : 'variáveis', variaveis.toLocaleString('pt-BR')),
        par(nFavoritos === 1 ? 'favorito' : 'favoritos', nFavoritos.toLocaleString('pt-BR'))
      )
    }

    function desenharDiagnostico() {
      const { titulo } = ESTADOS[st.carregando ? 'conectando' : st.catalogo.estado]
      const { funcoes, variaveis } = totais()
      $('diagnostico').replaceChildren(
        par('Estado', titulo),
        par('Origem dos dados', nomeSessao),
        par('Última consulta', st.ultima ? `${st.ultima.hora}, em ${st.ultima.duracao.toLocaleString('pt-BR')} ms` : 'Ainda não concluída'),
        par('Itens lidos', `${contar(funcoes, 'função', 'funções')} e ${contar(variaveis, 'variável', 'variáveis')}`),
        par('Favoritos', favoritos.persistente ? 'Salvos neste navegador.' : 'O navegador bloqueou o armazenamento. Eles somem ao fechar a página.'),
        ...(simulado ? [par('Rede', 'Bloqueada nesta página. Nenhuma consulta chega ao jogo.')] : [])
      )
      const rotulos = { funcoes: 'Funções', variaveis: 'Variáveis', catalogo: 'Catálogo', steam: 'Jogo' }
      const problemas = Object.entries(st.catalogo.erros).map(([lista, codigo]) =>
        el('li', {}, `${Object.hasOwn(rotulos, lista) ? rotulos[lista] : lista}: ${descreverErro(codigo)}`)
      )
      $('problemas').replaceChildren(...(problemas.length ? problemas : [el('li', {}, st.carregando ? 'Consulta em andamento.' : 'Nenhum.')]))
    }

    // ---- Lista

    function resumo(item) {
      if (item.ausente) return 'Fora do catálogo'
      if (item.tipoItem === 'variavel') return `Variável, ${item.tipo}`
      return item.parametros.length ? `Função, ${contar(item.parametros.length, 'parâmetro', 'parâmetros')}` : 'Função'
    }

    function linha(item) {
      const marcado = favoritos.tem(item.chave)
      const ativo = item.id === st.foco
      return el(
        'li',
        { class: 'linha' },
        el(
          'button',
          { type: 'button', class: 'item', 'data-id': item.id, tabindex: ativo ? 0 : -1, 'aria-current': item.id === st.selecionado ? 'true' : null },
          el('span', { class: 'nome', translate: 'no' }, item.nome),
          el('span', { class: 'meta' }, resumo(item)),
          el('span', { class: 'descricao' }, item.descricao || 'Ainda sem descrição em português.')
        ),
        el(
          'button',
          { type: 'button', class: 'estrela', 'data-id': item.id, tabindex: ativo ? 0 : -1, 'aria-pressed': String(marcado), 'aria-label': `Favorito: ${item.nome}` },
          marcado ? '★' : '☆'
        )
      )
    }

    function mensagemVazia() {
      const { busca, tipo } = st.filtros[st.secao]
      const reconsultar = el('button', { type: 'button', class: 'botao', aoClicar: pedirConsulta }, 'Consultar de novo')
      if (base().length) {
        const limpar = el('button', { type: 'button', class: 'botao', aoClicar: limparFiltros }, 'Limpar busca e filtro')
        const alvo = busca.trim() ? `Nada encontrado para “${busca.trim()}”` : `Nenhuma ${tipo === 'funcao' ? 'função' : 'variável'} nesta lista`
        return [alvo, 'Tente outra parte do nome ou mostre todos os tipos.', limpar]
      }
      if (st.secao === 'favoritos') {
        return ['Nenhum favorito ainda', 'No catálogo, marque a estrela de um item ou pressione F com ele em foco.', el('a', { class: 'botao', href: '#catalogo' }, 'Abrir o catálogo')]
      }
      if (st.carregando) return [ESTADOS.conectando.titulo, ESTADOS.conectando.texto]
      const { estado } = st.catalogo
      if (estado === 'conectado' || estado === 'simulacao') {
        return ['O catálogo veio vazio', 'A consulta funcionou, mas não trouxe funções nem variáveis.', reconsultar]
      }
      return [ESTADOS[estado].titulo, explicarEstado(st.catalogo), reconsultar]
    }

    function desenharLista() {
      const itens = visiveis()
      const mostrados = itens.slice(0, st.limite)
      if (!mostrados.some((i) => i.id === st.foco)) st.foco = mostrados[0]?.id ?? null

      $('titulo-lista').textContent = SECOES[st.secao]
      const total = base().length
      $('contagem').textContent =
        itens.length === total ? contar(total, 'item', 'itens') : `${itens.length.toLocaleString('pt-BR')} de ${contar(total, 'item', 'itens')}`
      $('lista').replaceChildren(...mostrados.map(linha))
      $('lista').hidden = !mostrados.length
      $('lista').setAttribute('aria-busy', String(st.carregando))

      const restantes = itens.length - mostrados.length
      $('mais').hidden = !restantes
      $('mais').textContent = `Mostrar mais ${Math.min(restantes, POR_PAGINA)} de ${restantes.toLocaleString('pt-BR')} restantes`

      $('vazio').hidden = itens.length > 0
      if (itens.length) {
        $('vazio').replaceChildren()
      } else {
        const [titulo, texto, acao] = mensagemVazia()
        $('vazio').replaceChildren(el('h3', {}, titulo), el('p', {}, texto), ...(acao ? [acao] : []))
      }
      desenharDetalhes()
    }

    function disponibilidade(item) {
      if (item.ausente) return 'Não apareceu na última consulta.'
      if (provedor.executar) return 'Controle local do painel Windows.'
      return simulado ? 'Fictícia. Serve só para testar a tela.' : 'Apareceu na última consulta. O funcionamento não foi testado.'
    }

    function desenharDetalhes() {
      const item = base().find((i) => i.id === st.selecionado)
      if (!item) {
        $('detalhes').replaceChildren(el('p', { class: 'instrucao' }, 'Escolha um item da lista para ver os detalhes.'))
        return
      }
      const ficha = el('dl', { class: 'ficha' }, par('Tipo', item.tipoItem === 'funcao' ? 'Função' : 'Variável'))
      if (!item.ausente) {
        if (item.tipoItem === 'variavel') ficha.append(par('Formato do valor', el('code', { translate: 'no' }, item.tipo)))
        else {
          const valores = item.parametros.map((p) => el('div', {}, el('code', { translate: 'no' }, p)))
          ficha.append(par('Parâmetros', ...(valores.length ? valores : ['Nenhum'])))
        }
      }
      ficha.append(par('Disponibilidade', disponibilidade(item)))
      const marcado = favoritos.tem(item.chave)
      $('detalhes').replaceChildren(
        el('h2', { translate: 'no' }, item.nome),
        el('p', {}, item.descricao || 'Ainda sem descrição em português.'),
        ficha,
        el(
          'button',
          {
            type: 'button',
            class: 'botao',
            aoClicar: () => {
              alternarFavorito(item)
              $('detalhes').querySelector('button')?.focus()
            }
          },
          marcado ? 'Remover dos favoritos' : 'Adicionar aos favoritos'
        )
      )
      if (!item.ausente && provedor.executar) {
        $('detalhes').append(el('button', { type:'button', class:'botao principal', aoClicar:()=>provedor.executar(item.nome) }, 'Executar no painel'))
      }
    }

    // ---- Ações

    function botaoDaLinha(id, classe = 'item') {
      return [...$('lista').querySelectorAll(`.${classe}`)].find((b) => b.dataset.id === id)
    }

    // Atualiza só as linhas afetadas, para o foco continuar no mesmo botão.
    function ativarLinha(id, { selecionar = false } = {}) {
      st.foco = id
      if (selecionar) st.selecionado = id
      for (const botao of $('lista').querySelectorAll('button')) {
        botao.tabIndex = botao.dataset.id === id ? 0 : -1
        if (selecionar && botao.classList.contains('item')) {
          if (botao.dataset.id === id) botao.setAttribute('aria-current', 'true')
          else botao.removeAttribute('aria-current')
        }
      }
      if (selecionar) desenharDetalhes()
    }

    function alternarFavorito(item) {
      const antes = visiveis()
      const posicao = antes.findIndex((i) => i.id === item.id)
      const classe = document.activeElement?.classList.contains('estrela') ? 'estrela' : 'item'
      const focoNaLista = $('lista').contains(document.activeElement)
      favoritos.alternar(item.chave)
      $('aviso-favoritos').textContent = favoritos.persistente ? '' : 'O navegador bloqueou o armazenamento. Os favoritos somem ao fechar a página.'
      if (st.secao === 'favoritos') {
        const depois = visiveis()
        st.foco = depois[Math.min(posicao, depois.length - 1)]?.id ?? null
      }
      desenharLista()
      if (focoNaLista) (botaoDaLinha(st.foco, classe) ?? $('busca')).focus()
    }

    function limparFiltros() {
      st.filtros[st.secao] = { busca: '', tipo: 'todos' }
      sincronizarFiltros()
      desenharLista()
      $('busca').focus()
    }

    function sincronizarFiltros() {
      const { busca, tipo } = st.filtros[st.secao]
      $('busca').value = busca
      document.querySelector(`input[name="tipo"][value="${tipo}"]`).checked = true
      voltarAoInicioDaLista()
    }

    function voltarAoInicioDaLista() {
      st.limite = POR_PAGINA
      $('lista').parentElement.scrollTop = 0
    }

    function desenharSecao() {
      $('secao-inicio').hidden = st.secao !== 'inicio'
      $('secao-lista').hidden = !emLista()
      $('secao-diagnostico').hidden = st.secao !== 'diagnostico'
      $('detalhes').hidden = !emLista()
      for (const link of document.querySelectorAll('.secoes a')) {
        if (link.hash === `#${st.secao}`) link.setAttribute('aria-current', 'page')
        else link.removeAttribute('aria-current')
      }
      document.title = `${SECOES[st.secao]} | Painel de mods | Generation Zero`
      if (st.secao === 'inicio') desenharInicio()
      else if (st.secao === 'diagnostico') desenharDiagnostico()
      else desenharLista()
    }

    function abrirSecaoDoEndereco() {
      const pedida = raiz.location.hash.slice(1)
      if (pedida && !Object.hasOwn(SECOES, pedida)) return
      st.secao = pedida || 'inicio'
      if (emLista()) sincronizarFiltros()
      desenharSecao()
    }

    // Redesenhar por causa de uma consulta não pode tirar o foco de quem está na lista.
    function redesenhar() {
      const ativo = document.activeElement
      const naLista = $('lista').contains(ativo)
      const perdivel = naLista || $('vazio').contains(ativo) || $('detalhes').contains(ativo)
      const { id } = ativo?.dataset ?? {}
      const classe = ativo?.classList.contains('estrela') ? 'estrela' : 'item'
      desenharTopo()
      desenharSecao()
      if (perdivel && !document.contains(ativo)) (botaoDaLinha(naLista ? id : st.foco, classe) ?? $('consultar')).focus()
    }

    async function consultar() {
      const inicio = performance.now()
      st.carregando = true
      redesenhar()
      const bruto = await consulta()
      if (bruto === null) return
      st.catalogo = normalizarCatalogo(bruto, descricoes)
      st.carregando = false
      st.ultima = { hora: new Date().toLocaleTimeString('pt-BR'), duracao: Math.round(performance.now() - inicio) }
      redesenhar()
    }

    // aria-disabled mantém o foco no botão, ao contrário de disabled.
    function pedirConsulta() {
      if (!st.carregando) consultar()
    }

    // ---- Eventos

    $('consultar').addEventListener('click', pedirConsulta)

    $('busca').addEventListener('input', () => {
      st.filtros[st.secao].busca = $('busca').value
      voltarAoInicioDaLista()
      desenharLista()
    })

    $('busca').addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && $('busca').value) {
        e.preventDefault()
        $('busca').value = ''
        $('busca').dispatchEvent(new Event('input'))
      } else if (e.key === 'ArrowDown' || e.key === 'Enter') {
        const primeiro = $('lista').querySelector('.item')
        if (!primeiro || e.isComposing) return
        e.preventDefault()
        ativarLinha(primeiro.dataset.id, { selecionar: true })
        primeiro.focus()
      }
    })

    for (const opcao of document.querySelectorAll('input[name="tipo"]')) {
      opcao.addEventListener('change', () => {
        st.filtros[st.secao].tipo = opcao.value
        voltarAoInicioDaLista()
        desenharLista()
      })
    }

    $('lista').addEventListener('click', (e) => {
      const botao = e.target.closest('button')
      if (!botao) return
      const item = visiveis().find((i) => i.id === botao.dataset.id)
      if (!item) return
      if (botao.classList.contains('estrela')) {
        st.foco = item.id
        alternarFavorito(item)
      } else {
        ativarLinha(item.id, { selecionar: true })
      }
    })

    $('lista').addEventListener('keydown', (e) => {
      const botao = e.target.closest('button')
      if (!botao || e.ctrlKey || e.altKey || e.metaKey) return
      if (e.key === 'f' || e.key === 'F') {
        const item = visiveis().find((i) => i.id === botao.dataset.id)
        if (item && !e.repeat) alternarFavorito(item)
        return
      }
      const classe = botao.classList.contains('estrela') ? 'estrela' : 'item'
      const pares = () => [...$('lista').querySelectorAll(`.${classe}`)]
      let botoes = pares()
      const atual = botoes.indexOf(botao)
      const destino = { ArrowDown: atual + 1, ArrowUp: atual - 1, Home: 0, End: botoes.length - 1 }[e.key]
      if (destino === undefined) return
      e.preventDefault()
      if (destino < 0) {
        $('busca').focus()
        return
      }
      if (destino >= botoes.length) {
        if ($('mais').hidden) return
        st.limite += POR_PAGINA
        desenharLista()
        botoes = pares()
      }
      ativarLinha(botoes[destino].dataset.id, { selecionar: true })
      botoes[destino].focus()
    })

    $('mais').addEventListener('click', () => {
      const primeiroNovo = st.limite
      st.limite += POR_PAGINA
      desenharLista()
      const botao = $('lista').querySelectorAll('.item')[primeiroNovo]
      ativarLinha(botao.dataset.id)
      botao.focus()
    })

    document.addEventListener('keydown', (e) => {
      if (e.key !== '/' || e.ctrlKey || e.altKey || e.metaKey || e.target.matches('input[type="search"], select')) return
      e.preventDefault()
      if (!emLista()) {
        raiz.history.pushState(null, '', '#catalogo')
        abrirSecaoDoEndereco()
      }
      $('busca').focus()
      $('busca').select()
    })

    raiz.addEventListener('hashchange', abrirSecaoDoEndereco)
    raiz.addEventListener('popstate', abrirSecaoDoEndereco)
    raiz.addEventListener('storage', () => {
      favoritos.recarregar()
      redesenhar()
    })

    if (simulado && provedor.cenarios) {
      $('simulador').hidden = false
      $('cenario').append(...provedor.cenarios.map((c) => el('option', { value: c.id }, c.titulo)))
      // O navegador pode lembrar a opção anterior ao recarregar. O provedor sempre recomeça na primeira.
      $('cenario').selectedIndex = 0
      $('cenario').addEventListener('change', () => {
        provedor.usarCenario($('cenario').value)
        consultar()
      })
    }

    abrirSecaoDoEndereco()
    consultar()
  }

  // Ponto de troca: a integração passa aqui o provedor de bridge/ com simulado: false.
  if (raiz.chrome?.webview) {
    const canal = raiz.chrome.webview
    const acoes = [
      [101,'Iniciar ou pausar','Cronômetro independente da pausa do jogo.','F7'],
      [102,'Marcar tempo','Guarda a leitura atual do cronômetro.','F8'],
      [103,'Zerar tempo','Apaga a marca e zera o cronômetro.','F9'],
      [98,'Contar item','Acrescenta uma unidade ao contador manual da sessão.','F4'],
      [97,'Zerar contador','Limpa a contagem manual.'],
      [100,'Exibir ou ocultar HUD','Alterna a visibilidade do painel externo.','F6'],
      [104,'Mudar canto','Move o painel para o próximo canto.','F10'],
      [105,'Modo compacto','Alterna entre os dois tamanhos do painel.','F11'],
      [96,'Mudar opacidade','Alterna a transparência do painel externo.']
    ]
    const enviar = id => canal.postMessage(String(id))
    const provedor = {
      async listarCatalogo() {
        return { estado:'conectado', funcoes:acoes.map(([,nome])=>({nome,parametros:[]})), variaveis:[] }
      },
      executar(nome) {
        const acao=acoes.find(a=>a[1]===nome)
        if (acao) enviar(acao[0])
      }
    }
    ESTADOS.conectado.titulo = 'Painel da sessão'
    ESTADOS.conectado.texto = 'Ctrl + Alt + F5 volta ao jogo. Os controles atuam no HUD externo. A partida não é pausada.'
    const status = el('p',{class:'abertura'},'Aguardando painel…')
    const grupo = el('div',{class:'acoes-sessao'})
    for (const [id,nome,descricao,tecla] of acoes) {
      grupo.append(el('button',{type:'button',class:'botao',title:descricao,aoClicar:()=>enviar(id)},nome+(tecla?' · '+tecla:'')))
    }
    $('texto-inicio').after(status,grupo,el('p',{},'Atalhos com Ctrl + Alt. O contador é manual e não lê o inventário.'))
    document.querySelector('.conexao').append(el('button',{type:'button',class:'botao principal',aoClicar:()=>enviar('voltar')},'Voltar ao jogo'))
    canal.addEventListener('message',e=>{status.textContent=e.data})
    iniciar({provedor,simulado:false,nomeSessao:'Generation Zero · Steam · HUD local',descricoes:Object.fromEntries(acoes.map(([,n,d])=>[n,d]))})
    enviar('pronto')
    return
  }
  iniciar({
    provedor: GZMM.criarProvedorSimulado(),
    simulado: true,
    limiteMs: 10000,
    nomeSessao: 'Dados fictícios, sem jogo',
    descricoes: GZMM.descricoesSimuladas
  })
})(globalThis)
