const fs = require('node:fs')
const pt = require('./pt-BR.json')
const root = 'build/console/src/'
const formatos = s => (s.match(/%[-+0-9.]*(?:ll|z|t)?[a-zA-Z%]|\\[n0t]/g) || []).join('|')
const usados = new Set()
function traduzir(s) {
  const [base] = s.split('##')
  const k = base.trim()
  if (!Object.hasOwn(pt,k)) return s
  if (formatos(k)!==formatos(pt[k]) || pt[k].includes('"')) throw Error(k)
  usados.add(k)
  return s.replace(k,()=>pt[k])
}
const arquivos = ['imgui/ui.cpp', ...['world','player','machine','settings'].map(n=>'imgui/ui_tabs/'+n+'_tab.cpp'),
  ...['weather_data','collectibles_data','spawnables_data',...['machines','vehicles','deployables','buildings','npcs'].map(n=>'spawnables/'+n)].map(n=>'game/data/'+n+'.h')]
const edits = arquivos.map(file=>{
  const src = fs.readFileSync(root+file,'utf8')
  const out = src.split('\n').map(line=>{
    if (/^\s*(#|\/\/)/.test(line)) return line
    if (file.endsWith('.h')) return line.replace(/^(\s*\{\s*")([^"]+)"/,(_,prefix,label)=>prefix+traduzir(label)+'"')
      .replace(/, "([^"]+)"\}/,(_,hint)=>', "'+traduzir(hint)+'"}')
    return line.replace(/"((?:[^"\\]|\\.)*)"/g,(_,s)=>'"'+traduzir(s)+'"')
  }).join('\n')
  return [root+file,out]
})
for (const [path,text] of edits) fs.writeFileSync(path,text)
console.log(usados.size,'textos traduzidos. Entradas sem uso:',Object.keys(pt).filter(k=>!usados.has(k)))

