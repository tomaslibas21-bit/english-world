// Can a learner see both words under the canopy on the walk from the road?
// EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/airport.ts
import { Ray, Vector3 } from "three";
import { Kit } from "../../../src/game/real/kit";
import { SIGNS, at } from "../../../src/game/real/town/parts";
import { lot } from "../../../src/editions/en/game/real/town/plan";
import { terminal } from "../../../src/editions/en/game/real/maple/s3-terminal";

const k = new Kit(), b = lot("terminal");
at(k, b, () => terminal(k, b));
const triangles: Vector3[][] = [];
for (const { pos, idx } of k.pieces) {
  // Only the canopy and its supports, in front of the two signs.
  if (!pos.some((x,i) => i%3 === 0 && x < b.x - b.w/2 - .3)) continue;
  const vertex = (i: number) => new Vector3().fromArray(pos, idx[i]*3);
  for (let i = 0; i < idx.length; i += 3) triangles.push([vertex(i), vertex(i+1), vertex(i+2)]);
}
const ray = new Ray(), hit = new Vector3();
function blocked(eye: Vector3, target: Vector3) {
  ray.origin.copy(eye);
  ray.direction.subVectors(target, eye).normalize();
  return triangles.some(([a,b,c]) => ray.intersectTriangle(a, b, c, false, hit) && hit.x < target.x);
}

for (const name of ["Arrivals", "Departures"]) {
  const { p: [x,y,z], w, h } = SIGNS.find(s => s.text === name)!;
  let hidden = 0, total = 0;
  // Check a grid across the lettering from the middle of the road and the taxi side.
  for (const start of [-3.85, -8]) for (const height of [1.65, 2.2]) for (let i = 0; i <= 12; i++) {
    const eye = new Vector3(119 + i, height, start);
    for (const dy of [-.3, 0, .3]) for (let j = -4; j <= 4; j++) {
      if (blocked(eye, new Vector3(x, y + h*dy, z + w*j/10))) hidden++;
      total++;
    }
  }
  console.log(`${name} – ${hidden} of ${total} sightlines cut by the canopy`);
  if (hidden) process.exitCode = 1;
}
