using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Windows.Forms;

namespace SteamNext.Setup
{
    internal enum SetupGlyph { None, Brand, Steam, Millennium, Folder, Download, Refresh, Restore, Trash, Settings, Chevron, ChevronUp, Check, Info, Minimize, Maximize, Close }

    internal static class Glyphs
    {
        internal static void Draw(Graphics g, SetupGlyph glyph, RectangleF bounds, Color color)
        {
            if (glyph == SetupGlyph.None || bounds.Width <= 0) return;
            if (glyph == SetupGlyph.Brand)
            {
                Palette.Mark(g, Rectangle.Round(bounds), color);
                return;
            }
            var state = g.Save();
            g.TranslateTransform(bounds.Left, bounds.Top);
            g.ScaleTransform(bounds.Width / 24f, bounds.Height / 24f);
            using (var pen = new Pen(color, 1.7f) { StartCap = LineCap.Round, EndCap = LineCap.Round, LineJoin = LineJoin.Round })
            using (var fill = new SolidBrush(color))
            {
                switch (glyph)
                {
                    case SetupGlyph.Steam:
                        g.FillEllipse(fill, 1, 1, 22, 22);
                        using (var cut = new Pen(Palette.Background, 2.8f) { StartCap = LineCap.Round, EndCap = LineCap.Round })
                        {
                            g.DrawLine(cut, 2, 15, 8, 18);
                            g.DrawLine(cut, 9, 17, 15, 10);
                            g.DrawEllipse(cut, 12, 4, 8, 8);
                            g.DrawEllipse(cut, 6, 14, 6, 6);
                        }
                        break;
                    case SetupGlyph.Millennium:
                        g.FillPolygon(fill, new[] { new PointF(2, 20), new PointF(4, 4), new PointF(8, 4), new PointF(12, 12),
                            new PointF(16, 4), new PointF(21, 4), new PointF(22, 20), new PointF(18, 20), new PointF(17, 11),
                            new PointF(12, 18), new PointF(7, 11), new PointF(6, 20) });
                        break;
                    case SetupGlyph.Folder:
                        g.DrawPolygon(pen, new[] { new PointF(2, 5), new PointF(9, 5), new PointF(12, 8), new PointF(22, 8),
                            new PointF(22, 20), new PointF(2, 20) });
                        break;
                    case SetupGlyph.Download:
                        g.DrawLine(pen, 12, 3, 12, 15);
                        Line(g, pen, 7, 10, 12, 15, 17, 10);
                        Line(g, pen, 3, 16, 3, 21, 21, 21, 21, 16);
                        break;
                    case SetupGlyph.Refresh:
                        g.DrawArc(pen, 4, 4, 16, 16, 12, 137);
                        g.DrawArc(pen, 4, 4, 16, 16, 192, 134);
                        Line(g, pen, 19, 3, 20, 8, 15, 8);
                        Line(g, pen, 5, 21, 4, 16, 9, 16);
                        break;
                    case SetupGlyph.Restore:
                        Line(g, pen, 8, 5, 3, 10, 8, 15);
                        g.DrawBezier(pen, 3, 10, 12, 10, 23, 7, 21, 17);
                        break;
                    case SetupGlyph.Trash:
                        g.DrawLine(pen, 3, 6, 21, 6);
                        Line(g, pen, 9, 6, 9, 3, 15, 3, 15, 6);
                        Line(g, pen, 5, 9, 7, 21, 17, 21, 19, 9);
                        g.DrawLine(pen, 10, 10, 10, 17);
                        g.DrawLine(pen, 14, 10, 14, 17);
                        break;
                    case SetupGlyph.Settings:
                        var tips = new PointF[32];
                        for (int i = 0; i < tips.Length; i++)
                        {
                            var angle = i * Math.PI / 16;
                            var r = i % 4 == 1 || i % 4 == 2 ? 10 : 8;
                            tips[i] = new PointF(12 + r * (float)Math.Cos(angle), 12 + r * (float)Math.Sin(angle));
                        }
                        g.DrawPolygon(pen, tips);
                        g.DrawEllipse(pen, 9, 9, 6, 6);
                        break;
                    case SetupGlyph.Chevron: Line(g, pen, 6, 9, 12, 15, 18, 9); break;
                    case SetupGlyph.ChevronUp: Line(g, pen, 6, 15, 12, 9, 18, 15); break;
                    case SetupGlyph.Check: Line(g, pen, 5, 12, 10, 17, 19, 7); break;
                    case SetupGlyph.Info:
                        g.DrawEllipse(pen, 3, 3, 18, 18);
                        g.FillEllipse(fill, 11, 6.5f, 2, 2);
                        g.DrawLine(pen, 12, 11, 12, 16);
                        break;
                    case SetupGlyph.Minimize: g.DrawLine(pen, 4, 16, 20, 16); break;
                    case SetupGlyph.Maximize: g.DrawRectangle(pen, 5, 5, 14, 14); break;
                    case SetupGlyph.Close:
                        g.DrawLine(pen, 4, 4, 20, 20);
                        g.DrawLine(pen, 4, 20, 20, 4);
                        break;
                }
            }
            g.Restore(state);
        }

        private static void Line(Graphics g, Pen pen, params int[] coordinates)
        {
            var points = new Point[coordinates.Length / 2];
            for (int i = 0; i < points.Length; i++) points[i] = new Point(coordinates[2 * i], coordinates[2 * i + 1]);
            g.DrawLines(pen, points);
        }
    }

    internal sealed class GlyphView : Control
    {
        internal SetupGlyph Glyph;
        internal bool Tile;
        internal GlyphView(SetupGlyph glyph)
        {
            Glyph = glyph;
            SetStyle(SetupPaint.NativeBuffer, false);
            SetStyle(SetupPaint.OwnerPaint, true);
            BackColor = Palette.Background;
            ForeColor = Palette.Text;
            TabStop = false;
        }

        protected override void OnPaint(PaintEventArgs e) { SetupPaint.Draw(this, e.Graphics, DrawGlyph); }

        private void DrawGlyph(Graphics graphics)
        {
            if (Width < 3 || Height < 3) return;
            graphics.SmoothingMode = SmoothingMode.AntiAlias;
            int size = Math.Min(Width, Height) - (Tile ? 18 : 0);
            if (Tile)
            {
                using (var shape = Palette.Rounded(Rectangle.Inflate(ClientRectangle, -1, -1), 11))
                using (var fill = new SolidBrush(Palette.Raised))
                using (var edge = new Pen(Palette.Border))
                {
                    graphics.FillPath(fill, shape);
                    graphics.DrawPath(edge, shape);
                }
            }
            Glyphs.Draw(graphics, Glyph, new RectangleF((Width - size) / 2f, (Height - size) / 2f, size, size), ForeColor);
        }
    }
}
