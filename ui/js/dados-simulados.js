// Provedor fictício. Os nomes começam com "exemplo" e não existem no jogo nem no ARC.
(function (raiz) {
  'use strict'

  const GZMM = (raiz.GZMM = raiz.GZMM || {})

  const FUNCOES = [
    ['exemploPosicao', [], 'Mostra a posição atual do personagem.'],
    ['exemploDirecaoCamera', [], 'Mostra para onde a câmera está apontada.'],
    ['exemploListarRegioes', [], 'Lista as regiões do mapa.'],
    ['exemploRegiaoAtual', [], 'Informa a região em que o personagem está.'],
    ['exemploDistanciaAte', ['float x', 'float y', 'float z'], 'Calcula a distância até um ponto do mapa.'],
    ['exemploContarMaquinas', ['float raio'], 'Conta as máquinas próximas dentro de um raio.'],
    ['exemploMissaoAtiva', [], 'Mostra o nome da missão em andamento.'],
    ['exemploListarMissoes', ['bool concluidas'], 'Lista as missões, com opção de incluir as concluídas.'],
    ['exemploPesoMochila', [], 'Informa o peso carregado na mochila.'],
    ['exemploMunicaoRestante', ['string arma'], 'Mostra a munição que resta para uma arma.'],
    ['exemploHoraDoJogo', [], 'Informa o horário dentro da partida.'],
    ['exemploPrevisaoTempo', [], 'Mostra a condição do tempo e a próxima mudança.'],
    ['exemploSemDescricao', ['int indice'], '']
  ]

  const VARIAVEIS = [
    ['exemploEscala', 'float', 'Tamanho dos elementos da interface.'],
    ['exemploCampoVisao', 'float', 'Abertura da câmera, em graus.'],
    ['exemploBrilho', 'float', 'Brilho geral da imagem.'],
    ['exemploNeblina', 'bool', 'Liga ou desliga a neblina.'],
    ['exemploMostrarBussola', 'bool', 'Exibe a bússola na tela.'],
    ['exemploMostrarQuadros', 'bool', 'Exibe a contagem de quadros por segundo.'],
    ['exemploVelocidadeRelogio', 'float', 'Ritmo de passagem das horas.'],
    ['exemploLimiteQuadros', 'int', 'Máximo de quadros por segundo.'],
    ['exemploIdioma', 'string', 'Idioma dos textos e das legendas.'],
    ['exemploVolumeRadio', 'float', 'Volume do rádio portátil.'],
    ['exemploSensibilidade', 'float', 'Velocidade da mira ao mover o mouse.']
  ]

  // A descrição em português vive na tela. O contrato do provedor só traz nome e tipo.
  const descricoesSimuladas = Object.fromEntries(
    [...FUNCOES, ...VARIAVEIS].filter((i) => i[2]).map((i) => [i[0], i[2]])
  )

  const catalogo = (estado) => ({
    estado,
    funcoes: FUNCOES.map(([nome, parametros]) => ({ nome, parametros: [...parametros] })),
    variaveis: VARIAVEIS.map(([nome, tipo]) => ({ nome, tipo }))
  })

  const falha = (estado, codigoFuncoes, codigoVariaveis) => ({
    estado,
    funcoes: [],
    variaveis: [],
    erros: { funcoes: codigoFuncoes, variaveis: codigoVariaveis }
  })

  // Resposta de bridge/ quando a verificação do processo impede a consulta.
  const recusa = (motivo) => ({ estado: 'desconectado', funcoes: [], variaveis: [], erros: { steam: motivo } })

  const CENARIOS = {
    completo: { titulo: 'Catálogo completo', responder: () => catalogo('simulacao') },
    vazio: { titulo: 'Catálogo vazio', responder: () => ({ estado: 'simulacao', funcoes: [], variaveis: [] }) },
    grande: {
      titulo: 'Catálogo com 3.000 itens',
      responder: () => ({
        estado: 'simulacao',
        funcoes: Array.from({ length: 2000 }, (_, i) => ({ nome: `exemploFuncao${String(i + 1).padStart(4, '0')}`, parametros: [] })),
        variaveis: Array.from({ length: 1000 }, (_, i) => ({ nome: `exemploVariavel${String(i + 1).padStart(4, '0')}`, tipo: 'float' }))
      })
    },
    conectado: { titulo: 'Conexão completa', responder: () => catalogo('conectado') },
    parcial: {
      titulo: 'Só as variáveis respondem',
      responder: () => ({ ...catalogo('parcial'), funcoes: [], erros: { funcoes: 'json_invalido' } })
    },
    incompleto: {
      titulo: 'Campos ausentes e nomes com HTML',
      responder: () => ({
        estado: 'conectado',
        funcoes: [
          { nome: 'exemploSemParametros' },
          { nome: '<img src=x onerror=alert(1)>', parametros: ['<b>texto</b>', { name: 'raio', type: 'float' }] },
          { parametros: [] },
          null
        ],
        variaveis: [{ nome: 'exemploSemTipo' }, { nome: 42, tipo: 'int' }]
      })
    },
    semArc: { titulo: 'Jogo aberto, sem o serviço ARC', responder: () => recusa('arc_indisponivel') },
    fechado: { titulo: 'Jogo fechado', responder: () => recusa('jogo_fechado') },
    outroProcesso: { titulo: 'Porta ocupada por outro programa', responder: () => recusa('outro_processo') },
    desconectado: { titulo: 'Conexão perdida', responder: () => falha('desconectado', 'rede', 'rede') },
    http: { titulo: 'Erro HTTP 500', responder: () => falha('erro', 'http_500', 'http_500') },
    html: { titulo: 'Resposta em HTML no lugar de JSON', responder: () => falha('erro', 'json_invalido', 'json_invalido') },
    excecao: {
      titulo: 'Provedor com falha interna',
      responder: () => {
        throw new Error('falha simulada')
      }
    },
    lento: { titulo: 'Resposta em 4 segundos', demoraMs: 4000, responder: () => catalogo('simulacao') },
    mudo: { titulo: 'Sem resposta até o limite de 10 segundos', demoraMs: Infinity, responder: () => null }
  }

  function criarProvedorSimulado({ demoraMs = 200 } = {}) {
    let cenario = 'completo'
    return {
      cenarios: Object.entries(CENARIOS).map(([id, c]) => ({ id, titulo: c.titulo })),
      usarCenario(id) {
        if (!Object.hasOwn(CENARIOS, id)) throw new RangeError('Cenário desconhecido')
        cenario = id
      },
      async listarCatalogo() {
        const c = CENARIOS[cenario]
        const espera = c.demoraMs ?? demoraMs
        await new Promise((resolver) => {
          if (Number.isFinite(espera)) setTimeout(resolver, espera)
        })
        return c.responder()
      }
    }
  }

  Object.assign(GZMM, { criarProvedorSimulado, descricoesSimuladas })
})(globalThis)
