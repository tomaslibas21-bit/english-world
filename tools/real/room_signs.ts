// What crosses the lettering on the way in to the market and El Muelle?
// npx tsx tools/real/room_signs.ts  (rays to the type area of each sign, fixed scenery only)
import { Box3, Plane, Ray, Vector3 } from "three";
import { RoomSet, fill, type RoomSpec } from "../../src/game/real/rooms/set";
import { market } from "../../src/game/real/rooms/market";
import { pier } from "../../src/game/real/rooms/pier";
import plans from "../../src/game/real/rooms/plans.json";

function signs(spec: RoomSpec, names: [string, number][]) {
  const { w, d, spawn } = plans[spec.id as keyof typeof plans], room = new RoomSet(spec, w, d);
  fill(spec, room);
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), hit = new Vector3(), ray = new Ray();
  const high = room.k.pieces.filter(p => !p.o.gone && p.pos.some((y, i) => i % 3 === 1 && y > 1.65));
  const bounds = high.map(p => ({ p, bounds: new Box3().setFromArray(p.pos) }));
  for (const [name, width] of names) {
    const face = high.find(p => p.mat.startsWith("pic") && Math.abs(p.w - width) < 0.001 && p.pos[1] > 2.5 && p.nor[2] > 0);
    if (!face) throw Error("missing sign " + name);
    const origin = new Vector3().fromArray(face.pos), u = new Vector3().fromArray(face.pos, 3).sub(origin), v = new Vector3().fromArray(face.pos, 6).sub(origin);
    // Three places along the doorway and a point behind the right shoulder.
    for (const [x, y0, z] of [[-1, 1.65, spawn.z], [0, 1.65, spawn.z], [1, 1.65, spawn.z], [0.52, 1.86, spawn.z + 2.7]]) {
      ray.origin.set(x, y0, z);
      const box = new Box3().setFromArray(face.pos).expandByPoint(ray.origin);
      const obstacles = bounds.filter(o => o.p !== face && box.intersectsBox(o.bounds));
      let hidden = 0;
      const by = new Set<string>();
      const margin = name === "Mercado" ? 0.04 : 0.08;
      for (let i = 0; i <= 30; i++) for (const y of [0.35, 0.5, 0.65]) {
        ray.direction.copy(origin).addScaledVector(u, margin + i * (1 - 2 * margin) / 30).addScaledVector(v, y).sub(ray.origin);
        const length = ray.direction.length() - 0.001;
        ray.direction.normalize();
        find: for (const { p: { mat, pos, idx }, bounds } of obstacles) if (ray.intersectsBox(bounds)) for (let j = 0; j < idx.length; j += 3) {
          a.fromArray(pos, idx[j] * 3); b.fromArray(pos, idx[j + 1] * 3); c.fromArray(pos, idx[j + 2] * 3);
          if (ray.intersectTriangle(a, b, c, true, hit) && hit.distanceTo(ray.origin) < length) {
            by.add(mat); hidden++; break find;
          }
        }
      }
      console.log(name, x, hidden, "of 93 covered", ...by);
      if (hidden && (name !== "Mercado" || x >= 0)) process.exitCode = 1;
    }
  }
  if (spec === pier) {
    // At arm's length the cards are just behind a sloping pane. Test both the tips and the bend of each feeler.
    const glass = room.k.pieces.find(p => p.mat === "pane" && p.pos[2] > 4 && Math.abs(p.w - 3.2) < 0.001);
    if (!glass) throw Error("missing ice glass");
    const plane = new Plane().setFromCoplanarPoints(a.fromArray(glass.pos), b.fromArray(glass.pos, 3), c.fromArray(glass.pos, 6));
    let gap = Infinity;
    for (const { mat, pos } of room.k.pieces) if (mat === "caparazon" && pos[2] > 3.5) {
      for (let i = 0; i < pos.length; i += 3) gap = Math.min(gap, -plane.distanceToPoint(a.fromArray(pos, i)));
    }
    console.log("shellfish inside the glass (mm)", Math.round(gap * 1000));
    if (!(gap >= 0 && gap < Infinity)) process.exitCode = 1;
  }
}
signs(market, [["Chiles", 1.83], ["Licha", 2.02], ["Jugos", 2.52], ["Mercado", 4.65]]);
signs(pier, [["El Muelle", 2.3]]);
