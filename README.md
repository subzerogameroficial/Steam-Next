# Steam Next

![Steam Next banner](docs/assets/banner.svg)

[![Version 1.9.2 · Windows 10 and 11 · Millennium 3.6.3+](docs/assets/badges.svg)](../../releases/latest)

[Português brasileiro](README.pt-BR.md) · [Download](../../releases/latest) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md)

Steam Next is a complete visual overhaul of the Steam desktop client powered by Millennium. It modernizes the library, game pages, downloads and social surfaces inside the Steam client.

![Steam Next library in the Windows Steam client with original showcase art](docs/assets/library.png)

*Captured in the running Windows client. Account details and game art were replaced with original showcase content for this image.*

## Features and comparison

| Standard Steam | Steam Next |
| --- | --- |
| Library home and shelves | Cinematic hero, recently played row, resizable covers, smart filters and a shortcut to the classic library |
| Individual game pages | Game Page 4.0 with integrated artwork, editorial feed and news cards, and responsive side panels |
| Desktop controls | Unified header and footer, library and Store search, and a consistent treatment of supported native menus |
| Downloads and Windows tray | Restyled download queue and chart, live metrics supplied by Steam, and a compact tray menu |
| Friends, groups and chat | Presence filters, redesigned Modern and Bubble chat layouts, and Chat Studio with private and group profiles |
| Appearance | Modern Library, Cinematic Mode, Compact Mode and OLED Black, plus colors, density, motion and performance options |

The theme uses the Steam client’s library data, artwork, account features and native actions. Available cards and controls depend on the Steam build, title or account.

## Requirements

- Windows 10 build 17763 or newer, or Windows 11, with the Steam desktop client.
- Millennium 3.6.3 or newer in the 3.x series. Open Steam once after installing it. [Official Millennium installation](https://docs.steambrew.app/users/getting-started/installation)
- Permission to change the theme files in the selected Steam folder. Setup uses the .NET Framework included with Windows.

The local release checks used Steam build **1794536281** and Millennium **3.6.3**. Client updates can change the native elements available to a theme.

## Install

1. Install Millennium from its official Windows distribution and open Steam once.
2. Download and run **SteamNext-Setup.exe**. **SteamNext.zip** includes the same installer and the offline theme payload. [GitHub Releases](../../releases/latest)
3. Confirm the detected Steam folder and select **Instalar tema** (Install theme). Setup offers to close Steam before changing the theme.
4. Reopen Steam and go to **Library → Home**.

The installer is unsigned. **SHA256SUMS.txt** contains the release file hashes.

## Update, restore or uninstall

Open **Steam Next** from the Windows Start menu and select **Verificar atualizações** (Check for updates). The manager checks GitHub Releases, asks for approval, verifies the ZIP against GitHub’s SHA-256, then validates each theme file. A failed transaction restores the previous package and configuration. Sign-in notifications and automatic updates are opt-in. Download the current EXE to upgrade the manager itself.

Choose **Usar Steam padrão** (Use Steam default) to restore the stock appearance while keeping Steam Next available. Choose **Desinstalar** (Uninstall) to remove Steam Next and restore the stock appearance. **Mais ações → Restaurar backup** restores the local checkpoint if available. Millennium and games remain installed. [Setup 2.0 guide in Brazilian Portuguese](docs/SETUP-2.0.md)

## Settings

Open **Steam Next Settings** from the library. Appearance, layout, launcher chrome, animations and performance settings are applied independently. The **System** panel exports and imports library preferences as JSON. **Ctrl+K** searches the library. **Ctrl+Alt+N** toggles customization while the theme is selected in Millennium.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Steam folder was not found | Browse to the folder containing **steam.exe**. |
| Millennium was not detected | Open Steam after the official installation and verify the Millennium version. |
| Steam remains open or a game is running | Exit the game and close Steam from the notification area before retrying. |
| Steam shows its standard layout | Select Steam Next in Millennium’s **Themes** page and reopen Library. Check **Classic library** and the customization toggle. |
| Setup reports unexpected or changed files | Save local customizations separately before replacing the theme. |
| A Steam update changes a surface | Switch to the default appearance from the manager or Millennium. Include both versions and the affected surface in an issue. |

## Roadmap

- Expand compatibility coverage across Steam and Millennium versions.
- Add more installer and theme translations.
- Improve reproducible UI checks for native client surfaces.

## Changelog, contributions and credits

**1.9.2** fixes the Compact Mode carousel, applies the appearance modes to Friends and Chat, and adds a shortcut to Steam’s language settings. The release includes **Steam Next Setup 2.0.1**. [Changelog](CHANGELOG.md)

Contributions and compatibility reports are welcome. [Development and testing](CONTRIBUTING.md) · [Third-party licenses](THIRD-PARTY-NOTICES.md)

Steam Next is an unofficial community project with no affiliation with Valve. Steam and its associated marks belong to their respective owners. The project is based on the work of the Steam Client Homebrew contributors. [Millennium](https://github.com/SteamClientHomebrew/Millennium) · [MIT License](LICENSE)
