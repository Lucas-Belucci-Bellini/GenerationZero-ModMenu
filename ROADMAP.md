# Propostas para o menu

**[Aurora GZ 1.0](RELEASE-1.0.md)** · 626 textos, correção do travamento e mecânicas integradas. Projeto em manutenção. Planos e resultados anteriores ficam como histórico.

**Entrega atual: [Aurora GZ](AURORA.md)** — Menu nativo F5 para partida solo, compilado e instalado. Validação de jogabilidade pendente. A versão externa e os testes descritos abaixo são históricos. Não executar os dois menus ao mesmo tempo.


**[Interface integrada e validação](PAINEL.md)** — A versão WebView2 conecta nove ações ao HUD externo, mostra a última gravação local e usa Ctrl + Alt + F5. O navegador comum permanece em simulação. Esta entrega substitui a separação anterior entre ui/ e o painel Windows.


**[Painel durante o jogo e perfis Dropzone](DROPZONE.md)** — O painel Windows já oferece cronômetro e seis atalhos. A ferramenta de perfis aceita texturas de interface com o jogo fechado. Não foi confirmado o carregamento de uma textura real em partida.

**Entrega atual — [Monitor da Steam](INTEGRACAO-STEAM.md).** Execute node bridge/monitor.mjs. GET /api/sessao funciona sem ARC. Manter o diagnóstico da Steam separado do catálogo simulado. O painel em bridge/ está disponível para referência. A integração visual em ui/ continua separada.

> **Alvo obrigatório: Generation Zero original da Steam (GenerationZero_F.exe).** A versão de desenvolvimento e o F9 nativo dela ficam fora do produto. ARC é opcional e não foi detectado no teste com a Steam. Priorizar painel externo independente. Desativar controles sem integração comprovada. Simulação apenas para desenvolvimento, identificada como tal. Esta decisão substitui as propostas anteriores.

As prioridades abaixo são sugestões. Ainda não há framework escolhido nem funções implementadas.

| Etapa | Entrega | Critério de conclusão |
|---|---|---|
| 1. Painel em PT-BR | Busca por nome ou tipo, favoritos, navegação por teclado, tema escuro e estado da conexão | Funciona offline com dados simulados, inclusive sem resultados |
| 2. Catálogo real | Adaptador local para funções e variáveis | Exibe apenas capacidades observadas na sessão e explica falhas |
| 3. Exploração | Posição atual, pontos favoritos com nome e região, copiar coordenadas | Leitura conferida em partida e favoritos preservados após reiniciar |
| 4. Controles | Ajustes visuais reversíveis e atalhos configuráveis | Ler valor anterior, validar intervalo, aplicar uma vez e conferir resultado |
| 5. Integração desktop | Janela compacta sempre visível, opção de segunda tela e atalho sem conflito | Testar foco, escala e modo janela sem bordas antes de prometer sobreposição |
| 6. Perfis | Identificar perfil Steam e de desenvolvimento, backup datado e restauração com prévia | Testar em dados descartáveis com verificação de integridade |

## Ideias para depois

- Mapa com marcadores próprios e filtro por região. Validar projeção e direitos sobre a imagem.
- Histórico local com horário, operação, resultado e opção de limpar.
- Comparação dos catálogos entre versões para apontar funções removidas.
- Painéis de personagem, inventário e missões somente após validar cada operação e seu efeito no progresso.
- Perfis de interface separados dos saves. Nunca reaplicar comandos ao abrir um perfil.

## Primeiro desenho de tela

Topo com nome da sessão e estado textual. Barra lateral com Início, Catálogo, Favoritos e Diagnóstico. Centro com busca e lista. Painel de detalhes com nome original, descrição em português, tipo e disponibilidade. Mostrar “Simulação” enquanto não existir conexão validada.
