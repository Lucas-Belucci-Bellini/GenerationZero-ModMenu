using System;
using Microsoft.Web.WebView2.WinForms;
using System.IO;
using System.Diagnostics;
using System.Drawing;
using System.Windows.Forms;
using System.Runtime.InteropServices;

public sealed partial class GZOverlay : Form {
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern bool RegisterHotKey(IntPtr h,int id,uint mod,uint key);
    [DllImport("user32.dll")] static extern bool UnregisterHotKey(IntPtr h,int id);
    [DllImport("user32.dll")] static extern bool GetClientRect(IntPtr h,out Rectangle r);
    [DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr h,ref Point p);
    protected override bool ShowWithoutActivation { get { return true; } }
    protected override CreateParams CreateParams {
        get { var c=base.CreateParams; c.ExStyle |= 0x080800A0; return c; }
    }
    public static string Pagina;
    public static bool Inicio, InicioLateral;
    Form menu;
    WebView2 web;
    int contador;
    string gravacao="Verificando save";
    DateTime proximaLeitura=DateTime.MinValue;
    void LerGravacao() {
        if(DateTime.UtcNow<proximaLeitura) return;
        proximaLeitura=DateTime.UtcNow.AddSeconds(5);
        try {
            string raiz=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments),"Avalanche Studios","GenerationZero","Saves");
            DateTime ultima=DateTime.MinValue;
            foreach(string dir in Directory.GetDirectories(raiz)) {
                if(!System.Text.RegularExpressions.Regex.IsMatch(Path.GetFileName(dir),"^[0-9]{17}$")) continue;
                var arquivo=new FileInfo(Path.Combine(dir,"savegame"));
                if(arquivo.Exists && arquivo.LastWriteTime>ultima) ultima=arquivo.LastWriteTime;
            }
            gravacao=ultima==DateTime.MinValue?"Sem save local":"Save local mais recente: "+ultima.ToString("dd/MM HH:mm:ss");
        } catch(IOException) { gravacao="Save indisponível"; }
          catch(UnauthorizedAccessException) { gravacao="Sem acesso ao save"; }
    }
    bool pronto, aberturaManual;
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
    [DllImport("user32.dll")] static extern bool ShowWindowAsync(IntPtr h,int cmd);
    void FecharMenu() {
        Console.WriteLine("Retorno ao jogo"); aberturaManual=false; if(menu!=null) menu.Hide();
        if(jogo!=null && !jogo.HasExited) { var h=jogo.MainWindowHandle; if(IsIconic(h)) ShowWindowAsync(h,9); SetForegroundWindow(h); }
    }
    async void AlternarMenu() {
        if(menu!=null && menu.Visible) { FecharMenu(); return; }
        if(menu!=null) { menu.Show(); ShowWindowAsync(menu.Handle,5); menu.Activate(); return; }
        menu=new Form { Text="Generation Zero | Painel de mods", TopMost=true,
            Size=new Size(1060,700), MinimumSize=new Size(650,460),
            StartPosition=FormStartPosition.CenterScreen, BackColor=BackColor };
        menu.VisibleChanged+=delegate { Console.WriteLine("Menu visivel: "+menu.Visible); };
        menu.FormClosing+=(s,e)=>{ if(e.CloseReason==CloseReason.UserClosing) { e.Cancel=true; FecharMenu(); } };
        web=new WebView2 { Dock=DockStyle.Fill };
        web.CreationProperties=new CoreWebView2CreationProperties {
            UserDataFolder=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"GZMM","WebView2") };
        menu.Controls.Add(web);
        menu.Show(); menu.Activate();
        try {
            await web.EnsureCoreWebView2Async(null);
            var core=web.CoreWebView2;
            string url=new Uri(Pagina).AbsoluteUri;
            core.Settings.AreDevToolsEnabled=false;
            core.Settings.AreDefaultContextMenusEnabled=false;
            core.NewWindowRequested+=(s,e)=>e.Handled=true;
            core.NavigationStarting+=(s,e)=>{ if(e.Uri.Split('#')[0]!=url) e.Cancel=true; };
            core.WebMessageReceived+=(s,e)=>{
                if(e.Source.Split('#')[0]!=url) return;
                string cmd;
                try { cmd=e.TryGetWebMessageAsString(); } catch { return; }
                if(cmd=="pronto") { pronto=true; Console.WriteLine("Interface Claude pronta: "+menu.Visible+" "+menu.Handle); }
                else if(cmd=="voltar") FecharMenu();
                else if(menu.Visible && jogo!=null && !jogo.HasExited) {
                    int id;
                    if(Int32.TryParse(cmd,out id) && ((id>=100 && id<=105)||id==98||id==97||id==96)) { Acao(id); Console.WriteLine("Acao HUD: "+id); }
                }
                Estado();
            };
            core.Navigate(url+"#inicio");
        } catch(Exception ex) { Console.Error.WriteLine(ex.Message); menu.Dispose(); menu=null; pronto=false; }
    }
    void Estado() {
        if(!pronto || menu==null || !menu.Visible) return;
        web.CoreWebView2.PostWebMessageAsString(Texto(relogio.Elapsed)+"  |  "+
            (relogio.IsRunning?"Em curso":"Pausado")+"  |  "+marca+"  |  Contador: "+contador+
            "  |  HUD "+(aberto?"visível":"oculto")+"  |  "+(compacto?"compacto":"normal")+
            "  |  "+new string[]{"Superior esquerdo","Superior direito","Inferior direito","Inferior esquerdo"}[canto]+
            "  |  Opacidade: "+Math.Round(Opacity*100)+"%  |  "+gravacao);
    }
    readonly Stopwatch relogio = new Stopwatch();
    readonly Label titulo = new Label(), tempo = new Label(), info = new Label();
    readonly Timer pulso = new Timer();
    readonly string caminho;
    Process jogo;
    bool aberto=false, compacto=false, registrado=false;
    int canto=0;
    string marca="Sem marca";
    GZOverlay(string exe) {
        caminho=exe; DoubleBuffered=true;
        FormBorderStyle=FormBorderStyle.None;
        ShowInTaskbar=false; TopMost=true; StartPosition=FormStartPosition.Manual;
        BackColor=Color.FromArgb(19,25,30); Opacity=.92;
        ClientSize=new Size(318,188);
        Configurar(titulo,12,14,Color.FromArgb(255,179,89),true);
        Configurar(tempo,43,24,Color.White,true);
        Configurar(info,90,13,Color.Gainsboro,false);
        pulso.Interval=175;
        pulso.Tick+=delegate { Atualizar(); };
    }
    void Configurar(Label l,int y,int tamanho,Color cor,bool negrito) {
        l.AutoSize=true; l.Location=new Point(15,y); l.ForeColor=cor;
        l.Font=new Font("Segoe UI",tamanho,negrito?FontStyle.Bold:FontStyle.Regular,GraphicsUnit.Pixel);
        Controls.Add(l);
    }
    void Liberar() {
        SoltarTeclas();
        if (registrado) for(int i=-2;i<6;i++) UnregisterHotKey(Handle,100+i);
        registrado=false; Hide();
    }
    bool Atalhos() {
        if(registrado) return true;
        for(int i=-2;i<6;i++) {
            if(RegisterHotKey(Handle,100+i,0x4003,(uint)(0x75+i))) continue;
            for(int j=-2;j<i;j++) UnregisterHotKey(Handle,100+j);
            Console.Error.WriteLine("Conflito de atalhos Ctrl+Alt+F4 a F11.");
            Application.ExitThread(); return false;
        }
        registrado=true; return true;
    }
    void Acao(int id) {
        switch(id) {
            case 96: Opacity=Opacity>.6?Opacity-.15:.92; break;
            case 97: contador=0; break;
            case 98: contador++; break;
            case 99: SoltarTeclas(); AlternarMenu(); break;
            case 100: aberto=!aberto; break;
            case 101: if(relogio.IsRunning) relogio.Stop(); else relogio.Start(); break;
            case 102: marca="Marca  " + Texto(relogio.Elapsed); break;
            case 103: relogio.Reset(); marca="Sem marca"; break;
            case 104: canto=(canto+1)%4; break;
            case 105: compacto=!compacto; break;
        }
    }
    protected override void WndProc(ref Message m) {
        if(m.Msg==0x312 && registrado && jogo!=null && !jogo.HasExited &&
            (GetForegroundWindow()==jogo.MainWindowHandle || (menu!=null && GetForegroundWindow()==menu.Handle))) {
            int id=m.WParam.ToInt32();
            if(id>=200) { Navegar(id); Invalidate(); } else Acao(id);
        }
        base.WndProc(ref m);
    }
    static string Texto(TimeSpan t) {
        return String.Format("{0:00}:{1:00}:{2:00}",(int)t.TotalHours,t.Minutes,t.Seconds);
    }
    void Atualizar() {
        if(jogo==null) {
            foreach(var p in Process.GetProcessesByName("GenerationZero_F")) {
                try { if(jogo==null && String.Equals(p.MainModule.FileName,caminho,StringComparison.OrdinalIgnoreCase)) jogo=p; }
                catch(System.ComponentModel.Win32Exception) {}
                catch(InvalidOperationException) {}
                if(jogo!=p) p.Dispose();
            }
            if(jogo==null) return;
        }
        LerGravacao();
        jogo.Refresh();
        if(jogo.HasExited) { Liberar(); Application.ExitThread(); return; }
        IntPtr h=jogo.MainWindowHandle;
        Rectangle r; Point p0=Point.Empty;
        if(Inicio && h!=IntPtr.Zero) { Inicio=false; aberturaManual=true; AlternarMenu(); }
        bool naTela=menu!=null && menu.Visible && menu.Handle==GetForegroundWindow();

        if(!aberturaManual && menu!=null && menu.Visible && !naTela) menu.Hide();
        Estado();
        if(naTela && f5) SoltarTeclas();
        if(naTela && !registrado) Atalhos();
        if(naTela) { Hide(); return; }
        if(aberturaManual && menu!=null && menu.Visible) { Liberar(); return; }
        if(h==IntPtr.Zero || (!naTela && h!=GetForegroundWindow()) || !GetClientRect(h,out r) ||
            !ClientToScreen(h,ref p0) || r.Width<360 || r.Height<240) { Liberar(); return; }
        if(!Atalhos()) return;
        bool antes=f5; RegistrarF5();
        if(!antes && f5) Console.WriteLine("F5 ativo no jogo");
        if(InicioLateral && f5) { InicioLateral=false; AbrirLateral(); }
        if(lateral) {
            if(pagina==1 && DateTime.UtcNow>=proximoAudio) Audio(0,false);
            ClientSize=new Size(356,156+35*itens[pagina].Length);
            Location=new Point(p0.X+18,p0.Y+Math.Max(0,Math.Min(60,r.Height-Height)));
            if(!Visible) { Show(); Console.WriteLine("Menu lateral: "+Visible+"; foco no jogo: "+(GetForegroundWindow()==h)); }
            Invalidate(); return;
        }
        if(!aberto) { Hide(); return; }
        ClientSize=new Size(318,compacto?84:210);
        Location=new Point(p0.X+((canto==1||canto==2)?r.Width-Width-16:16),
                           p0.Y+(canto>=2?r.Height-Height-16:16));
        titulo.Text="GZ   /   SESSÃO   " + Texto(DateTime.Now-jogo.StartTime);
        tempo.Text=Texto(relogio.Elapsed)+(relogio.IsRunning?"   •":"   ‖");
        info.Text=marca+"    •    Contador: "+contador+"\nCtrl + Alt    F6  Mostrar/ocultar    F7  Iniciar/pausar\nF8  Marcar      F9  Zerar      F10  Mudar canto\nF11  Tamanho    F5  Menu    F4  Contar\n"+gravacao;
        if(!Visible) { Show(); Console.WriteLine("Painel visivel: "+Visible+"; atalhos: "+registrado+"; foco mantido: "+(GetForegroundWindow()==h)); }
    }
    public static void Executar(string exe) {
        using(var f=new GZOverlay(exe)) {
            Console.WriteLine("Aguardando GenerationZero_F em primeiro plano. Ctrl+C encerra.");
            try { f.pulso.Start(); Application.Run(); }
            finally { f.Liberar(); if(f.menu!=null) f.menu.Dispose(); f.pulso.Dispose(); if(f.jogo!=null) f.jogo.Dispose(); }
        }
    }
    public static void Testar(string exe) {
        using(var f=new GZOverlay("")) {
            foreach(var p in Process.GetProcessesByName("GenerationZero_F")) {
                if(String.Equals(p.MainModule.FileName,exe,StringComparison.OrdinalIgnoreCase)) f.jogo=p; else p.Dispose();
            }
            TestarLateral(f); if(f.jogo!=null) f.jogo.Dispose(); f.LerGravacao(); Console.WriteLine(f.gravacao);
            f.Acao(98); f.Acao(96); if(f.contador!=1 || f.Opacity>=.9) throw new Exception(); f.Acao(97); if(f.contador!=0) throw new Exception();
            f.Acao(101); f.Acao(102); f.Acao(104); f.Acao(105); f.Acao(100);
            if(!f.relogio.IsRunning || !f.aberto || f.canto!=1 || !f.compacto || !f.marca.StartsWith("Marca")) throw new Exception();
            f.Acao(103);
            if(f.relogio.IsRunning || f.relogio.ElapsedTicks!=0) throw new Exception();
            f.pulso.Dispose();
            Console.WriteLine("OK: formulario, cronometro e nove acoes");
        }
    }
}
