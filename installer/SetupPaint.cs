using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Windows.Forms;

namespace SteamNext.Setup
{
    internal interface ISetupBackdrop
    {
        void PaintBackdrop(Graphics graphics);
    }

    internal static class SetupPaint
    {
        internal const ControlStyles OwnerPaint = ControlStyles.Opaque | ControlStyles.AllPaintingInWmPaint |
            ControlStyles.UserPaint | ControlStyles.ResizeRedraw;
        internal const ControlStyles NativeBuffer = ControlStyles.OptimizedDoubleBuffer | ControlStyles.DoubleBuffer |
            ControlStyles.SupportsTransparentBackColor;

        // The Windows HWND receives a fully painted, opaque image. Text and
        // rounded edges never draw into WinForms' shared child-control buffer.
        internal static void Draw(Control control, Graphics target, Action<Graphics> content)
        {
            var size = control.ClientSize;
            if (size.Width < 1 || size.Height < 1) return;
            using (var image = new Bitmap(size.Width, size.Height, PixelFormat.Format24bppRgb))
            {
                image.SetResolution(target.DpiX, target.DpiY);
                using (var graphics = Graphics.FromImage(image))
                {
                    graphics.Clear(Palette.Background);
                    Backdrop(control, graphics);
                    content(graphics);
                }
                target.DrawImageUnscaled(image, Point.Empty);
            }
        }

        internal static void Backdrop(Control child, Graphics graphics)
        {
            var offset = child.Location;
            for (var parent = child.Parent; parent != null; parent = parent.Parent)
            {
                var surface = parent as ISetupBackdrop;
                if (surface != null)
                {
                    var saved = graphics.Save();
                    try
                    {
                        graphics.SetClip(child.ClientRectangle, CombineMode.Intersect);
                        graphics.TranslateTransform(-offset.X, -offset.Y);
                        surface.PaintBackdrop(graphics);
                    }
                    finally { graphics.Restore(saved); }
                    return;
                }
                if (!(parent is SetupTable) && !(parent is SetupFlow))
                {
                    Fill(graphics, child.ClientRectangle, parent.BackColor);
                    return;
                }
                offset.Offset(parent.Location);
            }
            Fill(graphics, child.ClientRectangle, Palette.Background);
        }

        internal static void Fill(Graphics graphics, Rectangle bounds, Color color)
        {
            using (var brush = new SolidBrush(color)) graphics.FillRectangle(brush, bounds);
        }
    }

    internal sealed class SetupLabel : Label
    {
        internal SetupLabel()
        {
            SetStyle(SetupPaint.NativeBuffer, false);
            SetStyle(SetupPaint.OwnerPaint, true);
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            SetupPaint.Draw(this, e.Graphics, graphics =>
            {
                var flags = TextFormatFlags.NoPrefix | TextFormatFlags.WordBreak | TextFormatFlags.VerticalCenter;
                if (TextAlign == ContentAlignment.MiddleCenter) flags |= TextFormatFlags.HorizontalCenter;
                if (AutoEllipsis) flags |= TextFormatFlags.EndEllipsis;
                TextRenderer.DrawText(graphics, Text, Font, ClientRectangle, ForeColor, flags);
            });
        }
    }

    internal sealed class SetupTable : TableLayoutPanel
    {
        internal SetupTable()
        {
            SetStyle(SetupPaint.NativeBuffer, false);
            SetStyle(SetupPaint.OwnerPaint, true);
        }

        protected override void OnPaint(PaintEventArgs e) { SetupPaint.Backdrop(this, e.Graphics); }
    }

    internal sealed class SetupFlow : FlowLayoutPanel
    {
        internal SetupFlow()
        {
            SetStyle(SetupPaint.NativeBuffer, false);
            SetStyle(SetupPaint.OwnerPaint, true);
        }

        protected override void OnPaint(PaintEventArgs e) { SetupPaint.Backdrop(this, e.Graphics); }
    }
}
