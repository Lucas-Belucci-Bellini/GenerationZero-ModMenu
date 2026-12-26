# Painel integrado à sessão Steam

**Entrega atual: [Aurora GZ](AURORA.md)** — Menu nativo F5 para partida solo, compilado e instalado. Validação de jogabilidade pendente. A versão externa e os testes descritos abaixo são históricos. Não executar os dois menus ao mesmo tempo.


A branch feat/arc-bridge incorporou a interface de feat/ui-mock no commit 9b81771 da interface. A cópia de trabalho do Claude continua separada. Para acompanhar sem trocar de branch, execute git fetch origin e git show origin/feat/arc-bridge:PAINEL.md.

## Uso

Abra o jogo original pela Steam. Na raiz da branch integrada, use Windows PowerShell 64 bits com WebView2 Runtime instalado.

~~~powershell
powershell.exe -NoProfile -STA -File bridge/overlay.ps1 -Abrir
~~~

Use apenas uma instância. A primeira execução baixa o SDK Microsoft.Web.WebView2 1.0.4443.33 do NuGet para build/ e confere o SHA-256 do pacote. O perfil local do navegador fica em LocalAppData/GZMM/WebView2. Abrir ui/index.html no navegador comum mantém a simulação.

O menu interativo abre em uma janela sobreposta e recebe o foco. A partida pode continuar em segundo plano. Clique em Voltar ao jogo para recuperar o foco e ver o HUD externo. Prefira janela ou janela sem bordas. Em tela cheia exclusiva, a sobreposição pode não aparecer. O processo acompanha GenerationZero_F.exe pelo caminho da biblioteca Steam e encerra ao sair do jogo.

| Ctrl + Alt + tecla | Controle |
|---|---|
| F4 | Somar uma unidade ao contador manual |
| F5 | Abrir o menu ou voltar ao jogo |
| F6 | Mostrar ou ocultar o HUD |
| F7 | Iniciar ou pausar o cronômetro |
| F8 | Registrar a última marca |
| F9 | Zerar cronômetro e marca |
| F10 | Trocar canto |
| F11 | Alternar modo compacto |

Na tela inicial também é possível zerar o contador e mudar a opacidade. O catálogo e os favoritos oferecem as mesmas nove ações. A hora da gravação corresponde à modificação mais recente entre todos os perfis Steam locais com pasta numérica de 17 dígitos. Leitura a cada cinco segundos. Não identifica o personagem ativo nem confirma sincronização com a nuvem.

## Contrato para o Claude

- ui/js/painel.js inicializa o provedor local no WebView2. Os botões usam mensagens de texto. A interface recebe o resumo do estado e o apresenta via textContent. A simulação em navegador não envia mensagens.
- bridge/Overlay.cs aceita mensagens da página local. pronto inicializa o fluxo e voltar devolve o foco. IDs 96, 97 e 98 controlam opacidade, zerar e incrementar o contador. IDs 100 a 105 correspondem respectivamente a F6 até F11. O ID 99 fica reservado ao atalho do menu.
- As ações alteram somente o painel externo. O estado conectado representa o canal local. Não há integração com inventário, posição, missões ou outros dados internos da partida. ARC e Dropzone não são necessários.
- Para continuar o desenvolvimento da interface, incorporar a branch integrada em uma branch de trabalho antes de editar painel.js. Evitar perder o caminho de simulação.

## Testar

~~~powershell
npm.cmd install --prefix build/testdom --ignore-scripts --no-audit --no-fund jsdom@26
node --test bridge/*.test.mjs ui/testes/*.mjs
powershell.exe -NoProfile -STA -File bridge/overlay.ps1 -Teste
~~~

Resultado local: 32 testes Node aprovados. O teste jsdom usa um canal simulado para os nove botões, mensagem de retorno, catálogo e volta. O autoteste C# exercitou nove ações e leu a hora real do save. Com o jogo aberto, o processo Windows confirmou o título da janela e recebeu pronto do JavaScript. A ferramenta de automação não conseguiu inspecionar a janela WebView2 para validar cliques reais ou a composição sobre uma partida. Ainda é preciso testar F5, foco e escala em partida.
