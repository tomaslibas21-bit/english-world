// The one net of points that everybody of the cast shares (tools/real/cast.py): its faces, bones, picture and expressions
// are worked out once, the rounding off too, so another person costs little more than their own points.
import * as THREE from "three";
import { Pack, normals, refine, type Surf } from "../person";

export type N3 = [number, number, number];
export type F32 = Float32Array<ArrayBuffer>;
/** Where things are on somebody. Left side only; the right one mirrors it. */
export interface Marks { joints: N3[]; hc: N3; eye: { c: N3; r: number }; /** the inner and the outer corner of the eye; how high the lids' edges are in the middle, above and below */ corners: [N3, N3]; lids: [number, number]; /** the lips' line, half its width, how far forward teeth and lips reach */ mouth: { y: number; w: number; z: number; lip: number }; lobe: N3; ear: { lo: N3; hi: N3 }; top: number; tips: N3[]; foot: { lo: N3; hi: N3 } }
export interface Clip { n: number; sec: number; q: F32; m: F32 }
interface Info { bones: string[]; parents: number[]; swap: number[]; half: number; morphs: Record<string, number>; moves: Record<string, { n: number; sec: number }>; jaw: Record<"teethL" | "tongue", N3>; /** five rings of points round the left eye, from the lids' inner edge outwards, each from the middle of the upper lid to the outer corner and round */ lids: number[][]; template: Marks; tall: number }
/** A part of the net, rounded off `steps` times: which old points each new one is made of (`from`, `share`, from `at[i]` on). */
export interface Part { surf: Surf; /** the shared body's points: things are placed by these, on everybody alike */ q: F32; at: Uint32Array; from: Uint32Array; share: F32; si: Uint16Array<ArrayBuffer>; sw: F32; ao: F32; /** the picture's points and faces, where the part has them */ t?: Surf; uv?: F32; /** a point of the net -> the same one here */ of: Map<number, number> }
export interface Person { tall: number; man: boolean; marks: Marks; /** every point of the net */ p: F32 }

const ident = (n: number) => { const a = new Float32Array(n * n); for (let i = 0; i < n; i++) a[i * n + i] = 1; return a; }; void ident;
export class Net {
  readonly info: Info; readonly n: number; readonly q: F32; readonly other: Uint32Array; private w: F32; private ao: F32; readonly clips: Record<string, Clip> = {}; readonly names: string[]; private moves: F32[]; private faces: Record<string, Uint32Array> = {}; private uv: F32; private parts = new Map<string, Part>();
  private static made = new Map<string, Promise<Net>>();
  static load(url: string) { let p = Net.made.get(url); if (!p) { Net.made.set(url, (p = Pack.load(url).then((k) => new Net(k)))); p.catch(() => Net.made.delete(url)); } return p; }
  private constructor(pk: Pack) {
    const I = (this.info = pk.info as unknown as Info), H = I.half, bits = pk.raw("mid"), mid = (i: number) => (bits[i >> 3] >> (7 - (i & 7))) & 1, k = I.bones.length; let n = H; const other = (this.other = new Uint32Array(H)); for (let i = 0; i < H; i++) other[i] = mid(i) ? i : n++; this.n = n;
    { const raw = pk.raw("p"), [lo, s] = (pk.info.arrays as unknown as Record<string, [N3, N3]>).p_q, h = new Float32Array(H * 3); for (let c = 0; c < 3; c++) { let a = 0; for (let i = 0; i < H; i++) { a = (a + raw[c * H + i] - 32768) & 65535; h[i * 3 + c] = lo[c] + (a / 16383) * s[c]; } } this.q = this.whole(h); }
    const w = (this.w = new Float32Array(n * k)), wi = pk.raw("wi"), ww = pk.raw("ww"), ra = pk.raw("ao"), ao = (this.ao = new Float32Array(n)); for (let i = 0; i < H; i++) { const j = other[i]; ao[i] = ao[j] = ra[i] / 255; for (let q = 0; q < 3; q++) { const b = wi[q * H + i], v = ww[q * H + i] / 255; if (j === i) { w[i * k + b] += v / 2; w[i * k + I.swap[b]] += v / 2; } else { w[i * k + b] += v; w[j * k + I.swap[b]] += v; } } }
    const both = (f: Uint32Array, flat = false) => { const o = new Uint32Array(f.length * 2); o.set(f); for (let i = 0; i < f.length; i += 4) { const m = (x: number) => (flat ? x : other[x]), r = f[i + 2] === f[i + 3] ? [f[i], f[i + 2], f[i + 1], f[i + 1]] : [f[i], f[i + 3], f[i + 2], f[i + 1]]; for (let j = 0; j < 4; j++) o[f.length + i + j] = m(r[j]); } return o; };
    for (const s of ["skin", "suit", "tongue"]) this.faces[s] = both(pk.list(s + "_f")); this.faces.picture = both(pk.list("skin_t"), true);
    { const u = pk.raw("uv"), m = u.length / 2; this.uv = new Float32Array(m * 2); for (let c = 0; c < 2; c++) { let a = 0; for (let i = 0; i < m; i++) { a = (a + u[c * m + i] - 32768) & 65535; this.uv[i * 2 + c] = a / 16383; } } }
    this.names = Object.keys(I.morphs); this.moves = this.names.map((m) => { const di = pk.raw(`m_${m}_i`), q = pk.raw(`m_${m}`), s = I.morphs[m], o = new Float32Array(n * 3), c = di.length; let i = 0; for (let j = 0; j < c; j++) { i += di[j]; for (let a = 0; a < 3; a++) { const v = q[a * c + j] * s; o[i * 3 + a] = v; if (other[i] !== i) o[other[i] * 3 + a] = a ? v : -v; else if (!a) o[i * 3] = 0; } } return o; });
    const S = 22; for (const [m, c] of Object.entries(I.moves)) { const r = pk.raw("mv_" + m), mm = pk.raw("mm_" + m), q = new Float32Array(c.n * S * 4), v = new Float32Array(c.n * 3); let a = 0, x = 0; for (let b = 0; b < S; b++) for (let e = 0; e < 4; e++) for (let i = 0; i < c.n; i++) { a = (a + r[x++] - 32768) & 65535; q[(i * S + b) * 4 + e] = (a > 32767 ? a - 65536 : a) / 32767; } for (let e = 0; e < 3; e++) for (let i = 0; i < c.n; i++) v[i * 3 + e] = (mm[e * c.n + i] - 32768) / 10000; this.clips[m] = { ...c, q, m: v }; }
  }
  /** A half's points and their mirror images. */
  private whole(h: Float32Array): F32 { const o = new Float32Array(this.n * 3); for (let i = 0; i < this.info.half; i++) { const j = this.other[i]; if (j === i) h[i * 3] = 0; for (let c = 0; c < 3; c++) { o[j * 3 + c] = h[i * 3 + c] * (c ? 1 : -1); o[i * 3 + c] = h[i * 3 + c]; } } return o; }
  async person(url: string): Promise<Person> {
    const pk = await Pack.load(url), I = pk.info as unknown as Marks & { man: boolean; tall: number; step: number }, H = this.info.half, d = pk.raw("d"), e = pk.raw("e"), k = I.tall / this.info.tall, h = new Float32Array(H * 3); let x = 0; for (let c = 0; c < 3; c++) { let a = 0; for (let i = 0; i < H; i++) { const v = d[c * H + i]; a += v === 255 ? e[x++] - 32768 : v - 128; h[i * 3 + c] = this.q[i * 3 + c] * k + a * I.step; } }
    return { tall: I.tall, man: I.man, marks: I, p: this.whole(h) };
  }
  /** Part `name` of the net, rounded off `steps` times; made once. */
  part(name: "skin" | "suit" | "tongue", steps: number): Part {
    const key = name + steps; let P = this.parts.get(key); if (P) return P; const f = this.faces[name], k = this.info.bones.length, map = new Map<number, number>(), id: number[] = [], g = f.map((v) => { let j = map.get(v); if (j === undefined) { j = id.length; id.push(v); map.set(v, j); } return j; }), m = id.length, pick = (a: Float32Array, c: number) => { const o = new Float32Array(m * c); id.forEach((v, i) => { for (let y = 0; y < c; y++) o[i * c + y] = a[v * c + y]; }); return o; };
    let s: Surf = { n: m, f: g }, w = pick(this.w, k), ao = pick(this.ao, 1), rows: Map<number, number>[] = id.map((v) => new Map([[v, 1]])), t: Surf | undefined, uv: F32 | undefined; if (name === "skin") { t = { n: this.uv.length / 2, f: this.faces.picture }; uv = this.uv; }
    for (let z = 0; z < steps; z++) { const old = rows, st = stencil(s), r = refine(s, [{ a: w, k }, { a: ao, k: 1 }]); s = r.s; w = r.sets[0].a as F32; ao = r.sets[1].a as F32; rows = st.map((l) => { const o = new Map<number, number>(); for (const [i, v] of l) for (const [j, u] of old[i]) o.set(j, (o.get(j) ?? 0) + u * v); return o; }); if (t && uv) { const q = refine(t, [{ a: uv, k: 2 }], true); t = q.s; uv = q.sets[0].a as F32; } }
    const at = new Uint32Array(s.n + 1); rows.forEach((r, i) => (at[i + 1] = at[i] + r.size)); const from = new Uint32Array(at[s.n]), share = new Float32Array(at[s.n]); { let x = 0; for (const r of rows) for (const [i, v] of r) { from[x] = i; share[x++] = v; } }
    const si = new Uint16Array(s.n * 4), sw = new Float32Array(s.n * 4); for (let i = 0; i < s.n; i++) { let sum = 0; for (let j = 0; j < 4; j++) { let b = -1, v = 1e-4; for (let y = 0; y < k; y++) { const u = w[i * k + y]; if (u > v) { v = u; b = y; } } if (b < 0) break; si[i * 4 + j] = b; sw[i * 4 + j] = v; sum += v; w[i * k + b] = 0; } if (sum > 0) for (let j = 0; j < 4; j++) sw[i * 4 + j] /= sum; else sw[i * 4] = 1; }
    P = { surf: s, q: new Float32Array(0), at, from, share, si, sw, ao, t, uv, of: map }; P.q = this.put(P, this.q); this.parts.set(key, P); return P;
  }
  /** `p` (every point of the net) as the points of `P`. */
  put(P: Part, p: Float32Array): F32 { const n = P.surf.n, o = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = P.at[i]; j < P.at[i + 1]; j++) { const a = P.from[j] * 3, s = P.share[j]; o[i * 3] += p[a] * s; o[i * 3 + 1] += p[a + 1] * s; o[i * 3 + 2] += p[a + 2] * s; } return o; }
  /** One number for each point of the net as one for each of `P`. */
  put1(P: Part, v: Float32Array): F32 { const n = P.surf.n, o = new Float32Array(n); for (let i = 0; i < n; i++) for (let j = P.at[i]; j < P.at[i + 1]; j++) o[i] += v[P.from[j]] * P.share[j]; return o; }
  private faceMoves = new Map<Part, { d: F32[]; n: F32[] }>();
  /** The expressions on `P`: how its points and its directions move. */
  morphs(P: Part) { let M = this.faceMoves.get(P); if (!M) { const n0 = normals(P.surf, P.q), d = this.moves.map((m) => this.put(P, m)), n = d.map((m) => { const q = P.q.slice(); for (let i = 0; i < q.length; i++) q[i] += m[i]; const r = normals(P.surf, q); for (let i = 0; i < r.length; i++) r[i] -= n0[i]; return r as F32; }); this.faceMoves.set(P, (M = { d, n })); } return M; }
  bone(b: string) { return this.info.bones.indexOf(b); }
  /** Ring `r` round the left (`s` 1) or right (-1) eye, as points of `P`. */
  lid(P: Part, r: number, s: number) { return this.info.lids[r].map((v) => P.of.get(s > 0 ? v : this.other[v])!); }
}
/** One step of rounding (person.ts refine) as shares of the old points. */
function stencil(s: Surf): [number, number][][] {
  const { n, f } = s, nf = f.length / 4, map = new Map<number, number>(), U: number[] = [], V: number[] = [], F0: number[] = [], F1: number[] = [], cn = new Uint8Array(nf);
  for (let i = 0; i < nf; i++) { const c = f[i * 4 + 2] === f[i * 4 + 3] ? 3 : 4; cn[i] = c; for (let j = 0; j < c; j++) { const a = f[i * 4 + j], b = f[i * 4 + ((j + 1) % c)], key = a < b ? a * n + b : b * n + a, e = map.get(key); if (e === undefined) { map.set(key, U.length); U.push(a); V.push(b); F0.push(i); F1.push(-1); } else F1[e] = i; } }
  const ne = U.length, O: Map<number, number>[] = Array.from({ length: n + ne + nf }, () => new Map()), add = (i: number, j: number, w: number) => O[i].set(j, (O[i].get(j) ?? 0) + w), val = new Uint16Array(n), rim = new Uint8Array(n); for (let e = 0; e < ne; e++) { val[U[e]]++; val[V[e]]++; if (F1[e] < 0) { rim[U[e]]++; rim[V[e]]++; } }
  for (let i = 0; i < nf; i++) for (let j = 0; j < cn[i]; j++) add(n + ne + i, f[i * 4 + j], 1 / cn[i]);
  for (let e = 0; e < ne; e++) { if (F1[e] < 0) { add(n + e, U[e], 0.5); add(n + e, V[e], 0.5); } else { add(n + e, U[e], 0.25); add(n + e, V[e], 0.25); for (const q of [F0[e], F1[e]]) for (let j = 0; j < cn[q]; j++) add(n + e, f[q * 4 + j], 0.25 / cn[q]); } }
  const Q: Map<number, number>[] = Array.from({ length: n }, () => new Map()), qa = (i: number, j: number, w: number) => Q[i].set(j, (Q[i].get(j) ?? 0) + w); for (let i = 0; i < nf; i++) for (let j = 0; j < cn[i]; j++) { const p = f[i * 4 + j]; if (!rim[p]) for (let x = 0; x < cn[i]; x++) qa(p, f[i * 4 + x], 1 / cn[i]); } for (let e = 0; e < ne; e++) { const u = U[e], v = V[e]; if (F1[e] < 0) { qa(u, v, 1); qa(v, u, 1); } else { if (!rim[u]) { qa(u, u, 1); qa(u, v, 1); } if (!rim[v]) { qa(v, u, 1); qa(v, v, 1); } } }
  for (let i = 0; i < n; i++) { if (!val[i] || (rim[i] && rim[i] !== 2)) add(i, i, 1); else if (rim[i]) { add(i, i, 0.75); for (const [j, w] of Q[i]) add(i, j, w / 8); } else { const v = val[i]; add(i, i, (v - 3) / v); for (const [j, w] of Q[i]) add(i, j, w / v / v); } }
  return O.map((m) => [...m]);
}
/** A drawable shape of `P`'s faces that `keep` lets through, its points `p`; what everybody shares is shared on the graphics chip too. */
export function shapeOf(P: Part, p: F32, n: Float32Array, keep: (face: number) => boolean, M?: { d: F32[]; n: F32[] }): THREE.BufferGeometry {
  const f = P.surf.f, t = P.t, map = new Map<number, number>(), id = new Int32Array(f.length).fill(-1), A: number[] = [], T: number[] = [], idx: number[] = [];
  for (let i = 0; i < f.length; i += 4) { if (!keep(i / 4)) continue; for (let j = 0; j < 4; j++) { const key = f[i + j] * 262144 + (t ? t.f[i + j] : 0); let v = map.get(key); if (v === undefined) { v = A.length; map.set(key, v); A.push(f[i + j]); T.push(t ? t.f[i + j] : 0); } id[i + j] = v; } idx.push(id[i], id[i + 1], id[i + 2]); if (f[i + 2] !== f[i + 3]) idx.push(id[i], id[i + 2], id[i + 3]); }
  const g = new THREE.BufferGeometry(), c = A.length, pick = (a: ArrayLike<number>, k: number) => { const o = new Float32Array(c * k); for (let i = 0; i < c; i++) for (let x = 0; x < k; x++) o[i * k + x] = a[A[i] * k + x]; return o; };
  g.setAttribute("position", new THREE.BufferAttribute(pick(p, 3), 3)); g.setAttribute("normal", new THREE.BufferAttribute(pick(n, 3), 3)); g.setAttribute("aO", new THREE.BufferAttribute(pick(P.ao, 1), 1)); g.setAttribute("skinWeight", new THREE.BufferAttribute(pick(P.sw, 4), 4)); g.setAttribute("skinIndex", new THREE.BufferAttribute(Uint16Array.from(pick(P.si, 4)), 4)); g.setAttribute("aQ", new THREE.BufferAttribute(pick(P.q, 3), 3));
  if (t && P.uv) { const o = new Float32Array(c * 2); T.forEach((v, i) => { o[i * 2] = P.uv![v * 2]; o[i * 2 + 1] = P.uv![v * 2 + 1]; }); g.setAttribute("uv", new THREE.BufferAttribute(o, 2)); }
  if (M) { g.morphAttributes.position = M.d.map((d) => new THREE.BufferAttribute(pick(d, 3), 3)); g.morphAttributes.normal = M.n.map((d) => new THREE.BufferAttribute(pick(d, 3), 3)); g.morphTargetsRelative = true; } g.setIndex(idx); return g;
}
