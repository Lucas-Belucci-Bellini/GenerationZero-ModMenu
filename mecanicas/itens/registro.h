#pragma once
#include <cstddef>
#include <cstdint>

// Registro de um item no save, como o jogo guarda. Conferido com o jogo aberto em 26/12/2026.
namespace aurora::itens
{
    struct alignas(16) Registro
    {
        uint64_t data;
        uint32_t pecas[8];    // números dos acessórios montados
        uint32_t numero;      // identifica este exemplar
        uint32_t codigo;      // identifica o item, com a qualidade incluída
        int32_t  quantidade;
        uint32_t sorteio;
        uint8_t  totalPecas;
        uint8_t  resto[7];
    };
    static_assert(sizeof(Registro) == 0x40 && offsetof(Registro, pecas) == 0x08 && offsetof(Registro, numero) == 0x28
               && offsetof(Registro, codigo) == 0x2C && offsetof(Registro, quantidade) == 0x30 && offsetof(Registro, totalPecas) == 0x38);

    inline Registro* Achar(Registro* inicio, Registro* fim, uint32_t numero)
    {
        for (; numero && inicio != fim; ++inicio) if (inicio->numero == numero) return inicio;
        return nullptr;
    }

    struct Solta { uint32_t dono, peca, codigo; };

    // Peças que servem na arma atual e deixariam de servir na nova. Inclui peças montadas em outras peças.
    // aceita(codigoDaPeca, codigoDaArma) responde pela ficha do jogo. Devolve -1 se não couber em saida.
    template <class Aceita>
    int Incompativeis(Registro* inicio, Registro* fim, const Registro& arma, uint32_t novo, Aceita aceita, Solta* saida, int maximo)
    {
        const Registro* donos[32] = {&arma};
        int total = 1, n = 0;
        for (int i = 0; i < total; ++i)
            for (int p = 0; p < donos[i]->totalPecas && p < 8; ++p)
            {
                const Registro* peca = Achar(inicio, fim, donos[i]->pecas[p]);
                if (!peca) continue;
                if (aceita(peca->codigo, arma.codigo) && !aceita(peca->codigo, novo))
                {
                    if (n == maximo) return -1;
                    saida[n++] = {donos[i]->numero, peca->numero, peca->codigo};
                }
                else if (total < 32) donos[total++] = peca;
            }
        return n;
    }
}
