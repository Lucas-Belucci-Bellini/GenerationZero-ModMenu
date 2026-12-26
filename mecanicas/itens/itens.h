#pragma once
#include <algorithm>
#include <cstdint>
#include <deque>
#include <mutex>
#include <string>

// Regras da entrega de itens, sem dependência do jogo. A ligação com ele fica em ponte.cpp.
namespace aurora::itens
{
    enum class Categoria { Armas, Municao, Acessorios, Equipamentos, Aprimoramentos, Companheiro, Projetos, Visual, Construcao, Materiais, Outros, Total };
    inline const char* const NOMES[] = {"Armas", "Munição", "Acessórios de arma", "Cura e equipamentos", "Aprimoramentos", "Peças do companheiro",
                                        "Projetos", "Roupas e visual", "Construção da base", "Materiais", "Outros"};

    enum class Destino { Mochila, Armazem };
    enum class Resultado { Entregue, Recusado, Indisponivel };

    constexpr int MAXIMO_PILHA = 9999;   // itens que empilham, por pedido
    constexpr int MAXIMO_UNIDADES = 20;  // armas e outros que ocupam um espaço cada
    constexpr int MAXIMO_FILA = 60;      // entregas aguardando
    constexpr int POR_QUADRO = 2;

    struct Pedido
    {
        uint32_t codigo = 0;
        std::string nome;
        int quantidade = 1;
        bool empilha = false;
        Destino destino = Destino::Mochila;
        bool ignorarLimite = false;
    };

    constexpr uint32_t ARMA_DE_FOGO = 0x6B23E8ED, ARMA_BRANCA = 0xB052CBBA;
    inline bool EhArma(uint32_t tipo) { return tipo == ARMA_DE_FOGO || tipo == ARMA_BRANCA; }

    // tipo e classe vêm da ficha do item. temVariantes separa as armas do jogador das armas das máquinas,
    // que existem em uma qualidade só.
    inline Categoria Classificar(uint32_t tipo, uint32_t classe, bool temVariantes)
    {
        if (EhArma(tipo)) return temVariantes ? Categoria::Armas : Categoria::Outros;
        switch (classe)
        {
        case 1: return Categoria::Municao;
        case 2: case 5: case 12: case 13: return Categoria::Acessorios;
        case 4: case 15: return Categoria::Equipamentos;
        case 9: case 10: case 11: case 22: return Categoria::Visual;
        case 16: return Categoria::Materiais;
        case 17: return Categoria::Projetos;
        case 20: return Categoria::Construcao;
        case 23: return Categoria::Aprimoramentos;
        case 24: return Categoria::Companheiro;
        default: return Categoria::Outros;
        }
    }

    inline int Limitar(int quantidade, bool empilha)
    {
        return std::clamp(quantidade, 1, empilha ? MAXIMO_PILHA : MAXIMO_UNIDADES);
    }

    // O que o motor precisa do jogo. O teste usa uma versão falsa.
    struct Mundo
    {
        virtual ~Mundo() = default;
        virtual std::string Impedimento() = 0; // vazio quando pode entregar
        virtual Resultado Entregar(uint32_t codigo, int quantidade, Destino destino, bool ignorarLimite) = 0;
    };

    // A tela só enfileira. A entrega acontece na atualização do jogo, poucas por quadro.
    class Motor
    {
    public:
        // Devolve o motivo da recusa, ou vazio.
        std::string Pedir(Pedido p)
        {
            std::lock_guard trava(m_trava);
            if (!p.codigo) return "Escolha um item.";
            p.quantidade = Limitar(p.quantidade, p.empilha);
            if (m_pendentes + Entregas(p) > MAXIMO_FILA) return "Fila cheia. Aguarde as entregas anteriores.";
            m_pendentes += Entregas(p);
            m_fila.push_back(std::move(p));
            return {};
        }

        void Cancelar()
        {
            std::lock_guard trava(m_trava);
            if (!m_fila.empty()) m_aviso = "Entregas canceladas.";
            m_fila.clear();
            m_pendentes = 0;
        }

        std::string Aviso() const { std::lock_guard trava(m_trava); return m_aviso; }
        int Pendentes() const { std::lock_guard trava(m_trava); return m_pendentes; }

        void Atualizar(Mundo& mundo)
        {
            for (int i = 0; i < POR_QUADRO; ++i)
            {
                Pedido p;
                {
                    std::lock_guard trava(m_trava);
                    if (m_fila.empty()) return;
                    p = m_fila.front();
                }
                const std::string impedimento = mundo.Impedimento();
                // Empilhável vai inteiro. Os demais vão um a um, como o jogo faz.
                const int agora = p.empilha ? p.quantidade : 1;
                const Resultado r = impedimento.empty() ? mundo.Entregar(p.codigo, agora, p.destino, p.ignorarLimite) : Resultado::Indisponivel;

                std::lock_guard trava(m_trava);
                if (m_fila.empty() || m_fila.front().codigo != p.codigo) return; // cancelado no meio
                if (r == Resultado::Indisponivel)
                {
                    m_aviso = impedimento.empty() ? "O jogo não está pronto para receber itens." : impedimento;
                    m_fila.clear();
                    m_pendentes = 0;
                    return;
                }
                if (r == Resultado::Recusado)
                {
                    m_aviso = p.nome + ": o jogo recusou. Pode ser falta de espaço, lugar errado ou item de uma DLC que você não tem.";
                    m_pendentes -= Entregas(m_fila.front());
                    m_fila.pop_front();
                    continue;
                }
                m_aviso = p.nome + (p.empilha ? " x" + std::to_string(agora) : std::string())
                        + (p.destino == Destino::Mochila ? " entregue na mochila." : " entregue no armazém.");
                --m_pendentes;
                m_fila.front().quantidade -= agora;
                if (m_fila.front().quantidade <= 0) m_fila.pop_front();
            }
        }

    private:
        static int Entregas(const Pedido& p) { return p.empilha ? 1 : p.quantidade; }

        mutable std::mutex m_trava;
        std::deque<Pedido> m_fila;
        std::string m_aviso;
        int m_pendentes = 0;
    };
}
