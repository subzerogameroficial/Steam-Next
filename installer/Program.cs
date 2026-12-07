using System;
using System.IO;
using System.Windows.Forms;

namespace SteamNext.Setup
{
    internal static class Program
    {
        [STAThread]
        private static void Main(string[] args)
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            int pid;
            if (args.Length == 2 && args[0] == "--cleanup" && Int32.TryParse(args[1], out pid))
            {
                Desktop.CleanupAfter(pid);
                return;
            }
            if (!Desktop.WindowsSupported())
            {
                MessageBox.Show("É necessário Windows 10 (build 17763 ou superior) ou Windows 11.",
                    "Steam Next Setup " + BuildInfo.SetupVersion, MessageBoxButtons.OK, MessageBoxIcon.Information);
                return;
            }
            if (args.Length == 1 && args[0] == "--notify")
            {
                if (UpdateAtLogon()) Application.Run(new SetupWindow(false));
                return;
            }
            Application.Run(new SetupWindow(args.Length == 1 && args[0] == "--uninstall"));
        }

        private static bool UpdateAtLogon()
        {
            var options = SetupOptions.Read();
            try
            {
                if (!options.Notify && (!options.Automatic || options.SafeMode)) return false;
                var state = SetupState.Inspect(SteamFolder.Discover());
                if (state.Health != ThemeHealth.Installed) return false;
                var latest = ReleaseClient.Latest().GetAwaiter().GetResult();
                if (latest.Version <= state.Installed) return false;
                if (options.Automatic && !options.SafeMode && !Desktop.SteamRunning())
                {
                    var package = ReleaseClient.Download(latest).GetAwaiter().GetResult();
                    if (!Desktop.SteamRunning())
                    {
                        new Installation(state.Folder).Install(package, false, options.Backup);
                        Desktop.Register(state.Folder, package.Version, true);
                        options.Log("Atualização ao iniciar o Windows");
                        if (options.Notify)
                            MessageBox.Show("Steam Next atualizado para " + package.Version + ".", "Steam Next",
                                MessageBoxButtons.OK, MessageBoxIcon.Information);
                        return false;
                    }
                }
                return options.Notify && MessageBox.Show("O Steam Next " + latest.Version + " está disponível. Abrir o gerenciador?",
                    "Atualização do Steam Next", MessageBoxButtons.YesNo, MessageBoxIcon.Information) == DialogResult.Yes;
            }
            catch (Exception error) { options.Log("Atualização ao iniciar o Windows", error); return false; }
        }
    }
}
