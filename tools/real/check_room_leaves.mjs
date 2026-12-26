// Check the restaurant palms and till plant and the visitor center fern against their walls, before and after the detail pass.
// VITE_EDITION=es node --import tsx --import ./tools/edition-hook.mjs tools/real/check_room_leaves.mjs  (also en)
import assert from "node:assert/strict";
import { RoomSet, fill } from "../../src/game/real/rooms/set.ts";
import { ROOMS } from "../../src/game/real/rooms/index.ts";
import plans from "../../src/game/real/rooms/plans.json" with { type: "json" };

let hits = 0;
for (const id of ["trattoria", "visitor-center"]) {
  const { w, d } = plans[id], spec = await ROOMS[id]();
  for (const phone of [true, false]) {
    const room = new RoomSet(spec, w, d);
    fill(spec, room);
    room.k.pack(spec.size ?? 1024);
    function check(phase) {
      // Skip the yard and the pots on the open window sills.
      const leaves = room.k.pieces.filter(p => {
        if (p.mat !== "leafy2" || p.o.gone || (phone && p.o.pc)) return false;
        const [x, , z] = p.pos;
        return id === "visitor-center" ? z < -5 && Math.abs(x - .95) < .8
          : (x < -6 && z < d / 2 - .3) || (x > 8 && Math.abs(z - .6) < .8);
      });
      assert.ok(leaves.length > 0);
      let cut = 0;
      for (const { pos } of leaves) {
        for (let i = 0; i < pos.length; i += 3) {
          if (Math.abs(pos[i]) > w / 2 || Math.abs(pos[i + 2]) > d / 2) { cut++; break; }
        }
      }
      console.log(id, phone ? "phone" : "computer", phase, cut, "of", leaves.length, "leaf pieces beyond the walls");
      hits += cut;
    }
    check("packed");
    if (room.detail) for (const _ of room.detail(phone)) { /* finish the detail pass */ }
    check("in play");
  }
}
assert.equal(hits, 0);
