// Take short steps from the road to every entrance. Doorways, steps and porches all count.
// Run from the repository with node --import tsx tools/real/maple/doors.ts.
import { readFileSync } from "node:fs";
import { lot } from "../../../src/editions/en/game/real/town/plan";
import { Ways } from "../../../src/game/real/town/ways";

const file = new URL("../../../src/editions/en/game/real/town/ways.json", import.meta.url);
const map = new Ways(JSON.parse(readFileSync(file, "utf8")));
function approach(name: string, x0: number, z0: number, x1: number, z1: number) {
  const n = Math.ceil(Math.hypot(x1-x0,z1-z0)/.05);
  let floor = map.floor(x0,z0), room = 1, step = 0;
  for (let i=0; i<=n; i++) {
    const x = x0+(x1-x0)*i/n, z = z0+(z1-z0)*i/n, y = map.floor(x,z);
    if (y===null || floor===null) throw Error(`No floor on the way to ${name} at ${x}, ${z}`);
    const space = map.room(x,z,y,.3);
    step = Math.max(step,Math.abs(y-floor));
    floor = y;
    room = Math.min(room,space);
    if (space<.26 || step>.3) throw Error(`Blocked approach to ${name} at ${x}, ${z} with room ${space} and step ${step}`);
  }
  console.log(`${name.padEnd(12)} width clear on axis ${(room*2).toFixed(2)} m, largest step ${step.toFixed(2)} m`);
}

for (const name of ["hotel","visitor","museum","pharmacy","cafe","trattoria","threads","salon","bank","post","office","police"]) {
  const b = lot(name), s = b.face === "s" ? 1 : -1;
  const x = b.x + s * (b.door - b.w/2), z = b.z + s * (b.d/2 - (name==="hotel"?3.2:0));
  approach(name,x,-8,x,z+s*.51);
}
// The way out between the rocking chair and the flower tubs, also walked in walk_town.ts.
approach("porch exit",-51.4,-15.3,-51.6,-13.2);
// The walk up the bandstand steps and across the speed hump by the newsstand.
approach("bandstand",30,-23.6,30,-30);
approach("Main Street",44,-8,48,-8);
