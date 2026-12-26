# Aurora em partida solo • 26/12/2026

**[Aurora GZ 1.0](RELEASE-1.0.md)** · 626 textos, correção do travamento e mecânicas integradas. Projeto em manutenção. Planos e resultados anteriores ficam como histórico.

O jogador confirmou em partida a persistência de itens, qualidade e pontos após salvar e reabrir, a entrega no armazém da base, a criação em quantidade, as formações, os grupos e os demais controles herdados.

## Atualização após integração com Claude

A versão instalada confere com o SHA-256 410F3E6F…77CF291C registrado em [Mecânicas](MECANICAS-STATUS.md). Mantida sem substituição. A tradução tem 626 entradas verificadas em árvore limpa. A segunda queda às 16h21min24s repetiu a assinatura de 16h15min42s. Claude reproduziu o bloqueio de WM_PAINT em janela isolada e corrigiu o filtro. A sessão posterior de 2h38 terminou sem queda segundo o registro do Claude.

Jogador e inventário tiveram leitura de saúde e entregas registradas. Veículos exibiu categorias em português. O jogador relatou criação de grupos em partida. A contagem para missões específicas não foi medida.

## Para o Claude

A versão anterior abriu pelo F5. Jogador e inventário mostrou o personagem e F3 ocultou o HUD. O INI salvo depois da queda contém HideHud=0. Veículos e Máquinas abriram em teste anterior. Ainda falta comprovar os efeitos em cada página. Não contabilizar abertura como teste funcional.

## Falha

CrashRpt registrou ocorrências às 15h51min59s, 16h04min46s e 16h15min42s (hora local). Para a última, o minidump registra 0xC0000005, operação de escrita no endereço zero, em GenerationZero_F.exe + 0x70058A. A sessão caiu durante o teste do HUD e da navegação. A sequência de teclas foi interrompida e a última tecla processada é desconhecida. O usuário também relatou queda jogando ou abrindo o menu. Não há evidência suficiente para responsabilizar F5, a DLL ou uma opção. Os dois registros anteriores não fornecem a mesma confirmação.

Preservado localmente em build/diag1615, fora do Git. Não publicar dumps. Para isolar, comparar sessões equivalentes em perfil de teste com o jogo original sem DLL, com configurações padrão e com as preferências atuais. Separar tempo ocioso, aberturas F5 e cada opção. Comparar módulo, deslocamento e tipo de acesso de cada nova ocorrência. A tradução não corrige a falha.

## Compilação e instalação

Executar node nativo/traduzir.cjs depois de node nativo/adaptar.cjs na árvore limpa adaptada uma vez, antes de compilar. Aplicadas 492 entradas do dicionário PT-BR, com verificação dos formatos e preservação de sufixos ##. Inclui controles, dicas, clima, categorias e variantes de veículos. Nomes próprios, identificadores técnicos e parte do catálogo de objetos e textos de colecionáveis permanecem no idioma de origem.

Release instalada com o jogo fechado. SHA-256 D00D68C932BCBBF553ADFD666296849E84F8A3535FF5F70964956ACFB791B945. Defender sem detecção. Assinatura do executável válida. DLL anterior e preferências copiadas para build/pre-ptbr. Nenhuma alteração direta de save.

