"""Render the README's Summit clock loop with the actual wallpaper artwork.

Run python tools/summit-loop.py with Playwright, Edge and FFmpeg installed.
"""
import base64
from pathlib import Path
import subprocess
import tempfile

from playwright.sync_api import sync_playwright

from preview import ROOT, SCRIPTS

FRAMES, FPS = 360, 20
OVERLAP = 16
# Start the GIF at 19:32, in mid-motion. The simulation starts at 06:00.
COVER = 203
OUT = ROOT / "docs" / "moonveil-summit.gif"

SETUP = """([frames,fps,overlap]) => {
  // Seed the weather particles too, independently of the landscape seed.
  let seed=119;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const F=PixelScenes, {E,G}=F;
  F.setup({scene:'moonveil',opt:'aurora',seed:11,pal:'Duel 256',width:1280,alignment:true});
  const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
  const view={outputs:[{index:0}],x:-71,y:0,x0:0,y0:0,h:360,unit:1};
  const clock={face:'summit',depth:'near',light:'auto',glow:65,reflect:true,
    monitor:0,cx:315,cy:84,dateText:'Tuesday, December 15'};
  const wx=G.weather;
  const frozen={...wx.clear,ice:1,cov:.15};
  const events=[
    [6,frozen],[7.1,frozen],[9.7,wx.thaw],[10.7,wx.clear],[11.6,wx.clear],
    [13.3,wx.clouds],[14.7,wx.light],[16.3,wx.clear],[17.4,wx.clear],
    [19.5,wx.light],[21,wx.clear],[23,wx.dust],[24.4,wx.clear],
    [25.9,wx.storm],[26.4,wx.storm],[29,wx.freeze],[29.9,frozen],[30,frozen]
  ];
  const opening=[];
  const exposure=canvas.cloneNode(),light=exposure.getContext('2d');
  function drawKey(name,dial){
    // With only one key loaded the renderer uses it for both endpoints.
    // Keep the same sun position, particles, waves and clock for each pass.
    F.makeKey(name);
    ctx.setTransform(1,0,0,1,-view.x,0);
    F.render(ctx,1,'still',false,view.x,0,null,false,dial);
    ctx.resetTransform();
    F.dropKey(name);
  }
  const pad=n=>String(n).padStart(2,'0');
  window.frame=i=>{
    const k=i%frames, hour=6+24*k/frames;
    const j=events.findIndex(([h])=>h>hour);
    const [start,a]=events[j-1], [end,b]=events[j];
    const u=(hour-start)/(end-start),mix=u*u*(3-2*u);
    for(const key of Object.keys(E.wv))E.wv[key]=(a[key]||0)*(1-mix)+(b[key]||0)*mix;
    E.hour=hour%24;
    const pair=F.pairAt(E.hour);
    F.update(1/fps,'still');
    const minutes=Math.round(E.hour*60)%1440,h=Math.floor(minutes/60);
    const time=pad(h%12||12)+':'+pad(minutes%60)+(h<12?' AM':' PM');
    const {w,h:rows}=clockArt.layout(clock,time,clock.dateText);
    const dial=clockArt.project({...clock,time,width:w,height:rows},view,F);
    // Half-hour lighting changes take only a few frames in this time-lapse.
    // Spread the change over the full interval rather than just its middle.
    const from=F.KDEF[pair.a].h,to=F.KDEF[pair.b].h;
    const progress=((E.hour-from+24)%24)/((to-from+24)%24);
    drawKey(pair.a,dial);
    if(progress>0 && (F.KDEF[pair.a].night<1 || F.KDEF[pair.b].night<1)){
      light.drawImage(canvas,0,0);
      drawKey(pair.b,dial);
      ctx.globalAlpha=1-progress;
      ctx.drawImage(exposure,0,0);
      ctx.globalAlpha=1;
    }

    // Only join matching times of day while the lake and falls are frozen
    // and snow has stopped. Ease the remaining mist and sky motion across
    // the cut. Never duplicate an endpoint or reverse any animation.
    if(i<overlap){
      const copy=canvas.cloneNode();
      copy.getContext('2d').drawImage(canvas,0,0);
      opening.push(copy);
      return null;
    }
    if(i>=frames){
      const t=k/overlap;
      ctx.globalAlpha=t*t*(3-2*t);
      ctx.drawImage(opening[k],0,0);
      ctx.globalAlpha=1;
    }
    return canvas.toDataURL().split(',')[1];
  };
}"""


def render(folder):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="msedge", headless=True, args=["--disable-gpu"])
        page = browser.new_page()
        page.set_content('<canvas width="640" height="360"></canvas>')
        for path in [*SCRIPTS, 'src/clock-art.js']:
            page.add_script_tag(path=str(ROOT / path))
        page.evaluate(SETUP, [FRAMES, FPS, OVERLAP])
        for i in range(FRAMES + OVERLAP):
            data = page.evaluate("i=>frame(i)", i)
            if data:
                path = folder / f"{(i - COVER) % FRAMES:03}.png"
                path.write_bytes(base64.b64decode(data))
        browser.close()


def encode(folder):
    # One shared palette and stationary ordered dithering avoid colour shimmer.
    subprocess.run([
        "ffmpeg", "-loglevel", "error", "-y", "-framerate", str(FPS),
        "-i", str(folder / "%03d.png"), "-filter_complex",
        "split[a][b];[a]palettegen[p];[b][p]paletteuse=dither=bayer:bayer_scale=4",
        "-loop", "0", str(OUT),
    ], check=True)
    print(f"{OUT.name}   {FRAMES} frames   {FRAMES/FPS:g}s   {OUT.stat().st_size/1048576:.2f} MiB")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as directory:
        render(Path(directory))
        encode(Path(directory))
