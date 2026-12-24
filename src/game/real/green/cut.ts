// Cut flowers in a bucket (in metres, from its rim): stems, leaves and open blossoms, each kind built petal by petal.
import * as THREE from "three";
import { rng, type RGB } from "../kit";
import { shape, type Shape } from "./shape";

export const CUT: { c: RGB; tip: RGB; heart: RGB; rings: [number, number, number, number][]; r: number; n: number }[] = [ // rings: petals, tilt (0 shut, 1.57 flat), length, width
  { c: [0.62, 0.02, 0.05], tip: [0.95, 0.1, 0.14], heart: [0.4, 0.01, 0.03], rings: [[3, 0.25, 0.8, 0.95], [5, 0.62, 0.95, 0.95], [6, 1.0, 1.05, 0.95]], r: 0.034, n: 15 }, // roses
  { c: [0.95, 0.42, 0.02], tip: [1.05, 0.72, 0.05], heart: [0.05, 0.022, 0.012], rings: [[13, 1.38, 1, 0.36], [13, 1.2, 0.92, 0.34]], r: 0.068, n: 9 }, // sunflowers
  { c: [0.75, 0.8, 0.42], tip: [1.0, 0.97, 0.9], heart: [0.75, 0.35, 0.03], rings: [[3, 1.0, 1, 0.5], [3, 1.12, 1.05, 0.62]], r: 0.066, n: 11 }, // white lilies
  { c: [0.75, 0.06, 0.34], tip: [1.0, 0.3, 0.6], heart: [0.7, 0.42, 0.05], rings: [[14, 1.42, 1, 0.3], [12, 1.15, 0.72, 0.28]], r: 0.046, n: 14 }, // pink gerberas
  { c: [0.85, 0.2, 0.0], tip: [1.05, 0.46, 0.02], heart: [0.8, 0.22, 0.0], rings: [[7, 0.3, 0.6, 0.6], [9, 0.75, 0.8, 0.6], [11, 1.15, 0.95, 0.6], [11, 1.6, 0.95, 0.6]], r: 0.036, n: 17 }, // cempasúchil
  { c: [0.3, 0.09, 0.55], tip: [0.62, 0.34, 0.95], heart: [0.8, 0.7, 0.3], rings: [[5, 1.25, 1, 0.8]], r: 0.02, n: 46 }, // violet asters, many and small
];
const UP = new THREE.Vector3(0, 1, 0);
/** a small green leaf, `z` long */
function leaf(s: Shape, p: [number, number, number], [yaw, pitch, roll]: [number, number, number], z: number, c: RGB, fine: boolean) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, "YXZ")), v = new THREE.Vector3(), o = s.p.length / 3, rows = fine ? [[0, 0.03, 0], [0.45, 0.32, 0.05], [1, 0, -0.03]] : [[0, 0.03, 0], [0.5, 0.3, 0.05], [1, 0, 0]];
  for (const [l, w, y] of rows) for (const e of [-1, 1]) { v.set(e * w, y + 0.05, l).multiplyScalar(z).applyQuaternion(q); s.p.push(v.x + p[0], v.y + p[1], v.z + p[2]); v.set(e * 0.25, 0.95, 0.05).applyQuaternion(q); s.n.push(v.x, v.y, v.z); s.c.push(...c); s.o.push(0.7); s.s.push(0, 0.012, 0.3, 0.35); s.t.push(0, 0); }
  for (let j = 0; j < 2; j++) { const a = o + j * 2; s.i.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
}
export function bouquet(kind: number, fine: boolean): Shape {
  const s = shape(), K = CUT[kind], r = rng(300 + kind * 17), v = (p: THREE.Vector3, n: THREE.Vector3, c: RGB, k = 1) => { s.p.push(p.x, p.y, p.z); s.n.push(n.x, n.y, n.z); s.c.push(c[0] * k, c[1] * k, c[2] * k); s.o.push(0.55 + 0.45 * Math.min(1, Math.max(0, n.y))); s.s.push(0, 0.012, 0.3, 0.25); s.t.push(0, 0); return s.p.length / 3 - 1; }, A = new THREE.Vector3(), B = new THREE.Vector3(), q = new THREE.Quaternion(), GR: RGB = [0.08, 0.17, 0.035];
  for (let i = 0; i < K.n; i++) {
    const a = i * 2.39996 + r() * 0.4, w = Math.sqrt((i + 0.4) / K.n), top = new THREE.Vector3(Math.cos(a) * w * 0.17, 0.17 + 0.15 * (1 - w * w) + r() * 0.07, Math.sin(a) * w * 0.17), low = new THREE.Vector3(top.x * 0.35, -0.04, top.z * 0.35), ax = new THREE.Vector3(Math.cos(a) * (0.25 + w * 0.75), 1.05 - w * 0.45, Math.sin(a) * (0.25 + w * 0.75)).normalize(), R = K.r * (0.85 + r() * 0.3), k0 = 0.75 + 0.35 * w;
    for (const [dx, dz] of fine ? [[1, 0], [0, 1]] : [[1, 0]]) { const e = 0.0028, n = new THREE.Vector3(dz, 0.2, dx), a0 = v(A.set(low.x - dx * e, low.y, low.z - dz * e), n, GR, 0.5), a1 = v(A.set(low.x + dx * e, low.y, low.z + dz * e), n, GR, 0.5), b0 = v(A.set(top.x - dx * e, top.y, top.z - dz * e), n, GR), b1 = v(A.set(top.x + dx * e, top.y, top.z + dz * e), n, GR); s.i.push(a0, a1, b0, b0, a1, b1); }
    if (kind !== 5 || i % 3 === 0) for (let l = 0; l < (fine ? 2 : 1); l++) { const t = 0.35 + r() * 0.4; leaf(s, [low.x + (top.x - low.x) * t, low.y + (top.y - low.y) * t, low.z + (top.z - low.z) * t], [-a + 1.57 + (l ? 2.2 : 0) + r(), -0.5 - r() * 0.4, 0], 0.075 + r() * 0.04, GR.map((v) => v * (0.7 + r() * 0.6)) as RGB, fine); }
    q.setFromUnitVectors(UP, ax); const spin = r() * 6.28, pt = (az: number, th: number, d: number, side: number): THREE.Vector3 => new THREE.Vector3(Math.cos(az) * Math.sin(th) * d - Math.sin(az) * side, Math.cos(th) * d, Math.sin(az) * Math.sin(th) * d + Math.cos(az) * side).applyQuaternion(q).add(top);
    if (!fine) { const m = kind === 5 ? 5 : 7, c0 = v(top, ax, K.heart, 1.2); const e: number[] = []; for (let j = 0; j < m; j++) e.push(v(pt(spin + (j / m) * 6.283, 1.25, R, 0), ax, j % 2 ? K.tip : K.c, k0)); for (let j = 0; j < m; j++) s.i.push(c0, e[(j + 1) % m], e[j]); continue; }
    K.rings.forEach(([m, th, len, wd], g) => { for (let j = 0; j < m; j++) { const az = spin + g * 0.5 + (j / m) * 6.283 + (r() - 0.5) * 0.12, l = len * R * (0.92 + r() * 0.16), W = wd * R * 0.5, n0 = new THREE.Vector3(-Math.cos(az) * Math.cos(th), Math.sin(th), -Math.sin(az) * Math.cos(th)).applyQuaternion(q), b = v(pt(az, th * 0.8, l * 0.12, 0), n0, K.c, 0.55), c = v(pt(az, th * 0.92, l * 0.6, 0), n0, K.c, k0), t = v(pt(az, th * 1.12 + 0.06, l, 0), n0, K.tip, k0), e0 = v(pt(az, th * 0.9, l * 0.58, -W), B.copy(n0).addScaledVector(A.set(-Math.sin(az), 0, Math.cos(az)).applyQuaternion(q), 0.35).normalize(), K.tip, k0 * 0.9), e1 = v(pt(az, th * 0.9, l * 0.58, W), B.copy(n0).addScaledVector(A.set(-Math.sin(az), 0, Math.cos(az)).applyQuaternion(q), -0.35).normalize(), K.tip, k0 * 0.9); s.i.push(b, e0, c, b, c, e1, e0, t, c, c, t, e1); } });
    if (kind !== 0) { const m = 6, H = R * (kind === 1 ? 0.42 : kind === 3 ? 0.24 : 0.16), c0 = v(B.copy(top).addScaledVector(ax, R * 0.16), ax, K.heart, 1.3), e: number[] = []; for (let j = 0; j < m; j++) e.push(v(pt((j / m) * 6.283, 1.45, H, 0).addScaledVector(ax, R * 0.09), ax, K.heart)); for (let j = 0; j < m; j++) s.i.push(c0, e[(j + 1) % m], e[j]); }
  }
  return s;
}
