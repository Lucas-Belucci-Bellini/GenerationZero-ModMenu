#pragma once
#include <algorithm>
#include <cstdint>
#include <vector>

// Contas dos pontos que liberam projetos. Sem dependência do jogo.
namespace aurora::itens
{
    constexpr int MAXIMO_PONTOS = 99999; // limite do menu para moedas que o jogo não limita

    struct Projeto
    {
        uint32_t categoria, moeda;
        int custo;
        bool gasta;     // falso nos desafios, em que basta atingir a marca
        bool tem;
        bool permitido; // falso para DLC que a conta não tem
    };

    struct Moeda
    {
        uint32_t categoria = 0, codigo = 0;
        int saldo = 0, maximo = -1;
        int total = 0, tem = 0, faltam = 0; // projetos permitidos
        int bloqueados = 0;                 // projetos de DLC ausente
        int necessario = 0;                 // saldo que libera todos os que faltam
        bool gasta = true;
    };

    inline Moeda* AcharMoeda(std::vector<Moeda>& m, uint32_t codigo)
    {
        for (Moeda& x : m) if (x.codigo == codigo) return &x;
        return nullptr;
    }

    inline std::vector<Moeda> Resumir(const Projeto* p, int n)
    {
        std::vector<Moeda> r;
        for (int i = 0; i < n; ++i)
        {
            Moeda* m = AcharMoeda(r, p[i].moeda);
            if (!m)
            {
                r.push_back({});
                m = &r.back();
                m->categoria = p[i].categoria;
                m->codigo = p[i].moeda;
                m->gasta = false;
            }
            m->gasta |= p[i].gasta;
            if (!p[i].permitido) { ++m->bloqueados; continue; }
            ++m->total;
            if (p[i].tem) { ++m->tem; continue; }
            ++m->faltam;
            m->necessario = p[i].gasta ? m->necessario + p[i].custo : std::max(m->necessario, p[i].custo);
        }
        return r;
    }

    inline int LimitarSaldo(int64_t valor, int maximoDoJogo)
    {
        return int(std::clamp<int64_t>(valor, 0, maximoDoJogo < 0 ? MAXIMO_PONTOS : maximoDoJogo));
    }
}
