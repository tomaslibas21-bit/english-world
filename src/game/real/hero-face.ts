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
/** Single hairs: upright by the nose, lying outwards further on, those from below and those from above meeting in the middle. `painted`: the skin shows the brow already (hero-skin.ts, `pic`), then only a few fine ones stand over it. */
export function brows(H: Strands, body: Body, man: boolean, EY: number, front: number, r: () => number, pc: boolean, painted = false) {
  const T = BROW[man ? "man" : "woman"], at = (a: number, k: 1 | 2) => { const x = a * 1000; let i = 1; while (i < T.length - 1 && x > T[i][0]) i++; const t = Math.min(1, Math.max(0, (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0]))); return (T[i - 1][k] + (T[i][k] - T[i - 1][k]) * t) / 1000; }, mid = (a: number) => at(a, 1), half = (a: number) => at(a, 2), x0 = T[0][0] / 1000, x1 = T[T.length - 1][0] / 1000, n = Math.round((painted ? (man ? 330 : 520) : man ? 1500 : 1250) * (pc ? 1 : 0.42));
  for (const o of roots(body, n, r, ([x, y, z]) => { const a = Math.abs(x), h = half(a); return z > front && a > x0 && a < x1 ? ss(h * 1.05, h * 0.50, Math.abs(y - EY - mid(a))) * (0.35 + 0.65 * ss(x0, x0 + 0.009, a)) * (1 - 0.45 * ss(0.042, 0.058, a)) : 0; })) {
    const s = Math.sign(o.p[0]) || 1, a = Math.abs(o.p[0]), v = (o.p[1] - EY - mid(a)) / Math.max(1e-4, half(a)), out = man ? ss(0.009, 0.021, a) : ss(0.012, 0.030, a), up = mix(man ? 0.86 : 0.80, 0.30 - 0.62 * v * 0.8 - 0.50 * ss(0.036, 0.056, a), out) + (r() - 0.5) * 0.28, dir = unit([s * mix(man ? 0.46 : 0.52, 1, out) + (r() - 0.5) * 0.2, up, 0]), dn = dir[0] * o.n[0] + dir[1] * o.n[1] + dir[2] * o.n[2], t = unit([dir[0] - o.n[0] * dn, dir[1] - o.n[1] * dn, dir[2] - o.n[2] * dn]), l = (man ? 0.0074 * (1 - 0.40 * ss(0.021, 0.010, a)) * (1 - 0.22 * Math.max(0, v)) : 0.0064 * (1 - 0.42 * ss(0.022, 0.012, a))) * (0.62 + 0.50 * r()) * (1 - (man ? 0.32 : 0.46) * ss(0.036, 0.054, a)), line: N3[] = [];
    for (let i = 0; i <= 3; i++) { const u = i / 3; line.push([0, 1, 2].map((c) => o.p[c] + t[c] * l * u + o.n[c] * (0.0002 + 0.0008 * Math.sin(u * 2.3)) + (c === 1 ? -0.0012 * u * u * out : 0)) as N3); }
    const g = (painted ? (man ? 0.0120 : 0.0085 + 0.0040 * ss(0.040, 0.054, a)) : man ? 0.0105 : 0.036) * (0.7 + 0.7 * r()); H.add(o, line, (painted ? (man ? 0.000049 : 0.000057 - 0.000017 * ss(0.038, 0.054, a)) : man ? 0.00012 : 0.00009) * (pc ? 1 : 1.28), [g * 1.45, g, g * (painted ? 0.82 : 0.70)]);
  }
}
/** Lashes along the lid's edge, given as strips beside the left eye; `up`: the upper ones, longer, bent up and fanned to the corner. */
export function lashes(H: Strands, body: Body, strip: Float32Array, eye: N3, up: boolean, man: boolean, r: () => number, pc: boolean) {
  // the strip's row next to the eyeball, ordered from the nose outwards, is the edge of the lid
  const m = strip.length / 3, near: { x: number; j: number; d: number }[] = [], P = body.p, pick: number[] = []; for (let j = 0; j < body.s.n; j++) if (Math.abs(P[j * 3] - eye[0]) < 0.03 && Math.abs(P[j * 3 + 1] - eye[1]) < 0.022 && P[j * 3 + 2] > eye[2]) pick.push(j);
  const to = (x: number, y: number, z: number, n = 3) => { const L: [number, number][] = []; for (const j of pick) { const d = (P[j * 3] - x) ** 2 + (P[j * 3 + 1] - y) ** 2 + (P[j * 3 + 2] - z) ** 2; if (L.length < n || d < L[n - 1][0]) { L.push([d, j]); L.sort((a, b) => a[0] - b[0]); if (L.length > n) L.pop(); } } return L; };
  // (the same point beside the other eye: looked for among those near it, and once for each)
  const there: number[] = [], twins = new Map<number, number>(); for (let j = 0; j < body.s.n; j++) if (P[j * 3] <= 0 && Math.abs(P[j * 3] + eye[0]) < 0.036 && Math.abs(P[j * 3 + 1] - eye[1]) < 0.028 && P[j * 3 + 2] > eye[2] - 0.006) there.push(j);
  const twin = (j: number) => { let b = twins.get(j); if (b !== undefined) return b; b = j; let e = 1e9; for (const z of there) { const f = (P[z * 3] + P[j * 3]) ** 2 + (P[z * 3 + 1] - P[j * 3 + 1]) ** 2 + (P[z * 3 + 2] - P[j * 3 + 2]) ** 2; if (f < e) { e = f; b = z; } } twins.set(j, b); return b; };
  for (let i = 0; i < m; i++) near.push({ x: strip[i * 3], j: i, d: Math.hypot(strip[i * 3] - eye[0], strip[i * 3 + 1] - eye[1], strip[i * 3 + 2] - eye[2]) });
  const x0 = Math.min(...near.map((q) => q.x)), x1 = Math.max(...near.map((q) => q.x)), edge: V3[] = []; for (let k = 0; k <= 12; k++) { const x = mix(x0, x1, k / 12), c = near.filter((q) => Math.abs(q.x - x) < (x1 - x0) / 14).sort((a, b) => a.d - b.d)[0]; if (c) edge.push(V(strip[c.j * 3], strip[c.j * 3 + 1], strip[c.j * 3 + 2])); } if (edge.length < 4) return;
  const curve = new THREE.CatmullRomCurve3(edge, false, "centripetal"), n = Math.round((up ? (man ? 130 : 200) : man ? 34 : 50) * (pc ? 1 : 0.5)), long = up ? (man ? 0.0054 : 0.0070) : man ? 0.0024 : 0.0030, groups = up ? 34 : 16, lean = Array.from({ length: groups + 1 }, () => (r() - 0.5) * 0.5);
  for (const s of [1, -1]) for (let i = 0; i < n; i++) {
    const u = Math.min(1, Math.max(0, (i + 0.5 + (r() - 0.5) * 0.9) / n)), q = curve.getPoint(u), L = to(q.x, q.y, q.z), w = L.map(([d]) => 1 / (Math.sqrt(d) + 2e-4)), W = w.reduce((a, b) => a + b, 0), mirror = s < 0, idx = mirror ? L.map(([, j]) => twin(j)) : L.map(([, j]) => j), root: Root = { p: [q.x * s, q.y, q.z], n: unit([(q.x - eye[0]) * s * 0.6, up ? 0.5 : -0.4, 1]), i: idx as N3, b: w.map((v) => v / W) as N3 };
    const t = u * 2 - 1, l = long * (0.72 + 0.38 * r()) * (1 - 0.38 * ss(-0.35, -1, t)) * (up ? 1 + 0.16 * ss(0.1, 0.8, t) : 1), gr = Math.round(u * groups), to_ = (gr / groups - u) * (x1 - x0) / l, d = unit([s * (t * 0.55 + 0.10 + to_ * 0.75 + lean[gr] * 0.30 + (r() - 0.5) * 0.10), up ? (man ? -0.16 : -0.12) : -0.42, 1]), bend = up ? (man ? 0.42 : 0.62) + 0.30 * ss(0.35, 0.95, t) : -0.25, line: N3[] = [];
    for (let j = 0; j <= 4; j++) { const v = j / 4; line.push([root.p[0] + d[0] * l * v, root.p[1] + d[1] * l * v + bend * l * v * v * 0.62, root.p[2] + d[2] * l * (v - 0.22 * v * v)]); }
    const g = 0.006; H.add(root, line, (up ? (man ? 0.000085 : 0.000085) : 0.00005) * (pc ? 1 : 1.8), [g * 1.3, g, g * 0.8]);
  }
}

/** Lashes along the lids' edges as they are drawn (`rim`: the body's points along them, from the nose outwards), each eye by itself: small groups whose tips lean together, longer outside, bent up; the lower ones short and few. */
export function lidLashes(H: Strands, body: Body, rim: Record<"l" | "r", { up: number[]; low: number[] }>, eye: Record<"l" | "r", { c: N3 }>, man: boolean, r: () => number, pc: boolean) {
  const P = body.p, at = (i: number) => V(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
  for (const sd of ["l", "r"] as const) for (const up of [true, false]) {
    // (the skin round this eye: a lash never runs into the fold that hangs over it)
    const near: number[] = []; { const c = eye[sd].c; for (let i = 0; i < body.s.n; i++) if (Math.abs(P[i * 3] - c[0]) < 0.024 && Math.abs(P[i * 3 + 1] - c[1]) < 0.016 && P[i * 3 + 2] > c[2]) near.push(i); }
    /** how far outside the skin a place is (m, below 0: inside) and which way out is there */
    const depth = (p: N3): [number, number] => { let b = -1, e = 1e9; for (const i of near) { const d = (P[i * 3] - p[0]) ** 2 + (P[i * 3 + 1] - p[1]) ** 2 + (P[i * 3 + 2] - p[2]) ** 2; if (d < e) { e = d; b = i; } } if (b < 0 || e > 25e-6) return [1, -1]; const N = body.n; return [(p[0] - P[b * 3]) * N[b * 3] + (p[1] - P[b * 3 + 1]) * N[b * 3 + 1] + (p[2] - P[b * 3 + 2]) * N[b * 3 + 2], b]; };
    const L = up ? rim[sd].up : rim[sd].low, s = sd === "l" ? 1 : -1, c = V(...eye[sd].c), Q = L.map(at), len = [0]; for (let i = 1; i < Q.length; i++) len.push(len[i - 1] + Q[i].distanceTo(Q[i - 1])); const all = len[len.length - 1], groups = up ? (man ? 34 : 42) : man ? 15 : 20, each = Math.max(1, Math.round((up ? (man ? 3.4 : 3.8) : 2.4) * (pc ? 1 : 0.6)));
    for (let g = 0; g < groups; g++) {
      const ug = (g + 0.5 + (r() - 0.5) * 0.7) / groups, u0 = up ? 0.10 + 0.90 * ug : 0.24 + 0.72 * ug, lean = (r() - 0.5) * 0.50, lg = 0.74 + 0.42 * r();
      for (let e = 0; e < each; e++) {
        const off = ((e + 0.5) / each - 0.5) * (up ? 1.15 : 0.9) / groups + (r() - 0.5) * 0.4 / groups, u = Math.min(0.995, Math.max(0.02, u0 + off)), d = u * all; let k = 1; while (k < len.length - 1 && len[k] < d) k++; const t = (d - len[k - 1]) / Math.max(1e-6, len[k] - len[k - 1]), q = Q[k - 1].clone().lerp(Q[k], t), out = q.clone().sub(c).normalize(), w = u * 2 - 1;
        q.addScaledVector(out, up ? 0.0003 : 0.0002); q.y += up ? 0.00045 : -0.0007; const wild = (r() - 0.5) * (r() < 0.25 ? 0.7 : 0.22), l = (up ? (man ? 0.0045 : 0.0052) * mix(0.50, 1.06, ss(0.04, 0.72, u)) * (1 - 0.48 * ss(0.80, 1, u)) : (man ? 0.0021 : 0.0026) * mix(0.62, 1.05, u)) * lg * (0.74 + 0.40 * r()), sweep = up ? mix(-0.42, 1.00, ss(0.06, 0.98, u)) : mix(-0.30, 0.95, ss(0.1, 1, u)), fan = sweep + lean * 0.8 - (off * all) / l * 0.7 + wild, dir = V(s * fan + out.x * 0.30, up ? -0.05 - 0.10 * ss(0.7, 1, u) : -0.60, 1).normalize(), bend = (up ? (man ? 0.58 : 0.80) + 0.10 * ss(0.3, 0.8, u) - 0.16 * ss(0.85, 1, u) : 0.16) * (0.80 + 0.4 * r()), side = up ? s * mix(-0.05, 0.22, u) : s * 0.10, line: N3[] = [];
        // (where the fold hangs low a lash bends less and stays under it; the few that still would run into the skin are left out)
        let free = !up; for (const k of up ? [1, 0.6, 0.25, -0.1] : [1]) { line.length = 0; let least = 1; for (let j = 0; j <= 4; j++) { const v = j / 4, p: N3 = [q.x + dir.x * l * v + side * l * v * v, q.y + dir.y * l * v + bend * k * l * v * v * 0.66, q.z + dir.z * l * (v - 0.26 * v * v)]; if (up && j) { const [d, at_] = depth(p); if (j > 1) least = Math.min(least, d); if (d < 0.0004 && d > -0.0006) for (let z = 0; z < 3; z++) p[z] += body.n[at_ * 3 + z] * (0.0004 - d); } line.push(p); } if (least > -0.0006) { free = true; break; } } if (!free) continue;
        const b = (up ? 0.008 : 0.014) * (1.2 - .45 * wild); H.add({ p: [q.x, q.y, q.z], n: unit([out.x, up ? 0.5 : -0.4, 1]), i: [L[k - 1], L[k], L[k]], b: [1 - t, t, 0] }, line, (up ? 0.000057 : 0.00004) * (man ? .75 : 1) * (pc ? 1 : 1.4) * (1 - 0.30 * Math.abs(off) * groups), [b * 1.3, b, b * 0.85]);
      }
    }
  }
}

// ---------------------------------------------------------------- his hair: hero-crop.ts
export { EDGE, edgeAt, growShort } from "./hero-crop";
