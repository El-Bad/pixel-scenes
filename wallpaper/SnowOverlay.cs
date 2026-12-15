using System;
using System.Collections.Generic;
using System.Drawing;
using System.Windows.Forms;

namespace PixelWallpaper
{
    // One non-activating, click-through layer per eligible monitor. No WebView,
    // frame copies or animation timer when foreground snow is switched off.
    sealed class SnowOverlay
    {
        readonly Dictionary<Rectangle, Flakes> windows = new Dictionary<Rectangle, Flakes>();
        readonly int[] levels = new int[2];

        public void SetLevels(int a, int b)
        {
            levels[0] = Math.Max(0, Math.Min(100, a));
            levels[1] = Math.Max(0, Math.Min(100, b));
        }

        public void Clear()
        {
            foreach (var flakes in windows.Values) flakes.Dispose();
            windows.Clear();
        }

        public void Update(Rectangle[] displays, string mode, bool suspended)
        {
            if (suspended || mode == "off") { Clear(); return; }
            var keep = new HashSet<Rectangle>();
            for (int i = 0; i < displays.Length; i++)
            {
                int level = mode == "always" ? 55 : levels[Math.Min(i, 1)];
                if (level == 0) continue;
                var area = Screen.FromRectangle(displays[i]).WorkingArea;
                if (Covered(area)) continue;
                keep.Add(area);
                Flakes layer;
                if (!windows.TryGetValue(area, out layer))
                {
                    layer = new Flakes(area);
                    windows.Add(area, layer);
                    layer.Show();
                }
                layer.Level = level;
            }
            foreach (var r in new List<Rectangle>(windows.Keys))
                if (!keep.Contains(r)) { windows[r].Dispose(); windows.Remove(r); }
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
            struct Flake { public double X, Y, Speed, Phase; public int Size; }
            readonly Flake[] particles;
            readonly Timer timer = new Timer { Interval = 40 };
            readonly Random random = new Random();
            readonly SolidBrush light = new SolidBrush(Color.FromArgb(239, 247, 255));
            readonly SolidBrush shade = new SolidBrush(Color.FromArgb(175, 202, 229));
            int count, last;
            public int Level;

            public Flakes(Rectangle area)
            {
                FormBorderStyle = FormBorderStyle.None;
                ShowInTaskbar = false;
                StartPosition = FormStartPosition.Manual;
                Bounds = area;
                TopMost = true;
                BackColor = TransparencyKey = Color.Magenta;
                Enabled = false;
                particles = new Flake[Math.Min(300, Math.Max(80, area.Width * area.Height / 14000))];
                for (int i = 0; i < particles.Length; i++)
                    particles[i] = new Flake { X = random.Next(area.Width), Y = random.Next(area.Height),
                        Size = random.Next(2, 6), Speed = 35 + random.Next(90), Phase = random.NextDouble() * 6.28 };
                last = Environment.TickCount;
                timer.Tick += Step;
                timer.Start();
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

            void Step(object sender, EventArgs e)
            {
                int now = Environment.TickCount;
                double dt = Math.Min(.12, unchecked((uint)(now - last)) * .001);
                last = now;
                int next = particles.Length * Level / 100;
                // Redraw just the flakes and their previous locations.
                for (int i = 0; i < Math.Max(count, next); i++)
                {
                    var f = particles[i];
                    if (i < count) Invalidate(new Rectangle((int)f.X, (int)f.Y, f.Size, f.Size));
                    if (i >= next) continue;
                    f.X += (14 + Math.Sin(now * .001 + f.Phase) * 20) * dt;
                    f.Y += f.Speed * dt;
                    if (f.Y >= Height) { f.Y = -f.Size; f.X = random.Next(Width); }
                    if (f.X >= Width) f.X -= Width;
                    particles[i] = f;
                    Invalidate(new Rectangle((int)f.X, (int)f.Y, f.Size, f.Size));
                }
                count = next;
            }

            protected override void OnPaint(PaintEventArgs e)
            {
                for (int i = 0; i < count; i++)
                {
                    var f = particles[i];
                    e.Graphics.FillRectangle(f.Size > 3 ? light : shade, (int)f.X, (int)f.Y, f.Size, f.Size);
                }
            }

            protected override void Dispose(bool disposing)
            {
                if (disposing) { timer.Dispose(); light.Dispose(); shade.Dispose(); }
                base.Dispose(disposing);
            }
        }
    }
}
