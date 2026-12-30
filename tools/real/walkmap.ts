// Works out where one can walk in the town from its real shapes and writes the map for it (src/game/real/town/ways.json).
//   npx tsx tools/real/walkmap.ts            after ANY change to what stands in the town (half a minute, needs no browser)
//   npx tsx tools/real/walkmap.ts --check    only says whether the map still fits the shapes
//   npx tsx tools/real/walkmap.ts --look DIR also draws it from above into DIR (way.pgm-like raw files for tools)
//   npx tsx tools/real/walkmap.ts --open DIR also notes for bake.py where there is open ground (DIR/field.open.f32)
// It lists floors that look walkable and cannot be reached, and holes one could not get out of.
import fs from "node:fs";
import { trunks } from "../../src/game/real/green/trunks";
import { buildTown } from "../../src/game/real/town/build";
import { POTS } from "../../src/game/real/street";
import { BUCKETS, POND, POOL, TOWN_POTS } from "../../src/game/real/town/props";
import { Ways, empty, odds, pass, NO, type Bits } from "../../src/game/real/town/ways";
import { CELL, FAR, FINE, NONE, walkable } from "../../src/game/real/walkable";

const OWN = new URL(`../../src/editions/${process.env.VITE_EDITION ?? process.env.EDITION}/game/real/town/ways.json`, import.meta.url), OUT = fs.existsSync(OWN) ? OWN : new URL("../../src/game/real/town/ways.json", import.meta.url), /* (a town of another edition has a map of its own: once it was written over this one) */ arg = (n: string) => process.argv.indexOf(n), t0 = performance.now(), say = (s: string) => console.log(`${((performance.now() - t0) / 1000).toFixed(1).padStart(5)} s  ${s}`);
/** What only brushes against a head. (Small things, fruit on the tables or beans on the boards, are no walls, but nobody stands on them.) */
const SOFT = new Set(["thatch", "cloth", "bark"]);
export function shapes() {
  const K = buildTown(), L: number[] = [], S: number[] = []; let sum = 7; for (const k of Object.values(K)) for (const p of k.pieces) { if (p.o.gone) continue; const small = p.o.fine && p.o.noCast; if (small) { let y = 1e9; for (let a = 1; a < p.pos.length; a += 3) y = Math.min(y, p.pos[a]); if (y < 0.5 || y > 1.4) continue; } for (const i of p.idx) for (let a = 0; a < 3; a++) { const v = p.pos[i * 3 + a]; L.push(v); sum = (Math.imul(sum, 31) + Math.round(v * 200)) | 0; } for (let i = 0; i < p.idx.length; i += 3) S.push(small ? 2 : SOFT.has(p.mat) ? 1 : 0); }
  // (nobody stands in the flowers: buckets, pots, the planter by the airport)
  const full = (x: number, y: number, z: number, a: number, b: number) => { L.push(x - a, y, z - b, x + a, y, z - b, x + a, y, z + b, x - a, y, z - b, x + a, y, z + b, x - a, y, z + b); S.push(2, 2); }; for (const [x, y, z] of BUCKETS) full(x, y + 0.02, z, 0.24, 0.24); for (const [x, z, r] of [...POTS, ...TOWN_POTS]) full(x, 0.15 + 0.52 * r, z, 0.36 * r, 0.36 * r); full(131.2, 0.75, 9.3, 1.9, 3.2);
  // still water: nobody walks into the pool or the pond
  const fence = (a: number[], b: number[]) => { const v = (p: number[], y: number) => [p[0], y, p[1]]; L.push(...v(a, -1), ...v(b, -1), ...v(b, 2.5), ...v(a, -1), ...v(b, 2.5), ...v(a, 2.5)); S.push(0, 0); };
  for (const [a, b, c, d] of POOL) { fence([a, b], [c, b]); fence([c, b], [c, d]); fence([c, d], [a, d]); fence([a, d], [a, b]); } for (let i = 0; i < POND.length; i++) { const p = POND[i], q = POND[(i + 1) % POND.length]; fence([p[0], p[2]], [q[0], q[2]]); }
  // the trees' trunks (they are no pieces of the town: green/trees.ts), closed inside so that nobody stands in them
  for (const [x, z, r] of trunks()) { const n = r > 0.5 ? 12 : 8, at = (i: number, y: number) => [x + (Math.cos((i / n) * 6.2832) * r) / Math.cos(Math.PI / n), y, z + (Math.sin((i / n) * 6.2832) * r) / Math.cos(Math.PI / n)]; for (let i = 0; i < n; i++) { L.push(...at(i, -0.2), ...at(i + 1, -0.2), ...at(i + 1, 2.7), ...at(i, -0.2), ...at(i + 1, 2.7), ...at(i, 2.7)); S.push(0, 0); for (const y of [0.5, 1.2, 1.9, 2.7]) { L.push(x, y, z, ...at(i, y), ...at(i + 1, y)); S.push(0); } } sum = (Math.imul(sum, 31) + Math.round((x * 7 + z * 13 + r * 100) * 10)) | 0; }
  return { tri: new Float32Array(L), soft: new Uint8Array(S), sum: `${L.length / 9}:${sum}` };
}
/** The part of town that has light over its ground (stage.ts FIELD_AT; bake.py FIELD): x from, to, z from, to. */
const FIELD = [-114, 138, -88, 88];
/** The writing side of ways.ts `Bits`. */
class Write implements Bits {
  private p = odds(); private low = 0; private r = 0xffffffff; private keep = -1; private wait = 0; readonly out: number[] = [];
  bit(i: number, b: number) { const q = this.p[i], m = (this.r >>> 12) * q; if (!b) { this.r = m; this.p[i] = q + ((4096 - q) >> 4); } else { this.low += m; this.r -= m; this.p[i] = q - (q >> 4); } while (this.r < 0x1000000) { this.r = (this.r << 8) >>> 0; this.shift(); } return b; }
  private shift() { if (this.low < 0xff000000 || this.low >= 2 ** 32) { const c = this.low >= 2 ** 32 ? 1 : 0; if (this.keep >= 0) this.out.push((this.keep + c) & 255); for (; this.wait > 0; this.wait--) this.out.push((255 + c) & 255); this.keep = Math.floor(this.low / 2 ** 24) & 255; } else this.wait++; this.low = (this.low % 2 ** 24) * 256; }
  end() { for (let i = 0; i < 5; i++) this.shift(); return Uint8Array.from(this.out); }
}

if (process.argv[1]?.endsWith("walkmap.ts")) main();
function main() {
const P = shapes(); say(`${P.tri.length / 9} triangles`);
if (arg("--check") > 0) { const was = JSON.parse(fs.readFileSync(OUT, "utf8")).shapes; console.log(was === P.sum ? "the map fits the shapes" : `CHANGED: make the map again (npx tsx tools/real/walkmap.ts; ${was} -> ${P.sum})`); process.exit(was === P.sum ? 0 : 1); }
const W = walkable({ ...P, x0: -112, z0: -87.4, x1: 182, z1: 95, from: [[0, -8]] }, say), K = Math.round(CELL / FINE), M = empty(W.w, W.h, W.x0, W.z0), cm = (v: number) => (v === NONE ? NO : Math.round(v / 10));
for (let k = 0; k < W.h; k++) for (let j = 0; j < W.w; j++) {
  const i = k * W.w + j, f = (q: number) => W.floor[(k * K + (q >> 2)) * W.fw + j * K + (q & 3)]; let lo = 1e9, hi = -1e9, no = 0; for (let q = 0; q < 16; q++) { const v = f(q); if (v === NONE) no++; else { lo = Math.min(lo, v); hi = Math.max(hi, v); } }
  if (no === 16) continue; M.wall[i] = W.wall[i]; M.low[i] = W.low[i]; M.top[i] = W.low[i] < FAR ? cm(W.top[i]) : 0; const c = f(10) === NONE ? Math.max(f(9), f(6), f(5)) : f(10); M.high[i] = cm(c);
  if (no || hi - lo > 40) { const o = M.n++; M.at[i] = o; for (let q = 0; q < 16; q++) M.sub[o * 16 + q] = cm(f(q)); }
}
const w = new Write(); pass(w, M, true); const d = w.end(); say(`packed: ${(d.length / 1024).toFixed(1)} KB, ${M.n - 1} uneven cells`);
const file = { shapes: P.sum, w: W.w, h: W.h, x0: W.x0, z0: W.z0, data: Buffer.from(d).toString("base64") }, t1 = performance.now(), R = new Ways(file).m; say(`read back in ${Math.round(performance.now() - t1)} ms`);
let bad = 0; for (let i = 0; i < W.w * W.h; i++) { if (R.high[i] !== M.high[i] || R.wall[i] !== M.wall[i] || R.low[i] !== M.low[i] || (R.low[i] < FAR && R.top[i] !== M.top[i]) || !!R.at[i] !== !!M.at[i]) bad++; else if (M.at[i]) for (let q = 0; q < 16; q++) if (R.sub[R.at[i] * 16 + q] !== M.sub[M.at[i] * 16 + q]) { bad++; break; } } if (bad) { console.log("PACKING FAILED:", bad, "cells differ"); process.exit(1); }
fs.writeFileSync(OUT, JSON.stringify(file)); say(`written: ${Math.round(fs.statSync(OUT).size / 1024)} KB`);
W.lost.sort((a, b) => b[3] - a[3]); console.log("floors nobody can reach (x, z, height, m2):"); for (const l of W.lost.filter((l) => l[3] > 0.6)) console.log("  ", l.join("  "));
if (arg("--open") > 0) { const [X0, X1, Z0, Z1] = FIELD, C = 0.5, n = Math.round((X1 - X0) / C), m = Math.round((Z1 - Z0) / C), o = new Float32Array(n * m), N = Math.round(C / FINE); for (let k = 0; k < m; k++) for (let j = 0; j < n; j++) { let s = 0; for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const x = Math.floor((X0 + j * C + (a + 0.5) * FINE - W.x0) / FINE), z = Math.floor((Z0 + k * C + (b + 0.5) * FINE - W.z0) / FINE); s += x < 0 || z < 0 || x >= W.fw || z >= W.fh || W.way[z * W.fw + x] ? 1 : 0; } o[k * n + j] = s / N / N; } fs.writeFileSync(`${process.argv[arg("--open") + 1]}/field.open.f32`, Buffer.from(o.buffer)); say(`open ground noted: ${n} x ${m}`); }
if (arg("--look") > 0) { const D = process.argv[arg("--look") + 1]; for (const n of ["floor", "way", "wall", "low", "top"] as const) fs.writeFileSync(`${D}/m.${n}`, Buffer.from(W[n].buffer)); fs.writeFileSync(`${D}/m.json`, JSON.stringify({ x0: W.x0, z0: W.z0, w: W.w, h: W.h, fw: W.fw, fh: W.fh, lost: W.lost })); }
}
