using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Windows.Forms;

namespace SteamNext.Setup
{
    internal sealed class BrandRail : Panel, ISetupBackdrop
    {
        private Bitmap backdrop;

        internal BrandRail()
        {
            BackColor = Palette.Rail;
            SetStyle(SetupPaint.NativeBuffer, false);
            SetStyle(SetupPaint.OwnerPaint, true);
            ResizeRedraw = true;
        }

        protected override void OnPaint(PaintEventArgs e) { PaintBackdrop(e.Graphics); }

        public void PaintBackdrop(Graphics graphics)
        {
            if (Width < 3 || Height < 3) return;
            if (backdrop == null || backdrop.Size != ClientSize)
            {
                if (backdrop != null) backdrop.Dispose();
                backdrop = new Bitmap(Width, Height);
                using (var g = Graphics.FromImage(backdrop)) PaintArt(g);
            }
            graphics.DrawImage(backdrop, ClientRectangle, ClientRectangle, GraphicsUnit.Pixel);
        }

        private void PaintArt(Graphics g)
        {
            g.SmoothingMode = SmoothingMode.AntiAlias;
            using (var background = new LinearGradientBrush(ClientRectangle, Color.FromArgb(13, 37, 65), Color.FromArgb(4, 19, 36), 38f))
                g.FillRectangle(background, ClientRectangle);

            Glow(g, new Rectangle(-165, -145, 355, 355), Color.FromArgb(86, 8, 134, 242));
            Glow(g, new Rectangle(Width / 2 - 135, 10, 270, 205), Color.FromArgb(86, 18, 120, 207));
            Glow(g, new Rectangle(Width - 175, Height - 128, 320, 265), Color.FromArgb(92, 3, 124, 237));

            var world = g.Save();
            g.TranslateTransform(-4, Math.Max(390, Height * .53f));
            g.RotateTransform(-14f);
            var canvas = new Rectangle(3, 0, Width + 64, 344);
            using (var frame = Palette.Rounded(canvas, 17))
            using (var fill = new LinearGradientBrush(canvas, Color.FromArgb(15, 51, 87), Color.FromArgb(7, 17, 33), 58f))
            using (var edge = new Pen(Color.FromArgb(135, 54, 139, 206), 1.2f))
            {
                g.FillPath(fill, frame);
                g.DrawPath(edge, frame);
            }

            Glow(g, new Rectangle(-48, -46, 137, 104), Color.FromArgb(170, 10, 141, 250));
            using (var blue = new SolidBrush(Color.FromArgb(25, 68, 110)))
            using (var pale = new SolidBrush(Color.FromArgb(32, 91, 146)))
            {
                g.FillRectangle(pale, 21, 21, 65, 6);
                g.FillRectangle(blue, 98, 21, 33, 6);
                g.FillRectangle(blue, 145, 21, 47, 6);
                g.FillRectangle(blue, 204, 21, 38, 6);
                for (int i = 0; i < 5; i++)
                    g.FillRectangle(i == 1 ? pale : blue, 21, 139 + 24 * i, 65 - 5 * (i % 3), 6);
            }
            var app = new Rectangle(19, 46, 68, 74);
            using (var shape = Palette.Rounded(app, 9))
            using (var fill = new LinearGradientBrush(app, Color.FromArgb(11, 54, 93), Color.FromArgb(8, 30, 51), 36f))
                g.FillPath(fill, shape);
            Glyphs.Draw(g, SetupGlyph.Steam, new RectangleF(37, 65, 33, 33), Color.FromArgb(118, 187, 229));
            Landscape(g, new Rectangle(103, 46, 135, 83), false);
            Landscape(g, new Rectangle(103, 141, 88, 83), true);
            Landscape(g, new Rectangle(200, 141, 75, 83), false);
            g.Restore(world);

            var bottom = new Rectangle(0, Math.Max(0, Height - 155), Width, Math.Min(155, Height));
            using (var shade = new LinearGradientBrush(bottom, Color.FromArgb(0, Palette.Rail), Color.FromArgb(221, 6, 23, 43), 90f))
                g.FillRectangle(shade, bottom);
            using (var line = new Pen(Color.FromArgb(68, 124, 188)))
                g.DrawLine(line, Width - 1, 0, Width - 1, Height);
        }

        private static void Glow(Graphics g, Rectangle halo, Color color)
        {
            using (var oval = new GraphicsPath())
            {
                oval.AddEllipse(halo);
                using (var fill = new PathGradientBrush(oval))
                {
                    fill.CenterColor = color;
                    fill.SurroundColors = new[] { Color.FromArgb(0, color) };
                    g.FillPath(fill, oval);
                }
            }
        }

        private static void Landscape(Graphics g, Rectangle bounds, bool silhouette)
        {
            using (var clip = Palette.Rounded(bounds, 7))
            using (var sky = new LinearGradientBrush(bounds, silhouette ? Color.FromArgb(41, 103, 160) : Color.FromArgb(69, 105, 164),
                silhouette ? Color.FromArgb(14, 45, 85) : Color.FromArgb(26, 53, 100), 78f))
            {
                var state = g.Save();
                g.SetClip(clip);
                g.FillPath(sky, clip);
                g.TranslateTransform(bounds.X, bounds.Y);
                g.ScaleTransform(bounds.Width / 100f, bounds.Height / 100f);
                using (var range = new SolidBrush(Color.FromArgb(95, 19, 43, 83)))
                using (var front = new SolidBrush(Color.FromArgb(225, 10, 30, 54)))
                using (var sun = new SolidBrush(Color.FromArgb(165, 155, 203, 233)))
                {
                    g.FillEllipse(sun, 69, 16, 15, 18);
                    g.FillPolygon(range, new[] { new Point(0, 78), new Point(19, 51), new Point(34, 58),
                        new Point(53, 30), new Point(76, 64), new Point(91, 45), new Point(100, 58), new Point(100, 100), new Point(0, 100) });
                    g.FillPolygon(front, new[] { new Point(0, 80), new Point(22, 70), new Point(41, 86), new Point(58, 68),
                        new Point(84, 74), new Point(100, 63), new Point(100, 100), new Point(0, 100) });
                    if (silhouette)
                    {
                        g.FillEllipse(front, 44, 42, 11, 12);
                        g.FillPolygon(front, new[] { new Point(43, 55), new Point(56, 54), new Point(62, 77), new Point(55, 76),
                            new Point(59, 100), new Point(50, 100), new Point(47, 80), new Point(43, 100), new Point(37, 100), new Point(39, 70) });
                    }
                }
                g.Restore(state);
            }
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing && backdrop != null) backdrop.Dispose();
            base.Dispose(disposing);
        }
    }
}
