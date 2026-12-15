// Lakeside Cabin: a log cabin among spruces above a mountain lake. Its windows light up after dark and its chimney smokes.
PixelScenes.register({
  id:'cabin',name:'Lakeside Cabin',
  freezes: true,
  option:{ events: { open: 'thaw', frozen: 'freeze' }, label:'Lake',values:{frozen:'Frozen lake',open:'Open lake'},def:'frozen'},
  newSeed:'Draw a new valley',
  build(st,S){const {W,H,R,put,lit,SNOW}=S,lt=238;
    const back=S.backdrop({base:226});
    // far shore treeline and the lake
    const l3=S.layer(.25,.06);for(let x=-4;x<l3.w+4;x+=3+Math.floor(R()*5))S.spruce(l3,x,lt+1,8+Math.floor(R()*18),{snow:.5});
    for(let x=0;x<l3.w;x++){put(l3,x,lt,SNOW,lit(0,-1,.4));put(l3,x,lt+1,SNOW,lit(0,-1,.4))}
    const water=S.water(l3,lt+2,H,false);
    // near shore: the cabin among spruces
    const l4=S.layer(.55,0),gy=S.line(l4,302,18,.01,2),cx=Math.round(l4.cx+70),cb=S.flatten(gy,cx,52);for(let x=0;x<l4.w;x++)gy[x]-=Math.max(0,1-Math.abs(x-cx)/170)*22;
    S.snowfield(l4,gy);
    const things=S.merge(S.house(l4,cx-42,Math.round(gy[cx])+2,3,{w:84,wh:32,gh:26,wins:[[10,10,16,11,1],[58,10,16,11,1]]}));
    S.trees(l4,gy,{keep:[[cx,76]],gap:[34,50],h:[40,60]});
    // foreground drifts and framing spruces
    const l5=S.layer(.95,0),fy=S.line(l5,346,18,.018,4);S.snowfield(l5,fy,1.4);
    for(let i=0;i<30;i++){const x=Math.floor(R()*l5.w);S.grass(l5,x,Math.round(fy[x])+3+Math.floor(R()*14))}
    S.spruce(l5,8,H+8,Math.round(H*.55),{snow:.66});S.spruce(l5,l5.w-14,H+8,Math.round(H*.48),{snow:.64});
    return{layers:[...back,{L:l3,f:.25,fog:.45},{L:l4,f:.55,fog:.12},{L:l5,f:.95,fog:.04}],horizon:200,
      overlays:[{layer:2,list:water,color:(k,x,y,t,K)=>S.reflect(K,x,y,t),hd:true}],reflection:{layer:2,y0:lt+2},
      lights:things.lights,smoke:things.smoke,mist:{layer:2,y0:200,h:80,center:244}}}
});
