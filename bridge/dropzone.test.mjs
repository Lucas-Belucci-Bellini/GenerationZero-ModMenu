import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { perfil } from './dropzone.mjs'

async function ambiente(t) {
  const root=await mkdtemp(join(tmpdir(),'gzmm-teste-'))
  t.after(()=>rm(root,{recursive:true,force:true}))
  const src=join(root,'pacote')
  await mkdir(join(src,'ui'),{recursive:true})
  await writeFile(join(src,'ui','hud_i1.ddsc'),'amostra sintética')
  return {root,src,usar:(acao,verificar=async()=>{})=>perfil(root,acao,src,verificar)}
}
test('preparar, ativar, desativar e reativar sem mudar a origem',async t=>{
  const {root,src,usar}=await ambiente(t)
  assert.deepEqual(await usar('analisar'),{texturas:1,ocupado:false})
  assert.equal((await usar('instalar')).estado,'preparado')
  await usar('ativar')
  await usar('desativar')
  await usar('ativar')
  const ler=d=>readFile(join(d,'ui','hud_i1.ddsc'))
  assert.deepEqual(await ler(join(root,'dropzone')),await ler(src))
})
test('recusa pasta preexistente',async t=>{
  const {root,usar}=await ambiente(t)
  await mkdir(join(root,'dropzone'))
  await assert.rejects(usar('instalar'),/ocupado/)
  await assert.rejects(usar('desativar'),/propriedade/)
})
test('bloqueia jogo aberto e arquivos extras',async t=>{
  const {src,usar}=await ambiente(t)
  await assert.rejects(usar('instalar',async()=>{throw Error('aberto')}),/aberto/)
  await writeFile(join(src,'ui','extra.dll'),'x')
  await assert.rejects(usar('analisar'),/texturas/)
})
test('preserva alteração feita por outro mod',async t=>{
  const {root,usar}=await ambiente(t)
  await usar('instalar')
  await usar('ativar')
  const f=join(root,'dropzone','ui','hud_i1.ddsc')
  await writeFile(f,'novo')
  await assert.rejects(usar('desativar'),/alterado/)
  assert.equal(await readFile(f,'utf8'),'novo')
})
