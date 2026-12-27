// Headless integration test using the same Dear ImGui build as the mod.
#include "aurora_language.h"
#include <imgui.h>
#include <imgui_internal.h>
#include <cassert>
#include <cstring>
#include <cstdio>
#include <string>
#include <fstream>

static const char* ini = "build/aurora-headless.ini";
void start() {
    AuroraLanguage::selectEnglish(false);
    ImGui::CreateContext();
    auto& io=ImGui::GetIO();
    io.IniFilename=ini;
    io.DisplaySize={900,700};
    unsigned char* pixels; int w,h;
    io.Fonts->GetTexDataAsRGBA32(&pixels,&w,&h);
    ImGuiSettingsHandler handler;
    handler.TypeName="GZConsoleThingy";
    handler.TypeHash=ImHashStr(handler.TypeName);
    handler.ReadOpenFn=[](ImGuiContext*,ImGuiSettingsHandler* h,const char* name)->void*{
        return strcmp(name,"Settings")==0 ? h : nullptr;
    };
    handler.ReadLineFn=[](ImGuiContext*,ImGuiSettingsHandler*,void*,const char* line){
        AuroraLanguage::read(line);
    };
    handler.WriteAllFn=[](ImGuiContext*,ImGuiSettingsHandler*,ImGuiTextBuffer* buf){
        buf->appendf("[GZConsoleThingy][Settings]\nToggleUIKey=116\n%s\n\n",AuroraLanguage::setting());
    };
    ImGui::AddSettingsHandler(&handler);
}
ImVec2 button;
void frame(float x=-1,float y=-1,bool down=false) {
    auto& io=ImGui::GetIO();
    io.AddMousePosEvent(x,y);
    io.AddMouseButtonEvent(0,down);
    ImGui::NewFrame();
    ImGui::SetNextWindowPos({30,30});
    ImGui::SetNextWindowSize({600,400});
    ImGui::Begin("Settings");
    #include "idioma.inc"
    button=ImGui::GetItemRectMin();
    ImGui::End();
    ImGui::Render();
}
void click(float x,float y) {
    frame(x,y); frame(x,y,true); frame(x,y,false);
}
int main() {
    std::ofstream(ini)<<"[GZConsoleThingy][Settings]\nToggleUIKey=116\n";
    start(); frame(); frame();
    assert(!AuroraLanguage::en());
    for(int target: {1,0}) {
        click(button.x+50,button.y+8);
        frame();
        auto& pop=ImGui::GetCurrentContext()->OpenPopupStack;
        assert(pop.Size==1);
        auto* win=pop[0].Window;
        assert(win);
        click(win->Pos.x+50,win->Pos.y+win->WindowPadding.y+6+target*(ImGui::GetFontSize()+ImGui::GetStyle().ItemSpacing.y));
        assert(int(AuroraLanguage::en())==target);
        ImGui::GetIO().IniFilename=nullptr;
        ImGui::DestroyContext();
        start(); frame(); frame();
        assert(int(AuroraLanguage::en())==target);
        printf("UI + INI reload OK: %s\n",AuroraLanguage::setting());
    }
    ImGui::DestroyContext();
}
