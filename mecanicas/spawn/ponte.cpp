#include "ponte.h"
#include "criacao.h"
#include "comum/texto.h"

#include <imgui.h>
#include "log.h"
#include "game/animal_network.h"
#include "game/game_state.h"
#include "game/player_network_manager.h"
#include "game/reserve_world.h"
#include "game/spawn_system.h"
#include "game/custom/free_cam.h"
#include "game/data/spawnables_data.h"

using namespace aurora::criar;

namespace gz::Criar
{
namespace
{
    Motor g_motor;
    std::string g_recusa;
    int g_quantidade = 1, g_formacao = 0;

    CPlayer* JogadorAtual()
    {
        auto* rede = CNetworkPlayerManager::instance();
        CPlayer* j = rede ? rede->GetPlayer() : nullptr;
        return j && rede->GetCharacter() ? j : nullptr;
    }

    struct MundoDoJogo : Mundo
    {
        std::string Impedimento() override
        {
            if (!GameState::IsInGame() || !JogadorAtual()) return "Entre em uma partida com o personagem carregado.";
            if (!CNetworkPlayerManager::instance()->GetNetworkPlayer()->IsHost()) return "Disponível apenas na sua própria partida.";
            if (FreeCamState::IsInUse()) return "Saia da câmera livre para criar.";
            return {};
        }
        Ponto Jogador() override { const CVector3f p = JogadorAtual()->GetPositionVector(); return {p.x, p.y, p.z}; }
        Ponto Mira() override { const CVector3f p = JogadorAtual()->GetAimPosition(); return {p.x, p.y, p.z}; }

        bool Criar(const Parte& parte, const Ponto& onde) override
        {
            if (parte.tipo == 'm')
            {
                const auto* mundo = CReserveWorld::instance();
                if (!mundo || !mundo->GetPopulationManager() || !mundo->GetSpawnSystem()) return false;
                CAnimal* maquina = mundo->GetSpawnSystem()->SpawnAtPosition(mundo->m_PopulationManager, parte.tag.c_str(),
                                                                          CVector3f{onde.x, onde.y, onde.z}, parte.forcar);
                if (maquina && parte.aliada) QueueHack(maquina);
                return maquina != nullptr;
            }
            auto* criador = CSpawnSystem::instance();
            if (!criador) return false;
            // O sistema de objetos não informa falha. Confere antes se o recurso existe.
            int32_t tags[32] = {}, invalidas = 0;
            criador->ParseTags(parte.tag.c_str(), tags, &invalidas);
            std::vector<CSpawnSystem::SResourceDef*> recursos;
            if (!tags[0] || !criador->GetMatchingResources(tags, &recursos)) return false;

            CMatrix4f m = JogadorAtual()->GetTransform();
            m.m[3].x = onde.x; m.m[3].y = onde.y; m.m[3].z = onde.z;
            const bool veiculo = parte.tipo == 'v';
            criador->SpawnByHash(tags[0], veiculo ? 0x1100FC : 0x37C, m,
                                 veiculo ? reinterpret_cast<CSpawnSystem::success_t>(GetAddress(SPAWN_VEHICLE_OWNERSHIP_CALLBACK)) : nullptr);
            return true;
        }
    };

    void Enfileirar(Pedido p)
    {
        MundoDoJogo mundo;
        p.formacao = Formacao(g_formacao);
        g_recusa = g_motor.Pedir(std::move(p), mundo);
    }

    struct Conjunto { const char* nome; std::vector<std::pair<const char*, int>> itens; char tipo; };
    const std::vector<Conjunto>& Conjuntos()
    {
        static const std::vector<Conjunto> c = {
            {"Enxame de carrapatos", {{"pest_classb_load01", 12}}, 'm'},
            {"Patrulha", {{"skir_classb_load01", 4}, {"scou_classb_load01", 1}}, 'm'},
            {"Caçada", {{"hunt_classb_load01", 2}, {"skir_classb_load01", 4}}, 'm'},
            {"Chefe com escolta", {{"drea_classb_load01", 1}, {"hunt_classb_load02", 2}}, 'm'},
            {"Cura e munição", {{"health_station_01_thrown", 1}, {"ammo_station_01_thrown", 1}}, 'd'},
        };
        return c;
    }

    void Resultado(const char* categoria, const Data::SpawnableData& s, char tipo, bool aliadas, bool forcar)
    {
        ImGui::PushID(s.tag);
        const std::string rotulo = std::string(categoria) + " - " + s.name;
        if (ImGui::Selectable(rotulo.c_str())) Pedir(s.tag, s.name, tipo, aliadas, forcar);
        if (ImGui::IsItemHovered()) ImGui::SetTooltip("%s", s.tag);
        ImGui::PopID();
    }
} // namespace

void Pedir(const char* tag, const char* nome, char tipo, bool aliada, bool forcar)
{
    Pedido p;
    p.nome = nome;
    p.partes.assign(std::clamp(g_quantidade, 1, MAXIMO), Parte{tag, tipo, aliada, forcar});
    Enfileirar(std::move(p));
}

void Atualizar()
{
    if (!g_motor.Pendentes()) return;
    MundoDoJogo mundo;
    g_motor.Atualizar(GetTickCount64(), mundo);
}

void Opcoes(bool maquinas, bool aliadas, bool forcar)
{
    static char busca[64] = "";
    ImGui::PushID(maquinas ? "criar_maquinas" : "criar_objetos");

    const float metade = ImGui::GetContentRegionAvail().x * .5f;
    ImGui::SetNextItemWidth(metade * .6f);
    ImGui::SliderInt("Quantidade", &g_quantidade, 1, MAXIMO, "%d", ImGuiSliderFlags_AlwaysClamp);
    static const char* formacoes[] = {"Círculo", "Linha", "Grade"};
    ImGui::SetNextItemWidth(metade * .6f);
    ImGui::Combo("Formação", &g_formacao, formacoes, IM_ARRAYSIZE(formacoes));

    if (const std::string ultimo = g_motor.Ultimo(); !ultimo.empty() && ImGui::Button(("Repetir: " + ultimo + "###repetir").c_str()))
    {
        MundoDoJogo mundo;
        g_recusa = g_motor.Repetir(mundo);
    }
    if (const int n = g_motor.Pendentes())
    {
        ImGui::SameLine();
        if (ImGui::Button("Cancelar")) g_motor.Cancelar();
        ImGui::SameLine();
        ImGui::TextDisabled("faltam %d", n);
    }
    const std::string aviso = g_recusa.empty() ? g_motor.Aviso() : g_recusa;
    if (!aviso.empty()) ImGui::TextWrapped("%s", aviso.c_str());

    if (ImGui::TreeNode("Grupos prontos"))
    {
        for (const Conjunto& c : Conjuntos())
        {
            if ((c.tipo == 'm') != maquinas || !ImGui::Button(c.nome)) continue;
            Pedido p;
            p.nome = c.nome;
            for (const auto& [tag, n] : c.itens) p.partes.insert(p.partes.end(), n, Parte{tag, c.tipo, aliadas, forcar});
            Enfileirar(std::move(p));
        }
        ImGui::TreePop();
    }

    ImGui::SetNextItemWidth(-1);
    ImGui::InputTextWithHint("##busca", "Buscar no catálogo", busca, sizeof busca);
    if (busca[0])
    {
        ImGui::BeginChild("##resultados", ImVec2(0, ImGui::GetTextLineHeightWithSpacing() * 9), true);
        auto combina = [&](const char* cat, const Data::SpawnableData& s) {
            return aurora::texto::Combina(aurora::texto::Normalizar(std::string(cat) + " " + s.name + " " + s.tag), busca);
        };
        if (maquinas)
        {
            for (const auto& cat : Data::Spawnables::all_machines)
                for (size_t i = 0; i < cat.count; ++i)
                    if (combina(cat.displayName, cat.data[i])) Resultado(cat.displayName, cat.data[i], 'm', aliadas, forcar);
        }
        else
        {
            for (const auto& grupo : Data::spawnCategories)
                for (size_t c = 0; c < grupo.count; ++c)
                    for (size_t i = 0; i < grupo.category[c].count; ++i)
                        if (combina(grupo.category[c].displayName, grupo.category[c].data[i]))
                            Resultado(grupo.category[c].displayName, grupo.category[c].data[i], grupo.spawnSystemType, false, true);
        }
        ImGui::EndChild();
    }
    ImGui::Separator();
    ImGui::PopID();
}
} // namespace gz::Criar
