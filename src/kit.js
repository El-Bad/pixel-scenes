// Buildings and props for scenes, drawn with lit materials so they follow the sun through the day.
// Every function takes a layer and a base point and returns what it made that the engine animates:
// { lights: [...], smoke: [...], flames: [...], beam }. Merge them with S.merge and hand them to the engine.
(()=>{
const S=PixelScenes.S,{put,lit,hash2,SNOW,ICE,GRAN,BARK,WOOD,PLANK,BRED,WALL,CANVAS,GLASS,FLAME}=S;
const rect=(l,x,y,w,h,m,lv)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)put(l,x+i,y+j,m,lv)};
const out=()=>({lights:[],smoke:[],flames:[],beam:null});
S.merge=(...os)=>{const r=out();for(const o of os){if(!o)continue;r.lights.push(...o.lights);r.smoke.push(...o.smoke);r.flames.push(...o.flames);r.beam=o.beam||r.beam}return r};
S.rect=rect;

// a window: frame, glass that glows after dark, a cross bar, snow on the sill
function win(l,o,x,y,w,h,lyr,glow=true){
  rect(l,x-1,y-1,w+2,h+2,WOOD,.12);rect(l,x,y,w,h,glow?GLASS:ICE,glow?.35:.3);
  if(w>3)rect(l,x+(w>>1),y,1,h,WOOD,.15);if(h>3)rect(l,x,y+(h>>1),w,1,WOOD,.15);
  for(let i=-1;i<=w;i++)put(l,x+i,y+h+1,SNOW,lit(0,-1,.35));
  if(glow)o.lights.push({layer:lyr,x:x+w/2,y:y+h/2,r:Math.max(w,h)*2.2+6,kind:'win'})}
S.window=(l,x,y,w,h,lyr,glow)=>{const o=out();win(l,o,x,y,w,h,lyr,glow);return o};

// a snowy gable roof over [x0, x0+w] with its apex at ay; returns the eave line function
function roof(l,x0,w,ay,gh,ov=6,th=5){const cx=x0+w/2,edge=x=>ay+Math.round(Math.abs(x-cx)*gh/(w/2));
  for(let x=Math.floor(x0-ov);x<=x0+w+ov;x++){const e=edge(x),left=x<cx,sn=(hash2(x,7)-.5)*1.5;
    for(let y=Math.round(e-th+sn);y<=e;y++)put(l,x,y,SNOW,y<e-th+2?lit(left?-.3:.3,-.95,.3):lit(left?-.6:.6,-.7,.4));
    put(l,x,e+1,WOOD,.05);
    if((x<x0||x>x0+w)&&hash2(x,11)<.5){const n=2+Math.floor(hash2(x,12)*5);for(let k=0;k<n;k++)put(l,x,e+2+k,ICE,k<n/2?.75:.5)}}
  return edge}
S.roof=roof;

// a log or plank house. o: { w, wh (wall height), gh (gable height), wall: material, wins: [[dx,dy,w,h,lit]], gable, chim (0..1 or false), door }
S.house=(l,x0,yb,lyr,o={})=>{const r=out(),w=o.w||72,wh=o.wh||28,gh=o.gh||22,cx=x0+w/2,wt=yb-wh,ay=wt-gh,m=o.wall||WOOD;
  const face=(x,y)=>put(l,x,y,m,(yb-y)%4===0?lit(0,.7,.7):lit((x-cx)/w*.15,-.05,1));
  for(let y=wt;y<yb;y++)for(let x=x0;x<x0+w;x++)face(x,y);
  for(let y=ay;y<wt;y++){const hw=(y-ay)/gh*w/2;for(let x=Math.round(cx-hw);x<=cx+hw;x++)face(x,y)}
  // corner posts
  for(let y=wt;y<yb;y++){put(l,x0,y,WOOD,lit(-1,0,.4));put(l,x0+w-1,y,WOOD,lit(1,0,.4))}
  if(o.chim!==false){const chx=Math.round(x0+w*(o.chim??.7)),chw=10,e=ay+Math.round(Math.abs(chx+chw/2-cx)*gh/(w/2)),top=e-16;
    for(let y=top;y<e+2;y++)for(let x=chx;x<chx+chw;x++)put(l,x,y,GRAN,(y-top)%4===0?lit(0,.6,.8):lit(x<chx+2?-.8:x>chx+chw-3?.8:0,0,.8));
    for(let x=chx-2;x<chx+chw+2;x++){put(l,x,top-1,SNOW,lit(0,-1,.3));put(l,x,top-2,SNOW,lit(0,-1,.3))}
    r.smoke.push({layer:lyr,x:chx+chw/2,y:top-3})}
  roof(l,x0,w,ay,gh,o.ov??7,o.th??5);
  for(const [dx,dy,ww,hh,on] of (o.wins||[[8,8,14,10,1],[w-22,8,14,10,1]]))win(l,r,x0+dx,wt+dy,ww,hh,lyr,!!on);
  if(o.gable!==null&&gh>=18)win(l,r,Math.round(cx-4),ay+Math.round(gh*.45),8,6,lyr,o.gable??1);
  const dw=o.door||12;rect(l,Math.round(cx-dw/2),yb-20,dw,20,WOOD,.12);put(l,Math.round(cx+dw/2-3),yb-10,FLAME,.5);
  for(let x=x0-5;x<x0+w+5;x++)for(let y=yb-3;y<yb+1;y++)put(l,x,y,SNOW,lit((hash2(x,3)-.5)*.6,-.9,.4));
  return r};

// a small chapel with a bell tower and steeple
S.chapel=(l,x0,yb,lyr)=>{const r=out(),w=40,wh=36,gh=20,cx=x0+w/2,wt=yb-wh,ay=wt-gh;
  const face=(x,y,c)=>put(l,x,y,WALL,lit((x-c)/w*.6,0,1));
  for(let y=ay;y<yb;y++){const hw=y<wt?(y-ay)/gh*w/2:w/2;for(let x=Math.round(cx-hw);x<=cx+hw;x++)face(x,y,cx)}
  roof(l,x0,w,ay,gh,5,5);
  win(l,r,x0+6,wt+8,6,16,lyr);win(l,r,x0+w-12,wt+8,6,16,lyr);
  const tw=16,tx=Math.round(cx-tw/2),tt=ay-26;
  for(let y=tt;y<yb;y++)for(let x=tx;x<tx+tw;x++)put(l,x,y,WALL,lit(x<cx-4?-.6:x>cx+4?.6:0,0,1));
  win(l,r,Math.round(cx-3),tt+6,6,8,lyr);
  const sh=32;for(let k=0;k<sh;k++){const hw=Math.round((sh-k)/sh*(tw/2+2));for(let x=Math.round(cx-hw);x<=cx+hw;x++)put(l,x,tt-k,x<cx?SNOW:WOOD,x<cx?lit(-.6,-.6,.5):.15)}
  rect(l,Math.round(cx),tt-sh-8,2,8,WOOD,.2);rect(l,Math.round(cx-3),tt-sh-6,8,2,WOOD,.2);
  rect(l,Math.round(cx-4),yb-16,8,16,WOOD,.12);
  for(let x=x0-4;x<x0+w+4;x++)for(let y=yb-3;y<yb+1;y++)put(l,x,y,SNOW,lit(0,-.9,.4));
  return r};

// a street lamp
S.lamp=(l,x,yb,lyr)=>{const r=out(),h=28;rect(l,x,yb-h,2,h,WOOD,.15);const lx=x-2,ly=yb-h-6;
  rect(l,lx-1,ly-1,8,8,WOOD,.12);rect(l,lx,ly,6,6,GLASS,.4);for(let i=-1;i<7;i++)put(l,lx+i,ly-2,SNOW,lit(0,-1,.3));
  r.lights.push({layer:lyr,x:lx+3,y:ly+3,r:22,kind:'lamp'});return r};

// a lighthouse: banded tapering tower, gallery, lantern room and a turning beam
S.lighthouse=(l,cx,yb,lyr)=>{const r=out(),h=100,bw=26,tw=16,top=yb-h;
  for(let y=top;y<yb;y++){const t=(y-top)/h,hw=(tw+(bw-tw)*t)/2,band=Math.floor((yb-y)/16)%2;
    for(let x=Math.round(cx-hw);x<=cx+hw;x++){const nx=(x-cx)/(hw+.5);put(l,x,y,band?BRED:WALL,lit(nx,0,Math.sqrt(Math.max(0,1-nx*nx))))}}
  rect(l,cx-14,top-4,29,4,WOOD,.15);for(let x=cx-14;x<cx+15;x++)put(l,x,top-5,SNOW,lit(0,-1,.3));
  const lw=12,lh=12,lx=cx-6,ly=top-4-lh;rect(l,lx-1,ly,lw+2,lh,WOOD,.12);rect(l,lx,ly,lw,lh,GLASS,.5);
  for(let k=0;k<8;k++)for(let x=lx-3+k;x<lx+lw+3-k;x++)put(l,x,ly-1-k,k===0?SNOW:WOOD,k===0?lit(0,-1,.3):lit((x-cx)/10,-.5,.6));
  rect(l,cx,ly-12,2,4,WOOD,.15);
  win(l,r,cx-2,top+38,4,6,lyr);rect(l,cx-4,yb-14,8,14,WOOD,.12);
  r.beam={layer:lyr,x:cx,y:ly+lh/2};r.lights.push({layer:lyr,x:cx,y:ly+lh/2,r:30,kind:'lamp'});return r};

// a red gambrel barn with a hay loft window
S.barn=(l,x0,yb,lyr)=>{const r=out(),w=88,wh=36,cx=x0+w/2,wt=yb-wh,k1=w*.25,prof=d=>{d=Math.abs(d);return d<k1?d*.45:k1*.45+(d-k1)*1.25},ay=wt-Math.round(prof(w/2)),edge=x=>ay+Math.round(prof(x-cx));
  for(let y=ay;y<yb;y++)for(let x=x0;x<x0+w;x++)if(y>=edge(x))put(l,x,y,BRED,(x-x0)%8===0?lit(-.5,0,.8):lit(0,0,1));
  for(let x=x0-6;x<=x0+w+6;x++){const e=Math.min(edge(x),wt+4),left=x<cx;for(let y=e-5;y<=e;y++)put(l,x,y,SNOW,lit(left?-.55:.55,-.75,.4));put(l,x,e+1,WOOD,.05)}
  const dw=32,dh=26,d0=Math.round(cx-dw/2),dy0=yb-dh;rect(l,d0-2,dy0-2,dw+4,dh+2,WALL,lit(0,0,1));rect(l,d0,dy0,dw,dh,BRED,.25);
  for(let k=0;k<dh;k++){const a=Math.round(k*(dw/2)/dh);for(const x of [d0+a,d0+dw/2-1-a,d0+dw/2+a,d0+dw-1-a])put(l,x,dy0+k,WALL,lit(0,0,1))}
  rect(l,Math.round(cx),dy0,1,dh,WALL,lit(0,0,1));
  win(l,r,Math.round(cx-6),ay+16,12,10,lyr);
  for(let x=x0-5;x<x0+w+5;x++)for(let y=yb-3;y<yb+1;y++)put(l,x,y,SNOW,lit(0,-.9,.4));
  return r};

// a silo with a snowy dome
S.silo=(l,cx,yb)=>{const w=26,h=80,top=yb-h,hw=w>>1;
  for(let y=top;y<yb;y++)for(let x=cx-hw;x<=cx+hw;x++){const nx=(x-cx)/(hw+.5);put(l,x,y,WALL,(yb-y)%14===0?lit(nx,.6,.7):lit(nx,0,Math.sqrt(Math.max(0,1-nx*nx))))}
  for(let y=top-hw;y<top;y++){const dy=top-y,ww=Math.round(Math.sqrt(Math.max(0,hw*hw-dy*dy)));for(let x=cx-ww;x<=cx+ww;x++)put(l,x,y,SNOW,lit((x-cx)/hw,-dy/hw-.3,.5))}
  return out()};

// a tent that glows from inside after dark
S.tent=(l,cx,yb,lyr)=>{const r=out(),w=64,h=42;
  for(let k=0;k<h;k++){const hw=Math.round(k/h*w/2),y=yb-h+k;for(let x=cx-hw;x<=cx+hw;x++)put(l,x,y,CANVAS,x<cx?lit(-.7,-.3,.6):lit(.7,-.3,.6))}
  for(let k=0;k<h;k++){const y=yb-h+k,hw=Math.round(k/h*w/2);put(l,cx-hw,y,SNOW,lit(-.6,-.7,.4));put(l,cx-hw+1,y,SNOW,lit(-.6,-.7,.4))}
  const dh=22;for(let k=0;k<dh;k++){const hw=Math.round(k/dh*10);rect(l,cx-hw,yb-dh+k,hw*2+1,1,CANVAS,.05)}
  rect(l,cx,yb-h-4,2,4,WOOD,.2);
  r.lights.push({layer:lyr,x:cx,y:yb-h/2,r:46,kind:'win'});return r};

// a campfire: stones, crossed logs and flames that flicker (as an overlay)
S.campfire=(l,cx,yb,lyr,lit_=true)=>{const r=out();
  for(let k=-10;k<=10;k+=4){put(l,cx+k,yb,GRAN,lit(0,-.7,.6));put(l,cx+k+1,yb,GRAN,lit(.5,-.5,.6))}
  rect(l,cx-8,yb-2,18,2,WOOD,.2);for(let k=0;k<8;k++){put(l,cx-6+k,yb-2-k,WOOD,.25);put(l,cx+6-k,yb-2-k,WOOD,.15)}
  if(lit_){const fh=16;for(let k=0;k<fh;k++){const hw=Math.round((fh-k)/fh*7);for(let x=cx-hw;x<=cx+hw;x++){put(l,x,yb-2-k,FLAME,1);r.flames.push(x,yb-2-k,k)}}
    r.lights.push({layer:lyr,x:cx,y:yb-8,r:70,kind:'fire'});r.smoke.push({layer:lyr,x:cx,y:yb-20,rise:9,life:3.6,every:.22,dense:.6})}
  else r.smoke.push({layer:lyr,x:cx,y:yb-4,rise:4,life:2.4,every:.6,dense:.35});
  return r};
// the colour of a flame pixel at time t: kind is its height above the fire base
S.flame=(k,x,y,t,K)=>{const n=S.vn(x*.45,(y+t*14)*.35)+k*.035-S.vn(x*.9+t,y*.2)*.25;return K.fire[n<.35?0:n<.55?1:n<.72?2:3]};

// a deer, 12x9 art pixels drawn at scale z
const DEER=['........x.x.','.........xx.','.........xxx','.xxxxxxxxxx.','xxxxxxxxxxx.','.xxxxxxxxx..','.x.x....x.x.','.x.x....x.x.','.x.x....x.x.'];
S.deer=(l,x0,yb,flip=false,z=2)=>{DEER.forEach((row,j)=>{for(let i=0;i<row.length;i++)if(row[i]==='x')rect(l,x0+(flip?row.length-1-i:i)*z,yb-(DEER.length-j)*z,z,z,BARK,j<4?.45:.25)});return out()};

// a wooden fence along a ground line
S.fence=(l,top,x0,x1,dy=0)=>{for(let x=x0;x<x1;x++){const by=Math.round(top[x])+dy;if(by>=S.H)continue;
  if((x-x0)%16===0){rect(l,x,by-16,2,16,WOOD,.25);put(l,x,by-17,SNOW,lit(0,-1,.3));put(l,x+1,by-17,SNOW,lit(0,-1,.3))}
  put(l,x,by-12,WOOD,.3);put(l,x,by-13,SNOW,lit(0,-1,.3));put(l,x,by-6,WOOD,.25)}return out()};
})();

// shared backdrop: a far range and a lower mid range, both hazy; returns two layers
(()=>{const S=PixelScenes.S;
S.backdrop=(o={})=>{const {H}=S,base=o.base||224;
  const far=S.layer(.04,.45);S.range(far,{n:o.n||5,hmin:H*(o.hmin||.13),hmax:H*(o.hmax||.3),base,bottom:base+22,rough:24,det:7,st:.16,s:o.s1||7,mb:5,sf:.045});
  const mid=S.layer(.1,.22);S.range(mid,{n:4,hmin:H*.06,hmax:H*.15,base:base+10,bottom:base+34,rough:16,det:8,st:.2,s:o.s2||19,mb:4,sf:.055});
  if(o.forest!==false)for(let x=0;x<mid.w;x+=3+Math.floor(S.R()*4)){let y=0;while(y<H&&!S.has(mid,x,y))y++;const yb=base+8+Math.floor(S.R()*20);if(yb>y+6&&S.fbm(x*.03,3,2)>.4)S.spruce(mid,x,yb,6+Math.floor(S.R()*8),{snow:.5})}
  return[{L:far,f:.04,fog:1},{L:mid,f:.1,fog:.8}]};
// a height line: base + gentle waves, as a Float32Array of the layer's width
S.line=(l,base,amp=8,freq=.012,seed=1)=>{const t=new Float32Array(l.w);for(let x=0;x<l.w;x++)t[x]=base+Math.sin(x*freq+seed)*amp*.5-(S.fbm(x*freq*2,seed,3)-.5)*amp;return t};
// flatten a height line around cx for a building; returns the ground height there
S.flatten=(t,cx,hw,blend=30)=>{cx=Math.max(0,Math.min(t.length-1,Math.round(cx)));const cb=t[cx];for(let x=0;x<t.length;x++){const d=Math.abs(x-cx);if(d<hw+blend){const k=Math.min(1,Math.max(0,(d-hw)/blend));t[x]=cb+(t[x]-cb)*k}}return Math.round(cb)};
// spruces along a height line, skipping keep-out zones [[cx, halfWidth], ...]
S.trees=(l,t,o={})=>{const ps=[];for(let x=o.x0??4;x<(o.x1??l.w);x+=(o.gap||[24,40])[0]+Math.floor(S.R()*(o.gap||[24,40])[1])){if(t[x]>=S.H-6||(o.keep||[]).some(([c,h])=>Math.abs(x-c)<h))continue;ps.push({x,h:(o.h||[36,56])[0]+Math.floor(S.R()*(o.h||[36,56])[1])})}
  ps.sort((a,b)=>b.h-a.h).forEach(p=>S.spruce(l,p.x,Math.round(t[p.x])+2,p.h,{snow:o.snow??.62}))};
// snow ground under a height line, with drift streaks
S.snowfield=(l,t,scale=1)=>{S.ground(l,t,0,scale)};
// open or frozen water between y0 and y1 (or to the bottom); returns the open water pixels as [x, y, 0, ...]
S.water=(l,y0,y1,frozen,edge)=>{const {H,fbm,lit,put,ICE,SNOW,WATER}=S,water=[];
  for(let y=y0;y<(y1??H);y++){const k=(y-y0)/((y1??H)-y0);for(let x=0;x<l.w;x++){if(edge&&!edge(x,y))continue;
    if(!frozen||fbm(x*.02,y*.15,3)<.3-k*.1){put(l,x,y,WATER,.3);water.push(x,y,0);continue}
    if(fbm(x*.012/(1+k),y*.18,3)+k*.1>.52)put(l,x,y,SNOW,lit((fbm(x*.03,y*.3,2)-.5)*1.2,-.85,.45));
    else put(l,x,y,ICE,lit((fbm(x*.08,y*.6,2)-.5)*.8,-.3,.8))}}
  return water};
})();
