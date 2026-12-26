// Teste das regras de entrega, sem o jogo e sem tocar em saves.
//   g++ -std=c++17 -O1 -static mecanicas/itens/itens.test.cpp -o build/itens.test.exe
#include "itens.h"
#include "registro.h"
#include "pontos.h"
#include "../comum/texto.h"
#include <cstdio>
#include <vector>

using namespace aurora::itens;

static int g_falhas = 0;
static void conferir(bool ok, const char* texto)
{
    printf("%s %s\n", ok ? "ok   " : "FALHA", texto);
    if (!ok) ++g_falhas;
}

struct Falso : Mundo
{
    struct Entrega { uint32_t codigo; int quantidade; Destino destino; bool ignorar; };
    std::vector<Entrega> feitas;
    std::string motivo;
    int espaco = 1000;
    std::string Impedimento() override { return motivo; }
    Resultado Entregar(uint32_t c, int q, Destino d, bool i) override
    {
        if (!i && int(feitas.size()) >= espaco) return Resultado::Recusado;
        feitas.push_back({c, q, d, i});
        return Resultado::Entregue;
    }
};

static Pedido pedido(uint32_t c, int q, bool empilha, Destino d = Destino::Mochila)
{
    Pedido p; p.codigo = c; p.nome = "Item"; p.quantidade = q; p.empilha = empilha; p.destino = d;
    return p;
}
static void rodar(Motor& m, Falso& f, int quadros = 100) { while (quadros--) m.Atualizar(f); }

int main()
{
    conferir(Classificar(ARMA_DE_FOGO, 0, true) == Categoria::Armas && Classificar(ARMA_BRANCA, 0, true) == Categoria::Armas
          && Classificar(ARMA_DE_FOGO, 0, false) == Categoria::Outros && Classificar(0x1E506EDC, 1, false) == Categoria::Municao
          && Classificar(0x1E506EDC, 13, true) == Categoria::Acessorios && Classificar(0x2D4A389F, 17, true) == Categoria::Projetos
          && Classificar(0x2D4A389F, 15, false) == Categoria::Equipamentos && Classificar(0x2D4A389F, 99, false) == Categoria::Outros,
             "separa por categoria com os campos da ficha");
    {
        // Arma 1 (código 105) com mira 2, carregador 3 e, dentro do carregador, munição 4. Acessório 9 não está na mochila.
        Registro r[5] = {};
        auto por = [&](int i, uint32_t numero, uint32_t codigo, std::vector<uint32_t> pecas) {
            r[i].numero = numero; r[i].codigo = codigo; r[i].totalPecas = uint8_t(pecas.size());
            for (size_t p = 0; p < pecas.size(); ++p) r[i].pecas[p] = pecas[p];
        };
        por(0, 7, 500, {}); por(1, 1, 105, {2, 3, 9}); por(2, 2, 20, {}); por(3, 3, 30, {4}); por(4, 4, 40, {});
        auto aceita = [](uint32_t peca, uint32_t arma) { return arma == 105 || arma == 104 || (arma == 106 && peca != 20 && peca != 40); };
        Solta s[8];
        conferir(Achar(r, r + 5, 3) == &r[3] && !Achar(r, r + 5, 99) && !Achar(r, r + 5, 0), "acha o registro pelo numero");
        conferir(Incompativeis(r, r + 5, r[1], 104, aceita, s, 8) == 0, "qualidade que aceita tudo nao solta pecas");
        const int n = Incompativeis(r, r + 5, r[1], 106, aceita, s, 8);
        conferir(n == 2 && s[0].dono == 1 && s[0].peca == 2 && s[1].dono == 3 && s[1].peca == 4, "lista a peca que nao serve, inclusive dentro de outra");
        conferir(Incompativeis(r, r + 5, r[1], 106, aceita, s, 1) == -1, "avisa quando ha pecas demais");
        r[4].totalPecas = 1; r[4].pecas[0] = 3;
        conferir(Incompativeis(r, r + 5, r[1], 104, aceita, s, 8) == 0, "registro em circulo nao trava");
    }
    {
        const Projeto p[] = {
            {1, 10, 5, true, false, true}, {1, 10, 20, true, false, true}, {1, 10, 40, true, true, true}, {1, 10, 80, true, false, false},
            {2, 20, 50, false, false, true}, {2, 20, 200, false, false, true}, {2, 20, 900, false, false, false}, {3, 30, 7, true, false, false}};
        auto m = Resumir(p, 8);
        conferir(m.size() == 3 && m[0].necessario == 25 && m[0].faltam == 2 && m[0].tem == 1, "pontos somam so o que falta");
        conferir(m[1].necessario == 200 && !m[1].gasta, "desafio usa a maior marca, sem somar");
        conferir(m[0].bloqueados == 1 && m[2].total == 0 && m[2].necessario == 0, "projeto de DLC ausente fica fora da conta");
        conferir(LimitarSaldo(-5, -1) == 0 && LimitarSaldo(1LL << 40, -1) == MAXIMO_PONTOS && LimitarSaldo(500, 200) == 200, "saldo respeita os limites");
    }
    conferir(sizeof(NOMES) / sizeof(*NOMES) == size_t(Categoria::Total), "toda categoria tem nome");

    { Motor m; Falso f; m.Pedir(pedido(1, 500, true)); rodar(m, f);
      conferir(f.feitas.size() == 1 && f.feitas[0].quantidade == 500, "item que empilha vai em uma entrega so"); }
    { Motor m; Falso f; m.Pedir(pedido(1, 3, false, Destino::Armazem)); rodar(m, f);
      bool ok = f.feitas.size() == 3;
      for (auto& e : f.feitas) ok &= e.quantidade == 1 && e.destino == Destino::Armazem;
      conferir(ok && m.Pendentes() == 0, "arma vai uma por vez, no destino pedido"); }
    { Motor m; Falso f; m.Pedir(pedido(1, 99999, true)); m.Pedir(pedido(2, 500, false)); m.Pedir(pedido(3, -5, true)); rodar(m, f);
      conferir(f.feitas[0].quantidade == MAXIMO_PILHA && f.feitas.size() == 2 + MAXIMO_UNIDADES && f.feitas.back().quantidade == 1,
               "quantidade fica dentro dos limites"); }
    { Motor m; Falso f; m.Pedir(pedido(1, 20, false)); m.Atualizar(f);
      conferir(int(f.feitas.size()) == POR_QUADRO, "poucas entregas por quadro"); }
    { Motor m; int aceitos = 0; for (int i = 0; i < 10; ++i) aceitos += m.Pedir(pedido(1, 20, false)).empty();
      conferir(aceitos == MAXIMO_FILA / 20 && m.Pendentes() == MAXIMO_FILA, "fila tem limite"); }
    { Motor m; Falso f; f.espaco = 1; m.Pedir(pedido(1, 5, false)); m.Pedir(pedido(2, 1, true)); rodar(m, f);
      conferir(f.feitas.size() == 1 && m.Pendentes() == 0 && m.Aviso().find("recusou") != std::string::npos, "recusa encerra o pedido e avisa"); }
    { Motor m; Falso f; f.motivo = "Fora da partida."; m.Pedir(pedido(1, 5, false)); rodar(m, f);
      f.motivo.clear(); rodar(m, f);
      conferir(f.feitas.empty() && m.Pendentes() == 0 && m.Aviso() == "Fora da partida.", "impedimento descarta a fila, sem entregar depois"); }
    { Motor m; Falso f; m.Pedir(pedido(1, 10, false)); m.Atualizar(f); m.Cancelar(); rodar(m, f);
      conferir(int(f.feitas.size()) == POR_QUADRO && m.Pendentes() == 0, "cancelar para o restante"); }
    { Motor m; conferir(!m.Pedir(pedido(0, 1, false)).empty(), "codigo vazio e recusado"); }

    using namespace aurora::texto;
    conferir(Normalizar("Munição ÉÇÃ_x") == "municao eca x" && Combina(Normalizar("Fuzil de Caça .270"), "CACA fuzil")
          && !Combina("fuzil", "pistola") && Combina("qualquer", ""), "busca ignora acentos, caixa e ordem");
    return g_falhas ? 1 : 0;
}
