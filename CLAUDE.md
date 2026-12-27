# Guia de colaboração

**[Aurora 1.1](RELEASE-1.1.md)** · Seletor em Configurações → Idioma / Language. Padrão pt-BR, opção en. Aplique nativo/bilingue.cjs após as mecânicas. Teste isolado de troca e persistência aprovado. Falta validar em partida. Registros anteriores abaixo.

**[Aurora GZ 1.0](RELEASE-1.0.md)** · 626 textos, correção do travamento e mecânicas integradas. Projeto em manutenção. Planos e resultados anteriores ficam como histórico.

**[Teste em partida e diagnóstico atualizado](TESTE-PTBR.md)** · Versão PT-BR instalada. Correção de pintura integrada na versão 1.0. Resultados anteriores abaixo.

**[Divisão de trabalho atual](MECANICAS-CLAUDE.md)** — Claude desenvolve as mecânicas. Codex integra, traduz e valida. F5 confirmado em partida na versão inicial.


**Entrega atual: [Aurora GZ](AURORA.md)** — Menu nativo F5 para partida solo, compilado e instalado. Validação de jogabilidade pendente. A versão externa e os testes descritos abaixo são históricos. Não executar os dois menus ao mesmo tempo.


**[Interface integrada e validação](PAINEL.md)** — A versão WebView2 conecta nove ações ao HUD externo, mostra a última gravação local e usa Ctrl + Alt + F5. O navegador comum permanece em simulação. Esta entrega substitui a separação anterior entre ui/ e o painel Windows.


**[Painel durante o jogo e perfis Dropzone](DROPZONE.md)** — O painel Windows já oferece cronômetro e seis atalhos. A ferramenta de perfis aceita texturas de interface com o jogo fechado. Não foi confirmado o carregamento de uma textura real em partida.

**Entrega atual — [Monitor da Steam](INTEGRACAO-STEAM.md).** Execute node bridge/monitor.mjs. GET /api/sessao funciona sem ARC. Manter o diagnóstico da Steam separado do catálogo simulado. O painel em bridge/ está disponível para referência. A integração visual em ui/ continua separada.

> **Alvo obrigatório: Generation Zero original da Steam (GenerationZero_F.exe).** A versão de desenvolvimento e o F9 nativo dela ficam fora do produto. ARC é opcional e não foi detectado no teste com a Steam. Priorizar painel externo independente. Desativar controles sem integração comprovada. Simulação apenas para desenvolvimento, identificada como tal. Esta decisão substitui as propostas anteriores.

Leia [STATUS.md](STATUS.md), [ANALISE-ARC.md](ANALISE-ARC.md), [ROADMAP.md](ROADMAP.md) e [VALIDACAO.md](VALIDACAO.md) antes de implementar. Este repositório começa com documentação. O código do ARC original fica fora dele.

## Primeira tarefa sugerida para Claude

Criar o painel local em PT-BR dentro de ui/ na branch feat/ui-mock. Trabalhar com dados fictícios, sem iniciar o jogo nem acessar saves. Usar nomes originais das funções na busca e descrições traduzidas na tela. Não depender de CDN. Documentar como abrir e testar em ui/README.md.

Contrato proposto para separar tela e integração. A tela consome um provedor assíncrono com método listarCatalogo(). Exemplo de retorno simulado:

~~~json
{
  "estado": "simulacao",
  "funcoes": [{"nome": "exemploPosicao", "parametros": []}],
  "variaveis": [{"nome": "exemploEscala", "tipo": "float"}]
}
~~~

Estados previstos: simulacao, conectando, conectado, parcial, desconectado e erro. O adaptador futuro em bridge/ converte os campos reais. Este exemplo representa a interface interna do projeto.

## Entrega e coordenação

- Validar busca sem acentos, favoritos após recarregar, teclado, lista vazia e erro de conexão. O modo simulado deve fazer zero chamadas ao jogo.
- Registrar progresso em STATUS.md. Usar branches e diretórios de trabalho separados se houver edição simultânea. Evitar trocar a branch de outra sessão.
- Deixar bridge/ para a integração. Combinar mudanças de contrato antes de alterar os dois lados.
- Manter executáveis, assets de terceiros, credenciais, logs pessoais e saves fora do Git. Não copiar os scripts originais para o projeto.
