# Painel em português

**[Interface integrada e validação](../PAINEL.md)** — A versão WebView2 conecta nove ações ao HUD externo, mostra a última gravação local e usa Ctrl + Alt + F5. O navegador comum permanece em simulação. Esta entrega substitui a separação anterior entre ui/ e o painel Windows.


Tela do menu de mods para o Generation Zero da Steam, por enquanto com dados fictícios. Não se comunica com o jogo, não lê saves e funciona sem internet.

## Abrir

Dê dois cliques em `ui/index.html`. Não é preciso instalar nada nem iniciar um servidor. Testado no Edge e no Chrome.

Se preferir um servidor local, use uma porta diferente de 8000, reservada ao serviço ARC:

~~~powershell
python -m http.server 4173 --bind 127.0.0.1 --directory ui
~~~

Os favoritos ficam no navegador. Abrir pelo arquivo e abrir pelo servidor contam como lugares diferentes, então cada um tem sua própria lista.

## Testar

Com o Node 24, na raiz do repositório:

~~~powershell
node --test ui/testes/painel.test.mjs
~~~

Os testes cobrem busca, favoritos, contrato, prazos, estados e ausência de chamadas de rede no código. A tela precisa de conferência manual:

1. Pressione `/`, digite `posição` e depois `POSICAO`. Os dois devem achar `exemploPosicao`.
2. Pressione `↓` para entrar na lista e `F` para favoritar. Recarregue a página e confira a seção Favoritos.
3. Percorra a tela só com `Tab`, setas, `Home`, `End` e `Esc`. O contorno amarelo mostra onde está o foco.
4. Em Diagnóstico, use “Resposta simulada” para ver jogo aberto sem ARC, jogo fechado, catálogo vazio, erro HTTP, HTML no lugar de JSON, campos ausentes, demora e 3.000 itens.

O painel não usa F9 nem tem controles que alterem o jogo. Todos os itens aparecem como fictícios.

## Arquivos

| Arquivo | Papel |
|---|---|
| `index.html`, `estilo.css` | Estrutura e aparência |
| `js/logica.js` | Busca, favoritos, estados e leitura do contrato, sem tocar na tela |
| `js/dados-simulados.js` | Provedor fictício, cenários e descrições em português |
| `js/painel.js` | Desenho da tela e teclado |
| `testes/painel.test.mjs` | Testes automáticos |

## Conectar um provedor real

A tela só depende do método `listarCatalogo()` descrito no [CLAUDE.md](../CLAUDE.md). A troca acontece na chamada `iniciar(...)` no fim de `js/painel.js`:

~~~js
iniciar({ provedor, simulado: false, nomeSessao: 'Generation Zero (Steam)', descricoes })
~~~

Pontos a combinar antes da troca:

- **Rede.** O `index.html` bloqueia toda conexão com `connect-src 'none'`. A versão conectada precisa liberar somente o endereço da camada local do aplicativo.
- **Node.** O adaptador de `bridge/` confere o processo da Steam pelo Node e responde `requer_node_windows` no navegador. Falta uma camada local que rode o adaptador e entregue o resultado à tela, como um aplicativo desktop.
- **Módulos.** Os scripts da tela são clássicos porque o navegador recusa módulos ES em `file://`. Um provedor em módulo não carrega com dois cliques no arquivo.
- **Campo `erros`, opcional.** Quando presente, é um objeto como `{ "funcoes": "http_500" }`. A tela explica `rede`, `tempo_esgotado`, `json_invalido`, `formato`, `http_NNN` e `itens_invalidos:N`, além dos motivos de `erros.steam` devolvidos por `bridge/steam.ps1`. Sem ele, o painel funciona igual, só com menos detalhes em Diagnóstico.
- **Prazo.** Por padrão, a tela desiste após 60 segundos, acima dos 45 da verificação da Steam. A simulação usa 10.
- **Descrições.** O texto em português é um objeto `{ nomeOriginal: descrição }` mantido na tela. Nomes sem tradução aparecem com um aviso.

A tela trata tudo o que recebe como texto e só consulta ao abrir, ao clicar em “Consultar de novo” ou ao trocar o cenário simulado. Nenhuma ação é guardada ou reenviada.
