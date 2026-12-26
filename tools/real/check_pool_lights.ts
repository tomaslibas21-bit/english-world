// The lights on the balls and cloth must sit under the three shades in this edition's room.
// EDITION=es node --import tsx --import ./tools/edition-hook.mjs tools/real/check_pool_lights.ts  (also en)
import { EDITION } from "../../src/edition";
import { makeShade } from "../../src/game/real/games/billiards-things";
import { billiards } from "../../src/game/real/rooms/billiards";
import { fill, RoomSet } from "../../src/game/real/rooms/set";
import plans from "../../src/game/real/rooms/plans.json";

const { w, d } = plans["pool-hall"], room = new RoomSet(billiards, w, d);
fill(billiards, room);
for (const tier of ["pc", "phone"] as const) {
  const lamps = makeShade(tier).uLamp.value;
  const gaps = lamps.map(l => Math.min(...room.lamps.map(({ p }) => Math.hypot(l.x - p[0], l.y - p[1], l.z - p[2]))));
  console.log(EDITION.id, tier, "distance to room lamps in mm", gaps.map(d => Math.round(d * 1000)));
  if (gaps.length !== 3 || gaps.some(d => d > 0.001)) process.exitCode = 1;
}
