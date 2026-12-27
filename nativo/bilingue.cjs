// Run last, after the Portuguese UI and gameplay pages have been generated.
const fs = require('node:fs')
const root = 'build/console/src/'
const extra = require('./en.json')
const labels = new Map(Object.entries(require('./pt-BR.json')).map(([en,pt]) =>
  [pt, en.replace('F1 (Câmera livre)', 'F1 (Free Camera)')]))
for (const [pt,en] of Object.entries(extra)) labels.set(pt,en)

function replaceOnce(src, old, next) {
  if (src.split(old).length !== 2) throw Error('Unexpected source: '+old)
  return src.replace(old,()=>next)
}
const formats = s => (s.match(/%[-+0-9.]*(?:ll|z|t)?[a-zA-Z%]|\\[n0t]/g)||[]).join('|')
const used = new Set()
function english(s) {
  const pt = s.split('##')[0].trim()
  if (!labels.has(pt)) return s
  const en = labels.get(pt)
  if (formats(pt)!==formats(en) || en.includes('"')) throw Error(pt)
  used.add(pt)
  return s.replace(pt,()=>en)
}

// Keep adjacent C++ strings together, including icon glyphs, hidden IDs and NUL-separated lists.
const strings = /(?:(?:ICON_MD_\w+|"(?:[^"\\]|\\.)*")\s*)+/g
const literal = /"((?:[^"\\]|\\.)*)"/g
function localize(group) {
  const pt = group.trimEnd()
  const en = pt.replace(literal,(_,s)=>'"'+english(s)+'"')
  return pt === en ? group : '(AuroraLanguage::en() ? '+en+' : '+pt+')'+group.slice(pt.length)
}

const files = ['imgui/ui.cpp', ...['machine','player','world','settings'].map(t=>'imgui/ui_tabs/'+t+'_tab.cpp'),
  'itens/ponte.cpp','itens/itens.h','criar/ponte.cpp','criar/criacao.h']
const changes = new Map()
for (const file of files) {
  let s = fs.readFileSync(root+file,'utf8').replaceAll('\r','')
  if (s.includes('aurora_language.h')) throw Error('Already applied: '+file)
  // These arrays are initialized once. Translate their labels at the point of use.
  s = s.replace(/static const char\* (nomes|dicas|qualidades|formacoes)\[\]/g,'const char* $1[]')
  s = s.replace(/inline const char\* const NOMES\[\][^;]+;|static const std::vector<Conjunto> c = \{[^;]+;|^\s*(?:#|\/\/).*$/gm,
    block=>block.replaceAll('"','\x01'))
  s = s.replace(strings,localize).replaceAll('\x01','"')
  // Catalog IDs, tags, game-provided item names and save paths stay untouched.
  s = s.replace(/\b(?:category|spawnableCategory)\.(?:displayName|description)\b|\b(?:spawnable|preset|s|c)\.(?:name|nome)\b|\bNOMES\[[^\]]+\]|data->name/g,
    name => (name==='s.nome' || (name==='c.nome' && file!=='criar/ponte.cpp')) ? name : 'AuroraLanguage::label('+name+')')
  if (file==='imgui/ui.cpp') {
    s = replaceOnce(s,'settings->ReadLine(line);','AuroraLanguage::read(line);\n    settings->ReadLine(line);')
    s = replaceOnce(s,'ui->m_settings.WriteAll(buf);','ui->m_settings.WriteAll(buf);\n    buf->appendf("%s\\n", AuroraLanguage::setting());')
  }
  if (file.endsWith('settings_tab.cpp')) {
    s = replaceOnce(s,'// -- HOTKEYS --',fs.readFileSync(__dirname+'/idioma.inc','utf8')+'\n// -- HOTKEYS --')
  }
  changes.set(file,'#include "aurora_language.h"\n'+s)
}

// Data tables are static. Resolve their display strings on demand, including search results.
const table = new Map()
for (const file of ['weather_data','collectibles_data','spawnables_data',
  ...['machines','vehicles','deployables','buildings','npcs'].map(x=>'spawnables/'+x)]) {
  for (const line of fs.readFileSync(root+'game/data/'+file+'.h','utf8').split('\n')) {
    if (!/^\s*\{"/.test(line)) continue
    for(const [,k] of line.matchAll(literal)) if(labels.has(k)) table.set(k,english(k))
  }
}
for (const file of ['itens/itens.h','criar/ponte.cpp']) {
  for(const [,k] of fs.readFileSync(root+file,'utf8').matchAll(literal)) if(labels.has(k)) table.set(k,english(k))
}
const missing = [...Object.keys(extra)].filter(k=>!used.has(k))
if(missing.length) throw Error('Unused translations: '+missing.join(', '))
const rows = [...table].map(([pt,en])=>'        {"'+pt+'", "'+en+'"},').join('\n')
const cpp = '#include "aurora_language.h"\n#include <unordered_map>\n'+
  'const char* AuroraLanguage::label(const char* pt) {\n'+
  '    if (!pt || !en()) return pt;\n'+
  '    static const std::unordered_map<std::string_view, const char*> labels = {\n'+rows+'\n    };\n'+
  '    auto it = labels.find(pt);\n    return it == labels.end() ? pt : it->second;\n}\n'
fs.copyFileSync(__dirname+'/aurora_language.h',root+'aurora_language.h')
changes.set('aurora_language.cpp',cpp)
for (const [file,s] of changes) fs.writeFileSync(root+file,s)
console.log('Localized labels:',used.size,'Catalog table:',table.size)
