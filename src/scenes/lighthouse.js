// Lighthouse Coast: a lighthouse and keeper's house on a headland over the sea; the beam turns after dark.
PixelScenes.register({
  id:'lighthouse',name:'Lighthouse Coast',
  freezes: true,
  option:{ events: { open: 'thaw', ice: 'freeze' }, label:'Sea',values:{open:'Open sea',ice:'Sea ice'},def:'open'},
  newSeed:'Draw a new coast',
  build(st,S){const {W,H,R,fbm,put,lit,cl,SNOW,ICE,GRAN,ROCK,WOOD}=S,lt=236;
    const back=S.backdrop({base:228,s1:31,s2:37,hmax:.22});
    // the sea, with drifting floes
    const l3=S.layer(.25,.04);for(let x=0;x<l3.w;x++)put(l3,x,lt,SNOW,lit(0,-1,.4));
    const water=[];
    for(let y=lt+1;y<H;y++){const k=(y-lt)/(H-lt);for(let x=0;x<l3.w;x++){const f=fbm(x*.015/(1+k*2),y*.09,4);
      if(f>.66){put(l3,x,y,f>.69?SNOW:ICE,f>.69?lit((fbm(x*.05,y*.2,2)-.5),-.9,.4):.7);continue}
      put(l3,x,y,S.WATER,.3);water.push(x,y,0)}}
    // the headland: cliffs falling to the sea on the left, a snowy top on the right
    const l4=S.layer(.55,0),gy=new Float32Array(l4.w),c0=Math.round(l4.w*.42),pl=262;
    // rocky slope from the sea up to a snowy top; rock shows only where the ground is steep
    for(let x=0;x<l4.w;x++){if(x<c0)gy[x]=H+6;else if(x<c0+70){const t=(x-c0)/70;gy[x]=H+4-(H+4-pl)*Math.pow(t,.7)+(fbm(x*.15,2,2)-.5)*8}else gy[x]=pl+Math.sin(x*.015)*4+(x-c0-70)*.03}
    for(let x=0;x<l4.w;x++){const t0=Math.round(gy[x]);if(t0>=H)continue;const a=gy[Math.max(0,x-3)],b=gy[Math.min(l4.w-1,x+3)],sl=(b-a)/6,rk=cl(1-(x-c0-30)/110);
      for(let y=t0;y<H;y++){const k=y-t0;
        if(rk>0&&k>=2+Math.floor(fbm(x*.2,y*.1,2)*5)&&fbm(x*.035,y*.05,3)<rk*1.15-.05+Math.min(.3,k/120)){const r=S.rdg(x*.06,y*.08,3),n=[sl*.9+(S.rdg((x+1)*.06,y*.08,3)-r)*6,-.15+(S.rdg(x*.06,(y+1)*.08,3)-r)*5,.6];
          const snowy=S.fbm(x*.09,y*.09,3)>.56;put(l4,x,y,snowy?SNOW:r>.5?GRAN:ROCK,snowy?lit(n[0]*.5,-.9,.4):lit(...n))}
        else put(l4,x,y,SNOW,lit(sl*.6+(fbm(x*.05,y*.1,2)-.5)*.6,-.85,.45))}}
    const lc=c0+90,hc=lc+64,lb=S.flatten(gy,lc,18,10),hb=S.flatten(gy,hc,30,16);
    const things=S.merge(S.lighthouse(l4,lc,lb+2,3),S.house(l4,hc-26,hb+2,3,{w:52,wh:22,gh:18,wall:S.WALL,wins:[[8,6,12,8,1]],gable:null,chim:.72,door:10}));
    for(let i=0;i<6;i++){const x=Math.round(c0+120+R()*(l4.w-c0-140));if(Math.abs(x-lc)>30&&Math.abs(x-hc)>40)S.boulder(l4,x,Math.round(gy[x])+10+Math.floor(R()*40),5+R()*8,4+R()*4,0,R()<.5?ROCK:GRAN,-.1)}
    for(let i=0;i<24;i++){const x=Math.round(c0+80+R()*(l4.w-c0-80));S.grass(l4,x,Math.round(gy[x])+4+Math.floor(R()*60))}
    S.trees(l4,gy,{x0:c0+40,keep:[[lc,30],[hc,44]],gap:[30,50],h:[28,40]});
    // a rowing boat pulled up on the ice below the cliffs
    const bx=Math.round(l4.w*.16),by=Math.round(H*.88);for(let k=0;k<10;k++){const ins=Math.round(k*.9);for(let x=bx+ins;x<bx+60-ins;x++)put(l4,x,by-10+k,WOOD,k===0?lit(0,-1,.4):lit((x-bx-30)/40,.3,.8))}
    for(let x=bx-8;x<bx+68;x++){put(l4,x,by+1,SNOW,lit(0,-1,.4));put(l4,x,by+2,ICE,.6)}
    const l5=S.layer(.95,0),fy=S.line(l5,350,14,.02,6);for(let x=0;x<l5.w*.5;x++)fy[x]=H+4;S.snowfield(l5,fy,1.4);
    S.spruce(l5,l5.w-10,H+8,Math.round(H*.46),{snow:.66});
    return{layers:[...back,{L:l3,f:.25,fog:.45},{L:l4,f:.55,fog:.12},{L:l5,f:.95,fog:.04}],horizon:208,
      overlays:[{layer:2,list:water,color:(k,x,y,t,K)=>S.reflect(K,x,y,t),hd:true}],reflection:{layer:2,y0:lt+1},
      lights:things.lights,smoke:things.smoke,beam:things.beam,mist:{layer:2,y0:196,h:84,center:242}}}
});
