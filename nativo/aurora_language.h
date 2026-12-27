#pragma once
#include <atomic>
#include <string_view>

namespace AuroraLanguage {
inline std::atomic<bool> english{false};
inline bool en() { return english.load(std::memory_order_relaxed); }
inline void selectEnglish(bool value) { english.store(value, std::memory_order_relaxed); }
inline void read(std::string_view line) {
    if (line.substr(0, 9) == "Language=")
        selectEnglish(line == "Language=en" || line == "Language=en\r");
}
inline const char* setting() { return en() ? "Language=en" : "Language=pt-BR"; }
const char* label(const char* pt);
}
