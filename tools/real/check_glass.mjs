// Count people in the reflected pass and triangles in the whole frame, with the English sample running.
// REAL_PORT=5211 CHROME=/usr/bin/chromium node tools/real/check_glass.mjs [--phone] [threads]
import { open } from "./browser.mjs";
import { blind } from "./weigh.mjs";

const phone=process.argv.includes("--phone"), shop=process.argv.includes("threads");
const id=shop?"threads":"salon", port=process.env.REAL_PORT??5202;
const {page,close}=await open("about:blank",{ready:null});
try {
  await page.addInitScript(blind);
  await page.goto(`http://localhost:${port}/real-room.html?room=${id}&raw=1${phone?"&tier=phone":""}`);
  await page.waitForFunction(()=>window.S,null,{timeout:180000});
  await page.evaluate(async()=>{ await S.hero("woman"); await S.guests(); });
  const result=await page.evaluate(({shop,phone})=>{
    const r=S.renderer, draw=r.renderBufferDirect, views=[];
    let reflected;
    r.domElement.toDataURL=()=>"";
    r.renderBufferDirect=function(camera,scene,g,m,o,...args){
      const ret=draw.call(this,camera,scene,g,m,o,...args);
      // The reflected camera is outside the wall. Count only guests whose
      // material actually lets pixels through, even at the handover to far.
      if(camera.isPerspectiveCamera && camera!==S.cam && (shop?camera.position.x>8:camera.position.z< -5)) {
        const name=o.parent?.name??"", cover=r.properties.get(m).uniforms?.uHere?.value;
        if(name.startsWith("folk-") && cover> -1) reflected.add(name);
        if(o.parent===S.me.root) reflected.add("learner");
      }
      return ret;
    };
    const check=(at,rot,yaw=rot,portrait=false)=>{
      reflected=new Set();
      const [w,h]=portrait?[430,932]:phone?[640,360]:[896,504];
      const {tris}=S.shot({at,rot,yaw,w,h});
      views.push({at,yaw,portrait,tris,people:[...reflected]});
    };
    if(shop) {
      check([0,4.4],Math.PI);
      check([6,-.85],1.57,1.73);
      check([6.7,-1.15],1.57,1.45);
    } else {
      check([0,3.4],Math.PI);
      check([-2.85,-3.69],3.14,3.36);
      check([1.13,-3.69],3.14,3.36);
      check([-1.85,.45],3.14,3.54);
      if(phone) check([-2.85,-3.69],3.14,3.36,true);
    }
    return views;
  },{shop,phone});
  console.log(id,phone?"phone":"computer",JSON.stringify(result));
  if(!result[1].people.includes("learner") || !result[2].people.includes("learner")) throw Error("Missing learner in the glass");
  if(!shop && !["folk-lucy","folk-mark"].every(n=>result[0].people.includes(n))) throw Error("Missing pair at the right chair");
  if(result.some(v=>v.portrait && !v.people.includes("learner"))) throw Error("Missing learner in portrait");
  if(result.some(v=>v.tris>(phone?515000:1600000))) throw Error("Over the frame budget");
} finally { await close(); }
