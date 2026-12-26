import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
const { JSDOM } = createRequire(new URL('../../build/testdom/package.json',import.meta.url))('jsdom')
test('controles do painel, retorno de estado e catálogo no WebView simulado', async t=>{
  const ler = nome=>readFileSync(new URL('../'+nome,import.meta.url),'utf8')
  const {window:w}=new JSDOM(ler('index.html'),{runScripts:'outside-only',url:'https://painel.invalid/#inicio'})
  t.after(()=>w.close())
  const canal=new w.EventTarget(), enviados=[]
  canal.postMessage=v=>enviados.push(v)
  w.chrome={webview:canal}
  w.HTMLElement.prototype.scrollIntoView=()=>{}
  for(const js of ['logica','dados-simulados','painel']) w.eval(ler('js/'+js+'.js'))
  await new Promise(resolve=>setImmediate(resolve))
  const doc=w.document
  assert.deepEqual(enviados,['pronto'])
  for(const btn of doc.querySelectorAll('.acoes-sessao button')) btn.click()
  assert.deepEqual(enviados.slice(1),['101','102','103','98','97','100','104','105','96'])
  canal.dispatchEvent(new w.MessageEvent('message',{data:'Contador: 3'}))
  assert.match(doc.querySelector('#secao-inicio').textContent,/Contador: 3/)
  doc.querySelector('.conexao .principal').click()
  assert.equal(enviados.at(-1),'voltar')
  w.location.hash='catalogo'
  w.dispatchEvent(new w.HashChangeEvent('hashchange'))
  doc.querySelector('.item').click()
  doc.querySelector('#detalhes .principal').click()
  assert.equal(enviados.length,12)
})
