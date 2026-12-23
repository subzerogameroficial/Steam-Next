# Steam Next — Modern Steam UI Redesign & Client Overhaul

![Steam Next wordmark on a blue graphic banner with Millennium attribution](docs/assets/banner.svg)

[![Steam Next v1.9.3 for Windows 10 and 11 with Millennium 3.6.3 or later in the 3.x series](docs/assets/badges.svg)](https://github.com/subzerogameroficial/Steam-Next/releases/latest)

[Download the latest release](https://github.com/subzerogameroficial/Steam-Next/releases/latest) · [Install](#install) · [Project website](https://subzerogameroficial.github.io/Steam-Next/) · [FAQ](#faq) · [Português brasileiro](README.pt-BR.md)

**Steam Next is an open-source Steam theme for Windows, powered by Millennium.** It applies a modern Steam UI inside the original desktop client. Open Steam as usual to use the redesigned library, game pages, navigation, downloads, Friends, and Chat with your existing games and Steam account. Steam Next is free to use and released under the [MIT License](LICENSE).

## Before and after the Steam library redesign

| Before · Standard Steam | After · Steam Next |
| --- | --- |
| ![Stock Steam library on Windows with a text list, news strip, and horizontal game shelves](docs/assets/steam-library-default-before.webp) | ![Steam Next library with a cinematic game banner, shortcuts, achievement cards, and a recently played row](docs/assets/steam-next-library-redesign.webp) |
| Search and game list on the left, with news and shelves on the right. | Dedicated library navigation, game actions in the banner, and play history within reach. |

*Both images were captured in the Windows client. The first hides account details and private library content. The second uses original demonstration artwork and data.*

## What this Millennium Steam theme changes

Conventional Steam skins often focus on colors and window chrome. Steam Next also reorganizes the library, game pages, and social panels around the controls already provided by Steam.

| Area | Steam Next |
| --- | --- |
| Steam library | Featured games, recent sessions, resizable covers, search, filters, favorites, collections, and a shortcut to the classic library |
| Game pages | Integrated game artwork, activity cards, and responsive panels for achievements, add-ons, and friends |
| Client navigation | Unified header and footer, Steam and Library search, compact tray menu, and a consistent style for supported context menus |
| Downloads | Restyled graph and queue with live metrics from Steam |
| Friends and Chat | Presence filters, Modern and Bubble layouts, and separate Chat Studio profiles for private chats and groups |
| Steam customization | Modern, Cinematic, Compact, and OLED Black presets, with controls for density, color, and motion |

The available controls and data depend on the version of Steam, the account, and the game. [Chat Studio guide](docs/CHAT-4.0.md) · [Changelog](CHANGELOG.md)

## Windows and Millennium requirements

- Steam desktop on Windows 10 build 17763 or newer, or Windows 11.
- Millennium **3.6.3 or later in the 3.x series**, installed in the Steam client.
- Permission to change theme files in the selected Steam folder. Setup uses the .NET Framework included with Windows.

Steam client updates can change the parts of the interface available to Millennium.

## Install

1. Download and run **SteamNext-Setup.exe**. **SteamNext.zip** also works offline if Millennium is already initialized. [Latest release and checksums](https://github.com/subzerogameroficial/Steam-Next/releases/latest)
2. Confirm the folder containing **steam.exe**. Setup detects compatible Millennium installations and offers **Instalar tema** (Install theme) or **Atualizar tema** (Update theme).
3. If Millennium is missing, choose **Millennium + tema**. Approve the verified download, confirm the same Steam folder in the official wizard, then select **Install** and **Finish**. Keep Setup open while Steam initializes. Save your game and approve closing Steam when prompted.
4. Reopen Steam and open **Library → Home**. If needed, select **Steam Next** in **Millennium → Themes**.

![Steam Next Windows installer detecting the Steam folder and Millennium 3.6.3, ready to install the theme](docs/assets/steam-next-windows-setup.png)

Setup is unsigned. The release includes **SHA256SUMS.txt** so you can compare the SHA-256 checksum of the installer before running it. The Setup interface is in Brazilian Portuguese. [Windows Setup guide](docs/SETUP-2.0.md)

### Update, restore, or uninstall

Open **Steam Next** from the Windows Start menu and choose **Verificar atualizações** (Check for updates). Setup uses the release on GitHub and validates the downloaded archive and theme files. To update the manager itself, download the latest EXE.

Select **Usar Steam padrão** (Use Steam default) to return to the default appearance. Choose **Desinstalar** (Uninstall) to remove the theme. When a checkpoint is available, **Mais ações → Restaurar backup** restores it. Your games and Millennium remain installed.

## FAQ

### Does Steam Next replace the Steam launcher?

Open your existing Steam desktop app. Millennium applies Steam Next inside that app, while Steam handles your library, Store, downloads, friends list, and conversations.

### Does the Steam Next installer include Millennium?

Setup downloads the [official Millennium installer](https://docs.steambrew.app/users/getting-started/installation) only with your approval. The wizard requires confirmation. Setup resumes after checking the installation. If this takes longer than 30 seconds, start Steam and choose **Mais ações → Detectar novamente**.

### Is this a Steam dark theme? Does it have a true-black option?

Yes. Choose the **OLED Black** appearance mode for black surfaces. Friends and Chat follow the selected appearance mode, with explicit Chat Studio settings taking precedence.

### Why does Steam still show its standard library?

Open **Millennium → Themes** and make sure **Steam Next** is selected. In the Library, check whether **Classic library** is active. **Ctrl+Alt+N** toggles the redesigned interface. **Ctrl+K** opens the library search.

### What should I do if Setup cannot detect Steam?

Choose the folder containing **steam.exe**. If Setup asks you to close Steam, quit any running game and exit Steam from the Windows notification area before retrying. [Setup troubleshooting](docs/SETUP-2.0.md)

## Contribute to Steam Next

Start with the [contribution guide](CONTRIBUTING.md) to build and test the theme. Compatibility reports, translations, accessibility fixes, and improvements to native Steam surfaces are welcome. For a bug report, include your Windows, Steam, Millennium, and Steam Next versions and steps to reproduce it. Redact account details and private messages from screenshots. [GitHub Issues](https://github.com/subzerogameroficial/Steam-Next/issues)

The roadmap includes broader Steam and Millennium compatibility, more translations, and repeatable visual checks. [Changelog](CHANGELOG.md) · [Third-party notices](THIRD-PARTY-NOTICES.md)

Steam Next is an independent community project with no affiliation with Valve. Steam and the associated marks belong to their respective owners. Thanks to the Steam Client Homebrew contributors for [Millennium](https://github.com/SteamClientHomebrew/Millennium). [MIT License](LICENSE)
