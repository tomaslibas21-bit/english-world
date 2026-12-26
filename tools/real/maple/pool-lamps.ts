// Compare the Corner Pocket fixture with the three highlights the game draws on each ball.
// EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/pool-lamps.ts
import assert from "node:assert/strict";
import { billiards } from "../../../src/editions/en/game/real/rooms/billiards";
import { LAMPS } from "../../../src/game/real/games/billiards-things";
import plans from "../../../src/game/real/rooms/plans.json";
import { fill, RoomSet } from "../../../src/game/real/rooms/set";

const { w, d } = plans["pool-hall"], room = new RoomSet(billiards, w, d);
fill(billiards, room);
const above = room.lamps.filter(({ p: [x, , z] }) => Math.abs(x) < 1 && Math.abs(z) < 1);
assert.equal(above.length, LAMPS.length);
for (const bulb of LAMPS) {
  const miss = Math.min(...above.map(({ p: [x, y, z] }) => Math.hypot(x - bulb.x, y - bulb.y, z - bulb.z)));
  assert(miss < .001, `Reflection at ${bulb.toArray()} misses the nearest light by ${miss} m`);
}
console.log("Table lamps match ball reflections", above.map(l => l.p));
