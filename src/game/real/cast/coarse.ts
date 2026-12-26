// The same shape with far fewer triangles, for somebody who stands some metres away: points that hardly matter are drawn into a neighbour, the cheapest first (how far the
// surface moves by it is known for every point: quadrics), until it would move by more than `most` metres. Only the list of triangles is new, the points stay where they
// are: so bones, expressions and pictures go on as before, and both lists lie in one (geometry.drawRange says which is drawn, `lists` in its userData where each lies).
import * as THREE from "three";

/** `p`: the points, `x`: the triangles, `stiff`: 0 to 1, where it bends (see `bends`); `keep`: 255 where a point has to stay (lips that lie on each other, the rims of the lids), 2 to 20 where the surface has to stay so many times nearer to the full one. */
export function coarse(p: ArrayLike<number>, x: ArrayLike<number>, most: number, stiff?: ArrayLike<number>, keep?: ArrayLike<number>): Uint32Array {
  const n = p.length / 3, T = Uint32Array.from(x), Q = new Float64Array(n * 10), W = new Float64Array(n), kind = new Uint8Array(n), same = new Map<string, number>();
  // (0: free, 1: at an edge, it may only move along that, 2: stays: another point lies there, with another place on the picture)
  for (let i = 0; i < n; i++) { const k = `${p[i * 3]},${p[i * 3 + 1]},${p[i * 3 + 2]}`, j = same.get(k); if (j === undefined) same.set(k, i); else kind[i] = kind[j] = 2; }
  let m = T.length; const key = (a: number, b: number) => a * n + b, add = (i: number, a: number, b: number, c: number, d: number, w: number) => { const o = i * 10; Q[o] += a * a * w; Q[o + 1] += a * b * w; Q[o + 2] += a * c * w; Q[o + 3] += a * d * w; Q[o + 4] += b * b * w; Q[o + 5] += b * c * w; Q[o + 6] += b * d * w; Q[o + 7] += c * c * w; Q[o + 8] += c * d * w; Q[o + 9] += d * d * w; W[i] += w; };
  const cross = (a: number, b: number, c: number): [number, number, number] => { const ux = p[b * 3] - p[a * 3], uy = p[b * 3 + 1] - p[a * 3 + 1], uz = p[b * 3 + 2] - p[a * 3 + 2], vx = p[c * 3] - p[a * 3], vy = p[c * 3 + 1] - p[a * 3 + 1], vz = p[c * 3 + 2] - p[a * 3 + 2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; };
  let edges = new Set<number>(); const rims = () => { edges = new Set(); for (let t = 0; t < m; t += 3) for (let j = 0; j < 3; j++) edges.add(key(T[t + j], T[t + ((j + 1) % 3)])); }; rims();
  for (let t = 0; t < m; t += 3) {
    const a = T[t], b = T[t + 1], c = T[t + 2], N = cross(a, b, c), l = Math.hypot(...N); if (l < 1e-14) continue; const [nx, ny, nz] = [N[0] / l, N[1] / l, N[2] / l], d = -(nx * p[a * 3] + ny * p[a * 3 + 1] + nz * p[a * 3 + 2]); for (const i of [a, b, c]) add(i, nx, ny, nz, d, l);
    for (let j = 0; j < 3; j++) { const u = T[t + j], v = T[t + ((j + 1) % 3)]; if (edges.has(key(v, u))) continue; if (!kind[u]) kind[u] = 1; if (!kind[v]) kind[v] = 1; const ex = p[v * 3] - p[u * 3], ey = p[v * 3 + 1] - p[u * 3 + 1], ez = p[v * 3 + 2] - p[u * 3 + 2], mx = ey * nz - ez * ny, my = ez * nx - ex * nz, mz = ex * ny - ey * nx, k = Math.hypot(mx, my, mz) || 1, w = k * k * 2; for (const i of [u, v]) add(i, mx / k, my / k, mz / k, -(mx * p[u * 3] + my * p[u * 3 + 1] + mz * p[u * 3 + 2]) / k, w); }
  }
  if (keep) for (let i = 0; i < n; i++) if (keep[i] === 255) kind[i] = 2; else if (keep[i] > 1) for (let j = 0; j < 10; j++) Q[i * 10 + j] *= keep[i] * keep[i];
  const cost = (a: number, b: number) => { const X = p[b * 3], Y = p[b * 3 + 1], Z = p[b * 3 + 2]; let s = 0; for (const i of [a, b]) { const o = i * 10; s += Q[o] * X * X + 2 * Q[o + 1] * X * Y + 2 * Q[o + 2] * X * Z + 2 * Q[o + 3] * X + Q[o + 4] * Y * Y + 2 * Q[o + 5] * Y * Z + 2 * Q[o + 6] * Y + Q[o + 7] * Z * Z + 2 * Q[o + 8] * Z + Q[o + 9]; } const c = Math.max(0, s) / (W[a] + W[b] + 1e-30), k = stiff ? Math.max(stiff[a], stiff[b]) : 0; return k > 0 ? c * (1 + 8 * k) + k * 0.0016 * ((X - p[a * 3]) ** 2 + (Y - p[a * 3 + 1]) ** 2 + (Z - p[a * 3 + 2]) ** 2) : c; }, limit = most * most, to = new Uint32Array(n);
  for (let pass = 0; pass < 24; pass++) {
    // whose triangles are whose
    const at = new Uint32Array(n + 1); for (let i = 0; i < m; i++) at[T[i] + 1]++; for (let i = 0; i < n; i++) at[i + 1] += at[i]; const fill = at.slice(), of = new Uint32Array(m); for (let i = 0; i < m; i++) of[fill[T[i]]++] = (i / 3) | 0;
    const A: number[] = [], B: number[] = [], C: number[] = []; for (let t = 0; t < m; t += 3) for (let j = 0; j < 3; j++) { const u = T[t + j], v = T[t + ((j + 1) % 3)], rim = !edges.has(key(v, u)); if (!rim && u > v) continue; let best = Infinity, a = 0, b = 0; for (const [s, e] of [[u, v], [v, u]]) if (kind[s] === 0 || (kind[s] === 1 && rim)) { const c = cost(s, e); if (c < best) { best = c; a = s; b = e; } } if (best < limit) { A.push(a); B.push(b); C.push(best); } }
    const order = Uint32Array.from(C.keys()).sort((i, j) => C[i] - C[j]), busy = new Uint8Array(n); for (let i = 0; i < n; i++) to[i] = i; let gone = 0;
    for (const i of order) { const a = A[i], b = B[i]; if (busy[a] || busy[b]) continue; let ok = true;
      for (let q = at[a]; q < at[a + 1] && ok; q++) { const t = of[q] * 3, v = [to[T[t]], to[T[t + 1]], to[T[t + 2]]]; if (v.includes(b) || v[0] === v[1] || v[1] === v[2] || v[0] === v[2]) continue; const o = cross(v[0], v[1], v[2]), w = cross(...(v.map((z) => (z === a ? b : z)) as [number, number, number])), lo = Math.hypot(...o), lw = Math.hypot(...w); if (lo > 1e-12 && o[0] * w[0] + o[1] * w[1] + o[2] * w[2] < 0.35 * lo * lw) ok = false; }
      if (!ok) continue; to[a] = b; busy[a] = busy[b] = 1; gone++; W[b] += W[a]; for (let j = 0; j < 10; j++) Q[b * 10 + j] += Q[a * 10 + j]; for (let q = at[a]; q < at[a + 1]; q++) { const t = of[q] * 3; for (let j = 0; j < 3; j++) busy[T[t + j]] = 1; } }
    let w = 0; for (let t = 0; t < m; t += 3) { const a = to[T[t]], b = to[T[t + 1]], c = to[T[t + 2]]; if (a === b || b === c || a === c) continue; T[w++] = a; T[w++] = b; T[w++] = c; } m = w; if (gone < 12) break; rims();
  }
  return T.slice(0, m);
}
/** The coarser lists of a shape, each no longer than the one before it. */
export function coarser(p: ArrayLike<number>, x: ArrayLike<number>, most: number[], stiff?: ArrayLike<number>, keep?: ArrayLike<number>) { let last = x; return most.map((e) => { const c = coarse(p, x, e, stiff, keep); return (last = c.length > last.length * 0.8 ? last : c) as Uint32Array; }); }
/** Where a body bends: points that several bones pull at (knees, elbows, hips), 0 to 1. A leg at rest is a smooth tube, a few long triangles would do for it; bent, these stand out as sharp folds
 *  with a dark slit beside each. So there edges stay short (2 cm in the first list, 5 in the second). */
export function bends(g: THREE.BufferGeometry): Float32Array | undefined { const w = g.getAttribute("skinWeight") as THREE.BufferAttribute | undefined; if (!w?.array.length) return undefined; const o = new Float32Array(w.count); for (let i = 0; i < w.count; i++) { let m = 0; for (let j = 0; j < w.itemSize; j++) m = Math.max(m, w.getComponent(i, j)); o[i] = Math.min(1, Math.max(0, (0.97 - m) / 0.12)); } return o; }
/** Puts coarser lists behind the full one. `most`: how far the surface may move in each (m). */
export function lists(g: THREE.BufferGeometry | null | undefined, ...most: number[]) { if (g?.index && g.index.count >= 900) together(g, [g.index.array as Uint32Array, ...coarser(g.getAttribute("position").array, g.index.array, most, bends(g))]); }
/** (`all`: the full list first) */
export function together(g: THREE.BufferGeometry, all: Uint32Array[]) {
  const own = [...new Set(all)]; if (own.length < 2) return; const at = new Map<ArrayLike<number>, number>(); let n = 0; for (const a of own) { at.set(a, n); n += a.length; } const both = new (all[0].constructor as Uint32ArrayConstructor)(n); for (const a of own) both.set(a, at.get(a)!); g.setIndex(new THREE.BufferAttribute(both, 1)); g.userData.lists = all.map((a) => [at.get(a)!, a.length]); drawList(g, 0);
}
/** (off only to compare: everybody and everything with its full list) */
export const FEWER = { on: true };
/** Which of them is drawn: 0 the full one. */
export function drawList(g: THREE.BufferGeometry, k: number) { const l = g.userData.lists as [number, number][] | undefined; if (l) g.setDrawRange(...l[FEWER.on ? Math.min(k, l.length - 1) : 0]); }
/** In the sun's own shadow picture (three.js draws it itself) this mesh is always its coarsest list: a point there is 3 cm wide. */
export function lightShade(m: THREE.Mesh) { const was = { start: 0, count: Infinity }; m.onBeforeShadow = () => { const r = m.geometry.drawRange, l = m.geometry.userData.lists as unknown[] | undefined; was.start = r.start; was.count = r.count; if (l) drawList(m.geometry, l.length - 1); }; m.onAfterShadow = () => { m.geometry.setDrawRange(was.start, was.count); }; }
/** Somebody whose shapes have such lists: how far off they are, and their own shade, which never needs the full one. */
export class Lists {
  private k = 0; constructor(private l: THREE.BufferGeometry[]) {}
  far(m: number) { const k = m > (this.k > 1 ? 7.5 : 8) ? 2 : m > (this.k ? 3.7 : 4) ? 1 : 0; if (k !== this.k) { this.k = k; for (const g of this.l) drawList(g, k); } }
  /** (their lists have just come: the full one is drawn) */ fresh() { this.k = 0; for (const g of this.l) drawList(g, 0); }
  shade(draw: () => void, /** which list */ q = 1) { if (!this.k) for (const g of this.l) drawList(g, q); draw(); if (!this.k) for (const g of this.l) drawList(g, 0); }
}
