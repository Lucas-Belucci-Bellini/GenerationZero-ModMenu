using System;
using System.Diagnostics;
using System.Drawing;
using System.Windows.Forms;
using System.Runtime.InteropServices;

public sealed class GZOverlay : Form {
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern bool RegisterHotKey(IntPtr h,int id,uint mod,uint key);
    [DllImport("user32.dll")] static extern bool UnregisterHotKey(IntPtr h,int id);
    [DllImport("user32.dll")] static extern bool GetClientRect(IntPtr h,out Rectangle r);
    [DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr h,ref Point p);
    protected override bool ShowWithoutActivation { get { return true; } }
    protected override CreateParams CreateParams {
        get { var c=base.CreateParams; c.ExStyle |= 0x080800A0; return c; }
    }
    readonly Stopwatch relogio = new Stopwatch();
    readonly Label titulo = new Label(), tempo = new Label(), info = new Label();
    readonly Timer pulso = new Timer();
    readonly string caminho;
    Process jogo;
    bool aberto=true, compacto=false, registrado=false;
    int canto=0;
    string marca="Sem marca";
    GZOverlay(string exe) {
        caminho=exe;
        FormBorderStyle=FormBorderStyle.None;
        ShowInTaskbar=false; TopMost=true; StartPosition=FormStartPosition.Manual;
        BackColor=Color.FromArgb(19,25,30); Opacity=.92;
        ClientSize=new Size(318,188);
        Configurar(titulo,12,14,Color.FromArgb(255,179,89),true);
        Configurar(tempo,43,24,Color.White,true);
        Configurar(info,90,13,Color.Gainsboro,false);
        pulso.Interval=300;
        pulso.Tick+=delegate { Atualizar(); };
    }
    void Configurar(Label l,int y,int tamanho,Color cor,bool negrito) {
        l.AutoSize=true; l.Location=new Point(15,y); l.ForeColor=cor;
        l.Font=new Font("Segoe UI",tamanho,negrito?FontStyle.Bold:FontStyle.Regular,GraphicsUnit.Pixel);
        Controls.Add(l);
    }
    void Liberar() {
        if (registrado) for(int i=0;i<6;i++) UnregisterHotKey(Handle,100+i);
        registrado=false; Hide();
    }
    bool Atalhos() {
        if(registrado) return true;
        for(int i=0;i<6;i++) {
            if(RegisterHotKey(Handle,100+i,0x4003,(uint)(0x75+i))) continue;
            for(int j=0;j<i;j++) UnregisterHotKey(Handle,100+j);
            Console.Error.WriteLine("Conflito de atalhos Ctrl+Alt+F6 a F11.");
            Application.ExitThread(); return false;
        }
        registrado=true; return true;
    }
    void Acao(int id) {
        switch(id) {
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
            GetForegroundWindow()==jogo.MainWindowHandle) Acao(m.WParam.ToInt32());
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
        jogo.Refresh();
        if(jogo.HasExited) { Liberar(); Application.ExitThread(); return; }
        IntPtr h=jogo.MainWindowHandle;
        Rectangle r; Point p0=Point.Empty;
        if(h==IntPtr.Zero || h!=GetForegroundWindow() || !GetClientRect(h,out r) ||
            !ClientToScreen(h,ref p0) || r.Width<360 || r.Height<240) { Liberar(); return; }
        if(!Atalhos()) return;
        if(!aberto) { Hide(); return; }
        ClientSize=new Size(318,compacto?84:188);
        Location=new Point(p0.X+((canto==1||canto==2)?r.Width-Width-16:16),
                           p0.Y+(canto>=2?r.Height-Height-16:16));
        titulo.Text="GZ   /   SESSÃO   " + Texto(DateTime.Now-jogo.StartTime);
        tempo.Text=Texto(relogio.Elapsed)+(relogio.IsRunning?"   •":"   ‖");
        info.Text=marca+"\nCtrl + Alt    F6  Mostrar/ocultar    F7  Iniciar/pausar\nF8  Marcar      F9  Zerar      F10  Mudar canto\nF11  Alternar tamanho";
        if(!Visible) { Show(); Console.WriteLine("Painel visivel: "+Visible+"; atalhos: "+registrado+"; foco mantido: "+(GetForegroundWindow()==h)); }
    }
    public static void Executar(string exe) {
        using(var f=new GZOverlay(exe)) {
            Console.WriteLine("Aguardando GenerationZero_F em primeiro plano. Ctrl+C encerra.");
            try { f.pulso.Start(); Application.Run(); }
            finally { f.Liberar(); f.pulso.Dispose(); if(f.jogo!=null) f.jogo.Dispose(); }
        }
    }
    public static void Testar() {
        using(var f=new GZOverlay("")) {
            f.Acao(101); f.Acao(102); f.Acao(104); f.Acao(105); f.Acao(100);
            if(!f.relogio.IsRunning || f.aberto || f.canto!=1 || !f.compacto || !f.marca.StartsWith("Marca")) throw new Exception();
            f.Acao(103);
            if(f.relogio.IsRunning || f.relogio.ElapsedTicks!=0) throw new Exception();
            f.pulso.Dispose();
            Console.WriteLine("OK: formulario, cronometro e seis acoes");
        }
    }
}
