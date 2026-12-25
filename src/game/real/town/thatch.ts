// Palm thatch: courses of leaves that lie over one another, ragged edges, single straws (the promenade's roofs: beach.ts, the airport's: ../street.ts).
import { type Kit, type RGB, type V3, rng } from "../kit";

type P2 = [number, number];
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], mul = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];

/** One slope of thatch from its eave p-q up to u-v, in courses that lie over one another, each with a ragged edge that stands off a little. */
export function slope(k: Kit, p: V3, q: V3, u: V3, v: V3, m: number, r: () => number, o: { step?: number; th?: number; lm?: number; tint?: RGB; /** old and shaggy: the courses hardly show, loose straws lie all over it */ old?: boolean } = {}) {
  const hosts: [Kit["pieces"][0], number, number][] = [], w = Math.hypot(q[0] - p[0], q[2] - p[2]), rise = Math.hypot(...([0, 1, 2].map((i) => (u[i] + v[i] - p[i] - q[i]) / 2) as V3)), th = o.th ?? 0.26, step = o.step ?? 0.17, S = (s: number, t: number) => mix(mix(p, q, s), mix(u, v, s), t);
  for (let j = 0; j < m; j++) {
    const t0 = j / m, t1 = Math.min(1, (j + 1.3) / m), wide = w * (1 - t0) + Math.hypot(v[0] - u[0], v[2] - u[2]) * t0, n = Math.max(4, Math.round(wide / step)), low: V3[] = [], lip: V3[] = [], mid: V3[] = [], top: V3[] = [], sh: number[] = []; let g = r();
    for (let i = 0; i <= n; i++) { const s = i / n; g = g * 0.55 + r() * 0.45; const jag = ((i % 3 === 0 ? 0.35 : 0) + r() * 0.65) * (o.old ? 0.05 : 0.15) / rise, a = S(s, Math.max(-0.02, t0 - jag * (i === 0 || i === n ? 0.3 : 1))), b = S(s, (t0 + t1) / 2), c = S(s, t1), up = o.old ? 0.01 + g * 0.028 : 0.045 + g * 0.05; low.push([a[0], a[1] + th * (o.old ? 0.55 : 0.78) + up * 0.2, a[2]]); lip.push([a[0], a[1] + th + up, a[2]]); mid.push([b[0], b[1] + th + 0.035 + g * 0.03, b[2]]); top.push([c[0], c[1] + th - 0.035, c[2]]); sh.push(0.78 + g * 0.34 + (r() - 0.5) * 0.12); }
    const age = 0.98 - 0.14 * (j / m) + (r() - 0.5) * 0.08, tint = mul(o.tint ?? [1, 0.97, 0.92], age); k.grid("thatch", [low, lip], { tint: mul(tint, o.old ? 0.8 : 0.86), lm: (o.lm ?? 4) * 0.5, noCast: true, shade: sh }); k.grid("thatch", [lip, mid, top], { tint, lm: o.lm ?? 4, off: [r() * 3, r() * 2], shade: sh }); hosts.push([k.pieces[k.pieces.length - 1], t0, t1]);
    k.with({ gone: !!o.old }, () => { /* (an old roof has single leaves instead: `loose`; these only keep their place in the light map) */ straws(k, wide, (s, l) => { const a = S(s, t0 - (l * 0.8) / rise); return [a[0], a[1] + th + 0.07 - l * 0.32, a[2]]; }, r, 0.05, tint);
    if (o.old) for (const f of [0.25, 0.5, 0.75]) { const t = t0 + ((t1 - t0) / 1.3) * f; straws(k, wide, (s, l) => { const a = S(s, t - (l * 0.8) / rise); return [a[0], a[1] + th + 0.055 + 0.03 * Math.sin(s * w * 2.3 + j * 2.1 + f * 9) - l * 0.12, a[2]]; }, r, 0.045, mul(tint, 0.78 + r() * 0.4), 0.2); } });
  }
  if (o.old) for (const pc of [false, true]) loose(k, hosts, (s, t) => { const a = S(s, t); return [a[0], a[1] + th, a[2]]; }, w, Math.hypot(v[0] - u[0], v[2] - u[2]), rise, o.tint ?? [1, 0.97, 0.92], pc);
}
/** Single dry leaves all over an old roof, each as long as an arm, narrow, bent and a tone of its own, most of them near the eave where one sees them: without them the courses look like
 *  slates. They take their light from the course they lie on. `pc`: the many fine ones for computers; else fewer and broader ones for everybody. */
function loose(k: Kit, hosts: [Kit["pieces"][0], number, number][], at: (s: number, t: number) => V3, w0: number, w1: number, long: number, tint: RGB, pc: boolean) {
  const r = rng(Math.round(w0 * 91 + long * 17) + (pc ? 5 : 0)), N = Math.round(((w0 + w1) / 2) * long * (pc ? 150 : 12)), wide = pc ? 0.0085 : 0.016, m = hosts.length, sets = hosts.map(() => ({ pos: [] as number[], nor: [] as number[], uv: [] as number[], st: [] as number[], idx: [] as number[], cols: [] as number[] })), n0 = k.place([0, 0, 0]).p, A = at(0, 0), B = at(1, 0), C = at(0.5, 1), a = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], b = [C[0] - (A[0] + B[0]) / 2, C[1] - A[1], C[2] - (A[2] + B[2]) / 2];
  let n: V3 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const l = Math.hypot(...n) * (n[1] < 0 ? -1 : 1); n = [n[0] / l, n[1] / l, n[2] / l]; const e = k.place(n).p; n = [e[0] - n0[0], e[1] - n0[1], e[2] - n0[2]];
  for (let i = 0; i < N; i++) {
    const t = r() ** 1.45, half = w0 + (w1 - w0) * t; if (r() > half / Math.max(w0, w1)) continue; const j = Math.min(m - 1, hosts.findIndex(([, a0], q) => t >= a0 && (q === m - 1 || t < hosts[q + 1][1]))), [, t0, t1] = hosts[j], Q = sets[j], s = r(), len = (0.20 + 0.34 * r()) / long, lean = ((r() + r() - 1) * 0.12) / half, bow = ((r() - 0.5) * 0.05) / half, x = wide * (0.7 + r() * 0.8) / half, up = 0.012 + r() * 0.02, off = up + r() * r() * 0.07;
    const old = r(), g = 0.42 + r() * 0.95, grey: RGB = old < 0.55 ? [1.02, 1, 0.98] : old < 0.86 ? [1.16, 1, 0.78] : [0.72, 0.6, 0.48], bend = (r() - 0.5) * 0.5, k0 = Q.pos.length / 3, c = 1.35 * g, U = r() * 1.4, W = r() * 1.4;
    // (its top under the ones above it, its middle a little off the roof, its thin end wherever it likes)
    const pts: [number, number, number, number][] = [[s, t + len * 0.5, 0.006, 0.62], [s + bow - x, t, up, 1], [s + bow + x, t, up, 0.9], [s + lean, t - len * 0.5, off, 1.2]];
    pts.forEach(([ps, pt, h, tone], q) => { const cs = Math.min(1, Math.max(0, ps)), P = at(cs, Math.max(-0.015, Math.min(1, pt))), O = k.place(P).p; Q.pos.push(O[0] + n[0] * h, O[1] + n[1] * h, O[2] + n[2] * h); const N0: V3 = [n[0] + bend * (0.6 + 0.4 * Math.sin(i)), n[1], n[2] + bend * Math.cos(i * 1.7)], d = Math.hypot(...N0); Q.nor.push(N0[0] / d, N0[1] / d, N0[2] / d); Q.uv.push(U + (q % 2) * 0.006, W + q * 0.012); Q.st.push(cs, Math.min(1, Math.max(0, (Math.max(t0, pt) - t0) / (t1 - t0)))); for (let z = 0; z < 3; z++) Q.cols.push(c * tone * grey[z]); });
    Q.idx.push(k0, k0 + 1, k0 + 2, k0 + 1, k0 + 3, k0 + 2);
  }
  sets.forEach((q, i) => { if (q.idx.length) k.loose.push({ on: hosts[i][0], p: { mat: "thatch", pos: q.pos, nor: q.nor, uv: q.uv, st: q.st, idx: q.idx, w: hosts[i][0].w, h: hosts[i][0].h, o: { tint, cols: q.cols, noCast: true, fine: true, pc }, x: 0, y: 0, pw: 0, ph: 0 } }); });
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
  const w = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(6, Math.round(w / 0.085)), a: V3[] = [], b: V3[] = [], sh: number[] = [], N: P2 = [-(q[2] - p[2]) / w, (q[0] - p[0]) / w]; let g = r();
  for (let i = 0; i <= n; i++) { const s = mix(p, q, i / n); g = g * 0.7 + r() * 0.3; const h = l * (0.5 + g * 0.7) * (i % 2 ? 1 : 0.55 + r() * 0.3), o = 0.02 + r() * 0.03; a.push([s[0] - N[0] * o * -1, s[1] + th * 0.5 - h, s[2] - N[1] * o * -1]); b.push([s[0], s[1] + th * 0.9, s[2]]); sh.push(0.75 + r() * 0.4); }
  k.grid("thatch", [a, b], { tint: [0.95 * c[0], 0.9 * c[1], 0.82 * c[2]], lm: 3, noCast: true, shade: sh }); k.grid("thatch", [a, b], { tint: [0.66 * c[0], 0.6 * c[1], 0.5 * c[2]], lm: 1.5, noCast: true, flip: true, shade: sh });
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
