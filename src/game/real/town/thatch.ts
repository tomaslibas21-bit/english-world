// Palm thatch: courses of leaves that lie over one another, ragged edges, single straws (the promenade's roofs: beach.ts, the airport's: ../street.ts).
import { type Kit, type RGB, type V3 } from "../kit";

type P2 = [number, number];
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], mul = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];

/** One slope of thatch from its eave p-q up to u-v, in courses that lie over one another, each with a ragged edge that stands off a little. */
export function slope(k: Kit, p: V3, q: V3, u: V3, v: V3, m: number, r: () => number, o: { step?: number; th?: number; lm?: number; tint?: RGB; /** old and shaggy: the courses hardly show, loose straws lie all over it */ old?: boolean } = {}) {
  const w = Math.hypot(q[0] - p[0], q[2] - p[2]), rise = Math.hypot(...([0, 1, 2].map((i) => (u[i] + v[i] - p[i] - q[i]) / 2) as V3)), th = o.th ?? 0.26, step = o.step ?? 0.17, S = (s: number, t: number) => mix(mix(p, q, s), mix(u, v, s), t);
  for (let j = 0; j < m; j++) {
    const t0 = j / m, t1 = Math.min(1, (j + 1.3) / m), wide = w * (1 - t0) + Math.hypot(v[0] - u[0], v[2] - u[2]) * t0, n = Math.max(4, Math.round(wide / step)), low: V3[] = [], lip: V3[] = [], mid: V3[] = [], top: V3[] = [], sh: number[] = []; let g = r();
    for (let i = 0; i <= n; i++) { const s = i / n; g = g * 0.55 + r() * 0.45; const jag = ((i % 3 === 0 ? 0.35 : 0) + r() * 0.65) * 0.15 / rise, a = S(s, Math.max(-0.02, t0 - jag * (i === 0 || i === n ? 0.3 : 1))), b = S(s, (t0 + t1) / 2), c = S(s, t1), up = (o.old ? 0.018 : 0.045) + g * 0.05; low.push([a[0], a[1] + th * (o.old ? 0.55 : 0.78) + up * 0.2, a[2]]); lip.push([a[0], a[1] + th + up, a[2]]); mid.push([b[0], b[1] + th + 0.035 + g * 0.03, b[2]]); top.push([c[0], c[1] + th - 0.035, c[2]]); sh.push(0.78 + g * 0.34 + (r() - 0.5) * 0.12); }
    const age = 0.98 - 0.14 * (j / m) + (r() - 0.5) * 0.08, tint = mul(o.tint ?? [1, 0.97, 0.92], age); k.grid("thatch", [low, lip], { tint: mul(tint, o.old ? 0.8 : 0.86), lm: (o.lm ?? 4) * 0.5, noCast: true, shade: sh }); k.grid("thatch", [lip, mid, top], { tint, lm: o.lm ?? 4, off: [r() * 3, r() * 2], shade: sh });
    straws(k, wide, (s, l) => { const a = S(s, t0 - (l * 0.8) / rise); return [a[0], a[1] + th + 0.07 - l * 0.32, a[2]]; }, r, 0.05, tint);
    if (o.old) for (const f of [0.25, 0.5, 0.75]) { const t = t0 + ((t1 - t0) / 1.3) * f; straws(k, wide, (s, l) => { const a = S(s, t - (l * 0.8) / rise); return [a[0], a[1] + th + 0.055 + 0.03 * Math.sin(s * w * 2.3 + j * 2.1 + f * 9) - l * 0.12, a[2]]; }, r, 0.045, mul(tint, 0.78 + r() * 0.4), 0.2); }
  }
}
/** Single straws that stand out over an edge `w` metres long, each a thin triangle (computers): `at(s, l)`: the point `l` metres out at `s` (0 to 1) along it. */
export function straws(k: Kit, w: number, at: (s: number, l: number) => V3, r: () => number, step: number, tint: RGB, long = 0.17) {
  const n = Math.max(8, Math.round(w / step)), a: V3[] = [], b: V3[] = [], sh: number[] = []; let g = r(); for (let i = 0; i <= n; i++) { g = g * 0.6 + r() * 0.4; const s = i / n, lean = ((r() - 0.5) * 1.3 * step) / w; b.push(at(s, -0.03)); a.push(i % 2 && i < n ? at(Math.min(1, Math.max(0, s + lean)), long * (0.35 + g * 0.6 + r() * r() * 0.8)) : at(s, -0.02)); sh.push(0.62 + r() * 0.6); }
  k.grid("thatch", [a, b], { tint, lm: 0.7, noCast: true, shade: sh, pc: true });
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
  const w = Math.hypot(q[0] - p[0], q[2] - p[2]), N: P2 = [-(q[2] - p[2]) / w, (q[0] - p[0]) / w], n = Math.max(8, Math.round(w / 0.055)), sheet = (out: number, y0: number, y1: number, tint: RGB, flip: boolean, lm: number) => { const a: V3[] = [], b: V3[] = [], sh: number[] = []; let g = r(), g2 = r(); for (let i = 0; i <= n; i++) { const s = mix(p, q, i / n); g = g * 0.55 + r() * 0.45; g2 = g2 * 0.93 + r() * 0.07; const h = l * (0.62 + g2 * 0.34 + g * 0.22 + (i % 2 ? 0.07 : 0)), o = out + r() * 0.02; a.push([s[0] + N[0] * (o + h * 0.10), s[1] + th * y0 - h, s[2] + N[1] * (o + h * 0.10)]); b.push([s[0] + N[0] * o, s[1] + th * y1, s[2] + N[1] * o]); sh.push(0.6 + g * 0.55 + r() * 0.2); } k.grid("thatch", [a, b], { tint, lm, noCast: true, flip, shade: sh }); };
  sheet(0.012, 0.42, 0.95, mul(c, 0.86), false, 3); sheet(0, 0.36, 0.8, mul(c, 0.42), true, 1.5);
  // (straws in four layers over it, each a little further out and higher up)
  for (const [out, y, k2, long] of [[0.02, 0.20, 0.78, 0.9], [0.035, 0.45, 0.95, 1.0], [0.045, 0.70, 1.05, 0.95], [0.05, 0.95, 0.9, 0.8]]) straws(k, w, (t, d) => { const s = mix(p, q, t); return [s[0] + N[0] * (out + d * 0.2), s[1] + th * y - d, s[2] + N[1] * (out + d * 0.2)]; }, r, 0.026, mul(c, k2), l * long);
}
