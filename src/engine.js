// Pixel Scenes engine: 640x360 pixel art landscapes with a continuous day and night cycle and live weather.
// A scene builds its geometry once (layers of material, light level or surface direction per pixel);
// the engine recolours that geometry into light keys through the day and composites them every frame.
// Every colour except the sky gradient snaps to one Lospec palette. See README.md for the scene API.
(()=>{
const W=640,H=360,CP=72;
const PALS=Object.fromEntries(Object.entries(window.PIXEL_PALETTES||{}).map(([n,p])=>[n,p.hex]));
const hx=h=>[parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255];
const lab=c=>{const f=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;const r=f(c[0]),g=f(c[1]),b=f(c[2]);
  let X=(r*.4124+g*.3576+b*.1805)/.95047,Y=r*.2126+g*.7152+b*.0722,Z=(r*.0193+g*.1192+b*.9505)/1.08883;
  const t=v=>v>.008856?Math.cbrt(v):7.787*v+16/116;X=t(X);Y=t(Y);Z=t(Z);return[116*Y-16,500*(X-Y),200*(Y-Z)]};
let PAL,outputPal;
function palette(name,hex){return{name,hex,rgb:hex.map(hx),lab:hex.map(h=>lab(hx(h))),css:hex.map(h=>'#'+h),cache:new Map(),dc:new Map()}}
// Tiny palettes are single ramps. Keep the intermediate light levels until
// the sky, mist and reflections have been composited, then print by value.
function setPal(name,strict=false){
  outputPal=palette(name,PALS[name].split(' '));
  PAL=strict&&outputPal.rgb.length<=8
    ?palette('values',Array.from({length:64},(_,i)=>Math.round(i*255/63).toString(16).padStart(2,'0').repeat(3)))
    :outputPal;
  outputPal.strict=strict}
const d2=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
const cl=v=>v<0?0:v>1?1:v;
const key=c=>(Math.round(cl(c[0])*63)<<12)|(Math.round(cl(c[1])*63)<<6)|Math.round(cl(c[2])*63);
function inkDistance(a,b){return d2(a,b)+1.6*(a[0]-b[0])**2}
function snap(c){if(PAL!==outputPal)return Math.round(cl(.2126*c[0]+.7152*c[1]+.0722*c[2])*63);
  const k=key(c);let v=PAL.cache.get(k);if(v!==undefined)return v;
  const L=lab(c);let bi=0,bd=1e9;for(let i=0;i<PAL.lab.length;i++){const d=outputPal.strict?inkDistance(L,PAL.lab[i]):d2(L,PAL.lab[i]);if(d<bd){bd=d;bi=i}}PAL.cache.set(k,bi);return bi}
function pair(c){const k=key(c);let v=PAL.dc.get(k);if(v)return v;
  const L=lab(c);let a=0,ad=1e9,b=0,bd=1e9;for(let i=0;i<PAL.lab.length;i++){const d=d2(L,PAL.lab[i]);if(d<ad){b=a;bd=ad;a=i;ad=d}else if(d<bd){b=i;bd=d}}
  const A=PAL.lab[a],B=PAL.lab[b],ab=d2(A,B)||1,t=Math.max(0,Math.min(1,((L[0]-A[0])*(B[0]-A[0])+(L[1]-A[1])*(B[1]-A[1])+(L[2]-A[2])*(B[2]-A[2]))/ab));
  v=[a,b,t];PAL.dc.set(k,v);return v}
const BY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],bay=(x,y)=>(BY[(y&3)*4+(x&3)]+.5)/16;
const dsnap=(c,x,y)=>{const p=pair(c);return p[2]>bay(x,y)?p[1]:p[0]};
const mixc=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const lerp=(a,b,t)=>a+(b-a)*t;

// ---------- noise ----------
let SEED=1;
function hash2(x,y){let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(SEED,1442695041)|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return(h>>>0)/4294967296}
function vn(x,y,per){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  let X0=xi,X1=xi+1;if(per){X0=((X0%per)+per)%per;X1=((X1%per)+per)%per}
  const a=hash2(X0,yi),b=hash2(X1,yi),c=hash2(X0,yi+1),d=hash2(X1,yi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
function fbm(x,y,o=4,per=0){let s=0,a=.5,f=1,n=0;for(let i=0;i<o;i++){s+=a*vn(x*f+i*31.7,y*f-i*17.1,per?per*f:0);n+=a;a*=.5;f*=2}return s/n}
function rdg(x,y,o=4){let s=0,a=.5,f=1,n=0;for(let i=0;i<o;i++){const v=1-Math.abs(vn(x*f+i*13.3,y*f+i*7.9)*2-1);s+=a*v*v;n+=a;a*=.5;f*=2}return s/n}
let rs=1;const R=()=>(rs=(Math.imul(rs,1664525)+1013904223)>>>0)/4294967296;

// ---------- materials, light, time of day ----------
const MAT=[null,
 {a:[.86,.89,.95]},{a:[.17,.15,.16]},{a:[.30,.28,.29]},{a:[.045,.10,.075]},
 {a:[.17,.10,.07]},{a:[.42,.31,.15]},{a:[.40,.62,.80]},{a:[.86,.86,.9]},{a:[.8,.82,.88]},{a:[.08,.16,.24]},
 {a:[.80,.78,.74]},{a:[.05,.045,.05]},{a:[.30,.14,.10]},
 {a:[.26,.16,.10]},{a:[.46,.32,.20]},{a:[.46,.11,.09]},{a:[.70,.67,.62]},
 {a:[.72,.42,.20],e:[1,.70,.36],es:'night',ek:.6},{a:[.08,.11,.16],e:[1,.80,.48],es:'night',ek:1},{a:[1,.6,.2],e:[1,.74,.34],es:'always',ek:1}];
const SNOW=1,ROCK=2,GRAN=3,NEED=4,BARK=5,GRASS=6,ICE=7,CLOUD=8,FOG=9,WATER=10,BIRCH=11,BMARK=12,TWIG=13,WOOD=14,PLANK=15,BRED=16,WALL=17,CANVAS=18,GLASS=19,FLAME=20;
const LV=6;let LD=[0,0,1],LN=[0,0,1];const setLD=v=>{const m=Math.hypot(...v);LD=v.map(a=>a/m)};setLD([-.62,-.58,.53]);
const lit=(nx,ny,nz)=>{const m=Math.hypot(nx,ny,nz)||1;LN=[nx/m,ny/m,nz/m];return -1}; // marks 'use the stored direction'
const lq=d=>Math.min(LV-1,Math.floor(d*LV));
let LT;
function colorOf(mat,lv,hz){const k=mat*1000+lv*100+hz;let v=LT.cc.get(k);if(v!==undefined)return v;
  const M=MAT[mat],a=M.a,s=lv/(LV-1);let t=[0,1,2].map(i=>{const x=a[i]*(LT.amb[i]+LT.sun[i]*s);return 1-Math.exp(-2.1*x)});
  // lit windows, tents and flames glow by themselves; windows and tents only after dark
  if(M.e){const e=M.es==='always'?1:cl((LT.night||0)*1.25-.05)*M.ek;t=mixc(t,M.e,e)}
  v=snap(mixc(t,LT.haze,Math.min(.92,hz/20)));LT.cc.set(k,v);return v}
const tone=(mat,s)=>{const a=MAT[mat].a;return [0,1,2].map(i=>1-Math.exp(-2.1*a[i]*(LT.amb[i]+LT.sun[i]*s)))};

// ---------- layers ----------
// an indexed-art layer holds only ink numbers (scene.art maps them to palette colours per light key)
function indexedLayer(f){const w=W+Math.ceil(CP*f)+2;return{f,w,hz:0,cx:W/2+CP*f/2,mat:new Uint8Array(w*H)}}
function mkL(f,hz){const l=indexedLayer(f),n=l.mat.length;return{...l,hz,lv:new Uint8Array(n),hx:new Uint8Array(n),nrm:new Int16Array(n*3),idx:new Uint8Array(n).fill(255)}}
function put(l,x,y,m,d,ex=0){x=x|0;y=y|0;if(x<0||y<0||x>=l.w||y>=H)return;const i=y*l.w+x;l.mat[i]=m;l.hx[i]=ex;l.idx[i]=255;if(d===-1){l.lv[i]=255;l.nrm[i*3]=LN[0]*32767;l.nrm[i*3+1]=LN[1]*32767;l.nrm[i*3+2]=LN[2]*32767}else l.lv[i]=lq(d)}
function putI(l,x,y,ci){x=x|0;y=y|0;if(x<0||y<0||x>=l.w||y>=H)return;const i=y*l.w+x;l.idx[i]=ci;l.mat[i]=l.mat[i]||WATER}
const has=(l,x,y)=>x>=0&&y>=0&&x<l.w&&y<H&&l.mat[(y|0)*l.w+(x|0)]>0;
function finish(l){const hz0=Math.round(l.hz*20);for(let i=0;i<l.mat.length;i++){if(l.idx[i]!==255||!l.mat[i])continue;l.idx[i]=colorOf(l.mat[i],l.lv[i],Math.min(19,hz0+l.hx[i]))}}
function toCanvas(l,idx=l.idx){const c=document.createElement('canvas');c.width=l.w;c.height=H;const g=c.getContext('2d'),im=g.createImageData(l.w,H),d=im.data;
  for(let i=0;i<idx.length;i++){if(idx[i]===255)continue;const q=PAL.rgb[idx[i]];d[i*4]=q[0]*255;d[i*4+1]=q[1]*255;d[i*4+2]=q[2]*255;d[i*4+3]=255}
  g.putImageData(im,0,0);return c}

// spruce: drooping tiers, needle clumps, snow on the upper side of each tier
function spruce(l,cx,by,h,o={}){
  const big=h>34,tiers=Math.max(3,Math.round(h/(h>120?15:big?8:5))),top=by-h,crown=h*.93,tw=Math.max(1,Math.round(h*.035)),ex=o.ex||0,sn=o.snow??.55,ph0=R();
  if(h<9){for(let y=0;y<h;y++){const hw=Math.round(y/h*h*.32);for(let x=-hw;x<=hw;x++){const left=x<0||(x===0&&y<h/2);put(l,cx+x,top+y,y<2&&left&&sn>.3?SNOW:NEED,left?.85:.25,ex)}}
    put(l,cx,by,BARK,.3,ex);return}
  for(let y=Math.round(by-h*.12);y<=by;y++)for(let x=0;x<tw;x++)put(l,cx-(tw>>1)+x,y,BARK,x<tw/2?.6:.2,ex);
  for(let y=top;y<top+crown;y++){
    const t=(y-top)/crown,tf=t*tiers+ph0*.3,ti=Math.floor(tf),ph=tf-ti,hw0=h*.3*Math.pow(t,.92)+.5;
    let hw=hw0*(.42+.58*Math.pow(ph,.75))+(hash2(ti*7+cx,y>>1)-.5)*(big?3:1.2);if(t<.06)hw=Math.min(hw,1);
    const L=Math.round(cx-hw),Rr=Math.round(cx+hw*(1+(hash2(ti,cx)-.5)*.12));
    for(let x=L;x<=Rr;x++){
      if((x===L||x===Rr)&&hash2(x*3,y*5)<.35)continue;
      const nxr=(x-cx)/Math.max(1,hw),cl1=fbm(x*.23,y*.3,2)-.5,pd=h>60?((ph-nxr*nxr*.32)%1+1)%1:ph;
      const n=h>60?[nxr*.85+cl1*1.2,(pd>.78?.6:-.22+pd*.2)+cl1*.8,.62]:[nxr*.85+cl1*(big?1.1:.5),-.25+ph*.55+cl1*.6,.62];
      const sv=h>60?fbm(x*.34,ti*3.7+y*.08,2)*.8+hash2(x,y)*.2:big?fbm(x*.19,y*.33,2):hash2(x,y);
      const isSnow=h>60?pd<.3&&sv>1.02-sn-pd*.3:ph<.42&&sv>1-sn-ph*.25&&Math.abs(nxr)<.97;
      put(l,x,y,isSnow?SNOW:NEED,isSnow?lit(n[0]*.7,-.85,.5):lit(n[0],n[1],n[2]),ex)}}
}
// birch: a pale trunk shaded as a cylinder, dark lenticel dashes, thin red-brown twigs
function birch(l,cx,by,h,o={}){
  const r=o.r||Math.max(1,h*.018),ex=o.ex||0,lean=(R()-.5)*h*.06,top=by-h;
  const tx=y=>cx+lean*Math.pow((by-y)/h,1.6);
  const twig=(x0,y0,ang,len,dep)=>{let x=x0,y=y0;for(let i=0;i<len;i++){x+=Math.cos(ang);y+=Math.sin(ang);ang+=(R()-.5)*.25-.02;put(l,Math.round(x),Math.round(y),TWIG,.45,ex);
      if(dep<2&&i>2&&R()<.12)twig(x,y,ang+(R()<.5?-.6:.6),Math.round(len*.5),dep+1);
      if(dep===0&&o.snow!==false&&R()<.35)put(l,Math.round(x),Math.round(y)-1,SNOW,.9,ex)}};
  for(let y=top;y<=by;y++){const t=(y-top)/h,rr=Math.max(.6,r*(.35+.65*Math.pow(t,.5))),c=tx(y);
    for(let x=Math.floor(c-rr);x<=Math.ceil(c+rr);x++){const nx=(x-c)/(rr+.5);if(Math.abs(nx)>1)continue;
      const band=Math.floor(y/2),mk=hash2(band*3+Math.round(cx),Math.floor((x-c+rr)/Math.max(1,rr*.8)))<(.12+t*t*.4);
      const n=[nx,-.05,Math.sqrt(Math.max(0,1-nx*nx))];
      put(l,x,y,mk?BMARK:BIRCH,lit(...n),ex)}
    if(t<.75&&t>.05&&R()<(h>80?.10:.18)){const side=R()<.5?-1:1;twig(c+side*rr,y,side<0?-Math.PI+.75+R()*.5:-.75-R()*.5,Math.round(h*(.08+R()*.12)*(1-t*.5)),0)}}
  // crown twigs from the top
  for(let k=0;k<5;k++)twig(tx(top),top,-Math.PI/2+(R()-.5)*1.4,Math.round(h*.08),1);
}
function boulder(l,cx,cy,rw,rh,ex=0,mat=GRAN,capT=-.32){
  for(let y=Math.floor(cy-rh*1.2);y<=cy+rh;y++)for(let x=Math.floor(cx-rw*1.2);x<=cx+rw*1.2;x++){
    const nx=(x-cx)/rw,ny=(y-cy)/rh,edge=1+(fbm(x*.15,y*.15,2)-.5)*.5;if(nx*nx+ny*ny>edge||y>cy+rh*.6)continue;
    const nz=Math.sqrt(Math.max(.05,1-nx*nx-ny*ny)),f=fbm(x*.11,y*.11,3)-.5,fx=nx+f*1.4,fy=ny+(fbm(x*.11+9,y*.11,3)-.5)*1.4;
    const snow=fy<capT+(fbm(x*.2,y*.2,2)-.5)*.5;put(l,x,y,snow?SNOW:mat,lit(fx,snow?-.9:fy,nz),ex)}}
function grass(l,x,y,ex=0){const n=2+Math.floor(R()*3);for(let k=0;k<n;k++){const hh=2+Math.floor(R()*5),xx=x+k*2-n,lean=R()<.5?0:1;for(let j=0;j<hh;j++)put(l,xx+(j>hh*.6?lean:0),y-j,GRASS,j>hh/2?.85:.35,ex)}}
function ground(l,top,ex,scale=1,x0=0,x1=l.w){for(let x=Math.max(0,x0|0);x<Math.min(l.w,x1);x++){const t0=Math.round(top[x]);if(!(t0<H))continue;for(let y=Math.max(0,t0);y<H;y++){
  const k=y-t0,hf=(X,Y)=>fbm(X*.018/scale,Y*.06/scale,4)*7+Math.sin(X*.05+Y*.4+fbm(X*.01,Y*.03,2)*6)*.6;
  const gx=hf(x+1,y)-hf(x-1,y),gy=hf(x,y+1)-hf(x,y-1),edge=k<2?-.6:0;
  put(l,x,y,SNOW,lit(-gx*.55,-.9+gy*.35+edge,.42+(k<2?.2:0)),ex)}}}
function range_(l,o){
  const top=new Float32Array(l.w),pk=[];for(let i=0;i<o.n;i++)pk.push({x:(i+.15+R()*.7)/o.n*l.w,h:o.hmin+R()*(o.hmax-o.hmin),w:0});pk.forEach(p=>p.w=p.h*(1.15+R()*.8));
  for(let x=0;x<l.w;x++){let t=0;for(const p of pk){const v=p.h*Math.pow(Math.max(0,1-Math.abs(x-p.x)/p.w),1.15);if(v>t)t=v}
    top[x]=o.base-t-(fbm(x*.025,o.s,3)-.5)*o.rough-(rdg(x*.07,o.s+3,3)-.5)*o.rough*.6}
  const blur=r=>{const b=new Float32Array(l.w);for(let x=0;x<l.w;x++){let s=0,n=0;for(let k=-r;k<=r;k++){const i=Math.min(l.w-1,Math.max(0,x+k));s+=top[i];n++}b[x]=s/n}return b};
  const B=[top,blur(3),blur(9),blur(22)],sf=o.sf||.045;
  for(let x=1;x<l.w-1;x++){const t0=Math.ceil(top[x]);for(let y=Math.max(0,t0);y<o.bottom;y++){
    const d=y-top[x],depth=Math.min(1,d/Math.max(8,o.base-top[x])),bi=Math.min(2.99,d/14),i0=Math.floor(bi),fr=bi-i0;
    const sl=(a)=>(B[a][Math.min(l.w-1,x+2)]-B[a][Math.max(0,x-2)])/4,slope=sl(i0)*(1-fr)+sl(i0+1)*fr;
    const r0=rdg(x*sf,y*sf*1.3,4),rx=rdg((x+1)*sf,y*sf*1.3,4)-r0,ry=rdg(x*sf,(y+1)*sf*1.3,4)-r0;
    const nx=slope*1.6+rx*o.det,ny=-.32-.5*depth+ry*o.det*.8,steep=Math.abs(rx)*o.det+Math.abs(slope)*.5;
    const snow=-ny*1.15+(fbm(x*.07,y*.07,3)-.5)*.7-steep*1.6+(1-depth)*.15>o.st;
    put(l,x,y,snow?SNOW:(r0>.55?GRAN:ROCK),snow?lit(nx*.8,ny-.25,.55):lit(nx,ny,.55),Math.round(Math.max(0,depth-.55)*o.mb))}}
  return top}

// ---------- light keys: one recolouring of the geometry each ----------
const KEYS={
 night:{n:'Night',sun:[.34,.38,.54],amb:[.06,.07,.13],haze:'2a3658',sky:['080b1d','121b38','1f2d55','33466f'],ld:[-.3,-.6,.6],night:1},
 blue:{n:'Blue hour',sun:[.24,.26,.42],amb:[.12,.14,.28],haze:'3a4570',sky:['0d1330','1f2a55','3f4c80','7a7aa6'],ld:[-.8,-.3,.5],night:.7},
 dawn:{n:'Dawn',sun:[1.05,.70,.52],amb:[.30,.31,.50],haze:'c9a3b6',sky:['272c5a','5f578d','c88aa0','f2c19f'],ld:[-.9,-.25,.45],night:.1},
 morning:{n:'Morning',sun:[1.08,.92,.74],amb:[.36,.42,.62],haze:'c4c6d4',sky:['2b4f94','5a83c4','a7c4e0','eadccb'],ld:[-.75,-.5,.5]},
 midday:{n:'Midday',sun:[1.12,1.06,.96],amb:[.40,.50,.72],haze:'b4c9de',sky:['2f5ea8','5b8fd0','9cc4e6','d6e6f0'],ld:[-.25,-.85,.5]},
 afternoon:{n:'Afternoon',sun:[1.12,1.0,.86],amb:[.40,.47,.68],haze:'bcc8d8',sky:['33589e','6390cc','a6c6e2','e2e2dc'],ld:[.45,-.7,.5]},
 golden:{n:'Golden hour',sun:[1.15,.76,.40],amb:[.34,.33,.52],haze:'dcae8c',sky:['3f4683','98699a','e59a6c','f6cf88'],ld:[.78,-.38,.5]},
 sunset:{n:'Sunset',sun:[1.12,.52,.30],amb:[.28,.24,.44],haze:'c9877a',sky:['2a2a5c','7a4a7e','d86a5a','f5a25a'],ld:[.9,-.2,.45]},
 dusk:{n:'Dusk',sun:[.36,.30,.52],amb:[.17,.17,.33],haze:'5a4f78',sky:['141a3c','2f2f62','6a4a78','b0707a'],ld:[.6,-.4,.5],night:.5}};
// the nominal day: sunrise at 6.9, noon at 12, sunset at 16.9
const RISE=6.9,NOON=12,SET=16.9;
const SCHED=[[3.5,'night'],[5.8,'blue'],[6.9,'dawn'],[8.3,'morning'],[12,'midday'],[14.6,'afternoon'],[15.9,'golden'],[16.8,'sunset'],[17.6,'dusk'],[19.3,'night'],[27.5,'night']];
function anchorAt(h){const hh=h<SCHED[0][0]?h+24:h;for(let i=0;i<SCHED.length-1;i++)if(hh<SCHED[i+1][0]){const a=SCHED[i],b=SCHED[i+1];return{a:a[1],b:b[1],w:(hh-a[0])/(b[0]-a[0])}}return{a:'night',b:'night',w:0}}
// light keys every half hour around sunrise and sunset, hourly in the middle of the day; each blends its two anchors
const KH=[3.5,4.5,5,5.5,6,6.5,7,7.5,8,8.5,9,10,11,12,13,14,15,15.5,16,16.5,17,17.5,18,18.5,19,20.5];
const KDEF={};const lerpA=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
for(const h of KH){const p=anchorAt(h),A=KEYS[p.a],B=KEYS[p.b],t=p.w,hc=(x,y)=>lerpA(hx(x),hx(y),t);
  KDEF['k'+h]={h,sun:lerpA(A.sun,B.sun,t),amb:lerpA(A.amb,B.amb,t),haze:hc(A.haze,B.haze),sky:A.sky.map((c,i)=>hc(c,B.sky[i])),ld:lerpA(A.ld,B.ld,t),night:(A.night||0)+((B.night||0)-(A.night||0))*t,label:t<.5?A.n:B.n}}
// the two keys around an hour; they dissolve into each other in the middle 40% of each interval
function pairAt(h){const hh=h<KH[0]?h+24:h,L=KH.concat([KH[0]+24]);for(let i=0;i<L.length-1;i++)if(hh<L[i+1]){const w=(hh-L[i])/(L[i+1]-L[i]);
  return{a:'k'+L[i],b:'k'+(L[i+1]%24===KH[0]?KH[0]:L[i+1]),w:cl((w-.3)/.4)}}return{a:'k'+KH[0],b:'k'+KH[0],w:0}}

// ---------- scenes ----------
const SCENES={};
function register(def){SCENES[def.id]=def}
let rs2=1;
// the toolkit handed to a scene's build(st,S)
const S={W,H,CP,SNOW,ROCK,GRAN,NEED,BARK,GRASS,ICE,WATER,BIRCH,BMARK,TWIG,CLOUD,WOOD,PLANK,BRED,WALL,CANVAS,GLASS,FLAME,
  R:()=>R(),hash2:(x,y)=>hash2(x,y),vn,fbm,rdg,lerp,cl,mixc,hx,lit,put,has,lq,
  layer:mkL,indexedLayer,spruce,birch,boulder,grass,ground,range:range_,
  colorOf:(m,lv,hz)=>colorOf(m,lv,hz),tone:(m,s)=>tone(m,s),snap:c=>snap(c),haze:()=>LT.haze,
  reflect:(K,x,y,t)=>reflect(K,x,y,t)};

// ---------- geometry, built once per scene, seed and option ----------
const G={};
function overlay(list,layer,color,hd){let x0=1e9,y0=1e9,x1=-1,y1=-1;for(let k=0;k<list.length;k+=3){const x=list[k],y=list[k+1];if(x<x0)x0=x;if(y<y0)y0=y;if(x>x1)x1=x;if(y>y1)y1=y}
  if(x1<0)return null;const w=x1-x0+1,h=y1-y0+1,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
  // the water's shape, for sharp reflections
  const mask=document.createElement('canvas');mask.width=w;mask.height=h;const mg=mask.getContext('2d'),mi=mg.createImageData(w,h);
  for(let k=0;k<list.length;k+=3)mi.data[((list[k+1]-y0)*w+list[k]-x0)*4+3]=255;mg.putImageData(mi,0,0);
  return{layer,color,hd:!!hd,mask,x0,y0,w,h,c,g,im:g.createImageData(w,h),list}}
function buildGeometry(st){
  const scn=SCENES[st.scene]||Object.values(SCENES)[0];for(const k in G)delete G[k];
  SEED=st.seed;rs=st.seed*7919+17;const HZ=G.HZ=Math.round(H*.5);
  LT={sun:[1,1,1],amb:[.3,.3,.3],haze:[.5,.5,.5],cc:new Map()};
  const o=scn.build({seed:st.seed,opt:st.opt??scn.option?.def,strict:outputPal.strict,ramp:PAL!==outputPal?outputPal.rgb.length:0},S);
  G.scene=scn;G.layers=o.layers;G.horizon=o.horizon??148;G.keyColors=o.keyColors||(()=>({}));
  G.overlays=(o.overlays||[]).map(v=>overlay(v.list,v.layer,v.color,v.hd)).filter(Boolean);
  G.art=o.art;
  G.refl=o.reflection?{...o.reflection,o:Math.round(CP*G.layers[o.reflection.layer].f*.5)}:null;
  G.mistB=o.mist||null;G.spray=o.spray||null;G.lights=o.lights||[];G.smokeE=o.smoke||[];G.beam=o.beam||null;
  const n=G.layers.length;G.snowLayers=o.snowLayers||[n-3,n-2,n-1];
  // independent randomness for sky details
  let r2=st.seed*104729+7;const R2=()=>(r2=(Math.imul(r2,1664525)+1013904223)>>>0)/4294967296;
  G.stars=[];for(let i=0;i<240;i++)G.stars.push({x:Math.floor(R2()*W),y:Math.floor(R2()*HZ*.62),b:R2()<.1,p:2+R2()*5,q:R2(),t:R2()});
  const CW=G.CW=1280;G.cd=new Float32Array(CW*HZ);G.cs=new Uint8Array(CW*HZ);
  const cb=(x,y)=>fbm(x/80,y/14,5,16)*1.1-.3-Math.abs(y-HZ*.3)/(HZ*.7);
  for(let y=0;y<HZ;y++)for(let x=0;x<CW;x++){const d=cb(x,y);G.cd[y*CW+x]=d;G.cs[y*CW+x]=lq(cl(.45+(d-cb(x-4,y-4))*5))}
  if(G.mistB){const MW=G.MW=1024,mb=G.mistB;G.mf=new Float32Array(MW*mb.h);for(let y=0;y<mb.h;y++)for(let x=0;x<MW;x++)G.mf[y*MW+x]=fbm(x/64,(y+mb.y0)/10,4,16)-.42}
}

const K={};
function makeKey(name){const def=KDEF[name];
  LT={sun:def.sun,amb:def.amb,haze:def.haze,night:def.night||0,cc:new Map()};setLD(def.ld);
  const art=G.art?.colors(def),k={name,night:def.night||0},stops=art?.sky||def.sky,HZ=G.HZ;
  const grad=y=>{const t=Math.min(1,Math.max(0,y/HZ))*(stops.length-1),i=Math.min(stops.length-2,Math.floor(t));return mixc(stops[i],stops[i+1],t-i)};k.grad=grad;
  k.layers=G.layers.map(o=>{const L=o.L,out=new Uint8Array(L.w*H).fill(255),hz0=Math.round(L.hz*20);
    if(art){for(let i=0;i<out.length;i++)if(L.mat[i])out[i]=art.ink[L.mat[i]];return out}
    for(let i=0;i<out.length;i++){const m=L.mat[i];if(!m)continue;let lv=L.lv[i];if(lv===255){const d=(L.nrm[i*3]*LD[0]+L.nrm[i*3+1]*LD[1]+L.nrm[i*3+2]*LD[2])/32767;lv=lq(d>0?d:0)}out[i]=colorOf(m,lv,Math.min(19,hz0+L.hx[i]))}return out});
  k.c=art?art.ink.map(i=>PAL.css[i]):G.keyColors(S);
  k.fire=[snap(hx('fff0a8')),snap(hx('ffb347')),snap(hx('e8622c')),snap(hx('9c2f22'))];k.snow0=colorOf(SNOW,5,0);k.snow1=colorOf(SNOW,3,2);k.spray=snap(mixc(LT.haze,[1,1,1],.45));k.spray2=snap(mixc(LT.haze,[1,1,1],.1));
  k.mist=snap(mixc(LT.haze,[1,1,1],.2));k.fog=snap(LT.haze);k.fogS=snap(mixc(LT.haze,[.8,.82,.86],.45));k.haze=LT.haze;
  k.cloud=new Uint8Array(HZ*LV);const nm=.32+.23*k.night;for(let y=0;y<HZ;y++){const g=grad(y);for(let v=0;v<LV;v++)k.cloud[y*LV+v]=snap(mixc(PAL.rgb[colorOf(CLOUD,v,0)],g,nm))}
  if(G.refl&&!G.refl.draw){// what the water mirrors: the scene above it at the middle of the pan, in palette colours
    const y0=G.refl.y0,comp=new Uint8Array(W*y0);for(let y=0;y<y0;y++){const c=grad(y);for(let x=0;x<W;x++)comp[y*W+x]=dsnap(c,x,y)}
    G.layers.forEach((o,j)=>{const L=o.L,id=k.layers[j],off=Math.round(CP*o.f*.5);for(let y=0;y<y0;y++)for(let x=0;x<W;x++){const v=id[y*L.w+x+off];if(v!==255)comp[y*W+x]=v}});k.comp=comp;
    const wt=hx('0d1a29');k.rows=[];k.glint=[];for(let kk=0;kk<=H-y0;kk++){const a=.38+Math.min(.2,kk/400),r=new Uint8Array(PAL.rgb.length),q=new Uint8Array(PAL.rgb.length);
      for(let j=0;j<PAL.rgb.length;j++){const c=mixc(PAL.rgb[j],wt,a);r[j]=snap(c);q[j]=snap(mixc(c,[1,1,1],.35))}k.rows.push(r);k.glint.push(q)}}
  K[name]=k;return k}
// a mirrored, gently rippling reflection with drifting glints; for water below reflection.y0
function reflect(K2,x,y,t){const y0=G.refl.y0,kk=Math.max(0,Math.min(H-y0,y-y0)),amp=Math.min(1.6,kk*.03),dx=Math.round((Math.sin(kk*.22-t*.55+x*.015)*.7+Math.sin(kk*.09-t*.3+x*.03)*.3)*amp);
  const sy=Math.max(0,y0-1-Math.round(kk*1.35)),sxx=Math.min(W-1,Math.max(0,x-G.refl.o+dx)),ref=K2.comp[sy*W+sxx];
  return (kk>4&&vn(x*.07-t*.05,(kk-t*(.5+kk*.012))*.45)>.8?K2.glint:K2.rows)[kk][ref]}

// ---------- the engine ----------
const E={hdRefl:false,hour:13,time:0,camT:0,wv:{cov:.22,snow:0,wind:0,haze:0,mist:0,dust:0},mix:[],cloudX:0,mistX:0,skyKey:'',cloudKey:'',mistKey:'',ready:false};
const WX={clear:{n:'Clear',cov:.22,snow:0,wind:0,haze:0,mist:0},light:{n:'Light snow',cov:.55,snow:1,wind:8,haze:.08,mist:.1},storm:{n:'Snowstorm',cov:.96,snow:3,wind:55,haze:.45,mist:.45},mist:{n:'Valley mist',cov:.35,snow:0,wind:2,haze:.26,mist:1}};
let parts=[],spray=[];
function setup(st){setPal(st.pal,st.strict);buildGeometry(st);E.smoke=[];G.smokeE.forEach(e=>e.acc=Math.random());for(let k=0;k<400;k++)stepSmoke(1/20,0);for(const n in K)delete K[n];E.mix=[];E.fl=null;E.cloudKey=E.mistKey=E.skyKey='';
  E.cloudC=document.createElement('canvas');E.cloudC.width=G.CW;E.cloudC.height=G.HZ;
  if(G.mistB){E.mistC=document.createElement('canvas');E.mistC.width=G.MW;E.mistC.height=G.mistB.h}
  E.starC=document.createElement('canvas');E.starC.width=W;E.starC.height=H;E.lastTw=-1;
  parts=[];[[1,8,14,0,360],[1,16,26,1,360],[2,30,48,1,150]].forEach((d,li)=>{const f=G.layers[G.snowLayers[li]].f,lw=W+Math.ceil(CP*f)+2;
    for(let i=0;i<d[4];i++)parts.push({li,f,lw,x:Math.random()*lw,y:Math.random()*H,vy:d[1]+Math.random()*(d[2]-d[1]),amp:1+Math.random()*3,fr:.4+Math.random(),ph:Math.random()*6,z:d[0],c:d[3],on:Math.random()})});
  spray=[];if(G.spray){const sp=G.spray;E.sprayC=document.createElement('canvas');E.sprayC.width=G.layers[sp.layer].L.w;E.sprayC.height=H;for(let i=0;i<sp.count;i++)spray.push(newSpray(true))}}
function newSpray(any){const sp=G.spray;return{x:sp.x+(Math.random()-.5)*sp.spread,y:sp.y-(any?Math.random()*60:0),vx:(Math.random()-.5)*4,vy:-(4+Math.random()*7),r:2+Math.random()*4,life:any?Math.random():0,ttl:4+Math.random()*4}}
// keys that are not built yet fall back to the nearest built one
function keyFor(n){if(K[n])return K[n];const h=KDEF[n].h;let best=null,bd=1e9;for(const m in K){const d=Math.abs(KDEF[m].h-h);if(d<bd){bd=d;best=K[m]}}return best}
function missingKeys(){return Object.keys(KDEF).filter(n=>!K[n])}
function blend(){const p=pairAt(((E.hour%24)+24)%24),A=keyFor(p.a),B=keyFor(p.b)||A;return{A,B,lv:Math.round(p.w*16),p}}
// fog: every palette colour faded toward the fog colour in FN steps, then snapped back to the palette
const FN=8;
function fogLUT(fogC,amt){const k=fogC+'|'+amt;E.fl=E.fl||new Map();let L=E.fl.get(k);if(L)return L;const fc=PAL.rgb[fogC];
  L=[];for(let i=0;i<=FN;i++){const a=amt*i/FN,r=new Uint8Array(PAL.rgb.length);for(let j=0;j<r.length;j++)r[j]=snap(mixc(PAL.rgb[j],fc,a));L.push(r)}E.fl.set(k,L);return L}
// one layer of key A dissolved into key B by an ordered dither; haze thickens and thins in soft drifting banks
function mixLayer(slot,src,w,ka,kb,lv,fogLv,fogC){const key=ka.name+kb.name+lv+'|'+fogLv+'|'+fogC;let m=E.mix[slot];
  if(m&&m.key===key)return m.c;if(!m){const c=document.createElement('canvas');c.width=w;c.height=H;m=E.mix[slot]={c,g:c.getContext('2d'),im:c.getContext('2d').createImageData(w,H)}}
  m.key=key;const a=src(ka),b=src(kb),D=m.im.data,rgb=PAL.rgb,fl=fogLv?fogLUT(fogC,Math.min(.9,fogLv/16)):null;
  // Indexed art has its own transparency mask: ink 255 is a real colour in Duel 256.
  const mask=G.art&&G.layers[slot-1].L.mat;
  for(let y=0;y<H;y++){const yb=(y&3)*4;for(let x=0;x<w;x++){const i=y*w+x,ia=a[i];if(mask ? !mask[i] : ia===255){D[i*4+3]=0;continue}
    let v=BY[yb+(x&3)]<lv?b[i]:ia;if(fl){const f=cl(.62+.76*(vn(x*.018+slot*9,y*.045)-.5)*1.6)*FN,fi=Math.floor(f);v=fl[Math.min(FN,fi+((BY[yb+(x&3)]+.5)/16<f-fi?1:0))][v]}const q=rgb[v],o=i*4;D[o]=q[0]*255;D[o+1]=q[1]*255;D[o+2]=q[2]*255;D[o+3]=255}}
  m.g.putImageData(m.im,0,0);return m.c}
function drawClouds(ka,kb,lv){const cov=Math.round(E.wv.cov*100)/100,key=ka.name+kb.name+lv+'|'+cov;if(E.cloudKey===key)return;E.cloudKey=key;
  const g=E.cloudC.getContext('2d'),im=g.createImageData(G.CW,G.HZ),D=im.data,sh=(1-cov)*.62,rgb=PAL.rgb;
  for(let y=4;y<G.HZ;y++)for(let x=0;x<G.CW;x++){const i=y*G.CW+x,d=G.cd[i]-sh;if(d<=0)continue;if(d<.06&&bay(x,y)>d/.06)continue;
    const k=BY[(y&3)*4+(x&3)]<lv?kb:ka,q=rgb[k.cloud[y*LV+G.cs[i]]];D[i*4]=q[0]*255;D[i*4+1]=q[1]*255;D[i*4+2]=q[2]*255;D[i*4+3]=255}
  g.putImageData(im,0,0)}
function drawMist(k){const mb=G.mistB,s=Math.round(E.wv.mist*1.3*50)/50,key=k.name+'|'+s;if(E.mistKey===key)return;E.mistKey=key;
  const g=E.mistC.getContext('2d');g.clearRect(0,0,G.MW,mb.h);if(s<=0)return;const im=g.createImageData(G.MW,mb.h),D=im.data,q=PAL.rgb[k.mist];
  for(let y=0;y<mb.h;y++)for(let x=0;x<G.MW;x++){const dd=G.mf[y*G.MW+x]*s*3.2-Math.abs(y+mb.y0-mb.center)/40;if(dd>bay(x,y)*.5){const o=(y*G.MW+x)*4;D[o]=q[0]*255;D[o+1]=q[1]*255;D[o+2]=q[2]*255;D[o+3]=255}}
  g.putImageData(im,0,0)}
function drawOverlay(O,ka,kb,lv,t){const D=O.im.data,L=O.list,rgb=PAL.rgb,fn=O.color;
  for(let k=0;k<L.length;k+=3){const x=L[k],y=L[k+1],K2=BY[(y&3)*4+(x&3)]<lv?kb:ka,v=fn(L[k+2],x,y,t,K2);
    const q=rgb[v],o=((y-O.y0)*O.w+(x-O.x0))*4;D[o]=q[0]*255;D[o+1]=q[1]*255;D[o+2]=q[2]*255;D[o+3]=255}
  O.g.putImageData(O.im,0,0);return O.c}
// sharp reflections (optional): the live frame above the water, mirrored at screen resolution in full colour,
// rippling by fractions of an art pixel, tinted like the water and cut to the water's pixel-art shape
function drawHD(ctx,sc,O,X0,t){const w=O.w*sc,h=O.h*sc,Y0=O.y0*sc,y0s=G.refl.y0*sc,src=ctx.canvas;
  let c=E.hdC;if(!c||c.width!==w||c.height!==h){c=E.hdC=document.createElement('canvas');c.width=w;c.height=h}
  const g=c.getContext('2d');g.globalCompositeOperation='source-over';g.clearRect(0,0,w,h);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  for(let r=0;r<h;r++){const yd=Y0+r+.5,kk=(yd-y0s)/sc;if(kk<0)continue;
    const amp=Math.min(1.6,kk*.03)*sc,dx=(Math.sin(kk*.22-t*.55)*.6+Math.sin(kk*.09-t*.3+1.3)*.25+Math.sin(kk*.61-t*.9)*.15)*amp;
    const sy=y0s-(yd-y0s)*1.35;if(sy<1)continue;g.drawImage(src,X0+dx,sy-.675,w,1.35,0,r,w,1)}
  // the water's own colour, deeper toward the viewer
  const k0=(Y0-y0s)/sc,k1=k0+O.h,gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(13,26,41,'+(.38+Math.min(.2,Math.max(0,k0)/400))+')');gr.addColorStop(1,'rgba(13,26,41,'+(.38+Math.min(.2,k1/400))+')');
  g.fillStyle=gr;g.fillRect(0,0,w,h);
  // fine glints drifting downstream
  g.fillStyle='rgba(255,255,255,.3)';const L=O.list,gw=Math.max(2,sc*1.6),gh=Math.max(1,Math.round(sc/3));
  for(let k=0;k<L.length;k+=3){const x=L[k],y=L[k+1],kk=y-G.refl.y0;if(kk>4&&vn(x*.07-t*.05,(kk-t*(.5+kk*.012))*.45)>.8)g.fillRect((x-O.x0)*sc+((x*7+y*3)%sc),(y-O.y0)*sc+((x+y*5)%sc),gw,gh)}
  g.globalCompositeOperation='destination-in';g.imageSmoothingEnabled=false;g.drawImage(O.mask,0,0,w,h);g.globalCompositeOperation='source-over';
  ctx.drawImage(c,X0,Y0)}
// chimney and campfire smoke: puffs that rise, drift with the wind, grow and thin out
function stepSmoke(dt,wind){if(!G.smokeE||!E.smoke)return;for(const e of G.smokeE){e.acc=(e.acc||0)+dt;const every=e.every||.32;while(e.acc>every){e.acc-=every;
    E.smoke.push({e,x:e.x+(Math.random()-.5),y:e.y,vx:(Math.random()-.5)*1.2,vy:-(e.rise||7)*(.8+Math.random()*.4),age:0,life:(e.life||3.2)*(.8+Math.random()*.4),r0:e.r||1.2})}}
  for(const p of E.smoke){p.age+=dt;p.vy*=1-dt*.25;p.x+=(p.vx+wind*.25+1.5+Math.sin(p.age*1.7+p.e.x)*1.2)*dt;p.y+=p.vy*dt}
  E.smoke=E.smoke.filter(p=>p.age<p.life)}
function drawSmoke(ctx,sc,j,f,pos,k){if(!E.smoke||!E.smoke.length)return;const px=pos(f);
  for(const p of E.smoke){if(p.e.layer!==j)continue;const u=p.age/p.life,r=p.r0+p.age*1.6,a=(u<.15?u/.15:1-(u-.15)/.85)*(p.e.dense||.8);
    ctx.fillStyle=PAL.css[a>.55?k.spray:k.mist];
    for(let y=Math.floor(p.y-r);y<=p.y+r;y++)for(let x=Math.floor(p.x-r);x<=p.x+r;x++){const d=Math.hypot(x-p.x,y-p.y)/r;if(d>1)continue;if((1-d)*a*1.6>bay(x,y))ctx.fillRect(x*sc-px,y*sc,sc,sc)}}}
// warm light: windows and lamps after dark, fires always; in full colour, added to what is below
function drawLights(ctx,sc,j,pos,f,A,B,lv,t){const night=A.night+(B.night-A.night)*lv/16,wn=cl(night*1.3-.15);
  const hasL=G.lights.some(L=>L.layer===j),hasB=G.beam&&G.beam.layer===j;if(!hasL&&!hasB)return;
  ctx.save();ctx.globalCompositeOperation='lighter';const px=pos(f);
  for(const L of G.lights){if(L.layer!==j)continue;const fire=L.kind==='fire';
    const s=fire?(.35+.65*night)*(.78+.22*Math.sin(t*9+L.x)*Math.sin(t*5.3+L.y)):wn*(L.kind==='lamp'?.9:1);if(s<=.01)continue;
    const X=(L.x+.5)*sc-px,Y=(L.y+.5)*sc,R=L.r*sc,g=ctx.createRadialGradient(X,Y,0,X,Y,R),c=fire?'255,150,70':'255,180,100';
    g.addColorStop(0,'rgba('+c+','+(.32*s)+')');g.addColorStop(.35,'rgba('+c+','+(.12*s)+')');g.addColorStop(1,'rgba('+c+',0)');ctx.fillStyle=g;ctx.fillRect(X-R,Y-R,2*R,2*R)}
  if(hasB&&wn>.01){// the lighthouse beam turns: long when it points sideways, a flash when it faces you
    const b=G.beam,X=(b.x+.5)*sc-px,Y=(b.y+.5)*sc,a=t*.7,c=Math.cos(a),dir=c<0?-1:1,len=(30+330*Math.abs(c))*sc,hw=(3+16*Math.abs(c))*sc;
    const g=ctx.createLinearGradient(X,Y,X+dir*len,Y);g.addColorStop(0,'rgba(255,235,180,'+(.38*wn)+')');g.addColorStop(1,'rgba(255,235,180,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(X,Y-sc);ctx.lineTo(X+dir*len,Y-hw);ctx.lineTo(X+dir*len,Y+hw*.6);ctx.lineTo(X,Y+sc);ctx.closePath();ctx.fill();
    const fl=Math.max(0,Math.sin(a)-.8)/.2;if(fl>0){const R=40*sc,h=ctx.createRadialGradient(X,Y,0,X,Y,R);h.addColorStop(0,'rgba(255,240,200,'+(.6*fl*wn)+')');h.addColorStop(1,'rgba(255,240,200,0)');ctx.fillStyle=h;ctx.fillRect(X-R,Y-R,2*R,2*R)}}
  ctx.restore()}
// sun and moon on their arcs, setting behind the scene's horizon; hidden by heavy cloud
function bodies(){const h=((E.hour%24)+24)%24,out=[],hz=G.horizon;
  if(h>RISE-.4&&h<SET+.4){const p=(h-RISE)/(SET-RISE),e=Math.sin(Math.PI*cl(p));out.push({sun:1,x:W*(.12+.76*p),y:hz-e*(hz-26),r:9,e})}
  const hh=h<12?h+24:h;if(hh>SET+.6&&hh<RISE+24-.6){const p=(hh-18)/12,e=Math.sin(Math.PI*cl(p));out.push({sun:0,x:W*(.12+.76*p),y:hz-e*(hz-30),r:7,e})}
  return out}
function drawBodies(ctx,sc,ka){if(E.wv.cov>.82)return;for(const b of bodies()){
  const disc=b.sun?mixc(hx('ffcf8f'),hx('fffbea'),cl(b.e*1.6)):hx('eef2ff'),sky=(E.skyRows&&E.skyRows[Math.max(0,Math.min(H-1,Math.round(b.y)))])||ka.grad(b.y);
  const css=c=>'rgb('+Math.round(c[0]*255)+','+Math.round(c[1]*255)+','+Math.round(c[2]*255)+')';
  const rings=[[b.r+6,css(mixc(sky,disc,.2))],[b.r+2.5,css(mixc(sky,disc,.45))],[b.r,PAL.css[snap(disc)]]],shade=PAL.css[snap(mixc(disc,sky,.4))];
  const X=b.x*sc,Y=b.y*sc;
  for(const [r,c] of rings){for(let dy=-Math.ceil(r);dy<=Math.ceil(r);dy++){const hw=Math.floor(Math.sqrt(Math.max(0,r*r-dy*dy)));if(hw<=0&&Math.abs(dy)>=r)continue;
    ctx.fillStyle=c;ctx.fillRect(Math.round(X+(-hw)*sc),Math.round(Y+dy*sc),(2*hw+1)*sc,sc);
    if(!b.sun&&r===b.r){ctx.fillStyle=shade;for(let dx=-hw;dx<=hw;dx++)if(dx+dy*.6>r*.35)ctx.fillRect(Math.round(X+dx*sc),Math.round(Y+dy*sc),sc,sc)}}}}}
// the sky: a smooth gradient, one colour per art row, outside the palette
function drawSky(ctx,sc,A,B,w,haze,fc){const fogF=haze*cl((haze-.12)/.25),key=A.name+B.name+Math.round(w*200)+'|'+Math.round(fogF*200)+'|'+fc;
  if(E.skyKey!==key){E.skyKey=key;if(!E.skyR){E.skyR=document.createElement('canvas');E.skyR.width=1;E.skyR.height=H}
    const g=E.skyR.getContext('2d'),im=g.createImageData(1,H),D=im.data;E.skyRows=[];
    for(let y=0;y<H;y++){let c=mixc(A.grad(y),B.grad(y),w);if(fogF>0)c=mixc(c,fc,fogF);E.skyRows.push(c);D[y*4]=c[0]*255;D[y*4+1]=c[1]*255;D[y*4+2]=c[2]*255;D[y*4+3]=255}
    g.putImageData(im,0,0)}
  ctx.imageSmoothingEnabled=false;ctx.drawImage(E.skyR,0,0,W*sc,H*sc)}
function off(f){return CP*f*(.5-.5*Math.cos(E.camT*2*Math.PI/70))}
function update(dt,cam){E.time+=dt;if(cam!=='still')E.camT+=dt;const wv=E.wv;stepSmoke(dt,wv.wind);
  if(G.CW){E.cloudX=(E.cloudX+dt*(1.6+wv.wind*.05))%G.CW;if(G.MW)E.mistX=(E.mistX+dt*(2.4+wv.wind*.02))%G.MW}
  for(const p of parts){p.y+=p.vy*dt*(1+wv.wind/120);p.x+=(wv.wind*(.5+p.li*.4)+Math.sin(E.time*p.fr+p.ph)*p.amp)*dt;if(p.y>=H){p.y-=H+2;p.x=Math.random()*p.lw}p.x=((p.x%p.lw)+p.lw)%p.lw}
  for(let i=0;i<spray.length;i++){const s=spray[i];s.life+=dt/s.ttl;s.x+=s.vx*dt+Math.sin(E.time*.7+i)*dt*3;s.y+=s.vy*dt;if(s.life>=1)spray[i]=newSpray(false)}}
// glide: the camera pan moves in screen pixels; otherwise in whole art pixels. Sky, clouds, mist, sun and moon always glide.
function render(ctx,sc,cam,glide=true){if(!G.layers)return;const bl=blend();if(!bl.A)return;const {A,B,lv}=bl,dom=lv>8?B:A,wv=E.wv,t=E.time;
  const pos=f=>{const o=off(f)*sc;return glide?Math.round(o):Math.round(off(f))*sc};
  ctx.imageSmoothingEnabled=false;
  const draw=(c,f,y=0)=>ctx.drawImage(c,-pos(f),y*sc,c.width*sc,c.height*sc);
  const wrap=(c,o,y=0)=>{o=((o%c.width)+c.width)%c.width;const x=Math.round(o*sc);ctx.drawImage(c,-x,y*sc,c.width*sc,c.height*sc);ctx.drawImage(c,c.width*sc-x,y*sc,c.width*sc,c.height*sc)};
  const storm=wv.haze>.4,fogC=storm?dom.fogS:dom.fog,fq=v=>Math.round(16*cl(v));
  drawSky(ctx,sc,A,B,bl.p.w,wv.haze,PAL.rgb[fogC]);
  G.art?.sky(ctx,sc,E,bodies());
  // stars by how dark it is, under thinning cloud; a few twinkle slowly
  const nightW=A.night+(B.night-A.night)*lv/16,vis=nightW*(1-cl((wv.cov-.4)*2));
  if(vis>0){const tw=Math.floor(t*4)+'|'+Math.round(vis*20);if(tw!==E.lastTw){E.lastTw=tw;const g=E.starC.getContext('2d');g.clearRect(0,0,W,H);
    for(const s of G.stars){if(s.t>vis)continue;const dimS=s.q<.18&&(t/(9+s.p*2.6)+s.q*5)%1<.07;g.fillStyle=PAL.css[snap(dimS?[.42,.45,.6]:s.b?[1,1,1]:[.7,.74,.9])];g.fillRect(s.x,s.y,1,1);
      if(s.b&&!dimS){g.fillStyle=PAL.css[snap([.55,.6,.8])];g.fillRect(s.x-1,s.y,1,1);g.fillRect(s.x+1,s.y,1,1);g.fillRect(s.x,s.y-1,1,1);g.fillRect(s.x,s.y+1,1,1)}}}
    ctx.drawImage(E.starC,0,0,W*sc,H*sc)}
  drawBodies(ctx,sc,A);
  drawClouds(A,B,lv);wrap(E.cloudC,E.cloudX);
  G.layers.forEach((o,j)=>{const fogLv=fq(wv.haze*o.fog*1.25);
    draw(mixLayer(j+1,k=>k.layers[j],o.L.w,A,B,lv,fogLv,fogC),o.f);
    for(const O of G.overlays)if(O.layer===j){const X0=O.x0*sc-pos(o.f);if(E.hdRefl&&O.hd&&G.refl)drawHD(ctx,sc,O,X0,t);else ctx.drawImage(drawOverlay(O,A,B,lv,t),X0,O.y0*sc,O.w*sc,O.h*sc)}
    if(G.spray&&G.spray.layer===j){const c=E.sprayC,g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);
      for(const s of spray){const a=s.life<.15?s.life/.15:1-(s.life-.15)/.85,r=s.r*(1+s.life*1.5);
        for(let y=Math.floor(s.y-r);y<=s.y+r;y++)for(let x=Math.floor(s.x-r);x<=s.x+r;x++){const d=Math.hypot(x-s.x,y-s.y)/r;if(d>1)continue;const v=(1-d)*a*1.3;if(v>bay(x,y)){g.fillStyle=PAL.css[v>.7?dom.spray:dom.spray2];g.fillRect(x,y,1,1)}}}
      draw(c,o.f)}
    if(G.mistB&&G.mistB.layer===j){drawMist(dom);wrap(E.mistC,E.mistX+off(.2),G.mistB.y0)}
    drawSmoke(ctx,sc,j,o.f,pos,dom);drawLights(ctx,sc,j,pos,o.f,A,B,lv,t);
    if(G.art)G.art.paint(ctx,sc,E,j,pos(o.f)/sc,dom.c);
    if(G.refl?.draw&&G.refl.layer===j)G.refl.draw(ctx,sc,E,pos(o.f)/sc);
    const li=G.snowLayers.indexOf(j),n=wv.snow/3;
    if(li>=0&&n>0)for(const p of parts){if(p.li!==li||p.on>n)continue;
      ctx.fillStyle=PAL.css[p.c?dom.snow0:dom.snow1];const x=p.x-off(p.f);
      if(glide)ctx.fillRect(Math.round(x*sc),Math.round(p.y*sc),p.z*sc,p.z*sc);else ctx.fillRect(Math.floor(x)*sc,Math.floor(p.y)*sc,p.z*sc,p.z*sc)}})}

// ---------- true palette: every pixel of a finished frame in the palette ----------
// Keep a solid core around each ink. Only the transitions are stippled.
function valueRamp(pal,px){
  const order=pal.lab.map((_,i)=>i).sort((a,b)=>pal.lab[a][0]-pal.lab[b][0]);
  return Uint32Array.from({length:256*32},(_,i)=>{
    const value=(i>>5)*(order.length-1)/255,threshold=(BY[i&15]+.5)/16;
    return px[order[Math.floor(value+.5+(.5-threshold)*((i&16) ? .22 : .42))]]})}
const channel=Uint8Array.from({length:256},(_,i)=>Math.min(63,(i+2)>>2));
const rgbKey=v=>channel[v&255]<<12|channel[v>>8&255]<<6|channel[v>>16&255];
function frameTable(pal){
  const px=Uint32Array.from(pal.rgb,c=>(255<<24|Math.round(c[2]*255)<<16|Math.round(c[1]*255)<<8|Math.round(c[0]*255))>>>0);
  if(pal!==PAL)return{px,ramp:valueRamp(pal,px)};
  // Cache the two ink indices and coverage together. An existing palette
  // pixel is already finished, even if its 6-bit cell centre isn't exact.
  // The high bit marks a populated cell; the low three bytes hold a, b
  // and the number of pixels out of sixteen that should use b.
  const pairs=new Uint32Array(1<<18);
  px.forEach((v,i)=>pairs[rgbKey(v)]=0x80000000|i);
  return{px,pairs}}
function framePair(k,inks){
  const c=lab([(k>>12)*4/255,((k>>6)&63)*4/255,(k&63)*4/255]);
  let a=0,error=Infinity;
  for(let i=0;i<inks.length;i++){const d=inkDistance(c,inks[i]);if(d<error){error=d;a=i}}
  // The second nearest ink may be on the same side of the target. Prefer
  // a mix that brackets it, penalising widely separated, noisy pairs.
  const A=inks[a],dl=2.6*(c[0]-A[0]),da=c[1]-A[1],db=c[2]-A[2];
  let b=a,coverage=0,best=0;
  if(error>4)for(let i=0;i<inks.length;i++){
    const B=inks[i],dot=dl*(B[0]-A[0])+da*(B[1]-A[1])+db*(B[2]-A[2]);
    if(dot<=0)continue;
    const span=inkDistance(A,B),t=dot/span;
    const gain=dot*t-(.18+span/4300)*span*t*(1-t);
    if(gain>best){best=gain;b=i;coverage=Math.round(16*cl((t-.09)/.82))}}
  // Keep the same dots lit as a gradient crosses its midpoint.
  if(coverage&&b<a){const tmp=a;a=b;b=tmp;coverage=16-coverage}
  return 0x80000000|coverage<<16|b<<8|a}
// Read from a 1x canvas made with {willReadFrequently:true}. An embedder
// displaying at 1x can write directly to a different canvas.
function snapFrame(g,dest=g){
  if(!outputPal||!G.layers)return;
  const {px,ramp,pairs}=outputPal.frame||(outputPal.frame=frameTable(outputPal));
  const w=g.canvas.width,h=g.canvas.height,im=g.getImageData(0,0,w,h),d=new Uint32Array(im.data.buffer);
  const water=G.refl?.y0??h;
  for(let y=0,i=0;y<h;y++){
    // Stagger short horizontal runs on the water instead of a checkerboard.
    const wet=y>=water,row=(y&3)*4,shift=wet?2:0,offset=wet?Math.floor(hash2(y,11)*16):0;
    for(let x=0;x<w;x++,i++){
      const v=d[i],cell=row|((x+offset)>>shift&3);
      if(ramp){
        const value=(54*(v&255)+183*(v>>8&255)+19*(v>>16&255))>>8;
        d[i]=ramp[value<<5|(wet?16:0)|cell];
      }else{
        const k=rgbKey(v),pair=pairs[k]||(pairs[k]=framePair(k,outputPal.lab));
        const coverage=pair>>16&255,threshold=wet?3*coverage-16:coverage;
        d[i]=px[BY[cell]<threshold?(pair>>8&255):(pair&255)];
      }
    }
  }
  dest.putImageData(im,0,0)}

// ---------- weather: fixed or automatic ----------
const WAUTO={seg:null,left:0};
const WDUR={clear:[3,9],light:[2,6],storm:[1,3.5],mist:[1.5,4]};
function pickWeather(prev,h){const w={clear:4,light:3,storm:1.4,mist:(h>3&&h<11)?2.4:.9};if(prev)w[prev]=0;if(prev==='storm')w.mist*=.5;
  let s=0;for(const k in w)s+=w[k];let r=Math.random()*s;for(const k in w){r-=w[k];if(r<=0)return k}return 'clear'}
function stepWeather(mode,dtReal,dtHours){let target;
  if(mode==='auto'){if(!WAUTO.seg||WAUTO.left<=0){const k=pickWeather(WAUTO.seg?.k,E.hour),d=WDUR[k];WAUTO.seg={k};WAUTO.left=d[0]+Math.random()*(d[1]-d[0])}
    WAUTO.left-=dtHours;target=WX[WAUTO.seg.k]}else target=G.scene?.weather?.[mode]||WX[mode]||WX.clear;
  const k=Math.max(dtHours/.3,dtReal/3),a=1-Math.exp(-k);for(const p in E.wv)E.wv[p]+=((target[p]??0)-E.wv[p])*a}

// ---------- real sun times for a place, NOAA approximation (default Denver, Colorado) ----------
const PLACE={lat:39.7392,lon:-104.9903,tz:'America/Denver',name:'Colorado'};
function sunNow(d=new Date(),pl=PLACE){const f=new Intl.DateTimeFormat('en-US',{timeZone:pl.tz,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}).formatToParts(d),g=t=>+f.find(p=>p.type===t).value;
  const y=g('year'),mo=g('month'),da=g('day'),hr=g('hour')%24+g('minute')/60+g('second')/3600;
  const off=(Date.UTC(y,mo-1,da,Math.floor(hr),g('minute'),g('second'))-d.getTime())/36e5;
  const doy=Math.round((Date.UTC(y,mo-1,da)-Date.UTC(y,0,1))/864e5)+1,lat=pl.lat*Math.PI/180,lon=pl.lon;
  const gm=2*Math.PI/365*(doy-1),eq=229.18*(.000075+.001868*Math.cos(gm)-.032077*Math.sin(gm)-.014615*Math.cos(2*gm)-.040849*Math.sin(2*gm));
  const de=.006918-.399912*Math.cos(gm)+.070257*Math.sin(gm)-.006758*Math.cos(2*gm)+.000907*Math.sin(2*gm)-.002697*Math.cos(3*gm)+.00148*Math.sin(3*gm);
  const ha=Math.acos(cl((Math.cos(90.833*Math.PI/180)/(Math.cos(lat)*Math.cos(de))-Math.tan(lat)*Math.tan(de)+1)/2)*2-1)*180/Math.PI;
  const loc=m=>m/60+off;return{now:hr,rise:loc(720-4*(lon+ha)-eq),noon:loc(720-4*lon-eq),set:loc(720-4*(lon-ha)-eq)}}
// real clock to the nominal day, anchored at sunrise, solar noon and sunset
function realToNominal(r){const {now,rise,noon,set}=r;if(now>=rise&&now<=set)return now<=noon?RISE+(now-rise)/(noon-rise)*(NOON-RISE):NOON+(now-noon)/(set-noon)*(SET-NOON);
  const rr=now<rise?now+24:now;return (SET+(rr-set)/(rise+24-set)*(RISE+24-SET))%24}

window.PixelScenes={W,H,S,PALS,KEYS,WX,E,G,SCENES,PLACE,register,setup,makeKey,missingKeys,update,render,stepWeather,sunNow,realToNominal,pairAt,WAUTO,KDEF,snapFrame,
  palette:()=>outputPal,keyName:()=>{const p=anchorAt(((E.hour%24)+24)%24);return p.w<.5?KEYS[p.a].n:KEYS[p.b].n}};
})();
