// Only the English map. Run with EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/paths.ts
// Use the game's triangles and reader. Only the output path and the entry point differ from ../walkmap.ts.
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { lot } from "../../../src/game/real/town/plan";
import { lot as englishLot } from "../../../src/editions/en/game/real/town/plan";
import { Ways, empty, odds, pass, NO, type Bits } from "../../../src/game/real/town/ways";
import { CELL, FAR, FINE, NONE, walkable } from "../../../src/game/real/walkable";

const OUT = new URL("../../../src/editions/en/game/real/town/ways.json", import.meta.url), arg = (n: string) => process.argv.indexOf(n), t0 = performance.now(), say = (s: string) => console.log(`${((performance.now() - t0) / 1000).toFixed(1).padStart(5)} s  ${s}`);
/** The part of town that has light over its ground (stage.ts FIELD_AT; bake.py FIELD): x from, to, z from, to. */
const FIELD = [-114, 138, -88, 88];
/** The writing side of ways.ts `Bits`. */
class Write implements Bits {
  private p = odds(); private low = 0; private r = 0xffffffff; private keep = -1; private wait = 0; readonly out: number[] = [];
  bit(i: number, b: number) { const q = this.p[i], m = (this.r >>> 12) * q; if (!b) { this.r = m; this.p[i] = q + ((4096 - q) >> 4); } else { this.low += m; this.r -= m; this.p[i] = q - (q >> 4); } while (this.r < 0x1000000) { this.r = (this.r << 8) >>> 0; this.shift(); } return b; }
  private shift() { if (this.low < 0xff000000 || this.low >= 2 ** 32) { const c = this.low >= 2 ** 32 ? 1 : 0; if (this.keep >= 0) this.out.push((this.keep + c) & 255); for (; this.wait > 0; this.wait--) this.out.push((255 + c) & 255); this.keep = Math.floor(this.low / 2 ** 24) & 255; } else this.wait++; this.low = (this.low % 2 ** 24) * 256; }
  end() { for (let i = 0; i < 5; i++) this.shift(); return Uint8Array.from(this.out); }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await main();
async function main() {
// The shared module starts its own writer if the command name ends in walkmap.ts.
// Check the name and the edition before loading it, even if somebody renames this file.
if (process.argv[1].endsWith("walkmap.ts") || lot !== englishLot) throw new Error("Run paths.ts with the English edition hook. See tools/real/maple/README.md.");
const { shapes } = await import("../walkmap");
const P = shapes(); say(`${P.tri.length / 9} triangles`);
if (arg("--check") > 0) { const was = JSON.parse(fs.readFileSync(OUT, "utf8")).shapes; console.log(was === P.sum ? "the map fits the shapes" : `CHANGED: make the map again (see tools/real/maple/README.md; ${was} -> ${P.sum})`); process.exit(was === P.sum ? 0 : 1); }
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
