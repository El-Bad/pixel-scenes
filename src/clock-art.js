// Hand-drawn bitmap type. Each row is a bit mask, leftmost pixel first.
// The small alphabet is shared by the calendar and the meridiem.
(() => {
  const small = {
    A:'25755',B:'65656',C:'34443',D:'65556',E:'74647',F:'74644',G:'34553',
    H:'55755',I:'72227',J:'11152',K:'55655',L:'44447',M:[17,27,21,17,17],
    N:[9,13,11,9,9],O:'25552',P:'65644',Q:'25573',R:'65655',S:'34216',
    T:'72222',U:'55557',V:'55552',W:[17,17,21,27,17],X:'55255',Y:'55222',Z:'71247',
    0:'75557',1:'26227',2:'71747',3:'71717',4:'55711',5:'74717',6:'34757',
    7:'71122',8:'75757',9:'75716','/':'11244','-':'00700',',':'00002','.':'00001'
  };
  const summit = [
    [14,27,27,27,27,27,27,27,14],[4,12,28,12,12,12,12,12,30],
    [14,27,3,3,6,12,24,24,31],[30,3,3,3,14,3,3,3,30],
    [3,7,15,27,27,31,3,3,3],[31,24,24,30,3,3,3,27,14],
    [7,12,24,24,30,27,27,27,14],[31,3,3,6,6,12,12,12,12],
    [14,27,27,27,14,27,27,27,14],[14,27,27,27,15,3,3,6,28]
  ];
  const ridge = [
    [14,17,17,17,17,17,17,17,14],[4,12,20,4,4,4,4,4,31],
    [14,17,1,1,2,4,8,16,31],[30,1,1,2,12,2,1,1,30],
    [2,6,10,18,18,31,2,2,2],[31,16,16,30,1,1,1,17,14],
    [6,8,16,16,30,17,17,17,14],[31,1,1,2,2,4,4,8,8],
    [14,17,17,17,14,17,17,17,14],[14,17,17,17,15,1,1,2,12]
  ];
  const signal = [63,6,91,79,102,109,125,7,127,111].map(bits => {
    const top=(bits&32?16:0)|(bits&2?1:0),bottom=(bits&16?16:0)|(bits&4?1:0);
    return [bits&1?14:0,top,top,top,bits&64?14:0,bottom,bottom,bottom,bits&8?14:0];
  });
  function row(text,face) {
    let width=0;
    const spacing=face?2:1;
    const glyphs=[];
    for (const c of text.toUpperCase()) {
      if (/\s/.test(c)) {width+=2;continue}
      const large=face && /[0-9:]/.test(c);
      const w=large ? (c===':'?1:5) : /[MW]/.test(c)?5:c==='N'?4:/[.,]/.test(c)?2:3;
      const rows=large ? (c===':'?[0,0,1,1,0,0,1,1,0]:face[+c]) : small[c];
      if(!rows)continue;
      glyphs.push({rows,w,x:width,y:face&&!large?4:0});
      width+=w+spacing;
    }
    return {glyphs,width:Math.max(0,width-spacing)};
  }
  function layout(cfg,time,date) {
    const face={summit,ridge,signal}[cfg.face]||summit;
    const main=row(time,face),sub=row(date);
    return {main,sub,w:Math.max(main.width,sub.width)+8,h:date?21:15};
  }
  function write(g,line,w,top) {
    for(const {rows,x,y,w:width} of line.glyphs){
      const left=x+Math.floor((w-line.width)/2);
      for(let i=0;i<rows.length;i++)for(let j=0;j<width;j++)
        if(rows[i] & (1<<(width-1-j)))g.fillRect(left+j,top+y+i,1,1);
    }
  }
  function surface(w,h) {
    const c=document.createElement('canvas');
    c.width=w;c.height=h;
    return c.getContext('2d');
  }
  // Light the sprite once per tick or lighting change. Short bright top
  // edges, a blue undershadow and a restrained halo keep the counters open.
  function paint(state,night,warm) {
    const {main,sub,w,h}=layout(state,state.time,state.dateText);
    const mask=surface(w,h),g=surface(w,h);
    write(mask,main,w,3);write(mask,sub,w,14);
    const tint=state.light==='lamp'?1:state.light==='ice'?0:Math.min(1,Math.max(0,(warm-.1)*1.7));
    const tone=(cold,lit)=>'rgb('+cold.map((v,i)=>Math.round(v+(lit[i]-v)*tint)).join(',')+')';
    const halo=tone([94,222,255],[255,157,52]);
    mask.globalCompositeOperation='source-atop';
    const grad=mask.createLinearGradient(0,3,0,12);
    grad.addColorStop(0,tone([248,255,255],[255,253,227]));
    grad.addColorStop(.58,tone([218,251,255],[255,231,166]));
    grad.addColorStop(1,tone([134,218,255],[255,178,94]));
    mask.fillStyle=grad;mask.fillRect(0,0,w,13);
    mask.fillStyle=tone([182,214,243],[254,218,177]);mask.fillRect(0,13,w,h-13);
    const ink=mask.canvas;
    const glow=state.glow/100;
    if(glow){
      const spill=g.createRadialGradient(w/2,7,1,w/2,7,w*.5);
      spill.addColorStop(0,halo);spill.addColorStop(1,'transparent');
      g.save();g.translate(0,7);g.scale(1,14/w);g.translate(0,-7);
      g.globalAlpha=glow*(.14+.21*night);
      g.fillStyle=spill;g.fillRect(0,7-w/2,w,w);g.restore();
      g.shadowBlur=5;g.shadowColor=halo;g.globalAlpha=glow*(.55+.45*night);
      g.drawImage(ink,0,0);g.drawImage(ink,0,0);
      g.shadowBlur=0;g.globalAlpha=1;
    }
    // Separate adjacent strokes from bright snow without a solid panel.
    const edge=surface(w,h);
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])edge.drawImage(ink,dx,dy);
    edge.globalCompositeOperation='source-in';
    edge.fillStyle=tone([10,20,53],[50,29,50]);
    edge.fillRect(0,0,w,h);
    g.globalAlpha=.78-night*.24;
    g.drawImage(edge.canvas,0,0);
    g.globalAlpha=1;
    g.drawImage(ink,0,0);
    return g.canvas;
  }
  let cached=null;
  function project(state,v,F) {
    if(!state||!v.outputs.some(o=>o.index===state.monitor))return null;
    const p=F.pairAt(F.E.hour),a=F.KDEF[p.a],b=F.KDEF[p.b];
    const mix=(x,y)=>Math.round((x+(y-x)*p.w)*16)/16;
    const night=mix(a.night,b.night),warm=mix(a.sun[0]-a.sun[2],b.sun[0]-b.sun[2]);
    if(!cached||state!==cached.state||cached.night!==night||cached.warm!==warm)
      cached={state,night,warm,ink:paint(state,night,warm)};
    const {ink}=cached;
    const w=Math.round(state.width/v.unit),h=Math.round(state.height*F.H/v.h);
    const x=Math.round(v.x+(state.cx-v.x0)/v.unit-w/2);
    const y=Math.round(v.y+(state.cy-v.y0)*F.H/v.h-h/2);
    return {ink,x,y,w,h,depth:state.depth,reflect:state.reflect,prepare,draw,lightWater,restore,reflectRows};
  }
  // Only the far setting needs an extra cutout. The nearer islands and
  // banks naturally paint over the clock later in the scene's layer order.
  function prepare(layer,left,top,waterline) {
    if(this.depth!=='valley')return;
    const {x,y,w,h}=this,dx=Math.round(left-x),dy=Math.round(top-y);
    const key=[dx,dy,w,h,waterline-y].join(',');
    if(cached.layer!==layer||cached.cutKey!==key){
      const g=cached.cut||surface(w,h);
      if(g.canvas.width!==w||g.canvas.height!==h){g.canvas.width=w;g.canvas.height=h}
      g.clearRect(0,0,w,h);
      g.imageSmoothingEnabled=false;
      g.drawImage(this.ink,0,0,w,h);
      g.save();
      g.beginPath();g.rect(0,0,w,Math.min(h,waterline-y));g.clip();
      g.globalCompositeOperation='destination-out';
      g.drawImage(layer,dx,dy);
      g.restore();
      cached.cut=g;cached.cutKey=key;cached.layer=layer;
    }
    this.ink=cached.cut.canvas;
  }
  function draw(ctx,sc) {
    ctx.drawImage(this.ink,this.x*sc,this.y*sc,this.w*sc,this.h*sc);
  }
  // Temporarily add the clock to the real water sampler. Preserve only a
  // clock-sized patch so the visible face can be drawn at any depth later.
  let patch;
  function lightWater(ctx,sc,viewX,viewY,waterline) {
    if(!this.reflect||this.y>=waterline)return;
    const x=this.x*sc,y=this.y*sc,w=this.w*sc,h=Math.min(this.h,waterline-this.y)*sc;
    if(!patch||patch.canvas.width!==w||patch.canvas.height!==h)patch=surface(w,h);
    patch.clearRect(0,0,w,h);
    patch.drawImage(ctx.canvas,x-viewX*sc,y-viewY*sc,w,h,0,0,w,h);
    ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
    this.draw(ctx,sc);
    ctx.restore();
    this.source=ctx;
  }
  function restore(sc) {
    if(this.source)this.source.drawImage(patch.canvas,this.x*sc,this.y*sc);
    this.source=null;
  }
  // Indexed water normally reflects a precomputed light key. Add only the
  // affected rows to its existing water mask, without forcing HD rendering.
  function reflectRows(o,pan,line,t) {
    if(!this.reflect||this.y>=line)return;
    const g=o.g;
    g.save();g.globalCompositeOperation='source-atop';g.globalAlpha=.56;
    const start=Math.max(o.y0,line,Math.floor(line+(line-this.y-this.h)/1.35));
    const end=Math.min(o.y0+o.h,Math.ceil(line+(line-this.y)/1.35));
    for(let y=start;y<end;y++){
      const k=y-line,sy=line-1-Math.round(k*1.35)-this.y;
      if(sy<0||sy>=this.h)continue;
      const dx=Math.round(Math.sin(k*.22-t*.55)*Math.min(1.6,k*.03));
      g.drawImage(this.ink,0,sy*this.ink.height/this.h,this.ink.width,this.ink.height/this.h,
        this.x+pan-o.x0-dx,y-o.y0,this.w,1);
    }
    g.restore();
  }
  window.clockArt={layout,project};
})();
