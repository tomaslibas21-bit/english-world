// What grows on a main character's face and, for him, on his head: brows and lashes of single hairs that move with the lids and the
// forehead, and a short cut that is brushed over to one side, longer on top, close and even at the sides and in the neck.
import * as THREE from "three";
import { Dome, fineMaterial, lockMaterial } from "./hero-hair";
import { BROW } from "./hero-skin";
import { Strands, roots, type Body, type PersonLook, type Root } from "./person";

type N3 = [number, number, number]; type V3 = THREE.Vector3;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t, unit = (v: number[]): N3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

const va = V();
// ---------------------------------------------------------------- brows
/** Single hairs: upright by the nose, lying outwards further on, those from below and those from above meeting in the middle. */
export function brows(H: Strands, body: Body, man: boolean, EY: number, front: number, r: () => number, pc: boolean) {
  const T = BROW[man ? "man" : "woman"], at = (a: number, k: 1 | 2) => { const x = a * 1000; let i = 1; while (i < T.length - 1 && x > T[i][0]) i++; const t = Math.min(1, Math.max(0, (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0]))); return (T[i - 1][k] + (T[i][k] - T[i - 1][k]) * t) / 1000; }, mid = (a: number) => at(a, 1), half = (a: number) => at(a, 2), x0 = T[0][0] / 1000, x1 = T[T.length - 1][0] / 1000, n = Math.round((man ? 1500 : 1250) * (pc ? 1 : 0.42));
  for (const o of roots(body, n, r, ([x, y, z]) => { const a = Math.abs(x), h = half(a); return z > front && a > x0 && a < x1 ? ss(h * 1.05, h * 0.50, Math.abs(y - EY - mid(a))) * (0.35 + 0.65 * ss(x0, x0 + 0.009, a)) * (1 - 0.45 * ss(0.042, 0.058, a)) : 0; })) {
    const s = Math.sign(o.p[0]) || 1, a = Math.abs(o.p[0]), v = (o.p[1] - EY - mid(a)) / Math.max(1e-4, half(a)), out = ss(0.012, 0.030, a), up = mix(1.0, 0.30 - 0.62 * v * 0.8 - 0.50 * ss(0.036, 0.056, a), out) + (r() - 0.5) * 0.28, dir = unit([s * mix(0.30, 1, out) + (r() - 0.5) * 0.2, up, 0]), dn = dir[0] * o.n[0] + dir[1] * o.n[1] + dir[2] * o.n[2], t = unit([dir[0] - o.n[0] * dn, dir[1] - o.n[1] * dn, dir[2] - o.n[2] * dn]), l = (man ? 0.0086 : 0.0068) * (0.62 + 0.50 * r()) * (1 - 0.32 * ss(0.036, 0.056, a)), line: N3[] = [];
    for (let i = 0; i <= 3; i++) { const u = i / 3; line.push([0, 1, 2].map((c) => o.p[c] + t[c] * l * u + o.n[c] * (0.0002 + 0.0008 * Math.sin(u * 2.3)) + (c === 1 ? -0.0012 * u * u * out : 0)) as N3); }
    const g = (man ? 0.0105 : 0.036) * (0.7 + 0.7 * r()); H.add(o, line, (man ? 0.00012 : 0.00009) * (pc ? 1 : 1.7), [g * 1.45, g, g * 0.70]);
  }
}
/** Lashes along the lid's edge, given as strips beside the left eye; `up`: the upper ones, longer, bent up and fanned to the corner. */
export function lashes(H: Strands, body: Body, strip: Float32Array, eye: N3, up: boolean, man: boolean, r: () => number, pc: boolean) {
  // the strip's row next to the eyeball, ordered from the nose outwards, is the edge of the lid
  const m = strip.length / 3, near: { x: number; j: number; d: number }[] = [], P = body.p, pick: number[] = []; for (let j = 0; j < body.s.n; j++) if (Math.abs(P[j * 3] - eye[0]) < 0.03 && Math.abs(P[j * 3 + 1] - eye[1]) < 0.022 && P[j * 3 + 2] > eye[2]) pick.push(j);
  const to = (x: number, y: number, z: number, n = 3) => { const L: [number, number][] = []; for (const j of pick) { const d = (P[j * 3] - x) ** 2 + (P[j * 3 + 1] - y) ** 2 + (P[j * 3 + 2] - z) ** 2; if (L.length < n || d < L[n - 1][0]) { L.push([d, j]); L.sort((a, b) => a[0] - b[0]); if (L.length > n) L.pop(); } } return L; };
  for (let i = 0; i < m; i++) near.push({ x: strip[i * 3], j: i, d: Math.hypot(strip[i * 3] - eye[0], strip[i * 3 + 1] - eye[1], strip[i * 3 + 2] - eye[2]) });
  const x0 = Math.min(...near.map((q) => q.x)), x1 = Math.max(...near.map((q) => q.x)), edge: V3[] = []; for (let k = 0; k <= 12; k++) { const x = mix(x0, x1, k / 12), c = near.filter((q) => Math.abs(q.x - x) < (x1 - x0) / 14).sort((a, b) => a.d - b.d)[0]; if (c) edge.push(V(strip[c.j * 3], strip[c.j * 3 + 1], strip[c.j * 3 + 2])); } if (edge.length < 4) return;
  const curve = new THREE.CatmullRomCurve3(edge, false, "centripetal"), n = Math.round((up ? (man ? 130 : 200) : man ? 34 : 50) * (pc ? 1 : 0.5)), long = up ? (man ? 0.0054 : 0.0070) : man ? 0.0024 : 0.0030, groups = up ? 34 : 16, lean = Array.from({ length: groups + 1 }, () => (r() - 0.5) * 0.5);
  for (const s of [1, -1]) for (let i = 0; i < n; i++) {
    const u = Math.min(1, Math.max(0, (i + 0.5 + (r() - 0.5) * 0.9) / n)), q = curve.getPoint(u), L = to(q.x, q.y, q.z), w = L.map(([d]) => 1 / (Math.sqrt(d) + 2e-4)), W = w.reduce((a, b) => a + b, 0), mirror = s < 0, idx = mirror ? L.map(([, j]) => { let b = j, e = 1e9; for (let z = 0; z < body.s.n; z++) { if (P[z * 3] > 0) continue; const f = (P[z * 3] + P[j * 3]) ** 2 + (P[z * 3 + 1] - P[j * 3 + 1]) ** 2 + (P[z * 3 + 2] - P[j * 3 + 2]) ** 2; if (f < e) { e = f; b = z; } } return b; }) : L.map(([, j]) => j), root: Root = { p: [q.x * s, q.y, q.z], n: unit([(q.x - eye[0]) * s * 0.6, up ? 0.5 : -0.4, 1]), i: idx as N3, b: w.map((v) => v / W) as N3 };
    const t = u * 2 - 1, l = long * (0.72 + 0.38 * r()) * (1 - 0.38 * ss(-0.35, -1, t)) * (up ? 1 + 0.16 * ss(0.1, 0.8, t) : 1), gr = Math.round(u * groups), to_ = (gr / groups - u) * (x1 - x0) / l, d = unit([s * (t * 0.55 + 0.10 + to_ * 0.75 + lean[gr] * 0.30 + (r() - 0.5) * 0.10), up ? (man ? -0.16 : -0.12) : -0.42, 1]), bend = up ? (man ? 0.42 : 0.62) + 0.30 * ss(0.35, 0.95, t) : -0.25, line: N3[] = [];
    for (let j = 0; j <= 4; j++) { const v = j / 4; line.push([root.p[0] + d[0] * l * v, root.p[1] + d[1] * l * v + bend * l * v * v * 0.62, root.p[2] + d[2] * l * (v - 0.22 * v * v)]); }
    const g = 0.006; H.add(root, line, (up ? (man ? 0.000085 : 0.000085) : 0.00005) * (pc ? 1 : 1.8), [g * 1.3, g, g * 0.8]);
  }
}

// ---------------------------------------------------------------- his hair: hero-crop.ts
export { EDGE, edgeAt, shortHair } from "./hero-crop";
