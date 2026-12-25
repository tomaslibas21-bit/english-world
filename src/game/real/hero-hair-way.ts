// How her hair lies and falls, worked out once when she is made: from the parting outwards and back over the head, above and behind
// the ears, then in loose waves, over both shoulders, more on her right. Which way hair runs at every place and how
// far all of it together reaches are numbers read off pictures of loose hair (heights over the eyes; all other numbers in metres).
import * as THREE from "three";
import type { Dome } from "./hero-hair";
import type { Shell } from "./hero-move";

type V3 = THREE.Vector3;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
/** a value between the numbers of a list */
const table = (X: number[], Y: number[], x: number) => { let i = 1; while (i < X.length - 1 && x < X[i]) i++; return mix(Y[i - 1], Y[i], clamp((x - X[i - 1]) / (X[i] - X[i - 1]), 0, 1)); };

/** where she parts it: that much to her left, `z` in front of the middle of her head (at the forehead it begins nearly in the middle) */
export const parting = (z: number) => mix(0.005, 0.016, ss(0.088, 0.048, z));
/** where her hair begins, above or below the eyes (m), going round from the forehead (0) to the nape (3.14) */
export const LINE = (f: number) => { const X = [0, 0.25, 0.45, 0.72, 0.90, 1.02, 1.10, 1.17, 1.28, 1.48, 1.70, 1.88, 2.12, 2.6, 3.15], Y = [0.0648, 0.0642, 0.0612, 0.0512, 0.0402, 0.0296, 0.0180, 0.0050, 0.0036, 0.0100, 0.0040, -0.0240, -0.0650, -0.092, -0.096]; let i = 1; while (i < X.length - 1 && f > X[i]) i++; return mix(Y[i - 1], Y[i], clamp((f - X[i - 1]) / (X[i] - X[i - 1]), 0, 1)) + 0.0014 * Math.sin(f * 19 + 1) + 0.0009 * Math.sin(f * 43); };
// how far her hair reaches at each height (mm): to her right, to her left, and back from the middle of the head
const HIGH = [110, 90, 70, 50, 35, 10, -10, -30, -50, -70, -90, -110, -130, -150, -170, -190, -210, -300, -420];
const RIGHT = [44, 65, 77, 88, 95, 99, 98, 101, 109, 117, 124, 129, 133, 139, 144, 146, 147, 134, 116];
const LEFT = [41, 60, 71, 80, 87, 96, 102, 107, 112, 118, 124, 129, 134, 138, 141, 143, 144, 132, 114];
const BACK = [51, 74, 88, 97, 98, 106, 108, 112, 118, 125, 129, 131, 134, 137, 139, 140, 141, 138, 134];
// the sweep: how much a hair goes back while it goes out and down (degrees), by height (rows) and by how far in front of the middle of the head it is (mm)
const DEEP = [70, 56, 42, 28, 14, 0, -14, -28, -42, -56, -72], ROWS = [105, 92, 79, 66, 53, 40, 27, 14, 1, -12];
const SWEEP = [
  [24, 28, 32, 36, 38, 38, 38, 38, 40, 40, 40], [24, 27, 30, 33, 36, 36, 34, 36, 38, 38, 38], [24, 27, 30, 32, 34, 36, 36, 34, 34, 32, 32], [24, 26, 30, 38, 42, 42, 40, 38, 32, 29, 28], [24, 28, 34, 46, 57, 62, 60, 50, 38, 28, 26],
  [26, 32, 40, 52, 66, 75, 74, 64, 50, 32, 24], [30, 40, 50, 60, 72, 80, 80, 70, 56, 38, 24], [40, 50, 62, 76, 86, 90, 88, 72, 46, 30, 20], [50, 62, 75, 90, 96, 98, 92, 66, 36, 22, 14], [60, 70, 85, 100, 105, 105, 92, 52, 24, 14, 8],
];

/** One hair's or lock's way: points, which way is out there, metres from the root, and how much hair lies over it (m) */
export interface Way { p: V3[]; n: V3[]; s: number[]; deep: number[]; /** where it leaves the head (m from the root) */ off: number; len: number; side: number; front: boolean }

const a_ = V(), b_ = V(), c_ = V();
/** her right side, round from the front (rad) at the ears' height: from here on it falls before the ear, up to there it comes over the shoulder */
const FORE = 1.47, AFT = 1.99;
/** how far round from the front, on that side (past 3.14: a little over the middle of the back) */
const round = (x: number, z: number, side: number) => { const a = Math.atan2(x * side, z); return a < -1.5 ? a + 6.283185 : Math.abs(a); };
export class Fall {
  private whorl: V3; /** where hair from all over each side of the head gets to at the ears' height, in order (round from the front) */ private at0: [number[], number[]] = [[], []];
  constructor(private C: V3, private EY: number, private dome: Dome, private torso: Shell) { const e = V(0.011, 0.080, -0.026).normalize(); this.whorl = e.multiplyScalar(dome.at(e.x, e.y, e.z)).add(C); }
  /** the parting shows only in front; from there on hair runs back along the top of the head and lies over it (0 to 1) */
  private over_(p: V3) { const z = p.z - this.C.z; return ss(0.030, 0.007, Math.abs(p.x - parting(z))) * ss(0.060, 0.036, z) * ss(0.060, 0.080, p.y - this.EY); }
  /** the way hair runs at a place on the head (`n`: out) */
  dir(p: V3, side: number, n: V3, o: V3): V3 {
    const y = (p.y - this.EY) * 1000, z = p.z - this.C.z, zz = z * 1000; let i = 1, j = 1; while (i < 9 && y < ROWS[i]) i++; while (j < 10 && zz < DEEP[j]) j++;
    const u = clamp((y - ROWS[i - 1]) / (ROWS[i] - ROWS[i - 1]), 0, 1), v = clamp((zz - DEEP[j - 1]) / (DEEP[j] - DEEP[j - 1]), 0, 1), w0 = (mix(mix(mix(SWEEP[i - 1][j - 1], SWEEP[i - 1][j], v), mix(SWEEP[i][j - 1], SWEEP[i][j], v), u), 76, this.over_(p)) * Math.PI) / 180 - (side < 0 ? 0.36 : 0.12) * ss(64, 34, y) * ss(-6, 26, zz); // (at her temples it falls more than it is swept back, most on the side that comes over the shoulder)
    const w = side > 0 ? mix(w0, 1.66, ss(48, 32, y) * ss(38, 24, zz) * ss(-32, -22, zz)) : w0; // (her left ear is free: there it runs straight back over the ear's top and falls behind it)
    // front and sides: outwards and down, swept back
    const l = Math.hypot(n.x, n.y) || 1e-6, x = (n.y / l) * side, yy = (-n.x / l) * side; c_.set(-n.x * -n.z, -n.y * -n.z, -1 + n.z * n.z).normalize(); o.set(x, yy, 0).multiplyScalar(Math.cos(w)).addScaledVector(c_, Math.sin(w));
    // behind: away from the crown, then down, still a little further round to the middle of the back
    const hi = ss(0.066, 0.098, p.y - this.EY), wb = ss(mix(-0.026, -0.019, hi), mix(-0.066, -0.034, hi), z); if (wb > 0) { b_.subVectors(p, this.whorl); b_.addScaledVector(n, -b_.dot(n)).normalize(); c_.set(0, -1, 0).addScaledVector(n, n.y).normalize(); { const a = Math.abs(Math.atan2(p.x - this.C.x, z)), t = Math.tan(0.20 * ss(3.02, 2.40, a) * ss(0.105, 0.070, p.y - this.EY)); c_.x -= t * Math.sign(p.x) * -Math.cos(a); c_.z -= t * Math.sin(a); c_.normalize(); } b_.lerp(c_, ss(0.092, 0.060, p.y - this.EY)).normalize(); o.lerp(b_, wb); }
    return o.addScaledVector(n, -o.dot(n)).normalize();
  }
  /** how far the root is from the parting, along the way the hair runs there: hair that comes from further up lies over hair from further down */
  private above(p0: V3, side: number): number { const p = p0.clone(), d = V(), n = V(); let l = 0; for (let i = 0; i < 26; i++) { if (p.z > this.C.z - 0.026 ? (p.x - parting(p.z - this.C.z)) * side < 0.004 : p.distanceTo(this.whorl) < 0.012) break; this.dome.out(p, n); this.dir(p, side, n, d); p.addScaledVector(d, -0.009); const q = this.dome.out(p, n); p.addScaledVector(n, -q); l += 0.009; } return l; }
  /** how far out all hair reaches at a height, `a` round from the front, measured from the middle (`sh`: that much behind the middle of the head) */
  private rim(y: number, a: number, side: number, sh: number): number { const mm = y * 1000, W = table(HIGH, side < 0 ? RIGHT : LEFT, mm) / 1000, B = table(HIGH, BACK, mm) / 1000 - sh, s = Math.sin(a), c = Math.cos(a); return 1 / Math.hypot(s / W, c / B); }
  /** puts a point at its layer; `n`: out */
  private lay(p: V3, top: number, side: number, n: V3): number {
    const { C, EY, dome } = this, y = p.y - EY, sh = 0.022 * ss(0.030, -0.040, y), q = a_.set(0, Math.min(p.y, C.y), C.z - sh), d = b_.subVectors(p, q), r = d.length() || 1e-6; d.divideScalar(r); const a = Math.abs(Math.atan2(d.x, d.z)), el = Math.asin(clamp(d.y, -1, 1));
    const g = dome.out(p, n), skin = r - g, eq = Math.max(0.007, this.rim(C.y - EY, Math.max(a, 1.571), side, 0) - dome.at(Math.sin(a), 0, Math.cos(a))), part = ss(0.030, 0.0, Math.abs(p.x - parting(p.z - C.z))) * ss(0.052, 0.078, p.z - C.z);
    const cap = skin + mix(mix(0.0135, eq, ss(0.60, 1.65, a)), 0.0200 + 0.0030 * Math.sin(p.x * 95 + p.z * 40) + 0.0022 * Math.sin(p.z * 78 - p.x * 31 + 2), ss(0.1, 1.15, el)) * (1 - 0.30 * part) * mix(0.30, 1, ss(0.004, 0.090, p.distanceTo(this.whorl))) * mix(0.42, 1, Math.max(ss(-0.004, 0.030, y - LINE(a)), ss(1.05, 1.45, a))), low = this.rim(y, Math.max(a, 1.45), side, sh), w = ss(0.034, 0.000, y), rim = mix(cap, Math.max(low, skin + 0.006), w * ss(0.95, 2.05, a)), in_ = mix(skin + 0.0010, Math.max(rim * 0.46, y > -0.045 ? skin + 0.001 : 0), ss(0.004, -0.060, y));
    const R = Math.max(in_, mix(in_, rim, top)); p.copy(q).addScaledVector(d, R); if (y < -0.02) { n.lerp(d, ss(-0.02, -0.06, y)).normalize(); } return Math.max(0, rim - R);
  }
  /** over the head, as far as the ears' height: points with how far on top they lie */
  private over(root: V3, side: number, over: number, st: number) {
    const p = root.clone(), up = this.above(root, side), P = [p.clone()], N = [V()], S = [0], T: number[] = [], D = [0.004], d = V(), n = V(), prev = p.clone(), lvl = (s: number) => clamp(((s + 0.004) / (s + 0.004 + up)) ** 0.62 + over, 0.02, 1.08); let s = 0; this.dome.out(p, N[0]); T.push(0);
    for (let i = 1; i < 60 && p.y - this.EY > -0.022; i++) { const k = lvl(s) * (1 - Math.exp(-s / 0.0085)); this.dir(p, side, N[i - 1], d); p.addScaledVector(d, st); D.push(this.lay(p, k, side, n)); s += p.distanceTo(prev); prev.copy(p); P.push(p.clone()); N.push(n.clone()); S.push(s); T.push(k); }
    return { P, N, S, T, D, up, lvl, a: round(p.x - this.C.x, p.z - this.C.z, side) };
  }
  /** what is needed before the first way: `roots` from all over the scalp */
  settle(roots: V3[]) { for (const p of roots) { const side = p.x > parting(p.z - this.C.z) ? 1 : -1; this.at0[side < 0 ? 0 : 1].push(this.over(p, side, 0, 0.011).a); } for (const l of this.at0) l.sort((a, b) => a - b); }
  /** the height of her chest and shoulder in front (z), with `want` to spare */
  private front(x: number, y: number, want: number): number { let lo = 0.0, hi = 0.24; const p = V(), n = V(); for (let i = 0; i < 12; i++) { const z = (lo + hi) / 2; if (this.torso.rest(p.set(x, this.EY + y, z), n) < want) lo = z; else hi = z; } return hi; }
  /**
   * The whole way of one lock. `over`: how much further out or in than its place in the order (about 0), `end`: how far below the eyes
   * it ends, `front`: 1 when it may come over the right shoulder.
   */
  way(root: V3, side: number, over: number, end: number, st = 0.0085, dress = false): Way {
    const { C, EY, torso } = this, O = this.over(root, side, over, st), W: Way = { p: [], n: [], s: [], deep: [], off: 0, len: 0, side, front: false }, n = V(), L = this.at0[side < 0 ? 0 : 1], m0 = O.P.length;
    // hair spreads evenly behind the ear instead of running together there: every way turns a little, more and more until the ear
    { let k = 0; while (k < L.length && L[k] < O.a) k++; const q = clamp(k / L.length, 0, 1), to = side < 0 ? mix(FORE, 3.27, q ** 1.06) : mix(1.98, 3.01, q), da = (to - O.a) * side * 0.85, S = O.S[m0 - 1]; for (let i = 0; i < m0; i++) { const p = O.P[i], w = da * ss(0, 1, S ? O.S[i] / S : 0), x = p.x - C.x, z = p.z - C.z; p.x = C.x + x * Math.cos(w) + z * Math.sin(w); p.z = C.z + z * Math.cos(w) - x * Math.sin(w); if (i) O.D[i] = this.lay(p, O.T[i], side, O.N[i]); W.p.push(p); W.n.push(O.N[i]); W.deep.push(O.D[i]); if (!W.off && p.y - EY < 0.004 && (p.z < C.z - 0.024 || (side < 0 && to < AFT))) W.off = O.S[i]; } }
    // from there down
    const sh = 0.022, b = W.p[m0 - 1], y0 = b.y - EY, s0 = O.S[m0 - 1], a0 = round(b.x, b.z - C.z + sh, side), a1 = side < 0 ? mix(2.12, 3.24, clamp((a0 - 2.06) / 1.18, 0, 1)) : mix(2.12, 3.03, clamp((a0 - 1.86) / 1.16, 0, 1)), t0 = O.lvl(s0), r0 = Math.hypot(b.x, b.z - C.z + sh) / (this.rim(y0, a0, side, sh) * mix(0.46, 1, t0)); W.front = side < 0 && a0 + over * 0.8 < AFT && t0 > 0.22;
    // Dress just the hair we draw. The simulation always uses the same
    // rest paths. Sort the visible lengths by where they leave the scalp,
    // with an overlap so the division doesn't show up beside the neck.
    const lane = a0 + over * .5;
    const left = dress && side > 0 && lane < 1.844 && t0 > .29;
    if (dress) W.front = left || (W.front && lane < 1.742);
    const across = clamp((lane - 1.330) / .410, 0, 1);
    const spread = clamp((a0 - FORE) / (AFT - FORE) + over * 1.5, 0, 1);
    const x1 = !dress ? -mix(.040,.142,spread)
      : left ? .081 + .037*clamp((lane-1.785)/.062,0,1)
      : -mix(.034,.143,across) - .086*over;
    const thick = .004 + .018 * clamp(.5 + over * 6, 0, 1);
    const xAt = (y: number, x: number) => {
      if (dress) {
        const spread = ss(y0,-.183,y);
        const first = side * Math.max(.070, Math.abs(x) + (left ? 0 : .003));
        return mix(first, x1, spread);
      }
      return mix(x,x1,ss(y0,-.215,y)) - (.001+.010*clamp(-x1*14-.6,0,1.3))*Math.exp(-(((y+.125)/.062)**2))
        + .012*clamp(1.2+x1*14,0,.7)*Math.exp(-(((y+.060)/.045)**2));
    };
    // Some lengths turn over the shoulder lower than their neighbours.
    const drop = !dress ? .160 : left ? .180 + .016*Math.sin(53*over)
      : .162 + .017*Math.cos(88*over + 9*a0);
    const padding = left ? thick*.28 : thick;
    const zc = W.front ? this.front(xAt(-drop,b.x),-drop,padding) : 0;
    let zf = 0;
    for (let i = 1; i < 60; i++) {
      const y = y0 - i * st * 0.97, t = O.lvl(s0 + i * st), k = ss(y0, -0.190, y); if (y < -end) break; const a = mix(a0, a1, k), r = this.rim(y, a, side, sh) * mix(0.46, 1, t) * mix(r0, 1, ss(0, 0.05, i * st)), p = V(side * Math.sin(a) * r, EY + y, C.z - sh + Math.cos(a) * r);
      // behind: it spreads over the back and lies on it
      if (!W.front) { const g = torso.rest(p, n), want = 0.004 + 0.026 * t; if (g < want && g > -0.08) p.addScaledVector(n, (want - g) * ss(0, -0.12, y)); p.y = EY + y; }
      // in front: forward over the shoulder, then down on the chest
      else { p.x = xAt(y, p.x); if (y > -drop) {
          const u = clamp((y0-y)/(y0+drop),0,1);
          zf = mix(b.z,zc, left ? ss(0,1,u)*u**.24 : dress ? mix(u,ss(0,1,u),.47) : u);
        } else zf = Math.max(zf - (left ? .0030 : dress ? .0017 : .0004), this.front(p.x,y,padding)); p.z = zf; }
      n.set(p.x, 0, p.z - (C.z - 0.040)).normalize(); W.p.push(p); W.n.push(n.clone()); W.deep.push(W.front ? mix(r * (1 / mix(0.46, 1, t) - 1), 0.024 - thick, ss(y0, -0.17, y)) : r * (1 / mix(0.46, 1, t) - 1));
    }
    // Extra volume begins high on the fuller side. A layer lying
    // over the helix, a little farther forward than the layer below it.
    if (dress && side < 0 && lane < 2.26) {
      const open = ss(2.26,1.52,lane);
      for (let i=1;i<W.p.length;i++) {
        const p = W.p[i], y = p.y-EY;
        const arc = ss(.083,.012,y)*(1.-ss(.026,.142,-y))*ss(.037,.077,-p.x);
        p.x -= arc*(.005 + .0055*open);
        p.z += arc*(.006 + .023*open + .009*Math.sin(over*78));
      }
    }
    if (left) {
      // Stray lengths come forward separately above the shoulder.
      for (let i=1;i<W.p.length;i++) {
        const p = W.p[i], y = p.y-EY;
        const arc = ss(.032,-.041,y)*ss(-.172,-.074,y);
        p.z += arc*(.020+.006*Math.sin(over*97));
        p.x -= arc*.016;
      }
    }
    // (even, without corners)
    const m = W.p.length; W.s = W.p.map(() => 0); for (let z = 0; z < 7; z++) { const q = W.p.map((v) => v.clone()), k = W.n.map((v) => v.clone()); for (let i = 1; i < m - 1; i++) { W.p[i].copy(q[i]).multiplyScalar(2).add(q[i - 1]).add(q[i + 1]).multiplyScalar(0.25); W.n[i].copy(k[i]).multiplyScalar(2).add(k[i - 1]).add(k[i + 1]).normalize(); } }
    let l = 0; for (let i = 1; i < m; i++) { l += W.p[i].distanceTo(W.p[i - 1]); W.s[i] = l; } W.len = l; if (!W.off) W.off = Math.min(l * 0.5, 0.06); return W;
  }
}
