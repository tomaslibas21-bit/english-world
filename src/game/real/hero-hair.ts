// Her hair: long, loose and soft, as after a day at the sea. It lies close at the crown on both sides of a simple parting and falls
// in loose waves that all run the same way. The nine-point guides hang and swing (gravity, air, the
// head's movement, the shoulders and the back in their way); every lock and every single hair goes with the two nearest of them.
import * as THREE from "three";
import { PACE } from "./pace";
import { hairs } from "./thrift";
import { combFine, FibreBuffer, filaments, fibreColour, fibreNormal, shoulderFall } from "./hero-fibre";
import { drawList, together } from "./cast/coarse";
import { Fall, LINE, parting, type Way } from "./hero-hair-way";
import { Shell } from "./hero-move";
import { personMaterial, random, type Body, type PersonLook } from "./person";
import { atOnce } from "./turns";
import { WIND_TIME, windAt } from "./wind";

type N3 = [number, number, number]; type V3 = THREE.Vector3;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const table = (X: number[], Y: number[], x: number) => { let i = 1; while (i < X.length - 1 && x > X[i]) i++; return mix(Y[i - 1], Y[i], clamp((x - X[i - 1]) / (X[i] - X[i - 1]), 0, 1)); };
export { LINE };
const N = 9;
/** her waves over the shoulder by the distance from the root (m): how long, how far aside, how far forward (m) */
const WAVE_AT = [0, 0.08, 0.17, 0.26, 0.35, 0.50], WAVE_LONG = [0.204, 0.193, 0.172, 0.156, 0.145, 0.130], WAVE_UP = [0.0007, 0.0020, 0.0055, 0.0105, 0.0125, 0.0110], WAVE_OUT = [0.0005, 0.0020, 0.0050, 0.0075, 0.0080, 0.0085];
/** how far round the wave has got there (rad) */
const turns = (s: number) => { let a = 0; for (let i = 0; i < 12; i++) a += (s / 12) * (6.283 / table(WAVE_AT, WAVE_LONG, ((i + 0.5) / 12) * s)); return a; };

/** The skull: how far it reaches from its middle in every direction. */
export class Dome {
  private R: Float32Array;
  /** `f`: the faces between the points (four corners each): with them it is as fine as the skin itself; `later`: whoever makes it goes through `measure` itself, a bit at a time */
  constructor(readonly c: V3, pts: Float32Array, use: (i: number) => boolean, f?: ArrayLike<number>, later = false, private A = f ? 128 : 44, private E = f ? 72 : 24) { this.R = new Float32Array(A * E); if (!later) atOnce(this.measure(pts, use, f)); }
  *measure(pts: Float32Array, use: (i: number) => boolean, f?: ArrayLike<number>): Generator<void, void> {
    const { c, R, A, E } = this, n = pts.length / 3, w = f ? new Float32Array(A * E) : null; const put = (px: number, py: number, pz: number) => { const x = px - c.x, y = py - c.y, z = pz - c.z, r = Math.hypot(x, y, z), a = Math.round(((Math.atan2(x, z) / 6.283185 + 1) % 1) * A) % A, e = Math.round((Math.asin(y / r) / Math.PI + 0.5) * (E - 1)), k = e * A + a; if (w) { R[k] += r; w[k]++; } else R[k] = Math.max(R[k], r); };
    if (f) { const at = (i: number, j: number) => pts[i * 3 + j], q = [0,0,0]; for (let i = 0; i < f.length; i += 4) { if (i % 200 === 0) yield; const [a, b, d, g] = [f[i], f[i + 1], f[i + 2], f[i + 3]]; if (!use(a) || !use(b) || !use(d) || !use(g)) continue; for (let u = 0; u < 5; u++) for (let v = 0; v < 5; v++) { const s = (u + 0.5) / 5, t = (v + 0.5) / 5; for(let j=0;j<3;j++) q[j] = (at(a, j) * (1 - s) + at(b, j) * s) * (1 - t) + (at(g, j) * (1 - s) + at(d, j) * s) * t; put(q[0], q[1], q[2]); } } for (let k = 0; k < A * E; k++) if (w![k]) R[k] /= w![k]; }
    else for (let i = 0; i < n; i++) if (use(i)) put(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2]);
    for (let p = 0; p < 90; p++) {
      if (p % 8 === 0) yield;
      let filled = 0;
      // Preserve the order of the four neighbours. The next sample uses
      // the previous result. Avoid allocating four pairs per empty cell.
      for (let e = 0; e < E; e++) for (let a = 0; a < A; a++) {
        const row = e * A, i = row + a;
        if (R[i]) continue;
        const left = R[row + (a + A - 1) % A], right = R[row + (a + 1) % A];
        const down = e ? R[i - A] : 0, up = e + 1 < E ? R[i + A] : 0;
        const n = +(left > 0) + +(right > 0) + +(down > 0) + +(up > 0);
        if (n > 1) {
          R[i] = (left + right + down + up) / n;
          filled++;
        }
      }
      if (!filled) break;
    }
    for (let p = 0; p < 2; p++) { const S = R.slice(); for (let e = 0; e < E; e++) for (let a = 0; a < A; a++) R[e * A + a] = (S[e * A + a] * 2 + S[e * A + ((a + 1) % A)] + S[e * A + ((a + A - 1) % A)] + S[Math.min(E - 1, e + 1) * A + a] + S[Math.max(0, e - 1) * A + a]) / 6; } const top = R.slice((E - 2) * A, E * A).reduce((a, b) => a + b, 0) / (2 * A); for (let a = 0; a < A; a++) { R[(E - 1) * A + a] = top; R[(E - 2) * A + a] = (R[(E - 2) * A + a] + top) / 2; }
  }
  at(x: number, y: number, z: number, /** (its length, where it is known; not by Math.hypot: that is ten times as slow, and hair asks a million times) */ r = Math.sqrt(x * x + y * y + z * z) || 1) { const { A, E, R } = this, a = ((Math.atan2(x, z) / 6.283185 + 1) % 1) * A, e = (Math.asin(clamp(y / r, -1, 1)) / Math.PI + 0.5) * (E - 1), i = Math.floor(a) % A, j = Math.min(E - 2, Math.floor(e)), u = a - Math.floor(a), v = e - j, k = (i + 1) % A; return (R[j * A + i] * (1 - u) + R[j * A + k] * u) * (1 - v) + (R[(j + 1) * A + i] * (1 - u) + R[(j + 1) * A + k] * u) * v; }
  /** Signed distance from the scalp. A contact needs its normal only if
   * the fibre must be moved out. Skip six field reads elsewhere. */
  out(p: V3, n?: V3, within = Infinity) {
    const x = p.x - this.c.x, y = p.y - this.c.y, z = p.z - this.c.z;
    const r = Math.sqrt(x*x + y*y + z*z) || 1e-6;
    const d = r - this.at(x, y, z, r);
    if (!n || d >= within) return d;
    const e = .012;
    const g = (a: number, b: number, c: number) => {
      const X = x + a, Y = y + b, Z = z + c, length = Math.sqrt(X*X + Y*Y + Z*Z);
      return length - this.at(X, Y, Z, length || 1);
    };
    n.set(g(e,0,0) - g(-e,0,0), g(0,e,0) - g(0,-e,0), g(0,0,e) - g(0,0,-e)).normalize();
    return d;
  }
}
export interface HairParts { hc: N3; eye: number; eyeZ: number; joints: N3[]; bones: { head: number; chest: number; spine: number; up: [number, number]; neck: number } }

export class LongHair {
  /** how far her blouse stands off her back there now (m; hero-hang.ts): hair lies on it */ under: ((x: number, y: number) => number) | null = null;
  readonly meshes: THREE.SkinnedMesh[] = []; /** air that moves by itself (m/s) */ wind = V(0.35, 0, 0.2);
  drape!: ReturnType<typeof shoulderFall>;
  private G: { anchor: V3; rest: V3[]; len: number; fat: number; root: V3; side: number; front: number; La: number; /** how firmly it lies where it was put (to the head, to the chest), a second */ hold: number[][] | null; /** see PARTS */ part: number }[] = []; private x!: Float32Array; private o!: Float32Array; private R!: Float32Array; private mats!: Float32Array; private skel!: THREE.Skeleton; private last: THREE.Matrix4[] = []; private now: THREE.Matrix4[] = []; private inv: THREE.Matrix4[] = []; private fresh = true; private dome!: Dome; private torso!: Shell; private t = 0; private rate: number[][] = [];
  constructor(readonly body: Body, readonly I: HairParts, private skeleton: THREE.Skeleton) {}
  /** Makes it. (It takes longer than all the rest of her, so it pauses: turns.ts.) */
  *grow(root: THREE.Group, L: PersonLook, cloth: { p: Float32Array; of: Uint8Array | number[] }): Generator<void, this> {
    const { body, I } = this, pc = L.tier === "pc", r = random(29), { k, w } = body, hd = I.bones.head, C = V(...I.hc), EY = I.eye, J = I.joints.map((j) => V(...j)), P = body.p, skull = (i: number) => w[i * k + hd] > 0.9 && Math.abs(P[i * 3]) < 0.0755 && P[i * 3 + 1] > EY - 0.075, dome = (this.dome = new Dome(C, P, skull, body.s.f, true)); yield* dome.measure(P, skull, body.s.f); const no = V(), v = V();
    // what is in the hair's way: neck, shoulders, back and chest with what she wears
    { const all: number[] = [], own: number[] = []; const put = (q: ArrayLike<number>, i: number, b: number) => { all.push(q[i * 3], q[i * 3 + 1], q[i * 3 + 2]); own.push(b); }; for (let i = 0; i < body.s.n; i++) { let b = 0, m = -1; for (let j = 0; j < k; j++) if (w[i * k + j] > m) { m = w[i * k + j]; b = j; } put(P, i, b); } for (let i = 0; i < cloth.of.length; i++) put(cloth.p, i, cloth.of[i]); const c = J[I.bones.chest], n = J[I.bones.neck], from = V(0, J[I.bones.spine].y - 0.06, c.z - 0.005), to = V(0, n.y + 0.075, c.z - 0.012), arm = new Set([I.bones.up[0] + 1, I.bones.up[0] + 2, I.bones.up[1] + 1, I.bones.up[1] + 2]); this.torso = new Shell(I.bones.chest, c, from, to, all, (i) => !arm.has(own[i]) && own[i] !== hd && Math.abs(all[i * 3]) < 0.235 && !(own[i] >= 22), 40, 48); }
    yield; const fall = new Fall(C, EY, dome, this.torso);
    // her ears are in its way too: how far out they reach at every height and depth (2 mm apart); beside them it comes down to the head again
    const EW = 46, EH = 54, earX = [new Float32Array(EW * EH), new Float32Array(EW * EH)]; { const f = body.s.f; for (let i = 0; i < f.length; i += 4) { const q = [f[i], f[i + 1], f[i + 2], f[i + 3]], m = Math.max(...q.map((v) => Math.abs(P[v * 3]))); if (m < 0.0725 || q.some((v) => w[v * k + hd] < 0.9 || Math.abs(P[v * 3 + 1] - EY + 0.002) > 0.050 || Math.abs(P[v * 3 + 2] - C.z + 0.016) > 0.040)) continue; for (let u = 0; u < 5; u++) for (let t = 0; t < 5; t++) { const s = u / 4, e = t / 4, [x, y, z] = [0, 1, 2].map((j) => (P[q[0] * 3 + j] * (1 - s) + P[q[1] * 3 + j] * s) * (1 - e) + (P[q[3] * 3 + j] * (1 - s) + P[q[2] * 3 + j] * s) * e), a = Math.round((z - C.z + 0.062) * 500), b = Math.round((y - EY + 0.056) * 500), G = earX[x > 0 ? 1 : 0]; if (a >= 0 && b >= 0 && a < EW && b < EH) G[b * EW + a] = Math.max(G[b * EW + a], Math.abs(x)); } } for (const G of earX) for (let n = 0; n < 9; n++) { const O = G.slice(); for (let b = 1; b < EH - 1; b++) for (let a = 1; a < EW - 1; a++) { const i = b * EW + a; G[i] = Math.max(O[i], O[i - 1] - 0.0016, O[i + 1] - 0.0016, O[i - EW] - 0.0016, O[i + EW] - 0.0016); } } }
    const earAt = (x: number, y: number, z: number) => { const a = (z - C.z + 0.062) * 500, b = (y - EY + 0.056) * 500, i = Math.floor(a), j = Math.floor(b); if (i < 0 || j < 0 || i > EW - 2 || j > EH - 2) return 0; const G = earX[x > 0 ? 1 : 0], u = a - i, v = b - j, o = j * EW + i; return (G[o] * (1 - u) + G[o + 1] * u) * (1 - v) + (G[o + EW] * (1 - u) + G[o + EW + 1] * u) * v; };
    // roots all over the scalp, even ones for the locks, any for single hairs (none long in front of the ears)
    const inside = (p: V3) => { const f = Math.abs(Math.atan2(p.x - C.x, p.z - C.z)); return p.y - (EY + LINE(f)); }, anyRoot = (h0: number, bare: (p: V3) => boolean): V3 => { for (;;) { const a = r() * 6.283, z = 1 - r() * 1.75, q = Math.sqrt(1 - z * z), d = V(Math.sin(a) * q, z, Math.cos(a) * q), p = d.multiplyScalar(dome.at(d.x, d.y, d.z)).add(C); if (inside(p) > h0 && !bare(p)) return p; } };
    const scalp = (h0 = 0) => anyRoot(h0, (p) => p.x > 0 ? p.x > 0.050 && p.y < EY + 0.034 && p.z > C.z - 0.040 : p.x < -0.060 && p.y < EY + 0.014 && p.z > C.z - 0.026), /* (her left ear is free: nothing long grows in front of it) */ scalpAny = (h0: number) => anyRoot(h0, (p) => Math.abs(p.x) > 0.055 && p.y < EY + 0.007 && p.z > C.z - 0.030 && p.z < C.z + 0.033);
    yield; fall.settle(Array.from({ length: 260 }, () => scalp(0.002)));
    // ---- the strands that swing
    const rootAt = (f: number, h: number, side: number) => { const y0 = LINE(f) + 0.006, x = side * Math.sin(f), z = Math.cos(f); let lo = -1.2, hi = 1.5; for (let i = 0; i < 24; i++) { const e = (lo + hi) / 2, R = dome.at(x * Math.cos(e), Math.sin(e), z * Math.cos(e)); if (C.y + Math.sin(e) * R - EY < y0) lo = e; else hi = e; } const e0 = lo, e = mix(e0, 1.46 - 0.16 * (1 - Math.abs(x)), h), R = dome.at(x * Math.cos(e), Math.sin(e), z * Math.cos(e)), p = V(C.x + x * Math.cos(e) * R, C.y + Math.sin(e) * R, C.z + z * Math.cos(e) * R); { const x0 = parting(p.z - C.z); if ((p.x - x0) * side < 0.002) p.x = x0 + side * 0.002; } return p; };
    /** a point of a way, `s` metres from its root */
    const on = (W: Way, s: number, o: V3) => { let i = 1; while (i < W.s.length - 1 && s > W.s[i]) i++; const t = clamp((s - W.s[i - 1]) / Math.max(1e-6, W.s[i] - W.s[i - 1]), 0, 1); return o.copy(W.p[i - 1]).lerp(W.p[i], t); };
    // (what was laid over the shoulder stays there: cloth holds hair)
    const HOLD = [[0, 0], [46, 0], [13, 0.4], [4, 2], [1, 5], [0, 7], [0, 8], [0, 8], [0, 7]];
    const put = (W: Way, p: V3, side: number, fat: number, front: number) => { const len = W.len - W.off; this.G.push({ anchor: on(W, W.off, V()), rest: Array.from({ length: N }, (_, j) => on(W, W.off + (len * j) / (N - 1), V())), len, fat, root: p, side, front, La: W.off, hold: front === 1 ? HOLD : null, part: front === 2 ? BEHIND : BEHIND + 1 }); };
    for (const side of [1, -1]) for (const [f, hs] of [[0.22, [0.25, 0.9]], [0.62, [0.12, 0.8]], [1.0, [0.1, 0.55, 0.95]], [1.42, [0.30, 0.7]], [1.85, [0.12, 0.6, 0.95]], [2.25, [0.12, 0.62]], [2.62, [0.12, 0.6, 0.95]], [2.98, [0.12, 0.6]]] as [number, number[]][]) for (const h of hs) { const p = rootAt(f, h, side), W = fall.way(p, side, 0, 0.415 - 0.045 * h - 0.03 * r()); put(W, p, side, 0.0065 + 0.0125 * h, W.front ? 1 : 0); yield; }
    // (two thin locks at the face: down along the hairline, in front of the ear, and forward again under the jaw)
    const faces = [1, -1].map((side) => { const K = [[66, 65, 1], [62, 50, 6], [55, 28, 7], [43, 3, 5], [33, -20, 4], [28, -44, 4], [31, -74, 5], [40, -104, 6], [48, side < 0 ? -140 : -122, 6]].map(([z, y, o]) => { const p = V(side * 0.066, EY + y / 1000, C.z + z / 1000); if (y > -50) for (let i = 0; i < 12; i++) p.x -= (dome.out(p) - o / 1000) * side * 0.9; else p.x = side * mix(0.066, 0.054, ss(-44, -110, y)); return p; }), c = new THREE.CatmullRomCurve3(K, false, "centripetal").getSpacedPoints(34), W: Way = { p: c, n: c.map((p) => V(p.x, 0, (p.z - C.z) * 0.6 + 0.01).normalize()), s: [0], deep: c.map(() => 0), off: 0, len: 0, side, front: false }; for (let i = 1; i < c.length; i++) W.s.push(W.s[i - 1] + c[i].distanceTo(c[i - 1])); W.len = W.s[34]; W.off = W.len * 0.40; put(W, c[0], side, 0.003, 2); return W; });
    { const L2 = this.G.filter((g) => !g.front).sort((a, b) => b.rest[N - 1].x - a.rest[N - 1].x); L2.forEach((g, i) => (g.part = Math.floor((i * BEHIND) / L2.length))); const L3 = this.G.filter((g) => g.front === 1).sort((a, b) => a.rest[6].x - b.rest[6].x); L3.forEach((g, i) => (g.part = BEHIND + 1 + Math.floor((i * 3) / L3.length))); } const M = this.G.length; this.x = new Float32Array(M * N * 3); this.o = new Float32Array(M * N * 3); this.R = new Float32Array(M * N * 3);
    // they fall from there and come to rest
    this.G.forEach((g, i) => g.rest.forEach((p, j) => this.x.set([p.x, p.y, p.z], (i * N + j) * 3))); this.o.set(this.x); this.R.set(this.x);
    const id = new THREE.Matrix4(); this.last = [id.clone(), id.clone(), id.clone(), id.clone()]; this.now = this.last.map((m) => m.clone()); this.inv = this.last.map((m) => m.clone()); const keep = this.wind.clone(); this.wind.set(0, 0, 0); for (let i = 0; i < 300; i++) { this.swing(1 / 120, i < 180 ? 7 : 3, true); if (i % 5 === 4) yield; } this.wind.copy(keep); this.R.set(this.x); this.o.set(this.x);
    this.G.forEach((g, i) => { for (let j = 0; j < N; j++) g.rest[j].fromArray(this.R, (i * N + j) * 3); });
    const curve = (a: V3, b: V3, c: V3, d: V3, f: number): V3 => { const h = (p: number, q: number, s: number, e: number) => 0.5 * (2 * q + (s - p) * f + (2 * p - 5 * q + 4 * s - e) * f * f + (3 * q - p - 3 * s + e) * f * f * f); return V(h(a.x, b.x, c.x, d.x), h(a.y, b.y, c.y, d.y), h(a.z, b.z, c.z, d.z)); };
    /** the two strands a lock goes with: those that hang nearest to it, both of one part (or neighbours would be tied together) */
    const own = (W: Way, front: number): [number, number, number] => { let a = -1, b = -1, da = 9, db = 9; const D: number[] = []; this.G.forEach((g, i) => { if (g.front !== front) { D.push(9); return; } let d = 0; for (let j = 0; j < N; j++) {
      on(W, W.off + ((W.len - W.off) * j) / (N - 1), va);
      if (W.front && W.side > 0) va.x *= -1;
      d += va.distanceTo(g.rest[j]) / N;
    } D.push(d); if (d < da) { a = i; da = d; } }); this.G.forEach((g, i) => { if (i !== a && g.front === front && g.part === this.G[a].part && D[i] < db) { b = i; db = D[i]; } }); if (b < 0) { b = a; db = da + 1; } return [a, b, clamp(db / (da + db), 0.5, 1)]; };
    /** A lock: its way with what lies across it, how it waves (`am` m wide, one wave in `wl` m of height, `ph` where it begins), and its colour: `lit` how light it gets, from `from` metres on. */
    interface Lock { W: Way; E: V3[]; ph: number; am: number; wl: number; a: number; b: number; wt: number; lit: number; from: number; k0: number; h: number; wide: number; face: boolean; /** it grows right at the parting or the crown */ top: boolean; /** how much of its length is left (1: all) */ cut?: number; /** its way before it drew near to its neighbours: the broad strip underneath keeps that, and her nape stays covered */ W0?: Way; /** the locks over her shoulder: S-waves by the distance from the root: how long and how high against the table, where they begin, how the lock drifts aside; `out`: those on her other side, which wave by the height (their hairs come from all over the head) and mostly outwards */ S?: { wl: number; am: number; ph: number; go: number; gp: number; out?: number } }
    /** the finished line of one hair or strip: points, whose bones they follow, how far along (0 to 1), metres from the root, light that reaches it (0 to 1) */
    interface Line { p: V3[]; n: V3[]; b: number[][]; w: number[][]; u: number[]; s: number[]; a: number[]; /** how far out in its wave it is (-1 to 1; phones) */ z?: number[] }
    const lock = (q: V3, side: number, face: Way | null = null): Lock => {
      const h = ss(-0.05, 0.10, q.y - C.y), W = face ?? fall.way(q, side, (r() - 0.5) * 0.16, 0.439 - 0.061 * h - 0.062 * r(), .0085, true), E = W.p.map((p, i) => V().crossVectors(va.subVectors(W.p[Math.min(W.p.length - 1, i + 1)], W.p[Math.max(0, i - 1)]), W.n[i]).normalize()), [a, b, wt] = own(W, face ? 2 : W.front ? 1 : 0), m = on(W, Math.min(W.len, W.off + 0.08), va), az = Math.atan2(m.x, -(m.z - C.z + 0.03)), c = r(), lit = c < 0.14 ? 0.08 : c < 0.46 ? 0.34 : c < 0.75 ? 0.56 : c < 0.92 ? 0.80 : 1;
      return { W, E, h, a, b, wt, lit, face: !!face, top: !face && (Math.abs(q.x - parting(q.z - C.z)) < 0.005 || Math.hypot(q.x - 0.011, q.z - C.z + 0.026) < 0.014) && q.y > C.y + 0.02, from: 0.05 + 0.13 * r(), k0: 0.90 + 0.22 * r(), am: face ? 0.0024 : (0.0062 + 0.0058 * r()) * (pc ? 1 : 0.74), wl: 0.149 + 0.022 * Math.sin(az * 2.3 + 1) + 0.020 * (r() - 0.5), ph: 1.2 + 1.6 * Math.sin(az * 1.9 + 0.5) + 1.1 * Math.sin(az * 5.3 + 2) + 1.3 * h + (r() - 0.5) * 2.4, wide: face ? 0.0032 : 0.0092 + 0.0044 * r() }; };
    /** `x`, `y`: its place in the lock (-1 to 1, across and outwards); `rx`, `rs`: where on the scalp it grows (m, across and along); `ph`, `am`: how its wave differs; `loose`: how much it leaves the lock towards its end */
    const strand = (c: Lock, seg: number, o: { x: number; y: number; rx: number; rs: number; ph: number; am: number; loose: number; short: number; far?: number; /** how much longer its waves are than the lock's */ wv?: number }, even = 0): Line => {
      const { W, E } = c, total = (W.len - o.rs) * o.short * (c.cut ?? 1), La = Math.max(0.004, W.off - o.rs), n0 = Math.max(2, Math.round(seg * clamp((La / total) * 1.05, 0.12, 0.45))), L: Line = { p: [], n: [], b: [], w: [], u: [], s: [], a: [], z: [] }; let k = 1;
      for (let i = 0; i <= seg; i++) {
        const s = i <= n0 ? (La * i) / n0 : La + ((total - La) * (i - n0)) / (seg - n0), at = s + o.rs; while (k < W.s.length - 1 && at > W.s[k]) k++; const t = clamp((at - W.s[k - 1]) / Math.max(1e-6, W.s[k] - W.s[k - 1]), 0, 1), p = curve(W.p[Math.max(0, k - 2)], W.p[k - 1], W.p[k], W.p[Math.min(W.p.length - 1, k + 1)], t), n = W.n[k - 1].clone().lerp(W.n[k], t).normalize(), e = va.copy(E[k - 1]).lerp(E[k], t).normalize(), deep = mix(W.deep[k - 1], W.deep[k], t), y = p.y - EY, u = s / total, g = c.face ? ss(0.02, -0.06, y) : ss(0.070, -0.030, y);
        const ph = c.ph + o.ph + (y / (c.wl * (o.wv ?? 1))) * 6.283, am = c.am * o.am * g, wide = c.wide * (1 - 0.38 * ss(0.45, 1, u)) + o.loose * 0.010 * ss(0.35, 1, u), in_ = ss(0, 0.052, s), far = (o.far ?? 0) * ss(0, 0.03, s);
        if (c.S) { /* (no even sine: it gets shorter and higher the further down it is, comes forward a quarter wave later, and has small bends of its own) */ const S = c.S, q = S.out ? 0.05 + Math.max(0, 0.030 - y) : at, a = S.ph + o.ph + turns(q) / S.wl, k_ = S.am * o.am * (S.out ? g : 1), A = table(WAVE_AT, WAVE_UP, q) * k_, B = table(WAVE_AT, WAVE_OUT, q) * k_ * (S.out ?? 1), [b0, b1] = S.out ? [0.10, 0.90] : [0.45, 0.55]; p.addScaledVector(e, mix(o.rx, o.x * wide, in_) + Math.sin(a) * A + S.go * Math.sin(u * 3.4 + S.gp) * ss(0.03, 0.16, at) + 0.0015 * Math.sin(at * 142 + S.gp * 7 + o.x * 3)).addScaledVector(n, (o.y * 0.0055 + 0.0010) * ss(0, 0.03, s) + (b0 + b1 * Math.sin(a - 1.31)) * B + far); }
        else p.addScaledVector(e, mix(o.rx, o.x * wide, in_) + Math.sin(ph) * am).addScaledVector(n, (o.y * 0.0042 + 0.0010) * ss(0, 0.03, s) + (0.4 + Math.cos(ph + 0.7) * 0.6) * am * 0.75 + far);
        if (W.side > 0 && !c.face && !W.front) { const zz = p.z - C.z, f = EY + 0.014; if (p.y > f - 0.040 && p.y < f + 0.030) p.y = mix(p.y, f - 0.002 + 0.007 * Math.log(1 + Math.exp((p.y - f) / 0.007)), ss(0.060, 0.030, zz) * ss(-0.022, -0.010, zz)); } // (her left ear stays free: what comes down from the temple turns back above it in a soft bow)
        // Clear the cheek. The broad interior of a lock goes back over
        // the temple. The only hairs on bare skin are the soft singles below.
        if (!c.face && y > -.107 && y < .071) {
          const temple = ss(.070,.021,y)*ss(-.105,-.043,y)*ss(.037,.058,Math.abs(p.x));
          const sweep = W.side < 0 ? ss(.065,.083,-p.x) : 0;
          const maxZ = C.z - .036 + .074*ss(-.004,.057,y) + sweep*.076 +
            (W.front && W.side > 0 ? .032*ss(.060,.080,p.x) : 0);
          p.z -= Math.max(0,p.z-maxZ)*temple;
        }
        if (c.face) {
          const loose = ss(.037,-.008,y);
          p.z += loose * (.010*Math.sin(53*y) + .008);
          p.x += W.side * loose * .0035;
        }
        // (never inside her or her clothes)
        if (y > -0.05) { const q = vb.subVectors(p, C), l = q.length(), R = dome.at(q.x, q.y, q.z) + 0.0006; if (l < R) p.copy(C).addScaledVector(q, R / l);
          else if (y > .049 && p.z > C.z) {
            // At the part the roots first lie almost flat. Lift the wave
            // as it moves away from the exposed scalp.
            const dx = Math.abs(p.x-parting(p.z-C.z));
            const part = ss(.027,.005,dx)*ss(.049,.072,y)*ss(.001,.036,p.z-C.z);
            const set = pc ? 0 : .35*ss(.026,.073,y)*ss(.038,.073,Math.abs(p.x));
            p.addScaledVector(q,-(.71*part+set)*(l-R)/l);
          }
          if (W.p[0].y > EY + 0.020 && !c.face) { const e = earAt(p.x, p.y, p.z) + 0.0026 + 0.0015 * (o.y + 1.3); if (e > 0.06 && Math.abs(p.x) < e) p.x = Math.sign(p.x) * e; } } else { const d = this.torso.rest(p, no); if (d < 0.0030 && d > -0.05) p.addScaledVector(no, 0.0030 - d); }
        n.addScaledVector(e, clamp(o.x, -1, 1) * 0.55 * in_ + /* (a broad strip turns to and fro with its wave) */ (pc ? 0 : 0.34 * g * Math.cos(ph))).normalize(); L.z!.push(g * Math.sin(ph)); L.p.push(p); L.n.push(n); L.u.push(u); L.s.push(s); L.a.push(mix(0.46, 1, Math.exp(-Math.max(0, deep - o.y * 0.003) / 0.020)) * mix(0.74, 1, ss(-1.1, 0.5, o.y)) * (1 - 0.18 * o.x * o.x) * (1 - 0.20 * g * (0.5 - 0.5 * Math.cos(ph + 0.7))));
        if (s <= La) { L.b.push([0, 0, 0, 0]); L.w.push([1, 0, 0, 0]); } else { const x = clamp((s - La) / Math.max(0.05, W.len - W.off), 0, 1) * (N - 1), j = Math.min(N - 2, Math.floor(x)), f = x - j; if (c.face) { const q = 0.30 * ss(0, 0.6, u); L.b.push([0, 1 + c.a * N + j, 1 + c.a * N + j + 1, 0]); L.w.push([1 - q, q * (1 - f), q * f, 0]); } else { L.b.push([1 + c.a * N + j, 1 + c.a * N + j + 1, 1 + c.b * N + j, 1 + c.b * N + j + 1]); L.w.push([c.wt * (1 - f), c.wt * f, (1 - c.wt) * (1 - f), (1 - c.wt) * f]); } }
      }
      for (let z = 0; z < even; z++) { const q = L.p.map((p) => p.clone()); for (let i = 1; i < seg; i++) L.p[i].copy(q[i]).multiplyScalar(2).add(q[i - 1]).add(q[i + 1]).multiplyScalar(0.25); }
      for (let i = 0; i <= seg; i++) { const t = va.subVectors(L.p[Math.min(seg, i + 1)], L.p[Math.max(0, i - 1)]).normalize(); L.n[i].addScaledVector(t, -L.n[i].dot(t)).normalize(); }
      return L; };
    /** it runs over bare skin beside the face (in front of the ear, below the hairline): there one sees every single hair, so only few do, and as fine as they are */
    const bare = (l: Line, free = false) => l.p.some((p) => p.z > C.z - 0.010 && p.y > EY - 0.075 && inside(p) < -0.005 && (!free || this.dome.out(p) < 0.0045));
    const S = new FibreBuffer(pc ? 408000 : 0), S2 = new FibreBuffer(pc ? 65200 : 6350);
    const K = { P: [] as number[], N: [] as number[], T: [] as number[], U: [] as number[], C: [] as number[], I: [] as number[], W: [] as number[], X: [] as number[] }; let count = 0;
    // dark brown at the head; further down the sun has lightened some locks a little, each from another height on
    const dark: N3 = [0.0178, 0.0113, 0.0089], warm: N3 = [0.0610, 0.0374, 0.0267], pale: N3 = [0.1070, 0.0655, 0.0438], colour = (s: number, lit: number, from: number, k0: number): N3 => { const g = ss(from, from + 0.19, s) * lit, a = Math.min(1, g * 2), b = Math.max(0, g * 2 - 1), q = k0 * (0.62 + 0.38 * ss(0.0, 0.035, s)); return [mix(mix(dark[0],warm[0],a),pale[0],b)*q,
        mix(mix(dark[1],warm[1],a),pale[1],b)*q,
        mix(mix(dark[2],warm[2],a),pale[2],b)*q]; };
    const hair = (l: Line, width: number, c: { lit: number; from: number; k0: number }, k0: number, S0 = S, loose = false, frontRoot = false) => { const m = l.p.length;
      // Fine fibres use just the sign of aQ.y. The 24 integer bits of
      // that float hold a common scalp anchor for the front hairs. Each
      // component is within 0.25 mm of its original root (9/8/7 bits).
      let tag = loose ? -width : width;
      if (frontRoot) {
        const p = l.p[0];
        tag = Math.round((p.x+.064)*3900)*32768 +
          Math.round((p.y-1.621)*3900)*128 + Math.round((p.z-.092)*2500);
      }
      S0.begin(m,(count++ * .61803398875) % 1);
      for (let i = 0; i < m; i++) { const a = l.p[Math.max(0, i - 1)], d = l.p[Math.min(m - 1, i + 1)], t = va.subVectors(d, a).normalize(), u = l.u[i], wd = width * (0.30 + 0.70 * ss(0, 0.012, l.s[i])) * (1 - 0.75 * ss(0.66, 1, u)), col = colour(l.s[i], c.lit, c.from, c.k0 * k0 * mix(1, l.a[i], 0.5)), oc = l.a[i]; S0.point(l.p[i],l.n[i],t,wd,col,u,tag,oc,l.b[i],l.w[i]);
      }
    };
    /** A strip has its steps where it bends, as many as it takes to stay `most` metres beside the real line. */
    /* (phones: the triangles of the strips for four distances; the first one is for a camera turned right up to her: there one sees every corner) */ const near4: number[][] = [[], [], [], []], rows = (l: Line, wd: number[], most: number, gap: number) => { const keep = [0], go = (a: number, b: number) => { let d = 0, m = (a + b) >> 1; for (let i = a + 1; i < b; i++) { const t = (l.s[i] - l.s[a]) / (l.s[b] - l.s[a] || 1), e = Math.max(va.copy(l.p[a]).lerp(l.p[b], t).distanceTo(l.p[i]), 0.0018 * vb.copy(l.n[a]).lerp(l.n[b], t).distanceTo(l.n[i]), 0.5 * Math.abs(mix(wd[a], wd[b], t) - wd[i])); if (e > d) { d = e; if (e > most) m = i; } } if (b - a > 1 && (d > most || b - a > gap)) { go(a, m); go(m, b); } else keep.push(b); }; go(0, l.p.length - 1); return keep; };
    /** a strip with many hairs on it, slightly hollow across, running out into a point */
    const card = (l: Line, width: number, c: { lit: number; from: number; k0: number; /** it hangs free before the ear: no hair on skin */ S?: { out?: number } }, k0: number, col: number, full = false, rough = 1) => { const b = K.P.length / 3, m = l.p.length, wide: number[] = []; /* (where it last lay over bare skin: from there on it comes back slowly, or it would begin like a brush above her free ear) */ let last = -1; for (let i = 0; i < m; i++) { const a = l.p[Math.max(0, i - 1)], d = l.p[Math.min(m - 1, i + 1)], t = V().subVectors(d, a).normalize(), n = l.n[i], e = V().crossVectors(t, n).normalize(), u = l.u[i], wd0 = (width / 2) * (full ? 0.80 + 0.20 * ss(0, 0.10, u) : 0.30 + 0.70 * ss(0, 0.10, u)) * (1 - 0.80 * ss(pc ? .58 : .685, 1, u)) * (pc ? 1 : 1 - 0.30 * (1 - l.z![i] ** 2) * ss(0.25, 0.45, u)), cl = colour(l.s[i], c.lit, c.from, c.k0 * k0 * mix(1, l.a[i], 0.5)), oc = l.a[i]; for (const s of [-1, 1]) { const q = l.p[i], bend = -wd0 * 0.38; let wd = wd0; if (l.b[i][0] === 0 && q.z > C.z - 0.02) { if (inside(q) < 0.0015) { if (c.S && c.S.out === undefined) wd *= pc ? ss(0.0035, 0.0090, this.dome.out(q)) : ss(0.0008, 0.0040, this.dome.out(q)); else if (q.x > 0 && q.y > EY + 0.003 && q.z < C.z + 0.036) wd *= 0.80 * ss(0.030, -0.016, q.z - C.z) ** 1.5; /* (tucked behind her free ear: it comes in slowly over the ear's top; begun at once it looked like a clip with a frayed end) */ else { wd = 0; if (q.x < 0 || q.y < EY + 0.003) last = l.s[i]; } } /* (a strip ends at the hairline: thinner than a picture point it would only be a row of dots on the skin) */ else { wd *= ss(0, 0.009, inside(q)) * (q.x > 0 ? mix(0.16 + 0.84 * ss(0.036, -0.008, q.z - C.z), 1, ss(0.024, 0.036, q.y - EY)) : 1); /* (the lowest ones on her free side come in slowly over the ear) */ for (let z = 0; z < 6 && inside(va.copy(q).addScaledVector(e, wd * s)) < 0.003; z++) wd *= 0.6; } } if (last >= 0) wd *= ss(0.002, 0.038, l.s[i] - last); if (s < 0) wide.push(wd); else wide[i] = Math.max(wide[i], wd); K.P.push(q.x + e.x * wd * s + n.x * bend, q.y + e.y * wd * s + n.y * bend, q.z + e.z * wd * s + n.z * bend); K.N.push(n.x + e.x * 0.42 * s, n.y + e.y * 0.42 * s, n.z + e.z * 0.42 * s); K.T.push(t.x, t.y, t.z, u); K.U.push((col + (s + 1) / 2) / 4, full ? 0.026 + 0.974 * u : u); K.C.push(cl[0], cl[1], cl[2], oc); K.I.push(...l.b[i]); K.W.push(...l.w[i]); } }
      if (pc) { const w = rows(l, wide, c.S && !c.S.out ? .00065 : .0011, 7); for (let i = 1; i < w.length; i++) { const u = b + w[i - 1] * 2, v = b + w[i] * 2; if (wide[w[i - 1]] + wide[w[i]] > 0) K.X.push(u, u + 1, v, u + 1, v + 1, v); } }
      if (!pc) near4.forEach((X, z) => {
        // Follow the curves over the shoulder most closely. Hidden layers
        // tolerate longer segments, especially in the walking camera.
        const front = c.S && !c.S.out;
        const error = front ? [.00053, .00109, .00335, .0078] : [.00084, .00178, .0049, .0092];
        const w = rows(l, wide, error[z] * rough, [6, 9, 14, 19][z]); for (let i = 1; i < w.length; i++) { const u = b + w[i - 1] * 2, v = b + w[i] * 2; if (wide[w[i - 1]] + wide[w[i]] > 0) X.push(u, u + 1, v, u + 1, v + 1, v); } }); };
    // ---- locks: a broad strip underneath, narrower ones on it, and many single hairs, which hang together in fives to tens
    const LOCKS = pc ? 124 : 51, PER = pc ? 36 : 2, SEG = pc ? 52 : 44, roots: V3[] = []; for (let i = 0; i < LOCKS; i++) { let best: V3 | null = null, bd = -1; for (let j = 0; j < 12; j++) { const p = scalp(0.003); let d = 9; for (const q of roots) d = Math.min(d, q.distanceToSquared(p)); if (d > bd) { bd = d; best = p; } } roots.push(best!); if (i % 16 === 15) yield; }
    for (const side of [1, -1]) for (let i = 0; i < (pc ? 13 : 8); i++) { const z = mix(0.086, -0.022, (i + (side > 0 ? 0.1 : 0.6) + 0.3 * r()) / (pc ? 13 : 8)), d = V(parting(z) + side * 0.0010, 0.07, z); for (let j = 0; j < 8; j++) { d.y = Math.sqrt(Math.max(1e-6, dome.at(d.x, d.y, d.z) ** 2 - d.x * d.x - d.z * d.z)); } if (EY + LINE(0.1) < C.y + d.y + 0.004) roots.push(d.add(C)); }
    for (let i = 0; i < (pc ? 16 : 8); i++) { const a = mix(1.7, 4.6, (i + 0.5) / (pc ? 16 : 8)), d = V(0.011 + Math.sin(a) * (0.006 + 0.006 * (i % 2)), 0.075, -0.026 + Math.cos(a) * (0.006 + 0.006 * (i % 2))); for (let j = 0; j < 8; j++) d.y = Math.sqrt(Math.max(1e-6, dome.at(d.x, d.y, d.z) ** 2 - d.x * d.x - d.z * d.z)); roots.push(d.add(C)); }
    const locks: Lock[] = []; for (const q of roots) { locks.push(lock(q, q.x > parting(q.z - C.z) ? 1 : -1)); yield; } locks.push(...faces.map((W, i) => ({ ...lock(W.p[0], i ? -1 : 1, W), lit: 0.5, from: 0.03 })));
    // The fall fans out from behind her right cheek. Adjacent locks
    // share the large bends, with short, finer lengths next to the neck.
    // Only a few tips on the other side turn forward over the seam.
    {
      const noise = random(93);
      for (const c of locks) if (c.W.front && !c.face) {
        const left = c.W.side > 0;
        const across = clamp((-c.W.p[c.W.p.length-1].x-.040)/.110, 0, 1);
        const wave = Math.sin(across*6.8+.41), r0 = noise();
        c.S = {
          wl: .93 + .14*noise() + .036*wave,
          am: (.74 + .28*noise()) * (pc ? 1 : .96),
          ph: 1.28 + 1.99*wave + 1.26*(noise()-.5),
          go: .018*(noise()-.5), gp: 6*noise()
        };
        c.wide *= left ? .37 : .85+.46*noise();
        c.cut = (pc ? 0 : .068) + (left ? .690+.27*r0 : .906+.186*r0+.035*wave - .067*(1.-ss(0,.24,across)));
        c.lit = .095 + .59*c.lit;
        if (left) { c.S.go *= .87; c.S.am *= .87; }
      }
    }
    // her other side: four locks next to each other that wave together, so that the outline has three or four loose waves and no straight edge; their ends hang at different heights
    { const q = random(83), at = (c: Lock) => { const p = on(c.W, Math.min(c.W.len, c.W.off + 0.10), V()); return Math.atan2(p.x - C.x, p.z - C.z + 0.022); }, F = locks.filter((c) => !c.face && !c.W.front && c.W.side > 0).map((c) => [at(c), c] as [number, Lock]).sort((a, b) => a[0] - b[0]), many = 4; let ph = 2.1; for (let g = 0; g < many; g++) { ph += 0.75 + 0.7 * q(); const wl = 0.92 + 0.22 * q(), am = 0.80 + 0.24 * q(), cut = [1.02, 0.87, 0.97, 0.90][g], go = (q() - 0.5) * 0.018, gp = q() * 6.283; for (const [, c] of F.slice(Math.floor((g * F.length) / many), Math.floor(((g + 1) * F.length) / many))) { c.S = { wl: wl * (0.98 + 0.04 * q()), am: am * (0.88 + 0.24 * q()), ph: ph + (q() - 0.5) * 0.5, go, gp, out: 1.11 }; c.cut = cut * (0.93 + 0.12 * q()); } } }
    // behind, what goes together also hangs together: from the shoulders down the locks of one part draw near to its middle, so that one sees five of them, with gaps between, each with a bend of its own and its end at another height
    { const q = random(47), mid = Array.from({ length: BEHIND }, (_, p) => { const L = this.G.filter((g) => !g.front && g.part === p); return Array.from({ length: N }, (_, j) => { const m = V(); for (const g of L) m.addScaledVector(g.rest[j], 1 / Math.max(1, L.length)); return m; }); }), how = mid.map((_, p) => ({ near: (0.21 + 0.15 * q()) * (pc ? 1 : 0.16), way: (p % 2 ? 1 : -1) * (0.006 + 0.005 * q()), bow: 14 + 6 * q(), at: 6 * q(), /* (phones have few and broad locks: drawn together as much they would leave her nape bare) */ cut: [0.99, 0.91, 1.02, 0.93, 1.00][p] ?? 1, ph: (q() - 0.5) * 2.4 }));
      for (const c of locks) { if (c.face || c.W.front) continue; const p = this.G[c.a].part, M_ = mid[p], h = how[p]; c.W0 = c.W; c.W = { ...c.W, p: c.W.p.map((o, i) => { const x = c.W.s[i] - c.W.off; if (x <= 0.02) return o; const u = clamp(x / Math.max(0.05, c.W.len - c.W.off), 0, 1) * (N - 1), j = Math.min(N - 2, Math.floor(u)), f = u - j, k = h.near * ss(pc ? 0.07 : 0.13, pc ? 0.25 : 0.28, x); return V(o.x + (mix(M_[j].x, M_[j + 1].x, f) - o.x) * k + (pc ? h.way * Math.sin(x * h.bow + h.at) * ss(0.05, 0.20, x) : 0), o.y, o.z + (mix(M_[j].z, M_[j + 1].z, f) - o.z) * k * 0.7); }) }; c.cut = (c.cut ?? 1) * mix(1, h.cut, c.S ? 0.4 : 1) * (0.95 + 0.10 * q()); c.ph = mix(c.ph, 2 + h.ph, pc ? 0.55 : 0.12); } }
    // A continuous low layer under the fewer locks on phones. Radial
    // rows follow the actual skull from the hairline, disappearing under
    // the part. Use the same strip shader and draw list at every distance.
    if (!pc) for (const side of [-1,1]) {
      const around = 18, rows = 7;
      for (let i=0;i<=around;i++) for (let j=0;j<=rows;j++) {
        const f = .015+2.35*i/around, u = j/rows, p = rootAt(f,u,side);
        // The part curves away from the head's centre line. Start each
        // side on that curve and let the next column fan out from it.
        const split = parting(p.z-C.z);
        p.x = mix(split+side*(.00067+.00029*Math.sin(j*3.4)),p.x,ss(0,.35,f-.015));
        const n = V(), d = dome.out(p,n);
        const flat = ss(.002,.026,Math.abs(p.x-parting(p.z-C.z)));
        const layer = ss(0,.19,u)*(.0024+.0078*flat);
        p.addScaledVector(n,layer-d-.0008);
        const t = fall.dir(p,side,n,V()), k = K.P.length/3;
        K.P.push(p.x,p.y,p.z); K.N.push(n.x,n.y,n.z);
        K.T.push(t.x,t.y,t.z,-1); K.U.push(.11+.54*u, .11+.66*i/around);
        K.C.push(.012,.008,.006,.56);
        K.I.push(0,0,0,0); K.W.push(1,0,0,0);
        if (j && i) for (const x of near4) x.push(k-rows-2,k-1,k,k,k-rows-1,k-rows-2);
      }
    }
    // A lower layer under the open waves. Pick existing locks by where
    // they reach the shoulder blades. Keep their two guide weights, bend
    // gradually into the spaces between them and stagger the free ends.
    const under = locks.filter(c => !c.face && !c.W.front).map(c => {
      const centre = on(c.W, Math.min(c.W.len, c.W.off + .17), V());
      return { c, centre };
    });
    if (under.length) {
      const ii = pc ? 18 : 13;
      for (let i = 0; i < ii; i++) {
        const x = mix(-.084, .088, (i + .5)/ii);
        const score = (a: typeof under[number]) => Math.abs(a.centre.x-x) + .36*Math.max(0, a.centre.z+.063);
        const { c, centre } = under.reduce((a,b) => score(a) < score(b) ? a : b);
        const line = strand({ ...c, cut: 1 }, 26, {
          x: .1, y: -.8, rx: 0, rs: .01, ph: Math.sin(i*2.35), am: .84,
          loose: .27, short: .97+.072*Math.sin(i*3.5),
        });
        const dx = clamp(x-centre.x,-.032,.032);
        line.p.forEach(p => {
          const s = ss(.07, .19, EY-p.y);
          p.x += s*(dx+.005*Math.sin(i*1.41+42*p.y));
          p.z -= .0035*s;
        });
        card(line, pc ? .020 : .032, c, .76, i%4, false, 1.8);
      }
    }
    const dress = ((c: Lock, i: number) => { const q0 = c.W.p[0], edge = q0.y < EY + 0.0585 && q0.z > C.z - 0.03 && inside(q0) < 0.036; /* (over the shoulder one sees it from the side: narrower there, or it is a black band with corners) */ const over = !!c.S && !c.S.out; if (!c.face && !edge && !(over && c.W.side > 0)) card(strand(c.W0 ? { ...c, W: c.W0, cut: 1 } : c, SEG, { x: 0, y: -1.3, rx: 0, rs: 0, ph: 0, am: 1, loose: 0, short: c.W0 ? (pc ? 0.84 : 1.03) : 0.95 }), (pc ? (over ? 1.68 : c.W0 ? 3.0 : 2.5) : over ? 3.15 : 4.95) * c.wide, { ...c, lit: c.lit * 0.55 }, 0.75, pc ? i % 4 : i % 3, c.top, 2.2);
      if (!c.face && edge && !(over && c.W.side > 0)) card(strand(c, SEG, { x: 0, y: -0.9, rx: 0, rs: 0.010, ph: 0, am: 1, loose: 0, short: 0.92 }), (pc ? (over ? 1.3 : 1.7) : over ? 2.6 : 2.4) * c.wide, { ...c, lit: c.lit * 0.55 }, 0.75, pc ? i % 4 : 3, false, 2.2);
      const wisp = over && c.W.side > 0;
      const TW = c.face ? 4 : over && c.W.side > 0 ? (pc ? 4 : 2) : pc ? 7 : c.S && !c.S.out ? 5 : 3; for (let j = 0; j < TW; j++) { const x = c.face ? (j - 1.5) * 0.62 : ((j + 0.5) / TW) * 2 - 1 + (r() - 0.5) * 0.3, y = c.face ? (r() - 0.5) * 0.8 : (r() - 0.45) * 1.6 * (1 - 0.4 * x * x), ph = (r() - 0.5) * (c.face ? 1.8 : pc ? 0.9 : 1.9), am = 0.75 + 0.5 * r(), /* (towards its end a lock over the shoulder splits into three) */ loose = c.S && !c.S.out ? ((j % 3) - 1) * 1.5 + (r() - 0.5) * 0.5 : (r() - 0.5) * (c.face ? 2.6 : 1.6), short = c.face ? (c.W.side > 0 ? 0.30 + 0.30 * r() : 0.52 + 0.48 * r()) : c.S && !c.S.out ? 1 - 0.07 * (j % 3) - 0.05 * r() : 0.86 + 0.14 * r(), lit = clamp(c.lit * (pc ? 0.65 + 0.7 * r() : 0.80 + 0.4 * r()), 0, 1.1), /* (phones: strips are broad there, so neighbours differ less) */ k = pc ? 0.62 + 0.80 * r() * r() + 0.10 * r() : 0.84 + 0.24 * r() * r() + 0.06 * r(), rs = (c.top ? 0.002 : 0.012) * r(); let rx = (r() - 0.5) * 0.022; const S_ = !!c.S && !c.S.out, fine_ = S_ ? (r() - 0.5) * (pc ? .81 : 1.02) : 0; /* (phones have few and broad strands there: in step they would cross like a plait) */ /* (hair that lies in front over the shoulder one sees from close by: each strand there has waves of its own, broad and narrow ones lie side by side) */ const fore = pc && S_, wv = 0.965 + 0.07 * r(), ph2 = S_ ? fine_ + .17*Math.sin(j*3.4+i*8) : ph, am2 = S_ ? 0.90 + 0.22 * r() : am, seg = SEG, broad = fore ? .33 + .89 * r() * r() : S_ ? .70+.30*Math.sin(j+2*i) : 1; if (!c.face) for (let q = 0; q < 6 && inside(va.copy(c.W.p[0]).addScaledVector(c.E[0], rx)) < 0.004; q++) rx *= 0.5;
        if (!c.face && !wisp) card(strand(c, seg, { x, y: y - 0.25, rx, rs, ph: ph2, am: am2, wv, loose, short: short * (pc || !over ? .97 : 1.055) }), (pc ? .0042 : over ? .0084 : .0105) * broad, { ...c, lit }, (pc || !over ? .88 : .75) * k, pc ? (i + j + 1) % 4 : edge ? 3 : (i + j) % 3, c.top);
        for (let z = 0; z < (c.face ? (pc ? 5 : 1) : pc ? PER / 7 : 0); z++) { const l = strand(c, pc ? (fore ? 34 : 26) : 16, { x: x + (r() + r() - 1) * 0.17, y: y + (r() + r() - 0.8) * 0.36, rx: c.face ? (r() - 0.5) * 0.003 : rx + (r() - 0.5) * 0.009, rs: c.face ? 0 : clamp(rs + (r() - 0.5) * (c.top ? 0.003 : 0.008), 0, 0.02), ph: ph2 + (r() - 0.5) * (fore ? 0.82 : 0.25), am: am2 * (0.92 + 0.16 * r()), wv: wv * (fore ? 0.97 + 0.06 * r() : 1), loose: loose + (r() - 0.5) * 0.5, short: clamp(short + (r() - 0.5) * 0.10, 0.6, 1) }), skin = c.face || (c.W.p[0].z > C.z - 0.02 && bare(l, c.W.front)), q = r(); if (skin && q > (c.face ? (c.W.side > 0 ? 0.55 : 0.85) : 0.22)) continue; hair(l, skin ? (pc ? (c.face ? 0.000139 : 0.000084) : 0.000155) : (c.face ? 0.7 : 1) * (pc ? (wisp ? (j === 1 ? .000168 : .000115) : fore ? .000157 : .000215) : .00055) * (fore ? .52 + .90*r() : .8 + .4*r()), { ...c, lit: clamp(lit * (0.8 + 0.4 * r()), 0, 1.1) }, k * (0.80 + 0.40 * r()), skin || wisp ? S2 : S, skin || wisp); } } });
    for (const [i, c] of locks.entries()) { dress(c, i); yield; }
    // loose ones over the top and round the outline, short soft ones along the hairline
    for (let i = 0; i < (pc ? 320 : 8); i++) { if (i % 20 === 19) yield; const p = scalp(0.0005), c = lock(p, p.x > parting(p.z - C.z) ? 1 : -1), l = strand(c, pc ? 30 : 29, { x: (r() - 0.5) * 2.4, y: 1 + r(), rx: 0, rs: 0, ph: (r() - 0.5) * 2.5, am: 0.6 + 0.9 * r(), loose: (r() - 0.5) * (pc ? 4 : 1.6), short: 0.8 + 0.2 * r(), far: 0.001 + (pc ? 0.009 : 0.004) * r() * r() }, pc ? 3 : 8); if (p.z > C.z - 0.02 && bare(l) && r() < (pc ? 0.6 : 0.9)) continue; hair(l, (pc ? 0.000112 : 0.00023) * (0.8 + 0.4 * r()), c, 1.05 + 0.2 * r(), S2, true); }
    // strands that have come away from the rest, two to four together, each small group with a wave of its own: hair that was washed, not set
    { const q = random(57), top = locks.filter((c) => !c.face && c.W.deep[Math.round((c.W.deep.length - 1) * 0.55)] < 0.010); for (let i = 0; i < (pc ? 46 : 12); i++) { yield; const c = top[Math.floor(q() * top.length)], far = 0.003 + 0.007 * q(), x = (q() - 0.5) * 2.2, ph = q() * 6.283, wv = 0.80 + 0.5 * q(), am = 0.7 + 0.7 * q(), loose = (q() - 0.5) * 2.6, short = 0.50 + 0.45 * q(), many = pc ? 2 + Math.floor(q() * 3) : 2, /* (phones: their hair reaches less far out, the strands would stand beside it like wires) */ near_ = pc ? 1 : 0.35; for (let z = 0; z < many; z++) { const l = strand(c, pc ? 32 : 20, { x: x * Math.sqrt(near_) + (q() - 0.5) * 0.7, y: 1.2 * near_, rx: (q() - 0.5) * 0.008, rs: 0, ph: ph + (q() - 0.5) * 0.7, am: am * (0.85 + 0.3 * q()), wv: wv * (0.96 + 0.08 * q()), loose: loose * near_ + (q() - 0.5) * 1.2, short: short * (0.88 + 0.2 * q()), far: far * near_ * (0.7 + 0.5 * q()) }, 2), k = q(); if (c.W.p[0].z > C.z - 0.02 && bare(l, true)) continue; hair(l, (pc ? 0.00030 : 0.00050) * (0.8 + 0.4 * k), { ...c, lit: Math.max(c.lit, 0.45) }, 1.1, S2, true); } } }
    // Loose ends in front on phones. Use the same soft subpixel hair
    // renderer as the forehead, giving the locks a fine taper at the tips.
    if (!pc) locks.forEach((c,i) => {
      if (!c.W.front || c.face) return;
      if (c.W.side > 0) {
        for (let j=0;j<6;j++) {
          const phase = i*7+j*2.7;
          const l = strand(c,21,{x:Math.sin(phase), y:.3*Math.cos(phase), rx:0, rs:.003*j,
            ph:.19*Math.cos(phase),am:.87,loose:.23,short:.84+.16*Math.sin(phase)});
          hair(l,.000216+.000063*Math.cos(phase),c,1,S2,true);
        }
        return;
      }
      for (let j=0;j<2;j++) {
        const q = 3.7*j+4*i;
        const l = strand(c,20,{x:Math.sin(q), y:.61+.3*Math.sin(q*4), rx:0, rs:.015,
          ph:.36*Math.cos(q*1.25),am:.97,loose:.51*Math.sin(q*1.78),short:.95+.105*Math.cos(q)});
        hair(l,.000299+.000056*Math.cos(q),c,1.04+.44*Math.sin(2*q),S2,true);
      }
    });
    // short ones that lie across the parting: it is no drawn line
    { const q = random(61); for (let i = 0; i < (pc ? 110 : 33); i++) { const z = mix(0.094, 0.040, q()), side = q() < 0.5 ? 1 : -1, d = V(parting(z) + side * (0.0008 + 0.0045 * q()), 0.07, z), n = V(), l: Line = { p: [], n: [], b: [], w: [], u: [], s: [], a: [0.7, 0.8, 0.9, 1, 1, 1] }, len = 0.012 + 0.022 * q(), cu = (q() - 0.5) * 1.2; for (let j = 0; j < 8; j++) d.y = Math.sqrt(Math.max(1e-6, dome.at(d.x, d.y, d.z) ** 2 - d.x * d.x - d.z * d.z)); const p = d.add(C), way = V((pc || i%4===0 ? -side : side) * (0.45 + 0.6 * q()), 0, -(0.35 + 0.8 * q())); if (inside(p) < 0.002) continue; dome.out(p, n); way.addScaledVector(n, -way.dot(n)).normalize(); const e = V().crossVectors(way, n); for (let j = 0; j <= 5; j++) { const u = j / 5, o = p.clone().addScaledVector(way, len * u).addScaledVector(e, cu * len * u * u * 0.4); const h = dome.out(o, no); o.addScaledVector(no, 0.0006 + 0.0034 * Math.sin(u * 2.5) - h); l.p.push(o); l.n.push(no.clone()); l.b.push([0, 0, 0, 0]); l.w.push([1, 0, 0, 0]); l.u.push(u); l.s.push(u * len); } hair(l, (pc ? 0.00026 : 0.00033) * (0.8 + 0.4 * q()), { lit: 0.25 + 0.4 * q(), from: 0, k0: 1 }, 0.9 + 0.4 * q(), S2); } }
    for (let i = 0; i < (pc ? 3000 : 314); i++) { if (i % 100 === 99) yield; let p = scalpAny(-0.003), g = 0; while ((inside(p) > 0.014 * r() || p.z < C.z - 0.035) && g++ < 90) p = scalpAny(-0.003);
      // A soft broken fringe below the outline. Lay these close to the skin,
      // with some pointing down along the temple and others swept back.
      const temple = i%6===0;
      if (temple) {
        const f = .75+.47*((i*.618034)%1);
        p = rootAt(f, -.13+.145*((i*.74705)%1), i%12 ? 1 : -1);
      }
      const n = V(), d = dome.out(p, n), side = p.x > parting(p.z - C.z) ? 1 : -1, dir = fall.dir(p, side, n, V()), wild = r() < 0.4; void d; const len = wild ? 0.007 + 0.013 * r() : 0.010 + 0.022 * r(), l: Line = { p: [], n: [], b: [], w: [], u: [], s: [], a: [0.5, 0.5, 0.55, 0.6, 0.6] }, cu = (r() - 0.5) * (wild ? 2.8 : 1.1); if (temple) {
        p.addScaledVector(n,-d);
        dir.y -= .72+.56*Math.sin(13*i);
        dir.z += .51*Math.sin(5.1*i);
      }
      dir.x += (r() - 0.5) * (wild ? 1.5 : 0.6); dir.y += wild ? 1.1 * (r() - 0.55) : 0.25 * (r() - 0.3); dir.addScaledVector(n, -dir.dot(n)).normalize(); const e = V().crossVectors(dir, n); const steps = pc ? 4 : 3; for (let j = 0; j <= steps; j++) { const u = j / steps, q = p.clone().addScaledVector(dir, len * u).addScaledVector(n, 0.0004 + (temple ? .0011 : .0030) * Math.sin(u * 2.2)).addScaledVector(e, cu * len * u * u * 0.4); const dd = dome.out(q, no, .0005); if (dd < 0.0005) q.addScaledVector(no, 0.0005 - dd); l.p.push(q); l.n.push(n); l.b.push([0, 0, 0, 0]); l.w.push([1, 0, 0, 0]); l.u.push(u); l.s.push(u * len); } hair(l, (pc ? (wild ? 0.000074 : 0.000094) : 0.00016) * (0.8 + 0.5 * r()), { lit: 0.12, from: 0, k0: 1 }, 0.7 + 0.4 * r(), S2, false, !temple && p.z-C.z>.054 && Math.abs(p.x)<.063); }
    yield; // ---- drawn as skinned shapes whose bones are the swinging points
    const dummy = new THREE.Bone(), sk = (this.skel = new THREE.Skeleton(Array.from({ length: 1 + M * N }, () => dummy), Array.from({ length: 1 + M * N }, () => new THREE.Matrix4()))); sk.update = () => {}; sk.computeBoneTexture(); this.mats = sk.boneMatrices as Float32Array; for (let i = 0; i <= M * N; i++) new THREE.Matrix4().toArray(this.mats, i * 16); // (three.js makes a new list for the texture: it is that one that counts)
    const drape = this.drape = shoulderFall(this.now[1], this.G.flatMap((g, i) => g.front === 1 ? [i] : []), N, EY, L.field, !pc);
    const mesh = (g: THREE.BufferGeometry, m: THREE.Material, name: string) => {
      const compile = m.onBeforeCompile, key = m.customProgramCacheKey;
      m.onBeforeCompile = (sh, r) => {
        compile.call(m, sh, r);
        Object.assign(sh.uniforms, drape.uniforms);
        sh.vertexShader = drape.vert + "\n" + sh.vertexShader.replace(
          "#include <skinning_vertex>", "#include <skinning_vertex>\n" + drape.posed);
      };
      m.customProgramCacheKey = () => key.call(m) + drape.key;
      const o = new THREE.SkinnedMesh(g, m); o.name = name; o.bind(sk, new THREE.Matrix4()); o.boundingSphere = new THREE.Sphere(V(0, 1.4, 0), 0.9); o.frustumCulled = false; o.receiveShadow = true; root.add(o); this.meshes.push(o); return o; }, B1: HairLook = { ...L, ao: false, cut: "waves" };
    yield; { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(K.P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(K.N, 3)); g.setAttribute("aT", new THREE.Float32BufferAttribute(K.T, 4)); g.setAttribute("uv", new THREE.Float32BufferAttribute(K.U, 2)); g.setAttribute("aC", new THREE.Float32BufferAttribute(K.C, 4)); g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(K.I,4));
      g.setAttribute("skinWeight",new THREE.Float32BufferAttribute(K.W,4));
      g.setIndex(pc ? K.X : near4[0]);
      mesh(g,lockMaterial(B1,pc ? .46 : .28,96,false,pc ? 0 : 6),"hero-hair"); if (!pc) together(g, near4.map((x) => Uint32Array.from(x))); }
    yield; if (S.count) mesh(S.geometry(.0005),singleMaterial(B1,.47),"hero-hairs");
    yield; mesh(S2.geometry(.0002,true),fineMaterial(B1,.5),"hero-fine");
    for (const m of this.meshes) { yield; hairs(m); }
    // how firmly each point keeps its place on the head (first) and on the back (below), a second
    this.rate = Array.from({ length: N }, (_, j) => [[0, 46, 13, 4.5, 1.6, 0.5, 0.2, 0.1, 0.05][j], [0, 0, 0, 0.1, 0.35, 0.8, 1.1, 1.2, 1.2][j]]);
    return this;
  }
  /** One small step of time. Matrices 0 head, 1 chest, 2 and 3 upper arms (from the resting shape to the world). */
  private swing(h: number, damp: number, settle = false) {
    const { G, x, o, R } = this, Q = settle ? 0 : this.quick, off = (this.off ??= new Float32Array(G.length * N).fill(0.01)), [MH, MC, ML, MR] = this.now, [IH, IC, IL, IR] = this.inv, p = va, q = vb, n = vc, g = -9.81 * h * h, keep = Math.exp(-damp * h), M = G.length, J = this.I.joints, up = this.I.bones.up;
    for (let i = 0; i < M; i++) {
      // (no two strands alike: up to a fifth heavier or lighter in the air; and each goes a good third of the way up and down with the head, as hair that lies on hair does)
      const [calm, air, along] = PARTS[G[i].part], own = air * (1 + 0.08 * Math.sin(i * 12.9)), /* (in the wind of an open car it comes off her back) */ loose = 1 / (1 + this.flut * 0.55), fr = settle ? 0 : calm * h * (0.35 + 0.65 * loose) * (1 + 0.9 * this.spun), rest = settle ? 0 : 1, D = this.went.elements, up1 = settle ? 0 : clamp(this.lift, -0.9 * h, 0.9 * h) * (0.38 - 0.24 * Q); if (up1) for (let j = 1; j < N; j++) { const e = (i * N + j) * 3 + 1; x[e] += up1; o[e] += up1; }
      const s = G[i], b = i * N, l = s.len / (N - 1), a = b * 3, fl = this.flut, /* (each part sways slowly, 0.6 to 1.2 times a second, and flutters finely over that) */ slow = fl ? Math.sin(this.t * (4.2 + 0.55 * G[i].part) + G[i].part * 1.9) : 0, gx = fl ? fl * (0.30 * Math.sin(this.t * 9.3 + i * 2.1) + 0.24 * slow) : 0, gy = fl ? fl * 0.22 * Math.sin(this.t * 11.7 + i * 1.3) : 0, gz = fl ? fl * (0.30 * Math.cos(this.t * 8.1 + i * 2.9) + 0.16 * Math.sin(this.t * 3.7 + G[i].part * 2.6)) : 0; p.fromArray(R, a).applyMatrix4(MH); x[a] = p.x; x[a + 1] = p.y; x[a + 2] = p.z; o[a] = p.x; o[a + 1] = p.y; o[a + 2] = p.z;
      for (let j = 1; j < N; j++) { const e = (b + j) * 3, u = j / (N - 1); if (rest) { /* (friction where it lies on her, hardly any where the wind has taken it off) */ const late = 1 - Math.exp(-fr * (1 - (0.3 + 0.13 * LONG[G[i].part]) * u) * (0.80 + 0.20 * ss(0.045, 0.012, off[b + j]) * (1 - Q))); /* (the ends keep more of their own way: they come after the rest) */ /* (what it does against her back dies away, not what it does with her: it doesn't whip when she turns or stops) */ const X = x[e], Y = x[e + 1], Z = x[e + 2]; o[e] -= (D[0] * X + D[4] * Y + D[8] * Z + D[12] - X - (X - o[e])) * late; o[e + 1] -= (D[1] * X + D[5] * Y + D[9] * Z + D[13] - Y - (Y - o[e + 1])) * late; o[e + 2] -= (D[2] * X + D[6] * Y + D[10] * Z + D[14] - Z - (Z - o[e + 2])) * late; } const vx = x[e] - o[e], vy = settle || this.room ? x[e + 1] - o[e + 1] : Math.min(x[e + 1] - o[e + 1], this.lift + (0.7 + 0.5 * Q) * h), /* (never flung up much faster than the head goes) */ vz = x[e + 2] - o[e + 2], rx = vx / h - this.wind.x - gx * u, ry = vy / h - this.wind.y - gy * u, rz = vz / h - this.wind.z - gz * u, k = ((0.10 + 0.24 * u * u) * Math.hypot(rx, ry, rz) + 0.35) * own, dr = Math.min(0.35, k * h) * h; o[e] = x[e]; o[e + 1] = x[e + 1]; o[e + 2] = x[e + 2]; x[e] += vx * keep - rx * dr; x[e + 1] += vy * keep - ry * dr + g; x[e + 2] += vz * keep - rz * dr;
        const [kh, kc] = s.hold ? s.hold[j] : settle ? [j === 1 ? 30 : j === 2 ? 5 : 0, 0] : [this.rate[j][0], this.rate[j][1] * along * loose * loose * (1 - 0.65 * this.spun)]; if (kh) { p.fromArray(R, e).applyMatrix4(MH); const t = 1 - Math.exp(-kh * h); x[e] += (p.x - x[e]) * t; x[e + 1] += (p.y - x[e + 1]) * t; x[e + 2] += (p.z - x[e + 2]) * t; } if (kc) { p.fromArray(R, e).applyMatrix4(MC); if (settle) { const t = 1 - Math.exp(-kc * h); x[e] += (p.x - x[e]) * t; x[e + 1] += (p.y - x[e + 1]) * t; x[e + 2] += (p.z - x[e + 2]) * t; } else { /* (it slides back to its place, it isn't pulled there: no spring) */ const t = 1 - Math.exp(-kc * h * (s.hold ? 1 - 0.65 * Q : 1 - 0.8 * Q)), a = (p.x - x[e]) * t, c = (p.y - x[e + 1]) * t, d = (p.z - x[e + 2]) * t; x[e] += a; x[e + 1] += c; x[e + 2] += d; o[e] += a; o[e + 1] += c; o[e + 2] += d; } } }
      for (let it = 0; it < 4; it++) {
        // as long as it was, neighbour by neighbour
        for (let j = 1; j < N; j++) { const e = (b + j) * 3, f = e - 3, dx = x[e] - x[f], dy = x[e + 1] - x[f + 1], dz = x[e + 2] - x[f + 2], d = Math.hypot(dx, dy, dz) || 1e-6, c = (d - l) / d, w = j === 1 ? 0 : it === 3 ? 0.12 : 0.42; x[f] += dx * c * w; x[f + 1] += dy * c * w; x[f + 2] += dz * c * w; x[e] -= dx * c * (1 - w); x[e + 1] -= dy * c * (1 - w); x[e + 2] -= dz * c * (1 - w); }
        if (it !== 1 && it !== 3) continue;
        // round the head, the neck, the shoulders and the arms, not through them
        for (let j = 1; j < N; j++) { const e = (b + j) * 3; p.set(x[e], x[e + 1], x[e + 2]); let hit = 0; const push = (d: number, m: THREE.Matrix4, arm = false) => { n.transformDirection(m); if (arm && n.y > 0) n.y *= 0.1; /* (an arm that goes up moves hair aside, it does not carry it up) */ x[e] += n.x * d; x[e + 1] += n.y * d; x[e + 2] += n.z * d; if (!settle) { o[e] += n.x * d * 0.8; o[e + 1] += n.y * d * 0.8; o[e + 2] += n.z * d * 0.8; } /* (laid aside, not thrown) */ p.set(x[e], x[e + 1], x[e + 2]); hit = 1; };
          // (never under the chin: a lock that swings forward goes past the jaw and the throat on its own side)
          if (j > 1 && !settle) { q.copy(p).applyMatrix4(IH); const y = this.I.eye - q.y, sd = s.side, w0 = 0.080 * ss(0.05, 0.09, y) * ss(0.27, 0.19, y), w = s.hold ? Math.min(w0, 0.92 * Math.max(0, R[e] * sd)) : w0; if (q.z > this.dome.c.z + 0.015 && q.x * sd < w) { n.set(sd, 0, 0); push(Math.min(0.012, w - q.x * sd), MH); } }
          if (j < 6) { q.copy(p).applyMatrix4(IH); if (q.y > this.I.eye - 0.08) { const d = this.dome.out(q, n), w = 0.003 + s.fat * 0.5; if (d < w) push(w - d, MH); } } q.copy(p).applyMatrix4(IC); { let d = this.torso.rest(q, n); if (this.under && !settle && q.z < 0 && q.y < 1.33) d -= Math.max(0, this.under(q.x, q.y)); /* (over shoulder and collar there is a finger's breadth of air under it) */ const fat = s.fat + (settle ? 0 : 0.006 * ss(1.28, 1.36, q.y) * ss(0.040, 0.085, Math.abs(q.x))); off[b + j] = d - fat; if (d < fat) push(Math.min(0.03, fat - d), MC); }
          if (j > 2) for (const [im, m, k] of [[IL, ML, up[0]], [IR, MR, up[1]]] as const) { q.copy(p).applyMatrix4(im); const A = J[k], B = J[k + 1], dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], L2 = dx * dx + dy * dy + dz * dz, t = clamp(((q.x - A[0]) * dx + (q.y - A[1]) * dy + (q.z - A[2]) * dz) / L2, 0, 1), rx = q.x - A[0] - dx * t, ry = q.y - A[1] - dy * t, rz = q.z - A[2] - dz * t, r = Math.hypot(rx, ry, rz) || 1e-6, w = 0.052 - 0.006 * t + s.fat * 0.5; if (r < w && t > 0) { n.set(rx / r, ry / r, rz / r); push(Math.min(0.02, w - r), m, true); } }
          if (hit) { const f = 0.16; o[e] += (x[e] - o[e]) * f; o[e + 1] += (x[e + 1] - o[e + 1]) * f; o[e + 2] += (x[e + 2] - o[e + 2]) * f; } }
      }
    }
  }
  /** where the strands' points are, for a check from outside: nine points each, in the world */ get points() { return this.shown ?? this.x; }
  private tmp = new THREE.Matrix4(); private qh = new THREE.Quaternion(); private qc = new THREE.Quaternion(); private pos = V();
  private room: THREE.Matrix4 | null = null; private blown = 0; private flut = 0; /** she turns round quickly (0 to 1): then the ends fly out and come after her */ private spun = 0; /** how her chest moved in the last small step */ private went = new THREE.Matrix4(); /** she runs (0 to 1): the wind takes her hair off her back, and it goes its own way */ private quick = 0; /** how far each point is from what she wears (m), as it was a small step ago */ private off: Float32Array | null = null; private was = new THREE.Matrix4(); /** how far the head goes up in one small step */ private lift = 0; private lastAt = V();
  /** `ride`: they sit in something that moves: its room, and the wind in it (m/s) */
  update(dt: number, ride: { room: THREE.Matrix4; wind: V3 } | null = null) {
    // (in a car the strands go along with it: only the wind and their own movements swing them)
    if (ride && this.room && !this.fresh) { const D = this.tmp.copy(ride.room).multiply(new THREE.Matrix4().copy(this.room).invert()); for (const a of [this.x, this.o]) for (let i = 0; i < a.length; i += 3) va.fromArray(a, i).applyMatrix4(D).toArray(a, i); for (const m of this.last) m.premultiply(D); } this.room = ride ? (this.room ?? new THREE.Matrix4()).copy(ride.room) : null; this.flut = ride ? Math.max(0, ride.wind.length() - 1.5) : 0;
    const B = this.skeleton.bones, Iv = this.skeleton.boneInverses, b = this.I.bones, ids = [b.head, b.chest, b.up[0], b.up[1]], want = ids.map((i) => new THREE.Matrix4().multiplyMatrices(B[i].matrixWorld, Iv[i])); this.t += dt; const { x, o, G } = this, M = G.length; let anew = this.fresh;
    if (!this.fresh) { const a = this.pos.setFromMatrixPosition(this.last[1]).distanceTo(va.setFromMatrixPosition(want[1])); if (a > 0.45) this.fresh = anew = true; }
    if (this.fresh) { this.fresh = false; for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const e = (i * N + j) * 3, u = ss(0.1, 0.55, j / (N - 1)); va.fromArray(this.R, e).applyMatrix4(want[0]); vb.fromArray(this.R, e).applyMatrix4(want[1]); va.lerp(vb, u).toArray(x, e); va.toArray(o, e); } this.lastAt.setFromMatrixPosition(want[1]); want.forEach((m, i) => { this.last[i].copy(m); this.now[i].copy(m); this.inv[i].copy(m).invert(); }); for (let i = 0; i < 24; i++) this.swing(1 / 120, 5); }
    else if (dt > 0) { const n = clamp(Math.ceil(dt * (PACE.reach < 1 ? 55 : 100)), 1, 8), h = Math.min(dt, 0.08) / n; const gust = 0.5 + 0.5 * Math.sin(this.t * 0.7) * Math.sin(this.t * 0.31 + 1); this.wind.set(0.25 + 0.75 * gust + 0.25 * Math.sin(this.t * 2.3), 0, 0.2 + 0.45 * gust * Math.sin(this.t * 0.9 + 2)); /* (outdoors in the town, where the wind's clock runs, it is the town's own gusts: a breath between the houses, more by the sea) */ if (WIND_TIME.value !== this.blown) { this.blown = WIND_TIME.value; const E = this.last[0].elements; windAt(this.blown, E[12], E[14], va).multiplyScalar(0.17 + 0.15 * ss(-44, -62, E[14])); this.wind.copy(va); } if (ride) this.wind.multiplyScalar(0.3).add(va.copy(ride.wind).transformDirection(ride.room).multiplyScalar(ride.wind.length())); for (let i = 1; i <= n; i++) { const t = i / n; this.was.copy(this.now[1]); this.lift = ride ? 0 : (want[0].elements[13] - this.last[0].elements[13]) / n; want.forEach((m, z) => { const a = this.last[z].elements, c = m.elements, e = this.now[z].elements; for (let y = 0; y < 16; y++) e[y] = a[y] + (c[y] - a[y]) * t; this.inv[z].copy(this.now[z]).invert(); }); this.went.multiplyMatrices(this.now[1], this.was.invert()); { const D = this.went.elements, w = ss(3, 6.5, Math.abs(Math.atan2(D[8], D[0])) / h); this.spun = Math.max(w, this.spun - h * 3.2); } { const D = this.now[1].elements, W = this.was.elements; void W; const e = this.lastAt, v = ride ? 0 : Math.hypot(D[12] - e.x, D[14] - e.z) / h; e.set(D[12], D[13], D[14]); const w = ss(1.6, 5.0, v); this.quick += (w - this.quick) * (1 - Math.exp(-h * (w > this.quick ? 7 : 2.4))); } this.swing(h, 0.6); } want.forEach((m, z) => this.last[z].copy(m)); }
    // the points' turns: the head's near the head, the back's lower down, and from there the way the strand hangs
    want[0].decompose(va, this.qh, vb); want[1].decompose(va, this.qc, vb); want[0].toArray(this.mats, 0); const y = this.later(want[1], anew); const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), R = this.R; for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const e = (i * N + j) * 3, a = Math.max(0, j - 1) + i * N, c = Math.min(N - 1, j + 1) + i * N; q.slerpQuaternions(this.qh, this.qc, ss(0.05, 0.6, j / (N - 1))); va.set(R[c * 3] - R[a * 3], R[c * 3 + 1] - R[a * 3 + 1], R[c * 3 + 2] - R[a * 3 + 2]).normalize().applyQuaternion(q); vb.set(y[c * 3] - y[a * 3], y[c * 3 + 1] - y[a * 3 + 1], y[c * 3 + 2] - y[a * 3 + 2]).normalize(); q2.setFromUnitVectors(va, vb).multiply(q); this.tmp.makeRotationFromQuaternion(q2); vc.set(R[e], R[e + 1], R[e + 2]).applyQuaternion(q2); const E = this.tmp.elements; E[12] = y[e] - vc.x; E[13] = y[e + 1] - vc.y; E[14] = y[e + 2] - vc.z; this.tmp.toArray(this.mats, (1 + i * N + j) * 16); }
    if (this.skel.boneTexture) this.skel.boneTexture.needsUpdate = true;
  }
  /** where the strands are drawn: some parts a little later than they are worked out (`LATE`), as seen from her back */ private shown: Float32Array | null = null; private seen: { t: number; p: Float32Array }[] = [];
  private later(back: THREE.Matrix4, anew: boolean): Float32Array {
    const { x, G } = this, M = G.length, L = this.seen, out = (this.shown ??= new Float32Array(x.length)), I = this.tmp.copy(back).invert().elements, B = back.elements; if (anew) L.length = 0; const f = L.length > 12 ? L.pop()! : { t: 0, p: new Float32Array(x.length) }; f.t = this.t; for (let e = 0; e < x.length; e += 3) { const a = x[e], b = x[e + 1], c = x[e + 2]; f.p[e] = I[0] * a + I[4] * b + I[8] * c + I[12]; f.p[e + 1] = I[1] * a + I[5] * b + I[9] * c + I[13]; f.p[e + 2] = I[2] * a + I[6] * b + I[10] * c + I[14]; } L.unshift(f); out.set(x);
    for (let i = 0; i < M; i++) { const late = LATE[G[i].part]; if (!late || L.length < 2) continue;
      if (late < 0) { /* (sooner: on by as much as it goes just now, aside and up, never towards her back) */ let k = 1; while (k < L.length - 1 && this.t - L[k].t < 0.030) k++; const A = L[0], Z = L[k], g = -late / Math.max(1e-3, A.t - Z.t); for (let j = 1; j < N; j++) { const e = (i * N + j) * 3, w = g * ss(0.08, 0.65, j / (N - 1)), lim = (v: number) => 0.028 * Math.tanh(v / 0.028), a = lim((A.p[e] - Z.p[e]) * w), b = lim((A.p[e + 1] - Z.p[e + 1]) * w * 0.4); out[e] += B[0] * a + B[4] * b; out[e + 1] += B[1] * a + B[5] * b; out[e + 2] += B[2] * a + B[6] * b; } continue; }
      for (let j = 1; j < N; j++) { const at = this.t - late * ss(0.08, 0.65, j / (N - 1)); let k = 1; while (k < L.length - 1 && L[k].t > at) k++; if (k >= L.length) break; const A = L[k - 1], Z = L[k], w = clamp((A.t - at) / Math.max(1e-6, A.t - Z.t), 0, 1), e = (i * N + j) * 3, a = A.p[e] + (Z.p[e] - A.p[e]) * w, b = A.p[e + 1] + (Z.p[e + 1] - A.p[e + 1]) * w, c = A.p[e + 2] + (Z.p[e + 2] - A.p[e + 2]) * w; out[e] = B[0] * a + B[4] * b + B[8] * c + B[12]; out[e + 1] = B[1] * a + B[5] * b + B[9] * c + B[13]; out[e + 2] = B[2] * a + B[6] * b + B[10] * c + B[14]; } }
    return out;
  }
  dispose() { this.skel.dispose(); }
}
const va = V(), vb = V(), vc = V();
/** Her hair falls in nine parts, each with a pace of its own, so that it never moves as one piece: how soon it comes to rest against her back (a second), how much air it catches, how firmly it goes along with her (a second). Behind, from her left to her right; what lies over the shoulder in front; the two thin locks at her face. */
const BEHIND = 5, PARTS = [[14, 0.78, 3], [19, 1.32, 5], [18, 0.60, 2.5], [21, 1.14, 4.5], [15, 0.80, 3], [18, 0.8, 5], [11, 0.90, 3], [15, 1.24, 3], [19, 0.64, 3]];
/** The parts behind don't do the same at the same moment: what lies on top goes with her back a little sooner, what lies on other hair a little after it (s, below 0: sooner), more and more towards the ends. How far they swing stays as it is, only when changes; and all of them together come no later than one that moved as a piece. */
const LATE = [0.008, -0.034, 0.018, -0.030, 0.022, 0, 0, 0, 0], LONG = [1, 0, 1, 0, 1, 0, 0, 0, 0];

// ---------------------------------------------------------------- less of it from further off
/** Strips of hair (`seg`: steps in each) get two more lists of triangles behind the full one: half and a third of the steps. */
export function fewerSteps(g: THREE.BufferGeometry, seg: number) {
  const m = g.index!.count / (seg * 6); together(g, [seg, Math.ceil(seg / 2), Math.ceil(seg / 3)].map((k) => { const o = new Uint32Array(m * k * 6); let w = 0; for (let c = 0; c < m; c++) for (let i = 0; i < k; i++, w += 6) { const b = c * (seg + 1) * 2, u = b + Math.round((i * seg) / k) * 2, v = b + Math.round(((i + 1) * seg) / k) * 2; o.set([u, u + 1, v, u + 1, v + 1, v], w); } return o; }));
}
/** Draws as much of a mesh of hair as shows where a picture point is `dot` wide (m). */
export function lessHair(g: THREE.BufferGeometry, dot: number) { const h = g.userData.hairs as { n: number; wide: number; fine: boolean } | undefined, l = g.userData.lists as unknown[] | undefined; if (l) { const k = dot > 0.0023 ? 2 : dot > 0.00095 ? 1 : 0; /* (four lists: the first one only from less than a metre) */ if (l.length > 3) { g.userData.close = dot < (g.userData.close ? 0.00066 : 0.00060); drawList(g, g.userData.close ? 0 : k + 1); } else drawList(g, k); } else if (h) g.setDrawRange(0, Math.ceil((h.n * (h.fine ? clamp(0.0015 / dot, 0.12, 1) : clamp((h.wide / dot) * 1.8 + 0.07, 0.08, 1))) / 3) * 3); }

// ---------------------------------------------------------------- light in hair
/** Light runs along a hair in two streaks, a clear one nearer the root and a warm one nearer the tip; seen against the sun it glows; each hair only shades a little. */
const LIGHT = (k: string, /** (phones' strips) from very near they shine hair by hair and less, not as one broad band */ strips = false) => `void RE_Direct_Own(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) { vec3 L = directLight.direction; float tl = dot(gT, L), tv = dot(gT, geometryViewDir), dn = dot(geometryNormal, L), k = clamp(dn * .56 + .44, 0., 1.), sl = sqrt(max(0., 1. - tl * tl)); vec3 al = max(material.diffuseContribution, vec3(0.)), sun = directLight.color * mix(.11, 1., smoothstep(.36, .90, gOc)); /* (between the locks little of it arrives) */
  reflectedLight.directDiffuse += sun * sl * k * al * RECIPROCAL_PI * .78; vec3 H = normalize(L + geometryViewDir); float cl_ = ${strips ? "smoothstep(-.00095,-.00045,-vOne)" : "0."}, js = (gJit - .5) * mix(.33, .50, cl_), a = dot(gT, H) - .055 + js, b = dot(gT, H) + .085 + js; float bk = max(0., -dot(L, geometryViewDir)), s1 = pow(max(0., 1. - a * a), 88.), s2 = pow(max(0., 1. - b * b), 22.); /* (against the sun the clear streak would lie on the whole crown like dust: there it is weaker and warm) */ reflectedLight.directSpecular += sun * k * mix(1., .62, cl_) * (s1 * .084 * mix(vec3(1., .90, .79), vec3(.34, .22, .13), smoothstep(.15, .80, bk)) + /* (the second one has been through the hair: copper where the sun has lightened it, next to nothing at the dark roots and between the locks) */ s2 * (.46 * al + vec3(.064, .032, .014) * smoothstep(.018, .062, al.r) * smoothstep(.42, .95, gOc))) * .60 * ${k};
  /* against the sun the outline glows, where hair is thin; over the rest lies only a little of it, in hair's own brown */ float rim = pow(1. - min(1., abs(dot(geometryNormal, geometryViewDir))), 2.5); reflectedLight.directDiffuse += sun * bk * bk * bk * sl * (pow(al, vec3(.68)) * vec3(.44, .335, .235) * rim + al * .30);
  /* (what comes through several centimetres of it, browner the deeper it was: the mass in its own shade doesn't turn black) */ reflectedLight.directDiffuse += sun / max(gOwn, .015) * max(0., gLet - gOwn) * bk * (.3 + .7 * bk) * sl * pow(al, vec3(.86)) * mix(.45, 1.35, gJit) * .62; }`;
/** Only the two dry hairstyles get the dialogue lamp. Brows, lashes and
 * the wet hairstyles use the ordinary sky response in every location. */
export type HairLook = PersonLook & { cut?: "waves" | "crop" };

function roomHair({ cut, tier }: HairLook) {
  if (!cut) return "";
  const long = cut === "waves", phone = tier === "phone";
  return `
  if (inn > .5) {
    // The field already includes bounce from walls, window and ceiling.
    // Shield the key between neighbouring fibres more than that broad fill.
    vec3 field = irradiance + iblIrradiance;
    vec3 room = mix(field,vec3(dot(field,l)),.77);
    float open = clamp(gOc,0.,1.);
    float lift = clamp(dot(geometryNormal,up_)*.5+.5,0.,1.);
    float facing = .5+.5*dot(geometryNormal,geometryViewDir);
    float throughLock = (.14+1.04*open*open)*(.58+.61*lift+.19*facing);
    float seed = gJit-.5;
    vec3 pigment = max(vec3(0.),diffuseColor.rgb);
    ${long ? `
    // The first few centimetres are less sun bleached than the lengths.
    float lengthTint = smoothstep(0.,.15,1.648-vB.y);
    pigment *= mix(vec3(2.56,2.66,2.45),vec3(2.22,2.05,1.48),lengthTint);
    // Pigment differs both hair by hair and between neighbouring locks.
    // Carry a few lighter groups over the temple into the long wave.
    vec3 scalp = vB-vec3(.006,1.58914,.04345);
    float along = abs(scalp.x);
    float arch = length(vec2(scalp.y+.008,scalp.x*.97))-.018*smoothstep(.0,.047,along);
    float comb = arch+.09*scalp.z;
    float sweep = pn(vec2(comb*210.,along*12.))-.5;
    float streak = pn(vec2(comb*630.+.6*sweep,along*27.))-.5;
    float cap = smoothstep(.032,.077,scalp.y)*smoothstep(.022,.069,scalp.z);
    float lightened = (.67*sweep+.52*streak)*cap;
    pigment *= max(.19,1.+.78*seed+lightened);
    float tips = smoothstep(.024,.068,pigment.r) * (1.-smoothstep(.085,.15,pigment.r));
    pigment += vec3(.045,.027,.014)*max(0.,lightened)*smoothstep(.004,.033,along);
    pigment *= 1.+.21*tips;
    // Very close to the rim the frame intercepts part of the ceiling light.
    float rim = scalp.y+.245*scalp.z + 2.5*vB.x*vB.x;
    float glasses = smoothstep(.108,.139,rim) * smoothstep(.046,.070,scalp.z)
                  * (1.-smoothstep(.055,.078,abs(vB.x)));
    pigment *= 1.-.40*glasses;
    // Keep fine streaks on the crest where the underlying layer can
    // show through from above. Light is scattered out through the tips.
    float rise = scalp.y-.065+4.9*vB.x*vB.x;
    float brush = 1.-smoothstep(.009,.027,abs(rise-.012));
    float roots = brush * smoothstep(.048,.080,scalp.z);
    float cuticle = pn(vec2(comb*1690.,along*63.))-.5;
    float part = abs(vB.x-.005-.011*(1.-smoothstep(.048,.088,scalp.z))+.0009*cuticle);
    float gap = (1.-smoothstep(.0001,.0019,part))*cap;
    // Shade under the broad turn. The outside of the bend picks up
    // longer honey coloured streaks on its way out over her right temple.
    float over = 1.-smoothstep(-.018,.024,vB.x);
    float turn = smoothstep(.003,.019,rise);
    pigment += vec3(.018,.012,.008)*roots*(.53+gJit);
    pigment *= 1.-roots*(1.-turn)*(.10+.25*over);
    float stream = max(0.,2.2*sweep+.89*streak);
    pigment += vec3(.044,.023,.007)*over*cap*stream*(.22+.78*turn);
    pigment *= 1.-.31*(1.-over)*cap;
    pigment += vec3(.025,.014,.008)*gap*(1.+cuticle);
    ${phone ? `
    // Light carried between neighbours softens the transition between
    // short surface locks and the continuous lower layer on the phone.
    throughLock = mix(throughLock,.64,.34*cap) + .32*gap;` : ""}
    pigment *= 1.+.67*cap*cuticle*(1.-smoothstep(.00055,.0017,abs(vOne)));
    ` : `
    pigment *= vec3(.75,.72,.63)*(1.+1.08*seed);`}
    // The broad indoor source follows the room lamp. Its glint rolls
    // across a wave and breaks up with cuticle tilt even in soft light.
    vec3 key = (viewMatrix*vec4(uKey,0.)).xyz;
    vec3 halfKey = normalize(key+geometryViewDir);
    vec3 tangent = normalize(gT);
    float a = dot(tangent,halfKey) + .30*seed - .075;
    float glint = pow(max(0.,1.-a*a),14.);
    float light = .44+.56*max(dot(key,geometryNormal),0.);
    float reflection = (.08+.92*open*open) * light * glint * (.61+.85*gJit);
    vec3 bounce = vec3(.0026,.0019,.0013) + throughLock*pigment;
    vec3 oil = vec3(1.14,1.,.88)*reflection*${long ? ".032" : ".018"};
    reflectedLight.indirectDiffuse += room * (bounce+oil) * ${long ? (phone ? "1.17" : "1.03") : (phone ? ".89" : "1.")};
    irradiance = iblIrradiance = vec3(0.);
    radiance *= .035;
  } else`;
}

/** what comes from all around (sky, ceiling, windows), so that hair keeps its strands and waves in the shade as well: the side of a wave that looks up, and hairs that run level there, catch it; between the locks it gets dark and warm, because light has gone through other hairs by then. From some metres away (`vOne`: how wide a picture point is there) the dark gaps are finer than the picture and go into the mean */
const SKY = (look: HairLook, k: string) => `{ float inn = 0.; /* (in a room light comes from all sides anyhow) */
#ifdef HAS_FIELD
inn = step(.5, uFieldSix);
#endif
  const vec3 l = vec3(.3, .5, .2); vec3 up_ = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); ${roomHair(look)} { float tu = dot(gT, up_), hi = smoothstep(-.42, .62, dot(geometryNormal, up_) + .32 * (1. - tu * tu) + (gJit - .5) * .40), fr = smoothstep(.0009, .0026, vOne), /* (deep inside a tenth of it is left, brown: a photograph never shows hair black) */ oc = (mix(.10, .02, inn) + .90 * pow(clamp(mix(${k}, 1., .42 * fr), 0., 1.), mix(2.1, 1.6, fr))) * mix(1., 1.45, fr); vec3 t = mix(vec3(1.30, .90, .52), vec3(1.08, 1., .86), clamp(oc * .75 + .30 * hi, 0., 1.)) * oc * mix(mix(.52, 1.69, hi), mix(.54, 1.55, hi), inn) * mix(1.16, 1.60, inn) * (1. + 0.80 * (1. - inn) * smoothstep(.55, 1., hi)) * mix(vec3(.86, 1.02, 1.20), vec3(1.), inn); /* (under the sky hair in the shade is a cool brown) */
  /* (what has wandered from strand to strand comes out of the inside as a dark brown, however little gets there straight) */ reflectedLight.indirectDiffuse += dot(irradiance + iblIrradiance, l) * (vec3(.0099, .0063, .0039) + .22*diffuseColor.rgb) * (1. - .70 * min(1., oc)) * mix(1., .78, inn); irradiance = mix(irradiance, vec3(dot(irradiance, l)), .72) * t; iblIrradiance = mix(iblIrradiance, vec3(dot(iblIrradiance, l)), .72) * t; radiance = dot(radiance, l) * vec3(1.16, 1., .90) * oc * (.14 + mix(1.43, 1.12, inn) * hi * hi * gJit * gJit); } /* (what follows are lamps from elsewhere) */ gLet = 0.; }`;
const SHADE = `gOwn = 0.; for (int z = 0; z < 4; z++) { float e = z == 0 ? .0009 : z == 1 ? .0030 : z == 2 ? .0068 : .013; float s = 0.; for (int i = 0; i < TAPS; i++) { float r = sqrt((float(i) + .5) / float(TAPS)), a = float(i) * 2.39996 + float(z); s += texture(ownMap, vec3(vOwn.xy + vec2(cos(a), sin(a)) * r * ownR * 3.2, vOwn.z - e)); } gOwn += s / float(TAPS) * (z == 0 ? .34 : z == 1 ? .28 : z == 2 ? .22 : .16); }`;
const soft = (m: THREE.MeshStandardMaterial, taps: number) => { const f = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (sh, r) => { f.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace("gOwn = ownShade();", SHADE.replaceAll("TAPS", String(taps)) + "gOwn = max(gOwn * ownShade0(), .015);" + (sh.fragmentShader.includes("gBody = 1.") ? " gBody = gOwn;" : "") + " gLet = texture(ownMap, vec3(vOwn.xy, vOwn.z - .008)) * .42 + texture(ownMap, vec3(vOwn.xy + ownR * 2.2, vOwn.z - .015)) * .34 + texture(ownMap, vec3(vOwn.xy - ownR * 2.2, vOwn.z - .026)) * .24;").replace("float ph(vec2 p)", "float gLet; float ownShade0(){ return 1.; }\nfloat ph(vec2 p)"); }; m.customProgramCacheKey = () => key.call(m) + ":soft"; return m; };
/** single hairs: ribbons that turn to the camera, half a picture point wide at least and running out towards their tips; `far`: how many of them are left out from some metres away */
export function singleMaterial(L: HairLook, shine = 1, far = 0) {
  return soft(personMaterial(L, { roughness: 0.6, envMapIntensity: 0.12 * shine, side: THREE.DoubleSide }, `long-hair-${L.cut}-${shine}-${far}`, {
    vert: "attribute vec4 aT; attribute vec4 aC; attribute vec3 aQ; varying vec3 vT; varying vec4 vC; varying vec3 vJ; varying float vOne;",
    vertMain: `vT = normalize((modelViewMatrix * vec4((skinMatrix * vec4(aT.xyz, 0.)).xyz, 0.)).xyz); { vec3 sd = normalize(cross(vT, mvPosition.xyz)); float w = abs(aT.w), one = vOne = -mvPosition.z * uPx, keep = min(1., aQ.y / one * 1.8), W = max(w * (1. - .70 * smoothstep(.55, 1., aC.a)), one * mix(.64, .29, smoothstep(.64, 1., aC.a))) * mix(.10, 1., smoothstep(0., .022, aC.a)) * smoothstep(-1.0001,-.985,-aC.a) * smoothstep(-.06, .06, keep * (1. - ${far.toFixed(2)} * smoothstep(.0011, .0028, one)) * (1. - .62 * smoothstep(.72, .98, aC.a) * smoothstep(.0008, .0022, one)) - aQ.x * .999); mvPosition.xyz += sd * sign(aT.w) * W * .5; gl_Position = projectionMatrix * mvPosition; vJ = vec3(aQ.x, aQ.z, 1.); } vC = aC;`,
    frag: "varying vec3 vT; varying float vOne; varying vec4 vC; varying vec3 vJ; vec3 gT; float gJit, gOc = 1.;", color: "float end = smoothstep(.53, .93, vC.a); diffuseColor.rgb = vC.rgb * (1. + .43*end); gJit = vJ.x; gOc = mix(vJ.y,1.,.51*end);", normal: "normal = normalize(vNormal); gT = normalize(vT);", ambient: SKY(L, "gOc"), direct: LIGHT(shine.toFixed(2)),
  }), L.tier === "pc" ? 5 : 2);
}
/** the finest hairs (brows, lashes, the hairline, loose ones): as thick as a real hair, so mostly thinner than a picture point; they are drawn a point wide and as much see-through as they are thinner. Those whose width (`aQ.y`) is given below 0 are loose ones: `userData.loose` (0 to 1) fades them, because they leave no depth and so stay sharp where the head is blurred (over the shoulder in a talk) */
export function fineMaterial(L: HairLook, shine = 1, solid = 1) {
  const loose = { value: 1 }, m = soft(personMaterial(L, { roughness: 0.6, envMapIntensity: 0.06 * shine, side: THREE.DoubleSide, transparent: true, depthWrite: false }, `fine-hair-${L.cut}-${shine}-${solid}`, {
    uniforms: { uLoose: loose }, move: L.cut === "waves" ? combFine : "", vert: "attribute vec4 aT; attribute vec4 aC; attribute vec3 aQ; varying vec3 vT; varying vec4 vC; varying vec3 vJ; varying float vOne; uniform float uLoose;",
    vertMain: `vT = normalize((modelViewMatrix * vec4((skinMatrix * vec4(${L.cut === "waves" ? "combT" : "aT.xyz"}, 0.)).xyz, 0.)).xyz); { vec3 sd = normalize(cross(vT, mvPosition.xyz)); float w = abs(aT.w)${L.cut === "waves" ? "*(uHairField>.5 && aQ.y>.5 ? (.37+1.11*smoothstep(.01,.32,aC.a)) : 1.)" : ""}, one = vOne = -mvPosition.z * uPx, W = max(w, one * 1.1); mvPosition.xyz += sd * sign(aT.w) * W * .5; gl_Position = projectionMatrix * mvPosition; vJ = vec3(aQ.x, aQ.z, min(1., w / W * ${solid.toFixed(2)}) * (1. - .9 * smoothstep(.70, 1., aC.a)) * (aQ.y < 0. ? uLoose : 1.)); } vC = aC;`,
    frag: "varying vec3 vT; varying float vOne; varying vec4 vC; varying vec3 vJ; vec3 gT; float gJit, gOc = 1.;", color: "diffuseColor = vec4(vC.rgb, vJ.z); gJit = vJ.x; gOc = vJ.y;", normal: "normal = normalize(vNormal); gT = normalize(vT);", ambient: SKY(L, "vJ.y"), direct: LIGHT(shine.toFixed(2)),
  }), L.tier === "pc" ? 5 : 2); m.userData.loose = loose; return m;
}
/** flat locks with many hairs drawn on them, for the body of the hair (`short`: they fade out at both ends instead of ending hair by hair) */
export function lockMaterial(L: HairLook, shine = 0.8, many = 96, short = false, tufts = 0) {
  const m = personMaterial(L, { map: filaments(L.tier === "phone", short, many), roughness: 0.6, envMapIntensity: 0.16 * shine, side: THREE.DoubleSide, alphaToCoverage: true }, `long-locks-${L.cut}-${many}-${shine}-${short}-${tufts > 0}`, {
    vert: "attribute vec4 aT; attribute vec4 aC; varying vec3 vT; varying vec4 vC; varying float vOne;", late: `vOne = -mvPosition.z * uPx; ${!short && many === 96 && L.tier === "phone" ? "if (aT.w < 0.) vOne = -1.;" : ""} vT = normalize((modelViewMatrix * vec4((skinMatrix * vec4(aT.xyz, 0.)).xyz, 0.)).xyz); vC = aC;`,
    frag: "varying vec3 vT; varying float vOne; varying vec4 vC; vec3 gT; float gJit, gOc = 1.;", color: fibreColour(short, many === 96, L.tier === "phone"),
    normal: fibreNormal, ambient: SKY(L, "vC.a"), direct: LIGHT(shine.toFixed(2), tufts > 0),
  }); m.map!.channel = 0; return soft(m, L.tier === "pc" ? 5 : 2);
}
