// Snowy Village: houses, a chapel and street lamps along a gentle hill; windows glow after dark, chimneys smoke.
PixelScenes.register({
  id:'village',name:'Snowy Village',
  option:{label:'Village',values:{chapel:'With the chapel',houses:'Houses only'},def:'chapel'},
  newSeed:'Draw a new village',
  build(st,S){const {W,H,R,WOOD,PLANK,BRED,WALL}=S;
    const back=S.backdrop({base:222,s1:13,s2:29});
    // far fields with a treeline
    const l3=S.layer(.25,.06),ft=S.line(l3,240,8,.02,5);S.snowfield(l3,ft,.7);
    for(let x=-4;x<l3.w+4;x+=4+Math.floor(R()*6))if(S.fbm(x*.02,9,2)>.4)S.spruce(l3,x,Math.round(ft[x])+2,8+Math.floor(R()*14),{snow:.5});
    // the village on its hill
    const l4=S.layer(.55,0),gy=S.line(l4,282,14,.01,1);for(let x=0;x<l4.w;x++)gy[x]-=H*.06*Math.sin(x/l4.w*Math.PI);
    const walls=[WOOD,PLANK,BRED,WALL],draws=[],keep=[];let i=0;
    for(let x=24;x<l4.w-70;i++){const w=44+Math.floor(R()*24);
      if(i===2&&st.opt!=='houses'){const c=x+22,cb=S.flatten(gy,c,30);keep.push([c,40]);const x0=x;draws.push(()=>S.chapel(l4,x0,cb+2,3));x+=72;continue}
      const c=x+w/2,cb=S.flatten(gy,c,w/2+6,24);keep.push([c,w/2+8]);const x0=x,wall=walls[Math.floor(R()*4)],wh=20+Math.floor(R()*10),gh=16+Math.floor(R()*10),two=w>56,on=()=>R()<.8?1:0;
      const wins=two?[[6,6,10,8,on()],[w-16,6,10,8,on()]]:[[6,6,10,8,on()]],gable=R()<.5?on():null,chim=R()<.8?.25+R()*.5:false;
      draws.push(()=>S.house(l4,x0,cb+2,3,{w,wh,gh,wall,wins,gable,chim,door:8}));
      if(R()<.6){const lx=x+w+10;if(lx<l4.w)draws.push(()=>S.lamp(l4,lx,Math.round(gy[lx])+2,3))}
      x+=w+20+Math.floor(R()*50)}
    S.snowfield(l4,gy);S.trees(l4,gy,{keep,gap:[20,36],h:[30,50]});
    const things=S.merge(...draws.map(f=>f()));
    const l5=S.layer(.95,0),fy=S.line(l5,340,22,.02,3);S.snowfield(l5,fy,1.4);
    for(let i=0;i<26;i++){const x=Math.floor(R()*l5.w);S.grass(l5,x,Math.round(fy[x])+3+Math.floor(R()*14))}
    S.spruce(l5,l5.w-12,H+8,Math.round(H*.5),{snow:.66});
    return{layers:[...back,{L:l3,f:.25,fog:.45},{L:l4,f:.55,fog:.12},{L:l5,f:.95,fog:.04}],horizon:206,
      lights:things.lights,smoke:things.smoke,mist:{layer:2,y0:200,h:80,center:246}}}
});
