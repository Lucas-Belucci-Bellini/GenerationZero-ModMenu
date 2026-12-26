#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <deque>
#include <mutex>
#include <string>
#include <vector>

// Regras da criação de máquinas, veículos e objetos, sem dependência do jogo.
namespace aurora::criar
{
    struct Ponto { float x = 0, y = 0, z = 0; };
    enum class Formacao { Circulo, Linha, Grade };

    constexpr int   MAXIMO = 12;          // unidades por pedido
    constexpr int   MAXIMO_FILA = 24;     // unidades aguardando
    constexpr float DISTANCIA_MIRA = 200; // metros. Mira no céu devolve pontos muito longe
    constexpr float AFASTAMENTO = 300;    // o jogador saiu do local, descarta o resto

    struct Parte { std::string tag; char tipo = 'm'; bool aliada = false, forcar = true; };
    struct Pedido
    {
        std::string nome;
        std::vector<Parte> partes; // uma por unidade
        Formacao formacao = Formacao::Circulo;
    };

    // Metros entre unidades. Máquinas grandes criadas juntas se empurram e podem ser lançadas longe.
    inline float Espaco(const std::string& tag, char tipo)
    {
        auto comeca = [&](const char* t) { return tag.rfind(t, 0) == 0; };
        if (tipo == 'v') return 4;
        if (comeca("drea_") || comeca("harv_")) return 14; // Tanque e Ceifador
        if (tipo == 'm' && !comeca("pest_") && !comeca("scou_") && !comeca("skir_")) return 7;
        return 3;
    }

    inline float Distancia(const Ponto& a, const Ponto& b) { return std::hypot(std::hypot(a.x - b.x, a.z - b.z), a.y - b.y); }

    // Posições em volta da mira, viradas para quem olha. A primeira unidade fica na mira quando é uma só.
    inline std::vector<Ponto> Posicoes(int n, Formacao f, float espaco, const Ponto& jogador, const Ponto& mira)
    {
        std::vector<Ponto> r;
        float dx = mira.x - jogador.x, dz = mira.z - jogador.z;
        const float d = std::hypot(dx, dz);
        if (d < .01f) { dx = 0; dz = 1; } else { dx /= d; dz /= d; }
        const int colunas = f == Formacao::Linha ? n : int(std::ceil(std::sqrt(float(n))));
        for (int i = 0; i < n; ++i)
        {
            float lado = 0, fundo = 0;
            if (n > 1 && f == Formacao::Circulo)
            {
                const float pi = 3.14159265f, raio = espaco / (2 * std::sin(pi / n)), a = 2 * pi * i / n;
                lado = raio * std::sin(a);
                fundo = raio * std::cos(a);
            }
            else if (n > 1)
            {
                const int naLinha = std::min(colunas, n - i / colunas * colunas);
                lado = (i % colunas - (naLinha - 1) / 2.f) * espaco;
                fundo = i / colunas * espaco;
            }
            // Pequena folga para não nascer dentro do chão em terreno inclinado.
            r.push_back({mira.x + dz * lado + dx * fundo, mira.y + (n > 1 ? 1.f : 0.f), mira.z - dx * lado + dz * fundo});
        }
        return r;
    }

    struct Mundo
    {
        virtual ~Mundo() = default;
        virtual std::string Impedimento() = 0;
        virtual Ponto Jogador() = 0;
        virtual Ponto Mira() = 0;
        virtual bool Criar(const Parte& parte, const Ponto& onde) = 0;
    };

    class Motor
    {
    public:
        std::string Pedir(Pedido p, Mundo& mundo)
        {
            std::lock_guard trava(m_trava);
            if (p.partes.empty()) return "Escolha o que criar.";
            if (p.partes.size() > MAXIMO) p.partes.resize(MAXIMO);
            if (m_fila.size() + p.partes.size() > MAXIMO_FILA) return "Fila cheia. Aguarde ou cancele.";
            if (std::string motivo = mundo.Impedimento(); !motivo.empty()) return motivo;

            const Ponto jogador = mundo.Jogador(), mira = mundo.Mira();
            if (mira.x == 0 && mira.y == 0 && mira.z == 0) return "Aponte para o chão e tente de novo.";
            if (Distancia(jogador, mira) > DISTANCIA_MIRA) return "O ponto está longe demais. Aponte para mais perto.";

            float espaco = 0;
            for (const Parte& parte : p.partes) espaco = std::max(espaco, Espaco(parte.tag, parte.tipo));
            const auto pontos = Posicoes(int(p.partes.size()), p.formacao, espaco, jogador, mira);
            for (size_t i = 0; i < p.partes.size(); ++i) m_fila.push_back({p.partes[i], pontos[i], p.nome, espaco});
            m_criadas = m_falhas = 0;
            m_aviso = "Criando " + p.nome + "...";
            m_ultimo = std::move(p);
            return {};
        }

        std::string Repetir(Mundo& mundo)
        {
            Pedido p;
            { std::lock_guard trava(m_trava); p = m_ultimo; }
            return Pedir(std::move(p), mundo);
        }

        void Cancelar()
        {
            std::lock_guard trava(m_trava);
            if (!m_fila.empty()) m_aviso = "Criação cancelada.";
            m_fila.clear();
        }

        std::string Aviso() const { std::lock_guard trava(m_trava); return m_aviso; }
        std::string Ultimo() const { std::lock_guard trava(m_trava); return m_ultimo.nome; }
        int Pendentes() const { std::lock_guard trava(m_trava); return int(m_fila.size()); }

        // Uma unidade por vez, com pausa maior depois das grandes.
        void Atualizar(uint64_t agoraMs, Mundo& mundo)
        {
            Unidade u;
            {
                std::lock_guard trava(m_trava);
                if (m_fila.empty() || agoraMs < m_proximo) return;
                u = m_fila.front();
                m_fila.pop_front();
                m_proximo = agoraMs + 250 + uint64_t(u.espaco * 60);
            }
            std::string motivo = mundo.Impedimento();
            if (motivo.empty() && Distancia(mundo.Jogador(), u.onde) > AFASTAMENTO) motivo = "Você se afastou. O restante foi descartado.";
            const bool criou = motivo.empty() && mundo.Criar(u.parte, u.onde);

            std::lock_guard trava(m_trava);
            if (!motivo.empty()) { m_aviso = motivo; m_fila.clear(); return; }
            ++(criou ? m_criadas : m_falhas);
            if (m_fila.empty())
                m_aviso = u.nome + ": " + std::to_string(m_criadas) + " criado(s)"
                        + (m_falhas ? ", " + std::to_string(m_falhas) + " recusado(s) pelo jogo." : ".");
        }

    private:
        struct Unidade { Parte parte; Ponto onde; std::string nome; float espaco = 0; };
        mutable std::mutex m_trava;
        std::deque<Unidade> m_fila;
        Pedido m_ultimo;
        std::string m_aviso;
        uint64_t m_proximo = 0;
        int m_criadas = 0, m_falhas = 0;
    };
}
