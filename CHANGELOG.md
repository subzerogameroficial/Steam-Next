# Changelog

## 1.9.6

- Replace divider lines with spacing across native and custom menus, including nested chat and game actions. Allow wrapped commands to grow.
- Add icons for Steam, View, Friends, Games, Help, social actions and library options. Keep existing game art and selection indicators.
- Reserve a second line for the current game in chat tabs so it clears the active tab underline.

## 1.9.5

- Show Steam's native Back and Forward controls in the header only while the Store is selected.
- Keep the Steam Next menu open across its native submenu windows and close both when the pointer leaves.
- Remove the double divider above Properties and add icons for Add to and Manage in the game menu.

## 1.9.4

- Restored live friend counts and download controls on the updated Steam client.
- Added hover navigation to the Steam Next menu and filled in missing store, library, community and account icons.
- Kept the library Play button and selected navigation icon on the configured accent while retaining artwork colors for highlights.
- Refined the native device picker, restored round friend portraits and the Friends shortcut on game pages.
- Reduced repeated work during library updates and cached menu icons.

## 1.9.3

- Restored the Steam Next header on Millennium 3.8 and kept navigation available when the native logo changes.
- Aligned the device selector with Play, Cancel and Stop. Restyled the native launch status and recommendation controls, including narrow layouts.
- Setup 2.1.0 recognizes compatible Millennium installations. On a clean system it can download the official Windows installer after confirmation, verify its pinned SHA-256 and resume theme setup after the official wizard finishes and Steam initializes.
- Fixed the Steam folder field border, advanced panel divider and safe mode option states. Added checks for repainting, user consent, integrity and initialization.

## 1.9.2

- The Compact Mode carousel keeps game actions and navigation arrows accessible when the banner needs more room for its content.
- Friends and Chat follow the Steam Next palette and density. OLED Black uses black backgrounds, and existing Chat Studio customizations take precedence.
- Steam Next settings display the appearance modes in Brazilian Portuguese and link to Steam’s native client language selector.

## 1.9.1

- Modern Chat aligns your messages and avatar to the right and received messages to the left, preserving the existing typography, timestamps, and flat message rows.

## 1.9.0

- Chat 4.0 rebuilds the presentation of private and group messages with aligned text and avatars in Modern Chat, and individual, content-sized bubbles in Bubble Chat.
- Chat Studio adds persistent presets, independent private and group profiles, and controls for typography, density, timestamps, avatars, and bubble colors.
- The chat uses Steam’s message groups, composer, and actions. It retains the visible message when changing the layout and derives supplemental timestamps from native message metadata.
- **Steam Next Setup 2.0.1** fixes duplicated text, black bands, and stray edges when the installer repaint occurs on Windows.

## 1.8.1

- Steam Next opens native main-menu submenus beside their parent, with screen-edge fitting.
- **Steam Next Setup 2.0** adds a dark navy interface, a fixed-size custom window, compatibility and integrity indicators, and expandable preferences.
- The Windows manager can repair recognized installations, switch appearances, restore a local checkpoint, and opt into verified automatic updates while Steam is closed.

## 1.8.0

- First public distribution of Steam Next, with English and Brazilian Portuguese documentation.
- Graphical Windows setup with Steam and Millennium detection, previous-theme restoration, transaction rollback and SHA-256 verification.
- GitHub Releases update checks, opt-in sign-in notifications and automated distribution builds.

Earlier implementation milestones are listed below in Brazilian Portuguese.

## 1.7.0

- Game Page 4.0 com arte integrada, navegação secundária com ícones, feed em cartões e um layout de duas colunas que acompanha o carregamento nativo.
- Notícias, conquistas, capturas, DLCs, amigos, cartas, avaliações e notas ganharam tratamentos internos próprios. Os controles e destinos são os da Steam.

## 1.6.4

- O menu da Steam na bandeja do Windows ganhou linhas mais compactas, ícones para os atalhos e grupos separados por espaço. Os jogos recentes usam os ícones disponíveis no cliente.

## 1.6.3

- O menu Steam Next mantém a tipografia, os ícones e o espaçamento ao alternar rapidamente com Loja e Biblioteca ou abrir um submenu nativo.

## 1.6.2

- Os menus sociais e seus submenus usam espaço para separar grupos de opções, sem as linhas cinza da Steam.

## 1.6.1

- Menus da Biblioteca, do perfil e do chat ajustam o conteúdo à janela nativa. Os rótulos longos podem quebrar linha e os separadores respeitam a largura interna.
- O painel do sino exibe os avisos nativos em cartões, com data, destaque para não lidos e acesso a **Ver todas**.

## 1.6.0

- O menu do Steam Next e a pesquisa ficam acima da Loja. Os menus de navegação e de Adicionar jogo usam a paleta do tema.
- O Universal Menu System aplica a mesma superfície, tipografia e estados aos menus próprios e aos popups nativos reconhecidos pelo Millennium. Configurações, filtros e ordenação compartilham o seletor navegável pelo teclado.
- Os seletores de filtro e ordenação da biblioteca ganharam menus navegáveis pelo teclado. A lista tradicional ganhou um botão de volta acima dos jogos.
- A barra lateral mantém seu espaçamento superior com uma única marca Steam Next no cabeçalho principal.
- O cabeçalho de Amigos recebeu espaço para Adicionar amigo e para dispensar a dica de acesso rápido. Os controles do compositor ficaram alinhados, com um ícone de microfone que acompanha o estado nativo da voz.

## 1.5.0

- Steam Next Social 3.0 adiciona pesquisa por amigo, apelido, jogo, grupo e canal, seis filtros de presença e favoritos e ações rápidas na lista.
- Conversas privadas ganham um cabeçalho com o perfil do participante, uma apresentação para históricos vazios e os modos Modern Chat e Bubble Chat.
- Grupos ganham painéis responsivos de canais e membros. As seções de texto e voz podem ser recolhidas individualmente.
- O compositor, o seletor de emoticons e adesivos e os menus de anexos usam a paleta social grafite. O modo de conversa fica salvo entre as janelas.

## 1.4.0

- Cabeçalho unificado com marca Steam Next, abas nativas com ícones, avatar da conta e pesquisa da biblioteca e da Loja. Os menus tradicionais e o histórico ficam no logotipo.
- Rodapé com menu Adicionar jogo, central de transferências locais, progresso, velocidade, tempo restante e controles de fila. Amigos e Chat têm acessos separados e contagens fornecidas pela Steam.
- Interface do Launcher reúne os controles independentes das duas barras, incluindo restauração, alturas, modo compacto, opacidade, desfoque e movimento.

## 1.3.1

- Cartões e barras da página do jogo usam o mesmo grafite da Biblioteca. As superfícies acompanham as cores configuradas no tema.

## 1.3.0

- Página do jogo reconstruída em torno da arte oficial, do nome, do logo e de uma barra de ações com métricas.
- Notícias, capturas, DLC, atividade e comunidade na coluna principal. Amigos, conquistas, análises, notas e atalhos na coluna lateral.
- Cartões, progresso, botões e menus da biblioteca recebem o estilo da nova página. Os comandos continuam nos componentes da Steam.

## 1.2.0

- Página do jogo com arte enquadrada por inteiro, largura máxima e painéis para atividade, notícias e informações do jogo.
- Barra inferior acompanha o fundo escolhido no tema.
- Engrenagens com dimensões fixas no menu lateral e no painel de ações do jogo.
- O destino **Biblioteca → Coleções** abre a visualização moderna enquanto a seção está habilitada.

## 1.1.0

- Remoção da faixa vazia abaixo do cabeçalho na Biblioteca e em Downloads. Pesquisa centralizada na altura da barra de navegação.
- Downloads com gráfico e métricas em um painel responsivo e fila em cartões com largura máxima.
- **Desinstalar** no menu da capa dos jogos instalados. A confirmação é da Steam.
- Símbolo nativo da Steam sem moldura e assinatura **Library** na barra lateral.

## 1.0.0 · 29 de novembro de 2026

- Primeira distribuição para Steam desktop e Millennium 3.6.3. Biblioteca inicial com artes locais, destaque selecionável, estatísticas, jogos recentes e grade virtualizada.
- Pesquisa, filtros, coleções pessoais, navegação por teclado e menu contextual. Barra lateral redimensionável, acesso à lista tradicional e navegação na página individual do jogo.
- Quatro presets e seis categorias no Steam Next Settings. Preferências locais, importação, exportação e restauração da interface.
- Cor extraída da arte, contraste automático do botão, controles de custo visual e suporte a movimento reduzido.
- Estilos para a página do jogo, downloads, amigos, chat e avisos desktop. As ações e os dados de operação pertencem ao cliente Steam.
- Instalador e desinstalador PowerShell com verificação de integridade, troca preparada de diretórios e recuperação do tema anterior.
