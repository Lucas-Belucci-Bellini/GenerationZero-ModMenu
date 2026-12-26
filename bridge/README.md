# Catálogo ARC em modo de leitura

> **Alvo obrigatório: Generation Zero original da Steam (GenerationZero_F.exe).** A versão de desenvolvimento e o F9 nativo dela ficam fora do produto. ARC é opcional e não foi detectado no teste com a Steam. Priorizar painel externo independente. Desativar controles sem integração comprovada. Simulação apenas para desenvolvimento, identificada como tal. Esta decisão substitui as propostas anteriores.

Módulo JavaScript ESM sem dependências. Testado com Node 24.22.1. Não inicia o jogo nem acessa saves. Não há servidor próprio. O módulo não consulta nada ao ser importado.

## Testar a partir da raiz do repositório

~~~powershell
node --test bridge/arc.test.mjs
.\bridge\verificar.ps1
~~~

O primeiro comando roda offline. O segundo verifica o nome do processo que escuta na porta 8000 no Windows antes de chamar o diagnóstico Node. Essa verificação não autentica o executável. Sem ouvinte ou com outro programa a consulta é interrompida. O diagnóstico imprime contagens e falhas, sem gravar as listas. Saída 0 indica catálogo completo, 2 parcial e 1 falha ou desconexão.

## Integração com a interface

Exemplo para Node no Windows, na camada local do aplicativo. O navegador sozinho retorna requer_node_windows. O provedor padrão verifica nome, PID do ouvinte e assinatura válida do executável antes do HTTP. A injeção de requisitar é exclusiva para testes.

~~~js
import { listarCatalogo } from '../bridge/arc.mjs'

const { estado, funcoes, variaveis, erros } = await listarCatalogo()
~~~

- Após aprovação local, cada chamada faz dois GET em paralelo em http://127.0.0.1:8000, somente /function_list e /variable_list. Prazo padrão de 2500 ms por consulta. Sem repetição, credenciais ou redirecionamentos. O provedor padrão também verifica o processo.
- funcoes contém objetos com nome e parametros. Uma assinatura textual vira um único elemento, texto vazio vira lista vazia e arrays mantêm o formato recebido. Validar os elementos antes de exibir como texto. variaveis contém nome e tipo.
- conectado indica duas listas válidas, mesmo vazias. parcial preserva itens válidos quando há descarte ou falha de uma lista. desconectado indica falhas de transporte ou prazo em ambas. erro indica nenhuma lista válida com pelo menos uma falha HTTP ou de conteúdo.
- erros é um objeto opcional para a interface, com chaves funcoes ou variaveis. Valores possíveis incluem rede, tempo_esgotado, formato, json_invalido, http_503 e itens_invalidos:1. Falhas de origem do navegador também podem aparecer como rede.
- A interface controla conectando e simulacao. Bloquear novos cliques durante a consulta e limpar dados da sessão anterior ao desconectar. Não usar HTML recebido do jogo.

A versão atual assume os campos observados no JavaScript do ARC. Ainda falta confirmar a resposta do jogo em execução.
