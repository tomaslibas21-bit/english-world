// Main Street at eye level. Use a single draw per stop and give a software renderer time to load the town.
// REAL_PORT=5211 CHROME=/usr/bin/chromium node tools/real/maple/main-street.mjs OUT [--phone] [hoops grass cover ...]
import fs from "node:fs";
import { open, save } from "../browser.mjs";
const cameras={
  hoops: [[-58,1.65,-11], [-60,0.72,-12.95], 60],
  stool: [[-29,1.65,-13.7], [-32.1,0.65,-14.9], 60],
  grass: [[-42,1.65,-14.2], [-44,0.3,-17], 60],
  cover: [[-21.75,1.65,-7.2], [-22,0.03,-6.2], 60],
  museum: [[-26,1.65,-11.6], [-26,2.7,-19], 60],
  visitor: [[-56,1.65,-8], [-56,2.1,-16], 60],
  kerb: [[-63.7,1.65,-12.9], [-59,0.7,-13.4], 60],
  rocker: [[-57.8,1.65,-13.15], [-59.2,1,-15], 60],
  map: [[-51.9,1.65,-11.6], [-53,1.5,-13], 60],
  lawn: [[-12,1.65,-14.4], [-9.6,0.4,-17.5], 60],
  door: [[-27,1.65,-16.3], [-26,1.55,-19], 60],
  market: [[-51.5,1.65,-50], [-52,2.2,-45.5], 60],
  cup: [[-58,1.65,-6.7], [-58,2.4,0.5], 60],
  lucia: [[-42,1.65,-7], [-41,2.2,0.5], 60],
  threads: [[-23,1.65,-7.8], [-24,2.65,0.5], 60],
  salon: [[-11,1.65,-6], [-10,2.2,0.5], 60],
  rack: [[-59.55,1.3,-13.1], [-60.6,0.68,-14.9], 60],
  mail: [[-28,1.65,-1.7], [-24,1.35,-6], 60],
  stool2: [[-38,1.65,-13.7], [-37.2,0.6,-14.6], 60],
  produce: [[-53.6,1.65,-47.5], [-55,0.78,-46], 60],
  aisle: [[-61.9,1.65,-48], [-58,1.3,-46], 60],
  grocer: [[-50.7,1.65,-47], [-52,1.35,-45.5], 60],
  coffee: [[-57,1.65,-1.6], [-59,1.35,0.4], 60],
  pie: [[-62,1.65,-2.4], [-60,1.1,0.5], 60],
  cups: [[-54,1.65,-1.6], [-56,1.55,0.4], 60],
  pizza: [[-39,1.65,-2], [-41,1.5,0.4], 60],
  pasta: [[-45,1.65,-1.65], [-44,1.3,0.4], 60],
  scooter: [[-33,1.65,-2], [-34.6,0.78,-2.25], 60],
  dress: [[-23,1.65,-1.4], [-24,1.5,0.4], 60],
  wool: [[-20,1.65,-1.8], [-21,1.35,0.45], 60],
  knit: [[-28,1.65,-1.5], [-27,1.35,0.4], 60],
  cut: [[-9,1.65,-1.55], [-10,1.5,0.4], 60],
  style: [[-13,1.65,-1.6], [-12,1.33,0.4], 60],
  snip: [[-6.1,1.65,-2], [-8,1.4,0.4], 60],
  bike: [[-54,1.65,-3.6], [-51.95,0.7,-2.45], 60],
  gingham: [[-38.4,1.65,-1.34], [-36.5,0.9,0.42], 60],
  bottle: [[-11.36,1.65,-0.68], [-11.93,1.15,0.84], 60],
  crate: [[-55,1.65,-47.47], [-54.9,0.46,-46.17], 60],
  hang: [[-27.3,1.65,-0.48], [-27.5,1.25,0.78], 60],
  bench: [[-38.52,1.65,-16.37], [-36,0.72,-18.3], 60],
  mapClose: [[-51.35,1.65,-13.7], [-50.25,1.56,-15.28], 60]
};
const [dir,...only]=process.argv.slice(2).filter(s=>s!=="--phone"), phone=process.argv.includes("--phone"), start=Date.now();
fs.mkdirSync(dir,{recursive:true});
const log=(...a)=>console.log(Math.round((Date.now()-start)/1000), ...a);
const {page,close}=await open("http://localhost:"+process.env.REAL_PORT+"/real-sample.html?who=none&folk=1"+(phone?"&tier=phone&thrift=1":""),{wait:1400000});
try {
  log("loaded");
  for (const [n, [p,a,f]] of Object.entries(cameras)) {
    if (only.length && !only.includes(n)) continue;
    const r=await page.evaluate(async ([p,a,f,phone])=>{
      await S.windows(p);
      const c=S.cam;
      c.position.set(...p); c.lookAt(...a); c.updateMatrixWorld(true);
      for (let i=0; i<3; i++){
        S.folk?.update(.05,c,null);
        await new Promise(resolve=>setTimeout(resolve,300));
      }
      return S.shot(p,a,f,phone?576:800,phone?324:450,{run:.45,film:!phone,settle:0});
    },[p,a,f,phone]);
    save(dir+"/"+n+".jpg",r.url); log(n,r.tris,"triangles",r.calls,"calls");
  }
} finally { await close(); }
