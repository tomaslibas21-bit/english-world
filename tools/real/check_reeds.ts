// The airport's planting beside the walking camera must stay below the learner's eyes, even with seed heads.
// EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/check_reeds.ts
import { airport } from "../../src/editions/en/game/real/rooms/airport";
import { RoomSet, fill } from "../../src/game/real/rooms/set";
import plans from "../../src/game/real/rooms/plans.json";

const { w, d } = plans.airport, room = new RoomSet(airport, w, d);
fill(airport, room);
const beds: [string, number, number, number, number][] = [
  ["entrance", 1.75, 7.55, 1.18, 1.18], ["divider", 1, 3, 0.32, 3.01],
  ["arrivals", -12.6, 6.6, 2.1, 0.64], ["departures", 14.6, 7.6, 2.1, 0.64],
];
for (const [bed, x, z, rx, rz] of beds) {
  // Blades and seed heads, by where they start. Phones keep a subset of the same stems.
  const plants = room.k.pieces.filter(({ mat, pos, o }) => !o.gone && (mat === "linen" || mat === "leafy2")
    && Math.abs(pos[0] - x) < rx && Math.abs(pos[2] - z) < rz && pos[1] > 0.39 && pos[1] < 2.2);
  for (const phone of [false, true]) {
    let high = 0;
    for (const p of plants) if (!phone || !p.o.pc) for (let i = 1; i < p.pos.length; i += 3) high = Math.max(high, p.pos[i]);
    console.log(bed, phone ? "phone" : "computer", high.toFixed(3), "m");
    if (!high || high >= 1.65) process.exitCode = 1;
  }
}
