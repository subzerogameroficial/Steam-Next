using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Windows.Forms;

namespace SteamNext.Setup
{
    internal static class Palette
    {
        internal static readonly Color Background = Color.FromArgb(7, 17, 31);
        internal static readonly Color Rail = Color.FromArgb(8, 27, 47);
        internal static readonly Color Surface = Color.FromArgb(15, 32, 51);
        internal static readonly Color Raised = Color.FromArgb(22, 43, 65);
        internal static readonly Color Hover = Color.FromArgb(31, 61, 89);
        internal static readonly Color Border = Color.FromArgb(61, 91, 121);
        internal static readonly Color Text = Color.FromArgb(245, 247, 250);
        internal static readonly Color Muted = Color.FromArgb(169, 191, 214);
        internal static readonly Color Blue = Color.FromArgb(56, 169, 255);
        internal static readonly Color Cyan = Color.FromArgb(110, 231, 255);
        internal static readonly Color Green = Color.FromArgb(99, 236, 188);
        internal static readonly Color Amber = Color.FromArgb(251, 191, 36);
        internal static readonly Color Red = Color.FromArgb(251, 123, 123);
        internal static readonly Color Disabled = Color.FromArgb(129, 139, 155);

        internal static Label Label(string value, float size = 10, bool strong = false, Color? color = null)
        {
            return new SetupLabel {
                Text = value, ForeColor = color ?? Text, Font = new Font("Segoe UI", size, strong ? FontStyle.Bold : FontStyle.Regular),
                TextAlign = ContentAlignment.MiddleLeft, AutoEllipsis = false, BackColor = Background
            };
        }

        internal static GraphicsPath Rounded(Rectangle r, int radius)
        {
            var p = new GraphicsPath();
            var d = Math.Min(Math.Min(r.Width, r.Height), radius * 2);
            if (d < 2) { p.AddRectangle(r); return p; }
            p.AddArc(r.X, r.Y, d, d, 180, 90);
            p.AddArc(r.Right - d, r.Y, d, d, 270, 90);
            p.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90);
            p.AddArc(r.X, r.Bottom - d, d, d, 90, 90);
            p.CloseFigure();
            return p;
        }

        internal static void Mark(Graphics g, Rectangle r, Color color)
        {
            if (r.Width < 2 || r.Height < 2) return;
            var draw = g.Save();
            g.TranslateTransform(r.X, r.Y);
            g.ScaleTransform(r.Width / 100f, r.Height / 100f);
            using (var upper = new GraphicsPath())
            using (var lower = new GraphicsPath())
            {
                upper.AddBezier(9, 59, 2, 36, 25, 13, 50, 13);
                upper.AddLine(96, 13, 76, 33);
                upper.AddLine(76, 33, 48, 33);
                upper.AddBezier(48, 33, 33, 33, 26, 42, 27, 54);
                upper.AddBezier(27, 54, 27, 62, 28, 65, 29, 67);
                upper.AddBezier(29, 67, 22, 67, 13, 64, 9, 59);
                upper.CloseFigure();

                lower.AddBezier(73, 42, 90, 45, 91, 63, 77, 77);
                lower.AddBezier(77, 77, 65, 90, 53, 92, 42, 92);
                lower.AddLine(42, 92, 4, 92);
                lower.AddLine(4, 92, 24, 72);
                lower.AddLine(24, 72, 50, 72);
                lower.AddBezier(50, 72, 65, 72, 72, 63, 73, 42);
                lower.CloseFigure();
                using (var fill = new LinearGradientBrush(new Rectangle(0, 11, 100, 64), Palette.Cyan, Color.FromArgb(42, 91, 249), 75f))
                using (var reverse = new LinearGradientBrush(new Rectangle(0, 34, 100, 65), Color.FromArgb(47, 83, 246), color, 128f))
                using (var rim = new Pen(Color.FromArgb(175, 173, 231, 255), 1.05f))
                {
                    g.FillPath(fill, upper);
                    g.FillPath(reverse, lower);
                    g.DrawPath(rim, upper);
                    g.DrawPath(rim, lower);
                }
            }
            g.Restore(draw);
        }
    }

    internal class SurfaceCard : Panel, ISetupBackdrop
    {
        internal bool Gradient;
        internal bool Bare;
        internal bool InheritBackdrop;
        internal Color? Accent;
        internal SurfaceCard()
        {
            SetStyle(SetupPaint.NativeBuffer, false);
            SetStyle(SetupPaint.OwnerPaint, true);
            BackColor = Palette.Background;
            ResizeRedraw = true;
        }

        protected override void OnPaint(PaintEventArgs e) { PaintBackdrop(e.Graphics); }

        public void PaintBackdrop(Graphics graphics)
        {
            if (InheritBackdrop) SetupPaint.Backdrop(this, graphics);
            else SetupPaint.Fill(graphics, ClientRectangle, BackColor);
            if (Bare || Width < 3 || Height < 3) return;
            graphics.SmoothingMode = SmoothingMode.AntiAlias;
            var bounds = Rectangle.Inflate(ClientRectangle, -1, -1);
            using (var shape = Palette.Rounded(bounds, 13))
            using (Brush brush = Gradient || Accent.HasValue
                ? (Brush)new LinearGradientBrush(bounds, Accent.HasValue && Accent.Value == Palette.Green ? Color.FromArgb(16, 55, 64) : Palette.Raised,
                    Palette.Surface, 14f)
                : new SolidBrush(Palette.Surface))
            using (var border = new Pen(Accent.HasValue ? Color.FromArgb(130, Accent.Value) : Palette.Border))
            {
                graphics.FillPath(brush, shape);
                graphics.DrawPath(border, shape);
            }
        }
    }

    internal sealed class ActionButton : Button
    {
        internal bool Primary;
        internal bool Destructive;
        internal bool AlignLeft;
        internal SetupGlyph Glyph;
        internal SetupGlyph EndGlyph;
        private bool hover;

        internal ActionButton(string text, EventHandler action, bool primary = false)
        {
            Text = text;
            AccessibleName = text;
            Click += action;
            Primary = primary;
            Cursor = Cursors.Hand;
            FlatStyle = FlatStyle.Flat;
            FlatAppearance.BorderSize = 0;
            Font = new Font("Segoe UI", 9.75f, FontStyle.Bold);
            Height = 38;
            Margin = new Padding(0, 0, 8, 7);
            Padding = new Padding(13, 0, 13, 0);
            SetStyle(SetupPaint.NativeBuffer, false);
            SetStyle(SetupPaint.OwnerPaint, true);
            BackColor = Palette.Background;
        }

        protected override void OnMouseEnter(EventArgs e) { base.OnMouseEnter(e); hover = true; Invalidate(); }
        protected override void OnMouseLeave(EventArgs e) { base.OnMouseLeave(e); hover = false; Invalidate(); }
        protected override void OnGotFocus(EventArgs e) { base.OnGotFocus(e); Invalidate(); }
        protected override void OnLostFocus(EventArgs e) { base.OnLostFocus(e); Invalidate(); }

        protected override void OnPaint(PaintEventArgs e) { SetupPaint.Draw(this, e.Graphics, DrawFace); }

        private void DrawFace(Graphics graphics)
        {
            if (Width < 4 || Height < 4) return;
            graphics.SmoothingMode = SmoothingMode.AntiAlias;
            var r = new Rectangle(1, 1, Width - 3, Height - 3);
            Color fill = !Enabled ? Palette.Surface : Primary ? (hover ? Color.FromArgb(21, 164, 245) : Color.FromArgb(7, 127, 234)) :
                hover ? Palette.Hover : Palette.Raised;
            Color ink = !Enabled ? Palette.Disabled : Destructive ? Palette.Red : Palette.Text;
            using (var path = Palette.Rounded(r, 10))
            using (var bg = new LinearGradientBrush(r, fill, Primary && Enabled ? Color.FromArgb(8, 71, 190) : Color.FromArgb(13, 29, 46), 62f))
            using (var stroke = new Pen(Focused && ShowFocusCues ? Palette.Cyan : Primary && Enabled ? Palette.Blue : Palette.Border, Primary && Enabled ? 1.6f : 1f))
            {
                graphics.FillPath(bg, path);
                graphics.DrawPath(stroke, path);
            }
            const int iconWidth = 18, gap = 9, gutter = 11;
            var flags = TextFormatFlags.SingleLine | TextFormatFlags.NoPrefix | TextFormatFlags.NoPadding;
            var iconSpace = Glyph == SetupGlyph.None ? 0 : iconWidth + gap;
            var endSpace = EndGlyph == SetupGlyph.None ? 0 : iconWidth + gap;
            var textWidth = TextRenderer.MeasureText(graphics, Text, Font, new Size(32767, Height), flags).Width + 2;
            var used = Math.Min(Width - gutter * 2 - endSpace, textWidth + iconSpace);
            var start = AlignLeft ? gutter : Math.Max(gutter, (Width - used) / 2);
            var label = new Rectangle(start + iconSpace, 0, Math.Max(1, Width - start - iconSpace - gutter - endSpace), Height);
            Glyphs.Draw(graphics, Glyph, new RectangleF(start, (Height - iconWidth) / 2f, iconWidth, iconWidth), ink);
            Glyphs.Draw(graphics, EndGlyph, new RectangleF(Width - gutter - iconWidth, (Height - iconWidth) / 2f, iconWidth, iconWidth), ink);
            TextRenderer.DrawText(graphics, Text, Font, label, ink, flags | TextFormatFlags.VerticalCenter | TextFormatFlags.EndEllipsis);
        }
    }
}
