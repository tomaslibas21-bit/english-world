// What has climbed onto the ruins since nobody lives there: creepers that lie flat on the walls, fanning up from their foot, and curtains
// that hang from the ledges (the cenote's own vines, wild.ts). In the ruins' own metres. None on the stairs, the carvings or the doorways.
import { rng, type V3 } from "../kit";
import { SPRIG } from "../green/leaves";
import { card, shape, tube, type Shape, type Sway } from "../green/shape";
import { OWN, plant, type Beds } from "./green";
import { RU, base } from "./plan";

/** A creeper on a wall that looks to +z: it comes out of the ground at 0, 0 and spreads to `w` metres either side and `h` up. */
function mat(w: number, h: number, seed: number, d: 0 | 1 | 2): Shape {
  const s = shape(), r = rng(seed * 577 + 3), fine = d === 0, n = 9, step = fine ? 0.085 : 0.19, still: Sway = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n * 2 - 1 + (r() - 0.5) * 0.16, l = h * (0.55 + 0.45 * r()) * (1 - 0.25 * f * f), a = r() * 6, b = r() * 6, m = 9, x1 = f * w, at = (t: number): V3 => [x1 * Math.pow(t, 0.75) + Math.sin(t * 5 + a) * 0.07 * h * t, l * t, 0.012 + 0.014 * Math.sin(t * 9 + b) + 0.02 * t];
    const P = Array.from({ length: m + 1 }, (_, j) => at(j / m)), o = s.t.length, rad = 0.007 + r() * 0.010; tube(s, P, (t) => rad * (1 - t * 0.7) * (fine ? 1 : 1.4), fine ? 4 : 3, () => [0.115, 0.09, 0.06], { open: () => 0.7, s: () => still }); for (let j = o; j < s.t.length; j++) s.t[j] = 0; if (d === 2) continue;
    // (bare below, thick at the ends, holes between: a cloth of leaves would look painted on)
    for (let y = 0.10 + r() * 0.2; y < l; y += step * (0.6 + r() * 0.8)) { const t = y / l, p = at(t); if (r() > 0.35 + 0.75 * t) continue; const g = (r() - 0.5) * 3.6, q = (r() - 0.5) * 0.17, old = r() < 0.07; card(s, { at: [p[0] + q, p[1] + (r() - 0.5) * 0.08, p[2] + 0.012 + r() * 0.03], way: [Math.sin(g), Math.cos(g) * 0.8 - 0.25, 0.22 + r() * 0.3], out: [q * 2, 0.1, 1], size: (0.17 + r() * 0.13) * (1 - t * 0.25), wide: 0.95, pic: r() < 0.55 ? SPRIG.vine : SPRIG.small, c: old ? [1.9, 0.95, 0.4] : [0.66 + r() * 0.5, 0.78 + r() * 0.42, 0.55 + r() * 0.3], open: 0.55 + r() * 0.4, s: [0, 0, r(), 0.22 + r() * 0.2], roll: (r() - 0.5) * 0.7, flat: 0.75 }, false, fine ? 1 : 1.55); }
  }
  return s;
}
const MATS: [number, number][] = [[0.75, 1.0], [1.05, 1.6], [0.6, 2.1]]; MATS.forEach(([w, h], i) => OWN.set("creep" + i, (d) => mat(w, h, 60 + i, d)));

/** Where they are: x, z of the wall's face, the height of its foot, the way it looks (0 to the land, a quarter to the east), which one, how large. */
export function growCreep(B: Beds, r: () => number) {
  const Y = base(RU.x, RU.z + 8), E = Math.PI / 2, tint = (): [number, number] => [0.8 + r() * 0.35, (r() - 0.4) * 0.3];
  const on = (x: number, z: number, y: number, way: number, i: number, s: number, lean = 0) => plant(B, "creep" + i, { p: [RU.x + x + Math.sin(way) * 0.045, Y + y, RU.z + z + Math.cos(way) * 0.045], yaw: way, s: [s * (r() < 0.5 ? -1 : 1) * (0.9 + r() * 0.25), s, 1], lean: [-Math.sin(way) * lean, -Math.cos(way) * lean], tint: tint() });
  // the castillo: its three terraces, front and sides, the temple's sides
  for (const [x, y, i, s] of [[-5.6, 0.95, 1, 1.0], [-4.1, 1.0, 0, 1.05], [3.3, 1.0, 1, 0.85], [5.7, 0.95, 1, 1.15]] as const) on(x, 1.7, y, 0, i, s, 0.07); for (const [x, i, s] of [[-3.5, 0, 0.8], [4.4, 0, 0.95]] as const) on(x, 0.6, 3.08, 0, i, s, 0.07);
  for (const [s, z, i, k] of [[1, 0.7, 1, 1.05], [1, -1.7, 2, 0.8], [1, -5.2, 1, 1.0], [-1, 0.4, 2, 0.85], [-1, -2.6, 1, 1.1], [-1, -5.8, 0, 1.2]] as const) on(s * 6.5, z, 0.95, s * E, i, k, 0.07); for (const [s, z, i] of [[1, -0.6, 0], [1, -3.6, 0], [-1, -1.4, 0], [-1, -4.4, 0]] as const) on(s * 5, z, 3.08, s * E, i, 0.95, 0.07); on(3.1, -2.7, 5.28, E, 2, 1.0); on(3.1, -4.6, 5.28, E, 1, 0.9); on(-3.1, -3.4, 5.28, -E, 2, 0.95);
  // the walls round the lawn, inside and out
  for (const [z, i, s] of [[6.6, 0, 1.0], [10.6, 1, 0.7], [14.2, 1, 0.85], [15.9, 0, 1.1]] as const) on(RU.w, z, -0.03, E, i, s); for (const [x, i, s] of [[-10.6, 1, 0.8], [-7.1, 0, 1.2], [-1.6, 1, 0.85], [1.9, 0, 1.0], [6.9, 1, 0.9], [9.2, 2, 0.7]] as const) on(x, RU.s, -0.03, 2 * E, i, s); for (const [z, i, s] of [[10.0, 2, 0.75], [12.9, 1, 0.8], [15.6, 1, 0.95], [5.0, 0, 1.2]] as const) on(RU.e, z, -0.03, -E, i, s); for (const [z, i, s] of [[9.7, 2, 0.95], [13.4, 1, 0.9], [4.4, 1, 0.8], [1.2, 0, 1.2]] as const) on(RU.e + 1.4, z, -0.03, E, i, s);
  // curtains from the ledges: only where they hang free
  const hang = (x: number, y: number, z: number, way: number, i: number, s: number) => plant(B, "vines" + i, { p: [RU.x + x + Math.sin(way) * 0.06, Y + y, RU.z + z + Math.cos(way) * 0.06], yaw: way, s: [1.1 + r() * 0.5, s, 0.8], tint: tint() });
  for (const [x, s] of [[-6.1, 0.9], [-5.0, 0.6], [-3.0, 0.75], [2.9, 0.7], [4.6, 1.0], [5.2, 0.7]]) hang(x, 3.1, 1.72, 0, 0, s); for (const [x, s] of [[-4.5, 0.7], [-3.1, 0.5], [3.4, 0.8]]) hang(x, 4.3, 0.64, 0, 0, s); for (const [s, z, q] of [[1, 1.1, 0.9], [1, -0.3, 0.6], [1, -3.4, 1.0], [-1, 0.9, 0.8], [-1, -1.6, 1.0], [-1, -4.4, 0.7]]) hang(s * 6.52, 3.08, z, s * E, 0, q);
  for (const [s, z, i, q] of [[1, -2.3, 1, 0.75], [1, -3.7, 0, 1.0], [-1, -2.5, 0, 1.0], [-1, -4.5, 1, 0.8]]) hang(s * 3.36, 8.72, z, s * E, i, q); hang(-2.95, 8.72, -1.62, 0, 0, 0.7); hang(2.75, 8.72, -1.62, 0, 0, 0.5); for (const [z, s, q] of [[6.2, -1, 0.7], [8.75, -1, 0.9], [8.6, 1, 1.0]]) hang(s < 0 ? RU.e - 0.22 : RU.e + 1.62, 4.18, z, s * E, 0, q);
}
