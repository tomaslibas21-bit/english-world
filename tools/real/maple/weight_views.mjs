// Frozen full-size phone pairs and the fallback draw count, including both directions along the wharf.
// REAL_PORT=5212 node tools/real/maple/weight_views.mjs /tmp/weight   (English sample server)
import {open, save} from '../browser.mjs';
import {PLACES} from '../town_shots.mjs';
import fs from 'node:fs';
const w=430,h=932,dir=process.argv[2]+'/';
fs.mkdirSync(dir,{recursive:true});
const {page:p,close}=await open('about:blank',{width:w,height:h,mobile:true,ready:null});
try {
await p.addInitScript(()=>{
  const g=WebGL2RenderingContext.prototype;
  const ext=g.getExtension;g.getExtension=function(n){if(n==='WEBGL_multi_draw')return null;return ext.call(this,n);};
  for (const n of ['drawElements','drawRangeElements','drawElementsInstanced','drawArrays','drawArraysInstanced']){
    const fn=g[n];g[n]=function(...a){
      if(window.collect){const k=window.tag??'-',l=collect[k]??=[0,0];l[0]+=a[0]===4?(a[n==='drawRangeElements'?3:n.startsWith('drawArrays')?2:1]/3)*(n.endsWith('Instanced')?a.at(-1):1):0;l[1]++;}
      if(!window.quick)return fn.apply(this,a);
    };
  }
});
await p.goto('http://localhost:'+process.env.REAL_PORT+'/real-sample.html?who=none&folk=1&thrift=1&tier=phone');
await p.waitForFunction(()=>window.S,null,{timeout:450000});

await p.evaluate(async()=>{
 const {scene,cam,renderer:r}=S;
 const ocean=scene.getObjectByName('real-sea');let wet;
 scene.traverse(o=>{if(o.isMesh&&o.name==='real-wet')wet=o});
 const f=ocean.onBeforeRender;
 const woods=scene.getObjectByName('real-far-jungle');
 let old=[];
 if(woods){
   const {jungleShape}=await import('/src/game/real/far/green.ts');
   const {cells}=await import('/src/game/real/thrift.ts');
   old=cells(new S.THREE.Mesh(jungleShape('phone'),woods.material),130);
   old.forEach(x=>{x.visible=false;woods.parent.add(x)});
 }
 if (!old.length) throw new Error('No forest to compare');
 const one=r.renderBufferDirect;r.renderBufferDirect=function(c,s,g,m,o,b){
   window.tag=(c.isPerspectiveCamera?'':'shadow ')+(m.name||o.name||o.parent?.name||m.type);
   const v=one.call(this,c,s,g,m,o,b);window.tag=null;return v;
 };
 window.same=(was)=>{
   ocean.onBeforeRender=was?function(...a){f.apply(this,a);this.geometry.setDrawRange(0,Infinity)}:f;
   wet.frustumCulled=!was;
   if(woods){woods.visible=!was;old.forEach(x=>x.visible=was);}
 };
 window.photo=(was)=>{
   same(was);r.info.reset();r.render(scene,cam);
   return [r.info.render.triangles,r.info.render.calls,r.domElement.toDataURL('image/png')];
 };
});

for(const name of ['bank','beach','avenue-east','clinic']){
 const [a,b,f]=PLACES[name];
 const [one,two]=await p.evaluate(([a,b,f,w,h])=>{
   S.shot(a,b,f,w,h,{run:.4,settle:1});
   return [photo(true),photo(false)];
 },[a,b,f,w,h]);
 save(dir+name+'-before.png',one.pop());save(dir+name+'-after.png',two.pop());
 console.log('PAIR',name,one,two,fs.readFileSync(dir+name+'-before.png').equals(fs.readFileSync(dir+name+'-after.png')));
}
await p.evaluate(()=>{window.quick=true;S.renderer.domElement.toDataURL=()=>'';});
const data={};
for(const [id,[a,b,fov]] of Object.entries({...PLACES,'wharf-east':[[-16,1.8,-67.5],[58,1.8,-66],55],'wharf-west':[[15,1.8,-67.5],[-40,1.8,-66],55]})){
 const r=await p.evaluate(([a,b,f,w,h])=>{
   let rs=[];S.shot(a,b,f,w,h,{film:false,run:.4,settle:0});
   for(const old of [true,false]){
     same(old);window.collect={};S.renderer.info.reset();S.renderer.render(S.scene,S.cam);
     rs.push([S.renderer.info.render.triangles,S.renderer.info.render.calls,collect]);window.collect=null;
   }
   return rs;
 },[a,b,fov,w,h]);data[id]=r;
 const log=r.map(v=>[...v.slice(0,2),Object.entries(v[2]).filter(([k])=>!k.startsWith('shadow ')).reduce((n,[k,a])=>n+a[1],0)]);
 console.log('COUNTS',id,...log);
}
fs.writeFileSync(dir+'places.json',JSON.stringify(data));
} finally { await close(); }
