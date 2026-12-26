// Check the labels players see on the shelves and the phone cost after the room chooses its curves.
// EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/market_shelves.ts
import { aisles } from "../../../src/editions/en/game/real/maple/r-market-shelves";
import { market } from "../../../src/editions/en/game/real/rooms/market";
import { thinner } from "../../../src/game/real/kit";
import plans from "../../../src/game/real/rooms/plans.json";
import { fill, RoomSet } from "../../../src/game/real/rooms/set";
import { atOnce } from "../../../src/game/real/turns";

const { w, d } = plans.market;
const shelves = new RoomSet(market, w, d);
aisles(shelves);
const printed = shelves.k.pieces.filter(p => p.o.pic && !p.o.gone);
const missing = printed.filter(p => p.o.pc).length;
console.log(`${missing} of ${printed.length} printed faces missing on phones`);

const room = new RoomSet(market, w, d);
fill(market, room);
const k = room.k;
k.pack(market.size);
if (room.detail) atOnce(room.detail(true));
let triangles = 0;
for (const p of [...k.pieces, ...k.loose.map(q => q.p)]) {
  if (!p.o.gone && !p.o.pc) triangles += thinner(p).idx.length / 3;
}
console.log(`${triangles} phone triangles before people and shadows`);
if (!printed.length || missing || triangles > 262582) process.exitCode = 1;
