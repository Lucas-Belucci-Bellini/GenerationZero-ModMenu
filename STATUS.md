# Diário de trabalho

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

## 26/12/2026 — gerador de loot

Claude, branch feat/gerador-loot, criada a partir de feat/ui-mock. Arquivos em loot/. Nada em bridge/ ou nativo/ foi alterado. A pasta do jogo foi só lida e ficou idêntica em nomes, tamanhos e datas.

- [Gerador e instruções](loot/README.md). Ajusta quantidade por baú, raridade e tipo de item, e grava em dist/loot, fora do Git.
- As tabelas estão em settings/all_loot_crates.lootcrates, dentro de gdc/global.gdcc. Lidos 281 tipos de baú, 12.329 grupos, 29.487 itens e 39.483 baús no mapa. O formato está descrito no README do gerador.
- 14 testes automáticos passaram com arquivo sintético no Node 24.22.1. Um pacote real com quantidade 2 e raridade 2 foi conferido por um segundo leitor: mesmo tamanho, mesmos itens e baús fixos intactos.
- Pendente: carregar dropzone/gdc/global.gdcc no jogo da Steam e comparar baús ainda não abertos. Efeito em co-op, máquinas e loot solto não verificado.

Para o Codex: bridge/dropzone.mjs só aceita ui/*.ddsc e usa a mesma pasta dropzone. Combinar o suporte a gdc/global.gdcc antes de instalar os dois perfis juntos. O pacote precisa ser refeito a cada atualização do jogo.

## Quadro compartilhado

| Tarefa | Responsável sugerido | Estado |
|---|---|---|
| Análise estática e documentação inicial | Codex | Concluída |
| Painel com dados simulados | Claude | Concluída em feat/ui-mock, arquivos em ui/ |
| Gerador de loot | Claude | Implementado em feat/gerador-loot. Falta teste em partida |
| Adaptador de leitura e testes de contrato | Codex | Disponível |
| Teste em sessão real | A combinar | Depende do jogo aberto |

Ao iniciar uma tarefa, registrar responsável, branch e arquivos envolvidos. Ao terminar, acrescentar evidências, testes pendentes e próximo passo. Não registrar identificadores pessoais.
