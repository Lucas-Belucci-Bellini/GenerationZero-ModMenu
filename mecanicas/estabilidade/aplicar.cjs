// Aplica a correção de estabilidade em build/console/src.
// Rodar na raiz do projeto, depois de nativo/adaptar.cjs (e de nativo/traduzir.cjs, se usado).
// Confere todos os trechos antes de gravar. Rodar de novo não altera nada.
const fs = require('node:fs')
const path = require('node:path')

const SRC = 'build/console/src/'
const MARCA = 'aurora::estabilidade'

const trocas = {
  'input.cpp': [
    ['#include "imgui/ui.h"\n', '#include "imgui/ui.h"\n#include "estabilidade/filtro.h"\n'],
    ['        // block everything else from reaching the game\n        return true;\n',
     '        // retém só teclado e mouse. Reter WM_PAINT congela o jogo e aciona o vigia de 10 s\n        return aurora::estabilidade::EntradaDoUsuario(message);\n'],
  ],
  'patches.cpp': [
    ['LRESULT WndProc(HWND hwnd, UINT msg, WPARAM wParam, LPARAM lParam)\n{\n',
     'LRESULT WndProc(HWND hwnd, UINT msg, WPARAM wParam, LPARAM lParam)\n{\n    aurora::estabilidade::Mensagem(msg);\n'],
    ['                case WM_MOUSEMOVE:\n                    return true;\n',
     '                case WM_MOUSEMOVE:\n                    return aurora::estabilidade::Reter(hwnd, msg, wParam, lParam);\n'],
    ['        if (Input::FeedEvent(msg, wParam, lParam)) {\n            return true;\n',
     '        if (Input::FeedEvent(msg, wParam, lParam)) {\n            return aurora::estabilidade::Reter(hwnd, msg, wParam, lParam);\n'],
    ['namespace gz\n{\nLRESULT WndProc(', '#include "estabilidade/filtro.h"\n#include "estabilidade/vigia.h"\n\nnamespace gz\n{\nLRESULT WndProc('],
  ],
  'graphics.cpp': [
    ['#include "game/device.h"\n', '#include "game/device.h"\n#include "estabilidade/vigia.h"\n'],
    ['    const auto& gfx = Get();\n\n    // Only retrieve',
     '    const auto& gfx = Get();\n    aurora::estabilidade::Quadro(gz::UI::Get()->IsVisible(), gz::secaoGZ);\n\n    // Only retrieve'],
  ],
  // Sem jogador (carregamento, morte, saída), GetPlayer devolvia nulo menos 0x10, que passa em "if (player)".
  'game/player_network.h': [
    ['        [[nodiscard]] CPlayer* GetPlayer() const\n        {\n',
     '        [[nodiscard]] CPlayer* GetPlayer() const\n        {\n            if (!m_playerPtr) return nullptr; // aurora::estabilidade\n'],
  ],
  'game/player_network_manager.h': [
    ['return GetNetworkPlayer()->GetPlayer();', 'return m_LocalPlayer ? m_LocalPlayer->GetPlayer() : nullptr; // aurora::estabilidade'],
    ['return GetNetworkPlayer()->GetCharacter();', 'return m_LocalPlayer ? m_LocalPlayer->GetCharacter() : nullptr;'],
    ['return GetNetworkPlayer()->GetNetworkComponent();', 'return m_LocalPlayer ? m_LocalPlayer->GetNetworkComponent() : nullptr;'],
  ],
  'game/animal_network.h': [
    ['CCharacter* playerChar = CNetworkPlayerManager::instance()->GetPlayer()->GetCharacter();',
     'auto* playerMgr = CNetworkPlayerManager::instance(); // aurora::estabilidade\n                CCharacter* playerChar = playerMgr ? playerMgr->GetCharacter() : nullptr;'],
  ],
  'game/camera_collision_modifier.h': [
    ['auto* character = CNetworkPlayerManager::instance()->GetPlayer()->GetCharacter();\n            if (character->IsControllingEntity())',
     'auto* playerMgr = CNetworkPlayerManager::instance(); // aurora::estabilidade\n            auto* character = playerMgr ? playerMgr->GetCharacter() : nullptr;\n            if (character && character->IsControllingEntity())'],
  ],
  'game/util/game_update.h': [
    ['if (playerInvulnerable && !playerDamageable->IsInvulnerable())',
     'if (playerDamageable && playerInvulnerable && !playerDamageable->IsInvulnerable()) // aurora::estabilidade'],
    ['if (settings.enableInfiniteBikeHealth && !vehicleDamageable->IsInvulnerable())',
     'if (vehicleDamageable && settings.enableInfiniteBikeHealth && !vehicleDamageable->IsInvulnerable())'],
  ],
}

const prontos = []
let jaAplicados = 0
for (const [arquivo, lista] of Object.entries(trocas)) {
  const original = fs.readFileSync(SRC + arquivo, 'utf8')
  if (original.includes(MARCA)) { jaAplicados++; continue }
  const crlf = original.includes('\r\n')
  let texto = original.replaceAll('\r\n', '\n')
  for (const [de, para] of lista) {
    if (texto.split(de).length !== 2) throw Error(`${arquivo}: trecho esperado não encontrado uma única vez:\n${de}`)
    texto = texto.replace(de, () => para)
  }
  prontos.push([SRC + arquivo, crlf ? texto.replaceAll('\n', '\r\n') : texto])
}
if (jaAplicados && prontos.length) throw Error('Correção aplicada pela metade. Recrie build/console/src e rode de novo.')

fs.mkdirSync(SRC + 'estabilidade', { recursive: true })
for (const f of ['filtro.h', 'vigia.h']) fs.copyFileSync(path.join(__dirname, f), SRC + 'estabilidade/' + f)
for (const [arquivo, texto] of prontos) fs.writeFileSync(arquivo, texto)
console.log(prontos.length ? `Estabilidade: ${prontos.length} arquivos corrigidos.` : 'Estabilidade: já aplicada.')
