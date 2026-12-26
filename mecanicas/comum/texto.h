#pragma once
#include <sstream>
#include <string>

// Busca sem diferenciar maiúsculas e acentos. Entrada em UTF-8.
namespace aurora::texto
{
    inline std::string Normalizar(const std::string& s)
    {
        // Letras de U+00C0 a U+00FF, na ordem. '*' mantém o caractere original.
        static const char base[] = "aaaaaaaceeeeiiiidnooooo*ouuuuy*saaaaaaaceeeeiiiidnooooo*ouuuuy*y";
        std::string r;
        for (size_t i = 0; i < s.size(); ++i)
        {
            const unsigned char c = s[i];
            if (c == 0xC3 && i + 1 < s.size())
            {
                const unsigned char d = s[i + 1];
                if (d >= 0x80 && d <= 0xBF && base[d - 0x80] != '*') { r += base[d - 0x80]; ++i; continue; }
            }
            if (c >= 'A' && c <= 'Z') r += char(c + 32);
            else r += c == '_' ? ' ' : char(c);
        }
        return r;
    }

    // Verdadeiro se todas as palavras da busca aparecem no texto já normalizado.
    inline bool Combina(const std::string& normalizado, const std::string& busca)
    {
        std::istringstream palavras(Normalizar(busca));
        for (std::string p; palavras >> p;)
            if (normalizado.find(p) == std::string::npos) return false;
        return true;
    }
}
