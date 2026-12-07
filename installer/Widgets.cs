using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Runtime.InteropServices;
using System.Windows.Forms;

namespace SteamNext.Setup
{
    internal sealed class StatusChip : Label
    {
        private readonly SetupGlyph icon;
        private Color tint = Palette.Muted;

        internal StatusChip(SetupGlyph icon)
        {
            this.icon = icon;
            SetStyle(SetupPaint.NativeBuffer, false);
            SetStyle(SetupPaint.OwnerPaint, true);
            BackColor = Palette.Background;
            Font = new Font("Segoe UI", 9.5f, FontStyle.Bold);
        }

        internal void Set(string message, Color color)
        {
            Text = message;
            tint = color;
            Invalidate();
        }

        protected override void OnPaint(PaintEventArgs e) { SetupPaint.Draw(this, e.Graphics, DrawChip); }

        private void DrawChip(Graphics graphics)
        {
            if (Width < 3 || Height < 3) return;
            graphics.SmoothingMode = SmoothingMode.AntiAlias;
            var bounds = Rectangle.Inflate(ClientRectangle, -1, -1);
            using (var shape = Palette.Rounded(bounds, 11))
            using (var fill = new LinearGradientBrush(bounds, tint == Palette.Green ? Color.FromArgb(13, 48, 52) : Palette.Surface, Palette.Background, 19f))
            using (var edge = new Pen(Color.FromArgb(150, tint)))
            using (var point = new SolidBrush(tint))
            {
                graphics.FillPath(fill, shape);
                graphics.DrawPath(edge, shape);
                if (icon == SetupGlyph.None)
                {
                    TextRenderer.DrawText(graphics, Text, Font, ClientRectangle, Palette.Text,
                        TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter);
                    return;
                }
                var iconSize = Width >= 142 ? 23 : 18;
                Glyphs.Draw(graphics, icon, new RectangleF(10, (Height - iconSize) / 2f, iconSize, iconSize), Palette.Text);
                var left = 15 + iconSize;
                if (Width >= 142)
                {
                    graphics.FillEllipse(point, left, (Height - 14) / 2f, 14, 14);
                    Glyphs.Draw(graphics, tint == Palette.Green ? SetupGlyph.Check : SetupGlyph.Info,
                        new RectangleF(left + 1, (Height - 12) / 2f, 12, 12), Palette.Background);
                    left += 21;
                }
                var text = new Rectangle(left, 0, Math.Max(1, Width - left - 6), Height);
                TextRenderer.DrawText(graphics, Text, Font, text, Palette.Text, TextFormatFlags.Left |
                    TextFormatFlags.VerticalCenter | TextFormatFlags.WordBreak | TextFormatFlags.EndEllipsis |
                    TextFormatFlags.NoPadding | TextFormatFlags.NoPrefix);
            }
        }
    }

    internal sealed class SwitchButton : CheckBox
    {
        internal string Detail;
        internal bool Square;
        internal SwitchButton()
        {
            SetStyle(SetupPaint.NativeBuffer, false);
            SetStyle(SetupPaint.OwnerPaint, true);
            BackColor = Palette.Background;
            Cursor = Cursors.Hand;
            Font = new Font("Segoe UI", 9f);
        }

        protected override void OnPaint(PaintEventArgs e) { SetupPaint.Draw(this, e.Graphics, DrawSwitch); }

        private void DrawSwitch(Graphics graphics)
        {
            graphics.SmoothingMode = SmoothingMode.AntiAlias;
            var h = Math.Max(17, Font.Height + 2);
            var y = String.IsNullOrEmpty(Detail) ? (Height - h) / 2 : 4;
            var track = new Rectangle(2, y, Square ? h : 2 * h, h);
            using (var shape = Palette.Rounded(track, Square ? 5 : h / 2))
            using (var fill = new SolidBrush(Checked && Enabled ? Palette.Blue : Palette.Raised))
            using (var edge = new Pen(Focused ? Palette.Cyan : Palette.Border))
            using (var knob = new SolidBrush(Checked && Enabled ? Palette.Text : Palette.Muted))
            {
                graphics.FillPath(fill, shape);
                graphics.DrawPath(edge, shape);
                if (!Square) graphics.FillEllipse(knob, track.Left + (Checked ? h + 3 : 3), y + 3, h - 6, h - 6);
                else if (Checked) Glyphs.Draw(graphics, SetupGlyph.Check, new RectangleF(track.X + 1, y + 1, h - 2, h - 2), Palette.Background);
            }
            var width = Math.Max(1, Width - track.Right - 13);
            var r = new Rectangle(track.Right + 9, 0, width, String.IsNullOrEmpty(Detail) ? Height : 21);
            TextRenderer.DrawText(graphics, Text, Font, r, Enabled ? Palette.Text : Palette.Disabled,
                TextFormatFlags.Left | TextFormatFlags.VerticalCenter | TextFormatFlags.EndEllipsis | TextFormatFlags.NoPrefix);
            if (!String.IsNullOrEmpty(Detail))
                TextRenderer.DrawText(graphics, Detail, Font, new Rectangle(r.X, 20, width, Height - 20), Palette.Muted,
                    TextFormatFlags.Left | TextFormatFlags.Top | TextFormatFlags.EndEllipsis | TextFormatFlags.NoPrefix);
        }
    }

    internal class SetupDialog : Form
    {
        protected override void OnHandleCreated(EventArgs e)
        {
            base.OnHandleCreated(e);
            if (SystemInformation.HighContrast) return;
            SetFrameAttribute(Handle, 20, 1);
            SetFrameAttribute(Handle, 35, ColorTranslator.ToWin32(Palette.Rail));
            SetFrameAttribute(Handle, 36, ColorTranslator.ToWin32(Palette.Text));
        }

        private static void SetFrameAttribute(IntPtr hwnd, int attribute, int value)
        {
            DwmSetWindowAttribute(hwnd, attribute, ref value, sizeof(int));
        }

        [DllImport("dwmapi.dll")]
        private static extern int DwmSetWindowAttribute(IntPtr hwnd, int attribute, ref int value, int size);
    }

    internal sealed class TextModal : SetupDialog
    {
        internal TextModal(string title, string subtitle, string body, string confirm, string link, Action open)
        {
            Text = title;
            BackColor = Palette.Background;
            ForeColor = Palette.Text;
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            AutoScaleMode = AutoScaleMode.Dpi;
            StartPosition = FormStartPosition.CenterParent;
            ClientSize = new Size(620, 492);
            MinimumSize = new Size(420, 355);
            MinimizeBox = false;
            MaximizeBox = false;
            ShowInTaskbar = false;

            var layout = new SetupTable { Dock = DockStyle.Fill, RowCount = 4, ColumnCount = 1, Padding = new Padding(22, 12, 22, 8) };
            layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 47));
            layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 34));
            layout.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
            layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 58));
            Controls.Add(layout);
            var heading = Palette.Label(title, 24, true);
            var caption = Palette.Label(subtitle, 10, true, Palette.Blue);
            heading.Dock = caption.Dock = DockStyle.Fill;
            layout.Controls.Add(heading, 0, 0);
            layout.Controls.Add(caption, 0, 1);
            var frame = new Panel { Dock = DockStyle.Fill, BackColor = Palette.Surface, Padding = new Padding(13) };
            var reader = new TextBox { Text = body.Replace("\r\n", "\n").Replace("\n", "\r\n"),
                Font = new Font("Segoe UI", 10.5f), Dock = DockStyle.Fill, BackColor = Palette.Surface,
                ForeColor = Palette.Text, Multiline = true, ReadOnly = true, ScrollBars = ScrollBars.Vertical,
                BorderStyle = BorderStyle.None, AccessibleName = title + " — texto completo" };
            frame.Controls.Add(reader);
            layout.Controls.Add(frame, 0, 2);
            var buttons = new SetupFlow { Dock = DockStyle.Fill, FlowDirection = FlowDirection.RightToLeft,
                WrapContents = false, Padding = new Padding(0, 9, 0, 0) };
            var accept = new ActionButton(confirm, (s, e) => DialogResult = DialogResult.OK, true) { Width = 169 };
            var close = new ActionButton("Voltar", (s, e) => DialogResult = DialogResult.Cancel) { Width = 86 };
            var browse = new ActionButton(link, (s, e) => open()) { Width = 158 };
            buttons.Controls.AddRange(new Control[] { accept, close, browse });
            layout.Controls.Add(buttons, 0, 3);
            CancelButton = close;
            ActiveControl = confirm == "OK" ? accept : close;
        }
    }
}
