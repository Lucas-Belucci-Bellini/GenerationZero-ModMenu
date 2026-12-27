    int language = AuroraLanguage::en() ? 1 : 0;
    const char* languages[] = {"Português (Brasil)", "English"};
    ImGui::TextUnformatted("Idioma / Language");
    ImGui::SetNextItemWidth(-1.0f);
    if (ImGui::Combo("##aurora_language", &language, languages, IM_ARRAYSIZE(languages))) {
        AuroraLanguage::selectEnglish(language == 1);
        ImGui::SaveIniSettingsToDisk(ImGui::GetIO().IniFilename);
    }
    ImGui::Spacing();
