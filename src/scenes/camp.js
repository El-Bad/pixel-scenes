// Forest Camp: a tent and a campfire in a clearing in deep spruce forest.
PixelScenes.register({
  id:'camp',name:'Forest Camp',
  option:{label:'Fire',values:{lit:'Campfire burning',out:'Fire out'},def:'lit'},
  newSeed:'Draw a new clearing',
  build(st,S){const {W,H,R,put,lit,WOOD,SNOW}=S;
    const back=S.backdrop({base:224,s1:53,s2:59});
    // two rows of forest behind the clearing
    const l3=S.layer(.25,.08),ft=S.line(l3,246,6,.02,7);S.snowfield(l3,ft,.7);
    for(const row of[0,1])for(let x=-4;x<l3.w+4;x+=6+Math.floor(R()*8))S.spruce(l3,x,Math.round(ft[x])+6+row*14,18+row*10+Math.floor(R()*16),{snow:.55});
    const l4=S.layer(.55,0),gy=S.line(l4,284,10,.012,5),cx=Math.round(l4.cx),cb=S.flatten(gy,cx,64,30);S.snowfield(l4,gy);
    const fire=st.opt!=='out',things=S.merge(S.tent(l4,cx-34,cb+2,3),S.campfire(l4,cx+26,cb+8,3,fire));
    // a log bench
    for(let x=cx+36;x<cx+54;x++){put(l4,x,cb+3,WOOD,lit(0,.3,.9));put(l4,x,cb+4,WOOD,lit(0,.6,.7));put(l4,x,cb+2,SNOW,lit(0,-1,.3))}
    {const d=Math.round(l4.w*.86);S.deer(l4,d,Math.round(gy[d])+4,true)}
    S.trees(l4,gy,{keep:[[cx,100]],gap:[12,22],h:[48,68]});
    const l5=S.layer(.95,0),fy=S.line(l5,344,18,.02,9);S.snowfield(l5,fy,1.4);
    S.spruce(l5,6,H+8,Math.round(H*.62),{snow:.66});S.spruce(l5,l5.w-10,H+8,Math.round(H*.56),{snow:.64});
    return{layers:[...back,{L:l3,f:.25,fog:.5},{L:l4,f:.55,fog:.12},{L:l5,f:.95,fog:.04}],horizon:210,
      overlays:things.flames.length?[{layer:3,list:things.flames,color:S.flame}]:[],
      lights:things.lights,smoke:things.smoke,mist:{layer:2,y0:200,h:80,center:250}}}
});
