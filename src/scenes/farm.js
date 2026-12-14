// Farmstead: a red barn, a silo and a farmhouse in snowy fields behind a fence.
PixelScenes.register({
  id:'farm',name:'Farmstead',
  option:{label:'Field',values:{deer:'Deer in the field',empty:'Empty field'},def:'deer'},
  newSeed:'Draw a new farm',
  build(st,S){const {W,H,R}=S;
    const back=S.backdrop({base:224,s1:41,s2:43});
    const l3=S.layer(.25,.06),ft=S.line(l3,242,6,.02,8);S.snowfield(l3,ft,.7);
    for(let x=-4;x<l3.w+4;x+=3+Math.floor(R()*5))if(S.fbm(x*.015,4,2)>.45)S.spruce(l3,x,Math.round(ft[x])+2,8+Math.floor(R()*16),{snow:.5});
    const l4=S.layer(.55,0),gy=S.line(l4,282,16,.01,3);
    const bx=Math.round(l4.cx+10),bb=S.flatten(gy,bx+44,56),sx=bx+112,fx=Math.round(l4.cx-200),fb=S.flatten(gy,fx+30,40);
    S.snowfield(l4,gy);
    const things=S.merge(S.silo(l4,sx,Math.round(gy[sx])+2),S.barn(l4,bx,bb+2,3),S.house(l4,fx,fb+2,3,{w:60,wh:26,gh:22,wall:S.PLANK,chim:.3}));
    S.fence(l4,gy,0,l4.w,26);
    if(st.opt!=='empty'){const d1=Math.round(l4.w*.82),d2=Math.round(l4.w*.86);S.deer(l4,d1,Math.round(gy[d1])+14);S.deer(l4,d2,Math.round(gy[d2])+16,true)}
    S.trees(l4,gy,{keep:[[bx+44,80],[sx,20],[fx+30,50]],gap:[44,92],h:[36,56]});
    const l5=S.layer(.95,0),fy=S.line(l5,342,20,.02,2);S.snowfield(l5,fy,1.4);
    for(let i=0;i<30;i++){const x=Math.floor(R()*l5.w);S.grass(l5,x,Math.round(fy[x])+3+Math.floor(R()*14))}
    S.spruce(l5,6,H+8,Math.round(H*.5),{snow:.66});
    return{layers:[...back,{L:l3,f:.25,fog:.45},{L:l4,f:.55,fog:.12},{L:l5,f:.95,fog:.04}],horizon:204,
      lights:things.lights,smoke:things.smoke,mist:{layer:2,y0:200,h:80,center:248}}}
});
