using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Threading.Tasks;
using System.Windows.Forms;

namespace ExamDesk
{
    // Draw the 24 petals of the ExamDesk mark as one unfolding fan on the UI thread.
    internal sealed class Opening : Control
    {
        readonly Stopwatch elapsed = new Stopwatch();
        readonly Timer clock = new Timer { Interval = 16 };
        public int PaintedFrames { get; private set; }

        public Opening()
        {
            Dock = DockStyle.Fill;
            BackColor = Ui.Mist;
            DoubleBuffered = true;
            ResizeRedraw = true;
            AccessibleName = "ExamDesk đang tải";
            AccessibleRole = AccessibleRole.StatusBar;
            clock.Tick += delegate { Invalidate(); };
        }

        public async Task Play(Task initialize)
        {
            elapsed.Restart();
            clock.Start();
            try { await Task.WhenAll(initialize, Task.Delay(1250)); }
            finally { clock.Stop(); }
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            PaintedFrames++;
            var g = e.Graphics;
            g.SmoothingMode = SmoothingMode.AntiAlias;
            double seconds = elapsed.Elapsed.TotalSeconds;
            float reveal = (float)(1 - Math.Pow(1 - Math.Min(1, seconds / .92), 3));
            float scale = Ui.U(104) / 56f * (.50f + .50f * reveal);
            int center = Height / 2 - Ui.U(42);
            var state = g.Save();
            g.TranslateTransform(Width / 2, center);
            g.ScaleTransform(scale, scale);
            g.RotateTransform((1 - reveal) * -55);
            using (var leaf = new GraphicsPath())
            using (var ink = new SolidBrush(Ui.Green))
            {
                leaf.AddBezier(.7f, -26, 2.5f, -25, 1.5f, -14.1f, .3f, -8.7f);
                leaf.AddBezier(.3f, -8.7f, -.15f, -6.65f, -1.1f, -5.1f, -1.7f, -5.1f);
                leaf.AddBezier(-1.7f, -5.1f, -2.9f, -5.1f, -2.65f, -9, -2.25f, -13.9f);
                leaf.AddBezier(-2.25f, -13.9f, -1.86f, -18.3f, -1, -25.55f, .7f, -26);
                for (int i = 0; i < 24; i++)
                {
                    g.FillPath(ink, leaf);
                    g.RotateTransform(15 * reveal);
                }
                g.FillEllipse(ink, -4, -4, 8, 8);
            }
            g.Restore(state);
            using (var brand = Ui.DrawFont(23, true))
            using (var small = Ui.DrawFont(12))
            {
                Art.Text(g, "ExamDesk", brand, Ui.Green, new Rectangle(0, center + Ui.U(61), Width, Ui.U(46)), true);
                Art.Text(g, "Đang tải" + new string('.', 1 + ((int)(seconds * 4) % 3)), small, Ui.Dim,
                    new Rectangle(0, center + Ui.U(110), Width, Ui.U(30)), true);
            }
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing) clock.Dispose();
            base.Dispose(disposing);
        }
    }
}
