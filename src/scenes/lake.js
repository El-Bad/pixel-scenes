// Frozen Lake: a wide alpine lake under a mountain range, with an open lead of water that mirrors the peaks.
// Written only with the toolkit S, as an example of a scene made from scratch.
PixelScenes.register({
  id:'lake',name:'Frozen Lake',
  freezes: true,
  option:{ events: { open: 'thaw', frozen: 'freeze' }, label:'Lake',values:{frozen:'Frozen over',open:'Open water'},def:'frozen'},
  newSeed:'Draw a new lake',
  build(st,S){
    const {W,H,R,fbm,lit,put,SNOW,ROCK,GRAN,ICE,WATER}=S,y0=214;
    // far range, big and hazy
    const l1=S.layer(.03,.45);S.range(l1,{n:5,hmin:H*.2,hmax:H*.36,base:178,bottom:200,rough:26,det:8,st:.12,s:23,mb:5,sf:.04});
    // forested hills in front of the range
    const l2=S.layer(.08,.2),t2=new Float32Array(l2.w);for(let x=0;x<l2.w;x++)t2[x]=172-fbm(x*.01,3.3,3)*34-Math.sin(x*.006+1)*8;
    S.ground(l2,t2,0,.5);
    for(let x=0;x<l2.w;x+=4+Math.floor(R()*5)){const yt=Math.round(t2[x]);for(let y=yt+4;y<y0-4;y+=9+Math.floor(R()*8))if(fbm(x*.03,y*.04,2)>.42)S.spruce(l2,x+Math.floor(R()*3),y,12+Math.floor(R()*8+(y-yt)*.1),{snow:.55})}
    // far shore: a low snowy bank and a band of small trees right on the water line
    const l3=S.layer(.16,.08),t3=new Float32Array(l3.w);for(let x=0;x<l3.w;x++)t3[x]=y0-4-fbm(x*.03,8,3)*6;
    for(let x=0;x<l3.w;x++)for(let y=Math.round(t3[x]);y<y0;y++)put(l3,x,y,SNOW,lit(0,-.9,.45),0);
    for(let x=0;x<l3.w;x+=2+Math.floor(R()*3))if(fbm(x*.05,12,2)>.42)S.spruce(l3,x,Math.round(t3[x])+2,10+Math.floor(R()*12),{snow:.55});
    // the lake: ice with drifts, and an open lead where the ice retreats
    const l4=S.layer(.3,0),water=[];
    const lead=y=>{const k=(y-y0)/(H-y0);return{c:l4.cx+Math.sin(k*3.2+.6)*90-20+k*60,w:26+k*150}};
    for(let y=y0;y<H;y++){const k=(y-y0)/(H-y0),L=lead(y);for(let x=0;x<l4.w;x++){
      const e=Math.abs(x-L.c)/L.w+(fbm(x*.05,y*.2,2)-.5)*.35;
      if(e<1){put(l4,x,y,WATER,.3);water.push(x,y,0);continue}
      if(e<1.08){put(l4,x,y,ICE,.8);continue}
      // drifts streak sideways and grow toward the viewer
      const d=fbm(x*.012/(1+k),y*.18,3)+k*.12;
      if(d>.55)put(l4,x,y,SNOW,lit((fbm(x*.03,y*.3,2)-.5)*1.2,-.85,.45));
      else put(l4,x,y,ICE,lit((fbm(x*.08,y*.6,2)-.5)*.8,-.3,.8))}}
    // near shores: birches on the left, spruces on the right, boulders at the water
    const l5=S.layer(.6,0),t5=new Float32Array(l5.w).fill(H+5);
    // banks that curve down into the lake instead of ending in a wall
    for(let x=0;x<l5.w;x++){const dx=x-l5.cx;if(dx<-110)t5[x]=250+fbm(x*.02,4,3)*14+Math.pow(Math.max(0,dx+260)/150,2)*130;else if(dx>170)t5[x]=256+fbm(x*.02,6,3)*12+Math.pow(Math.max(0,270-dx)/100,2)*130}
    S.ground(l5,t5,0,1);
    [-300,-276,-250,-226].forEach(d=>{const x=Math.round(l5.cx+d+R()*10);S.birch(l5,x,Math.round(t5[x])+2,140+Math.floor(R()*80),{r:2+R()*1.4})});
    [[214,90],[246,130],[280,160],[310,110]].forEach(([d,h])=>{const x=Math.min(l5.w-1,Math.round(l5.cx+d+R()*6));S.spruce(l5,x,Math.round(t5[x])+3,h+Math.floor(R()*20),{snow:.62})});
    for(let i=0;i<6;i++){const left=i%2===0,x=Math.round(l5.cx+(left?-190-R()*40:205+R()*40)),y=Math.round(t5[Math.max(0,Math.min(l5.w-1,x))])+6+Math.floor(R()*20);
      S.boulder(l5,x,y,6+R()*8,4+R()*3,0,R()<.5?ROCK:GRAN,-.1)}
    for(let i=0;i<20;i++){const x=Math.floor(R()*l5.w);if(t5[x]<H)S.grass(l5,x,Math.round(t5[x])+3+Math.floor(R()*14))}
    // foreground snowbank
    const l6=S.layer(.95,0),t6=new Float32Array(l6.w);for(let x=0;x<l6.w;x++){const dx=x-l6.cx;t6[x]=352-fbm(x*.02,30,3)*24-Math.max(0,Math.abs(dx)-140)*.32+Math.sin(x*.03)*3}
    S.ground(l6,t6,0,1.4);
    S.boulder(l6,Math.round(l6.cx+170),356,26,14,0,GRAN,-.2);
    for(let i=0;i<40;i++){const x=Math.floor(R()*l6.w);S.grass(l6,x,Math.round(t6[x])+2+Math.floor(R()*12))}
    S.spruce(l6,Math.round(l6.cx-322),H+12,Math.round(H*1.05),{snow:.66});
    return{
      layers:[{L:l1,f:.03,fog:1},{L:l2,f:.08,fog:.8},{L:l3,f:.16,fog:.55},{L:l4,f:.3,fog:.3},{L:l5,f:.6,fog:.12},{L:l6,f:.95,fog:.04}],
      horizon:176,
      overlays:[{layer:3,list:water,color:(kind,x,y,t,K)=>S.reflect(K,x,y,t),hd:true}],
      reflection:{layer:3,y0},
      mist:{layer:3,y0:176,h:80,center:220}};
  }
});
