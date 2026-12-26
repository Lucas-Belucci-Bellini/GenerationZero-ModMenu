// Aplica trocas de texto na cópia local do mod (build/console/src).
// Confere tudo antes de gravar e não repete uma mecânica já aplicada.
const fs = require('node:fs')
const path = require('node:path')

const SRC = 'build/console/src/'

exports.aplicar = ({ nome, marca, pasta, copias, trocas }) => {
  if (!fs.existsSync(SRC + 'main.cpp')) throw Error(`${SRC} não encontrado. Rode na raiz do projeto, com a árvore do mod preparada.`)
  const prontos = []
  let jaAplicados = 0
  for (const [arquivo, lista] of Object.entries(trocas)) {
    const original = fs.readFileSync(SRC + arquivo, 'utf8')
    if (original.includes(marca)) { jaAplicados++; continue }
    const crlf = original.includes('\r\n')
    let texto = original.replaceAll('\r\n', '\n')
    for (const [de, para] of lista) {
      if (texto.split(de).length !== 2) throw Error(`${arquivo}: trecho esperado não encontrado uma única vez:\n${de}`)
      texto = texto.replace(de, () => para)
    }
    if (!texto.includes(marca)) throw Error(`${arquivo}: a troca não deixou a marca ${marca}`)
    prontos.push([SRC + arquivo, crlf ? texto.replaceAll('\n', '\r\n') : texto])
  }
  if (jaAplicados && prontos.length) throw Error(`${nome} aplicada pela metade. Recrie ${SRC} e rode de novo.`)
  for (const [de, para] of copias) {
    fs.mkdirSync(path.dirname(SRC + para), { recursive: true })
    fs.copyFileSync(path.join(pasta, de), SRC + para)
  }
  for (const [arquivo, texto] of prontos) fs.writeFileSync(arquivo, texto)
  console.log(prontos.length ? `${nome}: ${prontos.length} arquivos alterados.` : `${nome}: já aplicada, fontes atualizadas.`)
}
