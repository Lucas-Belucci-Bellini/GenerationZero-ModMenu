// Acrescenta a página "Itens" e a entrega de itens em build/console/src.
// Rodar na raiz do projeto, depois de nativo/adaptar.cjs, nativo/traduzir.cjs e mecanicas/estabilidade/aplicar.cjs.
const { aplicar } = require('../comum/trocar.cjs')

aplicar({
  nome: 'Itens',
  marca: 'gz::Itens',
  pasta: __dirname,
  copias: [['itens.h', 'itens/itens.h'], ['registro.h', 'itens/registro.h'], ['pontos.h', 'itens/pontos.h'], ['ponte.h', 'itens/ponte.h'], ['ponte.cpp', 'itens/ponte.cpp'], ['../comum/texto.h', 'comum/texto.h']],
  trocas: {
    'imgui/ui.cpp': [
      ['#include "ui.h"\n', '#include "ui.h"\n#include "itens/ponte.h"\n'],
      ['"Máquinas","Configurações"};', '"Máquinas","Configurações","Itens"};'],
      ['"Teclas e opções da interface."};', '"Teclas e opções da interface.","Itens, qualidade das armas e pontos de projetos."};'],
      ['cursor=(cursor+5)%6;', 'cursor=(cursor+6)%7;'],
      ['cursor=(cursor+1)%6;', 'cursor=(cursor+1)%7;'],
      ['%d / 6"', '%d / 7"'],
      ['for(int i=0;i<6;i++)', 'for(int i=0;i<7;i++)'],
      ['case 5: UITabs::RenderSettingsTab(); break;', 'case 5: UITabs::RenderSettingsTab(); break;\n                case 6: gz::Itens::Desenhar(); break;'],
    ],
    'game/util/game_update.h': [
      ['#include "imgui/ui.h"\n', '#include "imgui/ui.h"\n#include "itens/ponte.h"\n'],
      ['            ProcessPendingHacks();\n', '            ProcessPendingHacks();\n            gz::Itens::Atualizar();\n'],
    ],
  },
})
