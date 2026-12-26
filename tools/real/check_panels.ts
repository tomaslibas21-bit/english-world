// Find upright rectangles sharing a plane and fighting over the same pixels. Check large joins and even small printed labels.
// npx tsx tools/real/check_panels.ts threads salon bank post-office pharmacy
import { ROOMS } from "../../src/game/real/rooms";
import plans from "../../src/game/real/rooms/plans.json";
import { fill, RoomSet } from "../../src/game/real/rooms/set";

interface Panel { a: number; b: number; low: number; high: number; mat: string }
for (const id of process.argv.slice(2)) {
  const spec = await ROOMS[id](), plan = plans[id as keyof typeof plans], R = new RoomSet(spec, plan.w, plan.d);
  fill(spec, R);
  const planes = new Map<string, Panel[]>();
  let count = 0;
  for (const p of R.k.pieces) {
    // Opaque rectangles parallel to a wall. Skip the backs against the masonry and lettering cut out of transparent sheets.
    if (p.o.gone || p.pos.length !== 12 || /^(pane|glow|view|pic-lit|hood)/.test(p.mat)) continue;
    const axis = Math.abs(p.nor[0]) > 0.99999 ? 0 : 2, across = 2 - axis, depth = p.pos[axis], sign = Math.sign(p.nor[axis]);
    if (depth * sign > (axis ? R.d : R.w) / 2 - 0.04 || p.pos.some((v, i) => i % 3 === axis && Math.abs(v - depth) > 1e-6)) continue;
    const values = (j: number) => [0, 3, 6, 9].map(i => Math.round(p.pos[i + j] * 100000) / 100000);
    const x = values(across), y = values(1);
    if (new Set(x).size !== 2 || new Set(y).size !== 2) continue;
    const a = Math.min(...x), b = Math.max(...x), low = Math.min(...y), high = Math.max(...y);
    const key = [axis, sign, Math.round(depth * 100000)].join("/"), group = planes.get(key) ?? [];
    for (const q of group) {
      const l = Math.max(a, q.a), r = Math.min(b, q.b), t = Math.min(high, q.high), u = Math.max(low, q.low);
      if (l >= r || u >= t) continue;
      const area = (r - l) * (t - u) * 10000;
      if (area < (p.mat === "pic" && q.mat === "pic" ? 0.25 : 200)) continue;
      const at = [depth, (t + u) / 2, depth]; at[across] = (l + r) / 2;
      console.log(id, p.mat, q.mat, area.toFixed(2), "cm² at", at.map(v => v.toFixed(3)).join(", "));
      count++;
    }
    group.push({ a, b, low, high, mat: p.mat }); planes.set(key, group);
  }
  console.log(id, count, "joins to inspect");
}
