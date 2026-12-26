// Match the people built behind each Maple Harbor door to those the learner can speak to.
// VITE_EDITION=en npx tsx --import ./tools/edition-hook.mjs tools/real/maple/door_people.ts
import { rooms } from "../walk_rooms";
import { PLANS } from "../../../src/game/real/rooms/room";

let doors = 0, speakers = 0;
for await (const { id, plan } of rooms()) {
  const built = PLANS[id].npcs;
  for (const p of plan.npcs) {
    const n = built.find(q => q.npc === p.npc);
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
