// Check each Maple Harbor speaker, the route to them and the walk back from behind furniture.
// VITE_EDITION=en npx tsx --import ./tools/edition-hook.mjs tools/real/maple/door_people.ts
import { Vector3 } from "three";
import { rooms } from "../walk_rooms";
import { PLANS } from "../../../src/game/real/rooms/room";

import { RoomNav } from "../../../src/game/real/rooms/paths";
import { Colliders } from "../../../src/game/world/util";

const corners: Record<string, [number, number]> = {
  "sunny-cup": [1.25, 4.35], office: [-5.65, 5.05], "dans-house": [3.05, 4.45],
  "gas-station": [2.05, 3.65], "car-rental": [6.55, 3.65], apartments: [6.65, 3.45],
};
let doors = 0, speakers = 0;
for await (const { id, plan, R, spec } of rooms()) {
  const P = PLANS[id], built = P.npcs, col = new Colliders(), S = P.spawn;
  for (const [a, b, c, d] of [...P.boxes, ...R.solids]) col.addBox((+a + +c) / 2, (+b + +d) / 2, +c - +a, +d - +b);
  for (const [x, z, r] of P.rounds) col.addCircle(x, z, r);
  for (const p of plan.npcs) if (p.npc !== "emma") col.addCircle(p.x, p.z, 0.45);
  for (const p of spec.people ?? []) if (p.seat === undefined && !p.way && !p.lie) col.addBox(p.x, p.z, 0.4, 0.4);
  const foot = new Vector3(S.x, 0, S.z);
  col.resolve(foot, 0.38);
  if (Math.hypot(foot.x - S.x, foot.z - S.z) > 0.001) { console.error(id, "spawn overlap"); process.exitCode = 1; }
  const nav = new RoomNav(P.w, P.d, col), exit = (x: number, z: number) => nav.path(x, z, plan.exit.x, plan.exit.z - 0.6);
  if (!exit(S.x, S.z) || (corners[id] && !exit(...corners[id]))) { console.error(id, "no exit"); process.exitCode = 1; }
  for (const p of plan.npcs) {
    const n = built.find(q => q.npc === p.npc);
    const [x, z] = spec.stands?.[p.npc] ?? [p.ax ?? p.x, p.az ?? p.z];
    if (!nav.path(S.x, S.z, x, z)) { console.error(id, p.npc, "no route"); process.exitCode = 1; }
    if (!n || Math.hypot(n.x - p.x, n.z - p.z, n.rot - p.rot) > 0.001 || !!n.sit !== !!p.sit) {
      console.error(id, p.npc, n ? "wrong place" : "missing"); process.exitCode = 1;
    }
  }
  for (const n of built) if (!plan.npcs.some(p => p.npc === n.npc)) {
    console.error(id, n.npc, "extra"); process.exitCode = 1;
  }
  doors++; speakers += plan.npcs.length;
}
console.log(doors, "rooms,", speakers, "speakers");
