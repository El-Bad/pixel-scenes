// Scaffolds a new scene: node tools/new-scene.mjs <id> "<Name>"
// Writes src/scenes/<id>.js from a small working example and adds it to index.html.
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
const [id,name]=process.argv.slice(2);
if(!id||!/^[a-z][a-z0-9]*$/.test(id)||!name){console.error('Usage: node tools/new-scene.mjs <id> "<Name>"\n  id: lowercase letters and digits, no dashes (it is the first part of the scene link)');process.exit(1)}
const file=path.join(root,'src','scenes',id+'.js');
if(fs.existsSync(file)){console.error(file+' already exists');process.exit(1)}
fs.writeFileSync(file,`// ${name}: describe the place in one line.
// Layers go back to front. Each pixel stores a material and either a fixed light level (0..1)
// or a surface direction from lit(nx,ny,nz): x right, y down, z toward the viewer.
PixelScenes.register({
  id:${JSON.stringify(id)},name:${JSON.stringify(name)},
  // an optional switch shown under the scene buttons; st.opt holds the chosen value
  option:{label:'Pond',values:{frozen:'Frozen',open:'Open water'},def:'frozen'},
  newSeed:'Draw a new one',
  build(st,S){
    const {W,H,R,fbm,lit,put,SNOW,ICE,WATER,GRAN}=S,y0=250;
    // far mountains: S.layer(parallax, haze 0..1)
    const far=S.layer(.04,.45);
    S.range(far,{n:4,hmin:H*.18,hmax:H*.32,base:190,bottom:215,rough:22,det:7,st:.15,s:5,mb:5});
    // rolling snow with spruces
    const mid=S.layer(.15,.1),top=new Float32Array(mid.w);
    for(let x=0;x<mid.w;x++)top[x]=205-fbm(x*.01,2,3)*30;
    S.ground(mid,top,0,.6);
    for(let x=0;x<mid.w;x+=6+Math.floor(R()*8))if(fbm(x*.02,7,2)>.45)S.spruce(mid,x,Math.round(top[x])+4,14+Math.floor(R()*14),{snow:.55});
    // a pond whose open water reflects everything above y0
    const pond=S.layer(.3,0),water=[];
    for(let y=y0;y<H;y++)for(let x=0;x<pond.w;x++){
      const e=((x-pond.cx)/(160+(y-y0)*2))**2+((y-y0-40)/45)**2;if(e>1){put(pond,x,y,SNOW,lit(0,-.9,.45));continue}
      const openW=st.opt==='open'?.8:.25;
      if(e<openW){put(pond,x,y,WATER,.3);water.push(x,y,0)}else put(pond,x,y,ICE,lit((fbm(x*.06,y*.4,2)-.5),-.4,.8))}
    // the foreground
    const near=S.layer(.9,0),nt=new Float32Array(near.w);
    for(let x=0;x<near.w;x++)nt[x]=350-fbm(x*.02,9,3)*20;
    S.ground(near,nt,0,1.2);
    S.boulder(near,Math.round(near.cx+150),352,22,12,0,GRAN,-.2);
    S.spruce(near,Math.round(near.cx-300),H+10,H,{snow:.65});
    return{
      layers:[{L:far,f:.04,fog:1},{L:mid,f:.15,fog:.6},{L:pond,f:.3,fog:.3},{L:near,f:.9,fog:.05}],
      horizon:180,                                   // the sun and moon set behind this height
      overlays:[{layer:2,list:water,color:(kind,x,y,t,K)=>S.reflect(K,x,y,t),hd:true}],
      reflection:{layer:2,y0},
      mist:{layer:1,y0:170,h:80,center:215}};
  }
});
`);
const idx=path.join(root,'index.html'),marker='<!-- new scenes go above this line';
let html=fs.readFileSync(idx,'utf8');html=html.replace(marker,`<script src="src/scenes/${id}.js"></script>\n${marker}`);fs.writeFileSync(idx,html);
console.log('Wrote src/scenes/'+id+'.js and added it to index.html. Open index.html and pick "'+name+'".');
