using System;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Microsoft.Win32;

namespace SteamNext.Setup
{
    internal static class Desktop
    {
        private const string Preferences = @"Software\Steam Next";
        private const string UninstallKey = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\SteamNext";
        private const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run";
        private static readonly string ManagerDir =
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "SteamNext");
        private static readonly string MenuDir = Environment.GetFolderPath(Environment.SpecialFolder.Programs);
        internal static readonly string ManagerPath = Path.Combine(ManagerDir, "SteamNext.exe");
        internal const string MillenniumHelp = "https://docs.steambrew.app/users/getting-started/installation";

        internal static bool WindowsSupported()
        {
            var buildText = Registry.GetValue(@"HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Windows NT\CurrentVersion",
                "CurrentBuildNumber", "") as string;
            int build;
            var edition = Registry.GetValue(@"HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Windows NT\CurrentVersion",
                "InstallationType", "") as string;
            return Int32.TryParse(buildText, out build) && build >= 17763 && edition == "Client";
        }

        internal static bool CloseSteam(IWin32Window owner, SteamFolder steam)
        {
            var running = Process.GetProcessesByName("steam");
            try
            {
                if (running.Length == 0) return true;
                foreach (var process in Process.GetProcesses())
                {
                    using (process)
                    {
                        try
                        {
                            if (process.MainModule.FileName.IndexOf(@"\steamapps\common\",
                                StringComparison.OrdinalIgnoreCase) >= 0)
                                throw new IOException("A game is running. Close it before changing the theme.");
                        }
                        catch (System.ComponentModel.Win32Exception) { }
                        catch (InvalidOperationException) { }
                        catch (NotSupportedException) { }
                    }
                }
                if (MessageBox.Show(owner, "Steam is running. Close it so the theme can be changed?",
                    "Close Steam", MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes) return false;
                Process.Start(new ProcessStartInfo(steam.Exe, "-shutdown") { UseShellExecute = false, CreateNoWindow = true });
                foreach (var process in running)
                    if (!process.WaitForExit(12000)) throw new IOException("Steam is still running. Exit it from the tray and retry.");
                return true;
            }
            finally
            {
                foreach (var process in running) process.Dispose();
            }
        }

        internal static void Register(SteamFolder steam, Version version, bool notify)
        {
            Paths.Child(Path.GetDirectoryName(ManagerDir), Path.GetFileName(ManagerDir));
            Directory.CreateDirectory(ManagerDir);
            var managed = Paths.Child(ManagerDir, "SteamNext.exe");
            if (!String.Equals(Application.ExecutablePath, managed, StringComparison.OrdinalIgnoreCase))
                Paths.WriteAtomic(managed, File.ReadAllBytes(Application.ExecutablePath));

            using (var prefs = Registry.CurrentUser.CreateSubKey(Preferences)) prefs.SetValue("SteamPath", steam.Root);
            using (var key = Registry.CurrentUser.CreateSubKey(UninstallKey))
            {
                key.SetValue("DisplayName", "Steam Next");
                key.SetValue("DisplayVersion", version.ToString());
                key.SetValue("Publisher", "Steam Next contributors");
                key.SetValue("DisplayIcon", managed);
                key.SetValue("UninstallString", Quote(managed) + " --uninstall");
                key.SetValue("NoModify", 1, RegistryValueKind.DWord);
                key.SetValue("NoRepair", 1, RegistryValueKind.DWord);
            }
            WriteShortcut(Paths.Child(MenuDir, "Steam Next.lnk"));
            SetNotifications(notify);
        }

        internal static bool NotificationsEnabled()
        {
            return Registry.GetValue(@"HKEY_CURRENT_USER\" + RunKey, "Steam Next", null) as string ==
                Quote(ManagerPath) + " --notify";
        }

        internal static void SetNotifications(bool enabled)
        {
            using (var key = Registry.CurrentUser.CreateSubKey(RunKey))
            {
                if (enabled) key.SetValue("Steam Next", Quote(ManagerPath) + " --notify");
                else key.DeleteValue("Steam Next", false);
            }
        }

        internal static void Unregister()
        {
            SetNotifications(false);
            Registry.CurrentUser.DeleteSubKey(UninstallKey, false);
            using (var prefs = Registry.CurrentUser.OpenSubKey(Preferences, true))
                if (prefs != null) prefs.DeleteValue("SteamPath", false);
            File.Delete(Paths.Child(MenuDir, "Steam Next.lnk"));
            if (!Directory.Exists(ManagerDir)) return;
            var path = Paths.Child(ManagerDir, "SteamNext.exe");
            if (!File.Exists(path)) return;
            if (!String.Equals(path, Application.ExecutablePath, StringComparison.OrdinalIgnoreCase))
            {
                CleanManager();
                return;
            }
            var tempDir = Path.GetFullPath(Path.GetTempPath()).TrimEnd('\\');
            var helper = Paths.Child(tempDir, "steam-next-cleanup-" + Guid.NewGuid().ToString("N") + ".exe");
            File.Copy(path, helper);
            Process.Start(new ProcessStartInfo(helper,
                "--cleanup " + Process.GetCurrentProcess().Id.ToString(CultureInfo.InvariantCulture))
            { CreateNoWindow = true, UseShellExecute = false });
        }

        internal static void CleanupAfter(int pid)
        {
            try
            {
                using (var parent = Process.GetProcessById(pid))
                    if (!parent.WaitForExit(20000)) return;
            }
            catch (ArgumentException) { }
            try { CleanManager(); }
            finally
            {
                if (Path.GetFileName(Application.ExecutablePath).StartsWith("steam-next-cleanup-", StringComparison.Ordinal))
                    MoveFileEx(Application.ExecutablePath, null, 4);
            }
        }

        private static void CleanManager()
        {
            Paths.Child(Path.GetDirectoryName(ManagerDir), Path.GetFileName(ManagerDir));
            if (!Directory.Exists(ManagerDir)) return;
            File.Delete(Paths.Child(ManagerDir, "SteamNext.exe"));
            if (Directory.GetFileSystemEntries(ManagerDir).Length == 0) Directory.Delete(ManagerDir, false);
        }

        private static void WriteShortcut(string path)
        {
            var type = Type.GetTypeFromProgID("WScript.Shell");
            var shell = Activator.CreateInstance(type);
            try
            {
                var shortcut = type.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, shell, new object[] { path });
                try
                {
                    var nt = shortcut.GetType();
                    nt.InvokeMember("TargetPath", BindingFlags.SetProperty, null, shortcut, new object[] { ManagerPath });
                    nt.InvokeMember("Description", BindingFlags.SetProperty, null, shortcut, new object[] { "Manage the Steam Next theme" });
                    nt.InvokeMember("Save", BindingFlags.InvokeMethod, null, shortcut, null);
                }
                finally { Marshal.FinalReleaseComObject(shortcut); }
            }
            finally { Marshal.FinalReleaseComObject(shell); }
        }

        private static string Quote(string path)
        {
            return "\"" + path + "\"";
        }

        [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        private static extern bool MoveFileEx(string existingName, string newName, int flags);
    }
}
