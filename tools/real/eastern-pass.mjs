// A pass for scenery on a CPU renderer. Draw once per view after the windows load.
// REAL_PORT=5212 CHROME=/usr/bin/chromium node tools/real/eastern-pass.mjs DIR CAMS.json [--phone]
import fs from "node:fs";
import { open, save } from "./browser.mjs";
const [dir,file]=process.argv.slice(2), phone=process.argv.includes("--phone");
const cams=JSON.parse(fs.readFileSync(file,"utf8"));
fs.mkdirSync(dir,{recursive:true});
const {page,close}=await open(`http://localhost:${process.env.REAL_PORT}/real-sample.html?who=none&folk=1${phone?"&tier=phone&thrift=1":""}`,{wait:1100000});
try {
  console.log("ready",await page.evaluate(()=>S.ms));
  for (const [name,view] of Object.entries(cams)) {
    const shot=await page.evaluate(async ([[eye,aim,fov],phone])=>{
      await S.windows(eye);
      return S.shot(eye,aim,fov,phone?640:960,phone?360:540,{film:!phone,run:3.7,settle:1});
    },[view,phone]);
    save(`${dir}/${name}.jpg`,shot.url);
    console.log(name,shot.tris,"triangles",shot.calls,"calls",new Date().toISOString());
  }
} finally { await close(); }
