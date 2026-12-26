// Soft plants do not stop a walker. Check the full width of Sproutly’s door across the lawn too.
// EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/sproutly.ts
import { readFileSync } from "node:fs";
import { lot } from "../../../src/editions/en/game/real/town/plan";
import { planting } from "../../../src/editions/en/game/real/plants";
import { Ways } from "../../../src/game/real/town/ways";

const b = lot("sproutly"), front = b.x - b.w/2, z = b.z - b.d/2 + b.door;
const map = new Ways(JSON.parse(readFileSync(new URL("../../../src/editions/en/game/real/town/ways.json", import.meta.url), "utf8")));
// The remaining barrel is solid. There must be room to stand where its twin used to be.
if (map.room(front-.75,z-2.4,.15,.3)<.3 || map.room(front-.75,z+2.4,.15,.3)>=.3)
  throw Error("The barrel and the walk map disagree. Rebuild the English map.");
for (const dz of [-1,0,1]) {
  for (let i=0; i<190; i++) {
    const x = front-10+i*.05, y = map.floor(x,z+dz);
    if (y===null || map.room(x,z+dz,y,.3)<.3) throw Error(`Blocked at ${x}, ${z+dz}`);
  }
}
for (const tier of ["phone","pc"] as const) {
  const plants = planting(tier, {on:()=>true, out:()=>false});
  const crowd = plants.kinds.flatMap(([kind,group])=>group.places
    .filter(({p:[x,,v]})=>x>front-10 && x<front && Math.abs(z-v)<1.5)
    .map(({p})=>[kind,...p]));
  console.log(tier, crowd.length, "roots in the approach");
  if (crowd.length) process.exitCode = 1;
  const shrub = plants.kinds.find(([kind])=>kind==="harbor-hydrangea")![1].places
    .find(({p:[x,,v]})=>x>front-10 && x<front && v<z-1.5 && v>z-5);
  if (!shrub || !plants.beds.some(([x,v,a,b,q])=>{
    const dx = shrub.p[0]-x, dz = shrub.p[2]-v;
    return Math.hypot((dx*Math.cos(q)-dz*Math.sin(q))/a,(dx*Math.sin(q)+dz*Math.cos(q))/b)<.9;
  })) throw Error("The hydrangea needs a bed beside the rack");
}
