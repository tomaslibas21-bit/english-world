// Which ropes, wires, rods and posts end in the air? Lists every end of a tube in the town that is further than 6 cm from
// anything else. Tops of posts and what is stuck in the ground are left out; what is listed may still be meant so (a flag's
// pole, a tap, what hangs from a cord):  npx tsx tools/real/check_ends.ts [how many to list]
import { Kit, type V3 } from "../../src/game/real/kit";
import { buildTrunks } from "../../src/game/real/plants";
import { groundY } from "../../src/game/real/town/ground";
import { buildTown } from "../../src/game/real/town/town";

interface End { p: V3; r: number; mat: string; long: number; from: number; to: number; kit: Kit; /** how steeply it goes up to this end */ up: number }
const ends: End[] = [], tube = Kit.prototype.tube;
Kit.prototype.tube = function (this: Kit, mat: string, path: V3[], r: number | ((t: number) => number), ...rest) {
  const from = this.pieces.length, q = tube.call(this, mat, path, r, ...rest); let long = 0; for (let i = 1; i < path.length; i++) long += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2]);
  const n = path.length, W = path.map((p) => this.place(p).p); for (const [e, i, which] of [[0, 1, 0], [n - 1, n - 2, 1]]) ends.push({ p: W[e], r: typeof r === "number" ? r : r(which), mat, long, from, to: this.pieces.length, kit: this, up: (W[e][1] - W[i][1]) / (Math.hypot(W[e][0] - W[i][0], W[e][1] - W[i][1], W[e][2] - W[i][2]) || 1) }); return q;
};
const K = buildTown(buildTrunks), C = 0.3, grid = new Map<string, [Kit, number, number][]>(), key = (a: number, b: number, c: number) => `${a},${b},${c}`;
for (const k of Object.values(K)) k.pieces.forEach((p, n) => { if (p.o.gone) return; for (let i = 0; i < p.idx.length; i += 3) { const v = [0, 1, 2].map((c) => p.idx[i + c] * 3), lo = [0, 1, 2].map((d) => Math.min(...v.map((o) => p.pos[o + d])) - 0.08), hi = [0, 1, 2].map((d) => Math.max(...v.map((o) => p.pos[o + d])) + 0.08); if ((hi[0] - lo[0]) * (hi[1] - lo[1]) * (hi[2] - lo[2]) > 4000) continue; for (let a = Math.floor(lo[0] / C); a <= Math.floor(hi[0] / C); a++) for (let b = Math.floor(lo[1] / C); b <= Math.floor(hi[1] / C); b++) for (let c = Math.floor(lo[2] / C); c <= Math.floor(hi[2] / C); c++) { const s = key(a, b, c); let l = grid.get(s); if (!l) grid.set(s, (l = [])); l.push([k, n, i]); } } });
/** how far a point is from a triangle */
function far(P: V3, A: V3, B: V3, D: V3): number {
  const s = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], d = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], ab = s(B, A), ac = s(D, A), ap = s(P, A), d1 = d(ab, ap), d2 = d(ac, ap), to = (q: V3) => Math.hypot(P[0] - q[0], P[1] - q[1], P[2] - q[2]), on = (a: V3, e: V3, t: number): V3 => [a[0] + e[0] * t, a[1] + e[1] * t, a[2] + e[2] * t]; if (d1 <= 0 && d2 <= 0) return to(A); const bp = s(P, B), d3 = d(ab, bp), d4 = d(ac, bp); if (d3 >= 0 && d4 <= d3) return to(B); const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return to(on(A, ab, d1 / (d1 - d3))); const cp = s(P, D), d5 = d(ab, cp), d6 = d(ac, cp); if (d6 >= 0 && d5 <= d6) return to(D); const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return to(on(A, ac, d2 / (d2 - d6))); const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return to(on(B, s(D, B), (d4 - d3) / (d4 - d3 + d5 - d6))); const n = 1 / (va + vb + vc), v = vb * n, w = vc * n; return to([A[0] + ab[0] * v + ac[0] * w, A[1] + ab[1] * v + ac[1] * w, A[2] + ab[2] * v + ac[2] * w]);
}
const free: (End & { d: number })[] = [], short: typeof free = []; for (const e of ends) {
  if (e.long < 0.12 || e.p[1] < groundY(e.p[0], e.p[2]) + 0.03) continue; const post = e.up > 0.9 && e.r > 0.02; const near = new Set<string>(); let best = 0.31; const [a, b, c] = e.p.map((v) => Math.floor(v / C)); for (const [k, n, i] of grid.get(key(a, b, c)) ?? []) { if (k === e.kit && n >= e.from && n < e.to) continue; const p = k.pieces[n], id = `${n}:${i}`; if (near.has(id)) continue; near.add(id); const v = [0, 1, 2].map((q): V3 => { const o = p.idx[i + q] * 3; return [p.pos[o], p.pos[o + 1], p.pos[o + 2]]; }); best = Math.min(best, far(e.p, v[0], v[1], v[2])); if (best < 0.02) break; }
  if (best > Math.max(0.06, e.r + 0.03) && !(post && best > 0.3)) (post ? short : free).push({ ...e, d: best });
}
const list = (what: string, free: (End & { d: number })[]) => { const place: { p: V3; n: number; mats: Set<string>; r: number; long: number; d: number }[] = []; for (const e of free.sort((x, y) => y.long - x.long)) { const g = place.find((q) => Math.hypot(q.p[0] - e.p[0], q.p[1] - e.p[1], q.p[2] - e.p[2]) < 0.7); if (g) { g.n++; g.mats.add(e.mat); } else place.push({ p: e.p, n: 1, mats: new Set([e.mat]), r: e.r, long: e.long, d: e.d }); }
console.log(`${free.length} ${what}, in ${place.length} places (x, z, height):`); for (const g of place.slice(0, +(process.argv[2] ?? 80))) console.log(`  ${g.p[0].toFixed(1)}, ${g.p[2].toFixed(1)}, ${g.p[1].toFixed(2)}: ${g.n} of ${[...g.mats].join(", ")}, ${(g.r * 100).toFixed(1)} cm thick, ${g.long.toFixed(1)} m long, ${g.d > 0.3 ? "more than 30" : (g.d * 100).toFixed(0)} cm off`); };
console.log(`${ends.length} ends of tubes`); list("are near nothing", free); list("are the tops of posts that all but touch something: do they carry it?", short);
