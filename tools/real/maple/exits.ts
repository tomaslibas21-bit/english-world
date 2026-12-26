// The last row of town asphalt must meet the first row of the country roads.
// EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/exits.ts
import { roadShape } from "../../../src/game/real/far/ground";
import { IN, ROADS } from "../../../src/editions/en/game/real/far/plan";
import { ROAD_Y } from "../../../src/editions/en/game/real/town/ground";

for (const tier of ["pc","phone"] as const) {
  const mesh = roadShape(tier), p = mesh.getAttribute("position"), kind = mesh.getAttribute("aK");
  for (const { id, p: [[x,z]], w, walk } of ROADS) {
    if (x !== IN.x1 && z !== IN.z1) continue;
    let asphalt = 0, pavement = 0;
    for (let i=0; i<p.count; i++) {
      const dx = Math.abs(p.getX(i)-x), dz = Math.abs(p.getZ(i)-z);
      if (x === IN.x1 ? dx !== 0 : dz !== 0) continue;
      const offset = dx + dz, y = p.getY(i);
      if (kind.getX(i) === 0 && offset <= w/2) {
        if (Math.abs(y-ROAD_Y) > .00001) throw Error(`${tier} ${id} asphalt at ${y}`);
        asphalt++;
      }
      if (z === IN.z1 && walk && kind.getX(i) === 1 && Math.abs(offset-w/2-walk) < .001) {
        if (Math.abs(y-.1) > .00001) throw Error(`${tier} ${id} pavement at ${y}`);
        pavement++;
      }
    }
    if (!asphalt || (z === IN.z1 && walk && !pavement)) throw Error(`Missing exit ${id}`);
    console.log(tier, id, asphalt, "road vertices,", pavement, "pavement vertices checked");
  }
  mesh.dispose();
}
