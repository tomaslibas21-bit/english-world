// Both library laptops must have the keyboard between the seated reader and the screen.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/check_library_laptops.ts
import { library } from "../../src/game/real/rooms/biblioteca";
import { RoomSet, fill } from "../../src/game/real/rooms/set";
import plans from "../../src/game/real/rooms/plans.json";

const r = new RoomSet(library, plans.library.w, plans.library.d);
fill(library, r);
const parts = [...r.k.pieces, ...r.k.loose.map(({ p }) => p)].filter(p => !p.o.gone);
for (const who of ["pili", "luis"]) {
  const seat = library.people!.find(s => s.who === who)!;
  const forward = Math.cos(seat.rot);
  const local = parts.filter(p => Math.abs(p.pos[0] - seat.x) < 0.2 && Math.abs(p.pos[2] - seat.z) < 0.85);
  const lid = local.find(p => (p.mat === "glow" || p.mat === "pic-lit") && Math.abs(p.nor[2]) > 0.9);
  const keys = local.find(p => Math.abs(p.w - 0.27) < 0.0001 && Math.abs(p.h - 0.1) < 0.0001 && p.nor[1] > 0.99);
  if (!lid || !keys) throw Error("Missing library laptop at " + who);
  const hinge = forward * (lid.pos[2] - seat.z);
  const farKey = Math.max(...keys.pos.filter((_, j) => j % 3 === 2).map(z => forward * (z - seat.z)));
  console.log(who, "far keys", farKey.toFixed(3), "screen", hinge.toFixed(3));
  if (forward * lid.nor[2] >= 0 || hinge <= farKey) process.exitCode = 1;
}
