#pragma once

namespace gz::Criar
{
    void Atualizar();             // na atualização do jogo, com a partida em andamento
    void Opcoes(bool maquinas, bool aliadas = false, bool forcar = true); // busca, quantidade, formação e grupos
    void Pedir(const char* tag, const char* nome, char tipo, bool aliada = false, bool forcar = true);
}
