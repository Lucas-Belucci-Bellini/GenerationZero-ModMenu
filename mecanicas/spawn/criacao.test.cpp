// Teste das regras de criação, sem o jogo.
//   g++ -std=c++17 -O1 -static mecanicas/spawn/criacao.test.cpp -o build/criacao.test.exe
#include "criacao.h"
#include <cstdio>

using namespace aurora::criar;

static int g_falhas = 0;
static void conferir(bool ok, const char* texto)
{
    printf("%s %s\n", ok ? "ok   " : "FALHA", texto);
    if (!ok) ++g_falhas;
}

struct Falso : Mundo
{
    std::vector<Ponto> criados;
    std::string motivo;
    Ponto jogador{100, 10, 100}, mira{100, 10, 120};
    bool aceita = true;
    std::string Impedimento() override { return motivo; }
    Ponto Jogador() override { return jogador; }
    Ponto Mira() override { return mira; }
    bool Criar(const Parte&, const Ponto& p) override { if (aceita) criados.push_back(p); return aceita; }
};

static Pedido pedido(const char* tag, int n, Formacao f = Formacao::Circulo)
{
    Pedido p; p.nome = "Teste"; p.formacao = f; p.partes.assign(n, Parte{tag, 'm'});
    return p;
}
static void rodar(Motor& m, Falso& f, uint64_t de = 0, int passos = 400) { for (int i = 0; i < passos; ++i) m.Atualizar(de + i * 100, f); }

int main()
{
    bool ok = true;
    for (auto f : {Formacao::Circulo, Formacao::Linha, Formacao::Grade})
        for (int n = 1; n <= MAXIMO; ++n)
        {
            const auto p = Posicoes(n, f, 5, {3, 0, 7}, {30, 2, -9});
            ok &= int(p.size()) == n;
            for (int i = 0; i < n; ++i) for (int j = 0; j < i; ++j) ok &= Distancia(p[i], p[j]) > 4.99f;
        }
    conferir(ok, "toda formacao respeita o espaco entre unidades");
    const auto um = Posicoes(1, Formacao::Grade, 5, {}, {1, 2, 3});
    conferir(um[0].x == 1 && um[0].y == 2 && um[0].z == 3, "unidade unica nasce exatamente na mira");
    const auto igual = Posicoes(3, Formacao::Linha, 5, {1, 1, 1}, {1, 1, 1});
    conferir(std::isfinite(igual[0].x) && std::isfinite(igual[2].z), "mira em cima do jogador nao gera ponto invalido");
    conferir(Espaco("drea_classa_load01", 'm') > Espaco("hunt_classb_load01", 'm')
          && Espaco("hunt_classb_load01", 'm') > Espaco("pest_classb_load01", 'm'), "maquinas maiores ficam mais separadas");

    { Motor m; Falso f; ok = m.Pedir(pedido("pest_a", 5), f).empty(); m.Atualizar(1000, f); m.Atualizar(1001, f);
      ok &= f.criados.size() == 1; rodar(m, f, 1100); conferir(ok && f.criados.size() == 5, "cria aos poucos, nunca tudo no mesmo quadro"); }
    { Motor m; Falso f; m.Pedir(pedido("pest_a", 90), f); conferir(m.Pendentes() == MAXIMO, "quantidade tem limite"); }
    { Motor m; Falso f; m.Pedir(pedido("a", 12), f); m.Pedir(pedido("a", 12), f);
      conferir(!m.Pedir(pedido("a", 1), f).empty() && m.Pendentes() == MAXIMO_FILA, "fila tem limite"); }
    { Motor m; Falso f; f.mira = {}; const bool semMira = !m.Pedir(pedido("a", 1), f).empty();
      f.mira = {100, 10, 700}; conferir(semMira && !m.Pedir(pedido("a", 1), f).empty() && !m.Pendentes(), "recusa mira vazia ou distante"); }
    { Motor m; Falso f; m.Pedir(pedido("a", 5), f); m.Atualizar(0, f); f.jogador.x += 900; rodar(m, f, 5000);
      conferir(f.criados.size() == 1 && !m.Pendentes(), "descarta o resto se o jogador se afasta"); }
    { Motor m; Falso f; m.Pedir(pedido("a", 5), f); f.motivo = "Fora da partida."; rodar(m, f);
      conferir(f.criados.empty() && !m.Pendentes() && m.Aviso() == "Fora da partida.", "sair da partida limpa a fila"); }
    { Motor m; Falso f; f.aceita = false; m.Pedir(pedido("a", 2), f); rodar(m, f);
      conferir(m.Aviso().find("2 recusado") != std::string::npos, "falha do jogo aparece no aviso"); }
    { Motor m; Falso f; m.Pedir(pedido("a", 3), f); rodar(m, f); m.Repetir(f); rodar(m, f, 90000);
      conferir(f.criados.size() == 6, "repetir cria o mesmo pedido"); }
    { Motor m; Falso f; conferir(!m.Repetir(f).empty(), "repetir sem pedido anterior avisa"); }
    { Motor m; Falso f; m.Pedir(pedido("a", 5), f); m.Atualizar(0, f); m.Cancelar(); rodar(m, f, 5000); conferir(f.criados.size() == 1, "cancelar para o restante"); }
    return g_falhas ? 1 : 0;
}
