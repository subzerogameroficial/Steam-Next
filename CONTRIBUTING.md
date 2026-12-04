# Contributing to Steam Next

Use Node.js 22 or later for the theme and PowerShell 7 for packaging. Distribution builds use the Windows .NET Framework C# compiler.

    npm ci --ignore-scripts
    npm audit --audit-level=high
    npm run build
    npm test
    ./tests/package.tests.ps1
    ./scripts/build-installer.ps1

The theme source lives in **src/**. The build writes the Millennium package to **theme/**. The installer, transaction, and update code live in **installer/**, and the packaging scripts write release assets to **dist/**. The installer tests use isolated Steam and Millennium fixtures.

Build against the pinned lockfile. Preserve the stock layout when a native surface becomes unavailable, reuse Steam controls, and test runtime changes in the Windows client. Explain which builds you tested. Keep profile identifiers, private messages, Steam runtime binaries and game art out of issues and contributions.

For a tagged build, pass **-SourceRef vMAJOR.MINOR.PATCH** to include a Git source archive. The workflow validates the tag, runs the tests and builds the distribution. Published releases with all four assets retain their existing files. An empty release receives the CI build.
