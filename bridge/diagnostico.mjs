import { listarCatalogo } from './arc.mjs'
const { estado, funcoes, variaveis, erros } = await listarCatalogo()
console.log(JSON.stringify({ estado, funcoes: funcoes.length, variaveis: variaveis.length, erros }, null, 2))
process.exitCode = estado === 'conectado' ? 0 : estado === 'parcial' ? 2 : 1
