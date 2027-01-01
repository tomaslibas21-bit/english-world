// The realistic look's scenery kit (style "cinematic", see style.ts). Every static piece is a surface patch: a grid of
// points or a flat polygon, with texture coordinates in metres and a rectangle of its own in one light map. The shapes
// are code (nothing to download); only the light that Blender's path tracer worked out for them is a picture
// (tools/real/bake.py), so soft shade, bounce light and contact shadows cost one texture lookup.
import * as THREE from "three";
import { SIDE, squared, type Squares } from "./squares";
import { atOnce } from "./turns";
import { high, loose, thin } from "./view";

export type V3 = [number, number, number];
export type RGB = [number, number, number];
export interface PieceOpts {
  /** colour multiplied into the surface's texture (linear) */
  tint?: RGB;
  /** how much fuller its colour is drawn than the light program takes it to be: for what always lies in deep shade, where the eye (and a photograph) opens up */
  lift?: RGB;
  /** light map texels per metre */
  lm?: number;
  /** turn the texture a quarter */
  rot?: boolean;
  /** shift of the texture (metres), so neighbours differ */
  off?: [number, number];
  /** how far the soft shadow extends beyond the foot, in metres */
  reach?: number;
  /** no shadow from this piece */
  noCast?: boolean;
  /** too far for the live sun's shadows: the light map holds its sunlight too */
  far?: boolean;
  /** drawn as a mesh of its own of this name, so that it can be put away (a game's scene needs its place) */
  part?: string;
  /** a small part: only drawn when near */
  fine?: boolean;
  /** seen from the other side (the rows run left) */
  flip?: boolean;
  /** not drawn (it keeps its place in the light map, so nobody has to bake again) */
  gone?: boolean;
  /** a part of a picture sheet laid over the whole piece instead of the surface: from u, v to u, v (v up) */
  pic?: [number, number, number, number];
  /** a small thing left out on phones (it keeps its place in the light map) */
  pc?: boolean;
  /** how dark each point of a row is (grids; 1: as the tint): the valleys between slats are too narrow for the light map */
  shade?: number[];
  /** a colour of its own for each point (three numbers, multiplied into the tint; grids): joints between stones, each stone its own tone (west/stone.ts) */
  cols?: number[];
  /** where each point lies in the surface's picture (m, two numbers; grids), instead of along the rows */
  uvs?: number[];
  /** on phones, where the ones beside it are left out (`pc`), this leaf is so many times wider (grids of three points a row) */
  wider?: number;
  /** its rims are edges of something: in rooms the material rounds them off by a few millimetres, so that they catch the light (boxes and boards without a cut edge of their own) */
  rims?: boolean;
  /** where each point of a row lies in the light map (grids; 0 to 1), and how wide the piece counts there (m): so narrow valleys take the light of what stands beside them */
  flat?: { at: number[]; w: number };
  /** cloth that moves in the wind (it is only drawn so: the piece and its place in the light map stay as they are). `amp`: how far its free end goes (m);
   *  `how`: "hem" (hangs from its last row, the first row is free), "belly" (held at both ends), "lift" (a roof of cloth, a little up and down); `seed`: its own
   *  beat, 0 to 1 (pieces that belong together share one; without it each has another); `cut`: what
   *  hangs on a washing line: 1 shirt, 2 trousers, 3 dress, 4 towel, 5 sheet (the rest of the piece isn't drawn) */
  sway?: { amp: number; how?: "hem" | "belly" | "lift"; seed?: number; cut?: number; /** which way it swings (in the current frame), for strips side by side that are bent differently; else across itself */ dir?: V3 };
}
export interface Piece { /** how each point moves in the wind (swaying) */ sw?: { d: number[]; k: number[]; c: number[] }; /** points a row (grids) */ wide?: number; /** its rows close to a ring */ ring?: boolean; mat: string; pos: number[]; nor: number[]; uv: number[]; st: number[]; idx: number[]; w: number; h: number; o: PieceOpts; x: number; y: number; pw: number; ph: number }

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const norm = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** the points of the surface that is being made, one after the other */
let spare = new Float64Array(1536);

/** Woods: their grain runs along the longer side of a piece, unless it says otherwise (`rot`), and each piece is cut from another board (`off`). */
const GRAINED = new Set(["wood", "drift"]), chance = (p: V3): [number, number] => { const f = (a: number, b: number, c: number) => { const s = Math.sin(p[0] * a + p[1] * b + p[2] * c) * 43758.5453; return Math.round((s - Math.floor(s)) * 64) / 16; }; return [f(12.99, 78.23, 37.72), f(39.35, 11.14, 83.16)]; };

/** Random numbers that come out the same every time (the light map belongs to these exact shapes). */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** For phones: a curved piece with every other of its points, where nobody sees the difference (short edges, still enough of them round a
 *  turn). Its light and its pictures stay where they are. */
export function thinner(p: Piece, again: unknown = 0): Piece {
  if (p.o.wider && p.wide === 3 && again !== true) { const s = p.o.wider, pos = p.pos.slice(); for (let j = 0; j < pos.length; j += 9) for (let c = 0; c < 3; c++) { const m = pos[j + 3 + c]; pos[j + c] = m + (pos[j + c] - m) * s; pos[j + 6 + c] = m + (pos[j + 6 + c] - m) * s; } p = { ...p, pos, o: { ...p.o, wider: undefined } }; }
  const n = p.wide, m = n ? p.pos.length / 3 / n : 0; if (!n || p.o.cols || p.o.flat || (n < 8 && m < 5)) return p; p.ring ??= n > 6 && Math.hypot(p.pos[0] - p.pos[n * 3 - 3], p.pos[1] - p.pos[n * 3 - 2], p.pos[2] - p.pos[n * 3 - 1]) < 1e-4; const at = (i: number) => [p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]] as V3, tol = p.mat === "leafy2" ? 0.035 * Math.max(p.w, p.h) : Math.max(0.0028, Math.min(0.007, 0.011 * Math.max(p.w, p.h)));
  // (a point may go where the shape hardly bends there; slats keep theirs: two at each corner)
  const flat = (a: number, b: number, c: number) => { const A = at(a), B = at(b), C = at(c), d = sub(C, A), l = len(d); return l < 1e-6 ? len(sub(B, A)) : len(cross(sub(B, A), d)) / l; }, keepU = (i: number) => { let q = 0; for (let j = 0; j < m; j++) q = Math.max(q, flat(j * n + i - 1, j * n + i, j * n + i + 1)); return q > tol; }, keepV = (j: number) => { let q = 0; for (let i = 0; i < n; i++) q = Math.max(q, flat((j - 1) * n + i, j * n + i, (j + 1) * n + i)); return q > tol; };
  const U: number[] = [], V: number[] = [], cu = n >= (again === true ? 13 : 8), cv = m >= 5; for (let i = 0; i < n; i++) if (!cu || i % 2 === 0 || i === n - 1 || keepU(i)) U.push(i); for (let j = 0; j < m; j++) if (!cv || j % 2 === 0 || j === m - 1 || keepV(j)) V.push(j); if (U.length === n && V.length === m) return p;
  const pick = (a: number[], w: number) => { const o: number[] = []; for (const j of V) for (const i of U) for (let c = 0; c < w; c++) o.push(a[(j * n + i) * w + c]); return o; }, idx: number[] = [], N = U.length; for (let j = 0; j < V.length - 1; j++) for (let i = 0; i < N - 1; i++) { const q = j * N + i; if (p.o.flip) idx.push(q, q + N, q + 1, q + 1, q + N, q + N + 1); else idx.push(q, q + 1, q + N, q + 1, q + N + 1, q + N); } const r: Piece = { ...p, wide: N, pos: pick(p.pos, 3), nor: pick(p.nor, 3), uv: pick(p.uv, 2), st: pick(p.st, 2), idx }; return again === true ? r : thinner(r, true);
}

/** The same piece as far as one sees it from far away, on the points it has: nothing of it if it is thinner than `small` metres, and of curved ones only the lines without which it would look
 *  more than `off` metres different. */
function sketched(p: Piece, small: number, off: number): number[] {
  if (p.mat === "roca" && off > 0.011) off *= 2.6; /* (rough rock far off: no line of it is straight, and nobody knows where it was) */
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let a = 0; a < p.pos.length; a++) { const c = a % 3; lo[c] = Math.min(lo[c], p.pos[a]); hi[c] = Math.max(hi[c], p.pos[a]); } if ([0, 1, 2].map((c) => hi[c] - lo[c]).sort((a, b) => b - a)[1] < small) return [];
  const n = p.wide, m = n ? p.pos.length / 3 / n : 0; if (!n || p.o.flat || (n < 4 && m < 4) || p.idx.length !== (n - 1) * (m - 1) * 6) return p.idx; const P = p.pos;
  /** which lines stay: `a` how many there are, `b` how many points each has, `at` where point j of line i is */
  const keep = (a: number, b: number, at: (i: number, j: number) => number) => { const o = [0]; let i = 0; while (i < a - 1) { let k = i + 1; for (; k < a - 1 && k - i < 12; k++) { let bad = false; for (let j = 0; j < b && !bad; j++) { const u = at(i, j) * 3, v = at(k + 1, j) * 3, dx = P[v] - P[u], dy = P[v + 1] - P[u + 1], dz = P[v + 2] - P[u + 2], l = dx * dx + dy * dy + dz * dz; for (let q = i + 1; q <= k; q++) { const w = at(q, j) * 3, x = P[w] - P[u], y = P[w + 1] - P[u + 1], z = P[w + 2] - P[u + 2], t = l > 1e-10 ? Math.max(0, Math.min(1, (x * dx + y * dy + z * dz) / l)) : 0; if ((x - dx * t) ** 2 + (y - dy * t) ** 2 + (z - dz * t) ** 2 > off * off) { bad = true; break; } } } if (bad) break; } o.push(k); i = k; } return o; };
  let U = keep(n, m, (i, j) => j * n + i); const V = keep(m, n, (j, i) => j * n + i); if (n > 4 && U.length < 4 && Math.hypot(P[0] - P[n * 3 - 3], P[1] - P[n * 3 - 2], P[2] - P[n * 3 - 1]) < 1e-4) U = [0, Math.round((n - 1) / 3), Math.round(((n - 1) * 2) / 3), n - 1]; /* (round things stay round about) */
  if (U.length === n && V.length === m) return p.idx; const o: number[] = []; for (let j = 0; j < V.length - 1; j++) for (let i = 0; i < U.length - 1; i++) { const a = V[j] * n + U[i], b = V[j] * n + U[i + 1], c = V[j + 1] * n + U[i], d = V[j + 1] * n + U[i + 1]; if (p.o.flip) o.push(a, c, b, b, c, d); else o.push(a, b, c, b, d, c); } return o;
}
/** From where on the sketches are drawn (m from the nearest corner of a cell), what is left out there and how far off a curve may be: about one point of a phone's screen. */
export const SKETCH = [[24, 0.012, 0.01], [60, 0.036, 0.03]] as const;
/** The same for fruit, handles and other small things: they go out at 30 m anyway, so theirs begins nearer. */
export const SKETCH_FINE = [[9, 0.013, 0.0105]] as const;
/** The same for small things on phones (their full list is without what is less than half a centimetre off already). */
const FINER = [[10, 0.01, 0.009], [20, 0.016, 0.013]] as const;

/** A piece of cloth cut into smaller fields (flat between its old points, so its light stays right), each point with the way it moves: which way and how freely (`d`), how far,
 *  how long the cloth is and its beat (`k`), read by materials.ts `SWAY`. */
const HOW = { hem: (_u: number, v: number) => 1 - v, belly: (_u: number, v: number) => Math.sin(v * Math.PI), lift: (u: number, v: number) => Math.sin(u * Math.PI) * Math.sin(v * Math.PI) };
function swaying(p: Piece, cell: number): Piece {
  const S = p.o.sway!, n = p.wide!, m = p.pos.length / 3 / n, how = S.how ?? "hem", U: [number, number][] = [], V: [number, number][] = [], far = (a: number, b: number) => Math.hypot(p.pos[a * 3] - p.pos[b * 3], p.pos[a * 3 + 1] - p.pos[b * 3 + 1], p.pos[a * 3 + 2] - p.pos[b * 3 + 2]);
  for (let i = 0; i < n - 1; i++) { let l = 0; for (let j = 0; j < m; j++) l = Math.max(l, far(j * n + i, j * n + i + 1)); const c = Math.max(1, Math.round(l / cell)); for (let q = 0; q < c; q++) U.push([i, q / c]); } U.push([n - 2, 1]);
  for (let j = 0; j < m - 1; j++) { let l = 0; for (let i = 0; i < n; i++) l = Math.max(l, far(j * n + i, (j + 1) * n + i)); const c = Math.max(1, Math.round(l / cell)); for (let q = 0; q < c; q++) V.push([j, q / c]); } V.push([m - 2, 1]);
  const at = (a: number[], w: number, sum?: number[]) => { const o: number[] = []; for (const [j, v] of V) for (const [i, u] of U) for (let c = 0; c < w; c++) { const f = (y: number, x: number) => a[(y * n + x) * w + c]; const r = (f(j, i) * (1 - u) + f(j, i + 1) * u) * (1 - v) + (f(j + 1, i) * (1 - u) + f(j + 1, i + 1) * u) * v; o.push(r); if (sum) sum[c] = (sum[c] ?? 0) + r; } return o; };
  const N: number[] = [], C: number[] = [], pos = at(p.pos, 3, C), nor = at(p.nor, 3, N), uv = at(p.uv, 2), st = at(p.st, 2), W = U.length, M = V.length, idx: number[] = [], all = W * M;
  for (let j = 0; j < M - 1; j++) for (let i = 0; i < W - 1; i++) { const q = j * W + i; if (p.o.flip) idx.push(q, q + W, q + 1, q + 1, q + W, q + W + 1); else idx.push(q, q + 1, q + W, q + 1, q + W + 1, q + W); }
  // (which way: across the cloth, on the side the wind blows to, so that front and back go together)
  let D: V3 = how === "lift" ? [0, 1, 0] : (S.dir ?? norm([N[0], 0, N[2]])); if (how !== "lift" && (Math.abs(D[0] * 0.75 + D[2] * 0.5) > 0.02 ? D[0] * 0.75 + D[2] * 0.5 : D[0]) < 0) D = [-D[0], 0, -D[2]];
  const x = Math.round(C[0] / all * 8) / 8, z = Math.round(C[2] / all * 8) / 8, c: number[] = [], beat = S.seed ?? ((x * 0.377 + z * 0.619) % 1 + 1) % 1, d: number[] = [], k: number[] = []; for (let i = 0; i < all; i++) { d.push(...D, HOW[how](st[i * 2], st[i * 2 + 1])); k.push(S.amp, how === "hem" ? p.h : 0, beat); c.push(st[i * 2], 1 - st[i * 2 + 1], (S.cut ?? 0) / 10, Math.min(1, p.w / 2)); }
  return { ...p, wide: W, pos, nor, uv, st, idx, sw: { d, k, c } };
}

export class Kit {
  pieces: Piece[] = [];
  /** what lies loose on another piece and takes its light from there (`st`: where on it): no room of its own in the light map, so it may change without a new light, and no tool that works on `pieces` sees it */
  loose: { p: Piece; on: Piece }[] = [];
  private m = new THREE.Matrix4();
  private v = new THREE.Vector3();
  opts: PieceOpts = {};
  /** gives its shapes what the materials need for soft edges (`rims`): rooms */
  rims = false;
  /** a room (how wide, how deep): there more may be cut open for the camera (view.ts `loose`, `high`) */
  inside: [number, number] | null = null;
  private uvOf(o: PieceOpts, uv: number[], st: number[]) { if (!o.pic) return uv; const [a, b, c, d] = o.pic, q: number[] = []; for (let i = 0; i < st.length; i += 2) { const u = o.rot ? st[i + 1] : st[i], v = o.rot ? 1 - st[i] : st[i + 1]; q.push(a + (c - a) * u, b + (d - b) * v); } return q; }
  /** Everything `fn` adds is moved, turned (about y, radians) and scaled. */
  at(x: number, y: number, z: number, rotY: number, fn: () => void, scale = 1) {
    const keep = this.m.clone();
    this.m.multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY), new THREE.Vector3(scale, scale, scale)));
    fn(); this.m.copy(keep);
  }
  with(o: PieceOpts, fn: () => void) { const k = this.opts; this.opts = { ...k, ...o }; fn(); this.opts = k; }
  /** The same for work that stops now and then: nobody else may build with this kit meanwhile. */
  *during(o: PieceOpts, w: Generator<void, void>): Generator<void, void> { const k = this.opts; this.opts = { ...k, ...o }; yield* w; this.opts = k; }
  /** where a point of the current frame is in the town, and which way the frame looks (radians) */
  place(p: V3): { p: V3; rot: number } { const a = this.tf(p), b = this.tf([p[0], p[1], p[2] + 1]); return { p: a, rot: Math.atan2(b[0] - a[0], b[2] - a[2]) }; }
  private tf(p: V3): V3 { this.v.set(p[0], p[1], p[2]).applyMatrix4(this.m); return [this.v.x, this.v.y, this.v.z]; }

  /** A surface through rows of points: along a row = the texture's u, row to row = v; seen from the side where the rows
   *  run right and the next row is above. */
  grid(mat: string, rows: V3[][], o: PieceOpts = {}) {
    o = { ...this.opts, ...o };
    const wooden = GRAINED.has(mat) && !o.uvs && !o.pic;
    if (o.sway?.dir) { const a = this.tf([0, 0, 0]), b = this.tf(o.sway.dir); o.sway = { ...o.sway, dir: norm(sub(b, a)) }; }
    // (nearly everything in the town goes through here, point by point. Without a small list for each point and each direction: those were half a gigabyte of rubbish for four rooms)
    const n = rows[0].length, m = rows.length, N3 = n * 3, v = this.v; if (spare.length < N3 * m) spare = new Float64Array(N3 * m * 2); const Q = spare;
    for (let j = 0, q = 0; j < m; j++) for (let i = 0; i < n; i++, q += 3) { const p = rows[j][i]; v.set(p[0], p[1], p[2]).applyMatrix4(this.m); Q[q] = v.x; Q[q + 1] = v.y; Q[q + 2] = v.z; }
    const apart = (a: number, b: number) => Math.hypot(Q[a] - Q[b], Q[a + 1] - Q[b + 1], Q[a + 2] - Q[b + 2]), lu: number[] = new Array(n).fill(0), lv: number[] = new Array(m).fill(0);
    for (let i = 1; i < n; i++) { let a = 0; for (let j = 0; j < m; j++) { const q = j * N3 + i * 3; a = Math.max(a, apart(q, q - 3)); } lu[i] = lu[i - 1] + a; }
    for (let j = 1; j < m; j++) { let a = 0; for (let i = 0; i < n; i++) { const q = j * N3 + i * 3; a = Math.max(a, apart(q, q - N3)); } lv[j] = lv[j - 1] + a; }
    const W = lu[n - 1] || 1e-3, H = lv[m - 1] || 1e-3, turn = o.rot ?? (wooden && H > W * 1.3), [ox, oy] = o.off ?? (wooden ? chance([Q[0], Q[1], Q[2]]) : [0, 0]), last = N3 - 3, mid = (m >> 1) * N3;
    const closed = apart(0, last) < 1e-4 && apart(mid, mid + last) < 1e-4 && n > 3, flip = !!o.flip, flat = o.flat?.at;
    const pos: number[] = new Array(N3 * m), nor: number[] = new Array(N3 * m), uv: number[] = new Array(n * m * 2), st: number[] = new Array(n * m * 2), idx: number[] = new Array((n - 1) * (m - 1) * 6);
    for (let j = 0, q = 0, e = 0, f = 0; j < m; j++) for (let i = 0; i < n; i++, q += 3, e += 2) {
      const row = j * N3, a = i > 0 ? q - 3 : closed ? row + last - 3 : row, b = i < n - 1 ? q + 3 : closed ? row + 3 : row + last, c = j > 0 ? q - N3 : q, d = j < m - 1 ? q + N3 : q;
      let ux = Q[b] - Q[a], uy = Q[b + 1] - Q[a + 1], uz = Q[b + 2] - Q[a + 2]; const vx = Q[d] - Q[c], vy = Q[d + 1] - Q[c + 1], vz = Q[d + 2] - Q[c + 2];
      let X = uy * vz - uz * vy, Y = uz * vx - ux * vz, Z = ux * vy - uy * vx;
      if (Math.hypot(X, Y, Z) < 1e-9) { const r = (j === 0 ? 1 : m - 2) * N3, A = r + Math.max(0, i - 1) * 3, B = r + Math.min(n - 1, i + 1) * 3; ux = Q[B] - Q[A]; uy = Q[B + 1] - Q[A + 1]; uz = Q[B + 2] - Q[A + 2]; X = uy * vz - uz * vy; Y = uz * vx - ux * vz; Z = ux * vy - uy * vx; }
      if (Math.hypot(X, Y, Z) < 1e-12) { X = Z = 0; Y = 1; } /* (a point where nothing is left of the surface: never without a direction) */ const l = Math.hypot(X, Y, Z) || 1; X /= l; Y /= l; Z /= l; if (flip) { X = -X; Y = -Y; Z = -Z; }
      pos[q] = Q[q]; pos[q + 1] = Q[q + 1]; pos[q + 2] = Q[q + 2]; nor[q] = X; nor[q + 1] = Y; nor[q + 2] = Z;
      if (turn) { uv[e] = lv[j] + ox; uv[e + 1] = lu[i] + oy; } else { uv[e] = lu[i] + ox; uv[e + 1] = lv[j] + oy; }
      st[e] = flat ? flat[i] : lu[i] / W; st[e + 1] = lv[j] / H;
      if (i < n - 1 && j < m - 1) { const g = j * n + i; idx[f++] = g; if (flip) { idx[f++] = g + n; idx[f++] = g + 1; idx[f++] = g + 1; idx[f++] = g + n; idx[f++] = g + n + 1; } else { idx[f++] = g + 1; idx[f++] = g + n; idx[f++] = g + 1; idx[f++] = g + n + 1; idx[f++] = g + n; } }
    }
    this.pieces.push({ wide: n, mat, pos, nor, uv: o.uvs ?? this.uvOf(o, uv, st), st, idx, w: o.flat?.w ?? W, h: H, o, x: 0, y: 0, pw: 0, ph: 0 });
  }
  /** A flat rectangle from a corner along `u` (right) and `v` (up). */
  rect(mat: string, p: V3, u: V3, v: V3, o: PieceOpts = {}) {
    this.grid(mat, [[p, [p[0] + u[0], p[1] + u[1], p[2] + u[2]]], [[p[0] + v[0], p[1] + v[1], p[2] + v[2]], [p[0] + u[0] + v[0], p[1] + u[1] + v[1], p[2] + u[2] + v[2]]]], o);
  }
  /** A flat polygon in the plane of `u` and `v` through `p`, with holes (each a list of [u, v] in metres). */
  poly(mat: string, p: V3, u: V3, v: V3, outline: [number, number][], holes: [number, number][][] = [], o: PieceOpts = {}) {
    o = { ...this.opts, ...o };
    const U = norm(u), Vv = norm(v), all = [...outline, ...holes.flat()];
    const tri = THREE.ShapeUtils.triangulateShape(outline.map(([a, b]) => new THREE.Vector2(a, b)), holes.map((h) => h.map(([a, b]) => new THREE.Vector2(a, b))));
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const [a, b] of all) { a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
    const pts = all.map(([a, b]) => this.tf([p[0] + U[0] * a + Vv[0] * b, p[1] + U[1] * a + Vv[1] * b, p[2] + U[2] * a + Vv[2] * b]));
    const c0 = this.tf(p), cu = this.tf([p[0] + U[0], p[1] + U[1], p[2] + U[2]]), cv = this.tf([p[0] + Vv[0], p[1] + Vv[1], p[2] + Vv[2]]);
    let N = norm(cross(sub(cu, c0), sub(cv, c0))); if (o.flip) N = [-N[0], -N[1], -N[2]]; const wooden = GRAINED.has(mat) && !o.pic, turn = o.rot ?? (wooden && b1 - b0 > (a1 - a0) * 1.3), [ox, oy] = o.off ?? (wooden ? chance(c0) : [0, 0]);
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], st: number[] = [], idx: number[] = [];
    all.forEach(([a, b], i) => { pos.push(...pts[i]); nor.push(...N); if (turn) uv.push(b + ox, a + oy); else uv.push(a + ox, b + oy); st.push((a - a0) / (a1 - a0 || 1), (b - b0) / (b1 - b0 || 1)); });
    const area = (t: number[]) => { const [A, B, C] = t.map((i) => all[i]); return (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); };
    for (const t of tri) idx.push(...(area(t) > 0 !== !!o.flip ? t : [t[0], t[2], t[1]]));
    this.pieces.push({ mat, pos, nor, uv: this.uvOf(o, uv, st), st, idx, w: a1 - a0, h: b1 - b0, o, x: 0, y: 0, pw: 0, ph: 0 });
  }
  /** A box standing on y0, its edges cut (`bevel`) so they catch the light. `skip`: faces nobody sees (b, t, n, s, e, w). */
  box(mat: string, cx: number, y0: number, cz: number, w: number, h: number, d: number, o: PieceOpts & { bevel?: number; skip?: string } = {}) {
    const { bevel = 0, skip = "b", ...q } = o, b = Math.min(bevel, w / 2.01, h / 2.01, d / 2.01);
    const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, y1 = y0 + h;
    if (!b) {
      q.rims ??= true;
      if (!skip.includes("s")) this.rect(mat, [x0, y0, z1], [w, 0, 0], [0, h, 0], q);
      if (!skip.includes("n")) this.rect(mat, [x1, y0, z0], [-w, 0, 0], [0, h, 0], q);
      if (!skip.includes("e")) this.rect(mat, [x1, y0, z1], [0, 0, -d], [0, h, 0], q);
      if (!skip.includes("w")) this.rect(mat, [x0, y0, z0], [0, 0, d], [0, h, 0], q);
      if (!skip.includes("t")) this.rect(mat, [x0, y1, z1], [w, 0, 0], [0, 0, -d], q);
      if (!skip.includes("b")) this.rect(mat, [x0, y0, z0], [w, 0, 0], [0, 0, d], q);
      return;
    }
    // the sides with cut corners go round as one strip, then a sloped ring up to the top
    const ring = (i: number, y: number): V3[] => {
      const a = x0 + i, c = x1 - i, e = z0 + i, f = z1 - i, k = Math.max(0, b - i * 0.6);
      return [[a + k, y, f], [c - k, y, f], [c, y, f - k], [c, y, e + k], [c - k, y, e], [a + k, y, e], [a, y, e + k], [a, y, f - k], [a + k, y, f]];
    };
    const flat = (r0: V3[], r1: V3[]) => { for (let i = 0; i < 8; i++) this.grid(mat, [[r0[i], r0[i + 1]], [r1[i], r1[i + 1]]], i % 2 ? { ...q, lm: (q.lm ?? this.opts.lm ?? 8) * 0.5 } : q); };
    const low = skip.includes("b") ? y0 : y0 + b;
    flat(ring(0, low), ring(0, y1 - b));
    if (!skip.includes("t")) { flat(ring(0, y1 - b), ring(b, y1)); this.rect(mat, [x0 + b, y1, z1 - b], [w - 2 * b, 0, 0], [0, 0, -(d - 2 * b)], q); }
    if (!skip.includes("b")) { flat(ring(b, y0), ring(0, low)); this.rect(mat, [x0 + b, y0, z0 + b], [w - 2 * b, 0, 0], [0, 0, d - 2 * b], q); }
  }
  /** A turned shape round the y axis: [radius, height] from the bottom up. */
  lathe(mat: string, cx: number, y0: number, cz: number, prof: [number, number][], seg = 20, o: PieceOpts = {}) {
    this.grid(mat, prof.map(([r, y]) => Array.from({ length: seg + 1 }, (_, i): V3 => { const a = -(i / seg) * Math.PI * 2; return [cx + Math.cos(a) * r, y0 + y, cz + Math.sin(a) * r]; })), o);
  }
  /** A pipe through points; `r` may change along it. */
  tube(mat: string, path: V3[], r: number | ((t: number) => number), seg = 8, o: PieceOpts = {}) {
    const R = typeof r === "number" ? () => r : r, n = path.length;
    let up: V3 = [0, 1, 0];
    const rows = path.map((p, i) => {
      const T = norm(sub(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)]));
      if (i === 0 && Math.abs(T[1]) > 0.9) up = [1, 0, 0];
      const S = norm(cross(T, up)), B = norm(cross(S, T)); up = B;
      const q = R(i / (n - 1));
      return Array.from({ length: seg + 1 }, (_, k): V3 => { const a = (k / seg) * Math.PI * 2, c = Math.cos(a) * q, s = Math.sin(a) * q; return [p[0] + S[0] * c + B[0] * s, p[1] + S[1] * c + B[1] * s, p[2] + S[2] * c + B[2] * s]; });
    });
    this.grid(mat, rows, { ...o, flip: !o.flip });
  }
  /** A moulding: a profile of [out, up] pairs drawn along a straight line from `a` to `b`, `out` pointing right of it. */
  extrude(mat: string, a: V3, b: V3, prof: [number, number][], o: PieceOpts = {}) {
    const T = norm(sub(b, a)), R: V3 = norm([-T[2], 0, T[0]]);
    for (let i = 0; i < prof.length - 1; i++) {
      const [o0, u0] = prof[i], [o1, u1] = prof[i + 1];
      const q = (p: V3, out: number, h: number): V3 => [p[0] + R[0] * out, p[1] + h, p[2] + R[2] * out];
      this.grid(mat, [[q(a, o0, u0), q(b, o0, u0)], [q(a, o1, u1), q(b, o1, u1)]], o);
    }
  }

  /** Marks what lies outside the live shadows' reach. */
  markFar(out: (x: number, z: number) => boolean) { for (const p of this.pieces) { let x = 0, z = 0; const n = p.pos.length / 3; for (let i = 0; i < n; i++) { x += p.pos[i * 3]; z += p.pos[i * 3 + 2]; } if (out(x / n, z / n)) p.o = { ...p.o, far: true }; } }
  /** Gives every piece its rectangle in the light map (S × S texels), scaling all of them down until they fit. */
  /** How far (in texels) a piece's edges lie in from the middles of its outermost texels: those then take their neighbours' light instead
   *  of the darkness exactly in a corner (0.3 in rooms and in the town). */
  edge = 0;
  pack(S = 2048, /** the scale to begin with (one of 1.7, 1.7 × 0.96, …), where it is known already: many pieces take long to try */ from = 1.7) { return atOnce(this.packing(S, from)); }
  /** The same, stopping between two tries and within one. */
  *packing(S = 2048, from = 1.7): Generator<void, { scale: number; used: number }> {
    const pad = 2, few = (l: number) => (this.edge && l > 0.5 ? 4 : 3), order = this.pieces.map((_, i) => i);
    for (let k = from; ; k *= 0.96) {
      // Each rectangle needs its own right and bottom padding. Skip sorting a scale that cannot fit even without gaps between rows.
      yield; let area = 0, count = 0;
      for (const p of this.pieces) {
        const d = (p.o.lm ?? 8) * k; p.pw = Math.max(few(p.h), Math.min(S - 8, Math.ceil(p.w * d) + 1)); p.ph = Math.max(few(p.w), Math.min(S - 8, Math.ceil(p.h * d) + 1));
        area += (p.pw + pad) * (p.ph + pad); if (area > (S - pad) ** 2) break;
        if (++count % 2048 === 0) yield;
      }
      if (area > (S - pad) ** 2) continue;
      yield; order.sort((a, b) => this.pieces[b].ph - this.pieces[a].ph || this.pieces[b].pw - this.pieces[a].pw || a - b);
      yield; let x = pad, y = pad, row = 0, ok = true;
      for (const i of order) {
        const p = this.pieces[i];
        if (x + p.pw + pad > S) { x = pad; y += row + pad; row = 0; }
        if (y + p.ph + pad > S) { ok = false; break; }
        p.x = x; p.y = y; x += p.pw + pad; row = Math.max(row, p.ph);
      }
      if (ok) { for (const { p, on } of this.loose) { p.x = on.x; p.y = on.y; p.pw = on.pw; p.ph = on.ph; } return { scale: k, used: (y + row) / S }; }
    }
  }
  /** Where point `a` of a piece lies in the light map (for the pictures and for whoever works out the light). */
  lightUv(p: Piece, a: number, S: number): [number, number] {
    const e = this.edge, w = (p.wide ?? 0) * 3; p.ring ??= w > 18 && Math.hypot(p.pos[0] - p.pos[w - 3], p.pos[1] - p.pos[w - 2], p.pos[2] - p.pos[w - 1]) < 1e-4; const eu = p.ring ? 0 : e; // (round things: both ends of the ring are the same place)
    return [(p.x + 0.5 + eu + p.st[a * 2] * (p.pw - 1 - 2 * eu)) / S, (p.y + 0.5 + e + p.st[a * 2 + 1] * (p.ph - 1 - 2 * e)) / S];
  }
  /** One mesh a material (and one more for what casts no shadow). `phone`: without the pieces marked `pc`; `lean`: curved ones with fewer points; `far`: with
   *  sketches for far away behind the full list of triangles (`SKETCH`; userData.lists says where, cast/coarse.ts `drawList`). */
  build(...how: Parameters<Kit["making"]>): THREE.Group { return atOnce(this.making(...how)); }
  /** The same, to be done bit by bit (turns.ts). */
  *making(mats: (name: string) => THREE.Material, S = 2048, cell = 0, phone = false, lean = false, far = false, /** `far` by squares, though nothing is left out as on phones */ squares = phone, district = false): Generator<void, THREE.Group> {
    const g = new THREE.Group(), by = new Map<string, Piece[]>(); let done = 0;
    for (const p of this.loose.length ? [...this.pieces, ...this.loose.map((q) => q.p)] : this.pieces) { if (p.o.gone || (phone && p.o.pc)) continue; let k = p.mat + (p.o.sway && p.wide ? "+" : "") + (p.o.noCast ? "~" : "") + (p.o.fine ? "^" : "") + (p.o.part ? "#" + p.o.part : ""); if (cell) { let x = 0, z = 0; const n = p.pos.length / 3; for (let i = 0; i < n; i++) { x += p.pos[i * 3]; z += p.pos[i * 3 + 2]; } k += `@${Math.floor(x / n / cell)},${Math.floor(z / n / cell)}`; } (by.get(k) ?? by.set(k, []).get(k)!).push(p); }
    for (const [k, all] of by) { const soft = k.split(/[~^@#]/)[0].endsWith("+"), ps = (lean ? all.map((p) => thinner(p)) : all).map((p) => (soft ? swaying(p, phone || lean ? 0.2 : 0.1) : p)).map((p) => (far && p.o.fine ? { ...p, idx: sketched(p, 0.008, 0.0055) } : p)); /* (phones: fruit, rivets, handles: what is less than half a centimetre off is left out) */
      // (phones: a large piece is laid out by its squares of 12 metres, so that of each only what is seen is drawn, and as finely as it is near: squares.ts)
      const order: string[] | null = squares && far && (district || (cell && ps.reduce((a, p) => a + p.idx.length, 0) > 900)) ? [] : null, mine: number[] = []; if (order) { const of = ps.map((p) => { let x = 0, z = 0; const n = p.pos.length / 3; for (let i = 0; i < n; i++) { x += p.pos[i * 3]; z += p.pos[i * 3 + 2]; } const side = k.includes("^") ? SIDE / 2 : SIDE, q = `${Math.floor(x / n / side)},${Math.floor(z / n / side)}`; let i = order.indexOf(q); if (i < 0) i = order.push(q) - 1; return i; }), was = ps.slice(), by2 = ps.map((_, i) => i).sort((a, b) => of[a] - of[b] || a - b); by2.forEach((i, j) => { ps[j] = was[i]; mine.push(of[i]); }); }
      const nv = ps.reduce((a, p) => a + p.pos.length / 3, 0), ni = ps.reduce((a, p) => a + p.idx.length, 0);
      const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), uv = new Float32Array(nv * 2), lm = new Float32Array(nv * 2), col = new Float32Array(nv * 4), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      const rim = this.rims && ps.some((p) => p.o.rims) ? new Uint16Array(nv * 4) : null, half = THREE.DataUtils.toHalfFloat;
      const sc = soft ? new Uint8Array(nv * 4) : null, sd = soft ? new Int8Array(nv * 4) : null, sk = soft ? new Uint8Array(nv * 4) : null; let v = 0, i = 0;
      for (const p of ps) {
        const n = p.pos.length / 3, t0 = p.o.tint ?? [1, 1, 1], up = p.o.lift, t = up ? [t0[0] * up[0], t0[1] * up[1], t0[2] * up[2]] : t0, a4 = p.o.far ? 0 : p.o.fine ? 0.5 : p.mat.startsWith("pane") || p.mat === "glass" || thin(p) || (this.inside && (loose(p) || high(p, ...this.inside))) ? 1 : 2; // (2: a wall or a roof, never cut open for the camera)
        for (let a = 0; a < n; a++) {
          // (number by number: no small list is made for each point, there are hundreds of thousands and one is walking up to the door)
          for (let c = 0; c < 3; c++) { pos[(v + a) * 3 + c] = p.pos[a * 3 + c]; nor[(v + a) * 4 + c] = Math.round(p.nor[a * 3 + c] * 127); }
          uv[(v + a) * 2] = p.uv[a * 2]; uv[(v + a) * 2 + 1] = p.uv[a * 2 + 1];
          // (texel centres: half a texel in from the rectangle's edge)
          lm.set(this.lightUv(p, a, S), (v + a) * 2);
          if (rim && p.o.rims) rim.set([half(p.st[a * 2] * p.w), half(p.st[a * 2 + 1] * p.h), half(p.w), half(p.h)], (v + a) * 4);
          const s = p.o.shade ? p.o.shade[a % p.o.shade.length] : 1, c = p.o.cols; for (let q = 0; q < 3; q++) col[(v + a) * 4 + q] = t[q] * (c ? c[a * 3 + q] : s); col[(v + a) * 4 + 3] = a4;
        }
        if (p.sw) for (let a = 0; a < n; a++) { for (let c = 0; c < 4; c++) { sd![(v + a) * 4 + c] = Math.round(p.sw.d[a * 4 + c] * 127); sc![(v + a) * 4 + c] = Math.round(p.sw.c[a * 4 + c] * 255); } for (const [c, f] of [[0, 255], [1, 64], [2, 255]] as const) sk![(v + a) * 4 + c] = Math.min(255, Math.round(p.sw.k[a * 3 + c] * f)); }
        for (const q of p.idx) idx[i++] = q + v;
        v += n; if ((done += n) > 3000) { done = 0; yield; }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(nor, 4, true));
      geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); geo.setAttribute("uv1", new THREE.BufferAttribute(lm, 2)); geo.setAttribute("color", new THREE.BufferAttribute(col, 4));
      if (rim) geo.setAttribute("rim", new THREE.Float16BufferAttribute(rim, 4));
      if (sd && sk) { geo.setAttribute("aSway", new THREE.BufferAttribute(sd, 4, true)); geo.setAttribute("aSwing", new THREE.BufferAttribute(sk, 4, true)); geo.setAttribute("aCut", new THREE.BufferAttribute(sc!, 4, true)); }
      let all3 = idx, sq: Squares | null = null; if (order) { const m = order.length, box = new Float32Array(m * 6), at = new Uint32Array(m * 8), more: number[] = [], small = k.includes("^"), S3 = small ? FINER : SKETCH, steps = S3.map((q) => q[0]), S4 = [...S3, small ? [0, 0.018, 0.016] : [0, 0.012, 0.02]] as (readonly [number, number, number])[] /* (the last: for the sun's own picture, whose points are 3 cm wide) */; order.forEach((_, q) => { for (let c = 0; c < 3; c++) { box[q * 6 + c] = 1e9; box[q * 6 + 3 + c] = -1e9; } });
        let f = 0; ps.forEach((p, j) => { const q = mine[j], l = p.sw ? 0.6 : 0.05; for (let a = 0; a < p.pos.length; a++) { const c = a % 3; box[q * 6 + c] = Math.min(box[q * 6 + c], p.pos[a] - l); box[q * 6 + 3 + c] = Math.max(box[q * 6 + 3 + c], p.pos[a] + l); } if (!at[q * 2 + 1]) at[q * 2] = f; at[q * 2 + 1] += p.idx.length; f += p.idx.length; });
        S4.forEach((_, s) => { const [, least, off] = S4[s]; let w = 0, j = 0; for (let q = 0; q < m; q++) { const from = more.length, b = (s * m + q) * 2; for (; j < ps.length && mine[j] === q; j++) { for (const i of sketched(ps[j], least, off)) more.push(i + w); w += ps[j].pos.length / 3; } if (more.length - from > at[b + 1] * 0.85) { more.length = from; at[b + m * 2] = at[b]; at[b + m * 2 + 1] = at[b + 1]; } else { at[b + m * 2] = ni + from; at[b + m * 2 + 1] = more.length - from; } } });
        if (more.length) { all3 = new (idx.constructor as Uint32ArrayConstructor)(ni + more.length); all3.set(idx); all3.set(more, ni); } sq = { box, at, steps, end: small ? 31 : Infinity, k: new Uint8Array(m) }; }
      else if (far && ni > 900) { const L: [number, number][] = [[0, ni]], more: number[] = []; for (const [, small, off] of k.includes("^") ? SKETCH_FINE : SKETCH) { const at = more.length; let w = 0; for (const p of ps) { for (const q of sketched(p, small, off)) more.push(q + w); w += p.pos.length / 3; } if (more.length - at > L[L.length - 1][1] * 0.85) { more.length = at; L.push(L[L.length - 1]); } else L.push([ni + at, more.length - at]); } if (more.length) { all3 = new (idx.constructor as Uint32ArrayConstructor)(ni + more.length); all3.set(idx); all3.set(more, ni); geo.userData.lists = L; geo.setDrawRange(0, ni); } }
      geo.setIndex(new THREE.BufferAttribute(all3, 1));
      const head = k.split("@")[0].split("#")[0], mesh = new THREE.Mesh(geo, mats(head.replace(/[~^]/g, "")));
      mesh.name = "real-" + k; mesh.castShadow = !head.includes("~"); if (head.includes("^")) mesh.userData.fine = true; if (cell || district) geo.computeBoundingSphere(); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; if (sq) { mesh.userData.squares = sq.box.length / 6; squared(mesh, sq); }
      g.add(mesh);
    }
    return g;
  }
}
