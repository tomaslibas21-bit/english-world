// What the camera must not go through: walls, roofs, awnings, canopies, counters, platforms. It takes them from the town's
// own shapes when the town is put together. Thin things (posts, rails, wires, twigs) are left out: whatever of them
// stands between the camera and the learner is left out of the picture instead (materials.ts SEE; kit.ts marks the wide ones).
import type { Vector3 } from "three";
import { trunks } from "./green/trunks";
import type { Kit } from "./kit";
import { atOnce } from "./turns";

type Piece = Kit["pieces"][number];
const AIRY = new Set(["mark", "trunk", "bark", "soil", "rubber"]), G = 2;
/** A surface wide enough to hide somebody or to cut through the picture: the camera keeps out of it, and it never gets a hole. */
export function broad(p: Piece): boolean {
  if (p.o.fine || AIRY.has(p.mat) || Math.min(p.w, p.h) < 0.3) return false; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < p.pos.length; i++) { const v = p.pos[i], a = i % 3; if (v < lo[a]) lo[a] = v; if (v > hi[a]) hi[a] = v; }
  if (hi[1] < 0.35 || lo[1] > 9) return false; const d = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]].sort((a, b) => b - a); return d[0] >= 0.8 && d[1] >= 0.4;
}
/** What may be cut open where it stands between the camera and the learner: posts, rails, ropes, twigs. */
export const thin = (p: Piece): boolean => !broad(p) && (CUT.has(p.mat) || (p.mat === "cloth" && Math.min(p.w, p.h) < 0.1) || (p.mat === "stucco" && !!post(p)));
/** In a room everything may be cut open that is no wall and not as wide as a cupboard's side: lamps, posts, door frames, machines on a counter, plants; cloth, pictures and what lies flat overhead always. (The wide ones keep the camera off instead: rooms/tall.json.) */
const SHELL = new Set(["plaster", "cal", "zellige", "azulejo", "azulejito", "brick", "tabique", "chukum", "caliza", "stucco", "pintura", "boards", "listones", "arenado", "hood", "mark"]), SOFT = new Set(["linen", "petate", "weave", "wool", "trenza", "tule", "crepe", "mimbre", "paper", "pic", "pic-gloss", "pic-lit", "mirror"]);
export const loose = (p: Piece): boolean => !SHELL.has(p.mat) && !p.mat.startsWith("view-") && (SOFT.has(p.mat) || !broad(p) || shelf(p));
/** The wide ones that reach over one's head may be cut open, too, for where the camera can't leave them out as a whole; a counter never: it hides nobody; nor what lies flat on one of the room's four walls (`w`, `d`: how wide and deep it is). */
export const high = (p: Piece, w: number, d: number): boolean => { if (SHELL.has(p.mat) || p.mat.startsWith("view-")) return false; let up = -9, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < p.pos.length; i += 3) { up = Math.max(up, p.pos[i + 1]); x0 = Math.min(x0, p.pos[i]); x1 = Math.max(x1, p.pos[i]); z0 = Math.min(z0, p.pos[i + 2]); z1 = Math.max(z1, p.pos[i + 2]); } return up > 1.45 && x1 > 0.12 - w / 2 && x0 < w / 2 - 0.12 && z1 > 0.12 - d / 2 && z0 < d / 2 - 0.12; };
/** a broad thing that lies flat above one's eyes: a stall's roof, the top of a rack */
const shelf = (p: Piece) => { let lo = 1e9, hi = -1e9; for (let i = 1; i < p.pos.length; i += 3) { lo = Math.min(lo, p.pos[i]); hi = Math.max(hi, p.pos[i]); } return lo > 1.4 && hi - lo < 0.35; };
const CUT = new Set(["steel", "wood", "drift", "trunk", "bark", "stone", "rubber", "gloss"]);
/** A post, a column or a trunk near where the camera flies: x, z, radius, how high it goes; or null. */
function post(p: Piece, least = 0.09): [number, number, number, number] | null {
  if (p.o.fine || p.mat === "rubber" || p.mat === "cloth") return null; let a = 1e9, b = -1e9, c = 1e9, d = -1e9, lo = 1e9, hi = -1e9; for (let i = 1; i < p.pos.length; i += 3) lo = Math.min(lo, p.pos[i]); if (lo > 1.6) return null;
  for (let i = 0; i < p.pos.length; i += 3) { const y = p.pos[i + 1]; if (y > lo + 3.2) continue; a = Math.min(a, p.pos[i]); b = Math.max(b, p.pos[i]); c = Math.min(c, p.pos[i + 2]); d = Math.max(d, p.pos[i + 2]); hi = Math.max(hi, y); } for (let i = 1; i < p.pos.length; i += 3) hi = Math.max(hi, p.pos[i]); const w = Math.max(b - a, d - c); return w < 1.15 && Math.min(b - a, d - c) > least && hi - lo > 1.9 ? [(a + b) / 2, (c + d) / 2, w / 2, hi] : null;
}
type Post = [number, number, number, number];
/** One side of a square post (its four sides are pieces of their own, none of them thick): where it stands, as above. */
function side(p: Piece): [number, number, number, number] | null {
  if (p.o.fine || p.mat === "rubber" || p.mat === "cloth" || Math.min(p.w, p.h) > 0.2 || Math.max(p.w, p.h) < 1.9) return null; let a = 1e9, b = -1e9, c = 1e9, d = -1e9, lo = 1e9, hi = -1e9; for (let i = 0; i < p.pos.length; i += 3) { a = Math.min(a, p.pos[i]); b = Math.max(b, p.pos[i]); lo = Math.min(lo, p.pos[i + 1]); hi = Math.max(hi, p.pos[i + 1]); c = Math.min(c, p.pos[i + 2]); d = Math.max(d, p.pos[i + 2]); } return lo < 1.2 && hi - lo > 1.9 && Math.max(b - a, d - c) < 0.2 ? [(a + b) / 2, (c + d) / 2, Math.max(b - a, d - c) / 2, hi] : null;
}
export interface Sight { posts: Post[]; slim: Post[]; bars?: Post[]; t: Float32Array; from: Int32Array; list: Int32Array; x0: number; z0: number; w: number; h: number }
const cell = (v: number, o: number, m: number) => Math.min(m - 1, Math.max(0, Math.floor((v - o) / G)));
export class View {
  /** posts, columns and trunks: x, z, radius, height */
  readonly posts: [number, number, number, number][] = []; /** thinner ones, too: they matter only before a face in a talk */ private slim: [number, number, number, number][] = []; /** the sides of square ones: only for the view out of the learner's own eyes */ private bars: [number, number, number, number][] = [];
  private t!: Float32Array; private from!: Int32Array; private list!: Int32Array; private seen!: Int32Array; private n = 0; private w: number; private h: number;
  constructor(kits: Iterable<Kit> | null, private x0 = -120, private z0 = -96, x1 = 190, z1 = 104) { this.w = Math.ceil((x1 - x0) / G); this.h = Math.ceil((z1 - z0) / G); if (kits) atOnce(this.fill(kits)); }
  /** The same with pauses: out west these are 370,000 triangles. */
  static *made(kits: Iterable<Kit>, x0: number, z0: number, x1: number, z1: number): Generator<void, View> { const v = new View(null, x0, z0, x1, z1); yield* v.fill(kits); return v; }
  private *fill(kits: Iterable<Kit>): Generator<void, void> {
    const { w, h } = this, P: Piece[] = []; let n = 0, done = 0; for (const k of kits) for (const p of k.pieces) { if (++done % 400 === 0) yield; if (p.o.gone) continue; if (broad(p)) { P.push(p); n += p.idx.length / 3; } const q = post(p); if (q && !this.posts.some((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) < 0.12)) this.posts.push(q); if (!q) { const s = post(p, 0.05); if (s) this.slim.push(s); else { const b = side(p); if (b) this.bars.push(b); } } }
    this.posts.push(...trunks()); const t = (this.t = new Float32Array(n * 9)); let o = 0, rest = 0; for (const p of P) { for (const i of p.idx) { t[o++] = p.pos[i * 3]; t[o++] = p.pos[i * 3 + 1]; t[o++] = p.pos[i * 3 + 2]; } if (o - rest > 150000) { rest = o; yield; } } yield;
    const each = function* (this: View, f: (c: number, i: number) => void): Generator<void, void> { for (let i = 0; i < n; i++) { if (i % 20000 === 19999) yield; const a = i * 9, [j0, j1, k0, k1] = this.span(Math.min(t[a], t[a + 3], t[a + 6]), Math.max(t[a], t[a + 3], t[a + 6]), Math.min(t[a + 2], t[a + 5], t[a + 8]), Math.max(t[a + 2], t[a + 5], t[a + 8])); for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) f(k * w + j, i); } }.bind(this);
    const from = (this.from = new Int32Array(w * h + 1)); yield* each((c) => { from[c + 1]++; }); for (let c = 0; c < w * h; c++) from[c + 1] += from[c]; const at = from.slice(), list = (this.list = new Int32Array(from[w * h])); yield* each((c, i) => { list[at[c]++] = i; }); this.seen = new Int32Array(n);
  }
  get size() { return this.t.length / 9; }
  /** All it has worked out, as plain numbers: the town's is made beside the page (town/shapes.ts) and sent there. */
  get sight(): Sight { const { posts, slim, bars, t, from, list, x0, z0, w, h } = this; return { posts, slim, bars, t, from, list, x0, z0, w, h }; }
  static of(s: Sight): View { return Object.assign(Object.create(View.prototype) as View, s, { bars: s.bars ?? [], n: 0, seen: new Int32Array(s.t.length / 9) }); }
  private span(x0: number, x1: number, z0: number, z1: number) { return [cell(x0, this.x0, this.w), cell(x1, this.x0, this.w), cell(z0, this.z0, this.h), cell(z1, this.z0, this.h)]; }
  /** how far one gets from a towards b (0 to 1) */
  private hit(ax: number, ay: number, az: number, bx: number, by: number, bz: number): number {
    const { t, from, list, seen, w } = this, n = ++this.n, dx = bx - ax, dy = by - ay, dz = bz - az, j0 = cell(Math.min(ax, bx), this.x0, w), j1 = cell(Math.max(ax, bx), this.x0, w), k0 = cell(Math.min(az, bz), this.z0, this.h), k1 = cell(Math.max(az, bz), this.z0, this.h); let best = 1;
    for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let q = from[k * w + j]; q < from[k * w + j + 1]; q++) {
      const i = list[q]; if (seen[i] === n) continue; seen[i] = n; const o = i * 9, ux = t[o + 3] - t[o], uy = t[o + 4] - t[o + 1], uz = t[o + 5] - t[o + 2], vx = t[o + 6] - t[o], vy = t[o + 7] - t[o + 1], vz = t[o + 8] - t[o + 2];
      const px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, e = ux * px + uy * py + uz * pz; if (Math.abs(e) < 1e-9) continue; const sx = ax - t[o], sy = ay - t[o + 1], sz = az - t[o + 2], u = (sx * px + sy * py + sz * pz) / e; if (u < 0 || u > 1) continue;
      const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (dx * qx + dy * qy + dz * qz) / e; if (v < 0 || u + v > 1) continue; const s = (vx * qx + vy * qy + vz * qz) / e; if (s > 1e-4 && s < best) best = s;
    }
    return best;
  }
  /** How far one gets from a towards b (0 to 1: nothing in between). */
  way(a: [number, number, number], b: [number, number, number]) { return this.hit(...a, ...b); }
  /** How far, and which way, the camera at `p` should step aside so that no post, column or trunk stands right before the lens
   *  or hides the learner at `a`. `now`: where it has stepped to already: it stays on that side if it can. */
  aside(a: Vector3, p: Vector3, now: { x: number; z: number }, out: { x: number; z: number }) {
    out.x = out.z = 0; const dx = p.x - a.x, dz = p.z - a.z, L = Math.hypot(dx, dz); if (L < 0.6) return; const ux = dx / L, uz = dz / L, was = now.z * ux - now.x * uz; let best = 0;
    for (const [x, z, r, y] of this.posts) {
      const px = x - a.x, pz = z - a.z, s = px * ux + pz * uz; if (s < L * 0.25 || s > L + r + 0.45) continue; const o = pz * ux - px * uz, t = Math.min(1, s / L), k = Math.min(1, Math.max(0, (t - 0.7) / 0.22)), need = r + 0.1 + 0.3 * (1 - t) + 0.36 * k * k * (3 - 2 * k); if (Math.abs(o) >= need || y < a.y + (p.y - a.y) * t - 0.2) continue;
      const l = (o - need) / t, q = (o + need) / t, d = Math.abs(l) + 0.7 * Math.abs(l - was) < Math.abs(q) + 0.7 * Math.abs(q - was) ? l : q; if (Math.abs(d) < 0.7 + r && Math.abs(d) > Math.abs(best)) best = d;
    }
    out.x = -uz * best; out.z = ux * best;
  }
  /** Whether a post or a trunk stands in the line from the camera `a` to a face `b` (`square`: only square ones). */
  between(a: Vector3, b: Vector3, square = false): boolean {
    const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L; for (const P of square ? [this.bars] : [this.posts, this.slim]) for (const [x, z, r, y] of P) { const px = x - a.x, pz = z - a.z, s = px * ux + pz * uz; if (s > 0.25 && s < L - 0.1 && Math.abs(pz * ux - px * uz) < r + 0.13 && y > a.y + ((b.y - a.y) * s) / L - 0.25) return true; } return false;
  }
  /** How much of the way from `a` (a head) to `b` (where the camera would like to be) is free, with a hand's breadth to spare all round. */
  free(a: Vector3, b: Vector3): number {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dy, dz); if (L < 1e-3) return 1; const l = Math.hypot(dx, dz) || 1, rx = -dz / l, rz = dx / l; let t = 1;
    for (const [r, u] of [[0, 0], [0.17, 0], [-0.17, 0], [0, 0.14], [0, -0.14]]) t = Math.min(t, this.hit(a.x + rx * r * 0.4, a.y + u * 0.4, a.z + rz * r * 0.4, b.x + rx * r, b.y + u, b.z + rz * r)); return t < 1 ? Math.max(0, t - 0.25 / L) : 1;
  }
  /** How far it is from `a` to a wall towards `b` (m), if there is one a hand can lie on: flat over a hand's breadth and height, nothing that sticks out; else null. */
  face(a: Vector3, b: Vector3): number | null {
    const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, rx = -dz / L, rz = dx / L; let lo = 1, hi = 0; for (const [r, u] of [[-0.17, 0], [-0.08, 0.12], [-0.26, 0.12], [-0.17, -0.14]]) { const x = -rx * r, z = -rz * r, t = this.hit(a.x + x, a.y + u, a.z + z, b.x + x, b.y + u, b.z + z); lo = Math.min(lo, t); hi = Math.max(hi, t); } return hi < 1 && (hi - lo) * L < 0.05 ? hi * L : null;
  }
}
