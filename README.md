# Generation Zero Mod Menu

**Entrega atual: [Aurora GZ](AURORA.md)** — Menu nativo F5 para partida solo, compilado e instalado. Validação de jogabilidade pendente. A versão externa e os testes descritos abaixo são históricos. Não executar os dois menus ao mesmo tempo.


**[Interface integrada e validação](PAINEL.md)** — A versão WebView2 conecta nove ações ao HUD externo, mostra a última gravação local e usa Ctrl + Alt + F5. O navegador comum permanece em simulação. Esta entrega substitui a separação anterior entre ui/ e o painel Windows.


**[Painel durante o jogo e perfis Dropzone](DROPZONE.md)** — O painel Windows já oferece cronômetro e seis atalhos. A ferramenta de perfis aceita texturas de interface com o jogo fechado. Não foi confirmado o carregamento de uma textura real em partida.

**Entrega atual — [Monitor da Steam](INTEGRACAO-STEAM.md).** Execute node bridge/monitor.mjs. GET /api/sessao funciona sem ARC. Manter o diagnóstico da Steam separado do catálogo simulado. O painel em bridge/ está disponível para referência. A integração visual em ui/ continua separada.

> **Alvo obrigatório: Generation Zero original da Steam (GenerationZero_F.exe).** A versão de desenvolvimento e o F9 nativo dela ficam fora do produto. ARC é opcional e não foi detectado no teste com a Steam. Priorizar painel externo independente. Desativar controles sem integração comprovada. Simulação apenas para desenvolvimento, identificada como tal. Esta decisão substitui as propostas anteriores.

Projeto independente para criar um menu de mods para Generation Zero no PC.

## Primeiro objetivo

Criar um protótipo navegável em português com busca de opções e indicação de quais funções estão ativas. A primeira versão usará dados simulados para testar a interface sem modificar o jogo.

## Desenvolvimento

O projeto está na fase de planejamento. Ainda não há uma versão executável.

- Validar a navegação por teclado e mouse.
- Investigar a compatibilidade com a versão instalada do jogo.
- Testar a integração em um perfil separado, preservando o progresso original.

## Arquivos locais

Mantenha a instalação do jogo, pacotes de terceiros, saves e credenciais fora do repositório.

## Documentação compartilhada

- [Andamento e tarefas](STATUS.md)
- [Análise técnica dos consoles](ANALISE-ARC.md)
- [Funcionalidades propostas](ROADMAP.md)
- [Plano de testes](VALIDACAO.md)
- [Guia para Claude](CLAUDE.md)
- [Adaptador ARC e testes](bridge/README.md)
