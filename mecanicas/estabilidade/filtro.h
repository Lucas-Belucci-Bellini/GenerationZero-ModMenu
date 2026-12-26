#pragma once
#include <windows.h>

// Quais mensagens da janela o menu pode reter enquanto está aberto.
//
// O laço do jogo é "enquanto houver mensagem, despache; depois rode um quadro".
// WM_PAINT só sai da fila quando alguém valida a janela. Se o menu a retém, o Windows
// a entrega de novo sem parar, nenhum quadro roda e o vigia interno do jogo
// (dead_lock_watch_dog_thread) encerra o processo depois de 10 segundos.
// Por isso a regra é uma lista do que reter, nunca "reter todo o resto".
namespace aurora::estabilidade
{
    constexpr bool EntradaDoUsuario(UINT msg)
    {
        return (msg >= WM_KEYFIRST && msg <= WM_KEYLAST)
            || (msg >= WM_MOUSEFIRST && msg <= WM_MOUSELAST)
            || msg == WM_INPUT;
    }

    // Retorno para uma mensagem retida. WM_INPUT precisa passar pelo Windows,
    // que libera ali os dados do dispositivo.
    inline LRESULT Reter(HWND janela, UINT msg, WPARAM w, LPARAM l)
    {
        return msg == WM_INPUT ? DefWindowProcA(janela, msg, w, l) : 1;
    }
}
