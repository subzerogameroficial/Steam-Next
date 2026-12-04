using System;
using System.Drawing;
using System.IO;
using System.Reflection;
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
                MessageBox.Show("Steam Next Setup requires Windows 10 build 17763 or later, or Windows 11.",
                    "Steam Next", MessageBoxButtons.OK, MessageBoxIcon.Information);
                return;
            }
            if (args.Length == 1 && args[0] == "--notify")
            {
                if (NotifyAtLogon()) Application.Run(new SetupWindow(false));
                return;
            }
            Application.Run(new SetupWindow(args.Length == 1 && args[0] == "--uninstall"));
        }

        private static bool NotifyAtLogon()
        {
            try
            {
                if (!Desktop.NotificationsEnabled()) return false;
                var steam = new SteamFolder(SteamFolder.Discover(), true);
                var current = new Installation(steam).InstalledVersion();
                if (current == null) return false;
                var latest = ReleaseClient.Latest().GetAwaiter().GetResult();
                return latest.Version > current && MessageBox.Show(
                    "Steam Next " + latest.Version + " is available. Open the manager to review the update?",
                    "Steam Next update", MessageBoxButtons.YesNo, MessageBoxIcon.Information) == DialogResult.Yes;
            }
            catch (Exception) { return false; }
        }
    }

    internal sealed class SetupWindow : Form
    {
        private static readonly Color Ink = Color.FromArgb(238, 242, 250);
        private static readonly Color Muted = Color.FromArgb(161, 177, 200);
        private static readonly Color Surface = Color.FromArgb(25, 33, 48);
        private static readonly Color Canvas = Color.FromArgb(13, 18, 28);
        private static readonly Color Highlight = Color.FromArgb(92, 174, 255);
        private readonly bool uninstallMode;
        private readonly TextBox path;
        private readonly Label details;
        private readonly Button install;
        private readonly Button update;
        private readonly Button uninstall;
        private readonly Button stock;
        private readonly Button official;
        private readonly Button browse;
        private readonly CheckBox remind;
        private bool busy;

        internal SetupWindow(bool uninstallMode)
        {
            this.uninstallMode = uninstallMode;
            Text = uninstallMode ? "Uninstall Steam Next" : "Steam Next Setup";
            Font = new Font("Segoe UI", 10F);
            BackColor = Canvas;
            ForeColor = Ink;
            StartPosition = FormStartPosition.CenterScreen;
            FormBorderStyle = FormBorderStyle.FixedDialog;
            MaximizeBox = false;
            ClientSize = new Size(610, 408);
            AutoScaleMode = AutoScaleMode.Font;

            var brand = new Panel { BackColor = Surface, Dock = DockStyle.Top, Height = 90 };
            var mark = Label("NEXT", 22, 20, 70, 28, Highlight);
            mark.Font = new Font(Font, FontStyle.Bold);
            var title = Label(uninstallMode ? "Uninstall Steam Next" : "Steam Next", 22, 39, 360, 40, Ink);
            title.Font = new Font("Segoe UI", 22F, FontStyle.Bold);
            brand.Controls.AddRange(new Control[] { mark, title, Label("Version " + BuildInfo.Version,
                480, 39, 110, 28, Muted) });
            Controls.Add(brand);

            Controls.Add(Label("Steam folder", 25, 114, 210, 22, Muted));
            path = new TextBox { Text = SteamFolder.Discover(), BackColor = Surface, ForeColor = Ink, BorderStyle = BorderStyle.FixedSingle };
            path.SetBounds(26, 140, 441, 30);
            browse = Button("Browse…", 475, 137, 107, false);
            browse.Click += Browse;
            details = Label("", 25, 182, 558, 59, Muted);
            official = Button("Official Millennium installer ↗", 25, 241, 239, false);
            official.Click += (sender, args) => System.Diagnostics.Process.Start(Desktop.MillenniumHelp);
            remind = new CheckBox { Text = "Notify me about updates at Windows sign-in", Checked = Desktop.NotificationsEnabled(),
                ForeColor = Muted, AutoSize = true, Location = new Point(25, 281) };
            remind.CheckedChanged += (sender, args) => Safe(() =>
            {
                if (File.Exists(Desktop.ManagerPath)) Desktop.SetNotifications(remind.Checked);
            });

            install = Button("Install " + BuildInfo.Version, 25, 330, 143, true);
            update = Button("Check for updates", 177, 330, 151, false);
            stock = Button("Use Steam default", 337, 330, 137, false);
            uninstall = Button("Uninstall", 483, 330, 99, uninstallMode);
            install.Click += (sender, args) => Safe(InstallEmbedded);
            update.Click += CheckForUpdates;
            stock.Click += (sender, args) => Safe(UseStock);
            uninstall.Click += (sender, args) => Safe(Uninstall);
            Controls.AddRange(new Control[] { path, browse, details, official, remind, install, update, stock, uninstall });
            Controls.Add(Label("Steam Next is a community project powered by Millennium.", 25, 375, 556, 25, Muted));
            var license = new LinkLabel { Text = "MIT License", AutoSize = true, LinkColor = Highlight,
                ActiveLinkColor = Ink, VisitedLinkColor = Highlight, Location = new Point(502, 380) };
            license.LinkClicked += (sender, args) =>
            {
                using (var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("SteamNext.License"))
                    MessageBox.Show(this, Data.Text(Data.Read(stream, 16384)), "Steam Next License");
            };
            Controls.Add(license);
            license.BringToFront();
            path.TextChanged += (sender, args) => RefreshInfo();
            Shown += (sender, args) => RefreshInfo();
            FormClosing += (sender, args) => { if (busy) args.Cancel = true; };
        }

        private static Label Label(string text, int x, int y, int width, int height, Color color)
        {
            return new Label { Text = text, ForeColor = color, Location = new Point(x, y),
                Size = new Size(width, height), TextAlign = ContentAlignment.MiddleLeft };
        }

        private static Button Button(string text, int x, int y, int width, bool primary)
        {
            var button = new Button { Text = text, FlatStyle = FlatStyle.Flat, BackColor = primary ? Highlight : Surface,
                ForeColor = primary ? Canvas : Ink, Location = new Point(x, y), Size = new Size(width, 35) };
            button.FlatAppearance.BorderColor = Color.FromArgb(57, 72, 94);
            button.FlatAppearance.MouseOverBackColor = primary ? Color.FromArgb(124, 192, 255) : Color.FromArgb(38, 51, 71);
            return button;
        }

        private void Browse(object sender, EventArgs args)
        {
            using (var folder = new FolderBrowserDialog { Description = "Select the folder containing steam.exe.",
                SelectedPath = path.Text, ShowNewFolderButton = false })
                if (folder.ShowDialog(this) == DialogResult.OK) path.Text = folder.SelectedPath;
        }

        private void RefreshInfo()
        {
            var ready = false;
            var installed = false;
            var older = false;
            try
            {
                var steam = new SteamFolder(path.Text, true);
                ready = true;
                var version = new Installation(steam).InstalledVersion();
                installed = version != null;
                older = installed && version > Data.VersionOf(BuildInfo.Version);
                details.Text = "Steam detected  ·  Millennium " + steam.FrameworkVersion + Environment.NewLine +
                    (installed ? "Steam Next " + version + " is installed." : "Ready to install the Steam Next theme.");
            }
            catch (Exception error) { details.Text = error.Message; }
            install.Enabled = !busy && ready && !older && !uninstallMode;
            uninstall.Enabled = !busy && installed;
            update.Enabled = !busy && installed && !uninstallMode;
            stock.Enabled = !busy && ready && !uninstallMode;
            remind.Enabled = !busy && !uninstallMode;
            official.Enabled = !busy;
            browse.Enabled = !busy;
            path.Enabled = !busy;
        }

        private void InstallEmbedded()
        {
            var steam = new SteamFolder(path.Text, true);
            var assembly = Assembly.GetExecutingAssembly();
            ThemePackage theme;
            using (var stream = assembly.GetManifestResourceStream("SteamNext.Theme"))
                theme = ThemePackage.ReadZip(Data.Read(stream, Data.MaxArchive));
            if (!theme.Version.Equals(Data.VersionOf(BuildInfo.Version)))
                throw new InvalidDataException("The setup version does not match the embedded theme.");
            if (!Desktop.CloseSteam(this, steam)) return;
            Apply(steam, theme);
        }

        private void Apply(SteamFolder steam, ThemePackage package)
        {
            new Installation(steam).Install(package);
            Desktop.Register(steam, package.Version, remind.Checked);
            RefreshInfo();
            if (MessageBox.Show(this, "Steam Next " + package.Version + " is active. Open Steam now?", "Steam Next",
                MessageBoxButtons.YesNo, MessageBoxIcon.Information) == DialogResult.Yes)
                System.Diagnostics.Process.Start(steam.Exe);
        }

        private async void CheckForUpdates(object sender, EventArgs args)
        {
            var remindAtLogon = remind.Checked;
            try
            {
                var steam = new SteamFolder(path.Text, true);
                var current = new Installation(steam).InstalledVersion();
                if (current == null) return;
                busy = true;
                RefreshInfo();
                details.Text = "Checking GitHub Releases…";
                var release = await ReleaseClient.Latest();
                if (release.Version <= current)
                {
                    MessageBox.Show(this, "Steam Next is up to date.", "Steam Next");
                    return;
                }
                if (MessageBox.Show(this, "Steam Next " + release.Version + " is available. Download and install it?",
                    "Steam Next update", MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes) return;
                details.Text = "Downloading and verifying the package…";
                var package = await ReleaseClient.Download(release);
                if (!Desktop.CloseSteam(this, steam)) return;
                remind.Checked = remindAtLogon;
                Apply(steam, package);
            }
            catch (Exception error) { Explain(error); }
            finally
            {
                busy = false;
                RefreshInfo();
            }
        }

        private void UseStock()
        {
            var steam = new SteamFolder(path.Text, true);
            if (MessageBox.Show(this, "Switch to the default Steam appearance? Steam Next will remain available.",
                "Restore the Steam appearance", MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes ||
                !Desktop.CloseSteam(this, steam)) return;
            new Installation(steam).UseStockAppearance();
            MessageBox.Show(this, "The default appearance will apply when Steam opens.", "Steam Next");
        }

        private void Uninstall()
        {
            var steam = new SteamFolder(path.Text, true);
            if (MessageBox.Show(this, "Remove Steam Next and restore the appearance selected before installation?",
                "Uninstall Steam Next", MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes ||
                !Desktop.CloseSteam(this, steam)) return;
            new Installation(steam).Uninstall();
            Desktop.Unregister();
            MessageBox.Show(this, "Steam Next was removed. You can open Steam again.", "Steam Next");
            Close();
        }

        private void Safe(Action action)
        {
            try { action(); }
            catch (Exception error) { Explain(error); }
        }

        private void Explain(Exception error)
        {
            MessageBox.Show(this, error is UnauthorizedAccessException ?
                "This location is write-protected. Run SteamNext-Setup as administrator or choose a writable Steam folder." :
                error.Message, "Steam Next", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        }
    }
}
