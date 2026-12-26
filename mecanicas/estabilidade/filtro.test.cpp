// Teste do filtro, sem o jogo. Reproduz o laço dele: despacha mensagens e só depois roda um quadro.
//   g++ -std=c++17 -O1 -static mecanicas/estabilidade/filtro.test.cpp -o build/filtro.test.exe -luser32 -lgdi32
#include "filtro.h"
#include <cstdio>
#include <cstdlib>

using namespace aurora::estabilidade;

static bool g_menuAberto = false, g_filtroAntigo = false;
static int g_pinturas = 0, g_falhas = 0;

static void conferir(bool ok, const char* texto)
{
    printf("%s %s\n", ok ? "ok   " : "FALHA", texto);
    if (!ok) ++g_falhas;
}

static LRESULT CALLBACK Janela(HWND h, UINT m, WPARAM w, LPARAM l)
{
    if (m == WM_PAINT) ++g_pinturas;
    if (g_menuAberto && (g_filtroAntigo || EntradaDoUsuario(m))) return Reter(h, m, w, l);
    return DefWindowProcA(h, m, w, l);
}

// Devolve quantos quadros rodaram com o menu aberto e a janela pedindo pintura.
static int Rodar(HWND h, bool antigo)
{
    MSG g;
    g_menuAberto = false;
    while (PeekMessageA(&g, nullptr, 0, 0, PM_REMOVE)) DispatchMessageA(&g);
    g_menuAberto = true; g_filtroAntigo = antigo; g_pinturas = 0;
    InvalidateRect(h, nullptr, TRUE);
    const DWORD inicio = GetTickCount();
    auto fim = [&] { return GetTickCount() - inicio > 600; };
    int quadros = 0;
    while (!fim())
    {
        while (!fim() && PeekMessageA(&g, nullptr, 0, 0, PM_REMOVE)) { TranslateMessage(&g); DispatchMessageA(&g); }
        if (fim()) break;
        ++quadros;
        SleepEx(1, TRUE);
    }
    g_menuAberto = false;
    return quadros;
}

int main()
{
    const UINT retidas[] = {WM_KEYDOWN, WM_KEYUP, WM_CHAR, WM_SYSKEYDOWN, WM_MOUSEMOVE, WM_LBUTTONDOWN,
                            WM_MOUSEWHEEL, WM_XBUTTONDOWN, WM_MOUSEHWHEEL, WM_INPUT};
    const UINT livres[] = {WM_PAINT, WM_ERASEBKGND, WM_SIZE, WM_ACTIVATE, WM_ACTIVATEAPP, WM_SETFOCUS, WM_KILLFOCUS,
                           WM_CLOSE, WM_DESTROY, WM_QUIT, WM_SYSCOMMAND, WM_TIMER, WM_GETMINMAXINFO, WM_NCHITTEST,
                           WM_DISPLAYCHANGE, WM_WINDOWPOSCHANGED, WM_POWERBROADCAST, WM_USER, WM_NULL};
    bool ok = true;
    for (UINT m : retidas) ok &= EntradaDoUsuario(m);
    conferir(ok, "retem teclado, mouse e entrada bruta");
    ok = true;
    for (UINT m : livres) ok &= !EntradaDoUsuario(m);
    conferir(ok, "entrega pintura, foco, tamanho, fechamento e demais mensagens");

    WNDCLASSA c{};
    c.lpfnWndProc = Janela; c.lpszClassName = "aurora_filtro_teste"; c.hInstance = GetModuleHandleA(nullptr);
    RegisterClassA(&c);
    HWND h = CreateWindowExA(WS_EX_NOACTIVATE | WS_EX_TOOLWINDOW, c.lpszClassName, "", WS_POPUP, 0, 0, 32, 32,
                             nullptr, nullptr, c.hInstance, nullptr);
    ShowWindow(h, SW_SHOWNOACTIVATE);

    const int antes = Rodar(h, true), pintAntes = g_pinturas;
    const int depois = Rodar(h, false), pintDepois = g_pinturas;
    printf("      filtro antigo: %d quadros, %d pinturas | novo: %d quadros, %d pinturas\n", antes, pintAntes, depois, pintDepois);
    conferir(antes == 0 && pintAntes > 1000, "filtro antigo reproduz o travamento");
    conferir(depois > 20 && pintDepois <= 5, "filtro novo mantem os quadros rodando");
    DestroyWindow(h);
    return g_falhas ? 1 : 0;
}
