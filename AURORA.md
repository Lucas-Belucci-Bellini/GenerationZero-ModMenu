# Aurora GZ • menu nativo para modo solo

**[Aurora 1.1](RELEASE-1.1.md)** · Seletor em Configurações → Idioma / Language. Padrão pt-BR, opção en. Aplique nativo/bilingue.cjs após as mecânicas. Teste isolado de troca e persistência aprovado. Falta validar em partida. Registros anteriores abaixo.

**[Aurora GZ 1.0](RELEASE-1.0.md)** · 626 textos, correção do travamento e mecânicas integradas. Projeto em manutenção. Planos e resultados anteriores ficam como histórico.

**[Teste em partida e diagnóstico atualizado](TESTE-PTBR.md)** · Versão PT-BR instalada. Correção de pintura integrada na versão 1.0. Resultados anteriores abaixo.

**[Divisão de trabalho atual](MECANICAS-CLAUDE.md)** — Claude desenvolve as mecânicas. Codex integra, traduz e valida. F5 confirmado em partida na versão inicial.


## Estado da entrega

Adaptado do [Generation Zero Console Thingy 1.5.1](https://github.com/j4ceee/gz-console-thingy/tree/1.5.1), sob licença MIT. O projeto original fornece os controles da partida. A adaptação local altera navegação, categorias, atalhos, apresentação e parte dos textos em português. Alguns controles e textos de ajuda permanecem em inglês.

O executável usado é GenerationZero_F.exe pela Steam. A instalação inclui um componente de terceiros. Não é uma instalação limpa. Não usar o executável de desenvolvimento. Não iniciar o painel externo simultaneamente, pois ambos podem capturar F5.

1. Abra Generation Zero pela Steam e entre em uma partida solo. O título e a seleção de personagem não exibem o menu.
2. Depois que o personagem carregar, use F5. Com controle, a combinação original é pressionar os dois analógicos. Configurações antigas do mod podem substituir atalhos.
3. Use as setas verticais e Enter na lista principal, ou o mouse. Use Voltar ou Backspace fora de campos de texto. F5 fecha o menu. A partida pode continuar durante o uso.
4. F1 ficou reservado para a câmera livre. O atalho de restauração das preferências também foi atualizado.
5. O uso solo é o escopo de teste. O texto MODO SOLO não verifica a sessão, nem existe bloqueio automático de multiplayer. Para jogar sem o componente, feche o jogo e mova somente a DLL instalada por este projeto para fora da pasta do jogo.

| Página | Controles do projeto base apresentados | Verificação em partida |
|---|---|---|
| Jogador e inventário | Saúde, resistência, capacidade de inventário e câmera | Pendente |
| Teleporte | Posição atual, coordenadas e locais predefinidos | Pendente |
| Hora e clima | Horário, pausa do relógio e clima | Pendente |
| Veículos | Ajustes de veículos e criação de objetos | Pendente |
| Máquinas | Seleção e criação de máquinas | Pendente |
| Configurações | Preferências e teclas | Pendente |

## Para o Claude

Acompanhar com git fetch origin e git show origin/feat/arc-bridge:AURORA.md. O caminho ativo é nativo/menu.inc e nativo/adaptar.cjs. A pasta ui/ pertence ao protótipo WebView2, preservado para referência. As funções internas vêm do mod original. Não conectar a página web à memória do jogo. Não colocar saves, identificadores de usuário, DLLs ou arquivos de instalação no Git.

Base local em build/console, revisão b70386f8ba3f0be891942e5c169c97c5468c94a1. O repositório armazena somente a adaptação e os avisos de licença. A dependência meow-hook não tem URL no .gitmodules dessa tag. A revisão referenciada foi encontrada no repositório magicalcookie/meow-hook. A alteração CMake remove a cópia automática para a pasta do jogo, o gerador auxiliar e a opção duplicada de definição que falhava em caminhos com espaços.

O script de adaptação espera a árvore original limpa em build/console e a raiz do projeto como diretório de trabalho. Executar uma vez por árvore limpa. O cabeçalho e a navegação ficam em menu.inc. O seletor secaoGZ separa painéis do projeto original. Validar que o grupo de destinos predefinidos continua visível dentro de Teleporte. Manter mapa de teclas e restauração de preferências sincronizados.

## Evidências locais

- Compilação Release x64 concluída. DLL verificada pelo Microsoft Defender sem detecção. Essa verificação não garante segurança ou estabilidade.
- Arquivo novo xinput9_1_0.dll na raiz do jogo, sem arquivo anterior de mesmo nome. SHA-256 da cópia instalada igual ao da compilação local, 5850AF93327B34CF57A965055ABE4018462E8E264867B4763C2688CC122842FA.
- Assinatura do executável original válida. Save e .bac copiados para Backup-antes-Aurora fora do Git. Save principal conferido após o encerramento.
- O usuário optou por reabrir pela Steam pessoalmente. A compilação, os testes do painel externo e a detecção do processo não demonstram a execução das ações nativas.
- Primeiro teste sugerido em perfil de teste solo: abrir e fechar, conferir as páginas e anotar o horário do mundo antes de ajustar e restaurar. Depois testar separadamente cada categoria. Não assumir reversibilidade de mudanças persistentes.

### Após reiniciar

O processo GenerationZero_F.exe reaberto carregou a DLL da pasta do jogo. O arquivo GZConsoleThingy.ini foi criado com ToggleUIKey=116 (F5) e FreeCamKey=112 (F1). A aplicação respondeu à verificação. Não houve comando para alterar o progresso ou o mundo. Abertura do menu em partida e efeitos das categorias ainda precisam de confirmação.
