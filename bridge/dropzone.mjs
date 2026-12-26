import { lstat, readdir, mkdir, copyFile, rename, readFile, writeFile } from 'node:fs/promises'
import { constants } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'

async function stat(p) {
  try { return await lstat(p) } catch(e) { if(e.code!=='ENOENT') throw e }
}
async function pasta(p) {
  if (!(await stat(p))?.isDirectory()) throw Error('Diretório ausente ou link recusado')
}
async function inventario(dir) {
  await pasta(dir)
  const itens=await readdir(dir)
  if(itens.length!==1 || itens[0].toLowerCase()!=='ui') throw Error('Selecione uma pasta dropzone contendo apenas ui')
  const ui=join(dir,itens[0])
  await pasta(ui)
  const nomes=(await readdir(ui)).sort()
  if(!nomes.length || nomes.length>128) throw Error('Esperado de 1 a 128 texturas')
  const arquivos=[]
  let total=0
  for(const nome of nomes) {
    if(!/^[a-z0-9_-]+\.ddsc$/i.test(nome) || /^(con|aux|nul|prn|com\d|lpt\d)\./i.test(nome))
      throw Error('Aceitas somente texturas de interface .ddsc')
    const caminho=join(ui,nome)
    const info=await stat(caminho)
    if(!info?.isFile() || !info.size || (total+=info.size)>134217728) throw Error('Arquivo inválido ou pacote acima de 128 MiB')
    const hash=createHash('sha256').update(await readFile(caminho)).digest('hex')
    arquivos.push({nome,hash})
  }
  return {ui,arquivos}
}

// A CLI Windows injeta a verificação de processo. Sem ela, só é possível analisar.
export async function perfil(raiz,acao,origem,verificar) {
  const ativo=join(raiz,'dropzone'), reserva=join(raiz,'GZMM-desativado')
  const registro=join(raiz,'GZMM-texturas.json')
  const existe=!!await stat(ativo), guardado=!!await stat(reserva)
  if(acao==='analisar') {
    const {arquivos}=await inventario(origem)
    return {texturas:arquivos.length,ocupado:existe||guardado||!!await stat(registro)}
  }
  if(!['instalar','ativar','desativar'].includes(acao)) throw Error('Ação desconhecida')
  await verificar()
  if(acao==='instalar') {
    if(existe || guardado || await stat(registro)) throw Error('Destino ocupado. Nenhum arquivo substituído.')
    const {ui,arquivos}=await inventario(origem)
    await mkdir(reserva)
    await mkdir(join(reserva,'ui'))
    for(const {nome} of arquivos)
      await copyFile(join(ui,nome),join(reserva,'ui',nome),constants.COPYFILE_EXCL)
    if(JSON.stringify((await inventario(reserva)).arquivos)!==JSON.stringify(arquivos)) throw Error('Cópia divergente. Perfil inativo.')
    await writeFile(registro,JSON.stringify(arquivos),{flag:'wx'})
    return {estado:'preparado',texturas:arquivos.length}
  }
  const ligar=acao==='ativar'
  if(ligar ? (existe||!guardado) : (!existe||guardado)) throw Error('Estado incompatível ou destino ocupado')
  if(!(await stat(registro))?.isFile()) throw Error('Sem registro de propriedade do perfil')
  const de=ligar?reserva:ativo, para=ligar?ativo:reserva
  const {arquivos}=await inventario(de)
  if(JSON.stringify(arquivos)!==await readFile(registro,'utf8')) throw Error('Conteúdo alterado. Operação cancelada.')
  await verificar()
  if(await stat(para)) throw Error('Destino ocupado')
  await rename(de,para)
  return {estado:ligar?'pasta_ativa':'desativado',texturas:arquivos.length}
}
