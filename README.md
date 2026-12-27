**Português (Brasil)** · [English](README.en.md)

<p align="center">
  <img src="docs/aurora-gz.svg" alt="Aurora GZ, menu de mods para Generation Zero em português, com uma ilustração da lista de páginas do menu" width="100%">
</p>

# Aurora GZ 1.1

[**Baixar Aurora GZ 1.1 para Windows x64**](https://github.com/Lucas-Belucci-Bellini/GenerationZero-ModMenu/releases/download/v1.1/Aurora-GZ-v1.1-win64.zip) · [Notas da versão](RELEASE-1.1.md)

Menu de mods em português e inglês para o **Generation Zero** da Steam. Aperte **F5** durante a partida e mude as regras: vida infinita, itens de fim de jogo na mochila, clima sob controle e um Tanque com escolta na sua frente, se for isso que você quer.

**Trocar idioma** → **F5 → Configurações → Idioma / Language → English**. Para voltar, use **Settings → Idioma / Language → Português (Brasil)**. A escolha é salva automaticamente. Textos fornecidos pelo jogo seguem o idioma dele.

**[Modo deus](#modo-deus)** · **[Caos](#caos)** · **[Páginas](#o-que-tem-em-cada-página)** · **[Atalhos](#atalhos)** · **[Instalar](#instalar)** · **[O que já foi testado](#o-que-já-foi-testado)** · **[Compilar](#compilar)**

> [!WARNING]
> **Copie seus saves antes de usar.** Itens, qualidade das armas, pontos, nível e experiência ficam gravados no seu progresso. Use só em partida solo: o menu não bloqueia o multiplayer por conta própria.

## Modo deus

Em **Jogador e inventário**, ligue:

| Opção | O que muda |
|---|---|
| Invulnerável | Você não sofre dano |
| Resistência infinita | Corra sem parar |
| Munição infinita | Atire sem gastar munição |
| Itens posicionáveis e consumíveis infinitos | Minas, torretas e kits médicos não acabam |
| Recursos ilimitados | Fabrique e construa sem gastar materiais |
| Peso ilimitado e Armazenamento ilimitado | Carregue e guarde tudo |
| Multiplicador de dano por disparo | De 0,1 a 100 vezes |
| Indetectável por máquinas | Elas não percebem você |

Depois, em **Itens**, use **Subir todas para 5** e deixe as armas equipadas na qualidade máxima normal.

## Caos

- **Chefe com escolta.** Em **Máquinas**, abra **Grupos prontos**. Também há Enxame de carrapatos, Patrulha e Caçada.
- **Exército particular.** Marque **Criar máquinas aliadas** e crie até 12 por vez, em círculo, linha ou grade.
- **Vire a máquina.** Mire em uma, abra o menu e escolha **Controlar máquina selecionada**.
- **Moto sem limites.** Combustível infinito, sem resistência do ar e velocidade multiplicada.
- **Tempestade.** Raios, neve, vento e nuvens, cada um no seu controle.
- **Fim de jogo no começo.** Escolha entre mais de 2.600 itens e mande para a mochila ou para o armazém da base.

Exagerou? Na criação de máquinas e na entrega de itens, **Cancelar** interrompe o que ainda está na fila.

## O que tem em cada página

| Página | Recursos |
|---|---|
| **Jogador e inventário** | Saúde, resistência, inventário, HUD, câmera livre, terceira pessoa, viagem rápida para qualquer ponto do mapa, facção, construção sem restrições, nível, experiência e pontos de habilidade |
| **Teleporte** | Ponto da mira, coordenadas e locais predefinidos, com busca |
| **Hora e clima** | Hora, pausa e velocidade do tempo, relógio real, nuvens, chuva, neve, raios e vento |
| **Veículos** | Combustível, velocidade, invulnerabilidade e criação de veículos, dispositivos, construções e personagens |
| **Máquinas** | Criação com quantidade e formação, busca sem acentos, grupos prontos, invasão garantida e controle remoto |
| **Itens** | Entrega de itens, qualidade das armas equipadas e pontos de projetos |
| **Configurações** | Idioma, teclas, tamanho da fonte e inicialização rápida |

<details>
<summary><strong>Itens: como funciona</strong></summary>

- **Entrega.** A lista vem do próprio jogo, com busca, categoria e qualidade. O limite de peso vale, a menos que você marque **Ignorar limite de peso**.
- **Qualidade.** De 1 a 5, mantendo a arma e os acessórios compatíveis. O que não servir volta para a mochila. A qualidade 6 é experimental e só existe em parte das armas.
- **Pontos de projetos.** Some, tire ou use **Completar** para chegar ao custo do que falta em cada categoria. Quem libera o projeto é a tela do próprio jogo.
- **DLC.** Se o jogo recusar um item, o menu mostra a recusa e não tenta contornar.

</details>

## Atalhos

| Tecla | Ação |
|---|---|
| **F5** | Abrir e fechar o menu. No controle, pressione os dois analógicos |
| **F1** | Câmera livre |
| **F2** | Teleportar para onde você está mirando |
| **F3** | Ocultar o HUD |
| **F4** | Terceira pessoa |
| **↑ ↓** e **Enter** | Navegar e abrir uma página. O mouse também funciona |
| **Backspace** | Voltar |

Todas as teclas de função podem ser trocadas em **Configurações**.

## Instalar

Baixe e extraia o ZIP da versão 1.1. Use a DLL incluída.

1. Feche o jogo.
2. Copie a pasta `Documentos\Avalanche Studios\GenerationZero\Saves` para um lugar seguro.
3. Na Steam, clique no jogo com o botão direito e vá em **Gerenciar > Explorar arquivos locais**.
4. Coloque `xinput9_1_0.dll` ao lado de `GenerationZero_F.exe`. Se já houver um arquivo com esse nome, guarde uma cópia dele.
5. Abra o jogo pela Steam, entre em uma partida solo e aperte **F5** depois que o personagem carregar.

**Desinstalar:** feche o jogo e apague `xinput9_1_0.dll`. O que já entrou no save continua lá. Para desfazer isso, restaure a cópia dos saves.

## Segurança do seu progresso

- Antes da primeira alteração feita em **Itens** em cada sessão, o menu copia os saves para `%LOCALAPPDATA%\AuroraGZ\Saves`. Sem a cópia completa, nada é alterado.
- A página **Itens** confere as funções do jogo antes de usá-las. Se uma atualização mudar alguma delas, a página se desliga.
- As outras páginas **não** fazem cópia. Nível, experiência e pontos de habilidade ficam em **Jogador e inventário**, então faça a sua antes de mexer neles.

## O que já foi testado

Na versão 1.1, a troca nos dois sentidos e a leitura do INI foram testadas no Dear ImGui fora do jogo. A validação em partida ainda está pendente. A tabela registra os testes da versão 1.0 na Steam.

| Recurso | Situação |
|---|---|
| Estabilidade | ✅ O jogo caía com o menu aberto. A causa foi corrigida, e uma sessão de 2h38 terminou sem queda nem travamento |
| Itens na mochila | ✅ Mais de 300 entregas aceitas pelo jogo |
| Qualidade das armas | ✅ Seis trocas aceitas pelo jogo |
| Pontos de projetos | ✅ Mais de 90 ajustes aceitos pelo jogo |
| Itens, qualidade e pontos depois de salvar e reabrir | ✅ Confirmado pelo jogador em partida |
| Entrega no armazém da base | ✅ Confirmado pelo jogador em partida |
| Criação em quantidade, formações e grupos | ✅ Confirmado pelo jogador em partida |
| Demais controles, herdados do projeto original | ✅ Confirmado pelo jogador em partida |
| Multiplayer, Xbox e Microsoft Store | ❌ Fora do escopo |

Os detalhes técnicos e o roteiro de validação estão em [MECANICAS-STATUS.md](MECANICAS-STATUS.md).

## Compilar

Requisitos: Windows, Git, [Node.js](https://nodejs.org), CMake e as ferramentas de C++ do Visual Studio 2022.

> [!IMPORTANT]
O patch de compilação foi regenerado e validado sobre a versão 1.5.1. Aplique conforme o README.

O Aurora é aplicado por cima do Generation Zero Console Thingy 1.5.1. Com a árvore original em `build/console`, rode na raiz, nesta ordem:

```powershell
git -C build/console apply ../../nativo/cmake.patch
node nativo/adaptar.cjs
node nativo/traduzir.cjs
node mecanicas/estabilidade/aplicar.cjs
node mecanicas/itens/aplicar.cjs
node mecanicas/spawn/aplicar.cjs
node nativo/bilingue.cjs
cmake -S build/console -B build/native -G "Visual Studio 17 2022" -A x64
cmake --build build/native --config Release --target xinput9_1_0
```

A DLL sai em `build/native/out/Release/Release`.

Para testar as regras sem abrir o jogo, use os comandos da seção [Testes](MECANICAS-STATUS.md#testes). São 39 verificações.

## Manutenção

A versão 1.1 encerra o desenvolvimento de novas funções por enquanto. A prioridade é corrigir eventuais falhas.

## Estrutura

| Pasta | Conteúdo |
|---|---|
| [`mecanicas/`](mecanicas) | Estabilidade, itens e criação de máquinas e objetos, com testes |
| [`nativo/`](nativo) | Adaptação do menu, tradução e licenças |
| [`bridge/`](bridge) | Painel externo para Windows e monitor da Steam, da fase anterior |
| [`ui/`](ui) | Protótipo do painel em página web, da fase anterior |

Não use o painel externo e o Aurora ao mesmo tempo, porque os dois podem capturar a tecla F5.

**Documentação:** [diário de trabalho](STATUS.md) · [mecânicas](MECANICAS-STATUS.md) · [menu nativo](AURORA.md) · [testes em partida](TESTE-PTBR.md) · [propostas](ROADMAP.md) · [guia de colaboração](CLAUDE.md)

## Créditos

O Aurora existe graças ao **[Generation Zero Console Thingy](https://github.com/j4ceee/gz-console-thingy)**, de [jacee](https://github.com/j4ceee), que fornece a base do menu e boa parte dos controles. Ele parte do [jc4-console-thingy](https://github.com/aaronkirkham/jc4-console-thingy), de Aaron Kirkham, e credita as tabelas de aSwedishMagyar, sanitka e pigeon.

O projeto original usa a licença MIT, mantida em [`nativo/LICENSE-Console-Thingy.txt`](nativo/LICENSE-Console-Thingy.txt). As licenças de Dear ImGui, MinHook, meow-hook e das fontes estão em [`nativo/licenses/`](nativo/licenses).

Projeto de fã, sem vínculo com os criadores ou a distribuidora do Generation Zero. O jogo e as marcas pertencem aos seus donos.
