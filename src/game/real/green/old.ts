// The plants' first shapes and their leaves' look, kept for the places outside the town that are built with them (west/,
// grotto/). New ones are better made with trees.ts, shrubs.ts and herd.ts (see tools/real/status/plants.md).
import * as THREE from "three";
import { SHEET, SPRIG } from "../foliage";
import { rng, type RGB, type V3 } from "../kit";
import { WIND_GLSL } from "../light";
import { looseMaterial, type Tier } from "../materials";

type R = () => number;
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
/** The same bush with real twigs: `f` which picture its flowers have. */
function shrub(seed: number, n: number, size: number, flower: RGB | null, share = 0.16, green: RGB = [0.07, 0.15, 0.03], rad: V3 = [0.72, 0.5, 0.6], f: number = SPRIG.head, fine = true): Shape { const s = shape(), r = rng(seed + 90); twigs(s, r, [0, rad[1] * 0.9, 0], rad, n, size, (o, u) => { const sh = (0.34 + 0.66 * o) * (0.8 + 0.25 * u); return flower && o > 0.55 && r() < share ? [[flower[0] * sh * 1.25, flower[1] * sh * (1 + r() * 0.5), flower[2] * sh * 1.25], f] : [L(green, sh * (0.85 + r() * 0.55), r() * 0.3), SPRIG.small]; }, fine, 0.5, 0.95); return s; }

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
/** The plants' shapes for places outside the town (west/ uses them: keep the names if you make them better). */
export type Growth = Shape;
export const GROW = { shape, add, quat, frond, leaf, twigs, cloud, limbs, leafy, crown, palm, potPalm, bigLeaves, agave, bush, shrub };
