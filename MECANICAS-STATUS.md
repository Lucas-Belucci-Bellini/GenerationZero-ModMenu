# Mecânicas entregues pelo Claude

**[Aurora GZ 1.0](RELEASE-1.0.md)** · 626 textos, correção do travamento e mecânicas integradas. Projeto em manutenção. Planos e resultados anteriores ficam como histórico.

O jogador confirmou em partida a persistência de itens, qualidade e pontos após salvar e reabrir, a entrega no armazém da base, a criação em quantidade, as formações, os grupos e os demais controles herdados.

Branch `feat/spawn`, em 26/12/2026. Situação por item:

| Item | Situação |
|---|---|
| Correção da queda | Instalada. As sessões das 16h52 às 17h21 e das 17h26 às 20h04 terminaram normalmente, sem queda e sem aviso de travamento no log. Falta o teste dirigido do roteiro |
| Entrega de itens na mochila | Funcionou em partida, com mais de 300 entregas aceitas no log. Funcionamento confirmado pelo jogador |
| Categorias e filtro de qualidade dos itens | Corrigidos na versão instalada às 17h21. Funcionamento confirmado pelo jogador |
| Qualidade das armas equipadas | Seis trocas aceitas pelo jogo na sessão das 17h26. Funcionamento confirmado pelo jogador |
| Pontos de projetos | 94 ajustes aceitos pelo jogo na sessão das 17h26. Funcionamento confirmado pelo jogador |
| Spawn | Quantidade, formações e grupos confirmados pelo jogador |

Instalado às 16h39 com autorização do usuário e o jogo fechado, com as três mecânicas. SHA-256 `A69E6A4E9C81352F2B61768991C1BD1702DC2612CB4031FD1547A26415851695`. A DLL anterior (`BF108312…`) está em `build/entregas/anterior-20261226-163935`, na árvore do Claude, fora do Git.

Versão atual, instalada às 17h21 com autorização do usuário e o jogo fechado, com a troca de qualidade, os pontos de projetos e as categorias corrigidas: `build/entregas/pontos/xinput9_1_0.dll`, SHA-256 `410F3E6F8C2BD3161CE4E21E896D61FC75D4CC9D8235CE92B236D0DC77CF291C`. A versão das 16h39 está em `build/entregas/anterior-20261226-172136`.

## Causa das quedas de 26/12

Com o menu aberto, `Input::FeedEvent` retinha **todas** as mensagens da janela, inclusive `WM_PAINT`. Uma pintura retida nunca sai da fila, e o Windows a entrega de novo sem parar. O jogo despacha mensagens e roda os quadros na mesma thread, então para de rodar quadros. Depois de 10 segundos, a thread `dead_lock_watch_dog_thread` do próprio jogo encerra o processo gravando no endereço zero (`GenerationZero_F.exe + 0x70058A`).

O que sustenta a conclusão:

- Os minidumps das 16h15 e das 16h21 mostram a mesma thread principal, parada em `NtUserDispatchMessage`, chamada pelo laço em `0x9E7D0`.
- `filtro.test.cpp` reproduz o laço fora do jogo. Filtro antigo: 0 quadros e cerca de 100 mil pinturas em 0,6 s. Filtro novo: os quadros continuam, com 1 pintura.

As quedas das 15h51 e das 16h04 não deixaram minidump. A das 16h04 veio 13 segundos depois de o menu gravar uma opção, compatível com a mesma causa. Trocar opções ou traduzir textos não corrige a falha.

## Aplicação

Na raiz, com `build/console` limpo e nesta ordem. Cada script confere todos os trechos antes de gravar e pode rodar de novo.

```
node nativo/adaptar.cjs
node nativo/traduzir.cjs
node mecanicas/estabilidade/aplicar.cjs
node mecanicas/itens/aplicar.cjs
node mecanicas/spawn/aplicar.cjs
```

A tradução com 626 entradas foi integrada em feat/arc-bridge.

O patch de compilação foi regenerado e validado sobre a versão 1.5.1. Aplique conforme o README.

## Testes

```
g++ -std=c++17 -O1 -static mecanicas/estabilidade/filtro.test.cpp -o build/filtro.test.exe -luser32 -lgdi32
g++ -std=c++17 -O1 -static mecanicas/itens/itens.test.cpp -o build/itens.test.exe
g++ -std=c++17 -O1 -static mecanicas/spawn/criacao.test.cpp -o build/criacao.test.exe
```

Resultado: 4, 21 e 14 verificações, todas aprovadas. Release x64 compilada com as três mecânicas. A DLL carrega fora do jogo e o Defender não encontrou ameaças.

## Estabilidade — `mecanicas/estabilidade/`

- **Filtro.** Com o menu aberto, retém só teclado, mouse e `WM_INPUT`. O resto segue para o jogo.
- **Jogador ausente.** `CNetworkPlayer::GetPlayer()` devolvia nulo menos `0x10`, que passava em `if (player)`. Agora devolve nulo, e os usos sem verificação foram protegidos.
- **Registro.** Após 4 segundos sem quadros, grava em `logs/` a página aberta e a última mensagem da janela. Carregamentos longos também podem gerar esse aviso.
- Persistência: nenhuma. Reversão: recriar a árvore sem o script.

## Itens — `mecanicas/itens/`, página "Itens"

| Campo | Valor |
|---|---|
| Entrada | Item do catálogo lido do próprio jogo, com o nome no idioma dele |
| Quantidade | 1 a 9999 para itens que empilham, 1 a 20 para os demais, entregues um por vez |
| Destino | Mochila ou armazém da base |
| Limite de peso | Respeitado. Pode ser ignorado por opção, desligada no início |
| Dependências | Versão da Steam, partida própria e personagem carregado |
| Persistência | **Permanente. O item entra no save** |
| Reversão | Descartar o item no jogo ou restaurar a cópia dos saves |

- Antes da primeira entrega da sessão, copia os saves para `%LOCALAPPDATA%\AuroraGZ\Saves\<data>`. Sem cópia completa, nada é entregue.
- Confere os 16 bytes iniciais das oito funções usadas. Se o jogo mudar, a página se desliga.
- O próprio jogo valida item e capacidade. Uma recusa aparece na tela.
- Uma exceção na entrega é capturada, a trava do save é devolvida e a mecânica se desliga até reiniciar.
- Alguns itens, como projetos, são consumidos ao serem entregues. O destino não muda isso.
- Itens sem nome oficial ficam fora da lista.
- O jogo recusou armas, munições e carregadores soviéticos e americanos, provavelmente por serem de DLC. O menu não contorna essa recusa.
- Correção: a primeira versão lia o som do item (`+0x90`) como se fosse o identificador, e tudo caía em "Outros". Os campos certos da ficha são `+0xE0` tipo, `+0xE8` família, `+0x134` classe e `+0x140` qualidade a partir de zero.

### Qualidade das armas equipadas

| Campo | Valor |
|---|---|
| Entrada | Arma equipada e qualidade desejada, entre as que existem na família dela |
| Faixa | 1 a 5. A 6 é experimental e só existe em 15 das 38 famílias |
| Aplicação | Muda o código do registro na mochila e chama a rotina do jogo que atualiza a arma equipada (`0x738620`) |
| Preserva | Exemplar, espaço, acessórios e munição que servem na nova qualidade |
| O que não serve | É desmontado pela rotina do jogo (`0x71A830`) e fica solto na mochila, com aviso na tela |
| Persistência | **Permanente. Entra no save** |
| Reversão | Escolher a qualidade anterior ou restaurar a cópia dos saves |

- Usa as mesmas proteções da entrega: cópia dos saves, conferência das funções, partida própria e desligamento após falha.
- Só troca entre armas do mesmo tipo e da mesma família.
- Entre 1 e 5, os acessórios servem em todas, com exceção de extensões e compensadores na pistola soviética. A 6 costuma usar outra munição.
- A estrutura do save foi conferida lendo a memória do jogo aberto, sem escrever nela.

### Pontos de projetos

| Campo | Valor |
|---|---|
| Entrada | Saldo de cada categoria: munição, cura e equipamentos, roupas, experimentais, companheiro e DLC |
| Ações | Somar, tirar ou completar, que leva o saldo ao custo exato dos projetos que faltam |
| Faixa | 0 a 99999, ou o máximo definido pelo jogo para a moeda |
| Desafios | Os aprimoramentos usam contadores que não são gastos. Completar leva o contador à maior marca que falta |
| Aplicação | `0x6E2C40` define o saldo, a mesma função usada quando o jogo soma ou gasta pontos. O valor é relido em seguida |
| Persistência | **Permanente. Entra no save** |
| Reversão | Tirar os pontos ou restaurar a cópia dos saves. Projeto já liberado continua liberado |

- O menu só muda o saldo. Quem libera o projeto é a tela do próprio jogo.
- Projetos de DLC ausente ficam fora da conta, pela verificação do jogo (`0x742C30`).
- A origem usada é 0, a mesma da reciclagem no jogo. Com ela, o jogo não envia o evento `CurrencyUpdated`.

## Spawn — `mecanicas/spawn/`, páginas Máquinas e Veículos

- Quantidade de 1 a 12, em círculo, linha ou grade, com espaço conforme o tamanho.
- Busca sem acentos, grupos prontos, repetir e cancelar.
- Cria uma unidade por vez, com pausa. Recusa mira vazia ou a mais de 200 m. Descarta o restante se o jogador se afasta mais de 300 m.
- Mostra na tela o que o jogo recusou. Para objetos, só confirma que o recurso existe e que o pedido foi feito.
- Dependências: partida própria e câmera livre desligada. Persistência: máquinas somem ao sair da área. Objetos podem ficar até voltar ao menu principal.

## Roteiro de validação para o Codex

1. **Queda primeiro.** Instalar, abrir o F5, alternar para outra janela e voltar, minimizar e restaurar. Esperar 30 segundos com o menu aberto. O jogo precisa continuar rodando.
2. Conferir se teclado e mouse não vazam para o jogo com o menu aberto.
3. **Itens, em perfil de teste.** Um consumível na mochila, uma arma no armazém, mochila cheia sem ignorar o limite. Salvar, sair e reabrir para confirmar que ficaram.
4. **Qualidade.** Com a arma na mão, subir de 4 para 5 e conferir dano, acessórios e munição. Repetir com outra arma guardada. Ir para a 6 e voltar. Salvar, sair e reabrir.
5. **Pontos.** Somar 10 em munição, conferir na tela de projetos e liberar um. Tirar pontos. Completar uma categoria pequena. Salvar, sair e reabrir.
6. **Spawn.** Uma máquina pequena, depois 5 em círculo, depois cancelar no meio.

O pacote de baús (`feat/gerador-loot`) está copiado em `dropzone/` na pasta do jogo, mas só tem efeito com as opções de inicialização da Steam. Ele não participou das quedas.
