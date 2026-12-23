# Steam Next — Redesign moderno da interface Steam

![Marca Steam Next em um banner azul com crédito ao Millennium](docs/assets/banner.svg)

[![Steam Next v1.9.3 para Windows 10 e 11 com Millennium 3.6.3 ou posterior da série 3.x](docs/assets/badges.svg)](https://github.com/subzerogameroficial/Steam-Next/releases/latest)

[Baixar última versão](https://github.com/subzerogameroficial/Steam-Next/releases/latest) · [Instalação](#instalação) · [Site oficial do projeto](https://subzerogameroficial.github.io/Steam-Next/pt-br/) · [Perguntas frequentes](#perguntas-frequentes) · [English](README.md)

**Steam Next é um tema de código aberto para o cliente Steam no Windows, desenvolvido com o Millennium.** Ele moderniza a Biblioteca, as páginas dos jogos, a navegação, os downloads e as conversas dentro do cliente que você já usa. O tema é gratuito e distribuído sob a [licença MIT](LICENSE).

## Antes e depois da biblioteca Steam

| Antes · Steam padrão | Depois · Steam Next |
| --- | --- |
| ![Biblioteca padrão da Steam no Windows com lista de jogos à esquerda, novidades e prateleiras à direita](docs/assets/steam-library-default-before.webp) | ![Biblioteca Steam Next com banner cinematográfico, atalhos, cartões de conquistas e jogos recentes](docs/assets/steam-next-library-redesign.webp) |
| A lista de jogos e a busca ficam à esquerda. Novidades e prateleiras ocupam a área principal. | A navegação agrupa os atalhos da biblioteca. O destaque reúne informações do jogo e ações como Jogar e Detalhes. |

*As duas capturas foram feitas no cliente Windows. A primeira oculta dados da conta e conteúdo da biblioteca pessoal. A segunda usa artes originais e dados de demonstração.*

## O que muda com o tema Steam Next

Além das cores e barras que costumam mudar nas skins da Steam, o Steam Next reorganiza os atalhos, as páginas de jogos e os painéis sociais com os controles que a Steam já fornece.

| Área | Steam Next |
| --- | --- |
| Biblioteca Steam | Jogos em destaque, sessões recentes, capas redimensionáveis, busca, filtros, favoritos, coleções e acesso à biblioteca clássica |
| Páginas dos jogos | Arte integrada, cartões de atividade e painéis responsivos para conquistas, DLCs e amigos |
| Navegação do cliente | Cabeçalho e rodapé unificados, busca na Loja e biblioteca, menus contextuais compatíveis e bandeja compacta |
| Downloads | Gráfico e fila redesenhados com métricas fornecidas pela Steam |
| Amigos e Chat | Filtros de presença, Modern Chat, Bubble Chat e perfis independentes para conversas e grupos no Chat Studio |
| Personalização | Biblioteca moderna, Modo cinematográfico, Modo compacto e Preto OLED, com ajustes de cores, densidade e animações |

Os controles e dados disponíveis variam de acordo com a versão do cliente, a conta e o jogo. [Guia do Chat 4.0](docs/CHAT-4.0.md) · [Histórico de versões](CHANGELOG.md)

## Requisitos do Windows e do Millennium

- Steam desktop no Windows 10 a partir da compilação 17763, ou no Windows 11.
- Millennium **3.6.3 ou posterior da série 3.x**, instalado no cliente Steam.
- Permissão para alterar os arquivos do tema na pasta da Steam. O Setup usa o .NET Framework incluído no Windows.

As atualizações do cliente podem mudar as partes da interface disponíveis ao Millennium.

## Instalação

1. Baixe e execute **SteamNext-Setup.exe**. O **SteamNext.zip** também funciona offline se o Millennium já estiver inicializado. [Última versão e checksums](https://github.com/subzerogameroficial/Steam-Next/releases/latest)
2. Confira a pasta que contém **steam.exe**. Com o Millennium compatível, o Setup oferece **Instalar tema** ou **Atualizar tema**.
3. Se faltar o Millennium, escolha **Millennium + tema**. Autorize o download verificado, confira a mesma pasta no assistente oficial e clique em **Install** e **Finish**. Mantenha o Setup aberto enquanto a Steam inicia. Salve seu progresso e autorize o fechamento da Steam quando solicitado.
4. Reabra a Steam e entre em **Biblioteca → Início**. Se necessário, selecione **Steam Next** em **Millennium → Temas**.

![Instalador Steam Next para Windows com Steam e Millennium 3.6.3 detectados, pronto para instalar](docs/assets/steam-next-windows-setup.png)

O instalador está sem assinatura Authenticode. O arquivo **SHA256SUMS.txt** da versão permite conferir o SHA-256 antes de executá-lo. [Guia do Setup 2.0](docs/SETUP-2.0.md)

### Atualizar, restaurar e desinstalar

Abra **Steam Next** no menu Iniciar e clique em **Verificar atualizações**. O Setup consulta as versões no GitHub e valida o pacote e seus arquivos. Para atualizar o próprio gerenciador, baixe o EXE atual.

Use **Usar Steam padrão** para restaurar a aparência original. **Desinstalar** remove o tema. Quando houver um ponto de restauração, **Mais ações → Restaurar backup** volta ao estado salvo. Seus jogos e o Millennium permanecem instalados.

## Perguntas frequentes

### Preciso abrir outro launcher para usar o Steam Next?

Continue abrindo a Steam pelo atalho de sempre. O Millennium aplica o Steam Next dentro do cliente original, que continua gerenciando a biblioteca, a Loja, os downloads, os amigos e o chat.

### O instalador já inclui o Millennium?

O Setup baixa o [instalador oficial do Millennium](https://docs.steambrew.app/users/getting-started/installation) com sua autorização. O assistente pede confirmação e o Setup continua após validar a instalação. Se a inicialização demorar mais de 30 segundos, abra a Steam e escolha **Mais ações → Detectar novamente**.

### O tema escuro tem um modo totalmente preto?

Sim. Escolha **Preto OLED** em **Configurações → Aparência**. Amigos e Chat acompanham o modo de visualização, com prioridade para os ajustes que você definiu no Chat Studio.

### A Steam ainda mostra a biblioteca antiga. Como volto ao tema?

Confira se **Steam Next** está selecionado em **Millennium → Temas** e se a **Lista tradicional** está ativa. **Ctrl+Alt+N** alterna a interface personalizada. Use **Ctrl+K** para abrir a busca da biblioteca.

### Como troco o idioma da Steam?

No Steam Next, abra **Configurações → Sistema → Idioma da Steam**. O atalho abre o seletor original do cliente, com português do Brasil e os demais idiomas suportados pela Steam.

### E se o Setup não encontrar a Steam?

Escolha a pasta que contém **steam.exe**. Se o Setup pedir para fechar o cliente, saia dos jogos em execução e encerre a Steam pela bandeja antes de tentar de novo. [Solução de problemas do Setup](docs/SETUP-2.0.md)

## Como contribuir com o Steam Next

O [guia para contribuidores](CONTRIBUTING.md) explica como compilar e testar o tema. O projeto recebe relatos de compatibilidade, traduções, correções de acessibilidade e melhorias nos componentes nativos. Ao relatar um erro, inclua as versões do Windows, Steam, Millennium e Steam Next e os passos para reproduzir. Oculte dados da conta e mensagens privadas das capturas. [GitHub Issues](https://github.com/subzerogameroficial/Steam-Next/issues)

O roadmap inclui ampliar a compatibilidade com Steam e Millennium, melhorar traduções e tornar os testes visuais reproduzíveis. [Histórico de versões](CHANGELOG.md) · [Licenças das dependências](THIRD-PARTY-NOTICES.md)

O Steam Next é um projeto comunitário independente e sem associação com a Valve. Steam e suas marcas pertencem aos respectivos titulares. Obrigado aos contribuidores do Steam Client Homebrew pelo [Millennium](https://github.com/SteamClientHomebrew/Millennium). [Licença MIT](LICENSE)
