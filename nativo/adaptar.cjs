const fs=require('node:fs')
const base='build/console/src/imgui/'
function editar(file,fn) {
 const a=fs.readFileSync(base+file,'utf8').replaceAll('\r','')
 const b=fn(a)
 if(!b || a===b) throw Error(file)
 fs.writeFileSync(base+file,b)
}
editar('ui_settings.h',s=>s.replace('toggleUIKey = VK_F1','toggleUIKey = VK_F5').replace('freeCamKey = VK_F5','freeCamKey = VK_F1'))
editar('ui.h',s=>s+'\nnamespace gz { inline int secaoGZ = -1; }\n')
editar('ui.cpp',s=>{
 let a=s.indexOf('    ImGui::Begin("Generation Zero Console Thingy")')
 let b=s.indexOf('    ImGui::PopFont();',s.indexOf('ImGui::EndTabBar()',a))
 if(a<0||b<a) throw Error('Versão inesperada')
 return s.slice(0,a)+fs.readFileSync('nativo/menu.inc','utf8').replace(/^\uFEFF/,'')+'\n'+s.slice(b)
})
const nomes={'Health':'Saúde','Stamina':'Resistência','Inventory':'Inventário','Spawning':'Criar no mundo','World Time':'Hora do mundo','Time of Day':'Hora do dia','Pause Time':'Pausar tempo','Weather':'Clima','Control Weather':'Controlar clima','Teleportation':'Teleporte','Use Current Position':'Usar posição atual','Teleport':'Teleportar','Predefined Locations':'Locais predefinidos','Teleport to Aim Position':'Teleportar até o ponto indicado','Vehicles':'Veículos','Hotkeys':'Atalhos','Cloud Density':'Densidade de nuvens','Time Scale':'Velocidade do tempo','Mirror Real Time':'Sincronizar com o relógio','Transition':'Transição','Spawn at Aim Position':'Criar no ponto indicado','Unlimited Carry Weight':'Peso ilimitado','Infinite Stamina':'Resistência infinita','Infinite Vehicle Fuel':'Combustível infinito','Machines':'Máquinas','Game Settings':'Opções do jogo','Mod Settings':'Opções do menu'}
for (const tab of ['world','player','machine','settings']) editar('ui_tabs/'+tab+'_tab.cpp',s=>{
 if(tab==='world'||tab==='player') s=s.replace(/if \(ImGui::CollapsingHeader\(ICON_MD_(\w+) /g,(all,icon)=>{
   let secao=tab==='player'?(icon==='PEDAL_BIKE'?3:0):({PIN_DROP:1,LOCATION_ON:1,ACCESS_TIME:2,WB_SUNNY:2,ADD_CIRCLE:3}[icon]??-2)
   return all.replace('if (','if (secaoGZ == '+secao+' && ')
 })
 return s.replace(/"( ?)([^"\n]+)"/g,(a,sp,k)=>Object.hasOwn(nomes,k)?'"'+sp+nomes[k]+'"':a)
})
editar('ui_tabs/settings_tab.cpp',s=>s.replace('toggleUIKey = VK_F1','toggleUIKey = VK_F5').replace('freeCamKey = VK_F5','freeCamKey = VK_F1').replace('F1 (Toggle UI)','F5 (Menu)').replace('F5 (Free Cam)','F1 (Câmera livre)'))
