"""Render still studies and animated previews of a scene, headless, for reviewing artwork.

Draws straight into a canvas in a headless Chromium (Edge by default), without the page's controls, so a scene can be
checked across times of day, weather, palettes and seeds side by side. This is how Moonveil Falls was reviewed: render a
set of studies, look at each one against the pixel art checklist in docs/moonveil.md, adjust, render again.

Needs Python 3.9+, Playwright and Pillow:
    pip install playwright pillow
    python -m playwright install chromium      # only if you use --channel chromium

Still studies, one PNG per study (name,hour,weather,seed,scale,time,cam,palette,option; empty fields use defaults):
    python tools/preview.py moonveil "night,2.25,dust" "noon,12,light" "sunset,16.8,mist,14" "storm,12,storm,31,3"
An animated WebP (96 frames at 16 fps):
    python tools/preview.py moonveil --webp docs/moonveil.webp --at 2.25 --weather dust --scale 2

Output goes to tools/previews/ (git-ignored) unless --out is given. Scale 3 also writes a half-size copy (-half.png),
handy for judging the sharp reflections at their real size. Each study prints its average frame time in ms.
"""
import argparse
import base64
import io
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS = ['src/palettes.js', 'src/engine.js', 'src/kit.js', 'src/inkkit.js', *sorted(str(p.relative_to(ROOT)) for p in ROOT.glob('src/scenes/*.js'))]

SETUP = '''([scene, seed, pal, opt, hour, wx, sc, t, cam]) => {
  const F = PixelScenes, c = document.querySelector('canvas');
  c.width = 640 * sc; c.height = 360 * sc;
  F.setup({ scene, seed, pal: pal || 'Duel 256', opt: opt || F.SCENES[scene].option?.def });
  F.E.hour = hour; F.E.time = t; F.E.camT = cam; F.E.hdRefl = sc > 1;
  F.stepWeather(wx, 60, 10);
  const p = F.pairAt(hour); F.makeKey(p.a); F.makeKey(p.b);
}'''
FRAME = '''([sc, dt]) => { const F = PixelScenes, c = document.querySelector('canvas'); F.update(dt, 'still'); F.render(c.getContext('2d'), sc, 'still', false); }'''
TIMED = '''([sc]) => { const F = PixelScenes, g = document.querySelector('canvas').getContext('2d'); F.render(g, sc, 'still', false);
  const s = performance.now(); for (let i = 0; i < 10; i++) { F.update(1 / 30, 'still'); F.render(g, sc, 'still', false); } return (performance.now() - s) / 10; }'''


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('scene', help='scene id, e.g. moonveil')
    ap.add_argument('studies', nargs='*', help='name,hour,weather,seed,scale,time,cam,palette,option')
    ap.add_argument('--out', default=str(ROOT / 'tools' / 'previews'))
    ap.add_argument('--channel', default='msedge', help='browser channel for Playwright (msedge, chrome, chromium)')
    ap.add_argument('--webp', help='write an animated WebP here instead of still studies')
    ap.add_argument('--at', type=float, default=2.25, help='--webp: hour of day')
    ap.add_argument('--weather', default='clear', help='--webp: weather id')
    ap.add_argument('--seed', type=int, default=11)
    ap.add_argument('--palette', default='Duel 256')
    ap.add_argument('--option', default='')
    ap.add_argument('--scale', type=int, default=2, help='--webp: render scale (1 = 640x360)')
    ap.add_argument('--frames', type=int, default=96)
    a = ap.parse_args()
    if not a.studies and not a.webp:
        ap.error('give at least one study, or --webp')
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as p:
        browser = p.chromium.launch(channel=None if a.channel == 'chromium' else a.channel, headless=True)
        page = browser.new_page(viewport={'width': 1920, 'height': 1080})
        page.set_content('<style>body{margin:0}</style><canvas></canvas>')
        for s in SCRIPTS:
            page.add_script_tag(path=str(ROOT / s))
        if not page.evaluate(f'!!PixelScenes.SCENES[{a.scene!r}]'):
            sys.exit(f'no scene {a.scene!r}; have: ' + ', '.join(page.evaluate('Object.keys(PixelScenes.SCENES)')))

        if a.webp:
            from PIL import Image
            page.evaluate(SETUP, [a.scene, a.seed, a.palette, a.option, a.at, a.weather, a.scale, 8, 0])
            frames = []
            for _ in range(a.frames):
                page.evaluate(FRAME, [a.scale, 1 / 16])
                data = page.evaluate("document.querySelector('canvas').toDataURL().split(',')[1]")
                frames.append(Image.open(io.BytesIO(base64.b64decode(data))).convert('RGB'))
            frames[0].save(a.webp, save_all=True, append_images=frames[1:], duration=62, quality=90, method=4, loop=0)
            print(a.webp, frames[0].size, len(frames), 'frames')
        for study in a.studies:
            name, hour, wx, seed, scale, t, cam, pal, opt = (study.split(',') + [''] * 9)[:9]
            sc = int(scale or 1)
            page.evaluate(SETUP, [a.scene, int(seed or a.seed), pal or a.palette, opt or a.option, float(hour or 12), wx or 'clear', sc, float(t or 0), float(cam or 0)])
            ms = page.evaluate(TIMED, [sc])
            path = out / f'{name}.png'
            page.locator('canvas').screenshot(path=str(path))
            if sc == 3:
                from PIL import Image
                Image.open(path).resize((960, 540), Image.Resampling.LANCZOS).save(path.with_stem(name + '-half'))
            print(f'{path}  {ms:.2f} ms/frame')
        browser.close()


if __name__ == '__main__':
    main()
