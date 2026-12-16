"""Smoke-test all registered scenes and the wallpaper controls with Playwright and Edge.

Run from the repo root with python tools/check-scenes.py. Uses a mock host so
the desktop, startup settings, and running wallpaper stay untouched.
"""
from pathlib import Path
import re

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def check_desktop(page):
    """Exercise the two-display UI, outside of the live desktop host."""
    page.goto((ROOT / "index.html").as_uri() + "?wallpaper&cpu&fps=30#moonveil-hold-0100-clear-aurora-duel256-11-still-hd")
    page.wait_for_function("PixelScenes.E.time>0")
    page.evaluate("""() => {
      window.monitorLayout={t:'layout',mode:'span',target:0,count:2,other:'glasswater',
        top:0,right:2560,bottom:360,monitors:[
          {x:0,y:0,width:1920,height:1080},{x:1920,y:0,width:2560,height:1440}],
        alignment:{gap:38,drop:-4,height:386,left:0,leftDrop:0}};
      host(monitorLayout);
      host({t:'panel',on:true,cfg:{fps:30,cpu:true,snow:'off',hotkey:'Ctrl+Alt+W',cover:true,interactive:true}});
    }""")
    page.wait_for_function("PixelScenes.W===1280 && document.querySelectorAll('#stage canvas').length===6")
    page.wait_for_function("""() => {
      const c=document.querySelectorAll('#stage canvas');
      return c[1].height===158*3 && c[4].height===158*4 &&
        c[1].getContext('2d').getImageData(500,30,1,1).data[3]===255 &&
        c[4].getContext('2d').getImageData(500,30,1,1).data[3]===255
    }""")
    # The old x=0 clip was visible when moving the left screen west.
    # Check that the islands and front branches extend across it, then
    # compare the same instant with and without the clock in the water.
    assert page.evaluate("""() => {
      const F=PixelScenes;
      for(const j of [3,4]){
        const l=F.G.layers[j].L;
        if(!l.left)return false;
        let across=0;
        for(let y=0;y<360;y++){
          const i=(y+l.top)*l.w+l.left;
          if(l.mat[i-1]&&l.mat[i])across++;
        }
        if(across<4)return false;
      }
      const canvas=document.createElement('canvas'),front=document.createElement('canvas');
      const water=document.createElement('canvas');
      canvas.width=front.width=640;canvas.height=front.height=360;
      const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
      const software={front:front.getContext('2d',{willReadFrequently:true}),water,res:3};
      water.getContext('2d',{willReadFrequently:true});
      const state={face:'ridge',depth:'near',reflect:true,glow:80,monitor:0,light:'lamp',
        time:'07:34 PM',dateText:'',width:306,height:90,cx:1344,cy:498};
      const view={outputs:[{index:0}],unit:3,x:-71,y:0,x0:0,y0:0,h:1080};
      const draw=(reflect,depth='near',x=1344,y=498)=>{
        const dial=clockArt.project({...state,reflect,depth,cx:x,cy:y},view,F);
        ctx.setTransform(1,0,0,1,71,0);
        const fg=software.front;fg.setTransform(1,0,0,1,71,0);
        fg.clearRect(-71,0,640,360);
        F.render(ctx,1,'still',false,-71,0,software,false,dial);
        return [ctx,water.getContext('2d'),fg].map(g=>g.getImageData(0,0,g.canvas.width,g.canvas.height).data);
      };
      const different=(a,b)=>a.some((v,i)=>v!==b[i]);
      const off=draw(false),on=draw(true);
      if(different(off[0],on[0])||!different(off[1],on[1])||different(off[2],on[2]))return false;
      const far=draw(true,'valley'),near=draw(true,'near',290,600),top=draw(true,'front',290,600);
      return different(far[2],on[2])&&different(near[2],top[2]);
    }""")
    # Force the far end of the transition and composite each native packet
    # over the remaining canvas layers. It must reconstruct the ordinary
    # scene pixel for pixel, including the physical gap and vertical drop.
    page.evaluate("""() => {
      host({...monitorLayout,snow:'weather'});
      host({t:'panel',on:false});
      host({t:'snowScreens',displays:[true,true]});
      scenePage.st.weather='storm';
      PixelScenes.stepWeather('storm',10,0);
      sent.length=0;
    }""")
    page.wait_for_function("sent.filter(m=>m.t==='snowFrame'&&m.data).length>=6",timeout=5000)
    assert page.evaluate("""() => {
      const F=PixelScenes;
      const render=external=>{
        const canvas=document.createElement('canvas');
        canvas.width=F.W;canvas.height=360;
        const ctx=canvas.getContext('2d',{willReadFrequently:true});
        F.render(ctx,1,'still',false,0,0,null,external);
        return ctx;
      };
      const original=render(false), bytes=original.getImageData(0,0,F.W,360).data;
      for(const [index,scale,x,y] of [[0,3,0,0],[1,4,675,-4]]){
        const packets=sent.filter(m=>m.t==='snowFrame'&&m.index===index);
        const {w,h,rgb,data}=packets.at(-1);
        if(w!==2*scale || h!==w || packets.length<2 || packets.at(-2).data===data)return false;
        const xy=new Int16Array(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer);
        if(xy.length<80)return false;
        const ctx=render(true);
        ctx.fillStyle='#'+rgb.toString(16).padStart(6,'0');
        for(let i=0;i<xy.length;i+=2){
          if(xy[i]%scale || xy[i+1]%scale)return false;
          ctx.fillRect(x+xy[i]/scale,y+xy[i+1]/scale,w/scale,h/scale);
        }
        const rebuilt=ctx.getImageData(0,0,F.W,360).data;
        for(let j=Math.max(0,y);j<360+y;j++)
          for(let i=x*4;i<Math.min(x+640,F.W)*4;i++)
            if(bytes[j*F.W*4+i]!==rebuilt[j*F.W*4+i])return false;
      }
      return true;
    }""")
    # Drive a second of 60 Hz refreshes without waiting on machine load.
    # The two monitors share one simulation and each receives its own flakes.
    rates = page.evaluate("""() => {
      const F=PixelScenes, raf=window.requestAnimationFrame, timer=window.setTimeout;
      const render=F.render, front=F.frontSnow;
      let callback, paints, flakes;
      host({t:'pause',on:true});
      try {
        window.requestAnimationFrame=fn=>{callback=fn;return 0};
        window.setTimeout=fn=>{fn();return 0};
        F.render=()=>{paints++};
        F.frontSnow=(...args)=>{flakes++;front(...args)};
        const simulate=(v,snow,weather)=>{
          paints=flakes=0;sent.length=0;
          scenePage.st.weather=weather;F.stepWeather(weather,10,0);
          host({t:'fps',v,snow});
          host({t:'pause',on:false});
          const start=performance.now();
          for(let i=0;i<60;i++)callback(start+i*1000/60);
          host({t:'pause',on:true});
          return [paints/2,flakes/2,sent.filter(m=>m.t==='snowFrame'&&m.data).length/2];
        };
        return [simulate(8,60,'storm'),simulate(15,15,'storm')];
      }finally{
        F.render=render;F.frontSnow=front;window.requestAnimationFrame=raf;window.setTimeout=timer;
        host({t:'fps',v:30,snow:30});host({t:'pause',on:false});
      }
    }""")
    assert rates[0][:2] == [8, 60] and rates[0][2] >= 59, rates
    assert rates[1][:2] == [15, 30] and rates[1][2] >= 29, rates
    page.evaluate("""() => {
      host({t:'snowScreens',displays:[false,true]});
      scenePage.st.weather='clear';
      PixelScenes.stepWeather('clear',10,0);
      sent.length=0;
    }""")
    page.wait_for_function("sent.some(m=>m.t==='snowFrame'&&m.index===1&&!m.data)",timeout=5000)
    page.wait_for_timeout(180)
    assert page.evaluate("sent.filter(m=>m.t==='snowFrame').length===1")
    page.evaluate("host({t:'snowScreens',displays:[]});host({t:'panel',on:true})")
    # A strict panoramic frame must use the actual output inks, even for
    # native foreground snow. Toggling back restores the HD water layers.
    assert page.locator('[data-k=pal] .n').count() == 18
    page.locator('[data-k=pal] [data-v=blkaqu4]').click()
    page.locator('#tp').click()
    page.wait_for_function("""PixelScenes.palette()?.strict && !document.querySelector('#save').disabled
      && document.querySelector('#code').textContent.endsWith('-hd-tp')""")
    assert page.locator('#hd').is_disabled()
    assert page.evaluate("""() => {
      const F=PixelScenes, canvases=[...document.querySelectorAll('#stage canvas')];
      const allowed=new Set(F.palette().pixels);
      return allowed.size===4 && !F.E.hdRefl && canvases.length===2 && canvases.every(c=>{
        const pixels=new Set(new Uint32Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer));
        return c.width===656 && pixels.size===4 && [...pixels].every(p=>allowed.has(p))
      })
    }""")
    page.evaluate("""() => {
      host({t:'panel',on:false});
      host({t:'snowScreens',displays:[true,true]});
      scenePage.st.weather='storm';
      PixelScenes.stepWeather('storm',10,0);
      sent.length=0;
    }""")
    page.wait_for_function("sent.filter(m=>m.t==='snowFrame'&&m.data).length>=2",timeout=5000)
    assert page.evaluate("""sent.filter(m=>m.t==='snowFrame').every(m=>
      PixelScenes.palette().hex.some(h=>parseInt(h,16)===m.rgb))""")
    page.evaluate("""() => {
      host({t:'snowScreens',displays:[]});
      host({t:'panel',on:true});
      host({t:'scene',hash:'moonveil-hold-0100-clear-aurora-duel256-11-still-hd'});
      PixelScenes.stepWeather('clear',10,0);
    }""")
    page.wait_for_function("""!PixelScenes.palette().strict && PixelScenes.E.hdRefl
      && document.querySelectorAll('#stage canvas').length===6""")
    assert '↔' in page.locator('[data-k=scene] [data-v=moonveil]').inner_text()
    page.locator('#moveLeft').click()
    page.locator('#gap').fill('10')
    page.locator('#drop').fill('-12')
    assert page.evaluate("sent.some(m=>m.t==='alignment' && m.left===10 && m.leftDrop===-12 && m.gap===38 && m.drop===-4)")
    page.locator('#moveRight').click()
    assert page.locator('#gap').input_value() == '38'
    page.locator('[data-clock=on]').click()
    page.locator('[data-look=lamp]').click()
    assert page.locator('#clockFace').input_value() == 'ridge'
    assert page.locator('#clockDepth').input_value() == 'valley'
    page.locator('[data-look=sky]').click()
    assert page.locator('#clockFace').input_value() == 'signal'
    page.locator('[data-look=falls]').click()
    page.locator('#clockLight').select_option('ice')
    page.locator('#clockDepth').select_option('front')
    page.locator('[data-clock=reflect]').click()
    assert page.evaluate("""sent.some(m=>m.t==='clock' && m.v.face==='summit' && m.v.light==='ice'
        && m.v.depth==='front' && !m.v.reflect && m.v.seconds && m.v.date)""")
    page.locator('[data-clock=reflect]').click()
    page.locator('#clockReset').click()
    page.locator('#dateFormat').select_option('iso')
    assert re.fullmatch(r'\d{4}-\d\d-\d\d', page.locator('#clockDate').inner_text())
    assert page.locator('#clockTime').inner_text().count(':') == 2
    page.locator('[data-clock=date]').click()
    assert page.locator('#clockDate').is_hidden()
    page.locator('[data-clock=date]').click()
    clock = page.locator('#desktopClock')
    box = clock.bounding_box()
    page.mouse.move(box['x']+15, box['y']+10)
    page.mouse.down()
    page.mouse.move(2600, 440, steps=4)
    page.mouse.up()
    assert clock.bounding_box()['x'] > 1920
    grip = page.locator('#clockGrip').bounding_box()
    page.mouse.move(grip['x']+10, grip['y']+10)
    page.mouse.down()
    page.mouse.move(grip['x']+70, grip['y']+30)
    page.mouse.up()
    assert clock.bounding_box()['width'] > box['width']
    page.wait_for_function("sent.some(m=>m.t==='clock' && m.v.monitor===1 && m.v.size>52)")
    page.locator('#snowMode').select_option('always')
    page.locator('#renderer').select_option('auto')
    assert page.evaluate("sent.some(m=>m.k==='snow'&&m.v==='always') && sent.some(m=>m.k==='cpu'&&!m.v)")
    page.locator('[data-mode=duplicate]').click()
    page.wait_for_function("PixelScenes.W===640 && !PixelScenes.G.top")
    assert page.locator('#alignment').is_hidden()
    assert page.locator('#stage canvas').count() == 6
    page.locator('[data-mode=separate]').click()
    page.locator('#leftScene').select_option('shrine')
    page.locator('#rightScene').select_option('silverthread')
    page.wait_for_function("PixelScenes.G.scene.id==='shrine'")
    assert page.locator('[data-mode=span]').is_disabled()
    other = page.locator('#stage iframe').element_handle().content_frame()
    other.wait_for_function("PixelScenes.G.scene?.id==='silverthread' && PixelScenes.E.time>0")
    page.evaluate("""() => {
      window.sent=sent.filter(m=>m.t!=='snowFrame');
      host({t:'panel',on:false});
      host({t:'snowScreens',displays:[true,true]});
    }""")
    page.wait_for_function("""[0,1].every(i=>new Set(sent.filter(m=>m.t==='snowFrame'&&m.index===i&&m.data)
      .map(m=>m.data)).size>=2)""",timeout=5000)
    page.evaluate("host({t:'snowScreens',displays:[]});host({t:'visible',displays:[true,false]})")
    page.wait_for_timeout(300)
    stopped = other.evaluate("PixelScenes.E.time")
    page.wait_for_timeout(220)
    assert other.evaluate("PixelScenes.E.time") == stopped
    page.evaluate("host({t:'panel',on:true})")
    other.wait_for_function("t=>PixelScenes.E.time>t",arg=stopped)
    page.locator('[data-mode=single]').click()
    page.locator('#screenTarget').select_option('1')
    assert page.evaluate("sent.some(m=>m.t==='display'&&m.mode==='single'&&m.target===1)")
    assert page.locator('#stage iframe').count() == 0
    page.evaluate("""host({...monitorLayout,mode:'single',target:1,right:0,bottom:0,
      monitors:[monitorLayout.monitors[1]].map(m=>({...m,x:0})),clock:JSON.stringify(sent.filter(m=>m.t==='clock').at(-1).v)})""")
    page.set_viewport_size({"width": 2560, "height": 1440})
    assert clock.bounding_box()['x'] < 2560
    page.set_viewport_size({"width": 4480, "height": 1440})


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="msedge", headless=True)
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        page.route(re.compile(r"^https://fonts\."), lambda route: route.fulfill(body=""))
        page.add_init_script("""{
          window.sent = [];
          window.chrome = window.chrome || {};
          window.chrome.webview = {
            postMessage: msg => sent.push(msg),
            addEventListener: (type, fn) => { window.host = data => fn({data}) }
          };
        }""")
        page.set_viewport_size({"width": 4480, "height": 1440})
        check_desktop(page)
        page.goto((ROOT / "index.html").as_uri() + "?wallpaper&fps=60")
        page.wait_for_function("PixelScenes.G.scene && PixelScenes.E.time>0")
        assert page.evaluate("""() => {
          const F=PixelScenes, {scene,mode,weather}=scenePage.st, c=document.querySelector('#cv');
          const winter=F.sunNow(new Date('2026-01-15T12:00:00Z'));
          const summer=F.sunNow(new Date('2026-07-15T12:00:00Z'));
          return scene==='moonveil' && mode==='real' && weather==='auto' && F.WAUTO.seg
            && winter.now===5 && summer.now===6 && F.W===1120 && c.width===4480 && c.height===1440
            && F.G.lights[0].x>480 && F.G.ice[0].edge.some((v,i)=>v&&i%F.G.ice[0].c.width<480)
            && [0,1919,1920,4479].every(x=>c.getContext('2d').getImageData(x,930,1,1).data[3]===255)
        }""")
        # Same physical height. The ridge, shoreline and pointer coordinates
        # must line up across the join despite the two native resolutions.
        page.evaluate("""host({t:'layout',top:0,right:2560,bottom:360,monitors:[
          {x:1920,y:0,width:2560,height:1440},{x:0,y:0,width:1920,height:1080}]})""")
        page.wait_for_function("PixelScenes.W===1280 && PixelScenes.WAUTO.seg")
        assert page.evaluate("""() => {
          const [l,r]=document.querySelectorAll('#stage canvas');
          const a=l.getBoundingClientRect(),b=r.getBoundingClientRect();
          const pts=[],f=PixelScenes.flurry;
          PixelScenes.flurry=(x,y)=>pts.push([x,y]);
          for(const [x,y] of [[1917,606],[1924,808]])host({t:'down',x:x/4480,y:y/1440});
          PixelScenes.flurry=f;
          return l.height===1080 && r.height===1440 && a.left===0 && b.right===4480
            && a.width===656*3 && b.width===656*4 && a.top===b.top
            && pts.length===2 && Math.abs(pts[0][0]-639)<.01 && Math.abs(pts[1][0]-641)<.01
            && pts.every(q=>Math.abs(q[1]-202)<.01)
            && l.getContext('2d').getImageData(1919,607,1,1).data[3]===255
            && r.getContext('2d').getImageData(64,808,1,1).data[3]===255
        }""")
        page.evaluate("host({t:'panel',on:true})")
        page.wait_for_function("""() => {
          const r=document.querySelector('#panel').getBoundingClientRect();
          return r.right<=1920 && r.bottom<=1080 && r.width>0;
        }""")
        # Adjust live with the monitors reported in right-to-left order. The
        # clicks below represent points on the same physical line at the lake.
        page.evaluate("window.valley=PixelScenes.G.layers")
        page.locator("#guideToggle").click()
        assert page.locator("#guides svg").count() == 2
        page.locator("#gap").fill("34")
        page.locator("#drop").fill("-17")
        assert page.evaluate("""() => {
          const guides=[...document.querySelectorAll('#guides svg')];
          const msg=sent.filter(m=>m.t==='alignment').at(-1);
          return msg.gap===34 && msg.drop===-17 && msg.height===340
            && guides[0].getAttribute('viewBox')==='0 0 640 360'
            && guides[1].getAttribute('viewBox')==='676 -18 640 360'
            && PixelScenes.G.layers===valley
        }""")
        page.evaluate("host({t:'panel',on:false})")
        assert page.locator("#guides").is_hidden()
        assert page.evaluate("""() => {
          const pts=[],f=PixelScenes.flurry;
          PixelScenes.flurry=(x,y)=>pts.push([x,y]);
          for(const [x,y] of [[1917,606],[1924,880]])host({t:'down',x:x/4480,y:y/1440});
          PixelScenes.flurry=f;
          return pts.length===2 && Math.abs(pts[0][0]-639)<.01 && Math.abs(pts[1][0]-677)<.01
            && pts.every(q=>Math.abs(q[1]-202)<.01)
        }""")
        page.evaluate("host({t:'panel',on:true})")
        for gap, drop in [(100, 75), (100, -75), (-50, 75)]:
            page.evaluate("""([gap,drop])=>host({t:'layout',top:0,right:2560,bottom:360,
              alignment:{gap,drop,height:250},monitors:[
              {x:1920,y:0,width:2560,height:1440},{x:0,y:0,width:1920,height:1080}]})""", [gap, drop])
            assert page.locator("#drop").input_value() == str(drop)
            page.wait_for_function("""drop=>[...document.querySelectorAll('#stage canvas')].every((c,i)=>{
              const ctx=c.getContext('2d'),expected=i&&drop<0?108*4:0;
              if(ctx.getTransform().f!==expected || c.height!==(i&&drop>0?468:360)*(i?4:3))return false;
              return [0,c.width-1].every(x=>[0,c.height-1].every(y=>ctx.getImageData(x,y,1,1).data[3]===255))
            })""", arg=drop)
        page.locator("#alignReset").click()
        assert page.evaluate("sent.at(-1).gap===0 && sent.at(-1).drop===0 && sent.at(-1).height===250")
        page.evaluate("host({t:'layout',top:0,right:0,bottom:0})")
        assert page.locator("#alignment").is_hidden()
        page.set_viewport_size({"width": 1280, "height": 720})
        page.wait_for_function("PixelScenes.W===640 && document.querySelector('#cv').width===1280")
        page.evaluate("window.originalLayers=PixelScenes.G.layers")
        for wx in ("freeze", "thaw", "fog", "clouds", "auto"):
            page.locator(f'[data-k="weather"] [data-v="{wx}"]').click()
            page.wait_for_function("""wx=>wx==='auto' ? !!PixelScenes.WAUTO.seg :
                PixelScenes.E.transition.id.startsWith(wx+'|')""", arg=wx)
            assert page.evaluate("originalLayers===PixelScenes.G.layers")
        page.evaluate("""host({t:'panel',on:true,cfg:{fps:60,hotkey:'Ctrl+Alt+W',interactive:true,cover:true}})""")
        page.locator('[data-f="120"]').click()
        assert page.evaluate("sent.some(m=>m.t==='set'&&m.k==='fps'&&m.v===120)")
        for button in page.locator("#favs button").all():
            link = button.get_attribute("data-h")
            button.click()
            page.wait_for_function("id=>PixelScenes.G.scene.id===id && document.querySelector('#load').hidden",
                                   arg=link.split("-")[0])
            assert page.evaluate("scenePage.st.hd") == link.endswith("-hd")
        # The tray can resend the same URL after a panel edit.
        page.evaluate("""() => {
          const link = document.querySelector('#favs button').dataset.h;
          host({t:'scene',hash:link});
          scenePage.st.hour=1;
          host({t:'scene',hash:link});
        }""")
        page.wait_for_function("PixelScenes.G.scene.id==='gorge' && scenePage.st.hour>13")
        page.evaluate("host({t:'pause',on:true})")
        stopped = page.evaluate("PixelScenes.E.time")
        page.wait_for_timeout(150)
        assert page.evaluate("PixelScenes.E.time") == stopped
        page.evaluate("host({t:'pause',on:false})")
        page.wait_for_function("t=>PixelScenes.E.time>t", arg=stopped)
        page.evaluate("scenePage.st.mode='hold'")
        for hour in (23.98, 0.01, 6.95, 14.3):
            page.evaluate("h=>{scenePage.st.hour=h}", hour)
            page.wait_for_function("""hour => {
              const F=PixelScenes, p=F.pairAt(F.E.hour), missing=F.missingKeys();
              return F.E.hour===hour && !missing.includes(p.a) && !missing.includes(p.b)
                && Object.keys(F.KDEF).length-missing.length<=3
            }""", arg=hour)
        page.evaluate("scenePage.hold(true)")
        count = page.evaluate("""() => {
          const F=PixelScenes, c=document.createElement('canvas'), g=c.getContext('2d');
          let count=0;
          for(const scene of Object.values(F.SCENES)){
            for(const opt of Object.keys(scene.option?.values||{std:1})){
              F.setup({scene:scene.id,seed:11,opt,pal:'Duel 256'});
              if(!F.G.art && F.G.layers.some(o=>!(o.L.nrm instanceof Int16Array)))
                throw Error('uncompressed normals in '+scene.id);
              if(opt===(scene.option?.def||'std')){
                const keys=Object.keys(F.G.weather),seen=new Set();
                let prev='';
                for(let i=0;i<keys.length;i++){
                  F.stepWeather('auto',.01,0);
                  const k=F.WAUTO.seg.k;
                  if(!keys.includes(k)||seen.has(k)||(prev==='freeze')!==(k==='thaw'))
                    throw Error(scene.id+' invalid rotation '+k);
                  seen.add(k);prev=k;
                  F.stepWeather('auto',10,0);
                  if(F.E.wv.ice!==+(k==='freeze')||F.E.wv.clouds!==+(k==='clouds')||F.E.wv.fog!==+(k==='fog'))
                    throw Error(scene.id+' wrong automatic target '+k);
                  F.stepWeather('auto',F.WAUTO.left*90+.1,0);
                }
                if (prev==='freeze'||seen.has('freeze')!==!!scene.freezes)throw Error(scene.id+' incomplete round');
                const p=F.pairAt(8);F.E.hour=8;F.makeKey(p.a);F.makeKey(p.b);
                c.width=640;c.height=360;
                for(const wx of ['fog','clouds']){
                  F.stepWeather(wx,10,0); F.render(g,1,'still'); count++;
                }
                if(scene.freezes){
                  F.stepWeather('thaw',10,0); F.stepWeather('freeze',5,0); F.render(g,1,'still'); count++;
                  let ice=false,open=false;
                  for(const {edge,im} of F.G.ice)for(let j=0;j<edge.length;j++)if(edge[j]){
                    const alpha=im.data[j*4+3];ice ||= alpha===255;open ||= alpha===0;
                  }
                  if(!ice||!open||F.E.wv.ice!==.5)throw Error(scene.id+' invalid ice front');
                  F.stepWeather('thaw',0,0);
                  if(F.E.wv.ice!==.5)throw Error('ice jumped on reversal');
                  F.stepWeather('thaw',5,0);
                  if(F.E.wv.ice!==.25)throw Error('thaw did not ease');
                }
              }
              for(const [h,wx,sc] of [[6.8,'mist',1],[14,'storm',3],[23,'clear',1]]){
                const p=F.pairAt(h);
                F.makeKey(p.a); F.makeKey(p.b);
                c.width=F.W*sc; c.height=F.H*sc;
                F.E.hour=h; F.E.hdRefl=sc>1;
                F.stepWeather(wx,60,10);
                F.update(.033,'glide'); F.render(g,sc,'glide',true);
                if (F.G.art && sc===3) {
                  F.E.hdRefl=false;
                  F.update(.033,'glide'); F.render(g,sc,'glide',true);
                }
                if (!g.getImageData(320*sc,180*sc,1,1).data[3]) throw Error(scene.id+' blank');
                count++;
              }
            }
          }
          return count
        }""")
        assert not errors, errors
        print(f"Passed {count} renders, weather rotations, freeze/thaw, all display modes, aligned snow, true palettes, clock depth and reflections, CPU water, presets and host controls.")
        browser.close()


if __name__ == "__main__":
    main()
