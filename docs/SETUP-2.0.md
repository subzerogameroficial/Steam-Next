# Steam Next Setup 2.0

O gerenciador Windows tem versão **2.0.1**. O pacote **1.9.2** inclui o tema atualizado. A interface está em português brasileiro.

![Steam Next Setup no Windows com uma pasta de teste, Millennium detectado e o botão Instalar tema](assets/steam-next-windows-setup.png)

A versão 2.0.1 corrige a duplicação de texto, as faixas pretas e os resíduos nas bordas ao redesenhar as opções. A correção foi conferida na janela visível do instalador no Windows 11.

A janela principal ajusta suas dimensões à área de trabalho na abertura e mantém esse tamanho durante o uso. Arraste a barra de título para mover a janela. Os controles **Minimizar** e **Fechar** ficam disponíveis. **Maximizar** aparece desativado. Em telas menores, role a área de conteúdo para acessar as opções avançadas.

## Instalar e gerenciar

1. Execute `SteamNext-Setup.exe`. Se estiver usando `SteamNext.zip`, extraia o arquivo primeiro.
2. Confira a pasta sugerida. O Setup procura a instalação registrada pelo Windows e também verifica caminhos comuns em discos fixos. Use **Procurar…** caso tenha instalado em outro local.
3. Instale o Millennium pelo link oficial exibido no Setup caso esteja ausente. Abra a Steam uma vez para criar a configuração. O Setup aceita Millennium **3.6.3 ou posterior da série 3.x** e verifica a estrutura da instalação antes de habilitar a instalação do tema. [Instalação oficial do Millennium](https://docs.steambrew.app/users/getting-started/installation)
4. Escolha **Instalar tema**. Se a Steam estiver aberta, o Setup solicita autorização antes de pedir o encerramento normal do cliente. Reabra a Steam após a confirmação.
5. Abra o atalho **Steam Next** no menu Iniciar. A ação principal acompanha o estado do tema e a disponibilidade de um pacote mais recente.

| Ação | Resultado |
| --- | --- |
| **Verificar atualizações** | Consulta a versão estável no GitHub, mostra as notas e oferece o download mediante confirmação. |
| **Reparar tema** | Repõe arquivos ausentes ou danificados de uma instalação identificável do Steam Next. |
| **Usar Steam padrão** | Seleciona a aparência padrão. **Ativar Steam Next** volta ao tema instalado. |
| **Mais ações → Restaurar backup** | Recupera o pacote anterior e a aparência ativa registrada no backup. |
| **Desinstalar** | Remove os arquivos do tema e o registro do gerenciador no Windows. Oferece a opção de conservar as preferências e o backup do gerenciador. |

As preferências persistem por usuário. A verificação no início do Windows e a atualização automática têm controles separados. A automação precisa de autorização ao ser ativada, instala somente uma atualização estável e verificada com a Steam fechada e preserva o tema ativo. O modo seguro suspende essa automação e aplica pacotes sem ativá-los. O atalho de configurações abre a página do Millennium. Para as preferências próprias do tema, use **Configurações** na biblioteca personalizada. [Protocolo oficial do Millennium](https://docs.steambrew.app/users/guides/millennium-protocol)

## Stack e integridade

- **C# e Windows Forms sobre .NET Framework.** O EXE usa os componentes disponíveis no Windows 10 e 11. Os controles nativos mantêm navegação por teclado, seleção de pastas e interação com leitores de tela. O desenho de cards, botões, toggles e ícones usa GDI+. O gerenciador mantém as integrações Windows do instalador anterior e roda sem Node.js, Git ou PowerShell na máquina do usuário.
- **Atualizações.** O gerenciador usa a API pública do GitHub Releases, restringe a origem do pacote e valida o SHA-256 informado pelo GitHub, a versão e os hashes dos arquivos internos. O cliente baixa o ZIP apenas para aplicar o tema. Atualizações do próprio gerenciador são distribuídas como um novo EXE. [GitHub REST Releases](https://docs.github.com/en/rest/releases/releases)
- **Recuperação.** O instalador prepara e confere os arquivos antes de substituir a pasta do tema. Um journal local permite desfazer uma transação interrompida. Com o backup manual ativado, o gerenciador conserva um ponto de restauração em `millennium/config/steam-next.rollback.json`. A restauração recupera o tema e a seleção da aparência, preservando alterações posteriores nas demais chaves do Millennium. O log opcional registra somente operações e tipos de erro no perfil local do Windows.

## Compilar no Windows

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd test
./scripts/build-installer.ps1 -CaptureUi
```

O script compila a interface, valida o pacote, executa os testes de manutenção e gera `dist/SteamNext-Setup.exe`, `dist/SteamNext.zip` e `dist/SHA256SUMS.txt`. `-CaptureUi` gera também quatro PNGs em `dist/capturas/`. O CI existente chama o mesmo script. Para gerar o ZIP de código a partir de uma tag, execute em um checkout que corresponda à tag oficial do tema e passe `-SourceRef vX.Y.Z`.

Use `-OutputDirectory dist/setup-2.0.1 -VersionedInstaller` para gerar o EXE com a versão no nome e manter builds anteriores separados.

## Validação e limites

- O EXE iniciou no Windows 11. A interface foi verificada em janelas de 1184 × 850 e 920 × 672. Os testes acionam os botões personalizados de minimizar e fechar, abrem e recolhem as opções avançadas e confirmam que o Windows rejeita comandos de maximização e redimensionamento. As capturas mostram os controles reais com pastas de teste. Windows 10, resoluções físicas de 1440p e 4K e escalas diferentes de DPI ainda precisam de validação em suas respectivas máquinas.
- Os testes isolados cobrem pasta personalizada, Millennium ausente, incompatível, desinicializado e compatível, instalação offline, reinstalação, atualização, reparo de arquivos ausentes, rollback, falha de permissão durante a transação, preservação do tema anterior, desinstalação e rejeição de downloads com hash ou versão inválidos. A validação online baixou e conferiu a release pública v1.8.0. As operações que alteram arquivos foram validadas em pastas temporárias. O fechamento da sessão real da Steam e a execução ao iniciar o Windows não foram exercitados nessa sessão.
- O EXE local não possui assinatura Authenticode. O Millennium é obtido apenas pelo navegador na distribuição oficial. A presença dele é avaliada pela estrutura e pelos metadados locais da versão. A desinstalação opcional apaga as preferências do gerenciador e seu backup. As preferências do tema armazenadas no cliente podem ser restauradas pelo próprio Steam Next, antes de desinstalar.
