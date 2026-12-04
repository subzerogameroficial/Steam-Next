# Third-party notices

Steam Next project code and original showcase artwork are provided under the [MIT License](LICENSE).

| Dependency | License | Use |
| --- | --- | --- |
| [TypeScript](https://github.com/microsoft/TypeScript) 5.9.3 | Apache-2.0 | Development and type checking |
| [esbuild](https://github.com/evanw/esbuild) 0.25.12, including platform packages | MIT | Development bundler |
| [React type declarations](https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/react) 19.1.10 | MIT | Type checking |
| [CSSType](https://github.com/frenic/csstype) 3.2.4 | MIT | Transitive compile-time type definitions |
| [Millennium](https://github.com/SteamClientHomebrew/Millennium) | MIT | User-installed host |

The npm packages are development dependencies. Setup and release archives contain none of their installed package files. React at runtime is supplied by Steam. Setup uses the .NET Framework included with Windows. The distribution excludes the Steam client, bundled Steam assets, Microsoft .NET and Millennium itself.
