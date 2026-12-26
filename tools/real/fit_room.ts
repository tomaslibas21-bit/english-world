// Where a room of the look and its walls disagree: walls one runs into though nothing is drawn there, and drawn things one walks through. Without a browser, a second a room:
//   node --import tsx --import ./tools/edition-hook.mjs tools/real/fit_room.ts [room,room] [--list]
// Two sets of walls are measured: the live game's own (they hold with the look switched off) and the look's (plans.json with `R.solids`; Game.ts `block`), which must fit what is drawn.
// Between knee and shoulder (0.2 to 1.6 m), in squares of 5 cm. `--list`: each wall with nothing in it.
import { getInterior } from "../../src/game/world/interiors";
import { Colliders } from "../../src/game/world/util";
import { ROOMS } from "../../src/game/real/rooms/index";
import { fill, RoomSet } from "../../src/game/real/rooms/set";
import plans from "../../src/game/real/rooms/plans.json";
const PLANS = plans as any;
const gradient = () => ({ addColorStop() {} });
const ctx = new Proxy({ measureText: (s: string) => ({ width: s.length * 9 }), createLinearGradient: gradient, createRadialGradient: gradient }, { get: (o, k) => Reflect.get(o, k) ?? (() => {}) });
class Canvas { width = 0; height = 0; getContext() { return ctx; } }
Object.assign(globalThis, { HTMLCanvasElement: Canvas, document: { createElement: () => new Canvas() } });
const C = 0.05, LOW = 0.2, HIGH = 1.6, only = process.argv.slice(2).find((a) => !a.startsWith("--"))?.split(","), list = process.argv.includes("--list");
for (const [id, load] of Object.entries(ROOMS)) {
  if (only && !only.includes(id)) continue;
  const spec = await load(), P = PLANS[id], R = new RoomSet(spec, P.w, P.d), it = getInterior(id); fill(spec, R); const w = P.w, d = P.d;
  const W = Math.ceil(w / C), D = Math.ceil(d / C), at = (x: number, z: number) => { const i = Math.floor((x + w / 2) / C), j = Math.floor((z + d / 2) / C); return i < 0 || j < 0 || i >= W || j >= D ? -1 : j * W + i; };
  const drawn = new Float32Array(W * D);
  for (const p of R.k.pieces) { if (p.o.gone) continue; const q = p.pos; for (let i = 0; i < p.idx.length; i += 3) { const [a, b, c] = [p.idx[i] * 3, p.idx[i + 1] * 3, p.idx[i + 2] * 3], lo = Math.min(q[a + 1], q[b + 1], q[c + 1]), hi = Math.max(q[a + 1], q[b + 1], q[c + 1]); if (hi < LOW || lo > HIGH) continue;
    const l = Math.max(Math.hypot(q[b] - q[a], q[b + 1] - q[a + 1], q[b + 2] - q[a + 2]), Math.hypot(q[c] - q[a], q[c + 1] - q[a + 1], q[c + 2] - q[a + 2]), Math.hypot(q[c] - q[b], q[c + 1] - q[b + 1], q[c + 2] - q[b + 2])), n = Math.min(400, Math.max(1, Math.ceil(l / (C * 0.8))));
    for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) { const s = u / n, t = v / n, y = q[a + 1] + (q[b + 1] - q[a + 1]) * s + (q[c + 1] - q[a + 1]) * t; if (y < LOW || y > HIGH) continue; const g = at(q[a] + (q[b] - q[a]) * s + (q[c] - q[a]) * t, q[a + 2] + (q[b + 2] - q[a + 2]) * s + (q[c + 2] - q[a + 2]) * t); if (g >= 0 && y > drawn[g]) drawn[g] = y; } } }
  const test = (boxes: number[][], rounds: number[][]) => {
    let ghost = 0, through = 0; const walls: string[] = [], hit = (x: number, z: number, m: number) => boxes.some((b) => x > b[0] - m && x < b[2] + m && z > b[1] - m && z < b[3] + m) || rounds.some((c) => Math.hypot(x - c[0], z - c[1]) < c[2] + m), near = (i: number, j: number, r: number) => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const x = i + a, z = j + b; if (x >= 0 && z >= 0 && x < W && z < D && drawn[z * W + x]) return true; } return false; };
    for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) { const x = (i + 0.5) * C - w / 2, z = (j + 0.5) * C - d / 2; if (Math.abs(x) > w / 2 - 0.3 || Math.abs(z) > d / 2 - 0.3) continue; if (hit(x, z, 0)) { if (!near(i, j, 5)) ghost++; } else if (drawn[j * W + i] && !hit(x, z, 0.12)) through++; }
    for (const b of boxes) { let n = 0, m = 0; for (let x = b[0] + C / 2; x < b[2]; x += C) for (let z = b[1] + C / 2; z < b[3]; z += C) { const g = at(x, z); if (g < 0) continue; n++; if (near(g % W, Math.floor(g / W), 2)) m++; } if (n && m / n < 0.3) walls.push(b.map((v) => v.toFixed(2)).join(" ")); }
    for (const c of rounds) { const g = at(c[0], c[1]); if (g >= 0 && !near(g % W, Math.floor(g / W), Math.round(c[2] / C))) walls.push(c.map((v) => v.toFixed(2)).join(" ") + " round"); }
    return { ghost: (ghost * C * C).toFixed(2), through: (through * C * C).toFixed(2), walls };
  };
  const S = R.solids.map((b) => b.slice(0, 4)), g = it ? test([...it.colliders.boxes.map((b) => [b.minX, b.minZ, b.maxX, b.maxZ]), ...S], it.colliders.circles.map((c) => [c.x, c.z, c.r])) : null, p = test([...P.boxes.map((b: number[]) => b.slice(0, 4)), ...S], P.rounds);
  console.log(`${id.padEnd(15)} by the game's walls: ${g ? `${g.ghost} m2 of invisible wall, ${g.through} m2 one walks through` : "-"}   by the look's plan: ${p.ghost}, ${p.through}`);
  if (list) { for (const x of g?.walls ?? []) console.log("     game: nothing drawn in", x); for (const x of p.walls) console.log("     plan: nothing drawn in", x); }
}
