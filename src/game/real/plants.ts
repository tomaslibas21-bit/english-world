// Everything that grows in the realistic town: coconut palms, shade trees, flamboyans in flower, hedges, potted plants,
// agaves, bougainvillea, flowers in boxes and buckets, and the forest round the town. A few shapes, each drawn many
// times: fine ones near, light ones farther off, pictures of trees for the forest. Leaves let the sun through (they
// glow when it is behind them) and move in the wind.
import * as THREE from "three";
import { SHEET, SPRIG, sprigs } from "./foliage";
import { Kit, rng, type RGB, type V3 } from "./kit";
import { WIND_GLSL } from "./light";
import { looseMaterial, type Tier } from "./materials";
import { POTS } from "./street";
import { BLOOMS, CLIMBERS } from "./town/buildings";
import { WALK_Y, onRoad, zoneOf, type Kits } from "./town/ground";
import { LOTS } from "./town/plan";
import { BUCKETS, TOWN_POTS } from "./town/props";

type R = () => number;
/** Coconut palms: x, z, height, lean direction: the game's own places, and by the stand the ones whose shade the taxis wait in. */
export const PALMS: [number, number, number, number][] = [
  [107.8, 1.0, 8.6, 0.4], [119.4, -15.3, 8.3, 3.6], [130.2, 7.6, 7.6, 1.2], [132.1, 11.2, 9.0, 5.2], [129.6, 13.4, 6.6, 2.6], [124.3, 11.4, 9.4, 4.0], [130.6, -22.5, 8.6, 3.0], [130.6, -27, 7.4, 0.6],
  ...([[104, -15.9], [116, -1.0], [-98, 24.4], [-78, -2.3], [-50, -2.3], [-32, -2.3], [-16, -2.3], [21.5, -2.3], [40, -2.3], [62.5, -2.3], [94.5, -2.3], [-100, -13.8], [-45, -13.8], [-10.5, -13.8], [78, -13.8], [91, -13.8], [8.4, -47.2], [49, -47.4], [20.5, -16.6], [39.5, -16.6], [6.8, -32], [6.9, -22.5], [6.9, -40.5], [19.5, -47.3], [40.5, -47.3],
    [-90.5, -61.8], [-76.1, -61.8], [-48, -61.8], [-34.7, -61.8], [-21, -61.8], [-5, -61.8], [21.8, -61.8], [35.7, -61.8], [49.7, -61.8], [64.6, -61.8], [92.1, -61.8], [106.1, -61.8], [120.6, -64.4], [31, 45.1], [59.6, 45.1], [9.5, -67.2], [14.5, -67.2], [-66, -68.4], [-28, -90], [70, -68.2], [110, -67.8], [-101, -68]] as [number, number][]).map(([x, z], i): [number, number, number, number] => [x, z, 7.4 + ((i * 37) % 23) / 9, (i * 2.4) % 6.28]),
];
/** Trees: x, z, size, kind (0 flamboyan in flower, 1 almond, 2 laurel, 3 yellow guayacan, 4 plain green). */
export const TREES: [number, number, number, number][] = [
  [-94.9, 44.9, 0.9, 4], [16.1, 44.9, 0.9, 0], [92.8, 45, 0.9, 4], [82.4, -39.4, 1.3, 4], [94, -19.4, 1.05, 0], [94.2, -32.7, 1.35, 4], [97.3, -36.8, 1.22, 4], [91.3, -20.5, 1.2, 3], [97.3, -26.1, 1.4, 4], [102.1, -27.3, 1, 0], [91.4, -44.3, 1.3, 4], [104.5, -23.8, 1.05, 4], [123.4, -18.6, 1.15, 0], [119.4, -44.2, 1.4, 4], [84.9, -25.3, 1.18, 0], [83.3, -36.4, 1.1, 4],
  [-94.8, 29.3, 1.14, 4], [-76.5, 29.4, 1.07, 0], [-66.6, 24.7, 1.16, 4], [-50.5, 28, 0.84, 4], [-41.8, 29.3, 0.91, 0], [-21.8, 22.5, 0.98, 4], [-21.8, 30.4, 0.8, 4], [3.8 + 4, 26, 0.84, 4], [13.4, 25.5, 1.02, 0], [32.1, 28.7, 0.81, 4], [39.5, 27.7, 1.16, 4], [58, 22.8, 0.84, 3], [-96, -48, 1.3, 4], [-7.6, -46, 1.08, 0], [68 - 6, -46, 0.9, 4], [-62, 70, 1.15, 0], [-16, 70, 1.13, 4], [78, 68, 1.05, 4], [100, 68, 1.22, 0], [128, 24, 1.07, 4], [-100, 28, 1.06, 0], [126, -46, 1.01, 0], [9, -18, 0.8, 4], [9, -46, 0.8, 0], [47, -46.5, 0.8, 4],
  [-39.7, 44.8, 0.9, 1], [-5.4 - 3, 46.6, 0.7, 1], [114.6, 45, 0.9, 1], [106.8, -28.6, 1.05, 1], [98, -17.9, 1.0, 1], [124.9, -22.9, 1.05, 1], [89.9, -45, 1.25, 1], [88.9, -30.8, 1.13, 1], [121.6, -18.0, 0.95, 1], [-85.4, 29.3, 0.91, 1], [-57.1, 28.7, 0.8, 1], [-31.2, 24.1, 1.12, 1], [-4.9 - 3, 28.3 + 3, 0.8, 1], [21.5, 28.2, 0.92, 1], [48.8, 28.7, 1.06, 1], [-78, -46, 1.21, 1], [-100, 70, 1.02, 1], [8 + 3, 68, 1.23, 1], [120, 27, 1.05, 1], [47, -18, 0.8, 1],
  [13.5, -25.5, 1.5, 2], [44.5, -21.5, 1.5, 2], [15.5, -31.5, 1.5, 2], [45.5, -28.5, 1.5, 2], [88, -22, 2.0, 2], [-109.5, -17, 1.8, 2],
  [-70 - 8, -34, 1.1, 0], [-45, -26, 1.0, 4], [-7, -28, 0.95, 1], [-98 - 6, 8, 1.2, 4], [-72 - 6, 60, 1.1, 1], [-40, 66, 1.0, 4], [70 + 8, 57, 1.0, 1], [120, 58, 1.2, 0], [140, 26, 1.3, 4], [152, 30, 1.2, 1], [165, 24, 1.3, 4], [128 + 40, -50, 1.3, 4], [160, -52, 1.1, 0],
];

const crownOf = (x: number, z: number, h: number, a: number): V3 => [x + Math.cos(a) * h * 0.13, h, z + Math.sin(a) * h * 0.13];
const onSand = (z: number) => z < -66.4;
/** The trunks and limbs (still, so they are part of the light map). */
export function buildTrunks(K: Kits) {
  for (const [x, z, h, a] of PALMS) {
    const k = K[zoneOf(x, z)], c = crownOf(x, z, h, a), p: V3[] = [], y0 = onSand(z) ? -0.1 : 0.12, near = x > 100 && z > -31 && z < 16;
    for (let i = 0; i <= 9; i++) { const t = i / 9; p.push([x + (c[0] - x) * t * t, y0 + (h - y0) * t, z + (c[2] - z) * t * t]); }
    k.tube("trunk", p, (t) => (t < 0.08 ? 0.25 - t * 1.1 : 0.165 - t * 0.055), 9, { lm: near ? 5 : 3 }); if (z > -90 && !onSand(z)) k.lathe("soil", x, 0.156, z, [[0.62, 0], [0.4, 0.03], [0, 0.05]], 12, { lm: 5, noCast: true });
  }
  TREES.forEach(([x, z, s, kind], n) => { const k = K[zoneOf(x, z)], q = n * 1.9; for (const b of limbs(rng(40 + (n % 3)), kind === 1)) k.tube("bark", b.path.map(([a, c, d]): V3 => { const X = a * Math.cos(q) + d * Math.sin(q), Z = -a * Math.sin(q) + d * Math.cos(q); return [x + X * s, 0.08 + c * s, z + Z * s]; }), (t) => (b.r0 + (b.r1 - b.r0) * t) * s, b.r0 > 0.1 ? 8 : 5, { lm: b.r0 > 0.2 ? 4 : 1.5, fine: b.r0 < 0.1 }); if (z > -48 && z < -15 && x > 6 && x < 50 && s < 1.6) k.lathe("stucco", x, 0.1, z, [[0.33 * s, 0], [0.27 * s, 0.35], [0.235 * s, 1.15]], 12, { tint: [0.95, 0.94, 0.9], lm: 4 }); });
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

// ---------------------------------------------------------------------------------------------- shapes
/** `t`: where on the sprigs' sheet (foliage.ts); left short, a shape is plain. */
interface Shape { p: number[]; n: number[]; c: number[]; s: number[]; i: number[]; t: number[] }
const shape = (): Shape => ({ p: [], n: [], c: [], s: [], i: [], t: [] });
const toGeo = (q: Shape) => { const g = new THREE.BufferGeometry(), n = q.p.length / 3, N = new Int8Array(n * 4), Co = new Uint8Array(n * 4), S = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const l = Math.hypot(q.n[i * 3], q.n[i * 3 + 1], q.n[i * 3 + 2]) || 1; for (let a = 0; a < 3; a++) { N[i * 4 + a] = Math.round((q.n[i * 3 + a] / l) * 127); Co[i * 4 + a] = Math.min(255, Math.round(Math.sqrt(Math.max(0, q.c[i * 3 + a]) / 1.6) * 255)); } S[i * 4] = Math.min(255, Math.round(q.s[i] * 200)); } g.setAttribute("position", new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 4, true)); g.setAttribute("aCol", new THREE.BufferAttribute(Co, 4, true)); g.setAttribute("aSway", new THREE.BufferAttribute(S, 4, true)); { const T = new Float32Array(n * 2).fill(0.0006); T.set(q.t.slice(0, n * 2)); g.setAttribute("uv", new THREE.BufferAttribute(T, 2)); } g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(q.i, 1) : new THREE.Uint16BufferAttribute(q.i, 1)); g.computeBoundingSphere(); return g; };
const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), quat = (yaw: number, pitch: number, roll: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, "YXZ"));
/** Adds a copy of `a` to `to`: moved, turned, sized, coloured. */
function add(to: Shape, a: Shape, p: V3, q: THREE.Quaternion, s: number | V3, c: RGB, sway = 1) { const o = to.p.length / 3, S = typeof s === "number" ? [s, s, s] : s; for (let i = 0; i < a.p.length; i += 3) { _v.set(a.p[i] * S[0], a.p[i + 1] * S[1], a.p[i + 2] * S[2]).applyQuaternion(q); to.p.push(_v.x + p[0], _v.y + p[1], _v.z + p[2]); _v.set(a.n[i], a.n[i + 1], a.n[i + 2]).applyQuaternion(q); to.n.push(_v.x, _v.y, _v.z); to.c.push(a.c[i] * c[0], a.c[i + 1] * c[1], a.c[i + 2] * c[2]); to.s.push(a.s[i / 3] * sway); } for (const i of a.i) to.i.push(i + o); }

/** A palm frond, 1 long, growing along +z and bending down: the rib and its leaflets, each folded along its middle. */
function frond(n: number, droop: number, r: R): Shape {
  const q = shape(), at = (t: number): V3 => [0, Math.sin(t * 0.95) * 0.3 - t * t * droop, Math.sin(Math.min(1.35, t * 1.18)) * 0.93], fine = n > 12;
  const v = (p: V3, nn: V3, c: number, s: number) => { q.p.push(...p); q.n.push(...nn); q.c.push(c, c, c); q.s.push(s); return q.p.length / 3 - 1; };
  const m = fine ? 8 : 4; for (let i = 0; i < m; i++) { const a = at(i / m), b = at((i + 1) / m), w = 0.011 * (1 - i / (m + 1)), w2 = 0.011 * (1 - (i + 1) / (m + 1)); const o = q.p.length / 3; v([-w, a[1], a[2]], [-0.6, 0.8, 0], 1.25, i / m * 0.6); v([w, a[1], a[2]], [0.6, 0.8, 0], 1.25, i / m * 0.6); v([-w2, b[1], b[2]], [-0.6, 0.8, 0], 1.25, (i + 1) / m * 0.6); v([w2, b[1], b[2]], [0.6, 0.8, 0], 1.25, (i + 1) / m * 0.6); q.i.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const t = 0.13 + (0.86 * (i + (s > 0 ? 0.5 : 0) + r() * 0.3)) / n, b = at(t), b2 = at(Math.min(1, t + 0.012 + 0.2 / n)), L = 0.27 * Math.pow(Math.sin(Math.min(1, t * 0.86 + 0.17) * Math.PI * 0.93), 0.65) * (0.9 + r() * 0.2) + 0.03;
    const f = 0.5 + t * 0.35, hang = 0.32 + r() * 0.25 + t * 0.15, mid: V3 = [b[0] + s * L * 0.55, b[1] + 0.02 - hang * L * 0.22, b[2] + L * f * 0.55], tip: V3 = [b[0] + s * L * 0.86, b[1] - hang * L * 0.85, b[2] + L * f * 1.0], w = 0.0085 + 0.35 / n * (fine ? 0.16 : 0.2);
    const up: V3 = [s * -0.25, 0.94, -0.2], dn: V3 = [s * 0.45, 0.85, 0.15], c0 = 0.62, c1 = 1.02;
    if (!fine) { const a0 = v([b[0], b[1], b[2] - w], up, c0, t * 0.6), a1 = v([b[0], b[1], b[2] + w], up, c0, t * 0.6), e = v(tip, dn, 1.12, t * 0.6 + 0.5); if (s > 0) q.i.push(a0, a1, e); else q.i.push(a0, e, a1); continue; }
    const a0 = v([b[0], b[1], b[2]], up, c0, t * 0.6), a1 = v([b2[0], b2[1], b2[2]], up, c0, t * 0.6), m0 = v([mid[0], mid[1], mid[2] - w], up, c1, t * 0.6 + 0.25), m1 = v([mid[0], mid[1] - 0.004, mid[2] + w], dn, c1, t * 0.6 + 0.25), e = v(tip, dn, 1.12, t * 0.6 + 0.55);
    if (s > 0) q.i.push(a0, a1, m0, a1, m1, m0, m0, m1, e); else q.i.push(a0, m0, a1, a1, m0, m1, m0, e, m1);
  }
  return q;
}
/** A single leaf, 1 long along +z: a bent diamond, a finer blade, or (`flat`) two triangles for far off. */
function leaf(kind: "leaf" | "blade" | "flat"): Shape {
  const q = shape(); if (kind === "flat") { for (const [x, y, z] of [[0, 0, 0], [0.3, 0.05, 0.45], [0, 0, 1], [-0.3, 0.05, 0.45]] as V3[]) { q.p.push(x, y, z); q.n.push(x * 0.7, 0.95, 0.05); const c = 0.92 + z * 0.12; q.c.push(c, c, c); q.s.push(0.3 + z * 0.3); } q.i.push(0, 2, 1, 0, 3, 2); return q; }
  const fine = kind === "blade", rows = fine ? [[0, 0.02, 0], [0.18, 0.2, 0.03], [0.42, 0.3, 0.05], [0.7, 0.2, 0.03], [1, 0.0, -0.06]] : [[0, 0.03, 0], [0.45, 0.32, 0.05], [1, 0, -0.03]];
  rows.forEach(([z, w, y], j) => { for (const s of fine ? [-1, 0, 1] : [-1, 1]) { q.p.push(s * w, y + (s ? 0.05 * (w / 0.3) : 0), z); q.n.push(s * 0.25, 0.95, 0.05); const c = 0.9 + z * 0.15 + (s ? 0 : 0.15); q.c.push(c, c, c); q.s.push(0.3 + z * 0.3); } const m = fine ? 3 : 2; if (j) for (let i = 0; i < m - 1; i++) { const a = (j - 1) * m + i; q.i.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); } });
  return q;
}
/** An agave's leaf: thick, grooved, ending in a point. */
function spike(): Shape {
  const q = shape(), rows = [[0, 0.1, 0], [0.25, 0.115, 0.03], [0.55, 0.095, 0.1], [0.82, 0.05, 0.2], [1, 0.0, 0.29]];
  rows.forEach(([z, w, y], j) => { for (const [s, d, ny] of [[-1, 0.03, 0.7], [0, -0.012, 1], [1, 0.03, 0.7], [0, -0.05, -1]] as const) { q.p.push(s * w, y + d * (1 - z * 0.8), z); q.n.push(s * 0.6, ny, -0.3); const c = s ? 1.25 : 0.88; q.c.push(c, c, c * 0.95); q.s.push(0); } if (j) for (let i = 0; i < 4; i++) { const a = (j - 1) * 4 + i, b = (j - 1) * 4 + ((i + 1) % 4); q.i.push(a, a + 4, b, b, a + 4, b + 4); } });
  return q;
}
const L = (c: RGB, k: number, y = 0): RGB => [c[0] * k * (1 + y), c[1] * k, c[2] * k];
const PALM: RGB = [0.105, 0.17, 0.035], DRY: RGB = [0.2, 0.145, 0.07];
const _d = new THREE.Vector3(), _u = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), _s = new THREE.Quaternion();
/** Leaves in a round cloud: darker inside and underneath. */
function cloud(to: Shape, one: Shape, r: R, p: V3, rad: V3, n: number, size: number, col: (o: number, u: number) => RGB, up = 0.55) {
  for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * 6.283, w = Math.sqrt(1 - u * u), o = Math.pow(r(), 0.38); _d.set(Math.cos(a) * w, u, Math.sin(a) * w); _u.copy(_d); _u.y += up; _u.x += (r() - 0.5) * 1.3; _u.z += (r() - 0.5) * 1.3; _u.normalize(); _q.setFromUnitVectors(UP, _u); _s.setFromAxisAngle(UP, r() * 6.283); _q.multiply(_s); add(to, one, [p[0] + _d.x * rad[0] * o, p[1] + _d.y * rad[1] * o, p[2] + _d.z * rad[2] * o], _q, size * (0.75 + r() * 0.6), col(o, u)); }
}
/** Twigs with their leaves (cut out of the sheet) in a round cloud. `col` gives a twig's colour and its picture; `fine`: bent, else flat. */
function twigs(to: Shape, r: R, p: V3, rad: V3, n: number, size: number, col: (o: number, u: number) => [RGB, number], fine: boolean, up = 0.55, wide = 0.9, out = 0.62) {
  const d = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), m = new THREE.Vector3(), v = new THREE.Vector3(), e = 0.004, [NX, NY] = SHEET;
  for (let i = 0; i < n; i++) {
    const u = r() * 2 - 1, g = r() * 6.283, w = Math.sqrt(1 - u * u), o = Math.pow(r(), 0.36), [c, k] = col(o, u), L = size * (0.75 + r() * 0.55); d.set(Math.cos(g) * w, u, Math.sin(g) * w);
    // each grows outwards and up, its face turned to the light
    a.copy(d).multiplyScalar(0.9); a.y += up * (0.4 + r() * 0.5); a.x += (r() - 0.5) * 1.1; a.z += (r() - 0.5) * 1.1; a.normalize(); m.copy(d); m.y += 0.9; m.x += (r() - 0.5) * 0.9; m.z += (r() - 0.5) * 0.9; b.crossVectors(a, m).normalize(); if (b.lengthSq() < 0.5) b.set(1, 0, 0); m.crossVectors(b, a).normalize();
    const o0 = to.p.length / 3, rows = fine ? [0, 0.5, 1] : [0, 1], cu = k % NX, cv = NY - 1 - Math.floor(k / NX), x0 = p[0] + d.x * rad[0] * o - a.x * L * 0.3, y0 = p[1] + d.y * rad[1] * o - a.y * L * 0.3, z0 = p[2] + d.z * rad[2] * o - a.z * L * 0.3, nx = m.x * (1 - out) + d.x * out, ny = m.y * (1 - out) + (d.y + 0.35) * out, nz = m.z * (1 - out) + d.z * out;
    for (const t of rows) for (const s of [-0.5, 0.5]) { const h = fine ? (t === 0.5 ? 0.07 : t === 1 ? -0.09 : 0) * L : 0; v.copy(a).multiplyScalar(t * L).addScaledVector(b, s * L * wide).addScaledVector(m, h); to.p.push(x0 + v.x, y0 + v.y, z0 + v.z); to.n.push(nx + b.x * s * 0.7, ny + b.y * s * 0.7, nz + b.z * s * 0.7); const q = 0.86 + 0.2 * t; to.c.push(c[0] * q, c[1] * q, c[2] * q); to.s.push(0.25 + t * 0.4); to.t.push((cu + e + (s + 0.5) * (1 - 2 * e)) / NX, (cv + e + t * (1 - 2 * e)) / NY); }
    for (let j = 0; j < rows.length - 1; j++) { const q = o0 + j * 2; to.i.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); }
  }
}
/** A crown of twigs with real leaves; `q` as for `crown`, which still stands for it in the far shade and the light's making. */
function leafy(seed: number, kind: number, q: number, fine: boolean): Shape {
  const s = shape(), r = rng(seed * 13 + kind + 5), GREEN: RGB[] = [[0.10, 0.19, 0.045], [0.085, 0.16, 0.03], [0.045, 0.095, 0.022], [0.11, 0.18, 0.04], [0.075, 0.14, 0.03]], BL: Record<number, RGB> = { 0: [0.86, 0.10, 0.03], 3: [0.98, 0.60, 0.03] }, pic = [SPRIG.feather, SPRIG.broad, SPRIG.laurel, SPRIG.small, SPRIG.small][kind], sz = (kind === 0 ? 0.68 : kind === 1 ? 0.62 : 0.60) / Math.sqrt(q);
  for (const b of limbs(rng(40 + (seed % 3)), kind === 1)) if (b.end) { const e = b.path[b.path.length - 1], flat = kind === 1 ? 0.42 : kind === 0 || kind === 3 ? 0.62 : 0.95; twigs(s, r, [e[0], e[1] + 0.25, e[2]], [kind === 1 ? 1.1 : 1.35, flat, kind === 1 ? 1.1 : 1.35], Math.round((kind === 2 ? 120 : kind === 1 ? 62 : kind === 0 ? 66 : 92) * q), sz, (o, u) => { const sh = (0.32 + 0.68 * o) * (0.72 + 0.28 * u + 0.1), bl = BL[kind]; return bl && u > -0.1 && o > 0.55 && r() < (kind ? 0.7 : 0.46) ? [[bl[0] * sh * 1.1, bl[1] * (0.9 + r() * 0.7) * sh, bl[2] * sh], SPRIG.blossom] : [L(kind === 1 && r() < 0.05 ? [0.42, 0.11, 0.03] : GREEN[kind], sh * (0.85 + r() * 0.55), r() * 0.3), pic]; }, fine, kind === 1 ? 0.2 : 0.5, kind === 0 ? 0.95 : 0.9); }
  return s;
}
/** A tree's crown (the limbs are the kit's): `q` how many of its leaves, bigger the fewer they are. */
function crown(seed: number, kind: number, q: number): Shape {
  const s = shape(), r = rng(seed * 13 + kind), one = leaf(q > 0.6 ? "leaf" : "flat"), sz = 0.24 / Math.sqrt(q) * (q > 0.6 ? 1 : 0.92), GREEN: RGB[] = [[0.12, 0.2, 0.05], [0.09, 0.15, 0.03], [0.045, 0.085, 0.022], [0.11, 0.17, 0.04], [0.075, 0.13, 0.03]], BL: Record<number, RGB> = { 0: [0.78, 0.09, 0.03], 3: [0.9, 0.55, 0.03] };
  for (const b of limbs(rng(40 + (seed % 3)), kind === 1)) if (b.end) { const e = b.path[b.path.length - 1], flat = kind === 1 ? 0.42 : kind === 0 || kind === 3 ? 0.62 : 0.95; cloud(s, one, r, [e[0], e[1] + 0.25, e[2]], [kind === 1 ? 1.15 : 1.45, flat, kind === 1 ? 1.15 : 1.45], Math.round((kind === 2 ? 190 : kind === 1 ? 130 : 150) * q), sz * (kind === 1 ? 1.15 : 1), (o, u) => { const sh = (0.35 + 0.65 * o) * (0.72 + 0.28 * u + 0.1), bl = BL[kind]; return bl && u > -0.1 && r() < (kind ? 0.72 : 0.5) ? [bl[0] * sh, bl[1] * (0.9 + r() * 0.7) * sh, bl[2] * sh] : L(kind === 1 && r() < 0.05 ? [0.4, 0.1, 0.03] : GREEN[kind], sh * (0.8 + r() * 0.6), r() * 0.35); }); }
  return s;
}
function palm(seed: number, n: number, leaflets: number): Shape { const s = shape(), r = rng(seed * 7 + 5), fr = [frond(leaflets, 0.42, r), frond(leaflets, 0.5, r)]; for (let i = 0; i < n; i++) { const t = i / n, yaw = i * 2.39996 + r() * 0.3, pitch = -1.15 + t * 1.75 + r() * 0.16, q = (3.1 + r() * 0.7) * (t < 0.12 ? 0.72 : 1), old = t > 0.94; add(s, fr[i % 2], [0, 0.08 + (1 - t) * 0.25, 0], quat(yaw, pitch, (r() - 0.5) * 0.5), q, old ? L(DRY, 0.8 + r() * 0.5) : L(PALM, 0.75 + r() * 0.5 + (1 - t) * 0.2, r() * 0.35)); } if (leaflets > 12) for (let i = 0; i < 7; i++) { const a = i * 0.9, ball = shape(); for (const [x, y, z] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0], [0, -1, 0], [0, 0, -1]] as V3[]) { ball.p.push(x, y, z); ball.n.push(x, y, z); ball.c.push(1, 1, 1); ball.s.push(0); } ball.i.push(0, 1, 2, 2, 1, 3, 3, 1, 5, 5, 1, 0, 0, 2, 4, 2, 3, 4, 3, 5, 4, 5, 0, 4); add(s, ball, [Math.cos(a) * 0.24, -0.16 - (i % 2) * 0.1, Math.sin(a) * 0.24], quat(a, 0, 0), 0.13, i % 3 ? [0.14, 0.2, 0.04] : [0.32, 0.2, 0.06]); } return s; }
function potPalm(seed: number, n: number, leaflets: number): Shape { const s = shape(), r = rng(seed + 3), f = frond(leaflets, 0.42, r); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; add(s, f, [(r() - 0.5) * 0.12, 0, (r() - 0.5) * 0.12], quat(i * 2.4 + r(), -1.32 + t * 0.82, (r() - 0.5) * 0.4), 1.0 + r() * 0.45, L([0.09, 0.2, 0.035], 0.85 + r() * 0.5, r() * 0.3)); } return s; }
function bigLeaves(seed: number, n: number): Shape { const s = shape(), r = rng(seed + 8), b = leaf("blade"); for (let j = 0; j < n; j++) { const t = j / n; add(s, b, [0, 0, 0], quat(j * 2.4, -1.25 + t * 1.05, (r() - 0.5) * 0.3), [0.85, 0.85, 0.85 + r() * 0.35], L([0.05, 0.13, 0.03], 0.9 + r() * 0.7, r() * 0.3)); } return s; }
function agave(): Shape { const s = shape(), r = rng(4), b = spike(); for (let j = 0; j < 24; j++) { const t = j / 24; add(s, b, [0, 0, 0], quat(j * 2.39996, -1.42 + t * 1.2, 0), 0.72 + 0.2 * r(), [0.13 + r() * 0.03, 0.2 + r() * 0.03, 0.14]); } return s; }
/** A bush (1 m across), with flowers of a colour or none. */
function bush(seed: number, n: number, size: number, flower: RGB | null, share = 0.16, green: RGB = [0.07, 0.14, 0.03], rad: V3 = [0.75, 0.55, 0.62]): Shape { const s = shape(), r = rng(seed + 90); cloud(s, leaf(n > 90 ? "leaf" : "flat"), r, [0, rad[1] * 0.9, 0], rad, n, size, (o, u) => { const sh = (0.35 + 0.65 * o) * (0.8 + 0.25 * u); return flower && o > 0.6 && r() < share ? [flower[0] * sh * 1.2, flower[1] * sh * (1 + r() * 0.5), flower[2] * sh * 1.2] : L(green, sh * (0.8 + r() * 0.6), r() * 0.3); }); return s; }

/** Cut flowers in a bucket (in metres, from its rim): stems, leaves and open blossoms, each kind built petal by petal. */
const CUT: { c: RGB; tip: RGB; heart: RGB; rings: [number, number, number, number][]; r: number; n: number }[] = [ // rings: petals, tilt (0 shut, 1.57 flat), length, width
  { c: [0.62, 0.02, 0.05], tip: [0.95, 0.1, 0.14], heart: [0.4, 0.01, 0.03], rings: [[3, 0.25, 0.8, 0.95], [5, 0.62, 0.95, 0.95], [6, 1.0, 1.05, 0.95]], r: 0.034, n: 15 }, // roses
  { c: [0.95, 0.42, 0.02], tip: [1.05, 0.72, 0.05], heart: [0.05, 0.022, 0.012], rings: [[13, 1.38, 1, 0.36], [13, 1.2, 0.92, 0.34]], r: 0.068, n: 9 }, // sunflowers
  { c: [0.75, 0.8, 0.42], tip: [1.0, 0.97, 0.9], heart: [0.75, 0.35, 0.03], rings: [[3, 1.0, 1, 0.5], [3, 1.12, 1.05, 0.62]], r: 0.066, n: 11 }, // white lilies
  { c: [0.75, 0.06, 0.34], tip: [1.0, 0.3, 0.6], heart: [0.7, 0.42, 0.05], rings: [[14, 1.42, 1, 0.3], [12, 1.15, 0.72, 0.28]], r: 0.046, n: 14 }, // pink gerberas
  { c: [0.85, 0.2, 0.0], tip: [1.05, 0.46, 0.02], heart: [0.8, 0.22, 0.0], rings: [[7, 0.3, 0.6, 0.6], [9, 0.75, 0.8, 0.6], [11, 1.15, 0.95, 0.6], [11, 1.6, 0.95, 0.6]], r: 0.036, n: 17 }, // cempasúchil
  { c: [0.3, 0.09, 0.55], tip: [0.62, 0.34, 0.95], heart: [0.8, 0.7, 0.3], rings: [[5, 1.25, 1, 0.8]], r: 0.02, n: 46 }, // violet asters, many and small
];
function bouquet(kind: number, fine: boolean): Shape {
  const s = shape(), K = CUT[kind], r = rng(300 + kind * 17), one = leaf(fine ? "leaf" : "flat"), v = (p: THREE.Vector3, n: THREE.Vector3, c: RGB, k = 1) => { s.p.push(p.x, p.y, p.z); s.n.push(n.x, n.y, n.z); s.c.push(c[0] * k, c[1] * k, c[2] * k); s.s.push(0.12); return s.p.length / 3 - 1; }, A = new THREE.Vector3(), B = new THREE.Vector3(), q = new THREE.Quaternion(), GR: RGB = [0.08, 0.17, 0.035];
  for (let i = 0; i < K.n; i++) {
    const a = i * 2.39996 + r() * 0.4, w = Math.sqrt((i + 0.4) / K.n), top = new THREE.Vector3(Math.cos(a) * w * 0.17, 0.17 + 0.15 * (1 - w * w) + r() * 0.07, Math.sin(a) * w * 0.17), low = new THREE.Vector3(top.x * 0.35, -0.04, top.z * 0.35), ax = new THREE.Vector3(Math.cos(a) * (0.25 + w * 0.75), 1.05 - w * 0.45, Math.sin(a) * (0.25 + w * 0.75)).normalize(), R = K.r * (0.85 + r() * 0.3), k0 = 0.75 + 0.35 * w;
    for (const [dx, dz] of fine ? [[1, 0], [0, 1]] : [[1, 0]]) { const e = 0.0028, n = new THREE.Vector3(dz, 0.2, dx), a0 = v(A.set(low.x - dx * e, low.y, low.z - dz * e), n, GR, 0.5), a1 = v(A.set(low.x + dx * e, low.y, low.z + dz * e), n, GR, 0.5), b0 = v(A.set(top.x - dx * e, top.y, top.z - dz * e), n, GR), b1 = v(A.set(top.x + dx * e, top.y, top.z + dz * e), n, GR); s.i.push(a0, a1, b0, b0, a1, b1); }
    if (kind !== 5 || i % 3 === 0) for (let l = 0; l < (fine ? 2 : 1); l++) { const t = 0.35 + r() * 0.4; add(s, one, [low.x + (top.x - low.x) * t, low.y + (top.y - low.y) * t, low.z + (top.z - low.z) * t], quat(-a + 1.57 + (l ? 2.2 : 0) + r(), -0.5 - r() * 0.4, 0), 0.075 + r() * 0.04, L(GR, 0.7 + r() * 0.6, r() * 0.3), 0.3); }
    q.setFromUnitVectors(UP, ax); const spin = r() * 6.28, pt = (az: number, th: number, d: number, side: number): THREE.Vector3 => new THREE.Vector3(Math.cos(az) * Math.sin(th) * d - Math.sin(az) * side, Math.cos(th) * d, Math.sin(az) * Math.sin(th) * d + Math.cos(az) * side).applyQuaternion(q).add(top);
    if (!fine) { const m = kind === 5 ? 5 : 7, c0 = v(top, ax, K.heart, 1.2); const e: number[] = []; for (let j = 0; j < m; j++) e.push(v(pt(spin + (j / m) * 6.283, 1.25, R, 0), ax, j % 2 ? K.tip : K.c, k0)); for (let j = 0; j < m; j++) s.i.push(c0, e[(j + 1) % m], e[j]); continue; }
    K.rings.forEach(([m, th, len, wd], g) => { for (let j = 0; j < m; j++) { const az = spin + g * 0.5 + (j / m) * 6.283 + (r() - 0.5) * 0.12, l = len * R * (0.92 + r() * 0.16), W = wd * R * 0.5, n0 = new THREE.Vector3(-Math.cos(az) * Math.cos(th), Math.sin(th), -Math.sin(az) * Math.cos(th)).applyQuaternion(q), b = v(pt(az, th * 0.8, l * 0.12, 0), n0, K.c, 0.55), c = v(pt(az, th * 0.92, l * 0.6, 0), n0, K.c, k0), t = v(pt(az, th * 1.12 + 0.06, l, 0), n0, K.tip, k0), e0 = v(pt(az, th * 0.9, l * 0.58, -W), B.copy(n0).addScaledVector(A.set(-Math.sin(az), 0, Math.cos(az)).applyQuaternion(q), 0.35).normalize(), K.tip, k0 * 0.9), e1 = v(pt(az, th * 0.9, l * 0.58, W), B.copy(n0).addScaledVector(A.set(-Math.sin(az), 0, Math.cos(az)).applyQuaternion(q), -0.35).normalize(), K.tip, k0 * 0.9); s.i.push(b, e0, c, b, c, e1, e0, t, c, c, t, e1); } });
    if (kind !== 0) { const m = 6, H = R * (kind === 1 ? 0.42 : kind === 3 ? 0.24 : 0.16), c0 = v(B.copy(top).addScaledVector(ax, R * 0.16), ax, K.heart, 1.3), e: number[] = []; for (let j = 0; j < m; j++) e.push(v(pt((j / m) * 6.283, 1.45, H, 0).addScaledVector(ax, R * 0.09), ax, K.heart)); for (let j = 0; j < m; j++) s.i.push(c0, e[(j + 1) % m], e[j]); }
  }
  return s;
}

/** The same bush with real twigs: `f` which picture its flowers have. */
function shrub(seed: number, n: number, size: number, flower: RGB | null, share = 0.16, green: RGB = [0.07, 0.15, 0.03], rad: V3 = [0.72, 0.5, 0.6], f: number = SPRIG.head, fine = true): Shape { const s = shape(), r = rng(seed + 90); twigs(s, r, [0, rad[1] * 0.9, 0], rad, n, size, (o, u) => { const sh = (0.34 + 0.66 * o) * (0.8 + 0.25 * u); return flower && o > 0.55 && r() < share ? [[flower[0] * sh * 1.25, flower[1] * sh * (1 + r() * 0.5), flower[2] * sh * 1.25], f] : [L(green, sh * (0.85 + r() * 0.55), r() * 0.3), SPRIG.small]; }, fine, 0.5, 0.95); return s; }

// ---------------------------------------------------------------------------------------------- many of them
/** One kind of plant, everywhere it stands: its shapes from near to far, `reach`: up to how far each is used (m). */
interface Kind { solid: THREE.BufferGeometry; lod: THREE.BufferGeometry[]; reach: number[]; at: { p: THREE.Vector3; r: number; m: THREE.Matrix4; c: RGB }[]; mat: THREE.Material; mesh: THREE.InstancedMesh[]; shade?: THREE.InstancedMesh; far?: THREE.InstancedMesh; cast: boolean }
export class Plants {
  readonly group = new THREE.Group(); private kinds: Kind[] = []; private fr = new THREE.Frustum(); private pm = new THREE.Matrix4(); private s = new THREE.Sphere(); private hid = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide });
  private cut: THREE.MeshBasicMaterial;
  constructor(private pc: boolean, sheet: THREE.Texture) { this.group.name = "real-plants"; this.cut = new THREE.MeshBasicMaterial({ map: sheet, alphaTest: 0.45, colorWrite: false, depthWrite: false, side: THREE.DoubleSide }); }
  /** `solid`: a plain shape that stands for it in the whole town's shade and in the light's making */
  kind(name: string, lod: Shape[], reach: number[], mat: THREE.Material, places: { p: V3; yaw: number; s: number | V3; c?: RGB }[], cast = true, solid?: Shape) {
    if (!places.length) return; const g = lod.map(toGeo), R = g[0].boundingSphere!, plain = solid ? toGeo(solid) : null, k: Kind = { solid: plain ?? g[Math.min(1, g.length - 1)], lod: g, reach, mat, cast, mesh: [], at: places.map((q) => { const s = typeof q.s === "number" ? [q.s, q.s, q.s] : q.s, m = new THREE.Matrix4().compose(new THREE.Vector3(...q.p), quat(q.yaw, 0, 0), new THREE.Vector3(...s)); return { p: R.center.clone().applyMatrix4(m), r: R.radius * Math.max(...s), m, c: q.c ?? [1, 1, 1] }; }) };
    const make = (geo: THREE.BufferGeometry, n: string, material: THREE.Material) => { const o = new THREE.InstancedMesh(geo, material, places.length); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(places.length * 3).fill(1), 3); o.frustumCulled = false; o.name = `real-${name}-${n}`; this.group.add(o); return o; };
    k.mesh = g.map((q, i) => { const o = make(q, String(i), mat); o.receiveShadow = true; o.castShadow = false; return o; }); if (cast) { k.shade = make(plain && !this.pc ? plain : g[0], "shade", plain && this.pc ? this.cut : this.hid); k.far = make(plain ?? g[g.length - 1], "far", this.hid); for (const o of [k.shade, k.far]) { o.castShadow = true; o.visible = false; } k.at.forEach((q, i) => k.far!.setMatrixAt(i, q.m)); } this.kinds.push(k);
  }
  /** Which of them are drawn from here, and how finely. */
  update(cam: THREE.Camera | null, eye?: THREE.Vector3) { if (cam) this.fr.setFromProjectionMatrix(this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const e = eye ?? cam!.position; for (const k of this.kinds) { const n = k.lod.map(() => 0); for (const q of k.at) { const d = Math.max(0, e.distanceTo(q.p) - q.r * 0.5); let i = 0; while (i < k.reach.length && d > k.reach[i]) i++; if (i >= k.lod.length) continue; this.s.set(q.p, q.r * 1.1); if (cam && !this.fr.intersectsSphere(this.s)) continue; const o = k.mesh[i]; o.setMatrixAt(n[i], q.m); o.instanceColor!.setXYZ(n[i], ...q.c); n[i]++; } k.mesh.forEach((o, i) => { o.count = n[i]; o.visible = n[i] > 0; if (n[i]) { o.instanceMatrix.needsUpdate = true; o.instanceColor!.needsUpdate = true; } }); } }
  /** Those whose shade falls near `x`, `z` stand ready for the sun's fine shadow picture (the next frame's only). */
  shade(x: number, z: number, on: boolean) { for (const k of this.kinds) if (k.shade) { let n = 0; if (on) for (const q of k.at) if (Math.hypot(q.p.x - x, q.p.z - z) < 46) k.shade.setMatrixAt(n++, q.m); k.shade.count = n; k.shade.visible = n > 0; k.shade.instanceMatrix.needsUpdate = true; } }
  far(on: boolean) { for (const k of this.kinds) if (k.far) k.far.visible = on; }
  /** (for the path tracer: every plant's shape and place) */
  *all(): Generator<[THREE.BufferGeometry, THREE.Matrix4]> { for (const k of this.kinds) if (k.cast) for (const q of k.at) yield [k.solid, q.m]; }
}

/** What every leaf is made of: it lets the sun through (`trans`), moves in the wind; `sheet`: the sprigs (foliage.ts). */
export function leafMaterial(tier: Tier, time: { value: number }, sheet: THREE.Texture, trans: RGB, rough: number, amb: RGB = [1, 1, 1], glow = 0): THREE.Material {
  return looseMaterial({ tier }, { side: THREE.DoubleSide, roughness: rough, envMapIntensity: 0.62, map: sheet, alphaTest: 0.45, alphaToCoverage: true }, (sh) => {
    sh.uniforms.uTime = time; sh.uniforms.uTrans = { value: new THREE.Vector3(...trans) }; sh.uniforms.uAmb = { value: new THREE.Vector4(...amb, glow) };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nattribute vec4 aSway; attribute vec4 aCol; varying vec3 vLeaf; ${WIND_GLSL}`)
      .replace("#include <project_vertex>", "vLeaf = aCol.rgb * aCol.rgb * 1.6; vec4 wP = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nwP = instanceMatrix * wP;\n#endif\nwP = modelMatrix * wP; wP.xyz += windAt(wP.xyz, aSway.x * 1.275 * .075); vec4 mvPosition = viewMatrix * wP; gl_Position = projectionMatrix * mvPosition;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uTrans; uniform vec4 uAmb; varying vec3 vLeaf;").replace("#include <color_fragment>", `#include <color_fragment>
        { vec2 q = vMapUv * vec2(textureSize(map, 0)), a = dFdx(q), b = dFdy(q); diffuseColor.a = min(1., diffuseColor.a * (1. + .24 * max(0., .5 * log2(max(dot(a, a), dot(b, b)))))); } diffuseColor.rgb *= vLeaf * 1.6;`)
      .replace("#include <lights_fragment_begin>", `#include <lights_fragment_begin>
        #if NUM_DIR_LIGHTS > 0
        reflectedLight.directDiffuse += directLight.color * saturate(-dot(geometryNormal, directLight.direction) * .8 + .2) * diffuseColor.rgb * uTrans * RECIPROCAL_PI;
        #endif`)
      // (light that has already gone through other leaves is green, and little of the sky mirrors under a crown)
      .replace("#include <lights_fragment_maps>", "#include <lights_fragment_maps>\niblIrradiance = iblIrradiance * uAmb.rgb + vec3(1., .92, .7) * uAmb.a; radiance *= mix(1., .5, step(.001, uAmb.a));");
  }, "leaf");
}
export function buildPlants(tier: Tier, time: { value: number }): Plants {
  const pc = tier === "pc", sheet = sprigs(pc ? 512 : 256), P = new Plants(pc, sheet), r = rng(77);
  const mat = (trans: RGB, rough: number, amb: RGB = [1, 1, 1], glow = 0) => leafMaterial(tier, time, sheet, trans, rough, amb, glow);
  const green = mat([1.5, 1.55, 0.5], 0.52, [1.05, 1.06, 0.72], 0.55), petal = mat([1.0, 0.75, 0.85], 0.7), stiff = mat([0.25, 0.3, 0.15], 0.5), near = pc ? 34 : 16, mid = pc ? 80 : 42;
  // palms, trees
  for (let v = 0; v < 3; v++) { const at = PALMS.filter((_, i) => i % 3 === v).map(([x, z, h, a], i) => { const c = crownOf(x, z, h, a); return { p: c, yaw: i * 1.7 + v, s: h / 8.6, c: L([1, 1, 1], 0.9 + r() * 0.2, r() * 0.15) }; }); P.kind("palm" + v, [palm(v, pc ? 21 : 17, pc ? 40 : 20), palm(v, 18, pc ? 20 : 11), palm(v, 14, 8)], [near, mid], green, at); }
  for (let v = 0; v < 3; v++) for (let kind = 0; kind < 5; kind++) { const at = TREES.map((t, n) => ({ t, n })).filter(({ t, n }) => n % 3 === v && t[3] === kind).map(({ t: [x, z, s], n }) => ({ p: [x, 0.1, z] as V3, yaw: n * 1.9, s, c: L([1, 1, 1], 0.88 + r() * 0.24, r() * 0.12) })); P.kind(`tree${kind}${v}`, [leafy(v, kind, pc ? 1 : 0.42, pc), leafy(v, kind, pc ? 0.42 : 0.2, false), leafy(v, kind, pc ? 0.2 : 0.11, false)], [near, mid], green, at, true, crown(v, kind, pc ? 0.36 : 0.18)); }
  const paved = (x: number, z: number) => (x > 102.6 && x < 126 && z > -0.2 && z < 13) /* the petrol station's forecourt */ || LOTS.some((l) => { const m = 1.4, f = (d: string) => (l.face === d ? 3.9 : m); return x > l.x - l.w / 2 - f("w") && x < l.x + l.w / 2 + f("e") && z > l.z - l.d / 2 - f("n") && z < l.z + l.d / 2 + f("s"); });
  // hedges and flower beds: along the park, by the airport, at the buildings' feet
  const red: RGB = [0.8, 0.09, 0.07], pink: RGB = [0.85, 0.16, 0.35], gold: RGB = [0.9, 0.42, 0.03], B: Record<string, { p: V3; yaw: number; s: number }[]> = { red: [], pink: [], gold: [], none: [] }, put = (k: string, x: number, z: number, s: number, y = WALK_Y - 0.03) => B[k].push({ p: [x, y, z], yaw: r() * 6.28, s });
  for (let x = 78; x < 100; x += 1.05) put(["red", "pink", "gold"][Math.floor(x / 5) % 3], x, -16.95 + (r() - 0.5) * 0.3, 0.85 + r() * 0.35); for (let z = -18; z > -46; z -= 1.1) if (Math.abs(z + 32) > 1.6) put(["none", "pink", "none", "gold"][Math.floor(-z / 4) % 4], 77.9 + (r() - 0.5) * 0.3, z, 0.85 + r() * 0.35); for (let x = 79; x < 113; x += 1.15) put(["none", "red", "none"][Math.floor(x / 4) % 3], x, -46.6 + (r() - 0.5) * 0.3, 0.85 + r() * 0.3);
  for (const [x, z] of [[133.2, -19.5], [133.2, -21.2], [133.1, -25], [133.2, -28.6], [133.3, 3.4], [133.2, 4.8]]) put("pink", x, z, 1.0 + r() * 0.3, 0.15); for (let i = 0; i < 9; i++) put("gold", 118.6 + i * 0.82, 14.3 + (r() - 0.5) * 0.5, 1.1); for (let i = 0; i < 12; i++) put(i % 3 ? "none" : "red", (i < 10 ? 126.2 : 125.2) + (r() - 0.5) * 0.4, i < 10 ? -17 - i * 0.85 : -2.5 - i * 1.7, 0.9 + r() * 0.3);
  for (const [x, z] of [[-76.8, -17.4], [-97.2, -17.4], [-50.3, -15.75], [-61.7, -15.75], [-11.8, -18.2], [-40.2, -18.2], [65.2, -18.2], [50.8, -18.2], [-80.8, -0.1], [-33.8, -0.1], [-14.2, -0.1], [-5.8, -0.1], [6.3, -0.1], [23.3, -0.1], [36.7, -0.1], [91.2, -0.1], [-96.2, 45.4], [-59.7, 46.9], [-48.3, 46.9], [-35.7, 46.9], [-24.3, 46.9], [16.8, 48.4], [27.2, 48.4], [61.2, 48.4], [84.8, 48.4], [95.2, 48.4], [103.3, 48.4], [112.7, 48.4], [-60.7, -46.1], [-43.3, -46.1], [102.7, 28.6], [93.3, 28.6], [-21.2, 48.4], [-9.8, 48.4], [136.4, -48.8], [136.4, -61.2], [-9.3, 29.1], [-18.7, 29.1]]) for (const d of [-0.35, 0.4]) put(["pink", "none", "red", "gold"][Math.floor(Math.abs(x + d * 3)) % 4], x + d, z + (r() - 0.5) * 0.2, 0.7 + r() * 0.3);
  // gardens between the houses
  for (const [x0, z0, x1, z1, n] of [[-64, -48, -44, -47, 8], [-42, -45, -10, -44, 14], [-8.5, -42, -8, -20, 12], [-62, 16, -10, 32, 26], [8, 16, 62, 30, 26], [-108, 16, -78, 30, 16], [-62, 60, -10, 68, 22], [8, 66, 62, 69, 16], [78, 60, 124, 68, 18], [92, -44, 118, -42, 8], [126, 16, 165, 30, 22], [-109, -46, -99, -42, 6], [78, 14, 90, 18, 5], [104, 24, 124, 30, 9]]) for (let i = 0; i < n; i++) { const k = ["none", "none", "pink", "none", "red", "gold"][Math.floor(r() * 6)], x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), q = 0.8 + r() * 0.8; if (!paved(x, z)) put(k, x, z, q); }
  for (const [n, f] of [["red", red], ["pink", pink], ["gold", gold], ["none", null]] as [string, RGB | null][]) P.kind("bush-" + n, [shrub(n.length, pc ? 170 : 54, pc ? 0.38 : 0.54, f, 0.34), shrub(n.length + 1, pc ? 42 : 22, pc ? 0.52 : 0.64, f, 0.3, undefined, undefined, SPRIG.head, false), shrub(n.length + 2, 16, 0.75, f, 0.3, undefined, undefined, SPRIG.head, false)], [pc ? 20 : 12, pc ? 60 : 34], green, B[n], true, bush(n.length + 1, pc ? 60 : 34, pc ? 0.24 : 0.3, f));
  // pots
  const pots = [...POTS, ...TOWN_POTS]; P.kind("pot-palms", [potPalm(1, pc ? 17 : 12, pc ? 34 : 16), potPalm(1, 12, 9)], [pc ? 26 : 13, 90], green, pots.filter((_, i) => i % 3 !== 1).map(([x, z, s], i) => ({ p: [x, WALK_Y + 0.5 * s, z], yaw: i * 1.3, s: s * 1.12 }))); P.kind("big-leaves", [bigLeaves(2, 16), bigLeaves(2, 8)], [pc ? 30 : 15, 90], stiff, pots.filter((_, i) => i % 3 === 1).map(([x, z, s], i) => ({ p: [x, WALK_Y + 0.45 * s, z], yaw: i, s })));
  P.kind("agaves", [agave()], [90], stiff, ([[130.2, 7.0, 0.9], [131.9, 8.2, 1.05], [130.4, 9.6, 0.95], [131.8, 10.6, 0.8], [130.3, 11.8, 1.0], [132.2, 12.0, 0.8], [131.0, 6.6, 0.7]] as V3[]).map(([x, z, s], i) => ({ p: [x, 0.74, z], yaw: i, s })));
  // bougainvillea: over the taxi stand's pergola, up the houses' walls; geraniums in the boxes; cut flowers on the square
  const MAG: RGB = [0.72, 0.035, 0.27], bo = (n: number, s: number, sd: number) => bush(sd, n, s, MAG, 0.88, [0.07, 0.14, 0.03], [1, 1, 1]), C: { p: V3; yaw: number; s: V3 }[] = []; const sp = (p: V3, d: V3, yaw = 0) => C.push({ p: [p[0], p[1] - d[1] * 0.9, p[2]], yaw, s: d });
  sp([126.75, 2.75, 4.3], [0.55, 0.35, 0.75]); sp([126.6, 2.62, 3.1], [0.35, 0.22, 0.7]); sp([126.62, 2.2, 4.5], [0.28, 0.55, 0.3]); sp([127.6, 2.98, 4.6], [0.8, 0.22, 0.35]); sp([126.6, 1.3, 4.62], [0.16, 0.75, 0.16]);
  for (const [x, , z, rot] of CLIMBERS) { const f = (a: number, y: number, o: number, d: V3) => sp([x + Math.cos(rot) * a + Math.sin(rot) * o, y, z - Math.sin(rot) * a + Math.cos(rot) * o], d, rot); f(0, 0.8, 0.12, [0.3, 0.85, 0.2]); f(0.05, 2.2, 0.16, [0.42, 0.9, 0.24]); f(-0.1, 3.4, 0.25, [0.8, 0.55, 0.34]); f(-0.7, 3.7, 0.28, [0.75, 0.42, 0.34]); f(0.35, 4.1, 0.2, [0.55, 0.6, 0.28]); }
  const bg = (n: number, z: number, sd: number, fine: boolean) => shrub(sd, n, z, MAG, 0.8, [0.07, 0.15, 0.03], [0.95, 0.95, 0.95], SPRIG.bract, fine); P.kind("bougainvillea", [bg(pc ? 150 : 56, pc ? 0.5 : 0.68, 3, pc), bg(pc ? 54 : 30, pc ? 0.74 : 0.9, 4, false)], [pc ? 24 : 12, 150], petal, C, true, bo(pc ? 90 : 46, pc ? 0.3 : 0.38, 4)); const G = (c: RGB, i: number) => [shrub(20 + i, pc ? 64 : 30, pc ? 0.42 : 0.56, c, 0.5, [0.07, 0.16, 0.03], [0.9, 0.7, 0.62], SPRIG.head, pc), shrub(24 + i, 18, 0.7, c, 0.5, [0.07, 0.16, 0.03], [0.9, 0.7, 0.62], SPRIG.head, false)];
  ([[0.85, 0.05, 0.08], [0.9, 0.2, 0.42], [0.95, 0.5, 0.05]] as RGB[]).forEach((c, i) => P.kind("boxes" + i, G(c, i), [pc ? 20 : 11, pc ? 80 : 45], petal, BLOOMS.filter((_, j) => j % 3 === i).map(([x, y, z, w, rot]) => ({ p: [x, y - 0.08, z] as V3, yaw: rot, s: [w, 0.32, 0.3] as V3 })), false));
  CUT.forEach((_, i) => P.kind("cut" + i, pc ? [bouquet(i, true), bouquet(i, false)] : [bouquet(i, false)], pc ? [14, 60] : [30], petal, BUCKETS.filter((q) => q[3] === i).map(([x, y, z], j) => ({ p: [x, y - 0.02, z] as V3, yaw: i + j * 1.9, s: 1.05 })), false));
  // tufts of grass on the lawns by the pavements
const tuft = (n: number): Shape => { const s = shape(), q = rng(n), [NX, NY] = SHEET, k = SPRIG.grass, cu = k % NX, cv = NY - 1 - Math.floor(k / NX); for (let i = 0; i < n; i++) { const x = (q() - 0.5) * 1.05, z = (q() - 0.5) * 1.05, a = q() * 6.28, w = 0.13 + q() * 0.06, h = 0.09 + q() * 0.07, lx = (q() - 0.5) * 0.06, lz = (q() - 0.5) * 0.06, c = L([0.1, 0.15, 0.035], 0.75 + q() * 0.6, q() * 0.8), o = s.p.length / 3; for (const t of [0, 1]) for (const e of [-1, 1]) { s.p.push(x + Math.cos(a) * w * e + lx * t, t * h - 0.006, z + Math.sin(a) * w * e + lz * t); s.n.push(0, 1, 0.1); const d = 0.62 + 0.5 * t; s.c.push(c[0] * d, c[1] * d, c[2] * d); s.s.push(t * 0.22); s.t.push((cu + 0.01 + (e * 0.5 + 0.5) * 0.98) / NX, (cv + 0.005 + t * 0.98) / NY); } s.i.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } return s; }, tf: { p: V3; yaw: number; s: number }[] = []; const strew = (x0: number, z0: number, x1: number, z1: number, n: number) => { for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), yaw = r() * 6.28, s = 0.8 + r() * 0.5; if (!paved(x, z) && !onRoad(x, z) && !onRoad(x - 2.2, z)) tf.push({ p: [x, WALK_Y - 0.014, z], yaw, s }); } };
  strew(117.9, 0.8, 125.4, 12, 120); strew(77.6, -21, 101, -16.6, 160); strew(77.4, -46, 81, -17, 120); strew(118, -26, 125.6, -16.6, 60); strew(-65, 15.5, -8, 30, 120); strew(8, 16, 62, 30, 120); strew(-10.4, -47, -7.8, -14, 60); strew(-48, -30, -42, -16.6, 40); strew(92.8, 0.4, 102.6, 14, 70); strew(-62, 45.8, -8, 47.2, 70); strew(8, 45.8, 15, 68, 40); strew(-108, 45.8, -78, 47, 40); strew(-79.6, 0.5, -77.6, 30, 30);
  if (pc) P.kind("tufts", [tuft(46), tuft(16)], [13, 30], green, tf, false);
  return P;
}

/** The forest round the town: every tree is a picture of one of the trees above, taken from eight sides at the start. */
export function makeForest(renderer: THREE.WebGLRenderer, sun: { dir: THREE.Vector3; color: [number, number, number] }, env: THREE.Texture, tier: Tier): THREE.Mesh {
  const T = tier === "pc" ? 256 : 160, A = 8, sorts: [number, number][] = [[0, 4], [1, 2], [2, 4], [1, 0]], rt = new THREE.WebGLRenderTarget(T * A, T * sorts.length, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 4 }), sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-4.6, 4.6, 7.4, -1.8, 0.1, 60), l = new THREE.DirectionalLight(new THREE.Color(...sun.color), 1); l.position.copy(sun.dir).multiplyScalar(20); sc.add(l); sc.environment = env;
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6, envMapIntensity: 0.62 }); m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aCol; varying vec3 vLeaf;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLeaf = aCol.rgb * aCol.rgb * 1.6;"); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vLeaf;").replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= vLeaf;").replace("#include <lights_fragment_begin>", "#include <lights_fragment_begin>\nreflectedLight.directDiffuse += directLight.color * saturate(-dot(geometryNormal, directLight.direction) * .8 + .2) * diffuseColor.rgb * vec3(1.5,1.55,.5) * RECIPROCAL_PI;").replace("#include <opaque_fragment>", "gl_FragColor = vec4(sqrt(clamp(outgoingLight / 1.5, 0., 1.)), 1.);").replace("#include <tonemapping_fragment>", "").replace("#include <colorspace_fragment>", ""); };
  const bark = new THREE.MeshStandardMaterial({ color: "#5a4a38", roughness: 1 }); bark.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <opaque_fragment>", "gl_FragColor = vec4(sqrt(clamp(outgoingLight / 1.5, 0., 1.)), 1.);").replace("#include <tonemapping_fragment>", "").replace("#include <colorspace_fragment>", ""); };
  const old = renderer.getRenderTarget(), en = renderer.shadowMap.enabled, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), ac = renderer.autoClear; renderer.shadowMap.enabled = false; renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.autoClear = false; rt.scissorTest = true;
  sorts.forEach(([v, kind], j) => { const cs = crown(v, kind, 0.7), qr = rng(j + 300); for (let i = 0; i < 15; i++) { const a = i * 2.4, d = 1.2 + (i % 3) * 1.0; cloud(cs, leaf("flat"), qr, [Math.cos(a) * d, 0.5 + qr() * 1.9, Math.sin(a) * d], [1.25, 1.0, 1.25], 120, 0.3, (o, u) => L([0.075, 0.13, 0.03], (0.3 + 0.6 * o) * (0.7 + 0.3 * u) * (0.8 + qr() * 0.6), qr() * 0.35)); } const g = toGeo(cs), o = new THREE.Mesh(g, m), k = new Kit(); for (const b of limbs(rng(40 + v), kind === 1)) k.tube("bark", b.path, (t) => b.r0 + (b.r1 - b.r0) * t, 6); k.pack(256); const w = k.build(() => bark, 256); sc.add(o, w); for (let a = 0; a < A; a++) { const q = (a / A) * Math.PI * 2; cam.position.set(Math.sin(q) * 25, 0, Math.cos(q) * 25); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(true); rt.viewport.set(a * T, j * T, T, T); rt.scissor.set(a * T, j * T, T, T); renderer.setRenderTarget(rt); renderer.render(sc, cam); } sc.remove(o, w); g.dispose(); });
  renderer.setRenderTarget(old); renderer.shadowMap.enabled = en; renderer.setClearColor(cc, ca); renderer.autoClear = ac;
  // where they stand: all round but for the sea, thicker further out
  const r = rng(515), P: number[] = [], add4 = (x: number, z: number, s: number, i: number) => P.push(x, z, s, i % sorts.length); let i = 0; const free = (x: number, z: number) => Math.abs(z - 38) > 11 && Math.abs(z + 39) > 11 && Math.abs(z + 67) > 9 && (x > 0 || (Math.abs(z + 8) > 12 && Math.abs(z + 55) > 10)) && (Math.abs(x) > 11 || z < 90);
  for (let n = 0; n < (tier === "pc" ? 1500 : 800); n++) { const side = n % 3, d = Math.pow(r(), 1.7) * 75; if (side === 0) { const x = -126 - d, z = -60 + r() * 220; if (free(x, z) && !(z > -28 && z < 12 && x > -158)) add4(x, z, 0.95 + r() * 0.75, i++); } else if (side === 1) { const x = 194 + d, z = -60 + r() * 220; if (free(x, z)) add4(x, z, 0.95 + r() * 0.75, i++); } else { const x = -200 + r() * 470, z = 92 + d; if (free(x, z)) add4(x, z, 0.95 + r() * 0.75, i++); } }
  // (low scrub in the meadows and along the roads out of town)
  for (let n = 0; n < (tier === "pc" ? 420 : 200); n++) { const w = n % 3, x = w ? 188 + r() * 60 : -116 - r() * 64, z = -48 + r() * 140; if (free(x, z) && !(w === 0 && z > -30 && z < 14 && r() < 0.72)) add4(x, z, 0.24 + r() * 0.3, i++); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute("aAt", new THREE.InstancedBufferAttribute(new Float32Array(P), 4)); g.instanceCount = P.length / 4;
  const mat = new THREE.ShaderMaterial({ transparent: false, side: THREE.DoubleSide, alphaToCoverage: tier === "pc", uniforms: { t: { value: rt.texture }, fogColor: { value: new THREE.Color(0.56, 0.66, 0.74) }, dens: { value: 0.0031 }, rows: { value: sorts.length } },
    vertexShader: `attribute vec4 aAt; varying vec2 vU; varying float vA, vR, vD, vS; void main(){ vec2 d = cameraPosition.xz - aAt.xy; float a = atan(d.x, d.y); vec2 n = normalize(d), s = vec2(n.y, -n.x); vec3 w = vec3(aAt.x + s.x * position.x * 4.6 * aAt.z, position.y * 9.2 * aAt.z - 1.95 * aAt.z, aAt.y + s.y * position.x * 4.6 * aAt.z); vU = vec2(position.x * .5 + .5, position.y); vA = a / 6.2831853 * 8.; vR = aAt.w; vS = .78 + .3 * fract(aAt.x * 3.7 + aAt.y * 1.9); vec4 m = viewMatrix * vec4(w, 1.); vD = -m.z; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform sampler2D t; uniform vec3 fogColor; uniform float dens, rows; varying vec2 vU; varying float vA, vR, vD, vS; void main(){ float a = mod(floor(vA + .5), 8.); vec2 u = clamp(vU, .006, .994); vec4 c = texture2D(t, vec2((a + u.x) / 8., (floor(vR + .5) + u.y) / rows)); if (c.a < .42) discard; vec3 k = c.rgb / max(c.a, .01); k = k * k * 1.5 * vS * mix(.5, 1., smoothstep(.1, .6, vU.y)); float f = 1. - exp(-dens * dens * vD * vD); gl_FragColor = vec4(mix(k, fogColor, f), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const o = new THREE.Mesh(g, mat); o.frustumCulled = false; o.name = "real-forest"; o.userData.dispose = () => rt.dispose(); return o;
}
/** The plants' shapes for places outside the town (west/ uses them: keep the names if you make them better). */
export type Growth = Shape;
export const GROW = { shape, add, quat, frond, leaf, twigs, cloud, limbs, leafy, crown, palm, potPalm, bigLeaves, agave, bush, shrub };
