#pragma once
#include <windows.h>
#include <atomic>
#include <thread>
#include "log.h"

// Registro de travamentos. Só observa e escreve no log do mod, nunca interfere no jogo.
// O jogo se encerra após 10 s sem quadros. Este registro sai aos 4 s, com a situação do
// momento, para que a causa fique escrita mesmo quando o CrashRpt apaga o minidump.
namespace aurora::estabilidade
{
    inline std::atomic<ULONGLONG> g_ultimoQuadro{0};
    inline std::atomic<unsigned>  g_mensagensNoQuadro{0};
    inline std::atomic<UINT>      g_ultimaMensagem{0};
    inline std::atomic<bool>      g_menuAberto{false};
    inline std::atomic<int>       g_pagina{-1};

    inline void Mensagem(UINT msg)
    {
        g_ultimaMensagem.store(msg, std::memory_order_relaxed);
        g_mensagensNoQuadro.fetch_add(1, std::memory_order_relaxed);
    }

    inline void Vigiar()
    {
        constexpr ULONGLONG LIMITE_MS = 4000;
        bool avisado = false;
        for (;;)
        {
            Sleep(500);
            const ULONGLONG ultimo = g_ultimoQuadro.load();
            const ULONGLONG agora = GetTickCount64();
            const ULONGLONG parado = agora > ultimo ? agora - ultimo : 0;
            if (parado < LIMITE_MS)
            {
                if (avisado) gz::Log("[estabilidade] Quadros voltaram.");
                avisado = false;
            }
            else if (!avisado)
            {
                avisado = true;
                gz::Log("[estabilidade] Sem quadros ha %llu ms. Menu %s, pagina %d, mensagens desde o ultimo quadro %u, ultima 0x%X",
                        parado, g_menuAberto.load() ? "aberto" : "fechado", g_pagina.load(),
                        g_mensagensNoQuadro.load(), g_ultimaMensagem.load());
            }
        }
    }

    inline void Quadro(bool menuAberto, int pagina)
    {
        g_ultimoQuadro.store(GetTickCount64());
        g_mensagensNoQuadro.store(0, std::memory_order_relaxed);
        g_menuAberto.store(menuAberto, std::memory_order_relaxed);
        g_pagina.store(pagina, std::memory_order_relaxed);
        // Criada no primeiro quadro, fora do DllMain.
        static const bool iniciado = [] { std::thread(Vigiar).detach(); return true; }();
        (void)iniciado;
    }
}
