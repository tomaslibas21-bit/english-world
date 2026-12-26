// Report inside-out closed room grids, including props with a hole such as the gym tyre.
// npx tsx tools/real/check_closed.ts gym pool-hall apartments dans-house sunny-cup
import { Vector3 } from "three";
import { thinner, type Piece } from "../../src/game/real/kit";
import { ROOMS } from "../../src/game/real/rooms";
import plans from "../../src/game/real/rooms/plans.json";
import { fill, RoomSet } from "../../src/game/real/rooms/set";

function insideOut({ pos, wide: n, idx }: Piece) {
  if (!n || n < 4) return false;
  const rows = pos.length / (3 * n), last = (rows - 1) * n;
  const same = (i: number, j: number) => [0, 1, 2].every((k) => Math.abs(pos[3 * i + k] - pos[3 * j + k]) < 0.00002);
  // A seam round each row. Across rows either another seam or two closed ends.
  for (let i = 0; i <= last; i += n) if (!same(i, i + n - 1)) return false;
  let seam = true, caps = true;
  for (let i = 0; i < n; i++) {
    seam &&= same(i, last + i);
    caps &&= same(i, 0) && same(last + i, last);
  }
  if (!seam && !caps) return false;
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  let volume = 0;
  for (let i = 0; i < idx.length; i += 3) {
    a.fromArray(pos, idx[i] * 3);
    b.fromArray(pos, idx[i + 1] * 3);
    c.fromArray(pos, idx[i + 2] * 3);
    volume += a.dot(b.cross(c)) / 6;
  }
  return volume < -1e-6;
}

async function check(id: string) {
  const spec = await ROOMS[id](), { w, d } = plans[id as keyof typeof plans], room = new RoomSet(spec, w, d);
  fill(spec, room);
  for (const phone of [false, true]) {
    const pieces = room.k.pieces.filter((p) => !p.o.gone && !(phone && p.o.pc)).map((p) => phone ? thinner(p) : p);
    const bad = pieces.filter(insideOut);
    console.log(id, phone ? "phone" : "computer", pieces.reduce((n, p) => n + p.idx.length / 3, 0), "triangles,", bad.length, "inside out");
    for (const p of bad) console.log(p.mat, p.pos.slice(0, 3));
    if (bad.length) process.exitCode = 1;
  }
}
async function main() {
  for (const id of process.argv.slice(2)) await check(id);
}
void main();
