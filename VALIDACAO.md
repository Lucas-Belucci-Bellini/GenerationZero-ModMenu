# Validação da integração

**[Aurora 1.1](RELEASE-1.1.md)** · Seletor em Configurações → Idioma / Language. Padrão pt-BR, opção en. Aplique nativo/bilingue.cjs após as mecânicas. Teste isolado de troca e persistência aprovado. Falta validar em partida. Registros anteriores abaixo.

**[Aurora GZ 1.0](RELEASE-1.0.md)** · 626 textos, correção do travamento e mecânicas integradas. Projeto em manutenção. Planos e resultados anteriores ficam como histórico.

O jogador confirmou em partida a persistência de itens, qualidade e pontos após salvar e reabrir, a entrega no armazém da base, a criação em quantidade, as formações, os grupos e os demais controles herdados.

**[Teste em partida e diagnóstico atualizado](TESTE-PTBR.md)** · Versão PT-BR instalada. Correção de pintura integrada na versão 1.0. Resultados anteriores abaixo.

**Entrega atual: [Aurora GZ](AURORA.md)** — Menu nativo F5 para partida solo, compilado e instalado. Validação em partida informada pelo jogador. A versão externa e os testes descritos abaixo são históricos. Não executar os dois menus ao mesmo tempo.


**[Interface integrada e validação](PAINEL.md)** — A versão WebView2 conecta nove ações ao HUD externo, mostra a última gravação local e usa Ctrl + Alt + F5. O navegador comum permanece em simulação. Esta entrega substitui a separação anterior entre ui/ e o painel Windows.


**[Painel durante o jogo e perfis Dropzone](DROPZONE.md)** — O painel Windows já oferece cronômetro e seis atalhos. A ferramenta de perfis aceita texturas de interface com o jogo fechado. Não foi confirmado o carregamento de uma textura real em partida.

**Entrega atual — [Monitor da Steam](INTEGRACAO-STEAM.md).** Execute node bridge/monitor.mjs. GET /api/sessao funciona sem ARC. Manter o diagnóstico da Steam separado do catálogo simulado. O painel em bridge/ está disponível para referência. A integração visual em ui/ continua separada.

> **Alvo obrigatório: Generation Zero original da Steam (GenerationZero_F.exe).** A versão de desenvolvimento e o F9 nativo dela ficam fora do produto. ARC é opcional e não foi detectado no teste com a Steam. Priorizar painel externo independente. Desativar controles sem integração comprovada. Simulação apenas para desenvolvimento, identificada como tal. Esta decisão substitui as propostas anteriores.

## Sem o jogo

1. Criar dados fictícios com result.functions e result.variables conforme a [análise](ANALISE-ARC.md). Exibir claramente “Simulação”.
2. Cobrir lista vazia, campos ausentes, resposta HTML, erro HTTP, JSON inválido, demora e desconexão. Tratar nomes e respostas como texto.
3. Confirmar que navegar, buscar, favoritar e reconectar não envia ações ao jogo. Verificar teclado, foco visível e uso offline.

## Referência histórica da versão de desenvolvimento (fora do escopo)

1. Registrar versão do executável e se a sessão está no menu ou em partida. Confirmar que a porta local 8000 pertence ao processo esperado. Se outro programa ocupar a porta, interromper o teste.
2. Consultar somente /function_list e /variable_list em localhost:8000, com tempo limite. Registrar código HTTP, formato, quantidade de entradas e latência. Não guardar dados pessoais ou respostas completas no Git.
3. Confirmar os campos esperados. Se apenas uma lista funcionar, marcar suporte parcial. Distinguir falha de acesso do navegador de serviço indisponível comparando com um cliente local.
4. Se a função de posição estiver listada, testar a leitura em partida e conferir a resposta com as coordenadas exibidas. Não presumir a ordem dos eixos.
5. Na versão de desenvolvimento, verificar F9 manualmente com foco no jogo e registrar se o menu nativo aparece. Não vincular o mesmo atalho ao painel externo durante o teste.
6. Fechar o jogo e conferir que o painel mostra desconexão sem reenviar ações.

## Registro de resultados

| Versão e contexto | Operação | Esperado | Observado | Estado |
|---|---|---|---|---|
| Desenvolvimento, jogo fechado | Inspeção dos clientes | Identificar protocolo | HTTP local e JSON no código | Concluída |
| Desenvolvimento, menu e partida | Listas | Estruturas válidas | Pendente | Não testado |
| Desenvolvimento, partida | Posição e F9 | Dados e menu visível | Pendente | Não testado |
| Comercial | Disponibilidade do serviço | A determinar | Pendente | Não testado |

Antes de experimentar mudanças persistentes, usar um perfil descartável e validar a restauração de um backup com o jogo fechado. O perfil atual do mod recebeu uma cópia do progresso real.

## Execução do adaptador

Node 24.22.1, Windows. Os dez testes de bridge/arc.test.mjs passaram com respostas simuladas. Cobrem destino, método, normalização, listas vazias, HTTP parcial, descarte de itens, HTML, estruturas inválidas, prazo e reconexão. O script verificar.ps1 foi testado sem serviço na porta 8000 e parou antes das consultas. A validação com sessão real permanece pendente. Veja [instruções](bridge/README.md).

## Teste pela Steam — alvo oficial

Steam iniciou GenerationZero_F.exe com assinatura válida. Processo respondendo. Não havia ouvinte local do ARC na porta 8000 nas verificações. O primeiro diagnóstico Node excedeu o prazo de verificação. Após ampliar o prazo do PowerShell para 45 segundos, o diagnóstico retornou arc_indisponivel sem consultar HTTP. Os 11 testes automatizados passaram. Arquivos extras do pacote anterior ainda estavam no diretório. Falta confirmar em instalação limpa e em partida. Não há comprovação de controle do jogo normal pelo ARC.

## Monitor local sem ARC

14 testes passaram com node --test bridge/*.test.mjs. Os três novos testes verificam respostas do servidor com dados de teste, restrições de método e origem, rotas e tratamento de falhas. No Windows, o leitor real identificou o jogo aberto e depois fechado, a build 17040772, um perfil com .bac e ausência da pasta dropzone. No navegador, validado o estado fechado e corrigida a hora ausente para null. Não houve mudança em saves nem no diretório do jogo.

## Resultado — sobreposição e perfis visuais

Node executou 18 testes com sucesso, incluindo quatro de perfis em diretórios temporários. A amostra sintética só exercita o fluxo de arquivos. O teste interno de overlay.ps1 -Teste criou o formulário e verificou seis ações. Na execução com o jogo oficial, o formulário reportou Visible=True, registro de atalhos e foco preservado. Essas medições não confirmam que o compositor exibiu o painel durante uma partida. Nenhum pacote foi instalado ou ativado na pasta do jogo. A interface do Claude permanece em sua própria branch.

### Após reiniciar

O processo GenerationZero_F.exe reaberto carregou a DLL da pasta do jogo. O arquivo GZConsoleThingy.ini foi criado com ToggleUIKey=116 (F5) e FreeCamKey=112 (F1). A aplicação respondeu à verificação. Não houve comando para alterar o progresso ou o mundo. Abertura do menu em partida e efeitos das categorias ainda precisam de confirmação.
