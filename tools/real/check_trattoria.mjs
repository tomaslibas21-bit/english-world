// The two indoor palms in La Cocina de Lucía must fit before and after the leaves bend.
// VITE_EDITION=es node --import tsx --import ./tools/edition-hook.mjs tools/real/check_trattoria.mjs
import assert from "node:assert/strict";
import { RoomSet, fill } from "../../src/game/real/rooms/set.ts";
import { trattoria } from "../../src/game/real/rooms/trattoria.ts";
import plans from "../../src/game/real/rooms/plans.json" with { type: "json" };

const { w, d } = plans.trattoria;
let hits = 0;
for (const phone of [true, false]) {
  const room = new RoomSet(trattoria, w, d);
  fill(trattoria, room);
  room.k.pack(trattoria.size ?? 1024);
  function check(phase) {
    // The small pots in the front window sit out on the sill.
    const leaves = room.k.pieces.filter(p => p.mat === "leafy2" && !p.o.gone && !(phone && p.o.pc)
      && p.pos[0] < -6 && p.pos[2] < d / 2 - 0.3);
    assert.ok(leaves.some(p => p.pos[2] < -5) && leaves.some(p => p.pos[2] > 4));
    let cut = 0;
    for (const { pos } of leaves) {
      for (let i = 0; i < pos.length; i += 3) {
        if (pos[i] < -w / 2 || Math.abs(pos[i + 2]) > d / 2) { cut++; break; }
      }
    }
    console.log(phone ? "phone" : "computer", phase, cut, "of", leaves.length, "leaf pieces beyond the walls");
    hits += cut;
  }
  check("packed");
  for (const _ of room.detail(phone)) { /* finish the detail pass */ }
  check("in play");
}
assert.equal(hits, 0);
