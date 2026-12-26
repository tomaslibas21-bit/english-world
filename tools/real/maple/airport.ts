// Can a learner read the airport and taxi signs past the lamps and canopy posts?
// EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/airport.ts
import { Ray, Vector3 } from "three";
import { Kit } from "../../../src/game/real/kit";
import { SIGNS, at, lamp } from "../../../src/game/real/town/parts";
import { LAMPS, lot } from "../../../src/editions/en/game/real/town/plan";
import { terminal } from "../../../src/editions/en/game/real/maple/s3-terminal";
import { buildAirport } from "../../../src/editions/en/game/real/street";
import { along } from "../../../src/editions/en/game/real/town/east";

const k = new Kit(), b = lot("terminal");
at(k, b, () => terminal(k, b));
buildAirport(k);
for (const [x,z] of LAMPS) if (x > 120 && z > -5 && z < 5) lamp(k,x,z);
const triangles: Vector3[][] = [];
for (const { pos, idx } of k.pieces) {
  // Skip the terminal wall behind the signs.
  if (!pos.some((x,i) => i%3 === 0 && x < b.x - b.w/2 - .3)) continue;
  const vertex = (i: number) => new Vector3().fromArray(pos, idx[i]*3);
  for (let i = 0; i < idx.length; i += 3) triangles.push([vertex(i), vertex(i+1), vertex(i+2)]);
}
const ray = new Ray(), hit = new Vector3();
function blocked(eye: Vector3, target: Vector3) {
  ray.origin.copy(eye);
  ray.direction.subVectors(target, eye).normalize();
  return triangles.some(([a,b,c]) => ray.intersectTriangle(a, b, c, false, hit) && eye.distanceToSquared(hit) < eye.distanceToSquared(target));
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

// Use the actual lettering on the two faces, from beside the driver, across the lane and at the exit.
along({ east: new Kit(), west: new Kit(), centre: new Kit(), beach: new Kit(), south: new Kit() });
const taxi = SIGNS.filter(s => s.text === "Taxi").sort((a,b) => a.p[0] - b.p[0]);
if (taxi.length !== 2) throw Error("Expected both faces of the Taxi sign");
for (const [x,y,z] of [[122.35,1.65,-1.3], [116.5,2.2,-7.4], [121.9,1.65,-1.2], [132.2,1.65,-7.5]]) {
  const eye = new Vector3(x,y,z), face = taxi[x < taxi[0].p[0] ? 0 : 1];
  let hidden = 0;
  for (let j = -50; j <= 50; j++) {
    const target = new Vector3(...face.p);
    target.z += face.w*j/100;
    if (blocked(eye, target)) hidden++;
  }
  console.log(`Taxi from ${x}, ${z} – ${hidden} of 101 sightlines cut`);
  if (hidden) process.exitCode = 1;
}
