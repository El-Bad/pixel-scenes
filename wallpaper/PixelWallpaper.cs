// Pixel Scenes desktop wallpaper: shows a scene behind the desktop icons.
// It hosts index.html?wallpaper in WebView2 (the Edge engine built into Windows 10 and 11),
// placed in the desktop's WorkerW window. A tray icon holds the settings.
// Written for the C# 5 compiler that ships with Windows (.NET Framework 4.x); build with build.ps1.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Win32;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace PixelWallpaper
{
    static class Program
    {
        [STAThread]
        static void Main()
        {
            bool first;
            using (var one = new Mutex(true, "PixelScenesWallpaper", out first))
            {
                if (!first) return;
                // draw at the screen's real resolution: without this, Windows scaling (say 133%) stretches a smaller picture
                try { if (!Native.SetProcessDpiAwarenessContext(new IntPtr(-4))) Native.SetProcessDpiAwareness(2); } catch (Exception) { }
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                Application.Run(new App());
            }
        }
    }

    // settings, kept as key=value lines in PixelWallpaper.ini next to the exe
    class Settings
    {
        public const string DefaultScene = "moonveil-real-1200-auto-aurora-duel256-11-still-hd";
        public string Scene = DefaultScene;
        public int Fps = 30;
        public int FpsObscured = 8;
        // Physical dimensions are independent of Windows scaling and scene links.
        public int GapMm, DropMm, LeftMm, LeftDropMm;
        public string Mode = "span", Other = "glasswater", Snow = "off", Clock = "{}";
        public int Target = -1; // primary until the user picks a screen
        public bool Cpu = true;
        public static bool ValidMode(string mode)
        {
            return mode == "span" || mode == "single" || mode == "duplicate" || mode == "separate";
        }
        public static bool ValidSnow(string mode)
        {
            return mode == "off" || mode == "weather" || mode == "always";
        }
        public static bool ValidSceneId(string id)
        {
            return id != null && System.Text.RegularExpressions.Regex.IsMatch(id, @"\A[a-z0-9]{1,40}\z");
        }
        public int HeightMm = 340;
        public void SetAlignment(int gap, int drop, int height)
        {
            GapMm = Math.Max(-50, Math.Min(100, gap));
            DropMm = Math.Max(-75, Math.Min(75, drop));
            HeightMm = Math.Max(250, Math.Min(800, height));
        }
        public bool Interactive = true;
        public bool PauseWhenCovered = true;
        public string Hotkey = "Ctrl+Alt+W";
        public string Url = "";     // a hosted copy of the page, used instead of the local folder when set
        public string Folder = "";  // the pixel-scenes folder; found by looking upward from the exe when empty

        public static string FilePath { get { return Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "PixelWallpaper.ini"); } }

        public static Settings Load()
        {
            var s = new Settings();
            if (!File.Exists(FilePath)) { s.Save(); return s; }
            foreach (var raw in File.ReadAllLines(FilePath))
            {
                var line = raw.Trim();
                if (line.Length == 0 || line[0] == '#' || line[0] == ';') continue;
                int eq = line.IndexOf('=');
                if (eq < 0) continue;
                string k = line.Substring(0, eq).Trim().ToLowerInvariant(), v = line.Substring(eq + 1).Trim();
                int n;
                if (k == "scene") s.Scene = v.TrimStart('#');
                else if (k == "fps" && int.TryParse(v, out n)) s.Fps = Math.Max(5, Math.Min(240, n));
                else if (k == "fps_obscured" && int.TryParse(v, out n)) s.FpsObscured = Math.Max(1, Math.Min(60, n));
                else if (k == "display_mode" && ValidMode(v)) s.Mode = v;
                else if (k == "single_monitor" && int.TryParse(v, out n)) s.Target = Math.Max(-1, n);
                else if (k == "second_scene" && ValidSceneId(v)) s.Other = v;
                else if (k == "foreground_snow" && ValidSnow(v)) s.Snow = v;
                else if (k == "cpu_rendering") s.Cpu = IsOn(v);
                else if (k == "clock" && v.Length < 1024) s.Clock = v;
                else if (k == "left_mm" && int.TryParse(v, out n)) s.LeftMm = Math.Max(-100, Math.Min(50, n));
                else if (k == "left_drop_mm" && int.TryParse(v, out n)) s.LeftDropMm = Math.Max(-75, Math.Min(75, n));
                else if (k == "monitor_gap_mm" && int.TryParse(v, out n)) s.GapMm = n;
                else if (k == "monitor_drop_mm" && int.TryParse(v, out n)) s.DropMm = n;
                else if (k == "monitor_height_mm" && int.TryParse(v, out n)) s.HeightMm = n;
                else if (k == "interactive") s.Interactive = IsOn(v);
                else if (k == "pause_when_covered") s.PauseWhenCovered = IsOn(v);
                else if (k == "hotkey") s.Hotkey = v;
                else if (k == "url") s.Url = v;
                else if (k == "folder") s.Folder = v;
            }
            s.SetAlignment(s.GapMm, s.DropMm, s.HeightMm);
            return s;
        }

        static bool IsOn(string v) { v = v.ToLowerInvariant(); return v == "on" || v == "true" || v == "yes" || v == "1"; }
        static string OnOff(bool b) { return b ? "on" : "off"; }

        public void Save()
        {
            try
            {
                File.WriteAllLines(FilePath, new[] {
                    "# Pixel Scenes wallpaper. The tray menu changes these; you can also edit them and choose Reload.",
                    "# scene: a scene link without the #, as the page's Copy link button gives it",
                    "scene=" + Scene,
                    "# frames per second, 5 to 240, while you can see the desktop; at or above the screen's refresh rate every refresh is drawn",
                    "fps=" + Fps,
                    "# frames per second while windows hide most of the desktop (it stops entirely when the desktop is fully hidden)",
                    "fps_obscured=" + FpsObscured,
                    "# span, single, duplicate or separate. Screens are numbered from 0, left to right.",
                    "display_mode=" + Mode, "single_monitor=" + Target, "second_scene=" + Other,
                    "cpu_rendering=" + OnOff(Cpu), "foreground_snow=" + Snow, "clock=" + Clock,
                    "# Left and right offsets in mm (+ right, + lower) and lit screen height",
                    "left_mm=" + LeftMm, "left_drop_mm=" + LeftDropMm,
                    "monitor_gap_mm=" + GapMm,
                    "monitor_drop_mm=" + DropMm,
                    "monitor_height_mm=" + HeightMm,
                    "# the cursor stirs the falling snow and a click on the desktop throws up a flurry",
                    "interactive=" + OnOff(Interactive),
                    "# draw less while windows hide most of the desktop, and stop while it is fully hidden",
                    "pause_when_covered=" + OnOff(PauseWhenCovered),
                    "# brings the scene forward with the full controls; press it again or Esc to put it back. Ctrl, Alt, Shift, Win plus a letter, digit or F1 to F12",
                    "hotkey=" + Hotkey,
                    "# leave empty to use the local pixel-scenes folder, or give a hosted copy of the page",
                    "url=" + Url,
                    "# the pixel-scenes folder; empty means look upward from this exe",
                    "folder=" + Folder,
                });
            }
            catch (Exception) { }
        }
    }

    class App : ApplicationContext
    {
        static readonly string[][] Favorites = {
            new[] { "Moonveil Falls, Colorado time", Settings.DefaultScene },
            new[] { "Silverthread Falls", "silverthread-cycle5-1346-auto-flowing-duel256-11-still-hd" },
            new[] { "Glasswater Lake", "glasswater-real-0901-storm-open-duel256-11-still-hd" },
            new[] { "Lantern Pass", "lanternpass-hold-0648-mist-sea-duel256-11-still" },
            new[] { "Duel noon falls", "gorge-cycle5-1346-auto-flowing-duel256-11-still" },
            new[] { "Storm lake, sharp reflections", "mirrorlake-real-0901-storm-open-duel256-11-still-hd" },
            new[] { "Frozen Falls", "falls-cycle5-1346-auto-frozen-duel256-11-still-hd" },
            new[] { "Frozen Lake", "lake-real-0901-storm-open-duel256-11-still-hd" },
            new[] { "Moonveil aurora", "moonveil-real-0215-dust-aurora-duel256-11-still-hd" },
            new[] { "Shrine at sunrise", "shrine-hold-0648-mist-sea-duel256-11-still" },
            new[] { "Snowy village, real time", "village-real-1200-auto-chapel-duel256-11-still" },
        };

        Settings S;
        readonly SnowOverlay snow = new SnowOverlay();
        public bool Cpu { get { return S.Cpu; } }
        public int Target { get { return S.Target; } }
        public string Other { get { return S.Other; } }
        public string DisplayMode { get { return S.Mode == "span" && !Panorama ? "single" : S.Mode; } }
        NotifyIcon tray;
        WallpaperForm wall;
        Broadcasts broadcasts;
        System.Windows.Forms.Timer watch;
        Native.LowLevelMouseProc hookProc;
        IntPtr hook = IntPtr.Zero;
        int lastMove;
        bool userPaused, locked, applied;
        double shown = 1;  // how much of the desktop is in view, 0 to 1
        ToolStripMenuItem controlsItem, pauseItem, interactItem, coverItem, sharpItem, startItem, sceneMenu, fpsMenu, timeMenu;

        public App()
        {
            S = Settings.Load();
            hookProc = OnMouse;
            BuildTray();
            broadcasts = new Broadcasts(Reattach, ToggleControls);
            if (!broadcasts.SetHotkey(S.Hotkey)) Warn("The hotkey " + S.Hotkey + " is not available. Set another with hotkey= in the settings file, then choose Reload.");
            Attach();
            watch = new System.Windows.Forms.Timer { Interval = 600 };
            watch.Tick += delegate { Watch(); };
            watch.Start();
            SystemEvents.SessionSwitch += OnSession;
            SystemEvents.DisplaySettingsChanged += OnDisplay;
        }

        // ---------- the wallpaper window ----------
        void Attach()
        {
            string url = PageUrl();
            if (url == null)
            {
                Warn("Could not find the pixel-scenes folder. Set folder= in PixelWallpaper.ini, then choose Reload.");
                return;
            }
            wall = new WallpaperForm(this, url);
            wall.Open();
            applied = false;
            Apply();
        }

        void Detach()
        {
            if (wall == null) return;
            SetHook(false);
            snow.Clear();
            var w = wall;
            wall = null;
            try { w.Detach(); w.Dispose(); } catch (Exception) { }
        }

        // Explorer restarted (it rebuilds the desktop) or the settings changed
        void Reattach()
        {
            Detach();
            var t = new System.Windows.Forms.Timer { Interval = 1500 };
            t.Tick += delegate { t.Stop(); t.Dispose(); if (wall == null) Attach(); };
            t.Start();
        }

        string PageUrl()
        {
            string q = "?wallpaper&fps=" + S.Fps + (S.Cpu ? "&cpu" : "") + "#" + S.Scene;
            if (!string.IsNullOrEmpty(S.Url)) return S.Url.Split('#')[0].Split('?')[0] + q;
            string folder = S.Folder;
            if (string.IsNullOrEmpty(folder))
            {
                var d = new DirectoryInfo(AppDomain.CurrentDomain.BaseDirectory);
                while (d != null && !(File.Exists(Path.Combine(d.FullName, "index.html")) && File.Exists(Path.Combine(d.FullName, "src", "engine.js")))) d = d.Parent;
                if (d == null) return null;
                folder = d.FullName;
            }
            if (!File.Exists(Path.Combine(folder, "index.html"))) return null;
            WallpaperForm.Folder = folder;
            return "https://" + WallpaperForm.Host + "/index.html" + q;
        }

        public static void Log(string text)
        {
            try { File.AppendAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "PixelWallpaper.log"), DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss ") + text + Environment.NewLine); } catch (Exception) { }
        }

        public void Warn(string text)
        {
            Log(text);
            tray.ShowBalloonTip(8000, "Pixel Scenes wallpaper", text, ToolTipIcon.Warning);
        }

        // ---------- pausing ----------
        bool Hidden { get { return S.PauseWhenCovered && shown <= 0 && !snow.Any; } }
        bool Open { get { return wall != null && wall.ControlsOpen; } }
        bool Paused { get { return locked || (!Open && (userPaused || Hidden)); } }
        // under a third of the desktop in view: draw at the low rate
        int Rate { get { return !Open && S.PauseWhenCovered && shown < 0.34 ? Math.Min(S.FpsObscured, S.Fps) : S.Fps; } }

        void Watch()
        {
            if (Open) return;
            if (wall != null && !wall.Attached()) { App.Log("Lost the desktop window, attaching again"); Reattach(); return; }
            if (userPaused || locked) return;
            if (wall == null || !wall.Ready) return;
            // Tiled windows can obscure the desktop while still showing snow.
            // Skip the hidden canvases and advance just the animation at the low rate.
            bool snowChanged = S.Snow != "off" && snow.Update(wall.Displays);
            if (snowChanged || (!applied && snow.Any)) SendSnowScreens();
            // Ignore gaps. A visible smaller display still gets full fps.
            // Skip rendering a completely covered view of a panorama.
            double v = 0;
            bool changed = false;
            for (int i = 0; i < wall.Displays.Length; i++)
            {
                double part = S.PauseWhenCovered ? Native.DesktopShown(wall.Displays[i], wall.Handle) : 1;
                bool visible = part > 0;
                if (visible != wall.VisibleDisplays[i]) changed = true;
                wall.VisibleDisplays[i] = visible;
                v = Math.Max(v, part);
            }
            if (changed)
                wall.Post(new JavaScriptSerializer().Serialize(new { t = "visible", displays = wall.VisibleDisplays }));
            if (v != shown || snowChanged) { shown = v; Apply(); }
        }

        void SendSnowScreens()
        {
            wall.Post(new JavaScriptSerializer().Serialize(new { t = "snowScreens", displays = snow.Active }));
        }

        void OnSession(object sender, SessionSwitchEventArgs e)
        {
            if (e.Reason == SessionSwitchReason.SessionLock || e.Reason == SessionSwitchReason.ConsoleDisconnect || e.Reason == SessionSwitchReason.RemoteDisconnect) locked = true;
            else if (e.Reason == SessionSwitchReason.SessionUnlock || e.Reason == SessionSwitchReason.ConsoleConnect || e.Reason == SessionSwitchReason.RemoteConnect) locked = false;
            Apply();
        }

        public bool Panorama { get { return S.Scene.StartsWith("moonveil-", StringComparison.Ordinal); } }

        void OnDisplay(object sender, EventArgs e)
        {
            if (wall == null) return;
            wall.Place();
            Watch();
        }

        void SetLayout(string hash)
        {
            bool before = Panorama;
            S.Scene = hash;
            if (wall != null && before != Panorama) OnDisplay(null, EventArgs.Empty);
        }

        bool lastPaused;
        int lastRate;
        public void Apply()
        {
            if ((locked || userPaused || Open || S.Snow == "off") && snow.Active.Length > 0)
            {
                snow.Clear();
                if (wall != null) SendSnowScreens();
            }
            bool p = Paused;
            SetHook(S.Interactive && !p && !Open && wall != null && wall.Ready);
            int rate = Rate;
            tray.Text = userPaused ? "Pixel Scenes: paused" : locked ? "Pixel Scenes: paused while locked" : Hidden ? "Pixel Scenes: resting, the desktop is hidden"
                : rate < S.Fps ? "Pixel Scenes: " + rate + " fps, the desktop is mostly hidden" : "Pixel Scenes: " + rate + " fps";
            pauseItem.Checked = userPaused;
            if (wall == null || !wall.Ready) return;
            if (applied && p == lastPaused && rate == lastRate) return;
            if (!applied || rate != lastRate)
                wall.Post("{\"t\":\"fps\",\"v\":" + rate + ",\"snow\":" + Math.Max(30, S.Fps) + "}");
            if (!applied || p != lastPaused) wall.SetPaused(p);
            applied = true;
            lastPaused = p;
            lastRate = rate;
        }

        public void PageReady() { applied = false; Watch(); Apply(); }

        // ---------- the controls: the scene comes forward over everything with the page's own panel ----------
        public void ToggleControls()
        {
            if (wall == null || !wall.Ready) return;
            if (wall.ControlsOpen) { CloseControls(null); return; }
            wall.SetControls(true);
            wall.Post("{\"t\":\"panel\",\"on\":true,\"cfg\":" + Cfg() + "}");
            applied = false;
            Apply();
        }

        void CloseControls(string hash)
        {
            if (wall == null || !wall.ControlsOpen) return;
            if (ValidHash(hash)) SetLayout(hash);
            S.Save();
            Sync();
            wall.Post("{\"t\":\"panel\",\"on\":false}");
            bool restart = wall.Software != Cpu;
            wall.SetControls(false);
            if (restart) { Reload(); return; }
            shown = 1;
            applied = false;
            Apply();
        }

        static bool ValidHash(string h)
        {
            return h != null && h.Length > 10 && h.Length < 200 && h.Split('-').Length >= 7
                && System.Text.RegularExpressions.Regex.IsMatch(h, @"\A[a-z0-9-]+\z");
        }

        public object Alignment
        {
            get { return new { gap = S.GapMm, drop = S.DropMm, height = S.HeightMm, left = S.LeftMm, leftDrop = S.LeftDropMm }; }
        }

        public string Clock { get { return S.Clock; } }
        public string Snow { get { return S.Snow; } }
        string Cfg()
        {
            return "{\"cpu\":" + (S.Cpu ? "true" : "false") + ",\"snow\":\"" + S.Snow + "\",\"fps\":" + S.Fps + ",\"interactive\":" + (S.Interactive ? "true" : "false") + ",\"cover\":" + (S.PauseWhenCovered ? "true" : "false")
                + ",\"autostart\":" + (Autostart.On ? "true" : "false") + ",\"hotkey\":\"" + S.Hotkey.Replace("\"", "") + "\"}";
        }

        // messages from the page: {t:'state'|'close', hash} and {t:'set', k, v}
        public void FromPage(string json)
        {
            Dictionary<string, object> m;
            try { m = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(json); } catch (Exception) { return; }
            if (m == null || !m.ContainsKey("t")) return;
            string t = m["t"] as string, hash = m.ContainsKey("hash") ? m["hash"] as string : null;
            if (t == "state") { if (ValidHash(hash)) SetLayout(hash); }
            else if (t == "close") CloseControls(hash);
            // Keep slider changes in memory while dragging. CloseControls saves
            // the final values for Esc, the hotkey and clicking away alike.
            else if (t == "alignment" && Open && m.ContainsKey("gap") && m.ContainsKey("drop") && m.ContainsKey("height")
                && m["gap"] is int && m["drop"] is int && m["height"] is int)
            {
                S.SetAlignment((int)m["gap"], (int)m["drop"], (int)m["height"]);
                if (m.ContainsKey("left") && m["left"] is int) S.LeftMm = Math.Max(-100, Math.Min(50, (int)m["left"]));
                if (m.ContainsKey("leftDrop") && m["leftDrop"] is int) S.LeftDropMm = Math.Max(-75, Math.Min(75, (int)m["leftDrop"]));
            }
            else if (t == "clock" && Open && m.ContainsKey("v") && m["v"] is Dictionary<string, object> && json.Length < 950)
                S.Clock = new JavaScriptSerializer().Serialize(m["v"]);
            else if (t == "snowFrame" && m.ContainsKey("index") && m["index"] is int &&
                m.ContainsKey("w") && m["w"] is int && m.ContainsKey("h") && m["h"] is int &&
                m.ContainsKey("rgb") && m["rgb"] is int && m.ContainsKey("data"))
                snow.Frame((int)m["index"], (int)m["w"], (int)m["h"], (int)m["rgb"], m["data"] as string);
            else if (t == "display" && Open && m.ContainsKey("mode") && Settings.ValidMode(m["mode"] as string)
                && m.ContainsKey("target") && m["target"] is int && m.ContainsKey("other") && Settings.ValidSceneId(m["other"] as string))
            {
                S.Mode = (string)m["mode"];
                S.Target = Math.Max(-1, (int)m["target"]);
                S.Other = (string)m["other"];
                OnDisplay(null, EventArgs.Empty);
            }
            else if (t == "set" && m.ContainsKey("k") && m.ContainsKey("v"))
            {
                string k = m["k"] as string;
                object v = m["v"];
                if (k == "fps" && v is int) S.Fps = Math.Max(5, Math.Min(240, (int)v));
                else if (k == "cpu" && v is bool) S.Cpu = (bool)v;
                else if (k == "snow" && Settings.ValidSnow(v as string)) S.Snow = (string)v;
                else if (k == "interactive" && v is bool) { S.Interactive = (bool)v; }
                else if (k == "cover" && v is bool) S.PauseWhenCovered = (bool)v;
                else if (k == "autostart" && v is bool) Autostart.Set((bool)v);
                S.Save();
                Sync();
                applied = false;
                Apply();
                if (wall != null) wall.Post("{\"t\":\"cfg\",\"cfg\":" + Cfg() + "}");
            }
        }

        // ---------- the cursor, read with a low-level mouse hook because the desktop icons sit above the wallpaper ----------
        void SetHook(bool on)
        {
            if (on && hook == IntPtr.Zero)
                hook = Native.SetWindowsHookEx(Native.WH_MOUSE_LL, hookProc, Native.GetModuleHandle(null), 0);
            else if (!on && hook != IntPtr.Zero) { Native.UnhookWindowsHookEx(hook); hook = IntPtr.Zero; }
        }

        IntPtr OnMouse(int code, IntPtr wParam, IntPtr lParam)
        {
            // kept short: Windows drops hooks that are slow, and every mouse event passes through here
            if (code >= 0 && wall != null && wall.Ready && !Paused && !wall.ControlsOpen)
            {
                int msg = wParam.ToInt32();
                if (msg == Native.WM_MOUSEMOVE || msg == Native.WM_LBUTTONDOWN)
                {
                    int now = Environment.TickCount;
                    bool down = msg == Native.WM_LBUTTONDOWN;
                    if (down || unchecked((uint)(now - lastMove)) >= 30)
                    {
                        if (!down) lastMove = now;
                        var info = (Native.MSLLHOOKSTRUCT)Marshal.PtrToStructure(lParam, typeof(Native.MSLLHOOKSTRUCT));
                        var b = wall.ScreenBounds;
                        if (b.Contains(info.pt.X, info.pt.Y) && Native.IsDesktopAt(info.pt, wall.Handle))
                        {
                            double x = (info.pt.X - b.Left) / (double)b.Width, y = (info.pt.Y - b.Top) / (double)b.Height;
                            var w = wall;
                            string json = "{\"t\":\"" + (down ? "down" : "move") + "\",\"x\":" + x.ToString("0.0000", CultureInfo.InvariantCulture) + ",\"y\":" + y.ToString("0.0000", CultureInfo.InvariantCulture) + "}";
                            w.BeginInvoke(new Action(delegate { w.Post(json); }));
                        }
                    }
                }
            }
            return Native.CallNextHookEx(IntPtr.Zero, code, wParam, lParam);
        }

        // ---------- tray ----------
        void BuildTray()
        {
            var menu = new ContextMenuStrip();
            var title = new ToolStripMenuItem("Pixel Scenes wallpaper") { Enabled = false };
            menu.Items.Add(title);
            menu.Items.Add(new ToolStripSeparator());
            controlsItem = new ToolStripMenuItem("Open the controls") { Font = new Font(menu.Font, FontStyle.Bold) };
            controlsItem.Click += delegate { ToggleControls(); };
            menu.Items.Add(controlsItem);

            sceneMenu = new ToolStripMenuItem("Scene");
            foreach (var f in Favorites)
            {
                var item = new ToolStripMenuItem(f[0] + (f[1].StartsWith("moonveil-") ? "  [Panorama]" : "")) { Tag = f[1] };
                item.Click += delegate(object o, EventArgs e) { SetScene((string)((ToolStripMenuItem)o).Tag); };
                sceneMenu.DropDownItems.Add(item);
            }
            sceneMenu.DropDownItems.Add(new ToolStripSeparator());
            var paste = new ToolStripMenuItem("Use the scene link on the clipboard");
            paste.Click += delegate { PasteScene(); };
            sceneMenu.DropDownItems.Add(paste);
            var design = new ToolStripMenuItem("Design a scene in the browser…");
            design.Click += delegate { OpenDesigner(); };
            sceneMenu.DropDownItems.Add(design);
            menu.Items.Add(sceneMenu);

            // the second part of a scene link: real, hold, or cycle plus the length of a day in minutes
            timeMenu = new ToolStripMenuItem("Time of day");
            foreach (var m in new[] {
                new[] { "Follow the real time (sun times in Colorado)", "real" },
                new[] { "Run a day every 5 minutes", "cycle5" },
                new[] { "Run a day every 20 minutes", "cycle20" },
                new[] { "Run a day every hour", "cycle60" },
                new[] { "Hold the time in the scene link", "hold" } })
            {
                var item = new ToolStripMenuItem(m[0]) { Tag = m[1] };
                item.Click += delegate(object o, EventArgs e) { SetMode((string)((ToolStripMenuItem)o).Tag); };
                timeMenu.DropDownItems.Add(item);
            }
            menu.Items.Add(timeMenu);

            fpsMenu = new ToolStripMenuItem("Frame rate");
            foreach (int f in new[] { 15, 30, 60, 120, 144 })
            {
                var item = new ToolStripMenuItem(f + " fps" + (f == 15 ? " (lightest)" : f == 144 ? " (smoothest, most power)" : "")) { Tag = f };
                item.Click += delegate(object o, EventArgs e) { S.Fps = (int)((ToolStripMenuItem)o).Tag; S.Save(); Sync(); applied = false; Apply(); };
                fpsMenu.DropDownItems.Add(item);
            }
            menu.Items.Add(fpsMenu);

            interactItem = new ToolStripMenuItem("Cursor stirs the snow");
            interactItem.Click += delegate { S.Interactive = !S.Interactive; S.Save(); Sync(); Apply(); };
            menu.Items.Add(interactItem);
            sharpItem = new ToolStripMenuItem("Sharp reflections");
            sharpItem.Click += delegate { SetScene(Sharp ? S.Scene.Substring(0, S.Scene.Length - 3) : S.Scene + "-hd"); };
            menu.Items.Add(sharpItem);
            coverItem = new ToolStripMenuItem("Draw less while windows cover the desktop");
            coverItem.Click += delegate { S.PauseWhenCovered = !S.PauseWhenCovered; S.Save(); Sync(); Apply(); };
            menu.Items.Add(coverItem);
            pauseItem = new ToolStripMenuItem("Pause");
            pauseItem.Click += delegate { userPaused = !userPaused; Apply(); };
            menu.Items.Add(pauseItem);
            menu.Items.Add(new ToolStripSeparator());
            startItem = new ToolStripMenuItem("Start with Windows");
            startItem.Click += delegate { Autostart.Set(!Autostart.On); Sync(); };
            menu.Items.Add(startItem);
            var edit = new ToolStripMenuItem("Open the settings file");
            edit.Click += delegate { try { Process.Start("notepad.exe", "\"" + Settings.FilePath + "\""); } catch (Exception) { } };
            menu.Items.Add(edit);
            var reload = new ToolStripMenuItem("Reload");
            reload.Click += delegate { S = Settings.Load(); if (!broadcasts.SetHotkey(S.Hotkey)) Warn("The hotkey " + S.Hotkey + " is not available."); Sync(); Reload(); };
            menu.Items.Add(reload);
            menu.Items.Add(new ToolStripSeparator());
            var quit = new ToolStripMenuItem("Quit");
            quit.Click += delegate { ExitThread(); };
            menu.Items.Add(quit);
            menu.Opening += delegate { Sync(); };

            tray = new NotifyIcon { Icon = MakeIcon(), Text = "Pixel Scenes", ContextMenuStrip = menu, Visible = true };
            tray.DoubleClick += delegate { ToggleControls(); };
            Sync();
        }

        void Sync()
        {
            controlsItem.Text = "Open the controls (" + S.Hotkey + ")";
            interactItem.Checked = S.Interactive;
            sharpItem.Enabled = Array.IndexOf(S.Scene.Split('-'), "tp") < 0;
            sharpItem.Checked = sharpItem.Enabled && Sharp;
            coverItem.Checked = S.PauseWhenCovered;
            startItem.Checked = Autostart.On;
            foreach (ToolStripItem i in sceneMenu.DropDownItems)
                if (i is ToolStripMenuItem && i.Tag is string) ((ToolStripMenuItem)i).Checked = (string)i.Tag == S.Scene;
            foreach (ToolStripMenuItem i in fpsMenu.DropDownItems) i.Checked = (int)i.Tag == S.Fps;
            foreach (ToolStripMenuItem i in timeMenu.DropDownItems) i.Checked = (string)i.Tag == Mode;
        }

        void Reload() { Detach(); Attach(); }

        bool Sharp { get { return S.Scene.EndsWith("-hd"); } }

        string Mode { get { var p = S.Scene.Split('-'); return p.Length > 1 ? p[1] : ""; } }

        void SetMode(string mode)
        {
            var p = S.Scene.Split('-');
            if (p.Length < 7) return;
            p[1] = mode;
            SetScene(string.Join("-", p));
        }

        void SetScene(string hash)
        {
            SetLayout(hash.TrimStart('#'));
            S.Save();
            Sync();
            if (wall != null && wall.Ready) wall.Post("{\"t\":\"scene\",\"hash\":\"" + S.Scene.Replace("\\", "").Replace("\"", "") + "\"}");
        }

        void PasteScene()
        {
            string text = "";
            try { text = Clipboard.GetText().Trim(); } catch (Exception) { }
            int at = text.IndexOf('#');
            string hash = at >= 0 ? text.Substring(at + 1) : text;
            if (!ValidHash(hash))
            {
                Warn("The clipboard has no scene link. In the page, set up a view and press Copy link first.");
                return;
            }
            SetScene(hash);
        }

        void OpenDesigner()
        {
            string target = !string.IsNullOrEmpty(S.Url) ? S.Url.Split('#')[0] : (WallpaperForm.Folder != null ? Path.Combine(WallpaperForm.Folder, "index.html") : null);
            if (target == null) return;
            try { Process.Start(target.StartsWith("http") ? target + "?open#" + S.Scene : target); } catch (Exception) { }
            tray.ShowBalloonTip(6000, "Pixel Scenes wallpaper", "Set up a view, press Copy link, then choose Scene → Use the scene link on the clipboard.", ToolTipIcon.Info);
        }

        // a 16x16 snowflake
        static Icon MakeIcon()
        {
            var bmp = new Bitmap(16, 16);
            using (var g = Graphics.FromImage(bmp)) g.Clear(Color.Transparent);
            var px = new[] {
                "................",
                ".......##.......",
                "....#..##..#....",
                ".....#.##.#.....",
                "......####......",
                ".#.....##.....#.",
                "..#....##....#..",
                ".##############.",
                ".##############.",
                "..#....##....#..",
                ".#.....##.....#.",
                "......####......",
                ".....#.##.#.....",
                "....#..##..#....",
                ".......##.......",
                "................" };
            var ice = Color.FromArgb(255, 214, 236, 255);
            for (int y = 0; y < 16; y++) for (int x = 0; x < 16; x++) if (px[y][x] == '#') bmp.SetPixel(x, y, ice);
            return Icon.FromHandle(bmp.GetHicon());
        }

        protected override void ExitThreadCore()
        {
            if (Open) S.Save();
            watch.Stop();
            SetHook(false);
            SystemEvents.SessionSwitch -= OnSession;
            SystemEvents.DisplaySettingsChanged -= OnDisplay;
            tray.Visible = false;
            Detach();
            Native.UnregisterHotKey(broadcasts.Handle, 1);
            broadcasts.DestroyHandle();
            base.ExitThreadCore();
        }
    }

    // the window that lives behind the desktop icons and holds the page
    class WallpaperForm : Form
    {
        public const string Host = "pixel-scenes.example";
        public static string Folder;
        readonly App app;
        readonly string url;
        WebView2 view;
        IntPtr desk;
        public bool Ready, ControlsOpen;
        public readonly bool Software;
        public Rectangle ScreenBounds;
        public Rectangle[] Displays;
        public bool[] VisibleDisplays;
        bool closing;

        public WallpaperForm(App app, string url)
        {
            this.app = app;
            Software = app.Cpu;
            this.url = url;
            FormBorderStyle = FormBorderStyle.None;
            ShowInTaskbar = false;
            StartPosition = FormStartPosition.Manual;
            BackColor = Color.Black;
            Text = "Pixel Scenes wallpaper";
            view = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.Black };
            Controls.Add(view);
        }

        protected override CreateParams CreateParams
        {
            get
            {
                var cp = base.CreateParams;
                cp.ExStyle |= Native.WS_EX_TOOLWINDOW | Native.WS_EX_NOACTIVATE;
                return cp;
            }
        }

        protected override bool ShowWithoutActivation { get { return true; } }

        public void Open()
        {
            desk = Native.FindDesktopHost();
            if (desk == IntPtr.Zero) { app.Warn("Windows desktop is unavailable."); return; }
            // Parent before showing to avoid a fullscreen flash over the user's apps.
            Native.SetParent(Handle, desk);
            Show();
            Place();
            // Paint the underlying image now so even a forced exit reveals it.
            Native.RefreshBackground();
            App.Log("Attached to " + Native.ClassOf(desk) + " at " + ScreenBounds + ", loading " + url);
            Init();
        }

        public void Detach()
        {
            closing = true;
            ControlsOpen = false;
            Close();
            Native.RepaintDesktop(desk);
        }

        protected override void WndProc(ref Message m)
        {
            // A posted WM_CLOSE can arrive without a WinForms CloseReason.
            // Defer shutdown until this message returns. Destruction of the
            // desktop parent by Explorer still goes through the recovery path.
            if (m.Msg == 0x10 && !closing && Native.IsWindow(desk))
            {
                BeginInvoke(new Action(app.ExitThread));
                return;
            }
            base.WndProc(ref m);
        }

        // forward: a normal topmost window over the whole screen that takes the keyboard; back: behind the icons again
        public void SetControls(bool on)
        {
            ControlsOpen = on;
            int ex = Native.GetWindowLong(Handle, Native.GWL_EXSTYLE);
            if (on)
            {
                Native.SetWindowLong(Handle, Native.GWL_EXSTYLE, ex & ~Native.WS_EX_NOACTIVATE);
                Native.SetParent(Handle, IntPtr.Zero);
                Place();
                Native.SetForegroundWindow(Handle);
                Activate();
                if (view != null) view.Focus();
            }
            else
            {
                Native.SetWindowLong(Handle, Native.GWL_EXSTYLE, ex | Native.WS_EX_NOACTIVATE);
                Native.SetWindowPos(Handle, new IntPtr(-2), 0, 0, 0, 0, 0x1 | 0x2 | Native.SWP_NOACTIVATE);
                Native.SetParent(Handle, desk);
                Place();
            }
        }

        // clicking another window while the controls are open puts the scene back
        protected override void OnDeactivate(EventArgs e)
        {
            base.OnDeactivate(e);
            if (!ControlsOpen) return;
            BeginInvoke(new Action(delegate
            {
                IntPtr fg = Native.GetForegroundWindow();
                if (ControlsOpen && fg != Handle && !Native.IsChild(Handle, fg)) app.ToggleControls();
            }));
        }

        public bool Attached() { return desk != IntPtr.Zero && Native.IsWindow(desk) && IsHandleCreated && Native.GetAncestor(Handle, 1) == desk; }

        // One window and one animation clock for the full landscape. Windows
        // coordinates may be negative, and the monitors can differ in height.
        public void Place()
        {
            var all = Screen.AllScreens;
            Array.Sort(all, delegate(Screen a, Screen second) {
                int x = a.Bounds.Left.CompareTo(second.Bounds.Left);
                return x == 0 ? a.Bounds.Top.CompareTo(second.Bounds.Top) : x;
            });
            int target = app.Target >= 0 && app.Target < all.Length ? app.Target : Array.FindIndex(all, s => s.Primary);
            var screens = app.DisplayMode == "single" ? new[] { all[target] } : all;
            var main = screens.Length == 1 ? screens[0].Bounds : Screen.PrimaryScreen.Bounds;
            Displays = Array.ConvertAll(screens, s => s.Bounds);
            VisibleDisplays = Array.ConvertAll(screens, s => true);
            var b = main;
            foreach (var display in Displays) b = Rectangle.Union(b, display);
            ScreenBounds = b;
            var r = new Native.RECT { Left = b.Left, Top = b.Top, Right = b.Right, Bottom = b.Bottom };
            if (!ControlsOpen) Native.MapWindowPoints(IntPtr.Zero, desk, ref r, 2);
            Native.SetWindowPos(Handle, ControlsOpen ? new IntPtr(-1) : IntPtr.Zero,
                r.Left, r.Top, r.Right - r.Left, r.Bottom - r.Top,
                Native.SWP_SHOWWINDOW | (ControlsOpen ? 0 : Native.SWP_NOZORDER | Native.SWP_NOACTIVATE));
            // Keep every button on the primary display, including with staggered screens.
            var monitors = Array.ConvertAll(Displays, d => new {
                x = d.X - b.X, y = d.Y - b.Y, width = d.Width, height = d.Height
            });
            Post(new JavaScriptSerializer().Serialize(new {
                t = "layout", top = main.Top - b.Top, right = b.Right - main.Right,
                bottom = b.Bottom - main.Bottom, monitors, alignment = app.Alignment,
                mode = app.DisplayMode, target, other = app.Other, count = all.Length, clock = app.Clock, snow = app.Snow
            }));
        }

        async void Init()
        {
            try
            {
                string data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), Software ? "PixelScenesWallpaperCPU" : "PixelScenesWallpaper");
                var flags = "--disable-background-networking --disable-component-update --disable-sync --disable-features=Translate";
                if (Software) flags += " --disable-gpu --disable-gpu-compositing --disable-accelerated-2d-canvas";
                var opts = new CoreWebView2EnvironmentOptions(flags);
                var env = await CoreWebView2Environment.CreateAsync(null, data, opts);
                await view.EnsureCoreWebView2Async(env);
                if (IsDisposed) return;
                var cw = view.CoreWebView2;
                cw.Settings.AreDefaultContextMenusEnabled = false;
                cw.Settings.AreDevToolsEnabled = false;
                cw.Settings.IsStatusBarEnabled = false;
                cw.Settings.IsZoomControlEnabled = false;
                cw.Settings.AreBrowserAcceleratorKeysEnabled = false;
                if (Folder != null && new Uri(url).Host == Host) cw.SetVirtualHostNameToFolderMapping(Host, Folder, CoreWebView2HostResourceAccessKind.DenyCors);
                var page = new Uri(url);
                cw.WebMessageReceived += delegate(object s, CoreWebView2WebMessageReceivedEventArgs e)
                {
                    Uri source;
                    if (!IsDisposed && Uri.TryCreate(e.Source, UriKind.Absolute, out source) &&
                        source.GetLeftPart(UriPartial.Path) == page.GetLeftPart(UriPartial.Path))
                        app.FromPage(e.WebMessageAsJson);
                };
                cw.NavigationCompleted += delegate(object s, CoreWebView2NavigationCompletedEventArgs e)
                {
                    Ready = e.IsSuccess;
                    if (Ready) { Place(); app.PageReady(); App.Log("Scene page loaded."); }
                    else app.Warn("The scene page did not load (" + e.WebErrorStatus + ").");
                };
                cw.Navigate(url);
            }
            catch (WebView2RuntimeNotFoundException)
            {
                app.Warn("This needs the Microsoft Edge WebView2 Runtime. Get it from https://go.microsoft.com/fwlink/p/?LinkId=2124703");
            }
            catch (Exception ex)
            {
                app.Warn("WebView2 could not start: " + ex.Message);
                App.Log(ex.ToString());
            }
        }

        public void Post(string json)
        {
            if (!Ready || IsDisposed || view.CoreWebView2 == null) return;
            try { view.CoreWebView2.PostWebMessageAsJson(json); } catch (Exception) { }
        }

        public void SetPaused(bool on)
        {
            Post(on ? "{\"t\":\"pause\",\"on\":true}" : "{\"t\":\"pause\",\"on\":false}");
            // let the browser hand back memory while it rests
            try { view.CoreWebView2.MemoryUsageTargetLevel = on ? CoreWebView2MemoryUsageTargetLevel.Low : CoreWebView2MemoryUsageTargetLevel.Normal; } catch (Exception) { }
        }

        protected override void Dispose(bool disposing)
        {
            Ready = false;
            if (disposing && view != null) { view.Dispose(); view = null; }
            base.Dispose(disposing);
        }
    }

    // a hidden top-level window that hears "TaskbarCreated", which Explorer broadcasts after it restarts
    class Broadcasts : NativeWindow
    {
        readonly int taskbarCreated = Native.RegisterWindowMessage("TaskbarCreated");
        readonly Action onRestart, onHotkey;
        public Broadcasts(Action onRestart, Action onHotkey) { this.onRestart = onRestart; this.onHotkey = onHotkey; CreateHandle(new CreateParams()); }

        // "Ctrl+Alt+W" and the like; false when the text makes no sense or another app holds the keys
        public bool SetHotkey(string text)
        {
            Native.UnregisterHotKey(Handle, 1);
            uint mods = 0x4000, vk = 0; // MOD_NOREPEAT
            foreach (var raw in (text ?? "").Split('+'))
            {
                string k = raw.Trim().ToUpperInvariant();
                int f;
                if (k == "CTRL" || k == "CONTROL") mods |= 2;
                else if (k == "ALT") mods |= 1;
                else if (k == "SHIFT") mods |= 4;
                else if (k == "WIN") mods |= 8;
                else if (k.Length == 1 && char.IsLetterOrDigit(k[0])) vk = k[0];
                else if (k.StartsWith("F") && int.TryParse(k.Substring(1), out f) && f >= 1 && f <= 24) vk = (uint)(0x6F + f);
                else return false;
            }
            return vk != 0 && Native.RegisterHotKey(Handle, 1, mods, vk);
        }

        protected override void WndProc(ref Message m)
        {
            if (m.Msg == 0x312) onHotkey();
            if (m.Msg == taskbarCreated) onRestart();
            base.WndProc(ref m);
        }
    }

    static class Autostart
    {
        const string Key = @"Software\Microsoft\Windows\CurrentVersion\Run", Name = "PixelScenesWallpaper";
        public static bool On
        {
            get { using (var k = Registry.CurrentUser.OpenSubKey(Key)) return k != null && k.GetValue(Name) != null; }
        }
        public static void Set(bool on)
        {
            using (var k = Registry.CurrentUser.CreateSubKey(Key))
            {
                if (on) k.SetValue(Name, "\"" + Application.ExecutablePath + "\"");
                else k.DeleteValue(Name, false);
            }
        }
    }

    static class Native
    {
        public const int WH_MOUSE_LL = 14, WM_MOUSEMOVE = 0x200, WM_LBUTTONDOWN = 0x201;
        public const int WS_EX_TOOLWINDOW = 0x80, WS_EX_NOACTIVATE = 0x08000000, GWL_EXSTYLE = -20;
        public const uint SWP_NOZORDER = 0x4, SWP_NOACTIVATE = 0x10, SWP_SHOWWINDOW = 0x40;

        [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X, Y; }
        [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left, Top, Right, Bottom; }
        [StructLayout(LayoutKind.Sequential)] public struct MSLLHOOKSTRUCT { public POINT pt; public uint mouseData, flags, time; public IntPtr extra; }

        public delegate IntPtr LowLevelMouseProc(int code, IntPtr wParam, IntPtr lParam);
        public delegate bool EnumWindowsProc(IntPtr hwnd, IntPtr lParam);

        [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindow(string cls, string title);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr FindWindowEx(IntPtr parent, IntPtr after, string cls, string title);
        [DllImport("user32.dll")] public static extern IntPtr SendMessageTimeout(IntPtr hwnd, uint msg, IntPtr w, IntPtr l, uint flags, uint timeout, out IntPtr result);
        [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc proc, IntPtr lParam);
        [DllImport("user32.dll")] public static extern IntPtr SetParent(IntPtr child, IntPtr parent);
        [DllImport("user32.dll")] public static extern IntPtr GetParent(IntPtr hwnd);
        [DllImport("user32.dll")] public static extern IntPtr GetAncestor(IntPtr hwnd, uint flags);
        [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr hwnd);
        [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hwnd);
        [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr hwnd);
        [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr hwnd);
        [DllImport("user32.dll")] public static extern bool IsChild(IntPtr parent, IntPtr hwnd);
        [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hwnd, out RECT r);
        [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr hwnd, int index);
        [DllImport("user32.dll")] public static extern int SetWindowLong(IntPtr hwnd, int index, int value);
        [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hwnd);
        [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr ctx);
        [DllImport("shcore.dll")] public static extern int SetProcessDpiAwareness(int value);
        [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll")] public static extern bool RegisterHotKey(IntPtr hwnd, int id, uint mods, uint vk);
        [DllImport("user32.dll")] public static extern bool UnregisterHotKey(IntPtr hwnd, int id);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowTextLength(IntPtr hwnd);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetClassName(IntPtr hwnd, StringBuilder sb, int max);
        [DllImport("user32.dll")] public static extern int MapWindowPoints(IntPtr from, IntPtr to, ref RECT r, uint count);
        [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr hwnd, IntPtr after, int x, int y, int cx, int cy, uint flags);
        [DllImport("user32.dll")] public static extern IntPtr WindowFromPoint(POINT p);
        [DllImport("user32.dll")] public static extern IntPtr MonitorFromWindow(IntPtr hwnd, uint flags);
        [DllImport("user32.dll")] public static extern IntPtr MonitorFromPoint(POINT p, uint flags);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int RegisterWindowMessage(string name);
        [DllImport("user32.dll")] public static extern IntPtr SetWindowsHookEx(int id, LowLevelMouseProc proc, IntPtr mod, uint thread);
        [DllImport("user32.dll")] public static extern bool UnhookWindowsHookEx(IntPtr hook);
        [DllImport("user32.dll")] public static extern IntPtr CallNextHookEx(IntPtr hook, int code, IntPtr w, IntPtr l);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern bool SystemParametersInfo(uint action, uint param, string value, uint flags);
        [DllImport("user32.dll")] static extern bool RedrawWindow(IntPtr hwnd, IntPtr rect, IntPtr region, uint flags);
        [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] public static extern IntPtr GetModuleHandle(string name);
        [DllImport("dwmapi.dll")] public static extern int DwmGetWindowAttribute(IntPtr hwnd, int attr, out int value, int size);

        public static string ClassOf(IntPtr h)
        {
            var sb = new StringBuilder(64);
            GetClassName(h, sb, sb.Capacity);
            return sb.ToString();
        }

        // Asking Progman for message 0x052C makes Explorer split the desktop into a WorkerW that sits
        // behind the icons; a window parented to it is drawn as the wallpaper.
        public static IntPtr FindDesktopHost()
        {
            IntPtr progman = FindWindow("Progman", null), r;
            var existing = DesktopWorker(progman);
            if (existing != IntPtr.Zero && IsWindowVisible(existing)) return existing;
            SendMessageTimeout(progman, 0x052C, new IntPtr(0xD), new IntPtr(1), 0, 1000, out r);
            SendMessageTimeout(progman, 0x052C, IntPtr.Zero, IntPtr.Zero, 0, 1000, out r);
            var worker = DesktopWorker(progman);
            return worker != IntPtr.Zero ? worker : progman;
        }

        static IntPtr DesktopWorker(IntPtr progman)
        {
            IntPtr worker = IntPtr.Zero;
            EnumWindows(delegate(IntPtr top, IntPtr lp)
            {
                if (FindWindowEx(top, IntPtr.Zero, "SHELLDLL_DefView", null) != IntPtr.Zero)
                    worker = FindWindowEx(IntPtr.Zero, top, "WorkerW", null);
                return true;
            }, IntPtr.Zero);
            // Windows 11 24H2 and later keep that WorkerW inside Progman instead
            if (worker == IntPtr.Zero) worker = FindWindowEx(progman, IntPtr.Zero, "WorkerW", null);
            return worker;
        }

        // true when the point is on bare desktop (or a desktop icon), not on an app window
        public static bool IsDesktopAt(POINT p, IntPtr ours)
        {
            IntPtr h = WindowFromPoint(p);
            return IsDesktopWindow(h, ours);
        }

        static bool IsDesktopWindow(IntPtr h, IntPtr ours)
        {
            if (h == IntPtr.Zero) return false;
            if (h == ours || IsChild(ours, h)) return true;
            string c = ClassOf(h);
            if (c == "SysListView32") return ClassOf(GetParent(h)) == "SHELLDLL_DefView";
            return c == "SHELLDLL_DefView" || c == "WorkerW" || c == "Progman";
        }

        // how much of the screen shows the desktop, from 0 to 1: a 24 by 14 grid of points, each asking
        // Windows which window is on top there. Values above the full-rate threshold count as 1.
        public static double DesktopShown(Rectangle b, IntPtr ours)
        {
            const int nx = 24, ny = 14;
            int seen = 0;
            // Adjacent samples usually hit the same window. Cache its class for
            // this scan only, and stop once the full-rate threshold is met.
            IntPtr last = IntPtr.Zero;
            bool desktop = false;
            for (int j = 0; j < ny; j++)
                for (int i = 0; i < nx; i++)
                {
                    var p = new POINT { X = b.Left + (int)((i + 0.5) * b.Width / nx), Y = b.Top + (int)((j + 0.5) * b.Height / ny) };
                    IntPtr h = WindowFromPoint(p);
                    if (h != last) { last = h; desktop = IsDesktopWindow(h, ours); }
                    if (desktop && ++seen >= nx * ny * 0.34) return 1;
                }
            return seen / (double)(nx * ny);
        }

        [ComImport, Guid("B92B56A9-8B55-4E14-9A89-0199BBB6F93B"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        interface IDesktopWallpaper
        {
            [PreserveSig] int SetWallpaper([MarshalAs(UnmanagedType.LPWStr)] string monitor, [MarshalAs(UnmanagedType.LPWStr)] string path);
            [PreserveSig] int GetWallpaper([MarshalAs(UnmanagedType.LPWStr)] string monitor, [MarshalAs(UnmanagedType.LPWStr)] out string path);
        }

        public static void RefreshBackground()
        {
            // Explorer can leave a newly split WorkerW solid black. Reload a
            // shared static image in memory, without updating the user profile.
            // Leave separate per-monitor images and slideshows to Explorer.
            IDesktopWallpaper desktop = null;
            try
            {
                var cls = Type.GetTypeFromCLSID(new Guid("C2CF3110-460E-4FC1-B9D0-8A1C0C9CC4BD"));
                desktop = (IDesktopWallpaper)Activator.CreateInstance(cls);
                string path;
                if (desktop.GetWallpaper(null, out path) == 0 && File.Exists(path))
                    SystemParametersInfo(0x14, 0, path, 0);
            }
            catch (COMException ex) { App.Log("Wallpaper refresh unavailable: " + ex.Message); }
            finally { if (desktop != null) Marshal.ReleaseComObject(desktop); }
        }

        public static void RepaintDesktop(IntPtr desk)
        {
            const uint invalidateAndErase = 0x1 | 0x4 | 0x100; // RDW_INVALIDATE | ERASE | UPDATENOW
            if (IsWindow(desk)) RedrawWindow(desk, IntPtr.Zero, IntPtr.Zero, invalidateAndErase);
            var progman = FindWindow("Progman", null);
            if (progman != IntPtr.Zero && desk != progman)
                RedrawWindow(progman, IntPtr.Zero, IntPtr.Zero, invalidateAndErase);
        }
    }
}
