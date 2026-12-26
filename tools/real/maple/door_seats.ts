// Check conversation chairs and guests in Maple Harbor against the triangles under their hips, knees and shoes.
// VITE_EDITION=en npx tsx --import ./tools/edition-hook.mjs tools/real/maple/door_seats.ts [office,the-pier]
import { ROOMS } from "../../../src/game/real/rooms";
import { PLANS, buildRoom } from "../../../src/game/real/rooms/room";
import { guestsOf } from "../../../src/game/real/rooms/guests";
import places from "../../../src/game/real/folk/places.json";

const saved = places as Record<string, Record<string, { seat?: number }>>;
const only = process.argv[2]?.split(",");
for (const [id, open] of Object.entries(ROOMS)) {
  if (only && !only.includes(id)) continue;
  const spec = await open(), P = PLANS[id], R = buildRoom(spec);
  const seats = [
    ...(spec.people ?? guestsOf(id, P)).filter(s => s.seat !== undefined && !s.lie).map(s => ({ ...s, kind: "guest" })),
    ...P.npcs.filter(n => n.sit).map(n => ({ ...n, who: n.npc, kind: "speaker" })),
    ...Object.entries(spec.chairs ?? {}).map(([who, [x, z, rot, seat]]) => ({ who, x, z, rot, seat, kind: "learner" })),
  ];
  console.log(id, seats.length, "places");
  if (!seats.length) continue;
  const solids = R.k.pieces.filter(p => !p.o.gone && p.mat !== "hood").map(p => {
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
    for (let i = 0; i < p.pos.length; i += 3) {
      a = Math.min(a, p.pos[i]); c = Math.max(c, p.pos[i]); b = Math.min(b, p.pos[i+2]); d = Math.max(d, p.pos[i+2]);
    }
    return { p, a, b, c, d };
  });
  for (const { x, z, rot, seat, who, kind } of seats) {
    const near = solids.filter(o => o.a < x + 0.6 && o.c > x - 0.6 && o.b < z + 0.6 && o.d > z - 0.6);
    // Highest triangle in a vertical interval at chair-relative (across, ahead). All reported distances in mm.
    function top(u: number, v: number, lo: number, hi: number) {
      const X = x + u * Math.cos(rot) + v * Math.sin(rot), Z = z + v * Math.cos(rot) - u * Math.sin(rot);
      let h = -1;
      for (const { p, a, b, c, d } of near) {
        if (X < a || X > c || Z < b || Z > d) continue;
        const t = p.pos, I = p.idx;
        for (let i = 0; i < I.length; i += 3) {
          const A = I[i] * 3, B = I[i+1] * 3, C = I[i+2] * 3;
          const area = (m: number, n: number) => (t[m]-X)*(t[n+2]-Z) - (t[n]-X)*(t[m+2]-Z);
          const f = area(B,C), g = area(C,A), k = area(A,B);
          if (Math.abs(f+g+k) < 1e-9 || (Math.max(f,g,k) > 1e-8 && Math.min(f,g,k) < -1e-8)) continue;
          const y = (f*t[A+1] + g*t[B+1] + k*t[C+1]) / (f+g+k);
          if (y >= lo && y <= hi) h = Math.max(h, y);
        }
      }
      return Math.round(h * 1000);
    }
    const key = [who, x.toFixed(2), z.toFixed(2), rot.toFixed(2)].join(" ");
    const H = (kind === "guest" ? saved[id]?.[key]?.seat : undefined) ?? seat ?? 0.48;
    const offsets = [-0.09, 0, 0.09], sides = [-0.11, 0.11];
    const pad = offsets.flatMap(a => offsets.map(b => top(a, b, H - 0.16, H + 0.17))).sort((a,b) => a-b)[4];
    const knees = sides.map(a => top(a, 0.42, H - 0.22, H + 0.12)), floor = sides.map(a => top(a, 0.48, -0.01, 0.22));
    const delta = Math.round(H * 1000) - pad;
    if (kind !== "guest" || Math.abs(delta) > 25 || knees.some(y => y > 0) || floor.some(y => y < 0))
      console.log(" ", kind, who, x, z, "height", Math.round(H*1000), "median", pad, "knees", knees, "floor", floor);
    if (kind !== "guest" && Math.abs(delta) > 15) process.exitCode = 1;
  }
}
