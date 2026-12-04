# Steam Next 1.8.0

First public release of Steam Next for the Windows Steam client with Millennium. Includes Game Page 4.0, the cinematic library, downloads, unified launcher bars and Steam Next Social 3.0.

## Distribution

- **SteamNext-Setup.exe** — graphical Windows setup with Steam and Millennium detection.
- **SteamNext.zip** — setup and the offline theme payload.
- **SteamNext-Source.zip** — source archive of the release tag.
- **SHA256SUMS.txt** — SHA-256 hashes of the release assets.

The Windows manager checks for releases, asks before updating, restores the previous theme on a failed transaction, and uninstalls Steam Next. Windows sign-in notifications are optional. Setup is unsigned.

## Verification

The theme build, TypeScript check, 19 existing tests, npm audit, maintenance scripts and Windows installation fixtures were validated locally. Fixtures cover install, update, tamper rejection, interrupted transactions, rollback, restore and uninstall. The installer GUI and Steam/Millennium detection were checked on Windows 11. The first live update depends on a published release with the expected asset and SHA-256 metadata.

See [the installation guide](https://github.com/subzerogameroficial/Steam-Next/blob/main/README.md#install) and [the changelog](https://github.com/subzerogameroficial/Steam-Next/blob/main/CHANGELOG.md) for earlier milestones.
