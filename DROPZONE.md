# Painel em jogo e perfis Dropzone

**Entrega atual: [Aurora GZ](AURORA.md)** — Menu nativo F5 para partida solo, compilado e instalado. Validação de jogabilidade pendente. A versão externa e os testes descritos abaixo são históricos. Não executar os dois menus ao mesmo tempo.


**[Interface integrada e validação](PAINEL.md)** — A versão WebView2 conecta nove ações ao HUD externo, mostra a última gravação local e usa Ctrl + Alt + F5. O navegador comum permanece em simulação. Esta entrega substitui a separação anterior entre ui/ e o painel Windows.


## O que funciona hoje

O painel externo de Windows acompanha a janela do GenerationZero_F.exe da biblioteca Steam. Funciona independentemente de ARC e Dropzone. Na raiz de feat/arc-bridge, inicie uma única instância com:

~~~powershell
powershell.exe -NoProfile -File bridge/overlay.ps1
~~~

Abra o jogo normal pela Steam. Prefira janela ou janela sem bordas. Em tela cheia exclusiva, a janela sobreposta pode não aparecer. Os atalhos são registrados com [RegisterHotKey do Windows](https://learn.microsoft.com/en-us/windows/desktop/api/winuser/nf-winuser-registerhotkey) enquanto o jogo está em primeiro plano. Se houver conflito, o painel encerra. Ao sair do jogo, o painel encerra também.

| Ctrl + Alt e tecla | Ação |
|---|---|
| F6 | Ocultar ou mostrar |
| F7 | Iniciar ou pausar o cronômetro |
| F8 | Guardar a marca de tempo mais recente |
| F9 | Zerar cronômetro e marca |
| F10 | Alternar entre os quatro cantos |
| F11 | Alternar modo compacto |

O tempo da sessão conta desde a abertura do processo, inclusive menus. O cronômetro continua ao alternar de janela até uma pausa manual. A marca fica na memória do painel. Não representa posição no mapa. O painel não injeta código nem altera o estado da partida.

## Pesquisa de Dropzone

O [guia comunitário do Nexus](https://www.nexusmods.com/generationzero/articles/24) descreve a pasta Dropzone e as opções de inicialização Steam. A [lista de arquivos modificados](https://www.nexusmods.com/generationzero/articles/21) relaciona arquivos de interface e texturas a caminhos sob ui. Um [exemplo de parâmetros VFS](https://www.nexusmods.com/generationzero/mods/130?tab=description) indica a seguinte ordem:

~~~text
--vfs-fs dropzone --vfs-archive archives_win64/initial --vfs-archive archives_win64/supplemental --vfs-archive archives_win64/optional
~~~

As três pastas de arquivos foram encontradas na instalação local. Fontes comunitárias não comprovam que um pacote específico funcione nesta build. Não foi confirmado recarregamento em partida. Não alteramos as opções da Steam. O perfil só tem efeito visual se o jogo carregar os recursos na inicialização. Não substituir argumentos existentes sem revisar.

## Perfil único de texturas de interface

Exemplo com uma pasta extraída fornecida pelo usuário. O caminho é ilustrativo. A análise aceita apenas dropzone/ui/*.ddsc sem outras pastas, de 1 a 128 arquivos, até 128 MiB no total. Valida nomes, estrutura e integridade da cópia. Não valida o formato gráfico interno ou a origem. Não inclui arquivos de terceiros.

~~~powershell
.\bridge\perfil.ps1 analisar 'D:\Pacote\dropzone'
.\bridge\perfil.ps1 instalar 'D:\Pacote\dropzone'
.\bridge\perfil.ps1 ativar
# Após testar e fechar o jogo
.\bridge\perfil.ps1 desativar
~~~

- Analisar não escreve. As três outras ações exigem o jogo fechado e acesso de escrita ao diretório da instalação.
- Instalar prepara GZMM-desativado e GZMM-texturas.json junto ao executável. Uma pasta dropzone já existente bloqueia a instalação. Não há mesclagem ou sobrescrita.
- Ativar renomeia o perfil preparado para dropzone. Desativar faz o inverso. As duas operações conferem hashes e recusam alterações externas. A origem é preservada.
- Em falha de cópia pode sobrar uma pasta inativa. Conferir manualmente antes de tentar novamente. Não há remoção automática. O pacote de desenvolvimento COPYTOGAMEFOLDER foi recusado por estrutura incompatível.

## Orientação para o Claude

Na tela de diagnóstico, separar sessão Steam, painel externo e perfil de texturas. GET /api/sessao continua somente leitura. O campo dropzone confirma apenas a existência da pasta. Não usar esse campo para indicar que o efeito foi aplicado. O servidor não oferece execução de comandos nem recebe caminhos. Para a interface web, exibir instruções e atalhos. Qualquer controle de perfis futuro deve ser implementado na camada desktop, com confirmação do pacote e resultado da verificação de integridade.

Acompanhar a partir da branch da interface sem trocar de branch:

~~~powershell
git fetch origin
git show origin/feat/arc-bridge:DROPZONE.md
git show origin/feat/arc-bridge:STATUS.md
~~~

## Validação pendente

Comparar o mesmo local da partida com o perfil desativado e ativado em inicializações separadas. Registrar build e compatibilidade visual. Verificar atalhos em partida, troca de janela e escala de tela. Não entrar em uma partida salva automaticamente para testar.
