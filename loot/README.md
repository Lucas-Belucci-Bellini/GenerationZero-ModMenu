# Gerador de loot

Cria uma versão ajustada das tabelas de baús do Generation Zero da Steam. Lê os arquivos do jogo e grava somente em `dist/loot`. Instalar é um passo separado e manual.

> **Ainda não testado em partida.** O arquivo gerado foi conferido por fora. Falta confirmar que o jogo o carrega e que os baús mudam.

## Gerar

Com o Node 24, na raiz do repositório, responda às perguntas na tela:

~~~powershell
node loot/gerar.mjs
~~~

Ou informe os valores. Nos comandos, use ponto em números quebrados, como 1.5:

~~~powershell
node loot/gerar.mjs --quantidade 2 --raridade 2 --cura 1.5
~~~

Acrescente `--simular` para ver o resultado sem gravar. Cada geração substitui a anterior em `dist/loot`.

| Ajuste | Faixa | Efeito |
|---|---|---|
| `--quantidade` | 0.5 a 5 | Multiplica quantos sorteios cada baú faz. Não muda o tamanho das pilhas de munição e materiais. |
| `--raridade` | 0.5 a 4 | Multiplica a chance de cada nível em relação ao anterior. Com 2, o nível 5 ganha 16 vezes em relação ao nível 1. |
| Tipo de item | 0.1 a 10 | Muda a chance desse tipo em relação aos outros do mesmo baú. |

Tipos: `armas`, `municao`, `acessorios`, `cura`, `roupas`, `esquemas`, `materiais` e `equipamentos`.

Valor 1 mantém como está. O relatório mostra uma estimativa antes e depois, feita com os pesos e a posição dos baús no mapa.

## Limites

- O gerador muda a chance do que o baú já pode dar, sem acrescentar itens. Armas, por exemplo, só existem em cerca de 1.800 dos 38 mil baús sorteáveis do mapa, e neles já são quase tudo. Aumentar `--armas` muda pouco.
- Baús que sempre entregam o mesmo conteúdo, como recompensas e missões, não são alterados.
- O que cai de máquinas e o que fica solto no mapa não foi verificado.
- Com quantidade alta, um baú pode ter mais itens do que cabe na mochila.

## Instalar para testar

1. Feche o jogo e faça uma cópia dos saves, em `Documentos\Avalanche Studios\GenerationZero\Saves`. Itens coletados ficam no save mesmo depois de remover o mod.
2. Copie a pasta `dist\loot\dropzone` para dentro da pasta do jogo, ao lado de `GenerationZero_F.exe`. Se já existir uma pasta `dropzone`, pare: outro mod está instalado.
3. Na Steam, abra Propriedades do jogo, Geral, Opções de inicialização. Anote o que já estiver lá e cole:

~~~text
--vfs-fs dropzone --vfs-archive archives_win64/initial --vfs-archive archives_win64/supplemental --vfs-archive archives_win64/optional --vfs-fs .
~~~

4. Abra o jogo pela Steam, sozinho, e procure baús ainda não abertos. Um baú já visto pode ter o conteúdo guardado no save.

Jogue sozinho durante os testes. O efeito em partidas com outras pessoas não foi verificado.

**Desfazer:** feche o jogo, apague a pasta `dropzone` da pasta do jogo e limpe as opções de inicialização. Os arquivos originais não são substituídos.

## Depois de uma atualização do jogo

Remova a pasta `dropzone`, atualize e gere de novo. O `global.gdcc` reúne cerca de 700 configurações, então uma cópia antiga pode causar erros. Se o formato tiver mudado, o gerador avisa e não grava nada. Pelo mesmo motivo, ele não combina com outros mods que tragam um `global.gdcc`.

O arquivo gerado contém dados do jogo. Ele fica fora do Git e não deve ser publicado.

## Testar o código

~~~powershell
node --test loot/loot.test.mjs
~~~

Os testes usam um arquivo sintético e não precisam do jogo.

## Formato

Dentro de `gdc/global.gdcc`, a entrada `settings/all_loot_crates.lootcrates` guarda uma árvore de sorteio por tipo de baú. Os nomes dos campos são deduções.

| Registro | Tamanho | Campos |
|---|---:|---|
| Grupo | 80 bytes | mínimo +24, máximo +28, limite de repetição +32, peso +36, itens +40, subgrupos +56 |
| Item | 64 bytes | nome +0, mínimo +24, máximo +28, limite de repetição +32, peso +36 |
| Baú no mapa | 32 bytes | identificador +0, tipo do baú +8, posição +16 |

Há também uma lista que parece definir quantos baús aparecem em cada local. O gerador não mexe nela.
