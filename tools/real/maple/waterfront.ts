// Check the public approaches and the cost of the English waterfront before baking the beach.
// EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/waterfront.ts
import { readFileSync } from "node:fs";
import { Kit } from "../../../src/game/real/kit";
import { buildBeach } from "../../../src/game/real/town/beach";
import { lighthouse } from "../../../src/game/real/town/faro";
import { Ways } from "../../../src/game/real/town/ways";
import { buildBeach as english } from "../../../src/editions/en/game/real/town/beach";

if (buildBeach !== english) throw Error("Run with the English edition hook");
const map = new Ways(JSON.parse(readFileSync(new URL("../../../src/editions/en/game/real/town/ways.json", import.meta.url), "utf8")));
function approach(name: string, x: number, z: number, x1: number, z1: number) {
  const count = Math.ceil(Math.hypot(x1-x,z1-z)/.05);
  let clearance = 1, step = 0, last = map.floor(x,z);
  for (let i=0; i<=count; i++) {
    const u=x+(x1-x)*i/count, v=z+(z1-z)*i/count, y=map.floor(u,v);
    if (y===null || last===null) throw Error(`No floor at ${u}, ${v}`);
    clearance=Math.min(clearance,map.room(u,v,y,.3));
    step=Math.max(step,Math.abs(y-last));
    last=y;
  }
  console.log(name, "clear radius", clearance.toFixed(2), "largest step", step.toFixed(2));
  if (clearance<.26 || step>.3) throw Error("Blocked approach to "+name);
}
approach("The Pier",-30,-59,-30,-74.45);
approach("Lemonade",-14,-59,-14,-62.45);
approach("Lookout",94,-71,96.2,-69.43);
approach("Lifeguard",47,-71.5,47,-70.1);

function check(name: string, make: (k: Kit)=>void, phoneLimit: number, pcLimit: number) {
  const k=new Kit();
  make(k);
  let phone=0, pc=0;
  for (const p of k.pieces) {
    if (p.o.gone) continue;
    if (!p.pos.every(Number.isFinite) || !p.nor.every(Number.isFinite)) throw Error(name+" has a non-finite "+p.mat+" piece");
    pc += p.idx.length/3;
    if (!p.o.pc) phone += p.idx.length/3;
  }
  console.log(name, "triangles before culling", phone, pc);
  if (phone>phoneLimit || pc>pcLimit) throw Error(name+" exceeds its original triangle count");
}
check("Wharf, walk and beach",buildBeach,135690,179830);
check("Lighthouse",lighthouse,40522,43126);
