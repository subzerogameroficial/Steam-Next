using System;
using System.Diagnostics;
using System.IO;
using System.Security;
using Microsoft.Win32;

namespace SteamNext.Setup
{
    internal enum SetupReadiness { NoSteam, NoMillennium, Incompatible, Ready, Invalid }
    internal enum ThemeHealth { Unknown, Absent, Installed, Damaged, Unrecognized }

    internal sealed class SetupState
    {
        internal SetupReadiness Readiness;
        internal ThemeHealth Health;
        internal bool HasSteam, HasMillennium, Active, Backup;
        internal string Detail, Root;
        internal Version Framework, Installed;
        internal SteamFolder Folder;

        internal static SetupState Inspect(string path)
        {
            var state = new SetupState { Readiness = SetupReadiness.NoSteam, Detail = "Selecione a pasta que contém steam.exe." };
            if (String.IsNullOrWhiteSpace(path)) return state;
            try
            {
                state.Root = Path.GetFullPath(path.Trim()).TrimEnd(Path.DirectorySeparatorChar);
                state.HasSteam = File.Exists(Paths.Child(state.Root, "steam.exe"));
                if (!state.HasSteam) return state;
                var millennium = Paths.Child(state.Root, "millennium");
                var dll = Paths.Child(Paths.Child(millennium, "lib"), "millennium.dll");
                state.HasMillennium = File.Exists(dll);
                if (!state.HasMillennium)
                {
                    state.Readiness = SetupReadiness.NoMillennium;
                    state.Detail = "Instale o Millennium pela distribuição oficial para liberar a instalação.";
                    return state;
                }
                state.Framework = SteamFolder.FrameworkBuild(FileVersionInfo.GetVersionInfo(dll).FileVersion);
                state.Readiness = SetupReadiness.Incompatible;
                state.Detail = "É necessário Millennium 3.6.3 ou uma versão compatível da série 3.x.";
                if (!SteamFolder.Compatible(state.Framework)) return state;
                state.Folder = new SteamFolder(state.Root, true);
                state.Readiness = SetupReadiness.Ready;
                var install = new Installation(state.Folder);
                state.Backup = install.HasCheckpoint;
                state.Active = install.ActiveTheme() == ThemePackage.Id;
                state.Health = Directory.Exists(state.Folder.Theme) ? ThemeHealth.Unrecognized : ThemeHealth.Absent;
                if (state.Health == ThemeHealth.Absent)
                {
                    state.Detail = "A Steam e o Millennium estão prontos para receber o tema.";
                    return state;
                }

                try
                {
                    state.Installed = install.InstalledVersion();
                    state.Health = ThemeHealth.Installed;
                    state.Detail = state.Active ? "O tema está ativo e todos os arquivos passaram pela verificação SHA-256."
                        : "O tema está íntegro e disponível para ativação.";
                }
                catch (Exception error)
                {
                    if (!Installation.PackageInvalid(error)) throw;
                    try
                    {
                        state.Installed = ThemePackage.RepairableVersion(state.Folder.Theme);
                        state.Health = ThemeHealth.Damaged;
                        state.Detail = "Há arquivos ausentes ou alterados. Use a opção Reparar para repor os arquivos do tema.";
                    }
                    catch (InvalidDataException)
                    {
                        state.Detail = "A pasta do tema contém arquivos desconhecidos. Confira o conteúdo antes de continuar.";
                    }
                }
            }
            catch (Exception error)
            {
                if (!(error is IOException || error is UnauthorizedAccessException || error is SecurityException || error is ArgumentException ||
                    error is NotSupportedException || error is InvalidOperationException)) throw;
                state.Readiness = SetupReadiness.Invalid;
                state.Detail = error is UnauthorizedAccessException || error is SecurityException ? "A pasta selecionada está protegida contra acesso."
                    : state.HasMillennium ? "Abra a Steam uma vez para inicializar o Millennium e verifique a pasta novamente."
                    : "Não foi possível validar a pasta selecionada.";
            }
            return state;
        }
    }

    internal sealed class SetupOptions
    {
        private const string Key = @"Software\Steam Next";
        internal bool Notify, Automatic, Backup, KeepCurrent, SafeMode, Detailed, OpenSettings;

        internal static SetupOptions Read()
        {
            return new SetupOptions {
                Notify = ReadBoolean("Notify", Desktop.NotificationsEnabled()), Automatic = ReadBoolean("Automatic", false),
                Backup = ReadBoolean("Backup", true), KeepCurrent = ReadBoolean("KeepCurrent", false),
                SafeMode = ReadBoolean("SafeMode", false), Detailed = ReadBoolean("Detailed", false),
                OpenSettings = ReadBoolean("OpenSettings", false)
            };
        }

        private static bool ReadBoolean(string name, bool fallback)
        {
            var value = Desktop.ReadSetting(@"HKEY_CURRENT_USER\" + Key, name);
            return value is int ? (int)value != 0 : fallback;
        }

        internal void Save()
        {
            using (var prefs = Registry.CurrentUser.CreateSubKey(Key))
            {
                var values = new[] { Notify, Automatic, Backup, KeepCurrent, SafeMode, Detailed, OpenSettings };
                var keys = new[] { "Notify", "Automatic", "Backup", "KeepCurrent", "SafeMode", "Detailed", "OpenSettings" };
                for (var i = 0; i < keys.Length; i++)
                    prefs.SetValue(keys[i], values[i] ? 1 : 0, RegistryValueKind.DWord);
            }
            if (File.Exists(Desktop.ManagerPath)) Desktop.SetNotifications(Notify || Automatic);
        }

        internal static void Forget()
        {
            using (var prefs = Registry.CurrentUser.OpenSubKey(Key, true))
                if (prefs != null)
                    foreach (var key in new[] { "Notify", "Automatic", "Backup", "KeepCurrent", "SafeMode", "Detailed", "OpenSettings" })
                        prefs.DeleteValue(key, false);
            File.Delete(LogPath);
        }

        internal static string LogPath
        {
            get { return Paths.Child(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "SteamNext.log"); }
        }

        internal void Log(string operation, Exception error = null)
        {
            if (!Detailed) return;
            try
            {
                var path = LogPath;
                if (File.Exists(path) && new FileInfo(path).Length > 128 * 1024)
                    Paths.WriteAtomic(path, new byte[0]);
                File.AppendAllText(path, DateTimeOffset.Now.ToString("O") + " " + operation +
                    (error == null ? "" : " / " + error.GetType().Name) + Environment.NewLine);
            }
            catch (IOException) { }
            catch (UnauthorizedAccessException) { }
            catch (SecurityException) { }
        }
    }
}
