// FOR NOW: the old trunks keep their places in the light maps until the town is baked again without them. Not drawn.
import { rng, type V3 } from "../kit";
import { PALMS, T } from "../plants";
import { zoneOf, type Kits } from "../town/ground";
type R = () => number;
const crownOf = (x: number, z: number, h: number, a: number): V3 => [x + Math.cos(a) * h * 0.13, h, z + Math.sin(a) * h * 0.13];
const onSand = (z: number) => z < -66.4;
/** The trunks and limbs (still, so they are part of the light map). */
export function ghosts(K: Kits) {
  for (const [x, z, h, a] of PALMS) {
    const k = K[zoneOf(x, z)], c = crownOf(x, z, h, a), p: V3[] = [], y0 = onSand(z) ? -0.1 : 0.12, near = x > 100 && z > -31 && z < 16;
    for (let i = 0; i <= 9; i++) { const t = i / 9; p.push([x + (c[0] - x) * t * t, y0 + (h - y0) * t, z + (c[2] - z) * t * t]); }
    k.tube("trunk", p, (t) => (t < 0.08 ? 0.25 - t * 1.1 : 0.165 - t * 0.055), 9, { gone: true, lm: near ? 5 : 3 }); if (z > -90 && !onSand(z)) k.lathe("soil", x, 0.156, z, [[0.62, 0], [0.4, 0.03], [0, 0.05]], 12, { lm: 5, noCast: true });
  }
  T.forEach(([x, z, s, kind], n) => { const k = K[zoneOf(x, z)], q = n * 1.9; for (const b of limbs(rng(40 + (n % 3)), kind === 1)) k.tube("bark", b.path.map(([a, c, d]): V3 => { const X = a * Math.cos(q) + d * Math.sin(q), Z = -a * Math.sin(q) + d * Math.cos(q); return [x + X * s, 0.08 + c * s, z + Z * s]; }), (t) => (b.r0 + (b.r1 - b.r0) * t) * s, b.r0 > 0.1 ? 8 : 5, { gone: true, lm: b.r0 > 0.2 ? 4 : 1.5, fine: b.r0 < 0.1 }); if (z > -48 && z < -15 && x > 6 && x < 50 && s < 1.6) k.lathe("stucco", x, 0.1, z, [[0.33 * s, 0], [0.27 * s, 0.35], [0.235 * s, 1.15]], 12, { gone: true, tint: [0.95, 0.94, 0.9], lm: 4 }); });
}
interface Limb { path: V3[]; r0: number; r1: number; end: boolean }
function limbs(r: R, tiers = false): Limb[] {
  const out: Limb[] = [{ path: tiers ? [[0, 0, 0], [0.03, 1.2, 0.02], [0.0, 2.6, 0.05], [0.04, 4.0, 0.02], [0, 5.3, 0]] : [[0, 0, 0], [0.05, 0.9, 0.03], [0.0, 1.8, 0.1], [0.08, 2.5, 0.05]], r0: tiers ? 0.24 : 0.3, r1: tiers ? 0.06 : 0.2, end: tiers }], n = 5;
  if (tiers) { for (const [y, l, m] of [[2.35, 2.6, 6], [3.5, 2.1, 5], [4.6, 1.4, 4]]) for (let i = 0; i < m; i++) { const a = (i / m) * 6.283 + y + r() * 0.4, e = l * (0.85 + r() * 0.3); out.push({ path: [[0, y - 0.25, 0], [Math.cos(a) * e * 0.5, y, Math.sin(a) * e * 0.5], [Math.cos(a) * e, y + 0.12, Math.sin(a) * e]], r0: 0.075, r1: 0.025, end: true }); } return out; }
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r() * 0.7, l = 2.3 + r() * 0.8, e: V3 = [Math.cos(a) * l, 3.9 + r() * 0.9, Math.sin(a) * l];
    out.push({ path: [[0.06, 2.35, 0.06], [e[0] * 0.35, 3.0 + r() * 0.2, e[2] * 0.35], [e[0] * 0.7, 3.55, e[2] * 0.7], e], r0: 0.15, r1: 0.06, end: true });
    for (const s of [-1, 1]) { const b = a + s * (0.45 + r() * 0.3), m = l + 0.7 + r() * 0.7; out.push({ path: [[e[0] * 0.6, 3.42, e[2] * 0.6], [Math.cos(b) * m * 0.75, 3.95 + r() * 0.3, Math.sin(b) * m * 0.75], [Math.cos(b) * m, 4.4 + r() * 0.8, Math.sin(b) * m]], r0: 0.07, r1: 0.03, end: true }); }
  }
  out.push({ path: [[0.08, 2.4, 0.05], [0.2, 3.6, 0.1], [0.1, 5.2, -0.1]], r0: 0.13, r1: 0.04, end: true });
  return out;
}
