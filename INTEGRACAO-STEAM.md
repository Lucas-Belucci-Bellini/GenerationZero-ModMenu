# Integração com a Steam sem ARC

**Entrega atual: [Aurora GZ](AURORA.md)** — Menu nativo F5 para partida solo, compilado e instalado. Validação de jogabilidade pendente. A versão externa e os testes descritos abaixo são históricos. Não executar os dois menus ao mesmo tempo.


**[Painel durante o jogo e perfis Dropzone](DROPZONE.md)** — O painel Windows já oferece cronômetro e seis atalhos. A ferramenta de perfis aceita texturas de interface com o jogo fechado. Não foi confirmado o carregamento de uma textura real em partida.

## Executar

Em Windows com Node 24, na raiz da branch feat/arc-bridge, execute `node bridge/monitor.mjs`. Abra o endereço impresso no terminal. A porta é dinâmica e o servidor escuta apenas em 127.0.0.1. Ctrl+C encerra o monitor. A página atualiza a cada 15 segundos enquanto visível. Não precisa de instalação de pacotes.

## Claude — integração com o painel

O painel em bridge/ é uma referência funcional independente. Não altera ui/. A tela do Claude pode usar a mesma origem após integrar as branches. Para isso, incluir as rotas estáticas necessárias para ui/ na lista permitida de bridge/sessao.mjs ou montar criarServidor com o roteador da interface. A página aberta via file:// não acessa o monitor diretamente. Não habilitar CORS aberto. Para aplicativo desktop, chamar lerSessao() no processo Node e transmitir somente seu resultado.

~~~js
const resposta = await fetch('/api/sessao', {cache:'no-store'})
if (!resposta.ok) throw new Error('Leitura indisponível')
const sessao = await resposta.json()
~~~

Exemplo ilustrativo do retorno de GET /api/sessao

~~~json
{"jogo":"fechado","build":"17040772","inicioUtc":null,"dropzone":false,"perfis":[{"bytes":64000,"gravadoUtc":"2026-12-26T12:00:00Z","temBac":true}]}
~~~

- jogo pode ser aberto, fechado ou sem_resposta. Esse estado é independente de listarCatalogo(). Não habilitar comandos com base nele.
- inicioUtc e build podem ser nulos. A build vem do manifesto instalado. O executável em execução precisa coincidir com o caminho da biblioteca Steam. A comparação de caminho não comprova integridade da instalação.
- perfis inclui somente saves encontrados diretamente em pastas numéricas de 17 dígitos. Não pressupor qual é o ativo. A API omite caminhos e identificadores. O horário é o da modificação em disco, não uma confirmação de sincronização. temBac indica existência, sem teste de restauração.
- dropzone indica a existência da pasta. Não inferir mods ativos ou compatibilidade.
- HTTP 503 indica diagnóstico indisponível, inclusive se não foi possível localizar a instalação. Remover informações obsoletas da tela. Sem escrita nos arquivos do jogo.

## Alternativas pesquisadas

| Caminho | Evidência e decisão |
|---|---|
| Processo Windows e manifesto Steam | Implementado com [Get-Process](https://learn.microsoft.com/en-us/powershell/module/Microsoft.PowerShell.Management/Get-Process), biblioteca local e appmanifest_704270.acf. Funciona sem ARC. |
| Saves | Metadados locais confirmados. Excluir a subpasta da edição de desenvolvimento. Evitar extrapolar inventário ou posição a partir do tamanho. |
| Dropzone | O [guia comunitário do Nexus](https://www.nexusmods.com/generationzero/articles/24) descreve pacotes e opções de inicialização. Seria útil para gerenciar arquivos de mods. Não demonstra controle em tempo real. Somente detecção nesta entrega. |
| Steam Rich Presence | A [documentação Steamworks](https://partner.steamgames.com/doc/api/isteamfriends) descreve dados publicados pelo jogo. Não foi confirmado um conjunto de dados útil para esse painel. Adiado. |
| ARC | O processo comercial testado não ofereceu o serviço na porta 8000. Manter o diagnóstico separado. |

## Limites

O monitor não consulta memória, não lê o conteúdo do save e não muda a inicialização. Não há suporte confirmado para controlar a partida. Os arquivos extras da instalação anterior permanecem no diretório. Teste em instalação limpa segue pendente.
