const el = id => document.getElementById(id)
const data = valor => typeof valor === 'string' && Number.isFinite(Date.parse(valor)) ? new Date(valor).toLocaleString('pt-BR') : '—'
const estados = { aberto:'JOGO ABERTO', fechado:'JOGO FECHADO', sem_resposta:'SEM RESPOSTA' }
let timer
async function atualizar() {
  if (el('atualizar').disabled) return
  clearTimeout(timer)
  el('atualizar').disabled = true
  try {
    const resposta = await fetch('/api/sessao',{cache:'no-store',signal:AbortSignal.timeout(23000)})
    if (!resposta.ok) throw new Error()
    const s = await resposta.json()
    el('estado').textContent = estados[s.jogo]
    el('build').textContent = s.build || '—'
    el('inicio').textContent = data(s.inicioUtc)
    el('mods').textContent = s.dropzone ? 'Presente' : 'Ausente'
    el('saves').replaceChildren()
    if (!s.perfis.length) el('saves').textContent = 'Nenhum save local encontrado.'
    s.perfis.forEach((p,i) => {
      const item = document.createElement('article')
      item.textContent = 'Perfil ' + (i+1) + ' · ' + p.bytes.toLocaleString('pt-BR') + ' bytes · ' + (p.temBac ? 'Com .bac' : 'Sem .bac')
      const linha = document.createElement('strong')
      linha.textContent = 'Última gravação em ' + data(p.gravadoUtc)
      item.append(linha)
      el('saves').append(item)
    })
    el('hora').textContent = 'Atualizado às ' + new Date().toLocaleTimeString('pt-BR')
  } catch {
    el('estado').textContent = 'LEITURA INDISPONÍVEL'
    for (const id of ['build','inicio','mods','saves']) el(id).textContent = '—'
    el('hora').textContent = 'Confira se o monitor está em execução.'
  } finally {
    el('atualizar').disabled = false
    if (!document.hidden) timer = setTimeout(atualizar,15000)
  }
}
el('atualizar').onclick = atualizar
document.addEventListener('visibilitychange',()=>document.hidden ? clearTimeout(timer) : atualizar())
atualizar()
