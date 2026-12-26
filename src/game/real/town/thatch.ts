// Palm thatch: courses of leaves that lie over one another, ragged edges, single straws (the promenade's roofs: beach.ts, the airport's: ../street.ts).
import { type Kit, type RGB, type V3, rng } from "../kit";

type P2 = [number, number];
type P3 = [number, number, number];
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], mul = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];

/** One slope of thatch from its eave p-q up to u-v, in courses that lie over one another, each with a ragged edge that stands off a little. */
export function slope(k: Kit, p: V3, q: V3, u: V3, v: V3, m: number, r: () => number, o: { step?: number; th?: number; lm?: number; tint?: RGB; /** old and shaggy: the courses hardly show, loose straws lie all over it */ old?: boolean } = {}) {
  const hosts: Bed[] = [], w = Math.hypot(q[0] - p[0], q[2] - p[2]), rise = Math.hypot(...([0, 1, 2].map((i) => (u[i] + v[i] - p[i] - q[i]) / 2) as V3)), th = o.th ?? 0.26, step = o.step ?? 0.17, S = (s: number, t: number) => mix(mix(p, q, s), mix(u, v, s), t);
  for (let j = 0; j < m; j++) {
    const t0 = j / m, t1 = Math.min(1, (j + 1.3) / m), wide = w * (1 - t0) + Math.hypot(v[0] - u[0], v[2] - u[2]) * t0, n = Math.max(4, Math.round(wide / step)), low: V3[] = [], lip: V3[] = [], mid: V3[] = [], top: V3[] = [], sh: number[] = []; let g = r();
    for (let i = 0; i <= n; i++) { const s = i / n; g = g * 0.55 + r() * 0.45; const jag = ((i % 3 === 0 ? 0.35 : 0) + r() * 0.65) * (o.old ? 0.05 : 0.15) / rise, a = S(s, Math.max(-0.02, t0 - jag * (i === 0 || i === n ? 0.3 : 1))), b = S(s, (t0 + t1) / 2), c = S(s, t1), up = o.old ? 0.01 + g * 0.028 : 0.045 + g * 0.05; low.push([a[0], a[1] + th * (o.old ? 0.55 : 0.78) + up * 0.2, a[2]]); lip.push([a[0], a[1] + th + up, a[2]]); mid.push([b[0], b[1] + th + 0.035 + g * 0.03, b[2]]); top.push([c[0], c[1] + th - 0.035, c[2]]); sh.push(0.78 + g * 0.34 + (r() - 0.5) * 0.12); }
    const age = 0.98 - 0.14 * (j / m) + (r() - 0.5) * 0.08, tint = mul(o.tint ?? [1, 0.97, 0.92], age); k.grid("thatch", [low, lip], { tint: mul(tint, o.old ? 0.8 : 0.86), lm: (o.lm ?? 4) * 0.5, noCast: true, shade: sh }); // Keep the straw a fixed width in metres as a course narrows up the hip.
    const off = r()*3, base = r()*2, uvs: number[] = [];
    for(const [b,row] of [lip,mid,top].entries()) {
      const W = Math.hypot(row[n][0]-row[0][0], row[n][2]-row[0][2]);
      for(let i=0;i<=n;i++) uvs.push(off+(i/n-.5)*W*.91, base+b*(t1-t0)*rise*.46);
    }
    k.grid("thatch", [lip, mid, top], { tint, lm: o.lm ?? 4, uvs, shade: sh }); hosts.push([k.pieces[k.pieces.length - 1], t0, t1]);
    k.with({ gone: !!o.old }, () => { /* (an old roof has single leaves instead: `strew`; these only keep their place in the light map) */ straws(k, wide, (s, l) => { const a = S(s, t0 - (l * 0.8) / rise); return [a[0], a[1] + th + 0.07 - l * 0.32, a[2]]; }, r, 0.05, tint);
    if (o.old) for (const f of [0.25, 0.5, 0.75]) { const t = t0 + ((t1 - t0) / 1.3) * f; straws(k, wide, (s, l) => { const a = S(s, t - (l * 0.8) / rise); return [a[0], a[1] + th + 0.055 + 0.03 * Math.sin(s * w * 2.3 + j * 2.1 + f * 9) - l * 0.12, a[2]]; }, r, 0.045, mul(tint, 0.78 + r() * 0.4), 0.2); } });
  }
  if (o.old) { const wt = Math.hypot(v[0] - u[0], v[2] - u[2]), e = S(1, 0), f = S(0, 0), g = S(0.5, 1), a: V3 = [e[0] - f[0], e[1] - f[1], e[2] - f[2]], b: V3 = [g[0] - (e[0] + f[0]) / 2, g[1] - f[1], g[2] - (e[2] + f[2]) / 2]; let n: V3 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const l = Math.hypot(...n) * (n[1] < 0 ? -1 : 1); n = [n[0] / l, n[1] / l, n[2] / l];
    for (const pc of [false, true]) strew(k, hosts, (s, t, h) => { const q = S(s, t); return [q[0] + n[0] * h, q[1] + th + n[1] * h, q[2] + n[2] * h]; }, () => n, (t) => w + (wt - w) * t, rise, o.tint ?? [1, 0.97, 0.92], { count: Math.round(((w + wt) / 2) * rise * (pc ? 150 : 12)), half: pc ? 0.0085 : 0.016, pc, seed: Math.round(w * 91 + rise * 17) + (pc ? 5 : 0) }); }
}
/** What single leaves lie on: the piece whose light they take, and from where to where on the roof it goes (0 at the eave, 1 at the ridge). */
export type Bed = [Kit["pieces"][0], number, number];
type Heap = Record<"pos" | "nor" | "uv" | "st" | "idx" | "cols", number[]>;
const heap = (): Heap => ({ pos: [], nor: [], uv: [], st: [], idx: [], cols: [] });
/** One narrow leaf from its top over its middle (two points) to its thin end, each `[place, tone, where on the piece below: u, v]`, in one of three ages, turned a little about its own length. */
function leaf(Q: Heap, k: Kit, P: [V3, number, number, number][], n: V3, tone: number, r: () => number) {
  const old = r(), grey: RGB = old < 0.55 ? [1.02, 1, 0.98] : old < 0.86 ? [1.16, 1, 0.78] : [0.72, 0.6, 0.48], bend = (r() - 0.5) * 0.5, turn = r() * 6.3, N: V3 = [n[0] + bend * Math.cos(turn), n[1], n[2] + bend * Math.sin(turn)], d = Math.hypot(...N), U = r() * 1.4, W = r() * 1.4, k0 = Q.pos.length / 3;
  P.forEach(([p, t, u, v], q) => { Q.pos.push(...k.place(p).p); Q.nor.push(N[0] / d, N[1] / d, N[2] / d); Q.uv.push(U + (q % 2) * 0.006, W + q * 0.012); Q.st.push(Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v))); for (let z = 0; z < 3; z++) Q.cols.push(tone * t * grey[z]); }); Q.idx.push(k0, k0 + 1, k0 + 2, k0 + 1, k0 + 3, k0 + 2);
}
const lay = (k: Kit, on: Bed[0], q: Heap, tint: RGB, pc: boolean) => { if (q.idx.length) k.loose.push({ on, p: { mat: "thatch", ...q, w: on.w, h: on.h, o: { tint, cols: q.cols, noCast: true, fine: true, pc }, x: 0, y: 0, pw: 0, ph: 0 } }); };
/** Single dry leaves all over an old roof, each as long as an arm, narrow, bent and a tone of its own, most of them near the eave where one sees them: without them the courses look like
 *  slates. They take their light from the course they lie on (kit.ts `loose`), so they need no new light. `at(s, t, h)`: the point s along (0 to 1), t up the roof, h metres over it; `n(s)`: which way
 *  the roof looks there; `wide(t)`: how long the roof is there (m); `long`: from eave to ridge; `count`: how many; `half`: half a leaf's width. `pc`: the many fine ones for computers. */
export function strew(k: Kit, beds: Bed[], at: (s: number, t: number, h: number) => V3, n: (s: number) => V3, wide: (t: number) => number, long: number, tint: RGB, o: { count: number; half: number; pc: boolean; seed: number; round?: boolean }) {
  const r = rng(o.seed), m = beds.length, sets = beds.map(heap), most = Math.max(wide(0), wide(1));
  for (let i = 0; i < o.count; i++) {
    const t = r() ** 1.45, w = wide(t); if (r() > w / most) continue; const j = Math.min(m - 1, beds.findIndex(([, a0], q) => t >= a0 && (q === m - 1 || t < beds[q + 1][1]))), [, t0, t1] = beds[j], s = r(), len = (0.20 + 0.34 * r()) / long, lean = ((r() + r() - 1) * 0.12) / w, bow = ((r() - 0.5) * 0.05) / w, x = (o.half * (0.7 + r() * 0.8)) / w, up = (0.012 + r() * 0.02) * (o.round ? 0.6 : 1), off = up + r() * r() * (o.round ? 0.02 : 0.07);
    // (its top under the ones above it, its middle a little off the roof, its thin end wherever it likes)
    const P = ([[s, t + len * 0.5, 0.006, 0.62], [s + bow - x, t, up, 1], [s + bow + x, t, up, 0.9], [s + lean, t - len * 0.5, off, 1.2]] as [number, number, number, number][]).map(([ps, pt, h, tone]): [V3, number, number, number] => { const cs = o.round ? ps : Math.min(1, Math.max(0, ps)); return [at(cs, Math.max(-0.015, Math.min(1, pt)), h + (j % 2) * 0.004), tone, cs, (Math.max(t0, pt) - t0) / (t1 - t0)]; }); leaf(sets[j], k, P, n(s), 1.35 * (0.42 + r() * 0.95), r);
  }
  sets.forEach((q, i) => lay(k, beds[i][0], q, tint, o.pc));
}
/** The leaves that hang over an eave `w` metres long, in locks that lean their own way; `at(s, d)`: the point d metres down from the edge. Their light is the piece's `on`. */
export function brush(k: Kit, on: Bed[0], at: (s: number, d: number) => V3, n: (s: number) => V3, w: number, tint: RGB, o: { step: number; half: number; long: number; pc: boolean; seed: number }) {
  const r = rng(o.seed), Q = heap(); let end = 0, mid = 0, wide = 0.1, tone = 1, len = 1, lean = 0;
  for (let x = 0; x < w; x += o.step * (0.6 + r() * 0.8)) { if (x >= end) { wide = 0.06 + r() * 0.12; end = x + wide; mid = x + wide / 2; tone = 0.6 + r() * 0.6; len = 0.72 + r() * 0.42; lean = (r() - 0.5) * 0.13; }
    const u = (x - mid) / wide, l = o.long * len * (1 - u * u * 0.8) * (0.7 + r() * 0.45), tip = x - u * wide * 0.6 + lean + (r() - 0.5) * 0.06, h = o.half * (0.7 + r() * 0.6), P = ([[x, -0.05, 0.5], [(x * 2 + tip) / 3 - h, l * 0.35, 1], [(x * 2 + tip) / 3 + h, l * 0.35, 0.88], [tip, l, 1.2]] as P3[]).map(([a, d, c]): [V3, number, number, number] => [at(a / w, d), c, a / w, 0.55]); leaf(Q, k, P, n(x / w), tone * (0.75 + r() * 0.5), r); }
  lay(k, on, Q, tint, o.pc);
}
/** Single straws that stand out over an edge `w` metres long, each a thin triangle (computers): `at(s, l)`: the point `l` metres out at `s` (0 to 1) along it. */
export function straws(k: Kit, w: number, at: (s: number, l: number) => V3, r: () => number, step: number, tint: RGB, long = 0.17) {
  const n = Math.max(8, Math.round(w / step)), a: V3[] = [], b: V3[] = [], sh: number[] = []; let g = r(); for (let i = 0; i <= n; i++) { g = g * 0.6 + r() * 0.4; const s = i / n, lean = ((r() - 0.5) * 1.3 * step) / w; b.push(at(s, -0.03)); a.push(i % 2 && i < n ? at(Math.min(1, Math.max(0, s + lean)), long * (0.35 + g * 0.6 + r() * r() * 0.8)) : at(s, -0.02)); sh.push(0.62 + r() * 0.6); }
  k.grid("thatch", [a, b], { tint, lm: 0.7, noCast: true, shade: sh, pc: true });
}
/** An old edge as it really looks: straws in locks of a hand's width, each lock leaning its own way, thin at its end, one longer than the next, with the dark between them. `at` as in `straws`. */
function locks(k: Kit, w: number, at: (s: number, l: number) => V3, r: () => number, o: { step: number; half: number; long: number; tint: RGB; pc?: boolean; splay?: number }) {
  const a: V3[] = [], b: V3[] = [], sh: number[] = [], ua: number[] = [], ub: number[] = [], spl = o.splay ?? 1; let end = 0, mid = 0, wide = 0.1, tone = 1, len = 1, lean = 0; const S = (x: number) => Math.min(1, Math.max(0, x / w));
  for (let x = 0; x < w; x += o.step * (0.7 + r() * 0.6)) { if (x >= end) { wide = 0.05 + r() * 0.1; end = x + wide; mid = x + wide / 2; tone = 0.62 + r() * 0.62; len = 0.74 + r() * 0.42; lean = (r() - 0.5) * 0.13 * spl; }
    const u = (x - mid) / wide, tip = x - u * wide * 0.7 + lean + (r() - 0.5) * 0.07 * spl, l = o.long * len * (1 - u * u * 0.9) * (0.72 + r() * 0.42), c = tone * (0.72 + r() * 0.5); a.push(at(S(x - o.half), -0.02), at(S(tip), l), at(S(x + o.half), -0.02)); b.push(at(S(x - o.half), -0.03), at(S(x), -0.035), at(S(x + o.half), -0.03)); sh.push(c * 0.42, c * 1.36, c * 0.42);
    /* (each straw lies on a small spot of the picture of its own, so it is one tone from end to end) */ const p = r() * 1.4, q = r() * 1.4; ua.push(p, q, p + 0.004, q + 0.05, p + 0.012, q); ub.push(p, q - 0.02, p + 0.005, q - 0.026, p + 0.012, q - 0.021); /* (never two points on one spot: without a direction in the picture a point has no colour, and one such point blackens the whole town) */ }
  k.grid("thatch", [a, b], { tint: o.tint, lm: 0.7, noCast: true, shade: sh, uvs: [...ua, ...ub], pc: o.pc, fine: true }); /* (only near by: from across the town the dark sheets under them are enough; El Muelle's and the airport's edges were drawn from everywhere) */
}
/** The loose leaves that hang from an eave: uneven, seen from both sides. */
export function fringe(k: Kit, p: V3, q: V3, r: () => number, l = 0.24, th = 0.26, c: RGB = [1, 1, 1]) {
  const w = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(6, Math.round(w / .037)), a: V3[] = [], b: V3[] = [], sh: number[] = [], N: P2 = [-(q[2] - p[2]) / w, (q[0] - p[0]) / w]; let g = r();
  for (let i = 0; i <= n; i++) { const s = mix(p, q, i / n); g = g * 0.7 + r() * 0.3; const h = l * (0.5 + g * 0.7) * (.81 + r() * .28), o = 0.02 + r() * 0.03; a.push([s[0] - N[0] * o * -1, s[1] + th * 0.5 - h, s[2] - N[1] * o * -1]); b.push([s[0], s[1] + th * 0.9, s[2]]); sh.push(0.75 + r() * 0.4); }
  k.grid("thatch", [a, b], { tint: [0.95 * c[0], 0.9 * c[1], 0.82 * c[2]], lm: 3, noCast: true, shade: sh }); k.grid("thatch", [a, b], { tint: [0.66 * c[0], 0.6 * c[1], 0.5 * c[2]], lm: 1.5, noCast: true, flip: true, shade: sh });
  locks(k,w,(t,d) => {
    const s = mix(p,q,t), out = .044+d*.24;
    return [s[0]+N[0]*out,s[1]+th*.82-d,s[2]+N[1]*out];
  },r,{step:.016,half:.005,long:l*1.59,tint:mul(c,.88)});
  for (const [o, y] of [[0.03, 0.8], [0.012, 0.45]]) straws(k, w, (t, d) => { const s = mix(p, q, t); return [s[0] + N[0] * (o + d * 0.12), s[1] + th * y - d, s[2] + N[1] * (o + d * 0.12)]; }, r, 0.032, [0.97 * c[0], 0.93 * c[1], 0.87 * c[2]], l * 1.3);
}
/** An old roof's edge: a thick uneven brush of short straws, dark within, trimmed long ago and grown shaggy since. */
export function shag(k: Kit, p: V3, q: V3, r: () => number, l = 0.32, th = 0.34, c: RGB = [1, 1, 1]) {
  const w = Math.hypot(q[0] - p[0], q[2] - p[2]), N: P2 = [-(q[2] - p[2]) / w, (q[0] - p[0]) / w], n = Math.max(8, Math.round(w / 0.055)), sheet = (out: number, y0: number, y1: number, tint: RGB, flip: boolean, lm: number) => { const a: V3[] = [], b: V3[] = [], sh: number[] = []; let g = r(), g2 = r(); for (let i = 0; i <= n; i++) { const s = mix(p, q, i / n); g = g * 0.55 + r() * 0.45; g2 = g2 * 0.93 + r() * 0.07; const h = l * (0.60 + g2 * 0.3 + g * 0.24), o = out + r() * 0.02; a.push([s[0] + N[0] * (o + h * 0.10), s[1] + th * y0 - h, s[2] + N[1] * (o + h * 0.10)]); b.push([s[0] + N[0] * o, s[1] + th * y1, s[2] + N[1] * o]); sh.push(0.6 + g * 0.55 + r() * 0.2); } k.grid("thatch", [a, b], { tint, lm, noCast: true, flip, shade: sh }); };
  sheet(0.012, 0.46, 0.95, mul(c, 0.42), false, 3); sheet(0, 0.36, 0.8, mul(c, 0.34), true, 1.5);
  // (locks of straw over it: two rough layers for everybody, five fine ones for computers, each a little further out and higher up; the topmost come from the roof's face and bend over)
  const row = (out: number, y: number, far: number) => (t: number, d: number): V3 => { const s = mix(p, q, t), e = Math.max(0, d), o = out + e * far + 0.022 * Math.sin(t * w * 1.7 + 1.2 * Math.sin(t * w * 4.1) + y * 9); return [s[0] + N[0] * o, s[1] + th * y - d * (0.75 + 0.6 * e), s[2] + N[1] * o]; };
  for (const [out, y, tone, long] of [[0.02, 0.35, 0.8, 0.95], [0.035, 0.85, 1, 0.9]]) locks(k, w, row(out, y, 0.24), r, { step: 0.045, half: 0.022, long: l * long, tint: mul(c, tone) });
  for (const [out, y, tone, long, far] of [[0.02, 0.15, 0.72, 0.85, 0.15], [0.035, 0.42, 0.95, 0.95, 0.24], [0.04, 0.66, 1.08, 0.95, 0.32], [0.035, 0.9, 1.12, 0.9, 0.42], [-0.05, 1.08, 0.98, 0.75, 0.75]]) locks(k, w, row(out, y, far), r, { step: 0.0145, half: 0.010, long: l * long, tint: mul(c, tone), pc: true, splay: 1.25 });
}
