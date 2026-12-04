using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;
using Microsoft.Win32;

namespace SteamNext.Setup
{
    internal static class Paths
    {
        internal static string Child(string parent, string name)
        {
            if (!Regex.IsMatch(name, @"\A[a-zA-Z0-9_.-]+\z") || name == "." || name == "..")
                throw new InvalidDataException("Unexpected path segment.");
            var full = Path.GetFullPath(Path.Combine(parent, name));
            if (!String.Equals(Path.GetDirectoryName(full), parent.TrimEnd('\\'), StringComparison.OrdinalIgnoreCase))
                throw new InvalidDataException("Path escaped the installation directory.");
            if (File.Exists(full) || Directory.Exists(full))
                if ((File.GetAttributes(full) & FileAttributes.ReparsePoint) != 0)
                    throw new IOException("The installer cannot write through a filesystem link.");
            return full;
        }

        internal static void WriteAtomic(string destination, byte[] bytes)
        {
            if (bytes == null)
            {
                File.Delete(destination);
                return;
            }

            var temp = Child(Path.GetDirectoryName(destination), ".steam-next-write-" + Guid.NewGuid().ToString("N"));
            try
            {
                using (var stream = new FileStream(temp, FileMode.CreateNew, FileAccess.Write, FileShare.None))
                {
                    stream.Write(bytes, 0, bytes.Length);
                    stream.Flush(true);
                }
                if (File.Exists(destination)) File.Replace(temp, destination, null);
                else File.Move(temp, destination);
            }
            finally
            {
                File.Delete(temp);
            }
        }
    }

    internal sealed class SteamFolder
    {
        internal static readonly Version MinimumMillennium = new Version(3, 6, 3);
        internal readonly string Root;
        internal readonly string Exe;
        internal readonly string Millennium;
        internal readonly string Themes;
        internal readonly string Config;
        internal readonly string Theme;
        internal readonly string FrameworkVersion;

        internal SteamFolder(string path, bool checkVersion)
        {
            if (String.IsNullOrWhiteSpace(path)) throw new IOException("Select the folder containing steam.exe.");
            Root = Path.GetFullPath(path.Trim()).TrimEnd('\\');
            Exe = Paths.Child(Root, "steam.exe");
            if (!File.Exists(Exe)) throw new IOException("steam.exe was not found in the selected folder.");
            Millennium = Paths.Child(Root, "millennium");
            Themes = Paths.Child(Millennium, "themes");
            Config = Paths.Child(Millennium, "config");
            Theme = Paths.Child(Themes, ThemePackage.Id);
            var framework = Paths.Child(Paths.Child(Millennium, "lib"), "millennium.dll");
            if (!File.Exists(framework) || !Directory.Exists(Themes) || !Directory.Exists(Config) ||
                !File.Exists(Paths.Child(Config, "config.json")))
                throw new IOException("Install Millennium from its official distribution and start Steam once.");
            if (!checkVersion) return;
            FrameworkVersion = FileVersionInfo.GetVersionInfo(framework).FileVersion;
            var match = Regex.Match(FrameworkVersion ?? "", @"\Av?(\d+\.\d+\.\d+)", RegexOptions.IgnoreCase);
            Version installed;
            if (!match.Success || !Version.TryParse(match.Groups[1].Value, out installed) ||
                installed < MinimumMillennium || installed.Major != MinimumMillennium.Major)
                throw new IOException("This release requires Millennium 3.6.3 or a later 3.x build.");
            FrameworkVersion = installed.ToString();
        }

        internal static string Discover()
        {
            var candidates = new[]
            {
                Registry.GetValue(@"HKEY_CURRENT_USER\Software\Steam Next", "SteamPath", null) as string,
                Registry.GetValue(@"HKEY_CURRENT_USER\Software\Valve\Steam", "SteamPath", null) as string,
                Registry.GetValue(@"HKEY_LOCAL_MACHINE\SOFTWARE\WOW6432Node\Valve\Steam", "InstallPath", null) as string,
                Registry.GetValue(@"HKEY_LOCAL_MACHINE\SOFTWARE\Valve\Steam", "InstallPath", null) as string,
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Steam")
            };
            return candidates.FirstOrDefault(path => !String.IsNullOrWhiteSpace(path) &&
                File.Exists(Path.Combine(path, "steam.exe"))) ?? "";
        }
    }

    internal sealed class Installation
    {
        private readonly SteamFolder steam;
        private readonly Action beforeCommit;
        private readonly string config;
        private readonly string previous;
        private readonly string journal;
        private readonly string backup;
        private readonly string stage;
        private const int MaxConfig = 2 * 1024 * 1024;

        internal Installation(SteamFolder steam, Action beforeCommit = null)
        {
            this.steam = steam;
            this.beforeCommit = beforeCommit;
            config = Paths.Child(steam.Config, "config.json");
            previous = Paths.Child(steam.Config, "steam-next.previous-theme.json");
            journal = Paths.Child(steam.Millennium, ".steam-next-transaction.json");
            backup = Paths.Child(steam.Millennium, ".steam-next-previous");
            stage = Paths.Child(steam.Millennium, ".steam-next-staged");
        }

        internal Version InstalledVersion()
        {
            return Directory.Exists(steam.Theme) ? ThemePackage.ReadInstalled(steam.Theme).Version : null;
        }

        internal void Install(ThemePackage package)
        {
            RunLocked(() =>
            {
                var current = InstalledVersion();
                if (current != null && package.Version < current)
                    throw new IOException("This package is older than the installed theme.");
                var originalConfig = Data.ReadFile(config, MaxConfig);
                var originalState = Optional(previous);
                var data = Themes(originalConfig);
                var active = Data.Get(data, "activeTheme") as string ?? "default";
                var predecessor = active == ThemePackage.Id ? PreviousTheme(originalState) : active;
                var state = Data.Encode(new { previous = NormalizeTheme(predecessor) });
                try
                {
                    package.Extract(stage);
                    ThemePackage.ReadInstalled(stage);
                    Begin(current != null, originalConfig, originalState);
                    if (current != null) Directory.Move(steam.Theme, backup);
                    Directory.Move(stage, steam.Theme);
                    Activate(originalConfig, ThemePackage.Id);
                    Paths.WriteAtomic(previous, state);
                    End();
                }
                catch
                {
                    Recover();
                    throw;
                }
            });
        }

        internal void Uninstall()
        {
            RunLocked(() =>
            {
                if (InstalledVersion() == null) return;
                var originalConfig = Data.ReadFile(config, MaxConfig);
                var originalState = Optional(previous);
                var active = Data.Get(Themes(originalConfig), "activeTheme") as string;
                try
                {
                    Begin(true, originalConfig, originalState);
                    Directory.Move(steam.Theme, backup);
                    if (active == ThemePackage.Id) Activate(originalConfig, NormalizeTheme(PreviousTheme(originalState)));
                    Paths.WriteAtomic(previous, null);
                    End();
                }
                catch
                {
                    Recover();
                    throw;
                }
            });
        }

        internal void UseStockAppearance()
        {
            RunLocked(() => Activate(Data.ReadFile(config, MaxConfig), "default"));
        }

        private void RunLocked(Action action)
        {
            var lockFile = Paths.Child(steam.Millennium, ".steam-next-install.lock");
            using (var stream = new FileStream(lockFile, FileMode.OpenOrCreate, FileAccess.ReadWrite, FileShare.None,
                1, FileOptions.DeleteOnClose))
            {
                Recover();
                action();
            }
        }

        private void Begin(bool hadTheme, byte[] configuration, byte[] state)
        {
            Paths.WriteAtomic(journal, Data.Encode(new
            {
                kind = ThemePackage.Id,
                hadTheme = hadTheme,
                configuration = Convert.ToBase64String(configuration),
                state = state == null ? null : Convert.ToBase64String(state)
            }));
        }

        private void End()
        {
            if (beforeCommit != null) beforeCommit();
            File.Delete(journal);
            // The transaction is committed. A locked backup can be cleaned on the next run.
            try { DeletePackageDirectory(backup); }
            catch (IOException) { }
            catch (UnauthorizedAccessException) { }
        }

        internal static void DeletePackageDirectory(string directory)
        {
            if (!Directory.Exists(directory)) return;
            var entries = Directory.GetFileSystemEntries(directory);
            foreach (var path in entries)
            {
                var file = Path.GetFileName(path);
                if (!ThemePackage.Files.Contains(file, StringComparer.Ordinal) || Directory.Exists(path))
                    throw new InvalidDataException("A Steam Next staging directory contains an unexpected file.");
                Paths.Child(directory, file);
            }
            foreach (var path in entries) File.Delete(path);
            Directory.Delete(directory, false);
        }

        private void Recover()
        {
            if (File.Exists(journal))
            {
                var data = Data.Json(Data.Text(Data.ReadFile(journal, 8 * MaxConfig)));
                var kind = Data.Get(data, "kind") as string;
                var had = Data.Get(data, "hadTheme");
                var configuration = Data.Get(data, "configuration") as string;
                var state = Data.Get(data, "state") as string;
                if (kind != ThemePackage.Id || !(had is bool) || configuration == null)
                    throw new InvalidDataException("The interrupted installation journal cannot be verified.");
                var oldConfiguration = Convert.FromBase64String(configuration);
                var oldState = state == null ? null : Convert.FromBase64String(state);
                Themes(oldConfiguration);
                if (Directory.Exists(backup))
                {
                    ThemePackage.ReadInstalled(backup);
                    DeletePackageDirectory(steam.Theme);
                    Directory.Move(backup, steam.Theme);
                }
                else if (!(bool)had) DeletePackageDirectory(steam.Theme);
                Paths.WriteAtomic(config, oldConfiguration);
                Paths.WriteAtomic(previous, oldState);
                File.Delete(journal);
            }
            DeletePackageDirectory(stage);
            DeletePackageDirectory(backup);
        }

        private static byte[] Optional(string path)
        {
            return File.Exists(path) ? Data.ReadFile(path, MaxConfig) : null;
        }

        private static string PreviousTheme(byte[] snapshot)
        {
            return snapshot == null ? "default" :
                Data.Get(Data.Json(Data.Text(snapshot)), "previous") as string ?? "default";
        }

        private string NormalizeTheme(string name)
        {
            if (name == "default" || name == ThemePackage.Id || name == "." || name == ".." ||
                name == null || !Regex.IsMatch(name, @"\A[a-zA-Z0-9_.-]+\z")) return "default";
            return File.Exists(Paths.Child(Paths.Child(steam.Themes, name), "skin.json")) ? name : "default";
        }

        private static Dictionary<string, object> Themes(byte[] bytes)
        {
            var data = Data.Get(Data.Json(Data.Text(bytes)), "themes") as Dictionary<string, object>;
            if (data == null) throw new InvalidDataException("The Millennium theme configuration is not recognized.");
            return data;
        }

        private void Activate(byte[] previousConfig, string name)
        {
            var data = Data.Json(Data.Text(previousConfig));
            var themes = Data.Get(data, "themes") as Dictionary<string, object>;
            if (themes == null) throw new InvalidDataException("The Millennium theme configuration is not recognized.");
            if (Data.Get(themes, "activeTheme") as string == name) return;
            themes["activeTheme"] = name;
            Paths.WriteAtomic(config, Data.Encode(data));
        }
    }
}
