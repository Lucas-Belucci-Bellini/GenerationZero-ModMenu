    static int cursor = 0;
    static const char* nomes[] = {"Jogador e inventário","Teleporte","Hora e clima","Veículos","Máquinas","Configurações"};
    static const char* dicas[] = {"Saúde, resistência, inventário e câmera.","Coordenadas e locais predefinidos.","Ajuste o relógio e as condições do céu.","Veículos e objetos disponíveis no mundo.","Escolha uma máquina para criar em jogo.","Teclas e opções da interface."};
    const ImVec2 tela = ImGui::GetIO().DisplaySize;
    const float escala = ImGui::GetFontSize()/16.f;
    const float largura = ImMin((secaoGZ < 0 ? 328.f : 628.f)*escala, tela.x*.90f);
    ImGui::SetNextWindowPos(ImVec2(tela.x*.025f,tela.y*.055f), ImGuiCond_Always);
    ImGui::SetNextWindowSize(ImVec2(largura,secaoGZ<0 ? 0.f : tela.y*.84f), ImGuiCond_Always);
    ImGui::SetNextWindowBgAlpha(.91f);
    ImGui::Begin("GZ / AURORA",nullptr,ImGuiWindowFlags_NoTitleBar|ImGuiWindowFlags_NoResize|ImGuiWindowFlags_NoSavedSettings);
    ImGui::PushFont(mainfont);
    const ImVec4 vermelho(.70f,.045f,.09f,1.f);
    ImGui::PushStyleColor(ImGuiCol_Button,vermelho);
    ImGui::PushStyleColor(ImGuiCol_ButtonHovered,vermelho);
    ImGui::PushStyleColor(ImGuiCol_ButtonActive,vermelho);
    ImGui::Button("A U R O R A    /    G Z",ImVec2(-1,48*escala));
    ImGui::PopStyleColor(3);
    auto* playerMgr = CNetworkPlayerManager::instance();
    if (!playerMgr || !playerMgr->GetPlayer() || !playerMgr->GetPlayer()->GetCharacter()) {
        ImGui::TextUnformatted("Aguardando personagem...");
    } else if(secaoGZ<0) {
        if(ImGui::IsKeyPressed(ImGuiKey_UpArrow)) cursor=(cursor+5)%6;
        if(ImGui::IsKeyPressed(ImGuiKey_DownArrow)) cursor=(cursor+1)%6;
        ImGui::Text("MODO SOLO                              %d / 6",cursor+1);
        ImGui::PushStyleColor(ImGuiCol_Header,vermelho);
        ImGui::PushStyleColor(ImGuiCol_HeaderHovered,vermelho);
        for(int i=0;i<6;i++) {
            bool clicou=ImGui::Selectable(nomes[i],cursor==i,ImGuiSelectableFlags_None,ImVec2(0,24*escala));
            if(ImGui::IsItemHovered() && (ImGui::GetIO().MouseDelta.x || ImGui::GetIO().MouseDelta.y)) cursor=i;
            if(clicou && !ImGui::IsKeyPressed(ImGuiKey_Enter)) secaoGZ=cursor=i;
        }
        ImGui::PopStyleColor(2);
        if(ImGui::IsKeyPressed(ImGuiKey_Enter,false)) secaoGZ=cursor;
        ImGui::Separator();
        ImGui::TextWrapped("%s",dicas[cursor]);
        ImGui::TextDisabled("Enter   Abrir      |      F5   Fechar");
    } else {
        if(ImGui::Button("< Voltar") || (!ImGui::GetIO().WantTextInput && ImGui::IsKeyPressed(ImGuiKey_Backspace,false))) secaoGZ=-1;
        if(secaoGZ>=0) {
            ImGui::SameLine();
            ImGui::TextUnformatted(nomes[secaoGZ]);
            ImGui::BeginChild(nomes[secaoGZ],ImVec2(0,0),false);
            switch(secaoGZ) {
                case 0: UITabs::RenderPlayerTab(playerMgr); break;
                case 1: case 2: UITabs::RenderWorldTab(playerMgr); break;
                case 3: UITabs::RenderPlayerTab(playerMgr); UITabs::RenderWorldTab(playerMgr); break;
                case 4: UITabs::RenderMachineTab(playerMgr); break;
                case 5: UITabs::RenderSettingsTab(); break;
            }
            ImGui::EndChild();
        }
    }
