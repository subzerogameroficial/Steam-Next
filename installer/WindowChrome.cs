using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Windows.Forms;

namespace SteamNext.Setup
{
    internal class FixedSetupWindow : Form
    {
        private const int WindowSystemCommand = 0x0112;
        private const int MaximizeCommand = 0xF030;
        private const int ResizeCommand = 0xF000;
        private const int ResizableFrame = 0x00040000;
        private const int MaximizeBoxStyle = 0x00010000;

        protected FixedSetupWindow()
        {
            FormBorderStyle = FormBorderStyle.None;
            MaximizeBox = false;
            MinimizeBox = true;
            SizeGripStyle = SizeGripStyle.Hide;
            Padding = new Padding(1);
            SetStyle(ControlStyles.ResizeRedraw, true);
        }

        protected override void OnLoad(EventArgs e)
        {
            var area = Screen.FromRectangle(Bounds).WorkingArea;
            Size = new Size(Math.Min(Width, area.Width - 16), Math.Min(Height, area.Height - 16));
            if (StartPosition == FormStartPosition.CenterScreen)
                Location = new Point(area.Left + (area.Width - Width) / 2, area.Top + (area.Height - Height) / 2);
            MinimumSize = MaximumSize = Size;
            base.OnLoad(e);
        }

        protected override CreateParams CreateParams
        {
            get
            {
                var frame = base.CreateParams;
                frame.Style &= ~(ResizableFrame | MaximizeBoxStyle);
                return frame;
            }
        }

        protected override void WndProc(ref Message message)
        {
            if (message.Msg == WindowSystemCommand)
            {
                var command = message.WParam.ToInt64() & 0xFFF0;
                if (command == MaximizeCommand || command == ResizeCommand)
                {
                    message.Result = IntPtr.Zero;
                    return;
                }
            }
            base.WndProc(ref message);
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            base.OnPaint(e);
            using (var outline = new Pen(Palette.Border))
                e.Graphics.DrawRectangle(outline, 0, 0, ClientSize.Width - 1, ClientSize.Height - 1);
        }
    }

    internal sealed class SetupCaption : Panel, ISetupBackdrop
    {
        private readonly Form window;
        private Point? grab;

        internal SetupCaption(Form window)
        {
            this.window = window;
            Height = 49;
            Dock = DockStyle.Top;
            SetStyle(SetupPaint.NativeBuffer, false);
            SetStyle(SetupPaint.OwnerPaint, true);
            ResizeRedraw = true;
            BackColor = Palette.Background;

            var brand = new GlyphView(SetupGlyph.Brand) { Location = new Point(18, 11), Size = new Size(29, 27) };
            var title = Palette.Label(window.Text, 12, true);
            title.Location = new Point(55, 1);
            title.Size = new Size(310, 46);

            var actions = new SetupFlow {
                Dock = DockStyle.Right, FlowDirection = FlowDirection.LeftToRight, WrapContents = false,
                BackColor = Palette.Background, Padding = new Padding(0, 3, 6, 0), Width = 150
            };
            actions.Controls.Add(new CaptionButton(SetupGlyph.Minimize, "Minimizar", () => window.WindowState = FormWindowState.Minimized));
            actions.Controls.Add(new CaptionButton(SetupGlyph.Maximize, "Maximizar (desativado)") { Enabled = false, TabStop = false });
            actions.Controls.Add(new CaptionButton(SetupGlyph.Close, "Fechar", window.Close));
            Controls.AddRange(new Control[] { brand, title, actions });
            foreach (var control in new Control[] { this, brand, title })
            {
                control.MouseDown += BeginDrag;
                control.MouseMove += Drag;
                control.MouseUp += EndDrag;
                control.MouseCaptureChanged += (s, e) => { if (!((Control)s).Capture) grab = null; };
            }
        }

        protected override void OnPaint(PaintEventArgs e) { PaintBackdrop(e.Graphics); }

        public void PaintBackdrop(Graphics graphics)
        {
            if (Width <= 0 || Height <= 0) return;
            using (var brush = new LinearGradientBrush(ClientRectangle, Color.FromArgb(20, 46, 73), Palette.Background, 0f))
                graphics.FillRectangle(brush, ClientRectangle);
            using (var line = new Pen(Palette.Border))
                graphics.DrawLine(line, 0, Height - 1, Width, Height - 1);
        }

        private void BeginDrag(object sender, MouseEventArgs e)
        {
            if (e.Button != MouseButtons.Left || e.Clicks != 1) return;
            var point = Cursor.Position;
            ((Control)sender).Capture = true;
            grab = new Point(point.X - window.Left, point.Y - window.Top);
        }

        private void Drag(object sender, MouseEventArgs e)
        {
            if (!grab.HasValue || !((Control)sender).Capture) return;
            var point = Cursor.Position;
            var area = Screen.FromPoint(point).WorkingArea;
            window.Location = new Point(
                Math.Max(area.Left - window.Width + 155, Math.Min(point.X - grab.Value.X, area.Right - 155)),
                Math.Max(area.Top, Math.Min(point.Y - grab.Value.Y, area.Bottom - Height)));
        }

        private void EndDrag(object sender, MouseEventArgs e)
        {
            if (e.Button != MouseButtons.Left) return;
            grab = null;
            ((Control)sender).Capture = false;
        }

        private sealed class CaptionButton : Button
        {
            private readonly SetupGlyph icon;
            private bool hover;

            internal CaptionButton(SetupGlyph icon, string label, Action click = null)
            {
                this.icon = icon;
                AccessibleName = label;
                AccessibleDescription = icon == SetupGlyph.Maximize ? "Esta janela tem tamanho fixo." : label;
                Size = new Size(44, 42);
                Margin = new Padding(2, 0, 2, 0);
                FlatStyle = FlatStyle.Flat;
                FlatAppearance.BorderSize = 0;
                SetStyle(SetupPaint.NativeBuffer, false);
                SetStyle(SetupPaint.OwnerPaint, true);
                BackColor = Palette.Background;
                if (click != null) Click += (s, e) => click();
            }

            protected override void OnMouseEnter(EventArgs e) { base.OnMouseEnter(e); hover = true; Invalidate(); }
            protected override void OnMouseLeave(EventArgs e) { base.OnMouseLeave(e); hover = false; Invalidate(); }

            protected override void OnPaint(PaintEventArgs e) { SetupPaint.Draw(this, e.Graphics, DrawFace); }

            private void DrawFace(Graphics graphics)
            {
                graphics.SmoothingMode = SmoothingMode.AntiAlias;
                using (var shape = Palette.Rounded(Rectangle.Inflate(ClientRectangle, -2, -4), 8))
                {
                    if (Enabled && (hover || Focused))
                    {
                        using (var fill = new SolidBrush(icon == SetupGlyph.Close && hover ? Color.FromArgb(159, 43, 62) : Palette.Hover))
                            graphics.FillPath(fill, shape);
                    }
                    if (Focused && ShowFocusCues)
                    {
                        using (var focus = new Pen(Palette.Cyan)) graphics.DrawPath(focus, shape);
                    }
                }
                var color = Enabled ? Palette.Text : Palette.Disabled;
                Glyphs.Draw(graphics, icon, new RectangleF((Width - 18) / 2f, (Height - 18) / 2f, 18, 18), color);
            }
        }
    }
}
