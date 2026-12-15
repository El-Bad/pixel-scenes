// The widget shows real Colorado time even when the scene is on a faster clock.
window.createDesktopClock = function(host) {
  const $ = id => document.getElementById(id);
  const widget = $('desktopClock'), size = $('clockSize'), date = $('clockDate');
  const formats = {
    long: {weekday:'long', month:'long', day:'numeric'},
    short: {weekday:'short', month:'short', day:'numeric', year:'numeric'},
    us: {month:'2-digit', day:'2-digit', year:'numeric'},
    day: {day:'2-digit', month:'2-digit', year:'numeric'},
    iso: {year:'numeric', month:'2-digit', day:'2-digit'}
  };
  const defaults = {on:false, seconds:false, date:true, h24:false, format:'short',
    size:52, monitor:0, x:.89, y:.1};
  let cfg = {...defaults}, screens = [], drag, timer, timeFormat, dateFormat, paused = false;
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const save = () => host.postMessage({t:'clock', v:cfg});
  function screenAt(i) {
    const s = screens[i] || screens[0];
    const d = devicePixelRatio || 1;
    return s ? {x:s.x/d,y:s.y/d,w:s.width/d,h:s.height/d} : {x:0,y:0,w:innerWidth,h:innerHeight};
  }
  function position() {
    const s = screenAt(cfg.monitor);
    widget.style.left = Math.round(s.x + cfg.x * Math.max(0,s.w-widget.offsetWidth))+'px';
    widget.style.top = Math.round(s.y + cfg.y * Math.max(0,s.h-widget.offsetHeight))+'px';
  }
  function tick() {
    clearTimeout(timer);
    if (!cfg.on || paused) return;
    const now = new Date();
    $('clockTime').textContent = timeFormat.format(now);
    date.textContent = cfg.date ? dateFormat.format(now) : '';
    position();
    const interval = cfg.seconds ? 1000 : 60000;
    timer = setTimeout(tick, interval - Date.now()%interval + 10);
  }
  function paint() {
    widget.hidden = !cfg.on;
    widget.style.fontSize = cfg.size+'px';
    size.value = cfg.size;
    $('sizeValue').textContent = cfg.size+' px';
    $('dateFormat').value = cfg.format;
    date.hidden = !cfg.date;
    $('dateFormat').disabled = !cfg.date;
    $('clockOptions').hidden = !cfg.on;
    for (const b of document.querySelectorAll('[data-clock]'))
      b.setAttribute('aria-pressed',String(cfg[b.dataset.clock]));
    const timeZone = 'America/Denver';
    timeFormat = new Intl.DateTimeFormat('en-US',{timeZone,hour:'2-digit',minute:'2-digit',
      second:cfg.seconds?'2-digit':undefined,hourCycle:cfg.h24?'h23':'h12'});
    dateFormat = new Intl.DateTimeFormat(({iso:'sv-SE',day:'en-GB'})[cfg.format] || 'en-US',
      {timeZone,...formats[cfg.format]});
    tick();
  }
  for (const b of document.querySelectorAll('[data-clock]')) b.onclick = () => {
    const k=b.dataset.clock;
    cfg[k]=!cfg[k]; paint(); save();
  };
  $('dateFormat').onchange = e => {cfg.format=e.target.value; paint(); save()};
  size.oninput = () => {cfg.size=+size.value; paint()};
  size.onchange = save;
  $('clockReset').onclick = () => {
    Object.assign(cfg,{monitor:0,x:defaults.x,y:defaults.y,size:defaults.size});
    paint(); save();
  };
  widget.onpointerdown = e => {
    if(e.button!==0 || !document.body.classList.contains('controls'))return;
    e.preventDefault();
    const r=widget.getBoundingClientRect();
    drag={id:e.pointerId,dx:e.clientX-r.x,dy:e.clientY-r.y,startX:e.clientX,
      size:cfg.size,width:r.width,resize:e.target===$('clockGrip')};
    widget.setPointerCapture(e.pointerId);
  };
  widget.onpointermove = e => {
    if(!drag || drag.id!==e.pointerId)return;
    if(drag.resize){
      cfg.size=clamp(Math.round(drag.size*(1+(e.clientX-drag.startX)/drag.width)),24,120);
      widget.style.fontSize=cfg.size+'px';
      size.value=cfg.size;
      $('sizeValue').textContent=cfg.size+' px';
    } else {
      const idx=screens.findIndex((_,i)=>{
        const s=screenAt(i);
        return e.clientX>=s.x&&e.clientX<s.x+s.w&&e.clientY>=s.y&&e.clientY<s.y+s.h;
      });
      if(idx>=0)cfg.monitor=idx;
    }
    const s=screenAt(cfg.monitor);
    cfg.x=clamp(((drag.resize?drag.startX:e.clientX)-drag.dx-s.x)/Math.max(1,s.w-widget.offsetWidth),0,1);
    cfg.y=clamp((e.clientY-drag.dy-s.y)/Math.max(1,s.h-widget.offsetHeight),0,1);
    position();
  };
  widget.onlostpointercapture = () => {if(drag){drag=null;save()}};
  return {
    layout(list,raw) {
      screens=list;
      if(raw && !drag){
        try {
          const state=JSON.parse(raw);
          for(const k of Object.keys(defaults))if(typeof state[k]===typeof defaults[k])cfg[k]=state[k];
          cfg.size=clamp(cfg.size,24,120); cfg.x=clamp(cfg.x,0,1); cfg.y=clamp(cfg.y,0,1);
          if(!Object.hasOwn(formats,cfg.format))cfg.format=defaults.format;
        } catch {}
      }
      paint();
    },
    pause(on){paused=on; tick()}
  };
};
