// Troca a criação direta por pedidos com quantidade, formação, busca, grupos e repetição.
// Rodar na raiz do projeto, depois de mecanicas/estabilidade/aplicar.cjs.
const { aplicar } = require('../comum/trocar.cjs')

const COLUNA = '                                        '
aplicar({
  nome: 'Spawn',
  marca: 'gz::Criar',
  pasta: __dirname,
  copias: [['criacao.h', 'criar/criacao.h'], ['ponte.h', 'criar/ponte.h'], ['ponte.cpp', 'criar/ponte.cpp'], ['../comum/texto.h', 'comum/texto.h']],
  trocas: {
    'imgui/ui_tabs/machine_tab.cpp': [
      ['#include "game/data/spawnables_data.h"\n', '#include "game/data/spawnables_data.h"\n#include "criar/ponte.h"\n'],
      ['                ImGui::Indent();\n                if (ImGui::CollapsingHeader(',
       '                gz::Criar::Opcoes(true, hackMachineOnSpawn, settings.machinesForceSpawn);\n                ImGui::Indent();\n                if (ImGui::CollapsingHeader('],
      [`${COLUNA}CVector3f aimPos = player->GetAimPosition();
${COLUNA}CAnimal* animal = reserveWorld->GetSpawnSystem()->SpawnAtPosition(reserveWorld->m_PopulationManager,
${COLUNA}    spawnable.tag, aimPos, settings.machinesForceSpawn);

${COLUNA}if (hackMachineOnSpawn && animal)
${COLUNA}{
${COLUNA}    QueueHack(animal);
${COLUNA}}
`, `${COLUNA}gz::Criar::Pedir(spawnable.tag, spawnable.name, 'm', hackMachineOnSpawn, settings.machinesForceSpawn);\n`],
    ],
    'imgui/ui_tabs/world_tab.cpp': [
      ['#include "game/data/spawnables_data.h"\n', '#include "game/data/spawnables_data.h"\n#include "criar/ponte.h"\n'],
      ['            ImGui::Indent();\n            for (const auto & category : Data::spawnCategories)',
       '            gz::Criar::Opcoes(false);\n            ImGui::Indent();\n            for (const auto & category : Data::spawnCategories)'],
      ['spawnSys->SpawnCategoryAtAimPosition(spawnable.tag, category.spawnSystemType);',
       'gz::Criar::Pedir(spawnable.tag, spawnable.name, category.spawnSystemType);'],
    ],
    'game/util/game_update.h': [
      ['#include "imgui/ui.h"\n', '#include "imgui/ui.h"\n#include "criar/ponte.h"\n'],
      ['            ProcessPendingHacks();\n', '            gz::Criar::Atualizar();\n            ProcessPendingHacks();\n'],
    ],
  },
})
