// Frozen Falls: a gorge with a waterfall over ice columns, a plunge pool, and a creek that mirrors the scene.
PixelScenes.register({
  id:'falls',name:'Frozen Falls',
  option:{label:'Waterfall',values:{frozen:'Frozen solid',thaw:'Thawing'},def:'frozen'},
  newSeed:'Draw a new gorge',
  build(st,S){
    const {W,H,R,hash2,vn,fbm,rdg,lerp,lit,put,has,SNOW,ROCK,GRAN,ICE,WATER,TWIG}=S,thaw=st.opt==='thaw';
    // A wall is a receding plane: u along its depth, v up its height. Strata run along v and converge
    // toward the falls; each stratum has a snow ledge on top, a shadowed lip under it and a cracked face.
    function wall(l,o){
      const icicles=[];
      for(let x=Math.max(0,Math.floor(Math.min(o.x0,o.x1)));x<=Math.min(l.w-1,Math.ceil(Math.max(o.x0,o.x1)));x++){
        const u=(x-o.x0)/(o.x1-o.x0);if(u<0||u>1)continue;
        const jag=(fbm(x*.06,o.s,3)-.5)*o.jag+(rdg(x*.11,o.s+4,2)-.5)*o.jag*.6;
        const top=lerp(o.t0,o.t1,u)+jag,bot=lerp(o.b0,o.b1,u),sc=lerp(1,o.far,u);
        for(let y=Math.max(0,Math.floor(top));y<Math.min(H,bot);y++){
          const v=(bot-y)/(bot-top),wx=u*o.len,wy=v*o.ht;
          const s=wy/(o.strat*(.85+.3*fbm(wx*.03,o.s+9,2)))+(fbm(wx*.012,o.s,2)-.5)*.9+(fbm(wx*.03,wy*.02+o.s,2)-.5)*.12,fr=s-Math.floor(s),si=Math.floor(s);
          // buttresses: big vertical facets that turn toward or away from the light
          const bt=fbm(wx*.022,si*.21+o.s,3),btx=(fbm(wx*.022+.05,si*.21+o.s,3)-bt)*20,facet=Math.max(-1,Math.min(1,Math.round(btx*2)/2));
          const ck=rdg(wx*.11,wy*.02+si*3.1,3),ckx=rdg(wx*.11+.3,wy*.02+si*3.1,3)-ck;
          const lump=(fbm(wx*.07+si*7,wy*.1,2)-.5)*.6;
          const hasLedge=hash2(si,Math.floor((wx+fbm(wy*.05,si,2)*40)/34))<.62;
          let n,m=bt>.58?GRAN:ROCK;const ex=Math.round(u*o.mb);
          const lipTop=y-top<2.2*sc;
          if((hasLedge&&fr>.91)||lipTop){const sn=fbm(wx*.08,wy*.1,2)+(fr-.91)*3>.36||lipTop;n=[o.n[0]*.35+lump,-.95,.35];if(sn)m=SNOW}
          else if(hasLedge&&fr>.86)n=[o.n[0]*.6,.75,.45];
          else n=[o.n[0]+facet*.9+ckx*o.crack+lump,(fr-.45)*.35,o.n[2]];
          put(l,x,y,m,lit(...n),ex);
          if(m===SNOW&&fr>.91&&fr<.94&&hash2(x,si)<.3)icicles.push([x,y+1,Math.round((2+hash2(x*7,si)*8)*sc),ex])}}
      for(const [x,y,len,ex] of icicles)for(let k=0;k<len;k++){if(k>len*.6&&(x+k)%2)continue;put(l,x,y+k,ICE,k<len*.5?.75:.5,ex)}
    }
    function gorge(l){
      const cx=l.cx,lip=124,base=246;
      wall(l,{x0:cx-120,x1:cx+120,t0:lip-4,t1:lip-4,b0:base+6,b1:base+6,jag:6,far:.6,len:240,ht:130,strat:16,s:41,n:[0,0,1],crack:6,mb:4});
      // overflow ice curtains on the back wall either side of the falls
      for(let x=Math.round(cx-110);x<cx+110;x++){if(Math.abs(x-cx)<44)continue;const cv=fbm(x*.05,77,3);if(cv<.5||hash2(x,78)<.25)continue;const len=Math.floor((cv-.5)*2*(20+fbm(x*.3,3,2)*60));
        for(let k=0;k<len;k++)put(l,x,lip+k,ICE,lit(((x>>1)%2?.4:-.4),.2,.9),4)}
      // the falls: ice columns over a dark cave, with an open channel
      const chw=thaw?6.5:2.2,colW=4.5;l.stream=[];
      for(let y=lip-3;y<base+4;y++){const t=(y-lip)/(base-lip),hw=24+t*20+(fbm(y*.06,5,2)-.5)*6,sway=Math.sin(y*.045)*3;
        for(let x=Math.floor(cx-hw-2);x<=cx+hw+2;x++){
          const dx=x-cx-sway,edge=hw+(fbm(x*.2,y*.05,2)-.5)*5;if(Math.abs(dx)>edge)continue;
          if(y<lip){put(l,x,y,SNOW,lit(dx/hw*.4,-.9,.4),2);continue}
          if(Math.abs(dx-Math.sin(y*.09)*1.5)<chw){const i=y*l.w+x;l.mat[i]=WATER;l.idx[i]=255;l.stream.push(x,y,0);continue}
          const cc=(dx+fbm(y*.05,x*.02,2)*7)/colW,ci=Math.floor(cc),cf=cc-ci;
          const colEnd=lip+(base-lip)*(.55+hash2(ci,9)*.6);
          const n=[(cf-.5)*1.9,(fbm(y*.09,ci*3.3,2)-.5)*1.6,.75];
          if(y>colEnd+(Math.abs(cf-.5)*8)){put(l,x,y,ROCK,.02,6);continue}
          put(l,x,y,ICE,lit(...n),2)}}
      // plunge pool: ice shelf ring and open water
      for(let y=base-6;y<base+16;y++)for(let x=Math.floor(cx-90);x<cx+90;x++){
        const ex2=((x-cx)/86)**2+((y-base-4)/11)**2+(fbm(x*.06,y*.2,2)-.5)*.35;if(ex2>1)continue;
        const open=((x-cx)/(thaw?60:34))**2+((y-base-4)/(thaw?8:5))**2<1;
        if(open){const i=y*l.w+x;l.mat[i]=WATER;l.idx[i]=255;l.stream.push(x,y,1)}
        else put(l,x,y,fbm(x*.09,y*.3,2)>.5?SNOW:ICE,lit((fbm(x*.08,y*.25,2)-.5)*2,-.8,.5),2)}
      // left wall in shade, right wall in the light; both recede toward the falls
      wall(l,{x0:-4,x1:cx-112,t0:34,t1:lip-12,b0:340,b1:base+4,jag:14,far:.45,len:420,ht:300,strat:22,s:3,n:[.65,0,.75],crack:7,mb:4});
      wall(l,{x0:l.w+4,x1:cx+112,t0:4,t1:lip-16,b0:350,b1:base+4,jag:16,far:.45,len:420,ht:320,strat:24,s:17,n:[-.75,0,.6],crack:7,mb:4});
      // spruces along both rims, smaller toward the falls
      for(const side of[-1,1]){const x0=side<0?0:l.w,x1=cx+side*112;
        for(let x=Math.min(x0,x1);x<Math.max(x0,x1);x+=3+Math.floor(R()*5)){const u=(x-x0)/(x1-x0);
          let y=0;while(y<H&&!has(l,x,y))y++;if(y>=H)continue;
          if(R()<.75)S.spruce(l,x,y+1,Math.round(lerp(30,8,u)*(.6+R()*.6)),{snow:.6,ex:Math.round(u*3)})}}
    }

    // far peaks seen through the gorge
    const l1=S.layer(.03,.5);S.range(l1,{n:4,hmin:H*.16,hmax:H*.3,base:150,bottom:170,rough:22,det:7,st:.18,s:11,mb:6,sf:.045});
    // forested slope above the lip
    const l2=S.layer(.07,.25),t2=new Float32Array(l2.w);for(let x=0;x<l2.w;x++)t2[x]=118-fbm(x*.012,5.5,3)*30-Math.cos((x-l2.cx)*.012)*8;
    S.ground(l2,t2,0,.5);for(let x=0;x<l2.w;x+=3+Math.floor(R()*5)){const y0=Math.round(t2[x]);if(fbm(x*.03,44,2)<.22)continue;for(let y=y0+2;y<130;y+=6+Math.floor(R()*6))S.spruce(l2,x+Math.floor(R()*3),y,8+Math.floor(R()*8),{snow:.55})}
    // the gorge and its falls
    const l3=S.layer(.13,.06);gorge(l3);
    // the creek
    const l4=S.layer(.3,0),t4=new Float32Array(l4.w),y0w=262;
    for(let x=0;x<l4.w;x++){const dx=x-l4.cx;t4[x]=250+fbm(x*.03,21,3)*8+Math.max(0,Math.abs(dx)-150)*.1-Math.max(0,90-Math.abs(dx+8))*.03}
    S.ground(l4,t4,0,1);
    const ccx=y=>l4.cx-8+Math.sin((y-y0w)*.045+.2)*46*Math.min(1,(y-y0w)/40),chw=y=>7+Math.pow((y-y0w)/98,1.3)*92,frozen=!thaw;
    const water=[];for(let y=y0w;y<H;y++){const c=ccx(y),w=chw(y)*(1+(fbm(y*.05,3,2)-.5)*.3),kk=y-y0w;for(let x=Math.floor(c-w);x<=c+w;x++){if(x<0||x>=l4.w)continue;const e=(x-c)/w;
      if(Math.abs(e)>.9+(fbm(x*.1,y*.1,2)-.5)*.12){put(l4,x,y,ICE,e<0?.75:.4,1);continue}
      if(frozen&&fbm(x*.04,y*.12,3)>.56+kk*.0015){put(l4,x,y,fbm(x*.1,y*.3,2)>.45?SNOW:ICE,.7,1);continue}
      put(l4,x,y,WATER,.3);water.push(x,y)}}
    for(let i=0;i<16;i++){const y=y0w+8+Math.floor(R()*(H-y0w)),side=R()<.5?-1:1,inside=R()<.35,c=ccx(y),w=chw(y);
      const x=Math.round(c+side*(inside?w*R()*.7:w+2+R()*6)),s=1+(y-y0w)/50;S.boulder(l4,x,y,(3+R()*4)*s,(2+R()*2.5)*s,0,R()<.5?ROCK:GRAN,-.15)}
    for(let i=0;i<8;i++){const y=258+Math.floor(R()*80),c=ccx(Math.max(y0w,y)),w=chw(Math.max(y0w,y)),side=R()<.5?-1:1,x=Math.round(c+side*(w+12+R()*120)),s=.6+(y-250)/45;
      if(x>0&&x<l4.w)S.boulder(l4,x,y,(5+R()*6)*s,(3+R()*2)*s,0,ROCK,.35)}
    for(let i=0;i<10;i++){const y=262+Math.floor(R()*70),x=Math.floor(R()*l4.w);if(l4.mat[y*l4.w+x]!==SNOW)continue;const n=4+Math.floor(R()*5),hh=4+(y-250)*.12;
      for(let k=0;k<n;k++){let px=x+R()*4-2,py=y,a=-Math.PI/2+(R()-.5)*1.3;for(let j=0;j<hh;j++){px+=Math.cos(a);py+=Math.sin(a);a+=(R()-.5)*.3;put(l4,Math.round(px),Math.round(py),TWIG,.4)}}}
    for(let i=0;i<40;i++){const x=Math.floor(R()*l4.w),y=Math.round(t4[x])+4+Math.floor(R()*60);if(y<H&&l4.mat[y*l4.w+x]===SNOW)S.grass(l4,x,y)}
    // the middle ground
    const l5=S.layer(.55,0),t5=new Float32Array(l5.w).fill(H+5);
    for(let x=0;x<l5.w;x++){const dx=x-l5.cx;if(dx<-150)t5[x]=300+fbm(x*.02,8,3)*14+Math.max(0,dx+215)*.5;else if(dx>170)t5[x]=306+fbm(x*.02,9,3)*12+Math.max(0,235-dx)*.45}
    S.ground(l5,t5,0,1);
    [-292,-262,-246,-214,-188].forEach(d=>{const x=Math.round(l5.cx+d+R()*8);S.birch(l5,x,Math.round(t5[x])+2,150+Math.floor(R()*90),{r:2+R()*1.6})});
    [[200,70],[232,110],[268,150],[300,90]].forEach(([d,h])=>{const x=Math.round(l5.cx+d+R()*6);S.spruce(l5,x,Math.round(t5[Math.min(l5.w-1,x)])+3,h+Math.floor(R()*20),{snow:.62})});
    {const x=Math.round(l5.cx+186);S.birch(l5,x,Math.round(t5[x])+2,170,{r:2.4})}
    for(let i=0;i<24;i++){const x=Math.floor(R()*l5.w);if(t5[x]<H)S.grass(l5,x,Math.round(t5[x])+3+Math.floor(R()*14))}
    // the foreground
    const l6=S.layer(.95,0),t6=new Float32Array(l6.w);for(let x=0;x<l6.w;x++){const dx=x-l6.cx;t6[x]=348-fbm(x*.012,30,3)*14+Math.max(0,Math.abs(dx+40)-170)*-.22+Math.max(0,150-Math.abs(dx-30))*.22}
    S.ground(l6,t6,0,1.4);
    S.boulder(l6,Math.round(l6.cx-190),352,34,20,0,GRAN,-.2);S.boulder(l6,Math.round(l6.cx+190),356,22,12,0,ROCK,-.25);
    for(let i=0;i<50;i++){const x=Math.floor(R()*l6.w);S.grass(l6,x,Math.round(t6[x])+2+Math.floor(R()*16))}
    S.birch(l6,Math.round(l6.cx-300),H+4,H+40,{r:7});
    S.spruce(l6,Math.round(l6.cx+318),H+12,Math.round(H*1.05),{snow:.66});

    const creek=[];for(let k=0;k<water.length;k+=2){const x=water[k],y=water[k+1];if(l4.mat[y*l4.w+x]===WATER)creek.push(x,y,0)}
    const cx3=l3.cx,sp=thaw?44:34,fw=thaw?10:5,hz3=Math.round(l3.hz*20)+2;
    return{
      layers:[{L:l1,f:.03,fog:1},{L:l2,f:.07,fog:.85},{L:l3,f:.13,fog:.6},{L:l4,f:.3,fog:.3},{L:l5,f:.55,fog:.12},{L:l6,f:.95,fog:.04}],
      horizon:148,
      // colours this scene needs in every light key (the light is set when this runs)
      keyColors:S=>({bright:S.colorOf(SNOW,5,hz3),ice:S.colorOf(ICE,4,hz3),mid:S.colorOf(ICE,2,hz3),deep:S.snap(S.mixc(S.tone(WATER,.3),S.haze(),hz3/20))}),
      overlays:[
        // the falling channel (kind 0) and the plunge pool (kind 1)
        {layer:2,list:l3.stream,color:(kind,x,y,t,K)=>{const c=K.c;
          if(kind===0){const n=vn(x*.85+3.1,(y-t*sp*(.82+.36*hash2(x,5)))*.2);return n>.64?c.bright:n>.4?c.ice:c.mid}
          const d=Math.abs(x-cx3-Math.sin(y*.09)*1.5);if(d<fw&&vn(x*.35+t*.25,y*.9-t*.6)>.3+d*.06)return c.bright;
          const r=Math.hypot(x-cx3,(y-250)*4.5);return Math.sin(r*.4-t*1.1)>.86&&vn(x*.2,y*.5+t*.12)>.35?c.mid:c.deep}},
        // the creek mirrors the scene above it
        {layer:3,list:creek,color:(kind,x,y,t,K)=>S.reflect(K,x,y,t),hd:true}],
      reflection:{layer:3,y0:y0w},
      spray:{layer:2,x:cx3,y:240,spread:60,count:thaw?70:34},
      mist:{layer:2,y0:186,h:92,center:232}};
  }
});
