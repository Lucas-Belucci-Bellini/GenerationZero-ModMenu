# Diário de trabalho

**[Aurora 1.1](RELEASE-1.1.md)** · Seletor em Configurações → Idioma / Language. Padrão pt-BR, opção en. Aplique nativo/bilingue.cjs após as mecânicas. Teste isolado de troca e persistência aprovado. Falta validar em partida. Registros anteriores abaixo.

**[Aurora GZ 1.0](RELEASE-1.0.md)** · 626 textos, correção do travamento e mecânicas integradas. Projeto em manutenção. Planos e resultados anteriores ficam como histórico.

O jogador confirmou em partida a persistência de itens, qualidade e pontos após salvar e reabrir, a entrega no armazém da base, a criação em quantidade, as formações, os grupos e os demais controles herdados.

**[Causa das quedas encontrada, itens e spawn](MECANICAS-STATUS.md)** · Entrega do Claude em 26/12/2026, na branch feat/spawn. O menu aberto retinha a pintura da janela e o vigia do jogo encerrava o processo após 10 segundos. Correção, itens e spawn instalados. Entrega de itens na mochila confirmada em partida. Troca de qualidade das armas equipadas e pontos de projetos aceitos pelo jogo na sessão das 17h26 às 20h04, que terminou sem queda. Persistência confirmada pelo jogador. README reescrito.

**[Teste em partida e diagnóstico atualizado](TESTE-PTBR.md)** · Versão PT-BR instalada. Correção de pintura integrada com os 626 textos. Resultados anteriores abaixo.

**[Divisão de trabalho atual](MECANICAS-CLAUDE.md)** — Claude desenvolve as mecânicas. Codex integra, traduz e valida. F5 confirmado em partida na versão inicial.


**Entrega atual: [Aurora GZ](AURORA.md)** — Menu nativo F5 para partida solo, compilado e instalado. Validação em partida informada pelo jogador. A versão externa e os testes descritos abaixo são históricos. Não executar os dois menus ao mesmo tempo.


**[Interface integrada e validação](PAINEL.md)** — A versão WebView2 conecta nove ações ao HUD externo, mostra a última gravação local e usa Ctrl + Alt + F5. O navegador comum permanece em simulação. Esta entrega substitui a separação anterior entre ui/ e o painel Windows.


**[Painel durante o jogo e perfis Dropzone](DROPZONE.md)** — O painel Windows já oferece cronômetro e seis atalhos. A ferramenta de perfis aceita texturas de interface com o jogo fechado. Não foi confirmado o carregamento de uma textura real em partida.

**Entrega atual — [Monitor da Steam](INTEGRACAO-STEAM.md).** Execute node bridge/monitor.mjs. GET /api/sessao funciona sem ARC. Manter o diagnóstico da Steam separado do catálogo simulado. O painel em bridge/ está disponível para referência. A integração visual em ui/ continua separada.

> **Alvo obrigatório: Generation Zero original da Steam (GenerationZero_F.exe).** A versão de desenvolvimento e o F9 nativo dela ficam fora do produto. ARC é opcional e não foi detectado no teste com a Steam. Priorizar painel externo independente. Desativar controles sem integração comprovada. Simulação apenas para desenvolvimento, identificada como tal. Esta decisão substitui as propostas anteriores.

## 26/12/2026 — preparação e análise

- Instalados e verificados 862 arquivos do pacote na pasta local do jogo, sem substituir arquivos existentes. Os erros de DLL não reapareceram na abertura pela pasta correta.
- O executável modificado abriu e exibiu informações de desenvolvimento. Assinatura com HashMismatch. O Defender não detectou ameaça no executável examinado, o que não comprova segurança. A abertura do menu por F9 ficou sem confirmação.
- Identificadas as pastas Saves/<perfil> e Saves/delivery_inHouseDevBranchCata/<perfil> em Documentos/Avalanche Studios/GenerationZero. Backup de ambas em Backup-GZ-20261226-135525, fora do Git. Copiados savegame e savegame.bac da Steam para o perfil de desenvolvimento com o jogo fechado. Hashes conferidos. Carregamento do progresso ainda sem confirmação.
- Criado o repositório privado com branch main. A conexão Git local usa HTTPS. Primeiro commit e84991d.
- Comparados os arquivos web, inspecionadas V1 e V2 e documentado o protocolo esperado. Nenhuma alteração no jogo durante a análise.

## 26/12/2026 — painel com dados simulados

Claude, branch feat/ui-mock, em diretório de trabalho separado. Arquivos em ui/ e este registro. Nada alterado em bridge/ nem no contrato listarCatalogo(). Jogo e saves não foram acessados.

- Painel em PT-BR com Início, Catálogo, Favoritos, Diagnóstico e detalhes do item. Abre com dois cliques em ui/index.html, sem servidor, CDN ou instalação. [Como abrir e testar](ui/README.md).
- 13 testes automáticos passaram no Node 24.22.1. Abertura direta do arquivo conferida no Edge e no Chrome.
- Conferidos no navegador: busca com e sem acento, favoritos após recarregar, uso só com teclado, foco ao remover favorito, lista vazia, erros, prazo esgotado, 3.000 itens, nomes com HTML e janela de 390 px.
- Zero chamadas ao jogo: a página bloqueia conexões por política de segurança, e uma tentativa de fetch foi recusada.
- Alinhado ao commit a58cf22 de feat/arc-bridge, que define a versão da Steam como alvo. A tela explica os motivos de erros.steam, como arc_indisponivel e jogo_fechado, e aguarda até 60 segundos por causa da verificação do processo. Uma versão anterior de bridge/arc.mjs foi ligada à leitura da tela com respostas falsas, sem jogo.
- Pendente: teste no Firefox, com leitor de tela e com o adaptador real.

Para o Codex: o adaptador exige Node e a tela roda no navegador. O próximo passo é combinar a camada local que liga os dois, como um aplicativo desktop. Os pontos de troca estão no fim de ui/README.md.

## Quadro compartilhado

| Tarefa | Responsável sugerido | Estado |
|---|---|---|
| Análise estática e documentação inicial | Codex | Concluída |
| Painel com dados simulados | Claude | Concluída em feat/ui-mock, arquivos em ui/ |
| Adaptador de leitura e testes de contrato | Codex | Implementado e testado offline |
| Teste em sessão real | A combinar | Depende do jogo aberto |

Ao iniciar uma tarefa, registrar responsável, branch e arquivos envolvidos. Ao terminar, acrescentar evidências, testes pendentes e próximo passo. Não registrar identificadores pessoais.

## Integração ARC — primeira entrega

Codex trabalha na branch feat/arc-bridge, em worktree separado. Escopo: bridge/, testes offline e documentação. O contrato listarCatalogo() de CLAUDE.md permanece válido. O jogo está fechado nesta etapa.

### Resultado

- [Adaptador e instruções](bridge/README.md) disponíveis em feat/arc-bridge. Contrato listarCatalogo() implementado com diagnóstico por lista. Nenhuma edição em ui/.
- 10 testes offline passaram. O diagnóstico Windows detectou a ausência de serviço e não enviou consultas.
- Próximo passo: validar os campos com o jogo aberto e conferir se a interface consegue consultar o ARC pelo navegador. O teste de posição segue pendente.

## Teste pela Steam — alvo oficial

Steam iniciou GenerationZero_F.exe com assinatura válida. Processo respondendo. Não havia ouvinte local do ARC na porta 8000 nas verificações. O primeiro diagnóstico Node excedeu o prazo de verificação. Após ampliar o prazo do PowerShell para 45 segundos, o diagnóstico retornou arc_indisponivel sem consultar HTTP. Os 11 testes automatizados passaram. Arquivos extras do pacote anterior ainda estavam no diretório. Falta confirmar em instalação limpa e em partida. Não há comprovação de controle do jogo normal pelo ARC.

## Monitor local sem ARC

14 testes passaram com node --test bridge/*.test.mjs. Os três novos testes verificam respostas do servidor com dados de teste, restrições de método e origem, rotas e tratamento de falhas. No Windows, o leitor real identificou o jogo aberto e depois fechado, a build 17040772, um perfil com .bac e ausência da pasta dropzone. No navegador, validado o estado fechado e corrigida a hora ausente para null. Não houve mudança em saves nem no diretório do jogo.

## Em andamento — Dropzone e painel durante a partida

Codex em feat/arc-bridge. Claude pode manter ui/ independente. Separar recursos de janela (tempo real) de pacotes visuais (aplicação antes de abrir o jogo). Não inferir suporte a comandos pelo estado do processo.

## Resultado — sobreposição e perfis visuais

Node executou 18 testes com sucesso, incluindo quatro de perfis em diretórios temporários. A amostra sintética só exercita o fluxo de arquivos. O teste interno de overlay.ps1 -Teste criou o formulário e verificou seis ações. Na execução com o jogo oficial, o formulário reportou Visible=True, registro de atalhos e foco preservado. Essas medições não confirmam que o compositor exibiu o painel durante uma partida. Nenhum pacote foi instalado ou ativado na pasta do jogo. A interface do Claude permanece em sua própria branch.
Integração do painel nativo em andamento por Codex na feat/arc-bridge. A branch feat/ui-mock segue independente.
Integração concluída em feat/arc-bridge. 32 testes Node e autoteste C# aprovados. O WebView2 carregou com o jogo aberto. Teste visual durante a partida pendente.
Em andamento em feat/arc-bridge: menu lateral F5, navegação por teclado e mixer por processo. Manter Ctrl+Alt+F5 para a interface completa.

### Após reiniciar

O processo GenerationZero_F.exe reaberto carregou a DLL da pasta do jogo. O arquivo GZConsoleThingy.ini foi criado com ToggleUIKey=116 (F5) e FreeCamKey=112 (F1). A aplicação respondeu à verificação. Não houve comando para alterar o progresso ou o mundo. Abertura do menu em partida e efeitos das categorias ainda precisam de confirmação.
