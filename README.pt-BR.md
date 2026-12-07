# Steam Next

![Banner do Steam Next](docs/assets/banner.svg)

[![Versão 1.9.0 · Windows 10 e 11 · Millennium 3.6.3+](docs/assets/badges.svg)](../../releases/latest)

[English](README.md) · [Download](../../releases/latest) · [Histórico](CHANGELOG.md) · [Como contribuir](CONTRIBUTING.md)

O Steam Next moderniza a interface desktop da Steam com o Millennium. A biblioteca, as páginas dos jogos, os downloads e os recursos sociais continuam dentro do cliente.

![Biblioteca Steam Next no cliente Windows com arte original de demonstração](docs/assets/library.png)

*Captura feita no cliente Windows em execução. Os dados da conta e as artes dos jogos foram substituídos por conteúdo original de demonstração para esta imagem.*

## Funcionalidades

| Interface padrão | Steam Next |
| --- | --- |
| Início e prateleiras da biblioteca | Banner cinematográfico, jogos recentes, capas redimensionáveis, filtros inteligentes e volta à biblioteca clássica |
| Página individual | Game Page 4.0 com arte integrada, feed em cartões e painéis responsivos |
| Barras e menus do Windows | Cabeçalho e rodapé unificados, busca na biblioteca e na Loja, menus nativos conhecidos e bandeja compacta |
| Downloads | Nova apresentação para gráfico, fila e métricas fornecidas pela Steam |
| Amigos, grupos e conversas | Filtros de presença, Modern Chat e Bubble Chat redesenhados e Chat Studio com perfis para conversas privadas e grupos |
| Personalização | Modern Library, Cinematic Mode, Compact Mode e OLED Black, além de cores, densidade, animações e desempenho |

A Steam fornece os dados, as artes e as ações. Os campos e controles disponíveis variam conforme o cliente, a conta e o jogo.

## Requisitos e instalação

Use Windows 10 a partir da compilação 17763, ou Windows 11, com o cliente Steam. O tema requer Millennium 3.6.3 ou posterior da série 3.x. A verificação local usou a Steam build **1794536281** e o Millennium **3.6.3**.

1. Instale o Millennium pela distribuição oficial e abra a Steam uma vez. [Instalação oficial do Millennium](https://docs.steambrew.app/users/getting-started/installation)
2. Baixe **SteamNext-Setup.exe**. O **SteamNext.zip** também contém o instalador e o pacote offline. [Versões no GitHub](../../releases/latest)
3. Confirme a pasta da Steam e clique em **Instalar tema**. O instalador pede autorização antes de fechar o cliente.
4. Reabra a Steam e acesse **Biblioteca → Início**.

O instalador está sem assinatura Authenticode. Os hashes dos arquivos da release ficam em **SHA256SUMS.txt**.

## Atualizar, restaurar e desinstalar

Abra **Steam Next** pelo menu Iniciar e selecione **Verificar atualizações**. O gerenciador consulta o GitHub Releases, pede sua aprovação antes de baixar e instalar, valida o SHA-256 do ZIP e verifica os arquivos do tema. Uma falha durante a instalação restaura a versão e a configuração anteriores. Notificações ao entrar no Windows e atualizações automáticas são opcionais. Baixe o EXE atual para atualizar o próprio gerenciador.

**Usar Steam padrão** restaura a aparência padrão e mantém o pacote instalado. **Desinstalar** remove o Steam Next e restaura a aparência padrão. Use **Mais ações → Restaurar backup** para voltar ao ponto de restauração quando disponível. [Guia do Setup 2.0](docs/SETUP-2.0.md)

## Configurações e atalhos

Abra **Steam Next Settings** na biblioteca para ajustar aparência, layout, barras, densidade, desempenho e animações. Os controles de **Sistema** permitem exportar e importar as preferências em JSON e restaurar padrões. **Ctrl+K** abre a busca. **Ctrl+Alt+N** alterna a personalização enquanto o tema estiver selecionado no Millennium.

Na lista de amigos ou no cabeçalho da conversa, abra **Aparência do chat → Chat Studio 4.0** para configurar o modelo, a tipografia e a densidade. [Guia do Chat 4.0](docs/CHAT-4.0.md)

## Solução de problemas

- **Pasta incorreta.** Selecione a pasta que contém **steam.exe**.
- **Millennium ausente.** Confira a versão, use o instalador oficial e abra a Steam uma vez.
- **Steam ou jogo em execução.** Feche o jogo e saia da Steam pela bandeja antes de repetir a instalação.
- **Tema invisível.** Confira o tema selecionado no Millennium, a opção de personalização e o modo de biblioteca clássica.
- **Arquivos modificados.** Guarde suas alterações separadamente antes de atualizar ou desinstalar.
- **Problema após atualização da Steam.** Volte à aparência padrão e informe as versões da Steam, do Millennium e a área afetada.

## Roadmap, contribuição e créditos

Os próximos passos incluem ampliar a matriz de compatibilidade, adicionar traduções e automatizar verificações de interface. [Histórico de versões](CHANGELOG.md) · [Guia de contribuição](CONTRIBUTING.md) · [Licenças das dependências](THIRD-PARTY-NOTICES.md)

O Steam Next é um projeto comunitário não oficial, sem associação com a Valve. Steam e suas marcas pertencem a seus respectivos titulares. O tema é possível graças aos contribuidores do Steam Client Homebrew. [Millennium](https://github.com/SteamClientHomebrew/Millennium) · [Licença MIT](LICENSE)
