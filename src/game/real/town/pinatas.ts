// Piñatas of a market stall: a clay pot's round belly with seven cones (the old kind for the posadas) and a little donkey for the table, both all over in tissue
// paper cut into fringes. Every round of paper stands out a little over the one below it, so their outline is ragged, not smooth; long strips of paper hang from the tips.
import { rng, type Kit, type RGB, type V3 } from "../kit";
import { hex, mul } from "../street";

type P = [number, number];
const PAPER = ["#e4007c", "#f6c000", "#1f9fd1", "#5ab03a", "#f77f00", "#7a3fc0"], WHITE: RGB = hex("#f3e9d2"), paper = (i: number) => hex(PAPER[((i % 6) + 6) % 6]);

/** Strips of thin paper hanging from a point, each bent a little differently; they stir in the wind. */
function strips(k: Kit, p: V3, tints: RGB[], q: () => number, long: number, n = 5) {
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + q() * 0.7, l = long * (0.62 + 0.55 * q()), w = 0.0055 + 0.002 * q(), c = Math.cos(a), s = Math.sin(a), curl = (q() - 0.5) * 0.05, at = (t: number): V3 => [p[0] + c * (0.004 + 0.022 * t) + curl * t * t, p[1] - l * t, p[2] + s * (0.004 + 0.022 * t) - curl * t * t * 0.6], row = (t: number, g: number): V3[] => { const m = at(t), T = t * 2.2 * (i % 2 ? 1 : -1) + a; return [-1, 1].map((e): V3 => [m[0] - Math.sin(T) * w * e * g, m[1], m[2] + Math.cos(T) * w * e * g]); };
    const rows = [1, 0.66, 0.33, 0].map((t) => row(t, 1)), o = { tint: tints[i % tints.length], lm: 0.2, noCast: true, pc: i > 2, sway: { amp: 0.035, seed: (a * 0.31) % 1 } }; k.grid("cloth", rows, o); k.grid("cloth", rows.map((r) => [...r].reverse()), o); }
}

/** A cone from `b` along `d` (a unit), its paper in rounds that overlap towards the tip. */
function cone(k: Kit, b: V3, d: V3, l: number, r: number, tint: (i: number) => RGB, rounds: number, seg: number) {
  const on = (t: number): V3 => [b[0] + d[0] * l * t, b[1] + d[1] * l * t, b[2] + d[2] * l * t], R = (t: number) => r * (1 - t) + 0.004;
  for (let i = 0; i < rounds; i++) { const t0 = i / rounds, t1 = (i + 1) / rounds, f0 = R(t0) + (i ? 0.009 : 0.004), f1 = R(t1) - 0.001; k.tube("crepe", [on(t0 - (i ? 0.02 : 0)), on(t1)], (t) => (t < 0.5 ? f0 : f1), seg, { tint: tint(i), lm: 0.7, fine: true, noCast: i % 2 === 1 }); }
}

/** The star: hangs from `top` (m above its middle); `s`: its belly's radius. */
export function star(k: Kit, x: number, y: number, z: number, top: number, i: number, seed: number, s = 0.2) {
  const q = rng(seed * 71 + i * 13 + 5), rows = 9, m = paper(i), other = paper(i + 2), third = paper(i + 4), g = (t: number, out: number): P => { const f = Math.max(0.05, Math.min(0.97, t)) * Math.PI; return [Math.sin(f) * (s + out), -Math.cos(f) * (s + out) * 0.96]; };
  k.at(x, y, z, q() * 0.9 - 0.45, () => {
    k.tube("cloth", [[0, s * 0.9, 0], [0, top, 0]], 0.004, 3, { tint: hex("#d8c39a"), lm: 0.5, fine: true });
    /* (the pot itself, so that nobody sees the sky between two rounds from below) */ k.lathe("crepe", 0, 0, 0, [[0.002, -s * 0.95], ...[0.12, 0.3, 0.5, 0.7, 0.85].map((t) => g(t, -0.006)), [0.002, s * 0.95]], 12, { tint: mul(m, 0.6), lm: 1, noCast: true });
    for (let j = 0; j < rows; j++) { const a = 0.055 + (j / rows) * 0.9, b = 0.055 + ((j + 1) / rows) * 0.9, t = j % 4 === 1 ? other : j % 4 === 3 ? third : j % 2 ? mul(m, 0.82) : m; k.lathe("crepe", 0, 0, 0, [g(a - 0.012, 0.015), g(b, -0.001)], 20, { tint: t, lm: 1.2, noCast: j % 2 === 1 }); }
    // (seven points, spread over the whole ball: one below, three round about under its middle, three above)
    const D: V3[] = [[0.12, -1, 0.1]]; for (let j = 0; j < 6; j++) { const u = j * 1.047 + 0.3 + (q() - 0.5) * 0.16, v = j % 2 ? 0.42 : -0.24, c = Math.cos(v); D.push([Math.cos(u) * c, Math.sin(v), Math.sin(u) * c]); }
    D.forEach((e, j) => { const n = Math.hypot(...e), d: V3 = [e[0] / n, e[1] / n, e[2] / n], l = s * (j ? 1.3 : 1.12), b: V3 = [d[0] * s * 0.9, d[1] * s * 0.86, d[2] * s * 0.9], c0 = paper(i + j + 1), c1 = paper(i + j + 3); cone(k, b, d, l, s * 0.4, (w) => (w === 2 ? WHITE : w > 2 ? c1 : w ? mul(c0, 0.85) : c0), 5, 10); strips(k, [b[0] + d[0] * l, b[1] + d[1] * l, b[2] + d[2] * l], [c1, c0, WHITE], q, 0.2); });
  });
}

/** A donkey on its four legs, `h` high at the ears, looking along its own +z. */
export function donkey(k: Kit, x: number, y: number, z: number, rot: number, h: number, i: number) {
  const S = h / 0.52, q = rng(i * 37 + 3), col = (j: number) => (j % 3 === 1 ? WHITE : paper(i + (j % 3 ? 2 : 0) + Math.floor(j / 3)));
  k.at(x, y, z, rot, () => {
    // (body, neck and head: rounds of paper one after the other)
    const limb = (a: V3, b: V3, r: (t: number) => number, n: number, seg: number, c: number) => { const on = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; for (let j = 0; j < n; j++) { const r0 = r(j / n) + 0.007, r1 = r((j + 1) / n); k.tube("crepe", [on(j / n), on((j + 1) / n)], (t) => (t < 0.5 ? r0 : r1), seg, { tint: col(c + j), lm: 1.2, fine: true, noCast: j % 2 === 1 }); } };
    const lid = (a: V3, b: V3, r: number, c: number) => k.tube("crepe", [a, b], (t) => (t < 0.5 ? r : 0.002), 9, { tint: col(c), lm: 1, fine: true, noCast: true });
    limb([0, 0.25, -0.17], [0, 0.26, 0.15], (t) => 0.082 + 0.012 * Math.cos(t * 9), 5, 12, 0); lid([0, 0.26, 0.15], [0, 0.265, 0.185], 0.09, 5); lid([0, 0.25, -0.17], [0, 0.25, -0.205], 0.092, 1);
    for (const s of [-1, 1]) for (const e of [-0.125, 0.115]) limb([s * 0.05, 0.225, e], [s * 0.056, 0, e + 0.004], (t) => 0.036 - 0.004 * t, 4, 8, s + 4 + (e > 0 ? 1 : 0));
    limb([0, 0.29, 0.12], [0, 0.43, 0.185], (t) => 0.062 - 0.012 * t, 3, 10, 2); limb([0, 0.425, 0.15], [0, 0.375, 0.315], (t) => 0.056 - 0.016 * t, 4, 10, 0); lid([0, 0.425, 0.15], [0, 0.435, 0.105], 0.056, 1); lid([0, 0.375, 0.315], [0, 0.372, 0.33], 0.042, 4);
    for (const s of [-1, 1]) { limb([s * 0.028, 0.455, 0.15], [s * 0.05, 0.56, 0.125], (t) => 0.02 * (1 - t) + 0.004, 2, 7, 3); k.lathe("gloss", s * 0.05, 0.432, 0.222, [[0.001, -0.009], [0.009, 0], [0.001, 0.009]], 7, { tint: [0.012, 0.01, 0.01], lm: 0.4, fine: true, noCast: true }); }
    strips(k, [0, 0.27, -0.2], [col(0), WHITE, col(2)], q, 0.17); strips(k, [0, 0.47, 0.12], [col(2), col(0)], q, 0.1, 4);
  }, S);
}
/** What fills them: a flat basket of wrapped sweets. */
export function sweets(k: Kit, x: number, y: number, z: number, seed: number) {
  const q = rng(seed); k.lathe("rattan", x, y, z, [[0.1, 0], [0.135, 0.06], [0.128, 0.062], [0.105, 0.03], [0, 0.03]], 16, { tint: hex("#b98a54"), lm: 3 });
  for (let i = 0; i < 16; i++) { const a = i * 2.4, d = 0.026 * Math.sqrt(i), u = q() * 6.28, c = Math.cos(u), s = Math.sin(u), h = y + 0.052 + (i < 6 ? 0.014 : 0) + q() * 0.006, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, t = paper(i * 5 + seed); k.tube("gloss", [-0.026, -0.014, -0.012, 0, 0.012, 0.014, 0.026].map((e): V3 => [X + c * e, h, Z + s * e]), (v) => { const e = Math.abs(v - 0.5) * 2; return e > 0.9 ? 0.009 : e > 0.6 ? 0.003 : 0.0105; }, 6, { tint: t, lm: 0.4, fine: true, noCast: true, pc: i > 8 }); }
}
