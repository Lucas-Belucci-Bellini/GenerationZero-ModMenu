# Diário de trabalho

**[Painel durante o jogo e perfis Dropzone](DROPZONE.md)** — O painel Windows já oferece cronômetro e seis atalhos. A ferramenta de perfis aceita texturas de interface com o jogo fechado. Não foi confirmado o carregamento de uma textura real em partida.

**Entrega atual — [Monitor da Steam](INTEGRACAO-STEAM.md).** Execute node bridge/monitor.mjs. GET /api/sessao funciona sem ARC. Manter o diagnóstico da Steam separado do catálogo simulado. O painel em bridge/ está disponível para referência. A integração visual em ui/ continua separada.

> **Alvo obrigatório: Generation Zero original da Steam (GenerationZero_F.exe).** A versão de desenvolvimento e o F9 nativo dela ficam fora do produto. ARC é opcional e não foi detectado no teste com a Steam. Priorizar painel externo independente. Desativar controles sem integração comprovada. Simulação apenas para desenvolvimento, identificada como tal. Esta decisão substitui as propostas anteriores.

## 26/12/2026 — preparação e análise

- Instalados e verificados 862 arquivos do pacote na pasta local do jogo, sem substituir arquivos existentes. Os erros de DLL não reapareceram na abertura pela pasta correta.
- O executável modificado abriu e exibiu informações de desenvolvimento. Assinatura com HashMismatch. O Defender não detectou ameaça no executável examinado, o que não comprova segurança. A abertura do menu por F9 ficou sem confirmação.
- Identificadas as pastas Saves/<perfil> e Saves/delivery_inHouseDevBranchCata/<perfil> em Documentos/Avalanche Studios/GenerationZero. Backup de ambas em Backup-GZ-20261226-135525, fora do Git. Copiados savegame e savegame.bac da Steam para o perfil de desenvolvimento com o jogo fechado. Hashes conferidos. Carregamento do progresso ainda sem confirmação.
- Criado o repositório privado com branch main. A conexão Git local usa HTTPS. Primeiro commit e84991d.
- Comparados os arquivos web, inspecionadas V1 e V2 e documentado o protocolo esperado. Nenhuma alteração no jogo durante a análise.

## Quadro compartilhado

| Tarefa | Responsável sugerido | Estado |
|---|---|---|
| Análise estática e documentação inicial | Codex | Concluída |
| Painel com dados simulados | Claude | Disponível |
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
