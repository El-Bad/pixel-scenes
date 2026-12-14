// Wild Valley: untouched wilderness, ranges and forested hills over a valley lake, a frozen lake or a sea of fog.
PixelScenes.register({
  id:'wild',name:'Wild Valley',
  option:{label:'Valley',values:{lake:'Open lake',frozen:'Frozen lake',fog:'Sea of fog'},def:'lake'},
  newSeed:'Draw a new valley',
  build(st,S){const {W,H,R,fbm,put,lit,SNOW,FOG}=S,HZ=Math.round(H*.55),wt=Math.round(H*.645);
    const l1=S.layer(.04,.5);S.range(l1,{n:5,hmin:H*.2,hmax:H*.36,base:HZ+18,bottom:HZ+40,rough:26,det:7,st:.18,s:11,mb:6,sf:.04});
    const l2=S.layer(.09,.3);S.range(l2,{n:4,hmin:H*.12,hmax:H*.25,base:HZ+34,bottom:HZ+60,rough:20,det:9,st:.2,s:23,mb:5,sf:.055});
    for(let x=0;x<l2.w;x+=2+Math.floor(R()*3)){let y=0;while(y<H&&!S.has(l2,x,y))y++;for(let yy=Math.max(y+6,HZ+8);yy<HZ+60;yy+=5+Math.floor(R()*5))if(fbm(x*.03,yy*.05,2)>.42)S.spruce(l2,x,yy,4+Math.floor(R()*6),{snow:.5})}
    const l3=S.layer(.16,.16),ht=new Float32Array(l3.w);for(let x=0;x<l3.w;x++)ht[x]=HZ+44-fbm(x*.008,5.5,3)*46-Math.sin(x*.004+1)*10;
    S.ground(l3,ht,0,.6);for(let x=-4;x<l3.w;x+=2+Math.floor(R()*3)){const y0=Math.round(ht[Math.max(0,Math.min(l3.w-1,x))]);for(let y=y0+2;y<wt+4;y+=3+Math.floor(R()*4))S.spruce(l3,x,y,7+Math.floor(R()*9),{snow:.5})}
    const l4=S.layer(.25,.08);let water=[];
    if(st.opt==='fog'){for(let x=0;x<l4.w;x++){const ft=wt-6-fbm(x*.012,8,3)*26;for(let y=Math.round(ft);y<H;y++){const k=y-ft,b=fbm(x*.02,y*.05,4);put(l4,x,y,FOG,lit((fbm((x+2)*.02,y*.05,3)-b)*-6,-.8+Math.min(1,k/30)*.5,.5),Math.round(Math.min(6,k/14)))}}}
    else{for(let x=0;x<l4.w;x+=1+Math.floor(R()*2))S.spruce(l4,x,wt+1,6+Math.floor(R()*14*(.6+.4*fbm(x*.02,3,2))),{snow:.45});
      for(let x=0;x<l4.w;x++)put(l4,x,wt,SNOW,lit(0,-1,.4));water=S.water(l4,wt+1,H,st.opt==='frozen')}
    const l5=S.layer(.45,0),t5=new Float32Array(l5.w);
    for(let x=0;x<l5.w;x++){const u=x/l5.w;t5[x]=H*.70+Math.pow(Math.max(0,u-.08)/.42,1.6)*H*.2-fbm(x*.02,12,3)*10;if(u>.72)t5[x]=Math.min(t5[x],H*.80+(1-u)*H*.25-fbm(x*.03,4,2)*8)}
    S.ground(l5,t5,0,1);
    for(let i=0;i<5;i++){const x=Math.round(l5.w*(.18+R()*.42));S.boulder(l5,x,Math.round(t5[Math.min(l5.w-1,x)])+3,5+R()*7,4+R()*4)}
    const stand=[];for(let x=-10;x<l5.w*.36;x+=6+Math.floor(R()*12))stand.push({x,h:50+Math.floor(R()*95)});for(let x=Math.round(l5.w*.8);x<l5.w;x+=8+Math.floor(R()*10))stand.push({x,h:30+Math.floor(R()*50)});
    stand.sort((a,b)=>a.h-b.h).forEach(s=>S.spruce(l5,s.x,Math.round(t5[Math.max(0,Math.min(l5.w-1,s.x))])+3,s.h,{snow:.62}));
    for(let i=0;i<30;i++){const x=Math.floor(R()*l5.w);S.grass(l5,x,Math.round(t5[x])+3+Math.floor(R()*12))}
    const l6=S.layer(.9,0),t6=new Float32Array(l6.w);for(let x=0;x<l6.w;x++)t6[x]=H*.885-fbm(x*.012,30,3)*22+Math.max(0,(x/l6.w-.6))*-30;
    S.ground(l6,t6,0,1.4);
    for(let i=0;i<4;i++){const x=Math.round(l6.w*(.25+R()*.5));S.boulder(l6,x,Math.round(t6[x])+8,10+R()*12,7+R()*6)}
    for(let i=0;i<46;i++){const x=Math.floor(R()*l6.w);S.grass(l6,x,Math.round(t6[x])+2+Math.floor(R()*20))}
    S.spruce(l6,l6.w-36,H+10,Math.round(H*1.02),{snow:.66});S.spruce(l6,14,H+14,Math.round(H*.62),{snow:.6});
    return{layers:[{L:l1,f:.04,fog:1},{L:l2,f:.09,fog:.85},{L:l3,f:.16,fog:.6},{L:l4,f:.25,fog:.4},{L:l5,f:.45,fog:.15},{L:l6,f:.9,fog:.04}],horizon:HZ+10,
      overlays:water.length?[{layer:3,list:water,color:(k,x,y,t,K)=>S.reflect(K,x,y,t),hd:true}]:[],reflection:water.length?{layer:3,y0:wt+1}:null,
      mist:{layer:3,y0:Math.round(H*.5),h:Math.round(H*.3),center:wt}}}
});
