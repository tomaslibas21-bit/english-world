// Check the hotel lounge tables and the back of the easel as seen from the door.
// VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/check_hotel.ts
import { Ray, Vector3 } from "three";
import { hotel } from "../../src/game/real/rooms/hotel";
import { fill, RoomSet } from "../../src/game/real/rooms/set";
import plans from "../../src/game/real/rooms/plans.json";

const room = new RoomSet(hotel, plans.hotel.w, plans.hotel.d);
fill(hotel, room);
const pieces = [...room.k.pieces, ...room.k.loose.map(({ p }) => p)].filter(p => !p.o.gone && p.mat !== "pane-years");
function through(origin: Vector3, direction: Vector3, depth: number) {
  const ray = new Ray(origin, direction), a = new Vector3(), b = new Vector3(), c = new Vector3(), at = new Vector3();
  const hits = new Set<string>();
  for (const { mat, pos, idx } of pieces) {
    for (let i = 0; i < idx.length; i += 3) {
      a.fromArray(pos, idx[i] * 3); b.fromArray(pos, idx[i + 1] * 3); c.fromArray(pos, idx[i + 2] * 3);
      if (ray.intersectTriangle(a, b, c, mat !== "linen", at) && at.distanceTo(origin) < depth) hits.add(mat);
    }
  }
  return [...hits].sort().join(" ");
}

for (const [x, z] of [[-4.79, 2.31], [-4.65, 2.33], [-4.71, 2.18], [7.62, 2.78]]) {
  const hits = through(new Vector3(x, 0.54, z), new Vector3(0, -1, 0), 0.159);
  console.log(x, z, hits);
  if (hits !== (x < 0 ? "gloss oak" : "tule")) process.exitCode = 1;
}
const back = through(new Vector3(2.75, 1, 7), new Vector3(0, 0, -1), 0.69);
console.log("easel", back || "see through");
if (back !== "oak") process.exitCode = 1;
