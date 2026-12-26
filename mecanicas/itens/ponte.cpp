#include "ponte.h"
#include "itens.h"
#include "registro.h"
#include "pontos.h"
#include "comum/texto.h"

#include <windows.h>
#include <shlobj.h>
#include <cstring>
#include <ctime>
#include <filesystem>
#include <map>
#include <set>
#include <vector>

#include <imgui.h>
#include "log.h"
#include "game/game_state.h"
#include "game/player_network_manager.h"

#pragma comment(lib, "shell32.lib")
#pragma comment(lib, "ole32.lib")

using namespace aurora::itens;

namespace gz::Itens
{
namespace
{
    // Endereços da versão da Steam, relativos ao início do executável. Os bytes iniciais
    // são conferidos antes do primeiro uso. Se o jogo mudar, a página se desliga sozinha.
    struct Funcao { uint32_t rva; unsigned char inicio[16]; };
    constexpr Funcao TRAVAR    {0xAB9410, {0x48,0x89,0x4c,0x24,0x08,0x56,0x57,0x41,0x56,0x48,0x83,0xec,0x30,0x48,0xc7,0x44}};
    constexpr Funcao SOLTAR    {0xDE9C80, {0x48,0xff,0x25,0x71,0x35,0xd5,0x00,0xcc,0xcc,0xcc,0xcc,0xcc,0xcc,0xcc,0xcc,0xcc}};
    constexpr Funcao MOCHILA   {0x71F610, {0x48,0x83,0xec,0x28,0x48,0x8b,0x09,0xe8,0x14,0x55,0x39,0x00,0x48,0x05,0x38,0x03}};
    constexpr Funcao ARMAZEM   {0x7248F0, {0x48,0x83,0xec,0x28,0x48,0x8b,0x09,0xe8,0xa4,0x3d,0x39,0x00,0x48,0x05,0xb0,0x00}};
    constexpr Funcao CRIAR     {0x718DA0, {0x48,0x89,0x5c,0x24,0x08,0x48,0x89,0x74,0x24,0x10,0x57,0x48,0x83,0xec,0x40,0x48}};
    constexpr Funcao ADICIONAR {0x726FF0, {0x48,0x89,0x5c,0x24,0x18,0x48,0x89,0x6c,0x24,0x20,0x56,0x57,0x41,0x54,0x41,0x55}};
    constexpr Funcao FICHA     {0x722A50, {0x48,0x89,0x5c,0x24,0x08,0x57,0x48,0x83,0xec,0x20,0x65,0x48,0x8b,0x04,0x25,0x58}};
    constexpr Funcao TEXTO     {0x0BFA80, {0x40,0x57,0x48,0x83,0xec,0x30,0x48,0xc7,0x44,0x24,0x20,0xfe,0xff,0xff,0xff,0x48}};
    constexpr Funcao DESMONTAR {0x71A830, {0x4c,0x8b,0xdc,0x55,0x56,0x41,0x54,0x41,0x55,0x41,0x57,0x48,0x83,0xec,0x70,0x0f}};
    constexpr Funcao REEQUIPAR {0x738620, {0x48,0x89,0x5c,0x24,0x08,0x48,0x89,0x6c,0x24,0x10,0x48,0x89,0x74,0x24,0x18,0x57}};
    constexpr Funcao RECURSOS  {0x7262C0, {0x48,0x83,0xec,0x28,0x48,0x8b,0x09,0xe8,0xd4,0x23,0x39,0x00,0x48,0x05,0xe0,0x00}};
    constexpr Funcao PERMITIDO {0x742C30, {0x48,0x83,0xec,0x28,0x8b,0x81,0x38,0x01,0x00,0x00,0x83,0xe8,0x02,0x83,0xf8,0x02}};
    constexpr Funcao SALDO     {0x6D4540, {0x40,0x57,0x48,0x83,0xec,0x30,0x48,0xc7,0x44,0x24,0x20,0xfe,0xff,0xff,0xff,0x48}};
    constexpr Funcao DEFINIR   {0x6E2C40, {0x40,0x57,0x41,0x56,0x41,0x57,0x48,0x83,0xec,0x30,0x48,0xc7,0x44,0x24,0x28,0xfe}};
    constexpr uint32_t MOEDAS = 0x2ABED38, PROJETOS = 0x2ABED30;
    constexpr uint32_t RAIZ = 0x2ABEE30, IDIOMA = 0x29A1610;

    constexpr size_t TAMANHO_FICHA = 0x148, LISTAS = 25;

    using SItem = Registro;
    struct Lista { uint8_t *inicio, *fim, *limite; };

    using TravarFn    = void** (__fastcall*)(void**);
    using SoltarFn    = void   (__fastcall*)(void*);
    using RecipienteFn= Lista* (__fastcall*)(void**);
    using CriarFn     = SItem* (__fastcall*)(SItem*, uint32_t, int32_t);
    using AdicionarFn = bool   (__fastcall*)(SItem*, Lista*, bool, bool, bool, SItem**, SItem**, bool, bool);
    using DesmontarFn = void   (__fastcall*)(SItem*, uint32_t, Lista*, bool, bool);
    using ReequiparFn = void   (__fastcall*)(uint32_t, bool, bool);
    using PermitidoFn = bool   (__fastcall*)(const uint8_t*);
    using SaldoFn     = int32_t(__fastcall*)(void*, uint32_t);
    using DefinirFn   = void   (__fastcall*)(void*, uint32_t, int32_t, uint8_t);
    using FichaFn     = uint8_t* (__fastcall*)(uint32_t, void*);
    using TextoFn     = const char* (__fastcall*)(void*, uint32_t);

    uint8_t* Base() { static auto* b = reinterpret_cast<uint8_t*>(GetModuleHandleA(nullptr)); return b; }
    template <class F> F Fn(const Funcao& f) { return reinterpret_cast<F>(Base() + f.rva); }

    bool g_desligado = false; // uma falha dentro do jogo desliga a mecânica até reiniciar

    bool VersaoConhecida()
    {
        static const bool ok = [] {
            const auto* pe = reinterpret_cast<IMAGE_NT_HEADERS*>(Base() + reinterpret_cast<IMAGE_DOS_HEADER*>(Base())->e_lfanew);
            for (const Funcao& f : {TRAVAR, SOLTAR, MOCHILA, ARMAZEM, CRIAR, ADICIONAR, FICHA, TEXTO, DESMONTAR, REEQUIPAR, RECURSOS, PERMITIDO, SALDO, DEFINIR})
                if (f.rva + 16 > pe->OptionalHeader.SizeOfImage || std::memcmp(Base() + f.rva, f.inicio, 16) != 0)
                {
                    Log("[itens] Funcao 0x%X diferente do esperado. Pagina desligada.", f.rva);
                    return false;
                }
            return RAIZ + 8 <= pe->OptionalHeader.SizeOfImage && MOEDAS + 8 <= pe->OptionalHeader.SizeOfImage && IDIOMA + 8 <= pe->OptionalHeader.SizeOfImage;
        }();
        return ok;
    }

    void CopiarTexto(char* para, size_t tamanho, const char* de)
    {
        size_t i = 0;
        for (; de && i + 1 < tamanho && de[i]; ++i) para[i] = de[i];
        para[i] = 0;
    }

    // -- entrega ------------------------------------------------------------

    enum { ENTREGUE, RECUSADO, SEM_SAVE, FALHOU };

    bool ListaValida(const Lista* l)
    {
        return l && l->inicio <= l->fim && l->fim <= l->limite && (l->fim - l->inicio) % sizeof(SItem) == 0;
    }

    // Sem objetos C++ aqui dentro, exigência do __try. A trava do save é sempre devolvida.
    int EntregarProtegido(uint32_t codigo, int quantidade, bool armazem, bool ignorarLimite)
    {
        void* save = nullptr;
        int r = SEM_SAVE;
        __try
        {
            Fn<TravarFn>(TRAVAR)(&save);
            // Sem personagem carregado, a função da mochila devolveria um endereço inválido.
            if (save && *reinterpret_cast<uint32_t*>(static_cast<uint8_t*>(save) + 0x21C0) < 4)
            {
                Lista* destino = Fn<RecipienteFn>(armazem ? ARMAZEM : MOCHILA)(&save);
                if (!Fn<FichaFn>(FICHA)(codigo, nullptr)) r = RECUSADO;
                else if (ListaValida(destino))
                {
                    // Mesmos argumentos que o jogo usa em 0xBBC7C0, com o limite de peso opcional.
                    SItem novo;
                    SItem item = *Fn<CriarFn>(CRIAR)(&novo, codigo, quantidade);
                    r = Fn<AdicionarFn>(ADICIONAR)(&item, destino, false, false, false, nullptr, nullptr, ignorarLimite, true) ? ENTREGUE : RECUSADO;
                }
            }
        }
        __except (EXCEPTION_EXECUTE_HANDLER) { r = FALHOU; }
        if (save) Fn<SoltarFn>(SOLTAR)(*reinterpret_cast<void**>(static_cast<uint8_t*>(save) + 0x2210));
        return r;
    }

    // -- qualidade das armas equipadas --------------------------------------

    struct Equipada { int espaco; uint32_t numero, codigo; };
    constexpr int ESPACOS = 18;

    uint8_t* PersonagemDoSave(void* save) // o jogo guarda até 4 personagens
    {
        const uint32_t i = *reinterpret_cast<uint32_t*>(static_cast<uint8_t*>(save) + 0x21C0);
        return i < 4 ? static_cast<uint8_t*>(save) + 0xA80 + i * 0x5D0 : nullptr;
    }

    // A ficha de cada peça traz os códigos das armas em que ela serve.
    bool Aceita(uint32_t peca, uint32_t arma)
    {
        const uint8_t* f = Fn<FichaFn>(FICHA)(peca, nullptr);
        if (!f) return false;
        const auto* i = *reinterpret_cast<const uint32_t* const*>(f + 0xC8);
        const auto* fim = *reinterpret_cast<const uint32_t* const*>(f + 0xD0);
        for (; i && i < fim; ++i) if (*i == arma) return true;
        return false;
    }

    int LerEquipadas(Equipada* saida)
    {
        void* save = nullptr;
        int n = 0;
        __try
        {
            Fn<TravarFn>(TRAVAR)(&save);
            if (uint8_t* p = save ? PersonagemDoSave(save) : nullptr)
            {
                const Lista* l = Fn<RecipienteFn>(MOCHILA)(&save);
                const auto* espacos = reinterpret_cast<const uint32_t*>(p + 0x350);
                for (int i = 0; ListaValida(l) && i < ESPACOS; ++i)
                    if (const SItem* r = Achar(reinterpret_cast<SItem*>(l->inicio), reinterpret_cast<SItem*>(l->fim), espacos[i]))
                        saida[n++] = {i, r->numero, r->codigo};
            }
        }
        __except (EXCEPTION_EXECUTE_HANDLER) { n = 0; }
        if (save) Fn<SoltarFn>(SOLTAR)(*reinterpret_cast<void**>(static_cast<uint8_t*>(save) + 0x2210));
        return n;
    }

    // Muda só o código do registro. Número, espaço, visual e acessórios continuam os mesmos.
    // O que não serve na nova qualidade é desmontado pela função do jogo e fica na mochila.
    int TrocarProtegido(uint32_t numero, uint32_t novo, Solta* soltas, int* total)
    {
        void* save = nullptr;
        int r = SEM_SAVE;
        *total = 0;
        __try
        {
            Fn<TravarFn>(TRAVAR)(&save);
            Lista* l = save && PersonagemDoSave(save) ? Fn<RecipienteFn>(MOCHILA)(&save) : nullptr;
            if (l && ListaValida(l))
            {
                auto achar = [l](uint32_t n) { return Achar(reinterpret_cast<SItem*>(l->inicio), reinterpret_cast<SItem*>(l->fim), n); };
                SItem* arma = achar(numero);
                const uint8_t* de = arma ? Fn<FichaFn>(FICHA)(arma->codigo, nullptr) : nullptr;
                const uint8_t* para = Fn<FichaFn>(FICHA)(novo, nullptr);
                auto campo = [](const uint8_t* f, int d) { return *reinterpret_cast<const uint32_t*>(f + d); };
                r = RECUSADO;
                if (de && para && EhArma(campo(de, 0xE0)) && campo(de, 0xE0) == campo(para, 0xE0) && campo(de, 0xE8) == campo(para, 0xE8))
                {
                    *total = Incompativeis(reinterpret_cast<SItem*>(l->inicio), reinterpret_cast<SItem*>(l->fim), *arma, novo, Aceita, soltas, 8);
                    if (*total >= 0)
                    {
                        for (int i = 0; i < *total; ++i)
                            if (SItem* dono = achar(soltas[i].dono)) Fn<DesmontarFn>(DESMONTAR)(dono, soltas[i].peca, l, false, false);
                        if ((arma = achar(numero)) != nullptr) { arma->codigo = novo; r = ENTREGUE; }
                    }
                }
            }
        }
        __except (EXCEPTION_EXECUTE_HANDLER) { r = FALHOU; }
        if (save) Fn<SoltarFn>(SOLTAR)(*reinterpret_cast<void**>(static_cast<uint8_t*>(save) + 0x2210));
        return r;
    }

    // A mesma chamada que o jogo faz depois de mudar um acessório de arma equipada.
    bool Reequipar(uint32_t numero)
    {
        __try { Fn<ReequiparFn>(REEQUIPAR)(numero, false, false); return true; }
        __except (EXCEPTION_EXECUTE_HANDLER) { return false; }
    }

    // -- pontos de projetos -------------------------------------------------

    struct SaldoLido { uint32_t codigo; int32_t saldo, maximo; char nome[96]; };
    constexpr int MAXIMO_PROJETOS = 600, MAXIMO_MOEDAS = 80;

    // Tabelas do jogo: sistema + 0x10 -> dados -> {itens, total}.
    const uint8_t* Tabela(uint32_t sistema, uint32_t* total)
    {
        const uint8_t* s = *reinterpret_cast<uint8_t**>(Base() + sistema);
        const uint8_t* dados = s ? *reinterpret_cast<uint8_t* const*>(s + 0x10) : nullptr;
        const uint8_t* lista = dados ? *reinterpret_cast<uint8_t* const*>(dados) : nullptr;
        *total = lista ? *reinterpret_cast<const uint32_t*>(lista + 8) : 0;
        return lista ? *reinterpret_cast<uint8_t* const*>(lista) : nullptr;
    }

    // Falso quando algo não está pronto ou não tem o formato esperado.
    bool LerPontos(Projeto* projetos, int* nProjetos, SaldoLido* moedas, int* nMoedas)
    {
        void* save = nullptr;
        bool ok = false;
        *nProjetos = *nMoedas = 0;
        __try
        {
            Fn<TravarFn>(TRAVAR)(&save);
            const Lista* donos = save ? Fn<RecipienteFn>(RECURSOS)(&save) : nullptr;
            uint32_t totalMoedas = 0, totalCategorias = 0;
            const uint8_t* m = Tabela(MOEDAS, &totalMoedas);
            const uint8_t* c = Tabela(PROJETOS, &totalCategorias);
            void* sistema = *reinterpret_cast<void**>(Base() + MOEDAS);
            void* idioma = *reinterpret_cast<void**>(Base() + IDIOMA);
            if (m && c && ListaValida(donos) && totalMoedas <= MAXIMO_MOEDAS && totalCategorias <= 64)
            {
                for (uint32_t i = 0; i < totalMoedas; ++i, m += 0x20)
                {
                    SaldoLido& s = moedas[(*nMoedas)++];
                    s.codigo = *reinterpret_cast<const uint32_t*>(m);
                    s.maximo = *reinterpret_cast<const int32_t*>(m + 4);
                    s.saldo = Fn<SaldoFn>(SALDO)(sistema, s.codigo);
                    CopiarTexto(s.nome, sizeof s.nome, idioma ? Fn<TextoFn>(TEXTO)(idioma, *reinterpret_cast<const uint32_t*>(m + 0xC)) : nullptr);
                }
                ok = true;
                for (uint32_t i = 0; ok && i < totalCategorias; ++i, c += 0x38)
                {
                    const uint8_t* p = *reinterpret_cast<uint8_t* const*>(c + 0x10);
                    const uint32_t n = *reinterpret_cast<const uint32_t*>(c + 0x18);
                    if (!p || n > uint32_t(MAXIMO_PROJETOS - *nProjetos)) { ok = false; break; }
                    for (uint32_t j = 0; j < n; ++j, p += 0x30)
                    {
                        const uint32_t codigo = *reinterpret_cast<const uint32_t*>(p);
                        const uint8_t* ficha = Fn<FichaFn>(FICHA)(codigo, nullptr);
                        if (!ficha) continue;
                        Projeto& x = projetos[(*nProjetos)++];
                        x.categoria = *reinterpret_cast<const uint32_t*>(c);
                        x.moeda = *reinterpret_cast<const uint32_t*>(p + 4);
                        x.custo = *reinterpret_cast<const int32_t*>(p + 8);
                        x.gasta = p[0xC] & 1;
                        x.permitido = Fn<PermitidoFn>(PERMITIDO)(ficha);
                        x.tem = false;
                        for (auto* r = reinterpret_cast<const SItem*>(donos->inicio); r != reinterpret_cast<const SItem*>(donos->fim); ++r)
                            if (r->codigo == codigo && r->quantidade) { x.tem = true; break; }
                    }
                }
            }
        }
        __except (EXCEPTION_EXECUTE_HANDLER) { ok = false; }
        if (save) Fn<SoltarFn>(SOLTAR)(*reinterpret_cast<void**>(static_cast<uint8_t*>(save) + 0x2210));
        return ok;
    }

    // A função do jogo trava o save sozinha. A origem 0 é a que ele usa ao reciclar itens.
    int DefinirProtegido(uint32_t moeda, int total)
    {
        __try
        {
            void* sistema = *reinterpret_cast<void**>(Base() + MOEDAS);
            if (!sistema) return SEM_SAVE;
            Fn<DefinirFn>(DEFINIR)(sistema, moeda, total, 0);
            return Fn<SaldoFn>(SALDO)(sistema, moeda) == total ? ENTREGUE : RECUSADO;
        }
        __except (EXCEPTION_EXECUTE_HANDLER) { return FALHOU; }
    }

    // -- cópia dos saves ----------------------------------------------------

    std::string g_copia; // pasta da cópia desta sessão

    std::filesystem::path PastaConhecida(const KNOWNFOLDERID& id)
    {
        PWSTR p = nullptr;
        std::filesystem::path r;
        if (SUCCEEDED(SHGetKnownFolderPath(id, 0, nullptr, &p))) r = p;
        CoTaskMemFree(p);
        return r;
    }

    // Uma cópia por sessão, antes da primeira entrega. Sem cópia, nada é entregue.
    bool GarantirCopia(std::string& erro)
    {
        if (!g_copia.empty()) return true;
        namespace fs = std::filesystem;
        try
        {
            const fs::path origem = PastaConhecida(FOLDERID_Documents) / "Avalanche Studios" / "GenerationZero" / "Saves";
            const fs::path local = PastaConhecida(FOLDERID_LocalAppData);
            uintmax_t total = 0;
            size_t arquivos = 0;
            for (const auto& e : fs::recursive_directory_iterator(origem))
                if (e.is_regular_file()) { total += e.file_size(); ++arquivos; }
            if (!arquivos || local.empty() || total > 300u * 1024 * 1024) { erro = "Não encontrei os saves para copiar. Nada foi entregue."; return false; }

            char data[32];
            const time_t agora = time(nullptr);
            tm t{};
            localtime_s(&t, &agora);
            strftime(data, sizeof data, "%Y-%m-%d_%H-%M-%S", &t);
            const fs::path destino = local / "AuroraGZ" / "Saves" / data;
            fs::create_directories(destino);
            fs::copy(origem, destino, fs::copy_options::recursive);
            size_t copiados = 0;
            for (const auto& e : fs::recursive_directory_iterator(destino)) copiados += e.is_regular_file();
            if (copiados != arquivos) { erro = "A cópia dos saves ficou incompleta. Nada foi entregue."; return false; }
            g_copia = destino.u8string();
            Log("[itens] Saves copiados: %u arquivos.", unsigned(arquivos));
            return true;
        }
        catch (const std::exception&) { erro = "Não consegui copiar os saves. Nada foi entregue."; return false; }
    }

    struct MundoDoJogo : Mundo
    {
        std::string Impedimento() override
        {
            if (g_desligado) return "A entrega foi desligada após uma falha. Reinicie o jogo.";
            if (!VersaoConhecida()) return "Versão do jogo não reconhecida.";
            auto* rede = CNetworkPlayerManager::instance();
            if (!GameState::IsInGame() || !rede || !rede->GetCharacter()) return "Entre em uma partida com o personagem carregado.";
            if (!rede->GetNetworkPlayer()->IsHost()) return "Disponível apenas na sua própria partida.";
            std::string erro;
            GarantirCopia(erro);
            return erro;
        }

        Resultado Entregar(uint32_t codigo, int quantidade, Destino destino, bool ignorarLimite) override
        {
            const int r = EntregarProtegido(codigo, quantidade, destino == Destino::Armazem, ignorarLimite);
            Log("[itens] codigo 0x%08X x%d destino %d resultado %d", codigo, quantidade, int(destino), r);
            if (r == FALHOU) g_desligado = true;
            return r == ENTREGUE ? Resultado::Entregue : r == RECUSADO ? Resultado::Recusado : Resultado::Indisponivel;
        }
    };

    Motor g_motor;

    // -- catálogo -----------------------------------------------------------

    struct Item { uint32_t codigo, tipo, familia; std::string nome, busca; Categoria categoria; int qualidade; bool empilha; };
    struct Bruto { uint32_t codigo, tipo, familia, classe, pilha; int qualidade; char nome[128]; };

    std::vector<Item> g_catalogo;

    int ContarLista(size_t n)
    {
        __try
        {
            auto* raiz = *reinterpret_cast<uint8_t**>(Base() + RAIZ);
            if (!raiz) return 0;
            const auto* l = reinterpret_cast<Lista*>(raiz + 0x1B8) + n;
            const ptrdiff_t bytes = l->fim - l->inicio;
            return bytes > 0 && bytes % TAMANHO_FICHA == 0 && bytes / TAMANHO_FICHA < 20000 ? int(bytes / TAMANHO_FICHA) : 0;
        }
        __except (EXCEPTION_EXECUTE_HANDLER) { return 0; }
    }

    bool LerFicha(size_t lista, int indice, Bruto* b)
    {
        __try
        {
            auto* raiz = *reinterpret_cast<uint8_t**>(Base() + RAIZ);
            const uint8_t* f = (reinterpret_cast<Lista*>(raiz + 0x1B8) + lista)->inicio + indice * TAMANHO_FICHA;
            b->codigo = *reinterpret_cast<const uint32_t*>(f + 0xE4);
            b->tipo = *reinterpret_cast<const uint32_t*>(f + 0xE0);
            b->familia = *reinterpret_cast<const uint32_t*>(f + 0xE8);
            b->pilha = *reinterpret_cast<const uint32_t*>(f + 0x120);
            b->classe = *reinterpret_cast<const uint32_t*>(f + 0x134);
            b->qualidade = f[0x140] + 1;
            void* idioma = *reinterpret_cast<void**>(Base() + IDIOMA);
            b->nome[0] = 0;
            if (idioma) CopiarTexto(b->nome, sizeof b->nome, Fn<TextoFn>(TEXTO)(idioma, *reinterpret_cast<const uint32_t*>(f + 0xEC)));
            return b->codigo != 0;
        }
        __except (EXCEPTION_EXECUTE_HANDLER) { return false; }
    }

    void MontarCatalogo()
    {
        std::vector<Bruto> brutos;
        std::map<std::pair<uint32_t, uint32_t>, std::set<int>> qualidades; // por tipo e família
        for (size_t n = 0; n < LISTAS; ++n)
            for (int i = 0, total = ContarLista(n); i < total; ++i)
            {
                Bruto b;
                if (!LerFicha(n, i, &b)) continue;
                qualidades[{b.tipo, b.familia}].insert(b.qualidade);
                // Sem nome oficial é resto de desenvolvimento, que a tela de inventário pode não saber mostrar.
                if (b.nome[0] && b.nome[0] != '&') brutos.push_back(b);
            }
        std::vector<Item> lista;
        for (const Bruto& b : brutos)
        {
            const bool variantes = qualidades[{b.tipo, b.familia}].size() > 1;
            Item it{b.codigo, b.tipo, b.familia, b.nome, {}, Classificar(b.tipo, b.classe, variantes), variantes ? b.qualidade : 0, b.pilha > 1};
            it.busca = aurora::texto::Normalizar(it.nome);
            lista.push_back(std::move(it));
        }
        std::sort(lista.begin(), lista.end(), [](const Item& a, const Item& b) {
            if (a.categoria != b.categoria) return a.categoria < b.categoria;
            if (a.busca != b.busca) return a.busca < b.busca;
            if (a.qualidade != b.qualidade) return a.qualidade < b.qualidade;
            return a.codigo < b.codigo;
        });
        lista.erase(std::unique(lista.begin(), lista.end(), [](const Item& a, const Item& b) { return a.codigo == b.codigo; }), lista.end());
        g_catalogo = std::move(lista);
        Log("[itens] Catalogo com %u itens.", unsigned(g_catalogo.size()));
    }

    const Item* NoCatalogo(uint32_t codigo)
    {
        for (const Item& it : g_catalogo) if (it.codigo == codigo) return &it;
        return nullptr;
    }

    // -- troca de qualidade -------------------------------------------------

    struct Troca { uint32_t numero, codigo; };
    std::mutex g_trava;
    std::vector<Equipada> g_equipadas;
    std::deque<Troca> g_trocas;
    std::string g_avisoTroca;
    uint64_t g_ultimoDesenho = 0, g_ultimaLeitura = 0;

    void Trocar(const Troca& t)
    {
        MundoDoJogo mundo;
        std::string aviso = mundo.Impedimento();
        if (aviso.empty())
        {
            Solta soltas[8];
            int total = 0;
            int r = TrocarProtegido(t.numero, t.codigo, soltas, &total);
            if (r == ENTREGUE && !Reequipar(t.numero)) r = FALHOU;
            Log("[itens] qualidade: arma %u para 0x%08X, pecas soltas %d, resultado %d", t.numero, t.codigo, total, r);
            if (r == FALHOU) { g_desligado = true; aviso = "A troca falhou e foi desligada. Reinicie o jogo sem salvar."; }
            else if (r != ENTREGUE) aviso = "O jogo não aceitou a troca. Nada mudou.";
            else
            {
                const Item* arma = NoCatalogo(t.codigo);
                aviso = (arma ? arma->nome + " agora é qualidade " + std::to_string(arma->qualidade) : std::string("Qualidade alterada")) + ".";
                for (int i = 0; i < total; ++i)
                {
                    const Item* peca = NoCatalogo(soltas[i].codigo);
                    aviso += (i ? ", " : " Voltou para a mochila por não servir nela: ") + (peca ? peca->nome : std::string("acessório"));
                }
                if (total > 0) aviso += ".";
            }
        }
        std::lock_guard trava(g_trava);
        g_avisoTroca = aviso;
        g_ultimaLeitura = 0;
    }

    // -- modificador de pontos ----------------------------------------------

    struct MudancaDePontos { uint32_t moeda; int total; std::string nome; };
    std::vector<Moeda> g_moedas;
    std::map<uint32_t, std::string> g_nomesMoedas;
    std::deque<MudancaDePontos> g_mudancas;
    std::string g_avisoPontos;
    uint64_t g_desenhoPontos = 0, g_leituraPontos = 0;

    // Nome da categoria de projetos. Vazio nos desafios, que usam o texto do jogo.
    const char* NomeDaCategoria(uint32_t c)
    {
        switch (c)
        {
        case 0xC7494D45: return "Munição";
        case 0x93154087: return "Cura e equipamentos";
        case 0x785F8289: return "Roupas";
        case 0xCDAFA573: return "Experimentais";
        case 0x6E6F41BA: return "Companheiro";
        case 0x85217064: return "Projetos de DLC";
        default: return "";
        }
    }

    void AtualizarPontos()
    {
        MudancaDePontos m{};
        {
            std::lock_guard trava(g_trava);
            if (!g_mudancas.empty()) { m = g_mudancas.front(); g_mudancas.pop_front(); }
        }
        if (m.moeda)
        {
            MundoDoJogo mundo;
            std::string aviso = mundo.Impedimento();
            if (aviso.empty())
            {
                const int r = DefinirProtegido(m.moeda, m.total);
                Log("[itens] pontos: moeda 0x%08X, total %d, resultado %d", m.moeda, m.total, r);
                if (r == FALHOU) g_desligado = true;
                aviso = r == ENTREGUE ? m.nome + ": saldo agora é " + std::to_string(m.total) + "."
                      : r == FALHOU ? "A mudança de pontos falhou e foi desligada. Reinicie o jogo sem salvar."
                                    : m.nome + ": o jogo não aceitou esse saldo.";
            }
            std::lock_guard trava(g_trava);
            g_avisoPontos = aviso;
            g_leituraPontos = 0;
        }
        const uint64_t agora = GetTickCount64();
        if (g_desligado || agora - g_desenhoPontos > 1000 || agora - g_leituraPontos < 500 || !VersaoConhecida() || !GameState::IsInGame()) return;
        static Projeto projetos[MAXIMO_PROJETOS];
        static SaldoLido saldos[MAXIMO_MOEDAS];
        int nProjetos = 0, nMoedas = 0;
        const bool ok = LerPontos(projetos, &nProjetos, saldos, &nMoedas);
        std::vector<Moeda> resumo;
        if (ok) resumo = Resumir(projetos, nProjetos);
        std::lock_guard trava(g_trava);
        g_leituraPontos = agora;
        for (int i = 0; ok && i < nMoedas; ++i)
        {
            g_nomesMoedas[saldos[i].codigo] = saldos[i].nome;
            if (Moeda* x = AcharMoeda(resumo, saldos[i].codigo)) { x->saldo = saldos[i].saldo; x->maximo = saldos[i].maximo; }
        }
        g_moedas = std::move(resumo);
    }

    void DesenharPontos()
    {
        if (!ImGui::CollapsingHeader("Pontos de projetos")) return;
        g_desenhoPontos = GetTickCount64();
        std::vector<Moeda> moedas;
        std::string aviso;
        std::map<uint32_t, std::string> nomes;
        bool ocupado;
        {
            std::lock_guard trava(g_trava);
            moedas = g_moedas;
            nomes = g_nomesMoedas;
            aviso = g_avisoPontos;
            ocupado = !g_mudancas.empty();
        }
        if (moedas.empty()) { ImGui::TextDisabled("Entre em uma partida para ver os pontos."); return; }

        static int quantidade = 10;
        ImGui::SetNextItemWidth(ImGui::GetContentRegionAvail().x * .5f);
        ImGui::InputInt("Pontos por clique", &quantidade, 1, 50);
        quantidade = std::clamp(quantidade, 1, 9999);

        auto linha = [&](const Moeda& m, const std::string& nome, bool somar)
        {
            auto pedir = [&](int64_t total) { std::lock_guard trava(g_trava); g_mudancas.push_back({m.codigo, LimitarSaldo(total, m.maximo), nome}); };
            ImGui::PushID(int(m.codigo));
            ImGui::TextWrapped("%s: %d", nome.c_str(), m.saldo);
            if (!m.total) { ImGui::TextDisabled("Precisa de uma DLC que você não tem."); ImGui::PopID(); return; }
            if (somar)
            {
                if (ImGui::Button("-")) pedir(int64_t(m.saldo) - quantidade);
                ImGui::SameLine();
                if (ImGui::Button("+")) pedir(int64_t(m.saldo) + quantidade);
                ImGui::SameLine();
            }
            if (!m.faltam) ImGui::TextDisabled("Todos liberados");
            else
            {
                ImGui::BeginDisabled(m.saldo >= m.necessario);
                if (ImGui::Button("Completar")) pedir(m.necessario);
                ImGui::EndDisabled();
                ImGui::SameLine();
                ImGui::TextDisabled("%d para %d projeto(s)", m.necessario, m.faltam);
            }
            ImGui::PopID();
        };

        ImGui::BeginDisabled(ocupado || g_desligado);
        for (const Moeda& m : moedas) if (m.gasta)
        {
            const char* categoria = NomeDaCategoria(m.categoria);
            linha(m, *categoria ? std::string(categoria) : nomes[m.codigo], true);
        }
        if (ImGui::TreeNode("Desafios dos aprimoramentos"))
        {
            int n = 0;
            for (const Moeda& m : moedas) if (!m.gasta)
            {
                ++n;
                const std::string& nome = nomes[m.codigo];
                linha(m, nome.empty() || nome[0] == '&' ? "Desafio " + std::to_string(n) : nome, false);
            }
            ImGui::TreePop();
        }
        ImGui::EndDisabled();
        if (!aviso.empty()) ImGui::TextWrapped("%s", aviso.c_str());
        ImGui::TextDisabled("Depois, libere os projetos na tela do próprio jogo.");
        ImGui::Spacing();
    }

    void AtualizarTrocas()
    {
        const uint64_t agora = GetTickCount64();
        Troca t{};
        {
            std::lock_guard trava(g_trava);
            if (!g_trocas.empty()) { t = g_trocas.front(); g_trocas.pop_front(); }
        }
        if (t.numero) Trocar(t); // uma por quadro
        // Lê os espaços só enquanto a página está aberta.
        if (g_desligado || agora - g_ultimoDesenho > 1000 || agora - g_ultimaLeitura < 500 || !VersaoConhecida() || !GameState::IsInGame()) return;
        Equipada lidas[ESPACOS];
        const int n = LerEquipadas(lidas);
        std::lock_guard trava(g_trava);
        g_ultimaLeitura = agora;
        g_equipadas.assign(lidas, lidas + n);
    }

    void DesenharQualidade()
    {
        g_ultimoDesenho = GetTickCount64();
        if (!ImGui::CollapsingHeader("Qualidade das armas equipadas", ImGuiTreeNodeFlags_DefaultOpen)) return;
        std::vector<Equipada> armas;
        std::string aviso;
        bool ocupado;
        {
            std::lock_guard trava(g_trava);
            armas = g_equipadas;
            aviso = g_avisoTroca;
            ocupado = !g_trocas.empty();
        }
        auto pedir = [](uint32_t numero, uint32_t codigo) { std::lock_guard trava(g_trava); g_trocas.push_back({numero, codigo}); };
        std::vector<Troca> paraCinco;

        ImGui::BeginDisabled(ocupado || g_desligado);
        int mostradas = 0;
        for (const Equipada& e : armas)
        {
            const Item* arma = NoCatalogo(e.codigo);
            if (!arma || arma->categoria != Categoria::Armas) continue;
            ++mostradas;
            uint32_t opcoes[7] = {};
            for (const Item& it : g_catalogo)
                if (it.tipo == arma->tipo && it.familia == arma->familia && it.qualidade >= 1 && it.qualidade <= 6) opcoes[it.qualidade] = it.codigo;
            if (opcoes[5] && arma->qualidade < 5) paraCinco.push_back({e.numero, opcoes[5]});

            ImGui::PushID(e.espaco);
            ImGui::Text("%d. %s", e.espaco + 1, arma->nome.c_str());
            for (int q = 1; q <= 6; ++q)
            {
                if (!opcoes[q]) continue;
                if (q > 1) ImGui::SameLine();
                const bool atual = q == arma->qualidade;
                if (atual) ImGui::PushStyleColor(ImGuiCol_Button, ImGui::GetStyleColorVec4(ImGuiCol_ButtonActive));
                char rotulo[16];
                snprintf(rotulo, sizeof rotulo, " %d ##q%d", q, q);
                if (ImGui::Button(rotulo) && !atual) pedir(e.numero, opcoes[q]);
                if (atual) ImGui::PopStyleColor();
                if (q == 6 && ImGui::IsItemHovered()) ImGui::SetTooltip("Experimental. Munição e acessórios que não servirem voltam para a mochila.");
            }
            ImGui::PopID();
        }
        if (!mostradas) ImGui::TextDisabled("Equipe uma arma para mudar a qualidade.");
        if (paraCinco.size() > 1 && ImGui::Button("Subir todas para 5"))
            for (const Troca& t : paraCinco) pedir(t.numero, t.codigo);
        ImGui::EndDisabled();
        if (!aviso.empty()) ImGui::TextWrapped("%s", aviso.c_str());
        ImGui::Spacing();
    }
} // namespace

void Atualizar()
{
    AtualizarTrocas();
    AtualizarPontos();
    if (!g_motor.Pendentes()) return;
    MundoDoJogo mundo;
    g_motor.Atualizar(mundo);
}

void Desenhar()
{
    static char busca[64] = "";
    static int categoria = 0, qualidade = 0, destino = 0, quantidade = 1;
    static bool ignorar = false;
    static uint32_t escolhido = 0;
    static std::string recusa;

    if (!VersaoConhecida()) { ImGui::TextWrapped("Esta versão do jogo não é reconhecida. A entrega de itens fica desligada para proteger seu save."); return; }
    if (g_catalogo.empty())
    {
        static int espera = 0;
        if (espera-- <= 0) { MontarCatalogo(); espera = 120; }
        if (g_catalogo.empty()) { ImGui::TextUnformatted("Lendo os itens do jogo..."); return; }
    }

    ImGui::TextWrapped("Tudo aqui fica gravado no seu save. Antes da primeira mudança, os saves são copiados automaticamente.");
    ImGui::Spacing();
    DesenharQualidade();
    DesenharPontos();
    if (!ImGui::CollapsingHeader("Adicionar itens", ImGuiTreeNodeFlags_DefaultOpen)) return;

    ImGui::SetNextItemWidth(-1);
    ImGui::InputTextWithHint("##busca", "Buscar por nome", busca, sizeof busca);
    ImGui::SetNextItemWidth(ImGui::GetContentRegionAvail().x * .58f);
    if (ImGui::BeginCombo("##categoria", categoria ? NOMES[categoria - 1] : "Todas as categorias"))
    {
        for (int i = 0; i <= int(Categoria::Total); ++i)
            if (ImGui::Selectable(i ? NOMES[i - 1] : "Todas as categorias", categoria == i)) categoria = i;
        ImGui::EndCombo();
    }
    ImGui::SameLine();
    ImGui::SetNextItemWidth(-1);
    static const char* qualidades[] = {"Toda qualidade", "Qualidade 1", "Qualidade 2", "Qualidade 3", "Qualidade 4", "Qualidade 5", "Qualidade 6"};
    ImGui::Combo("##qualidade", &qualidade, qualidades, IM_ARRAYSIZE(qualidades));

    static std::vector<const Item*> visiveis;
    visiveis.clear();
    const Item* atual = nullptr;
    for (const Item& it : g_catalogo)
    {
        if (it.codigo == escolhido) atual = &it;
        if (categoria && int(it.categoria) != categoria - 1) continue;
        if (qualidade && it.qualidade != qualidade) continue;
        if (busca[0] && !aurora::texto::Combina(it.busca, busca)) continue;
        visiveis.push_back(&it);
    }

    ImGui::TextDisabled("%d itens", int(visiveis.size()));
    ImGui::BeginChild("##lista", ImVec2(0, ImGui::GetTextLineHeightWithSpacing() * 9), true);
    ImGuiListClipper corte;
    corte.Begin(int(visiveis.size()));
    while (corte.Step())
        for (int i = corte.DisplayStart; i < corte.DisplayEnd; ++i)
        {
            const Item& it = *visiveis[i];
            ImGui::PushID(int(it.codigo));
            if (ImGui::Selectable("##linha", escolhido == it.codigo)) { escolhido = it.codigo; atual = &it; }
            if (ImGui::IsItemHovered()) ImGui::SetTooltip("%s", NOMES[int(it.categoria)]);
            ImGui::SameLine();
            if (it.qualidade) ImGui::Text("%s  (Q%d)", it.nome.c_str(), it.qualidade);
            else ImGui::TextUnformatted(it.nome.c_str());
            ImGui::PopID();
        }
    if (visiveis.empty()) ImGui::TextDisabled("Nenhum item encontrado.");
    ImGui::EndChild();

    ImGui::TextWrapped("%s", atual ? atual->nome.c_str() : "Escolha um item na lista.");
    ImGui::RadioButton("Mochila", &destino, 0);
    ImGui::SameLine();
    ImGui::RadioButton("Armazém da base", &destino, 1);

    const bool empilha = atual && atual->empilha;
    ImGui::SetNextItemWidth(ImGui::GetContentRegionAvail().x * .5f);
    if (ImGui::InputInt("Quantidade", &quantidade, 1, empilha ? 100 : 5) || atual) quantidade = Limitar(quantidade, empilha);
    ImGui::Checkbox("Ignorar limite de peso", &ignorar);

    ImGui::BeginDisabled(!atual || g_desligado);
    if (ImGui::Button("Adicionar"))
    {
        Pedido p;
        p.codigo = atual->codigo;
        p.nome = atual->nome;
        p.quantidade = quantidade;
        p.empilha = atual->empilha;
        p.destino = destino ? Destino::Armazem : Destino::Mochila;
        p.ignorarLimite = ignorar;
        recusa = g_motor.Pedir(std::move(p));
    }
    ImGui::EndDisabled();
    if (const int n = g_motor.Pendentes())
    {
        ImGui::SameLine();
        if (ImGui::Button("Cancelar")) g_motor.Cancelar();
        ImGui::SameLine();
        ImGui::TextDisabled("%d na fila", n);
    }
    const std::string aviso = recusa.empty() ? g_motor.Aviso() : recusa;
    if (!aviso.empty()) ImGui::TextWrapped("%s", aviso.c_str());
    if (!g_copia.empty()) ImGui::TextDisabled("Saves copiados para AppData/Local/AuroraGZ/Saves");
}
} // namespace gz::Itens
