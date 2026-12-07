using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;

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

            var temp = Child(Path.GetDirectoryName(destination), Path.GetRandomFileName());
            var created = false;
            try
            {
                using (var stream = new FileStream(temp, FileMode.CreateNew, FileAccess.Write, FileShare.None))
                {
                    created = true;
                    stream.Write(bytes, 0, bytes.Length);
                    stream.Flush(true);
                }
                if (File.Exists(destination)) File.Replace(temp, destination, null);
                else File.Move(temp, destination);
            }
            finally
            {
                if (created) File.Delete(temp);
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
            var installed = FrameworkBuild(FrameworkVersion);
            if (!Compatible(installed))
                throw new IOException("This release requires Millennium 3.6.3 or a later 3.x build.");
            FrameworkVersion = installed.ToString();
        }

        internal static string Discover()
        {
            var candidates = new[]
            {
                Desktop.ReadSetting(@"HKEY_CURRENT_USER\Software\Steam Next", "SteamPath") as string,
                Desktop.ReadSetting(@"HKEY_CURRENT_USER\Software\Valve\Steam", "SteamPath") as string,
                Desktop.ReadSetting(@"HKEY_LOCAL_MACHINE\SOFTWARE\WOW6432Node\Valve\Steam", "InstallPath") as string,
                Desktop.ReadSetting(@"HKEY_LOCAL_MACHINE\SOFTWARE\Valve\Steam", "InstallPath") as string,
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Steam")
            };
            var common = DriveInfo.GetDrives().Where(drive => drive.DriveType == DriveType.Fixed)
                .SelectMany(drive => new[] { "Steam", "SteamLibrary", @"Games\Steam" }
                    .Select(folder => Path.Combine(drive.Name, folder)));
            return Discover(candidates.Concat(common));
        }

        internal static string Discover(IEnumerable<string> candidates)
        {
            return candidates.FirstOrDefault(path => !String.IsNullOrWhiteSpace(path) &&
                File.Exists(Path.Combine(path, "steam.exe"))) ?? "";
        }

        internal static Version FrameworkBuild(string version)
        {
            var match = Regex.Match(version ?? "", @"\Av?(\d+\.\d+\.\d+)", RegexOptions.IgnoreCase);
            Version parsed;
            return match.Success && Version.TryParse(match.Groups[1].Value, out parsed) ? parsed : null;
        }

        internal static bool Compatible(Version version)
        {
            return version != null && version >= MinimumMillennium && version.Major == MinimumMillennium.Major;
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
        private readonly string checkpoint;
        private const int MaxCheckpoint = 5 * 1024 * 1024;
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
            checkpoint = Paths.Child(steam.Config, "steam-next.rollback.json");
        }

        internal Version InstalledVersion()
        {
            return Directory.Exists(steam.Theme) ? ThemePackage.ReadInstalled(steam.Theme).Version : null;
        }

        internal bool HasCheckpoint { get { return File.Exists(checkpoint); } }

        internal string ActiveTheme()
        {
            return Data.Get(Themes(Data.ReadFile(config, MaxConfig)), "activeTheme") as string ?? "default";
        }

        internal void Install(ThemePackage package, bool activate = true, bool saveBackup = false, bool repair = false)
        {
            RunLocked(() =>
            {
                var exists = Directory.Exists(steam.Theme);
                ThemePackage installed = null;
                Version current = null;
                if (exists)
                {
                    try { installed = ThemePackage.ReadInstalled(steam.Theme); current = installed.Version; }
                    catch (Exception error)
                    {
                        if (!repair || !PackageInvalid(error)) throw;
                        current = ThemePackage.RepairableVersion(steam.Theme);
                    }
                }
                if (current != null && package.Version < current)
                    throw new IOException("O pacote é mais antigo que o tema instalado.");
                var originalConfig = Data.ReadFile(config, MaxConfig);
                var originalState = Optional(previous);
                var active = Data.Get(Themes(originalConfig), "activeTheme") as string ?? "default";
                var predecessor = active == ThemePackage.Id ? PreviousTheme(originalState) : active;
                var state = activate ? Data.Encode(new { previous = NormalizeTheme(predecessor) }) : originalState;
                var snapshot = saveBackup && (!exists || installed != null)
                    ? Snapshot(installed, originalConfig, originalState) : null;
                Replace(package, exists, originalConfig, originalState, activate ? ThemePackage.Id : active, state, snapshot);
            });
        }

        internal void ActivateInstalled()
        {
            RunLocked(() =>
            {
                if (InstalledVersion() == null) throw new IOException("O Steam Next ainda não está instalado.");
                var configuration = Data.ReadFile(config, MaxConfig);
                var active = Data.Get(Themes(configuration), "activeTheme") as string ?? "default";
                if (active == ThemePackage.Id) return;
                var state = Optional(previous);
                try
                {
                    Begin(true, configuration, state);
                    Activate(configuration, ThemePackage.Id);
                    Paths.WriteAtomic(previous, Data.Encode(new { previous = NormalizeTheme(active) }));
                    End();
                }
                catch { Recover(); throw; }
            });
        }

        internal void Rollback()
        {
            RunLocked(() =>
            {
                var saved = Data.Json(Data.Text(Data.ReadFile(checkpoint, MaxCheckpoint)));
                var packed = Data.Get(saved, "theme") as string;
                var package = packed == null ? null : ThemePackage.ReadZip(Convert.FromBase64String(packed));
                var savedConfig = Convert.FromBase64String((string)Data.Get(saved, "config"));
                var savedState = Data.Get(saved, "previous") as string;
                var oldActive = Data.Get(Themes(savedConfig), "activeTheme") as string ?? "default";
                if (oldActive == ThemePackage.Id && package == null) oldActive = "default";
                else if (oldActive != ThemePackage.Id) oldActive = NormalizeTheme(oldActive);
                var before = Data.ReadFile(config, MaxConfig);
                var state = Optional(previous);
                var exists = Directory.Exists(steam.Theme);
                ThemePackage current = null;
                if (exists)
                {
                    try { current = ThemePackage.ReadInstalled(steam.Theme); }
                    catch (Exception error)
                    {
                        if (!PackageInvalid(error)) throw;
                        ThemePackage.RepairableVersion(steam.Theme);
                    }
                }
                Replace(package, exists, before, state, oldActive,
                    savedState == null ? null : Convert.FromBase64String(savedState),
                    exists && current == null ? null : Snapshot(current, before, state));
            });
        }

        internal void ForgetCheckpoint()
        {
            RunLocked(() => File.Delete(checkpoint));
        }

        private static byte[] Snapshot(ThemePackage package, byte[] configuration, byte[] state)
        {
            var result = Data.Encode(new
            {
                theme = package == null ? null : Convert.ToBase64String(package.Archive()),
                config = Convert.ToBase64String(configuration),
                previous = state == null ? null : Convert.ToBase64String(state)
            });
            if (result.Length > MaxCheckpoint) throw new InvalidDataException("O backup excede o tamanho suportado.");
            return result;
        }

        private void Replace(ThemePackage package, bool exists, byte[] originalConfig, byte[] originalState,
            string active, byte[] nextState, byte[] nextCheckpoint)
        {
            try
            {
                if (package != null)
                {
                    package.Extract(stage);
                    ThemePackage.ReadInstalled(stage);
                }
                Begin(exists, originalConfig, originalState, nextCheckpoint != null);
                if (exists) Directory.Move(steam.Theme, backup);
                if (package != null) Directory.Move(stage, steam.Theme);
                Activate(originalConfig, active);
                Paths.WriteAtomic(previous, nextState);
                if (nextCheckpoint != null) Paths.WriteAtomic(checkpoint, nextCheckpoint);
                End();
            }
            catch { Recover(); throw; }
        }

        internal void Uninstall(bool restoreStock = false)
        {
            RunLocked(() =>
            {
                if (!Directory.Exists(steam.Theme)) return;
                try { InstalledVersion(); }
                catch (Exception error)
                {
                    if (!PackageInvalid(error)) throw;
                    ThemePackage.RepairableVersion(steam.Theme);
                }
                var originalConfig = Data.ReadFile(config, MaxConfig);
                var originalState = Optional(previous);
                var active = Data.Get(Themes(originalConfig), "activeTheme") as string;
                try
                {
                    Begin(true, originalConfig, originalState);
                    Directory.Move(steam.Theme, backup);
                    if (restoreStock || active == ThemePackage.Id)
                        Activate(originalConfig, restoreStock ? "default" : NormalizeTheme(PreviousTheme(originalState)));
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

        internal static bool PackageInvalid(Exception error)
        {
            return error is InvalidDataException || error is ArgumentException || error is InvalidOperationException;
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

        private void Begin(bool hadTheme, byte[] configuration, byte[] state, bool saveCheckpoint = false)
        {
            var oldCheckpoint = saveCheckpoint && File.Exists(checkpoint)
                ? Data.ReadFile(checkpoint, MaxCheckpoint) : null;
            Paths.WriteAtomic(journal, Data.Encode(new
            {
                kind = ThemePackage.Id,
                hadTheme = hadTheme,
                configuration = Convert.ToBase64String(configuration),
                state = state == null ? null : Convert.ToBase64String(state),
                saveCheckpoint = saveCheckpoint,
                checkpoint = oldCheckpoint == null ? null : Convert.ToBase64String(oldCheckpoint)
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
                    ThemePackage.CheckOwnedFiles(backup);
                    DeletePackageDirectory(steam.Theme);
                    Directory.Move(backup, steam.Theme);
                }
                else if (!(bool)had) DeletePackageDirectory(steam.Theme);
                Paths.WriteAtomic(config, oldConfiguration);
                Paths.WriteAtomic(previous, oldState);
                if (Equals(Data.Get(data, "saveCheckpoint"), true))
                {
                    var saved = Data.Get(data, "checkpoint") as string;
                    Paths.WriteAtomic(checkpoint, saved == null ? null : Convert.FromBase64String(saved));
                }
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
