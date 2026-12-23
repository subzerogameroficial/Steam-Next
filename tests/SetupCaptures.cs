using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Windows.Forms;

namespace SteamNext.Setup
{
    internal static class Captures
    {
        [STAThread]
        internal static void Main(string[] args)
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            var output = Path.GetFullPath(args[0]);
            Directory.CreateDirectory(output);
            var temp = Path.Combine(Path.GetTempPath(), "sn-capture-" + Guid.NewGuid().ToString("N"));
            Directory.CreateDirectory(temp);
            var original = Directory.GetCurrentDirectory();
            try
            {
                Directory.SetCurrentDirectory(temp);
                const string ready = "Steam de teste";
                const string missing = "Steam sem Millennium";
                var millennium = Directory.CreateDirectory(Path.Combine(ready, "millennium"));
                Directory.CreateDirectory(missing);
                File.WriteAllText(Path.Combine(ready, "steam.exe"), "fixture");
                File.WriteAllText(Path.Combine(missing, "steam.exe"), "fixture");
                File.Copy(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "TestMillennium.dll"),
                    Path.Combine(millennium.CreateSubdirectory("lib").FullName, "millennium.dll"));
                File.WriteAllText(Path.Combine(millennium.CreateSubdirectory("config").FullName, "config.json"),
                    "{\"themes\":{\"activeTheme\":\"default\"}}");
                millennium.CreateSubdirectory("themes");

                using (var form = new SetupWindow(false, ready, new SetupOptions { Backup = true }))
                {
                    Show(form, 1184, 850);
                    VerifyAction(form, "Instalar tema", true);
                    VerifyLayout(form);
                    VerifyFixedWindow(form);
                    Save(form, output, "01-pronto-para-instalar.png");
                }

                using (var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("SteamNext.Theme"))
                    new Installation(new SteamFolder(ready, true)).Install(ThemePackage.ReadZip(Data.Read(stream, Data.MaxArchive)), true, true);
                var options = new SetupOptions { Backup = true, Notify = true };
                int writes = 0;
                bool consent = false;
                using (var form = new SetupWindow(false, ready, options, value => writes++, () => consent))
                {
                    Show(form, 1184, 850);
                    VerifyAction(form, "Reinstalar tema", true);
                    var advanced = Descendants(form).OfType<Button>().Single(button => button.Text == "Opções avançadas");
                    var backup = Descendants(form).OfType<CheckBox>().Single(check => check.Text == "Criar backup antes de aplicar");
                    advanced.PerformClick();
                    if (backup.Visible) throw new InvalidOperationException("Advanced options did not collapse.");
                    advanced.PerformClick();
                    if (!backup.Visible) throw new InvalidOperationException("Advanced options did not expand.");
                    var controls = Descendants(form).OfType<SwitchButton>().Where(c => c.Square).ToDictionary(c => c.Text);
                    var automatic = controls["Atualizações automáticas"];
                    var safe = controls["Modo seguro"];
                    var preserve = controls["Manter o tema atual"];
                    var settings = controls["Abrir configurações após instalar"];
                    var logs = controls["Logs detalhados locais"];
                    automatic.Checked = true;
                    if (automatic.Checked || options.Automatic || writes != 0) throw new Exception("Autoupdate without consent.");
                    consent = true;
                    backup.Checked = false;
                    automatic.Checked = preserve.Checked = logs.Checked = settings.Checked = true;
                    safe.Checked = true;
                    if (writes != 6 || options.Backup || !options.Automatic || !options.SafeMode || !options.KeepCurrent ||
                        !options.OpenSettings || !options.Detailed || automatic.Enabled || settings.Enabled || preserve.Enabled)
                        throw new Exception("Advanced settings or safe mode failed.");
                    safe.Checked = false;
                    if (!automatic.Enabled || !settings.Enabled || !preserve.Enabled) throw new Exception("Preferences stayed disabled.");
                    automatic.Checked = preserve.Checked = logs.Checked = settings.Checked = false;
                    backup.Checked = true;
                    Page(form).AutoScrollPosition = Point.Empty;
                    VerifyRepaint(form);
                    Save(form, output, "02-instalado-preferencias.png");
                }

                using (var form = new SetupWindow(false, missing, new SetupOptions { Backup = true }))
                {
                    Show(form, 920, 672);
                    VerifyAction(form, "Millennium + tema", true);
                    VerifyAction(form, "Guia do Millennium ↗", true);
                    VerifyLayout(form);
                    Save(form, output, "03-millennium-ausente.png");
                    CaptionAction(form, "Fechar").PerformClick();
                    if (!form.IsDisposed) throw new InvalidOperationException("The custom close button did not close the setup.");
                }

                using (var modal = SetupWindow.CreateLicenseModal(() => { }))
                {
                    Show(modal, 640, 515);
                    Save(modal, output, "04-licenca.png");
                }
            }
            finally
            {
                Directory.SetCurrentDirectory(original);
                Directory.Delete(temp, true);
            }
        }

        private static void Show(Form form, int width, int height)
        {
            form.StartPosition = FormStartPosition.Manual;
            form.Location = new Point(-16000, -16000);
            form.Size = new Size(width, height);
            form.Show();
            Application.DoEvents();
        }

        private static void Save(Form form, string output, string file)
        {
            form.PerformLayout();
            Application.DoEvents();
            using (var image = new Bitmap(form.Width, form.Height))
            {
                form.DrawToBitmap(image, new Rectangle(Point.Empty, image.Size));
                image.Save(Path.Combine(output, file), ImageFormat.Png);
            }
        }

        private static Bitmap Render(Form form)
        {
            var image = new Bitmap(form.Width, form.Height);
            form.DrawToBitmap(image, new Rectangle(Point.Empty, image.Size));
            return image;
        }

        private static void VerifyRepaint(Form form)
        {
            var sensitive = Descendants(form).Where(control => control is SwitchButton || control is ActionButton ||
                control is Button && (control.AccessibleName == "Minimizar" || control.AccessibleName == "Fechar"));
            using (var clean = Render(form))
                foreach (var control in sensitive.Where(item => item.Visible && item.Enabled))
                {
                    var action = control as ActionButton;
                    PaintMouse(control, "OnMouseEnter");
                    using (var hovered = Render(form))
                    {
                        var area = form.RectangleToClient(control.RectangleToScreen(control.ClientRectangle));
                        AssertPixels(clean, hovered, area);
                        if (action != null && clean.GetPixel(area.Left + 11, area.Top + 5) == hovered.GetPixel(area.Left + 11, area.Top + 5))
                            throw new InvalidOperationException("The hover fixture did not change the action's own fill.");
                    }
                    PaintMouse(control, "OnMouseLeave");
                    using (var restored = Render(form)) AssertPixels(clean, restored, Rectangle.Empty);
                }
        }

        private static void PaintMouse(Control control, string eventName)
        {
            control.GetType().GetMethod(eventName, BindingFlags.NonPublic | BindingFlags.Instance)
                .Invoke(control, new object[] { EventArgs.Empty });
            control.Refresh();
            Application.DoEvents();
        }

        private static void AssertPixels(Bitmap first, Bitmap second, Rectangle allowedChange)
        {
            for (var y = 4; y < first.Height; y += 5)
                for (var x = 4; x < first.Width; x += 5)
                    if (!allowedChange.Contains(x, y) && first.GetPixel(x, y) != second.GetPixel(x, y))
                        throw new InvalidOperationException("Hover repainted an unrelated area at " + x + ", " + y + ".");
        }

        private static void VerifyAction(Form form, string label, bool expected)
        {
            var button = Descendants(form).OfType<Button>().Single(control => control.Text == label);
            if (button.Enabled != expected || !button.Visible || !button.TabStop)
                throw new InvalidOperationException("Unexpected action state: " + label);
        }

        private static void VerifyLayout(Form form)
        {
            var field = Descendants(form).OfType<TextBox>().Single();
            var frame = field.Parent;
            if (frame.Parent.Controls.Cast<Control>().Any(c => c != frame && c.Visible && c.Bounds.IntersectsWith(frame.Bounds)) ||
                field.Top < 3 || field.Bottom > frame.ClientSize.Height - 3)
                throw new Exception("The Steam path field is obstructed.");
            var main = Page(form);
            if (main.HorizontalScroll.Visible || main.Controls.Cast<Control>().Any(card => card.Right > main.ClientSize.Width || card.Left < 0))
                throw new InvalidOperationException("Unexpected horizontal overflow at " + form.Size);
        }

        private static Panel Page(Form form)
        {
            return form.Controls.OfType<Panel>().Single(panel => panel.Dock == DockStyle.Fill);
        }

        private static Button CaptionAction(Form form, string name)
        {
            return Descendants(form).OfType<Button>().Single(control => control.AccessibleName == name);
        }

        private static void VerifyFixedWindow(Form form)
        {
            var maximize = CaptionAction(form, "Maximizar (desativado)");
            if (maximize.Enabled || maximize.TabStop) throw new InvalidOperationException("The maximize control is active.");
            var style = GetWindowLong(form.Handle, -16);
            if ((style & (0x00040000 | 0x00010000)) != 0)
                throw new InvalidOperationException("The window advertises a resize frame or a maximize button to Windows.");
            var original = form.Size;
            form.Size = new Size(original.Width - 80, original.Height - 80);
            SendMessage(form.Handle, 0x0112, new IntPtr(0xF030), IntPtr.Zero);
            SendMessage(form.Handle, 0x0112, new IntPtr(0xF000), IntPtr.Zero);
            Application.DoEvents();
            if (form.Size != original || form.WindowState != FormWindowState.Normal)
                throw new InvalidOperationException("The setup accepted a resize or maximize command.");
            CaptionAction(form, "Minimizar").PerformClick();
            if (form.WindowState != FormWindowState.Minimized)
                throw new InvalidOperationException("The custom minimize button did not minimize the setup.");
            form.WindowState = FormWindowState.Normal;
            form.Location = new Point(-16000, -16000);
            Application.DoEvents();
        }

        [DllImport("user32.dll", EntryPoint = "GetWindowLongW")]
        private static extern int GetWindowLong(IntPtr handle, int index);

        [DllImport("user32.dll", EntryPoint = "SendMessageW")]
        private static extern IntPtr SendMessage(IntPtr handle, int message, IntPtr wParam, IntPtr lParam);

        private static System.Collections.Generic.IEnumerable<Control> Descendants(Control parent)
        {
            foreach (Control control in parent.Controls)
            {
                yield return control;
                foreach (var child in Descendants(control)) yield return child;
            }
        }
    }
}
