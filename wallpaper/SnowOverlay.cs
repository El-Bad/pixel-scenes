using System;
using System.Drawing;
using System.Windows.Forms;

namespace PixelWallpaper
{
    // The page owns the simulation. Each eligible display gets a click-through
    // window only while it has flakes to draw, with no independent timer.
    sealed class SnowOverlay
    {
        Rectangle[] displays = new Rectangle[0], areas = new Rectangle[0];
        Flakes[] windows = new Flakes[0];
        public bool[] Active = new bool[0];
        public bool Any { get { return Array.IndexOf(Active, true) >= 0; } }

        public void Clear()
        {
            foreach (var layer in windows) if (layer != null) layer.Dispose();
            windows = new Flakes[0];
            Active = new bool[0];
        }

        public bool Update(Rectangle[] screens)
        {
            bool changed = screens.Length != windows.Length;
            if (changed)
            {
                Clear();
                windows = new Flakes[screens.Length];
                areas = new Rectangle[screens.Length];
                Active = new bool[screens.Length];
            }
            for (int i = 0; i < screens.Length; i++)
            {
                var area = Screen.FromRectangle(screens[i]).WorkingArea;
                bool active = !Covered(area);
                if (active == Active[i] && area == areas[i] && i < displays.Length && displays[i] == screens[i]) continue;
                if (windows[i] != null) windows[i].Dispose();
                windows[i] = null;
                areas[i] = area;
                Active[i] = active;
                changed = true;
            }
            displays = screens;
            return changed;
        }

        public void Frame(int index, int w, int h, int rgb, string data)
        {
            if (index < 0 || index >= Active.Length || !Active[index] ||
                w < 1 || h < 1 || w > 128 || h > 128 || rgb < 0 || rgb > 0xffffff ||
                data == null || data.Length > 16384) return;
            var layer = windows[index];
            if (data.Length == 0)
            {
                if (layer != null) layer.Dispose();
                windows[index] = null;
                return;
            }
            byte[] points;
            try { points = Convert.FromBase64String(data); } catch (FormatException) { return; }
            if (points.Length == 0 || points.Length % 4 != 0) return;
            if (layer == null) windows[index] = layer = new Flakes(areas[index]);
            layer.Draw(points, w, h, rgb, displays[index].X - areas[index].X, displays[index].Y - areas[index].Y);
            if (!layer.Visible) layer.Show();
        }

        static bool Covered(Rectangle area)
        {
            bool full = false;
            Native.EnumWindows(delegate(IntPtr hwnd, IntPtr unused) {
                Native.RECT r;
                if (!Native.IsWindowVisible(hwnd) || Native.IsIconic(hwnd) || !Native.GetWindowRect(hwnd, out r)) return true;
                if (r.Left > area.Left + 2 || r.Top > area.Top + 2 || r.Right < area.Right - 2 || r.Bottom < area.Bottom - 2) return true;
                var cls = Native.ClassOf(hwnd);
                if (cls == "WorkerW" || cls == "Progman" || cls == "SHELLDLL_DefView" || Control.FromHandle(hwnd) is WallpaperForm || Control.FromHandle(hwnd) is Flakes) return true;
                int cloaked;
                if (Native.DwmGetWindowAttribute(hwnd, 14, out cloaked, 4) == 0 && cloaked != 0) return true;
                // Ignore transparent shell surfaces and our own snow.
                if ((Native.GetWindowLong(hwnd, Native.GWL_EXSTYLE) & 0x20) != 0) return true;
                full = true;
                return false;
            }, IntPtr.Zero);
            return full;
        }

        sealed class Flakes : Form
        {
            Rectangle[] particles = new Rectangle[0];
            readonly SolidBrush ink = new SolidBrush(Color.White);

            public Flakes(Rectangle area)
            {
                FormBorderStyle = FormBorderStyle.None;
                ShowInTaskbar = false;
                StartPosition = FormStartPosition.Manual;
                Bounds = area;
                TopMost = true;
                BackColor = TransparencyKey = Color.Magenta;
                Enabled = false;
            }

            protected override bool ShowWithoutActivation { get { return true; } }
            protected override CreateParams CreateParams
            {
                get
                {
                    var cp = base.CreateParams;
                    cp.ExStyle |= Native.WS_EX_NOACTIVATE | Native.WS_EX_TOOLWINDOW | 0x80000 | 0x20;
                    return cp;
                }
            }

            public void Draw(byte[] points, int w, int h, int rgb, int dx, int dy)
            {
                int count = points.Length / 4;
                Color color = Color.FromArgb(unchecked((int)0xff000000) | rgb);
                bool recolor = color != ink.Color;
                if (recolor) ink.Color = color;
                // Repaint only changed rectangles, including the old footprints.
                for (int i = count; i < particles.Length; i++) Invalidate(particles[i]);
                if (particles.Length != count) Array.Resize(ref particles, count);
                for (int i = 0; i < count; i++)
                {
                    var next = new Rectangle(BitConverter.ToInt16(points, 4*i) + dx,
                        BitConverter.ToInt16(points, 4*i+2) + dy, w, h);
                    if (next == particles[i] && !recolor) continue;
                    if (!particles[i].IsEmpty) Invalidate(particles[i]);
                    particles[i] = next;
                    Invalidate(next);
                }
            }

            protected override void OnPaint(PaintEventArgs e)
            {
                if (particles.Length > 0) e.Graphics.FillRectangles(ink, particles);
            }

            protected override void Dispose(bool disposing)
            {
                if (disposing) ink.Dispose();
                base.Dispose(disposing);
            }
        }
    }
}
