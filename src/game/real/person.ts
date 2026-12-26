// People up close, for the realistic look: a small packed body (tools/real/pack_rigo.py) is rounded off here by
// subdivision, gets its bones and expressions, skin that light sinks into, hair strand by strand, wet eyes, and a sharp
// shadow of its own (a cap's brim over the eyes). What is one person's own (clothes, hair, colours) is in his file.
import { LEAFSUN, leafSunU } from "./leafsun";
import * as THREE from "three";
import { still } from "./squeeze";
import { SUN, steadyShadow } from "./light";
import type { Tier } from "./materials";
import { GONE_F, GONE_V, gone, sendAgain } from "./see";
import { bare, depths } from "./thrift";
import { atOnce } from "./turns";

type N3 = [number, number, number];
interface Info {
  bones: string[]; parents: number[]; joints: N3[]; morphs: Record<string, number>; parts: Record<string, N3>;
  eye: Record<"l" | "r", { c: N3; r: number }>; head: { lo: N3; hi: N3 }; belt: number; vpt: number; neck: N3; arrays: Record<string, unknown>;
}
export class Pack {
  private constructor(readonly info: Info, private b: ArrayBuffer, private at: number) {}
  static async load(url: string) {
    const got = await fetch(url), r = url.endsWith(".json") ? new Response(Uint8Array.from(atob(((await got.json()) as { data: string }).data), (c) => c.charCodeAt(0))) : got, b = await new Response(r.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(), n = new DataView(b).getUint32(0, true);
    return new Pack(JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as Info, b, 4 + n);
  }
  raw(name: string): Uint16Array | Uint8Array | Int8Array { const [o, n, t] = this.info.arrays[name] as [number, number, string]; if (t === "int16") return new Uint8Array(this.b, this.at + o, n * 2); return t === "uint16" ? new Uint16Array(this.b, this.at + o, n) : t === "uint8" ? new Uint8Array(this.b, this.at + o, n) : new Int8Array(this.b, this.at + o, n); }
  points(name: string): Float32Array { const q = this.raw(name), n = q.length / 3, [lo, s] = this.info.arrays[name + "_q"] as [N3, N3], p = new Float32Array(n * 3); for (let c = 0; c < 3; c++) { let a = 0; for (let i = 0; i < n; i++) { a = (a + q[c * n + i] - 32768) & 65535; p[i * 3 + c] = lo[c] + (a / 65535) * s[c]; } } return p; }
  list(name: string): Uint32Array { const q = this.raw(name), o = new Uint32Array(q.length); let a = 0; for (let i = 0; i < q.length; i++) { a = (a + q[i] - 32768) & 65535; o[i] = a; } return o; }
  uv(name: string): Float32Array { const q = this.raw(name), n = q.length / 2, o = new Float32Array(n * 2); for (let i = 0; i < n; i++) { o[i * 2] = q[i] / 65535; o[i * 2 + 1] = q[n + i] / 65535; } return o; }
  weights(name: string): Float32Array { const I = this.raw(name + "_wi"), W = this.raw(name + "_ww"), n = I.length / 3, k = this.info.bones.length, o = new Float32Array(n * k); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) o[i * k + I[j * n + i]] += W[j * n + i] / 255; return o; }
  /** Every expression as a full list of moves. */
  morphs(n: number): { names: string[]; d: Float32Array[] } { const names = Object.keys(this.info.morphs); return { names, d: names.map((m) => { const di = this.raw(`m_${m}_i`), q = this.raw(`m_${m}`), s = this.info.morphs[m], o = new Float32Array(n * 3), c = di.length; let i = 0; for (let j = 0; j < c; j++) { i += di[j]; for (let a = 0; a < 3; a++) o[i * 3 + a] = q[a * c + j] * s; } return o; }) }; }
}

// ---- surfaces: quads (a triangle repeats its last corner), and one step of Catmull and Clark's rounding
export interface Surf { n: number; f: Uint32Array }
export interface Data { a: Float32Array; k: number }
export const refine = (s: Surf, sets: Data[], flat = false) => atOnce(refined(s, sets, flat));
/** The same, stopping every few milliseconds. */
export function* refined(s: Surf, sets: Data[], flat = false): Generator<void, { s: Surf; sets: Data[] }> {
  const { n, f } = s, nf = f.length / 4, map = new Map<number, number>(), U: number[] = [], V: number[] = [], F0: number[] = [], F1: number[] = [], fe = new Uint32Array(nf * 4), cn = new Uint8Array(nf); let corners = 0;
  for (let i = 0; i < nf; i++) { if (i % 2000 === 1999) yield; const c = f[i * 4 + 2] === f[i * 4 + 3] ? 3 : 4; cn[i] = c; corners += c; for (let j = 0; j < c; j++) { const a = f[i * 4 + j], b = f[i * 4 + ((j + 1) % c)], key = a < b ? a * n + b : b * n + a; let e = map.get(key); if (e === undefined) { e = U.length; map.set(key, e); U.push(a); V.push(b); F0.push(i); F1.push(-1); } else F1[e] = i; fe[i * 4 + j] = e; } }
  yield; const ne = U.length, N = n + ne + nf, out = new Uint32Array(corners * 4); let w = 0;
  for (let i = 0; i < nf; i++) for (let j = 0, c = cn[i]; j < c; j++) { out[w++] = f[i * 4 + j]; out[w++] = n + fe[i * 4 + j]; out[w++] = n + ne + i; out[w++] = n + fe[i * 4 + ((j + c - 1) % c)]; }
  const val = new Uint16Array(n), rim = new Uint8Array(n); for (let e = 0; e < ne; e++) { val[U[e]]++; val[V[e]]++; if (F1[e] < 0) { rim[U[e]]++; rim[V[e]]++; } }
  const all: Data[] = []; for (const { a, k } of sets) { yield;
    const o = new Float32Array(N * k), Q = flat ? null : new Float32Array(n * k), eo = n * k, fo = (n + ne) * k;
    for (let i = 0; i < nf; i++) { if (i % 2000 === 1999) yield; const c = cn[i]; for (let x = 0; x < k; x++) { let v = 0; for (let j = 0; j < c; j++) v += a[f[i * 4 + j] * k + x]; v /= c; o[fo + i * k + x] = v; if (Q) for (let j = 0; j < c; j++) { const p = f[i * 4 + j]; if (!rim[p]) Q[p * k + x] += v; } } }
    for (let e = 0; e < ne; e++) { if (e % 4000 === 3999) yield; const u = U[e], v = V[e], g = F1[e]; for (let x = 0; x < k; x++) { const m = (a[u * k + x] + a[v * k + x]) / 2; o[eo + e * k + x] = flat || g < 0 ? m : m / 2 + (o[fo + F0[e] * k + x] + o[fo + g * k + x]) / 4; if (Q) { if (g < 0) { Q[u * k + x] += a[v * k + x]; Q[v * k + x] += a[u * k + x]; } else { if (!rim[u]) Q[u * k + x] += 2 * m; if (!rim[v]) Q[v * k + x] += 2 * m; } } } }
    yield; for (let i = 0; i < n; i++) for (let x = 0; x < k; x++) { const p = a[i * k + x]; o[i * k + x] = flat || !Q || !val[i] ? p : rim[i] ? (rim[i] === 2 ? p * 0.75 + Q[i * k + x] / 8 : p) : (Q[i * k + x] / val[i] + (val[i] - 3) * p) / val[i]; }
    all.push({ a: o, k });
  }
  return { s: { n: N, f: out }, sets: all };
}
export function normals(s: Surf, p: Float32Array): Float32Array {
  const o = new Float32Array(s.n * 3), f = s.f;
  for (let i = 0; i < f.length; i += 4) { const a = f[i] * 3, b = f[i + 1] * 3, c = f[i + 2] * 3, d = f[i + 3] * 3, x1 = p[c] - p[a], y1 = p[c + 1] - p[a + 1], z1 = p[c + 2] - p[a + 2], x2 = p[d] - p[b], y2 = p[d + 1] - p[b + 1], z2 = p[d + 2] - p[b + 2], x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2; for (let j = 0; j < 4; j++) { if (j === 3 && d === c) break; const v = f[i + j] * 3; o[v] += x; o[v + 1] += y; o[v + 2] += z; } }
  for (let i = 0; i < o.length; i += 3) { const l = Math.hypot(o[i], o[i + 1], o[i + 2]) || 1; o[i] /= l; o[i + 1] /= l; o[i + 2] /= l; }
  return o;
}
const top4 = (w: Float32Array, at: number, k: number, I: Uint16Array, W: Float32Array, to: number) => { let s = 0; for (let j = 0; j < 4; j++) { let b = -1, v = 0; for (let i = 0; i < k; i++) { let used = false; for (let q = 0; q < j; q++) if (I[to + q] === i && W[to + q] > 0) used = true; if (!used && w[at + i] > v) { v = w[at + i]; b = i; } } I[to + j] = Math.max(b, 0); W[to + j] = v; s += v; } if (s > 0) for (let j = 0; j < 4; j++) W[to + j] /= s; else W[to] = 1; };
export interface Body { s: Surf; p: Float32Array; n: Float32Array; w: Float32Array; k: number; m: Float32Array[]; mn: Float32Array[]; /** how much of the light from all round reaches each point (0 to 1) */ ao?: Float32Array }
/** A drawable shape; `t` and `uv` are the same faces over the picture (its seams split the points). */
export const geometry = (b: Body, t?: Surf, uv?: Float32Array) => atOnce(shaped(b, t, uv));
/** The same, stopping every few milliseconds. */
export function* shaped(b: Body, t?: Surf, uv?: Float32Array): Generator<void, THREE.BufferGeometry> {
  const f = b.s.f, map = new Map<number, number>(), P: number[] = [], T: number[] = [], idx: number[] = [], id = new Uint32Array(f.length);
  for (let i = 0; i < f.length; i++) { if (i % 8000 === 7999) yield; const key = f[i] * 262144 + (t ? t.f[i] : 0); let v = map.get(key); if (v === undefined) { v = P.length; map.set(key, v); P.push(f[i]); T.push(t ? t.f[i] : 0); } id[i] = v; }
  yield; for (let i = 0; i < f.length; i += 4) { idx.push(id[i], id[i + 1], id[i + 2]); if (f[i + 2] !== f[i + 3]) idx.push(id[i], id[i + 2], id[i + 3]); }
  yield; const n = P.length, g = new THREE.BufferGeometry(), pick = (a: Float32Array, k: number) => { const o = new Float32Array(n * k); for (let i = 0; i < n; i++) for (let x = 0; x < k; x++) o[i * k + x] = a[P[i] * k + x]; return new THREE.BufferAttribute(o, k); };
  g.setAttribute("position", pick(b.p, 3)); g.setAttribute("normal", pick(b.n, 3)); if (uv) { const o = new Float32Array(n * 2); T.forEach((v, i) => { o[i * 2] = uv[v * 2]; o[i * 2 + 1] = uv[v * 2 + 1]; }); g.setAttribute("uv", new THREE.BufferAttribute(o, 2)); }
  const I = new Uint16Array(n * 4), W = new Float32Array(n * 4); for (let i = 0; i < n; i++) { if (i % 500 === 0) yield; top4(b.w, P[i] * b.k, b.k, I, W, i * 4); } g.setAttribute("skinIndex", new THREE.BufferAttribute(I, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(W, 4));
  if (b.ao) g.setAttribute("aO", pick(b.ao, 1));
  if (b.m.length) { const at: THREE.BufferAttribute[] = [], to: THREE.BufferAttribute[] = []; for (const d of b.m) { yield; at.push(pick(d, 3)); } for (const d of b.mn) { yield; to.push(pick(d, 3)); } g.morphAttributes.position = at; g.morphAttributes.normal = to; g.morphTargetsRelative = true; }
  g.setIndex(idx); return g;
}
/** A sheet of `u` by `v` cells from a formula, with its true normals. */
export function sheet(u: number, v: number, at: (a: number, b: number) => N3, flip = false, uv?: (a: number, b: number) => [number, number]): THREE.BufferGeometry {
  const p: number[] = [], n: number[] = [], q: number[] = [], x: number[] = [], e = 1e-3; for (let j = 0; j <= v; j++) for (let i = 0; i <= u; i++) { const a = i / u, b = j / v, c = at(a, b), a0 = at(Math.max(0, a - e), b), a1 = at(Math.min(1, a + e), b); let b0 = at(a, Math.max(0, b - e)), b1 = at(a, Math.min(1, b + e)); let A = [a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]]; if (Math.hypot(A[0], A[1], A[2]) < 1e-7) { const q = b < 0.5 ? b + 0.03 : b - 0.03, c0 = at(Math.max(0, a - e), q), c1 = at(Math.min(1, a + e), q); A = [c1[0] - c0[0], c1[1] - c0[1], c1[2] - c0[2]]; } if (Math.hypot(b1[0] - b0[0], b1[1] - b0[1], b1[2] - b0[2]) < 1e-7) { b0 = at(a, Math.max(0, b - 0.02)); b1 = at(a, Math.min(1, b + 0.02)); } const B = [b1[0] - b0[0], b1[1] - b0[1], b1[2] - b0[2]]; let N = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]]; const l = (Math.hypot(...(N as N3)) || 1) * (flip ? -1 : 1); N = N.map((c2) => c2 / l); p.push(...c); n.push(...N); q.push(...(uv ? uv(a, b) : [a, b])); }
  for (let j = 0; j < v; j++) for (let i = 0; i < u; i++) { const a = j * (u + 1) + i, b = a + 1, c = a + u + 2, d = a + u + 1; if (flip) x.push(a, c, b, a, d, c); else x.push(a, b, c, a, c, d); }
  // (where a sheet runs into one point it has no direction of its own there: it takes its neighbours', or the light on it would be no number at all)
  for (let i = 0; i < n.length; i += 3) if (Math.hypot(n[i], n[i + 1], n[i + 2]) < 0.5) { const j = Math.floor(i / 3 / (u + 1)), k = (i / 3) % (u + 1), s = [0, 0, 0]; for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const y = j + b, z = k + c; if (y < 0 || y > v || z < 0 || z > u) continue; const o = (y * (u + 1) + z) * 3; for (let e = 0; e < 3; e++) s[e] += n[o + e]; } const l = Math.hypot(s[0], s[1], s[2]); for (let e = 0; e < 3; e++) n[i + e] = l > 1e-6 ? s[e] / l : e === 1 ? 1 : 0; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(q, 2)); g.setIndex(x); return g;
}
/** Gives loose parts (a collar, buttons) the bones of the nearest points of the body or the cloth under them. */
export function follow(g: THREE.BufferGeometry, b: Body, bone?: number) {
  const p = g.getAttribute("position"), n = p.count, I = new Uint16Array(n * 4), W = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { if (bone !== undefined) { I[i * 4] = bone; W[i * 4] = 1; continue; } let d = 9, j = 0; const x = p.getX(i), y = p.getY(i), z = p.getZ(i); for (let q = 0; q < b.s.n; q++) { const e = (b.p[q * 3] - x) ** 2 + (b.p[q * 3 + 1] - y) ** 2 + (b.p[q * 3 + 2] - z) ** 2; if (e < d) { d = e; j = q; } } top4(b.w, j * b.k, b.k, I, W, i * 4); }
  g.setAttribute("skinIndex", new THREE.BufferAttribute(I, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(W, 4)); return g;
}

// ---- hair: thin ribbons that turn to the camera, rooted in the skin and moving with it
export const random = (seed: number) => { let s = seed >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export interface Root { p: N3; n: N3; i: N3; b: N3 }
export const roots = (b: Body, count: number, r: () => number, dense: (p: N3, n: N3) => number) => atOnce(rooted(b, count, r, dense));
/** The same, stopping every few milliseconds. */
export function* rooted(b: Body, count: number, r: () => number, dense: (p: N3, n: N3) => number): Generator<void, Root[]> {
  const f = b.s.f, cum: number[] = [], tri: number[] = []; let A = 0; const mid = (a: Float32Array, i: number, j: number, k: number): N3 => [0, 1, 2].map((c) => (a[i * 3 + c] + a[j * 3 + c] + a[k * 3 + c]) / 3) as N3;
  for (let q = 0; q < f.length; q += 4) for (const [x, y, z] of [[0, 1, 2], [0, 2, 3]]) { if (q % 2000 === 0) yield; const i = f[q + x], j = f[q + y], k = f[q + z], P = b.p; if (dense(mid(P, i, j, k), mid(b.n, i, j, k)) <= 0) continue; const ax = P[j * 3] - P[i * 3], ay = P[j * 3 + 1] - P[i * 3 + 1], az = P[j * 3 + 2] - P[i * 3 + 2], bx = P[k * 3] - P[i * 3], by = P[k * 3 + 1] - P[i * 3 + 1], bz = P[k * 3 + 2] - P[i * 3 + 2]; A += Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx); cum.push(A); tri.push(i, j, k); }
  const out: Root[] = []; if (!A) return out; for (let g = 0; out.length < count && g < count * 30; g++) { if (g % 500 === 0) yield; const t = r() * A; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < t) lo = m + 1; else hi = m; } let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w: N3 = [1 - u - v, u, v], i = tri.slice(lo * 3, lo * 3 + 3) as N3, at = (a: Float32Array) => [0, 1, 2].map((c) => a[i[0] * 3 + c] * w[0] + a[i[1] * 3 + c] * w[1] + a[i[2] * 3 + c] * w[2]) as N3, p = at(b.p), n = at(b.n); if (r() < dense(p, n)) out.push({ p, n, i, b: w }); }
  return out;
}
export class Strands {
  private P: number[] = []; private T: number[] = []; private N: number[] = []; private C: number[] = []; private X: number[] = []; private Q: number[] = []; private R: { r: Root; n: number }[] = []; count = 0;
  /** One hair: its line from the root, its width there (m), its colour (linear). */
  add(r: Root, line: N3[], width: number, color: N3) {
    const b = this.P.length / 3, n = line.length, xi = (this.count * 0.61803398875) % 1; line.forEach((p, i) => { const a = line[Math.max(0, i - 1)], c = line[Math.min(n - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) || 1, t = i / (n - 1), w = width * (1 - t * t * 0.75); for (const s of [-1, 1]) { this.P.push(...p); this.T.push((c[0] - a[0]) / l, (c[1] - a[1]) / l, (c[2] - a[2]) / l, s * w); this.N.push(...r.n); this.C.push(...color, t); this.Q.push(xi, width); } if (i) { const k = b + i * 2; this.X.push(k - 2, k - 1, k, k - 1, k + 1, k); } }); this.R.push({ r, n: n * 2 }); this.count++;
  }
  build(b: Body): THREE.BufferGeometry { return atOnce(this.built(b)); }
  /** The same, stopping every few milliseconds. */
  *built(b: Body): Generator<void, THREE.BufferGeometry> {
    const g = new THREE.BufferGeometry(), n = this.P.length / 3, mix = (a: Float32Array, k: number) => { const o = new Float32Array(n * k); let v = 0; for (const { r, n: c } of this.R) { const m = new Float32Array(k); for (let q = 0; q < 3; q++) for (let x = 0; x < k; x++) m[x] += a[r.i[q] * k + x] * r.b[q]; for (let j = 0; j < c; j++) o.set(m, v++ * k); } return o; };
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute("aT", new THREE.Float32BufferAttribute(this.T, 4)); g.setAttribute("aC", new THREE.Float32BufferAttribute(this.C, 4)); g.setAttribute("aQ", new THREE.Float32BufferAttribute(this.Q, 2)); g.setIndex(this.X);
    yield; const w = mix(b.w, b.k), I = new Uint16Array(n * 4), W = new Float32Array(n * 4); for (let i = 0; i < n; i++) { if (i % 1000 === 0) yield; top4(w, i * b.k, b.k, I, W, i * 4); } g.setAttribute("skinIndex", new THREE.BufferAttribute(I, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(W, 4));
    if (b.m.length) { const all: THREE.BufferAttribute[] = []; for (const d of b.m) { yield; all.push(new THREE.BufferAttribute(mix(d, 3), 3)); } g.morphAttributes.position = all; g.morphTargetsRelative = true; } /* (what it was made from goes: some 25 MB) */ for (const k of ["P", "T", "N", "C", "X", "Q", "R"] as const) (this as unknown as Record<string, unknown[]>)[k] = []; return g;
  }
}

// ---- his own shadow: the sun's view of him alone, fine enough for a nose and a brim
export class OwnShadow {
  readonly uniforms: { ownMap: { value: THREE.Texture }; ownM: { value: THREE.Matrix4 }; ownR: { value: THREE.Vector2 } }; private rt: THREE.WebGLRenderTarget; private cam: THREE.OrthographicCamera; private sc = new THREE.Scene();
  constructor(size: number, private w = 0.96, private h = 1.6) {
    const W = Math.round((size * w) / h), z = new THREE.DepthTexture(W, size, THREE.UnsignedIntType); z.compareFunction = THREE.LessEqualCompare; z.minFilter = z.magFilter = THREE.LinearFilter;
    this.rt = depths(W, size, z); this.cam = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.1, 5); this.sc.overrideMaterial = new THREE.MeshDepthMaterial({ colorWrite: false, side: THREE.DoubleSide }); this.uniforms = { ownMap: { value: z }, ownM: { value: new THREE.Matrix4() }, ownR: { value: new THREE.Vector2(0.0024 / w, 0.0024 / h) } };
  }
  draw(r: THREE.WebGLRenderer, who: THREE.Object3D, middle: THREE.Vector3) {
    this.cam.position.copy(middle).addScaledVector(SUN, 2.5); this.cam.lookAt(middle); this.cam.updateMatrixWorld(true); this.sc.children = [who]; const t = r.getRenderTarget(), a = r.autoClear, s = r.shadowMap.enabled; r.shadowMap.enabled = false; r.autoClear = true; r.setRenderTarget(this.rt); r.render(this.sc, this.cam); r.setRenderTarget(t); bare(r, this.rt); r.autoClear = a; r.shadowMap.enabled = s; this.sc.children = [];
    this.uniforms.ownM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(this.cam.projectionMatrix).multiply(this.cam.matrixWorldInverse);
  }
  /** There, though empty: what is drawn with it can be tried out before anybody stands in the sun (shaders/stroke.ts). */
  open(r: THREE.WebGLRenderer) { const t = r.getRenderTarget(); r.setRenderTarget(this.rt); r.clear(); r.setRenderTarget(t); }
  /** How much of the world round them it sees (m): more for somebody who lies down or throws up their arms (they were cut off). */
  box(w: number, h: number) { const c = this.cam, R = this.uniforms.ownR.value; R.x *= this.w / w; R.y *= this.h / h; this.w = w; this.h = h; c.left = -w / 2; c.right = w / 2; c.top = h / 2; c.bottom = -h / 2; c.updateProjectionMatrix(); }
  get size(): [number, number] { return [this.w, this.h]; }
  /** What moves somebody's points besides their bones (cloth that hangs and folds) has to move them here as well, or it would lie in the shade of where it no longer is. `vert`: what stands before the points; `move`, `posed`: before and after the bones, as in `personMaterial`. Points without these attributes read 0. */
  also(key: string, o: { vert: string; move: string; posed: string; uniforms: Record<string, THREE.IUniform> }) {
    const m = this.sc.overrideMaterial!, only = (x: string) => `\n#ifdef USE_SKINNING\n${x}\n#endif\n`; m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, o.uniforms); sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>" + only(o.vert)).replace("#include <begin_vertex>", "#include <begin_vertex>" + only(`mat4 skinMatrix = bindMatrixInverse * (skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW) * bindMatrix; vec3 objectNormal = (skinMatrix * vec4(normal, 0.)).xyz, vNormal = objectNormal; ${o.move}`)).replace("#include <skinning_vertex>", "#include <skinning_vertex>" + only(o.posed)); }; m.customProgramCacheKey = () => "own:" + key; m.needsUpdate = true;
  }
  dispose() { this.rt.dispose(); }
}

// ---- materials
/** `clear`: shade thrown from nearer than this (m) is left to his own shadow; `field`: the light over the ground (stage.ts). */
/** The soft dark patch where somebody stands: what the light from all round loses between their feet. */
let soft: THREE.DataTexture | null = null;
export function contactMaterial(): THREE.MeshBasicMaterial {
  if (!soft) { const n = 32, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.min(1, Math.hypot(x - 15.5, y - 15.5) / 15.5), k = 1 - r; d[(y * n + x) * 4 + 3] = 255 * k * k * (3 - 2 * k); } soft = new THREE.DataTexture(d, n, n); soft.magFilter = soft.minFilter = THREE.LinearFilter; soft.needsUpdate = true; }
  const m = new THREE.MeshBasicMaterial({ map: soft, color: "#04060a", opacity: 0.62, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4 });
  // (many at once: how "high" each is says how strong it is, 1 as a rule, less under somebody who jumps)
  m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vStrong;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvStrong = 1.;\n#ifdef USE_INSTANCING\nvStrong = min(1., length(instanceMatrix[1].xyz));\n#endif"); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vStrong;").replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.a *= vStrong;"); };
  return m;
}
export const contactShape = () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

/** The light where people walk: `map` over the ground of the place, `at`: x from, z from, 1 / width, 1 / depth. What the
 *  materials read is in `u`, shared by everybody made with this field: indoors the room's own light is put there
 *  (rooms/room.ts), from six sides instead of two (from +x, -x, above, below, +z, -z, one tile over the other). */
export interface Field { map: THREE.Texture; at: THREE.Vector4; /** out of doors with six sides as well (six.ts): `six` 0.4, and in `flat` the two halves (above, below) for whoever needs no more: cars, smoke */ six?: number; flat?: THREE.Texture; u?: { uField: { value: THREE.Texture }; uFlat: { value: THREE.Texture }; uFieldAt: { value: THREE.Vector4 }; uFieldK: { value: number }; uFieldSix: { value: number } } }
/** A lit picture close to somebody (an arcade machine's): where it is and whether it is on, its light, which way it looks. Indoors only. */
export const SHINE = { a: { value: new THREE.Vector4() }, c: { value: new THREE.Color() }, n: { value: new THREE.Vector3(0, 0, 1) } };
export const fieldOf = (F: Field) => (F.u ??= { uField: { value: F.map }, uFlat: { value: F.flat ?? F.map }, uFieldAt: { value: F.at }, uFieldK: { value: 9.42 }, uFieldSix: { value: F.six ?? 0 } });
/** All people made with the town's field `T` are lit by another place's from now on (null: by the town's again). */
export function lightPeople(T: Field | undefined, W: Field | null) { if (!T) return; const u = fieldOf(T), f = W ?? T; u.uField.value = f.map; u.uFlat.value = f.flat ?? f.map; u.uFieldSix.value = f.six ?? 0; u.uFieldAt.value = f.at; }
export interface PersonLook { tier: Tier; own: OwnShadow; px: { value: number }; clear?: number; ao?: boolean; field?: Field }
/** All a person's materials start here: his own shadow, the street's shadows from 0.9 m off, his resting shape in `vB`. */
export function personMaterial(L: PersonLook, p: THREE.MeshStandardMaterialParameters, key: string, o: { vert?: string; move?: string; /** once the bones have moved it */ posed?: string; vertMain?: string; late?: string; frag?: string; color?: string; normal?: string; rough?: string; direct?: string; ambient?: string; uniforms?: Record<string, THREE.IUniform> } = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial(p); if (m.transparent) m.forceSinglePass = true; const taps = L.tier === "pc" ? 14 : 6, F = L.field, clear = ((L.clear ?? 0.9) / 130).toFixed(5), out = { value: 0 }, at = o.uniforms?.uAt as { value: THREE.Vector2 } | undefined;
  (m as { onBeforeRender: (...a: unknown[]) => void }).onBeforeRender = (r, _s, _c, _g, q) => { const e = (q as THREE.Object3D).matrixWorld.elements; const k = at ? gone(at.value.x, at.value.y) : gone(e[12], e[14]); if (k !== out.value) { out.value = k; sendAgain(r as THREE.WebGLRenderer); } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, L.own.uniforms, leafSunU, { uPx: L.px, uGone: out }, o.uniforms, F ? { ...fieldOf(F), uShine: SHINE.a, uShineC: SHINE.c, uShineN: SHINE.n } : {});
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nuniform mat4 ownM; uniform float uPx; varying vec3 vOwn; varying vec3 vB; varying vec3 vBn; varying vec3 vWp; ${GONE_V} ${L.ao ? "attribute float aO; varying float vO;" : ""} ${o.vert ?? ""}`).replace("#include <begin_vertex>", "#include <begin_vertex>\n" + (o.move ?? ""))
      .replace("#include <skinning_vertex>", "#include <skinning_vertex>\n" + (o.posed ?? ""))
      .replace("#include <project_vertex>", `#include <project_vertex>\nvGone = uGone; vB = position; vBn = normal; ${o.vertMain ?? ""} vOwn = (ownM * modelMatrix * vec4(transformed + normalize(objectNormal) * .0022, 1.)).xyz; vWp = (modelMatrix * vec4(transformed, 1.)).xyz; ${L.ao ? "vO = aO;" : ""} ${o.late ?? ""}`);
    const dir = THREE.ShaderChunk.lights_fragment_begin.replace("getDirectionalLightInfo( directionalLight, directLight );", "getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= gOwn;").replaceAll("directionalLightShadow.shadowBias", `directionalLightShadow.shadowBias - ${clear}`).replace(/(getDirectionalLightInfo[\s\S]*?)(\n\s*RE_Direct\()/, "$1\ndirectLight.color = max(directLight.color, directionalLight.color * (.85 * gBody * leafSun(vWp)));$2"); /* (between leaves: leafsun.ts) */
    let f = steadyShadow(sh.fragmentShader, L.tier === "pc" ? 12 : 5).replace("#include <common>", `#include <common>
      varying float vGone; varying vec3 vOwn; varying vec3 vB; varying vec3 vBn; varying vec3 vWp; ${L.ao ? "varying float vO;" : ""} ${F ? "\n#define HAS_FIELD\nuniform sampler2D uField; uniform vec4 uFieldAt; uniform float uFieldK, uFieldSix; uniform vec4 uShine; uniform vec3 uShineC, uShineN; vec3 tile6(vec2 u, float i){ vec3 c = texture2D(uField, vec2(u.x, (i + .02 + u.y * .96) / 6.)).rgb; return c * c; }" : ""} uniform sampler2DShadow ownMap; uniform vec2 ownR; float gOwn, gBody = 1.; ${LEAFSUN}
      float ownShade(){ if (vOwn.x < 0. || vOwn.y < 0. || vOwn.x > 1. || vOwn.y > 1. || vOwn.z > 1.) return 1.; float s = 0.; for (int i = 0; i < ${taps}; i++) { float r = sqrt((float(i) + .5) / ${taps}.), a = float(i) * 2.39996; s += texture(ownMap, vec3(vOwn.xy + vec2(cos(a), sin(a)) * r * ownR, vOwn.z - .0004)); } return gBody = s / ${taps}.; }
      float ph(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float pn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ph(i), ph(i + vec2(1., 0.)), f.x), mix(ph(i + vec2(0., 1.)), ph(i + vec2(1., 1.)), f.x), f.y); }
      vec3 bumped(vec3 n, vec3 vp, float h, float k){ vec3 sx = dFdx(vp), sy = dFdy(vp), r1 = cross(sy, n), r2 = cross(n, sx); float d = dot(sx, r1); vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); vec3 q = abs(d) * n - g * k; return dot(q, q) > 1e-30 ? normalize(q) : n; /* (seen edge on there is nothing to divide by: that was a black point) */ }
      ${o.frag ?? ""}`)
      .replace("#include <lights_physical_pars_fragment>", `#include <lights_physical_pars_fragment>\n${o.direct ? `${o.direct}\n#undef RE_Direct\n#define RE_Direct RE_Direct_Own` : ""}`)
      .replace("#include <lights_fragment_begin>", "gOwn = ownShade();\n" + dir);
    f = f.replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\n${GONE_F}`);
    if (o.color) f = f.replace("#include <color_fragment>", "#include <color_fragment>\n" + o.color);
    if (o.rough) f = f.replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n" + o.rough);
    f = f.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nif (!(dot(normal, normal) > .25)) { normal = normalize(vViewPosition); nonPerturbedNormal = normal; }");
    if (o.normal) f = f.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + o.normal);
    const field = F ? `{ vec3 wn = inverseTransformDirection(geometryNormal, viewMatrix); vec2 fu = clamp((vWp.xz - uFieldAt.xy) * uFieldAt.zw, 0., 1.); vec3 fl; if (uFieldSix > .2) { vec3 q = wn * wn; vec3 fx = tile6(fu, wn.x > 0. ? 0. : 1.), fy = tile6(fu, wn.y > 0. ? 2. : 3.), fz = tile6(fu, wn.z > 0. ? 4. : 5.); if (uFieldSix > 1.5 && wn.y > 0.) { /* (a hall whose light comes from one hole far above: a lifted shin or thigh lies under the body and gets little of it) */ float leg = smoothstep(1.02, .82, vB.y); if (leg > 0.) fy = mix(fy, min(fy, (tile6(fu, 0.) + tile6(fu, 1.) + tile6(fu, 4.) + tile6(fu, 5.)) * .30), leg * .85); } fl = q.x * fx + q.y * fy + q.z * fz; /* (near the ground everything round about stands in the way) */ fl *= mix(.84, 1., smoothstep(.0, .7, vB.y)); } else { vec3 fa = texture2D(uField, vec2(fu.x, .008 + fu.y * .484)).rgb, fb = texture2D(uField, vec2(fu.x, .508 + fu.y * .484)).rgb; fl = mix(fb * fb, fa * fa, wn.y * .5 + .5); } fl = pow(fl * uFieldK, vec3(.88)); if (uShine.w > 0. && uFieldSix > .5) { vec3 sd = uShine.xyz - vWp; float sr = dot(sd, sd); sd *= inversesqrt(sr); fl += uShineC * max(0., dot(wn, sd) * .88 + .12) * max(0., -dot(sd, uShineN)) / (sr + .07); } iblIrradiance = fl; radiance *= uFieldSix > .5 ? 1. : clamp(dot(fl, vec3(.36)), .06, 1.); }\n` : "";
    const ao = L.ao ? "{ float q = clamp(vO, 0., 1.); vec3 c = pow(vec3(q), vec3(.93, 1., 1.05)); iblIrradiance *= c; irradiance *= c; radiance *= q; }" : ""; if (o.ambient || field || ao) f = f.replace("#include <lights_fragment_maps>", "#include <lights_fragment_maps>\n" + field + (o.ambient ?? "") + ao);
    /* (for the film: here is somebody. What comes close together on them, an arm along the side, one leg by the other, is in nobody's baked light: stage.ts gives it more shade) */ if (L.tier === "pc" && !m.transparent && !m.alphaToCoverage) f = f.replace("#include <opaque_fragment>", "#include <opaque_fragment>\ngl_FragColor.a = min(gl_FragColor.a, .97);");
    sh.fragmentShader = f;
  };
  m.customProgramCacheKey = () => `person:${key}:${L.tier}:${clear}:${!!F}:${!!L.ao}`; m.name = "person-" + key; return m;
}
export const DIRECT = (body: string) => `void RE_Direct_Own(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) { vec3 L = directLight.direction; ${body} }`;

/** Skin: red light travels furthest under it, so shadows end in a warm edge; two sheens, one broad, one of skin's oil. */
export function skinMaterial(L: PersonLook, map: THREE.Texture, normal: THREE.Texture, ambient = "") {
  return personMaterial(L, { map, normalMap: normal, normalScale: new THREE.Vector2(1, 1), roughness: 0.5, envMapIntensity: 1 }, "skin", {
    frag: "vec3 gFlat; float gOil;", normal: "gFlat = nonPerturbedNormal;",
    rough: "gOil = smoothstep(.03, .0, abs(vB.x)) * smoothstep(1.49, 1.51, vB.y) * smoothstep(1.54, 1.52, vB.y); roughnessFactor = mix(.6, .46, gOil);",
    direct: DIRECT(`float nb = dot(geometryNormal, L), ns = dot(gFlat, L); vec3 w = vec3(.34, .12, .06), n = mix(vec3(nb), vec3(ns), vec3(.75, .4, .25)), d = clamp((n + w) / ((1. + w) * (1. + w)), 0., 1.);
      vec3 sh = pow(vec3(max(gOwn, .002)), vec3(-.2, .0, .04)); vec3 E = directLight.color * sh * d;
      reflectedLight.directDiffuse += E * BRDF_Lambert(material.diffuseContribution);
      PhysicalMaterial q = material; q.roughness = material.roughness * .62; vec3 sp = BRDF_GGX(L, geometryViewDir, geometryNormal, material) * .75 + BRDF_GGX(L, geometryViewDir, geometryNormal, q) * .22; reflectedLight.directSpecular += directLight.color * clamp(nb, 0., 1.) * sp * .62;`),
    ambient,
  });
}
export function hairMaterial(L: PersonLook, shine = 1, sky = 0.9) {
  const m = personMaterial(L, { roughness: 0.6, envMapIntensity: sky, side: THREE.DoubleSide }, `hair${shine}`, {
    vert: "attribute vec4 aT; attribute vec4 aC; attribute vec2 aQ; varying vec3 vT; varying vec4 vC;",
    vertMain: "vT = normalize((modelViewMatrix * vec4((skinMatrix * vec4(aT.xyz, 0.)).xyz, 0.)).xyz); { vec3 sd = normalize(cross(vT, mvPosition.xyz)); float w = abs(aT.w), one = -mvPosition.z * uPx * 1.05, keep = min(1., aQ.y / one * 1.15), W = max(w, one * mix(1., .55, aC.a)) * smoothstep(-.06, .06, keep - aQ.x * .999); mvPosition.xyz += sd * sign(aT.w) * W * .5; gl_Position = projectionMatrix * mvPosition; } vC = aC;",
    frag: "varying vec3 vT; varying vec4 vC; vec3 gT;",
    color: "diffuseColor.rgb = vC.rgb * mix(.45, 1.1, smoothstep(.0, .55, vC.a));",
    normal: "normal = normalize(vNormal); gT = normalize(vT);", ambient: "irradiance *= vec3(1.3, 1.24, 1.14); iblIrradiance *= vec3(1.3, 1.24, 1.14);",
    direct: DIRECT(`float tl = dot(gT, L), dn = dot(geometryNormal, L), k = clamp(dn * .65 + .35, 0., 1.); reflectedLight.directDiffuse += directLight.color * sqrt(max(0., 1. - tl * tl)) * k * BRDF_Lambert(material.diffuseContribution);
      vec3 H = normalize(L + geometryViewDir); float a = dot(gT, H) - .06, b = dot(gT, H) + .1; reflectedLight.directSpecular += directLight.color * k * (pow(max(0., 1. - a * a), 60.) * ${(0.045 * shine).toFixed(4)} + pow(max(0., 1. - b * b), 14.) * .1 * material.diffuseContribution);`),
  });
  return m;
}
/** A wet brown eye: the iris lies under the clear front, so it shifts as you look round it. */
export function eyeMaterial(L: PersonLook, iris: [N3, N3]) {
  const v = (c: N3) => `vec3(${c.map((x) => x.toFixed(4)).join(",")})`;
  return personMaterial(L, { roughness: 0.06, envMapIntensity: 1.1 }, "eye", {
    vert: "varying vec3 vE; varying vec3 vVe;", vertMain: "vE = position; vVe = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz - position;", frag: "varying vec3 vE; varying vec3 vVe;",
    color: `vec3 e = normalize(vE), ve = normalize(vVe); vec2 p = e.xy - ve.xy / max(ve.z, .35) * .055 * smoothstep(.42, .2, length(e.xy)); float d = length(p) / .385, an = atan(p.y, p.x); float fib = pn(vec2(an * 13., d * 2.2)) * .6 + pn(vec2(an * 31., d * 4.)) * .4;
      vec3 ir = mix(${v(iris[0])}, ${v(iris[1])}, smoothstep(.95, .42, d) * (.35 + .9 * fib)); ir *= mix(1., .25, smoothstep(.78, 1., d)); ir = mix(vec3(.004), ir, smoothstep(.36, .41, d));
      float vein = pn(vec2(e.y * 26. + pn(e.xy * 9.) * 3., e.x * 7.)); vec3 sc = mix(vec3(.62,.55,.49), vec3(.6,.36,.3), smoothstep(.62, .95, vein) * smoothstep(.45, .85, abs(e.x)) * .55 + smoothstep(.62, .95, abs(e.x)) * .4);
      diffuseColor.rgb = mix(ir, sc, smoothstep(.95, 1.1, d)) ; float lid = smoothstep(.56, .08, e.y) * mix(.62, 1., smoothstep(-.62, -.3, e.y)) * mix(.5, 1., smoothstep(.9, .5, abs(e.x))); diffuseColor.rgb *= mix(.22, 1., lid);`,
    ambient: "float up = smoothstep(.1, .75, reflect(-geometryViewDir, geometryNormal).y); radiance *= mix(1., .35, up);",
  });
}
/** A height picture as a normal map, with its smaller sizes. */
export function normalFrom(r: THREE.WebGLRenderer, t: THREE.Texture, size: number, k: number): THREE.Texture {
  const rt = new THREE.WebGLRenderTarget(size, size, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, anisotropy: 8 });
  const m = new THREE.ShaderMaterial({ uniforms: { t: { value: t } }, depthTest: false, depthWrite: false, vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }", fragmentShader: `varying vec2 v; uniform sampler2D t; float h(float x, float y){ return texture2D(t, v + vec2(x, y) / ${size}.).r; } void main(){ float x = (h(1., 1.) + 2. * h(1., 0.) + h(1., -1.) - h(-1., 1.) - 2. * h(-1., 0.) - h(-1., -1.)) / 8., y = (h(1., 1.) + 2. * h(0., 1.) + h(-1., 1.) - h(1., -1.) - 2. * h(0., -1.) - h(-1., -1.)) / 8.; gl_FragColor = vec4(normalize(vec3(-x * ${k.toFixed(2)}, -y * ${k.toFixed(2)}, 1.)) * .5 + .5, 1.); }` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(); q.frustumCulled = false; s.add(q); const a = r.getRenderTarget(); r.setRenderTarget(rt); r.render(s, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)); r.setRenderTarget(a); m.dispose(); q.geometry.dispose(); return still(rt.texture);
}

// ---- speech: how open, wide, round and closed a mouth is, a hundred times a second, from the recording itself
export interface Speech { rate: number; n: number; open: Float32Array; wide: Float32Array; round: Float32Array; teeth: Float32Array; loud: Float32Array; /** (cast/lips.ts, from the line's own words:) lips closed; the words that count; a question; when the last word ends (s) */ press?: Float32Array; beat?: Float32Array; /** what a hand may say with such a word (by its place in `beat`) */ signs?: Record<number, string>; asks?: boolean; ends?: number }
export function speechFrom(x: Float32Array, sr: number): Speech {
  const hop = Math.round(sr / 100), n = Math.ceil(x.length / hop), bands = [[250, 700], [700, 1300], [1500, 2900], [4200, 9000]], E = bands.map(() => new Float32Array(n)), loud = new Float32Array(n);
  bands.forEach(([a, b], k) => { const f = Math.sqrt(a * b), w = (2 * Math.PI * Math.min(f, sr * 0.45)) / sr, al = Math.sin(w) / (2 * (f / (b - a))), a0 = 1 + al, b0 = al / a0, a1 = (-2 * Math.cos(w)) / a0, a2 = (1 - al) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const y = b0 * (x[i] - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = y; E[k][(i / hop) | 0] += y * y; } });
  let mx = 1e-9; for (let i = 0; i < n; i++) { for (const e of E) e[i] = Math.sqrt(e[i] / hop); loud[i] = E[0][i] + E[1][i] + E[2][i]; mx = Math.max(mx, loud[i]); }
  const o: Speech = { rate: 100, n, open: new Float32Array(n), wide: new Float32Array(n), round: new Float32Array(n), teeth: new Float32Array(n), loud: new Float32Array(n) }, smooth = (a: Float32Array, k: number) => { const b = a.slice(); for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let j = -k; j <= k; j++) if (i + j >= 0 && i + j < n) { const q = k + 1 - Math.abs(j); s += b[i + j] * q; w += q; } a[i] = s / w; } return a; };
  for (let i = 0; i < n; i++) { const l = Math.min(1, (loud[i] / mx) * 1.7), s = E[0][i] + E[1][i] + E[2][i] + 1e-6, hiss = E[3][i] / (s + E[3][i]), f = E[2][i] / s, a = E[1][i] / s; o.loud[i] = l; const v = Math.pow(l, 0.6) * (1 - Math.min(1, hiss * 1.6)); o.open[i] = v * (0.35 + 1.25 * a); o.wide[i] = v * Math.min(1, Math.max(0, f - 0.16) * 3.2); o.round[i] = v * Math.min(1, Math.max(0, 0.3 - a) * 1.6 + Math.max(0, 0.14 - f) * 3); o.teeth[i] = Math.min(1, Math.max(0, hiss - 0.3) * 1.8) * Math.min(1, l * 3 + E[3][i] / mx); }
  smooth(o.open, 3); smooth(o.wide, 4); smooth(o.round, 4); smooth(o.teeth, 3); smooth(o.loud, 8); return o;
}
