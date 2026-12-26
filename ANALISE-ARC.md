# Generation Zero e Apex Remote Console

> **Alvo obrigatório: Generation Zero original da Steam (GenerationZero_F.exe).** A versão de desenvolvimento e o F9 nativo dela ficam fora do produto. ARC é opcional e não foi detectado no teste com a Steam. Priorizar painel externo independente. Desativar controles sem integração comprovada. Simulação apenas para desenvolvimento, identificada como tal. Esta decisão substitui as propostas anteriores.

## Decisão proposta

Construir um painel local em português e validar primeiro a leitura de dados. O ARC demonstra que um cliente separado pode conversar com a versão de desenvolvimento via HTTP. Isso permite testar a integração antes de investir em uma sobreposição dentro do jogo.

Há três peças distintas. O executável de desenvolvimento hospeda a sessão de jogo. O README atribui ao F9 a abertura do menu interno. As páginas console/console.html (V1) e arc/console.html (V2) são clientes externos. Alterar o HTML não implica alterar o menu nativo. Não encontrei o código-fonte do menu nativo no pacote. A versão comercial GenerationZero_F.exe ainda precisa ser avaliada separadamente.

## Evidências locais

Comparei por SHA-256 os 70 arquivos HTML e JavaScript das duas pastas do pacote COPYTOGAMEFOLDER com os instalados. Todos coincidiram. Os caminhos abaixo são relativos à raiz do jogo.

| Indicador no console.html | V1 | V2 |
|---|---:|---:|
| Ocorrências de abertura de button | 390 | 297 |
| Ocorrências de abertura de input | 902 | 106 |
| Chamadas textuais a SendEvent | 282 | 159 |
| Chamadas textuais a RunConsoleCommand | 89 | 60 |
| Scripts HTTPS externos | 3 | 1 |

Contagem textual após remover comentários HTML. Inclui possíveis modelos e repetições, exclui controles gerados por scripts externos. Os totais não medem comandos únicos ou disponíveis.

### V1

- console/script.js, linhas 182, 279, 385–399 e 561–569. Usa jQuery para sondar a conexão e enviar consultas. O destino recebe a porta 8000 por padrão.
- console/map.js e console/console.html. Referência para navegação em mapa. Leaflet, seu complemento e jQuery são carregados de serviços externos. Uma interface offline precisa resolver essas dependências localmente.
- console/data_*.js. Exemplos de organização por missão, equipamento, progressão e coletáveis. Comparar a cobertura antes de descartar a V1.

### V2

- arc/scripts/system/arc_helpers.js, linhas 1–10, 80–110 e 146–164. O destino padrão é localhost:8000. A página aceita destinos configuráveis e vários alvos. A sondagem repete após cerca de 1,1 segundo. Receber uma resposta da raiz não identifica o jogo.
- No mesmo arquivo, linhas 237–259 e 337–382, SendEvent monta um comando de console. RunConsoleCommandCallback usa fetch e interpreta JSON. A posição é consultada por função separada. Linhas 424–438 tratam de variáveis.
- arc/scripts/console_commander/console_commander_functions.js, linhas 171–210. As listas usam localhost:8000 fixo mesmo com outro destino selecionado. Nosso cliente deve manter uma única configuração de conexão.
- arc/scripts/project_settings.js e system/ dentro de arc/scripts. Há armazenamento local, layouts, temas, atalhos, filtros, ações personalizadas, histórico e reenvio. A opção de reenvio automático em resubmit_controls.js começa desativada. Recomendo restaurar apenas preferências visuais ao reconectar.
- arc/scripts/player_teleport.js organiza locais por região. Há 12 arquivos data_*.js, além de módulos de personagem, loot, IA e guerra estratégica. São pistas para desenhar categorias. A presença de um botão não prova suporte na versão instalada.
- A V2 carrega jQuery local e um carregador de fontes externo. Não encontrei arquivos LICENSE ou COPYING nas pastas dos consoles. Reimplementar a interface com código e arte próprios e conferir as licenças antes de incorporar dependências.

## Contrato observado no cliente

| GET relativo ao destino local | O que o cliente espera | Uso proposto |
|---|---|---|
| / | Resposta HTTP | Sinal preliminar |
| /function_list | result.functions com name e parameters | Catálogo pesquisável |
| /variable_list | result.variables com name e type | Catálogo tipado |
| /get/{nome} | Dados de uma variável | Verificar formato por versão |
| /invoke/getplayerpositionandcameradirection | result.return | Mostrar posição após validar suporte |
| /set/{nome}/{valor} | Alteração de estado | Fora da primeira etapa |
| /invoke/consolerun/{comando} | Resposta de comando | Fora da primeira etapa |

O protocolo usa GET inclusive para mudanças. Separar leitura e escrita por operação. Evitar repetição automática de ações, destinos vindos da URL e envio de texto arbitrário. Não publicar a ponte na rede. Um cliente de navegador pode encontrar restrições de origem. Validar antes de escolher entre navegador e aplicativo desktop.

## Limite da análise

Análise estática. O jogo estava fechado durante a inspeção. Não houve chamadas à API, mudança de save, teste de F9 ou confirmação de comandos disponíveis nesta etapa. Ver [plano de validação](VALIDACAO.md).
