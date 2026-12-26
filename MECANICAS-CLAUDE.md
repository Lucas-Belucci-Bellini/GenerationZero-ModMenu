# Pedido para o Claude — mecânicas do Aurora GZ

O usuário pediu que Claude desenvolva as mecânicas e Codex faça a integração, a localização e os testes na partida solo da Steam. As quatro áreas têm a mesma prioridade. A base nativa já existe na branch feat/arc-bridge. Consulte git show origin/feat/arc-bridge:AURORA.md e nativo/menu.inc. A pasta ui/ é o protótipo externo.

## Entrega por área

| ID | Área | Trabalho do Claude | Teste de aceite para Codex |
|---|---|---|---|
| JOG | Personagem e inventário | Saúde, recuperação, resistência, peso, armazenamento, consumíveis, recursos, câmera, HUD, mapa, habilidades e construção. Separar ajustes temporários dos persistentes. | Registrar valor inicial, alternar, verificar efeito e restaurar. Não modificar XP ou itens do save real em testes. |
| TEL | Teleporte | Posição atual, validação de XYZ, destinos predefinidos, favoritos locais, histórico e retorno. Indicar indisponibilidade em câmera livre. | Conferir coordenadas, testar deslocamento curto em local seguro e confirmar retorno. |
| MUN | Hora e clima | Relógio, pausa, velocidade, nuvens, chuva, transição e restauração do clima automático. | Ler o horário, pausar, observar e retomar. Retirar a substituição climática no fim. |
| VEI | Veículos | Separar catálogo, criação e ajustes de velocidade, integridade e combustível. Indicar quando não houver veículo compatível. | Testar leitura sem veículo e ao entrar. Confirmar alteração reversível em mundo de teste. |
| MAQ | Máquinas | Seleção por classe, identificação do alvo, controle e liberação. Explicitar limitações por tipo. VEI e MAQ formam a quarta área. | Testar em mundo isolado, confirmar retorno ao personagem e registrar falhas. |
| LOOT | Baús | Concluir feat/gerador-loot. Quantidade, raridade, cura, presets e validação de saída. Manter geração separada de instalação. | Comparar simulação e geração com valores neutros e extremos. Teste real só após verificar o pacote. |

## Fluxo de integração

1. Preserve as mudanças em curso no gerador. Publique os commits prontos em sua branch e registre os hashes. Não misture mudanças independentes no mesmo commit.
2. Verifique primeiro as funções existentes do Console Thingy 1.5.1 para evitar duplicação. Entregue lógica e testes em mecanicas/<ID>/ ou loot/. Cada função deve documentar entrada, unidade, faixa, estado inicial, aplicação, reversão, dependências, persistência e erros.
3. Use rótulos PT-BR. Marque efeitos que exigem reiniciar o jogo. Não simule sucesso. Registre se a entrega é proposta, código testado localmente ou validada em partida.
4. Codex mantém nativo/, bridge/, empacotamento, instalação, tradução e validação final. Não alterar a pasta do jogo, saves, DLL instalada ou o trabalho do outro agente.
5. Documente em MECANICAS-STATUS.md na sua branch os itens entregues, caminho, commit, comando de teste, resultado e pendências para Codex. Não inclua saves, arquivos proprietários ou identificadores pessoais.
