# Validação da integração

## Sem o jogo

1. Criar dados fictícios com result.functions e result.variables conforme a [análise](ANALISE-ARC.md). Exibir claramente “Simulação”.
2. Cobrir lista vazia, campos ausentes, resposta HTML, erro HTTP, JSON inválido, demora e desconexão. Tratar nomes e respostas como texto.
3. Confirmar que navegar, buscar, favoritar e reconectar não envia ações ao jogo. Verificar teclado, foco visível e uso offline.

## Com a versão de desenvolvimento já aberta

1. Registrar versão do executável e se a sessão está no menu ou em partida. Confirmar que a porta local 8000 pertence ao processo esperado. Se outro programa ocupar a porta, interromper o teste.
2. Consultar somente /function_list e /variable_list em localhost:8000, com tempo limite. Registrar código HTTP, formato, quantidade de entradas e latência. Não guardar dados pessoais ou respostas completas no Git.
3. Confirmar os campos esperados. Se apenas uma lista funcionar, marcar suporte parcial. Distinguir falha de acesso do navegador de serviço indisponível comparando com um cliente local.
4. Se a função de posição estiver listada, testar a leitura em partida e conferir a resposta com as coordenadas exibidas. Não presumir a ordem dos eixos.
5. Verificar F9 manualmente com foco no jogo e registrar se o menu nativo aparece. Não vincular o mesmo atalho ao painel externo durante o teste.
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
