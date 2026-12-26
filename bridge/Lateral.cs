using System;
using System.Drawing;
using System.IO;
using System.Windows.Forms;
using NAudio.CoreAudioApi;

public sealed partial class GZOverlay {
    bool lateral, f5;
    int linha, pagina;
    readonly uint[] teclas={38,40,37,39,13,8,27};
    readonly string[][] itens={
        new[]{"Áudio do jogo","Cronômetro","Contador manual","Aparência do HUD","Painel completo","Fechar"},
        new[]{"Volume do jogo","Silenciar","Voltar"},
        new[]{"Iniciar / pausar","Marcar tempo","Zerar tempo","Voltar"},
        new[]{"Adicionar","Subtrair","Zerar contador","Voltar"},
        new[]{"Exibir HUD","Modo compacto","Mudar canto","Opacidade","Voltar"}
    };
    int volume=-1;
    bool mudo;
    DateTime proximoAudio;
    static int Limitar(int valor) { return Math.Max(0,Math.Min(100,valor)); }
    void Audio(int passo,bool alternar) {
        volume=-1;
        proximoAudio=DateTime.UtcNow.AddSeconds(2);
        if(jogo==null || jogo.HasExited) return;
        try {
            using(var enumerador=new MMDeviceEnumerator())
            using(var saida=enumerador.GetDefaultAudioEndpoint(DataFlow.Render,Role.Multimedia)) {
                var sessoes=saida.AudioSessionManager.Sessions;
                for(int i=0;i<sessoes.Count;i++) using(var s=sessoes[i]) {
                    if(s.GetProcessID!=jogo.Id || s.IsSystemSoundsSession || jogo.HasExited) continue;
                    var a=s.SimpleAudioVolume;
                    if(a==null) continue;
                    if(passo!=0) a.Volume=Limitar((int)Math.Round(a.Volume*100)+passo)/100f;
                    if(alternar) a.Mute=!a.Mute;
                    volume=(int)Math.Round(a.Volume*100); mudo=a.Mute;
                    return;
                }
            }
        } catch(Exception e) { Console.Error.WriteLine("Mixer: "+e.GetType().Name); }
    }
    void RegistrarF5() {
        if(!f5) f5=RegisterHotKey(Handle,200,0x4000,0x74);
    }
    void SairLateral() {
        if(!lateral) return;
        for(int i=0;i<teclas.Length;i++) UnregisterHotKey(Handle,201+i);
        lateral=false;
        titulo.Visible=tempo.Visible=info.Visible=true;
        Invalidate();
    }
    void SoltarTeclas() {
        SairLateral();
        if(f5) UnregisterHotKey(Handle,200);
        f5=false;
    }
    void AbrirLateral() {
        for(int i=0;i<teclas.Length;i++) {
            if(RegisterHotKey(Handle,201+i,0x4000,teclas[i])) continue;
            for(int j=0;j<i;j++) UnregisterHotKey(Handle,201+j);
            Console.Error.WriteLine("Atalho indisponivel: "+teclas[i]); return;
        }
        lateral=true; pagina=linha=0;
        titulo.Visible=tempo.Visible=info.Visible=false;
        Invalidate();
    }
    void Navegar(int id) {
        if(id==200) { if(lateral) SairLateral(); else AbrirLateral(); return; }
        if(!lateral || id<201 || id>207) return;
        int n=itens[pagina].Length;
        if(id==201 || id==202) { linha=(linha+n+(id==201?-1:1))%n; return; }
        if(id==207) { SairLateral(); return; }
        bool ajustar=id==203 || id==204;
        if(ajustar && pagina==1 && linha==0) { Audio(id==203?-5:5,false); return; }
        if(ajustar) return;
        if(id==206 || linha==n-1) {
            if(pagina==0) SairLateral();
            else { linha=pagina-1; pagina=0; }
            return;
        }
        switch(pagina) {
            case 0:
                if(linha==4) { SairLateral(); Acao(99); }
                else { pagina=linha+1; linha=0; if(pagina==1) Audio(0,false); }
                break;
            case 1: if(linha==1) Audio(0,true); break;
            case 2: Acao(101+linha); break;
            case 3: if(linha==1) contador=Math.Max(0,contador-1); else Acao(linha==0?98:97); break;
            case 4: Acao(new[]{100,105,104,96}[linha]); break;
        }
    }
    string Valor(int i) {
        if(pagina==0) return i==1?Texto(relogio.Elapsed):i==2?contador.ToString():i<5?"›":"";
        if(i==itens[pagina].Length-1) return "‹";
        if(pagina==1) return volume<0?"Indisponível":i==0?"‹  "+volume+"%  ›":mudo?"Sim":"Não";
        if(pagina==2) return i==0?(relogio.IsRunning?"Em curso":"Pausado"):i==1?Texto(relogio.Elapsed):"";
        if(pagina==3) return i==0?"+1":i==1?"−1":"";
        return new[]{aberto?"Sim":"Não",compacto?"Sim":"Não",new[]{"Sup. esq.","Sup. dir.","Inf. dir.","Inf. esq."}[canto],Math.Round(Opacity*100)+"%"}[i];
    }
    protected override void OnPaint(PaintEventArgs e) {
        base.OnPaint(e);
        if(!lateral) return;
        var g=e.Graphics;
        int w=ClientSize.Width;
        using(var destaque=new SolidBrush(Color.FromArgb(250,174,72)))
        using(var faixa=new SolidBrush(Color.FromArgb(31,41,48)))
        using(var fonte=new Font("Segoe UI",10))
        using(var negrito=new Font("Segoe UI",10,FontStyle.Bold))
        using(var grande=new Font("Segoe UI",17,FontStyle.Bold)) {
            g.FillRectangle(destaque,0,0,w,4);
            g.DrawString("GZ   /   SESSÃO",grande,Brushes.White,13,11);
            g.FillRectangle(faixa,0,55,w,33);
            g.DrawString(pagina==0?"MENU PRINCIPAL":itens[0][pagina-1].ToUpperInvariant(),negrito,destaque,13,61);
            string[] lista=itens[pagina];
            g.DrawString((linha+1)+" / "+lista.Length,fonte,Brushes.White,w-64,61);
            for(int i=0;i<lista.Length;i++) {
                int y=88+i*35;
                if(i==linha) g.FillRectangle(destaque,0,y,w,35);
                var cor=i==linha?Brushes.Black:Brushes.White;
                g.DrawString(lista[i],fonte,cor,13,y+7);
                string v=Valor(i);
                g.DrawString(v,negrito,cor,w-15-g.MeasureString(v,negrito).Width,y+7);
            }
            int rodape=88+lista.Length*35;
            g.FillRectangle(faixa,0,rodape,w,68);
            string dica=pagina==1?"← →  Volume do aplicativo":pagina==2?marca:pagina==3?"Contagem manual: "+contador:gravacao;
            g.DrawString(dica,fonte,Brushes.White,13,rodape+6);
            g.DrawString("↑ ↓  Navegar    Enter  Selecionar    F5  Fechar",fonte,destaque,13,rodape+33);
        }
    }
    static void TestarLateral(GZOverlay f) {
        f.RegistrarF5();
        if(!f.f5) throw new Exception("F5 indisponivel");
        f.Navegar(200);
        if(!f.lateral) throw new Exception("Teclas indisponiveis");
        if(f.jogo!=null) {
            f.Audio(0,false);
            Console.WriteLine("Mixer do jogo: "+(f.volume<0?"indisponivel":"detectado"));
        }
        f.LerGravacao();
        f.ClientSize=new Size(356,366);
        using(var b=new Bitmap(356,366)) {
            using(var g=Graphics.FromImage(b)) {
                g.Clear(f.BackColor);
                f.OnPaint(new PaintEventArgs(g,f.ClientRectangle));
            }
            b.Save(Path.Combine(Path.GetTempPath(),"gzmm-menu-render.png"),System.Drawing.Imaging.ImageFormat.Png);
        }
        f.Navegar(201); if(f.linha!=5) throw new Exception();
        f.Navegar(202); f.Navegar(202); f.Navegar(202); f.Navegar(205); f.Navegar(205);
        if(f.contador!=1 || f.pagina!=3) throw new Exception();
        f.Navegar(202); f.Navegar(205); f.Navegar(205); f.Navegar(206);
        if(f.contador!=0 || f.pagina!=0 || Limitar(103)!=100 || Limitar(-1)!=0) throw new Exception();
        f.Navegar(207); f.SoltarTeclas();
        Console.WriteLine("OK: F5, navegacao, contador e limites do mixer");
    }
}
