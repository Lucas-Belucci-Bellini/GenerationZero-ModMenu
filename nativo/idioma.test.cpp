// Standalone test. Run from the project root after generating the bilingual UI.
#include "aurora_language.h"
#include <cassert>
#include <fstream>
#include <string>

namespace ImGui {
    int choice = -1;
    struct IO { const char* IniFilename = "build/language-test.ini"; };
    IO GetIO() { return {}; }
    void TextUnformatted(const char*) {}
    void Spacing() {}
    void SetNextItemWidth(float) {}
    bool Combo(const char*, int* index, const char** values, int count) {
        assert(count == 2 && std::string(values[1]) == "English");
        assert(*index == int(AuroraLanguage::en()));
        if (choice < 0) return false;
        *index = choice;
        return true;
    }
    void SaveIniSettingsToDisk(const char* path) {
        std::ofstream(path) << "[GZConsoleThingy][Settings]\nToggleUIKey=116\n"
                            << AuroraLanguage::setting() << '\n';
    }
}
#define IM_ARRAYSIZE(a) (sizeof(a)/sizeof(*a))
void render(int requested) {
    ImGui::choice = requested;
    #include "idioma.inc"
}
int main() {
    using namespace AuroraLanguage;
    read("ToggleUIKey=116");
    assert(!en());
    render(-1);
    for(int choice : {1,0,1}) {
        render(choice);
        assert(en() == bool(choice));
        selectEnglish(!choice);
        std::ifstream ini(ImGui::GetIO().IniFilename);
        assert(ini);
        for(std::string line; std::getline(ini,line);) read(line);
        assert(en() == bool(choice));
        assert(std::string(label("Armas")) == (choice ? "Weapons" : "Armas"));
        assert(std::string(label("Chefe com escolta")) == (choice ? "Boss with escort" : "Chefe com escolta"));
        assert(std::string(label("Bicicleta (azul)")) == (choice ? "Bicycle (Blue)" : "Bicicleta (azul)"));
        assert(!label(nullptr));
        assert(std::string(label("unknown")) == "unknown");
    }
    read("Language=unknown");
    assert(!en());
    read("Language=en\r");
    assert(en());
    read("Language=pt-BR");
    assert(!en());
}
