// The land beyond the town and the roads that go on over it, with kerbs, pavements and lines: their shapes. No page needed: they are made
// beside it (shapes.ts); the land's picture and what both are drawn with: surface.ts.
import * as THREE from "three";
import type { Tier } from "../materials";
import { APRON, H, IN, OUT, ROADS, RUNWAY, along, away, rise, shoreAt, type P2 } from "./plan";

const span = (a: number, b: number, step: number) => { const n = Math.max(1, Math.round((b - a) / step)); return Array.from({ length: n }, (_, i) => a + ((b - a) * i) / n); };
/** The land's shape: three sheets round the town (east and west of it down to the water, and all that lies south), whose edges share their points. */
export function landShape(tier: Tier): THREE.BufferGeometry {
  const f = tier === "pc" ? 1 : 1.55, X = [...span(OUT.x0, -340, 26 * f), ...span(-340, IN.x0, 12 * f), ...span(IN.x0, -110, 13 * f), ...span(-110, 110, 8 * f), ...span(110, IN.x1, 14 * f), ...span(IN.x1, 340, 11 * f), ...span(340, OUT.x1, 24 * f), OUT.x1], P: number[] = [], N: number[] = [], I: number[] = [];
  const sheet = (xs: number[], zs: (x: number) => number[]) => { const o = P.length / 3, m = zs(xs[0]).length; for (const x of xs) for (const z of zs(x)) { const y = H(x, z), e = 1.5; P.push(x, y, z); const n = [H(x - e, z) - H(x + e, z), 2 * e, H(x, z - e) - H(x, z + e)], l = Math.hypot(...n); N.push(n[0] / l, n[1] / l, n[2] / l); } for (let i = 1; i < xs.length; i++) for (let j = 1; j < m; j++) { const a = o + (i - 1) * m + j - 1, b = a + m; if (Math.max(P[a * 3 + 1], P[b * 3 + 1], P[(a + 1) * 3 + 1], P[(b + 1) * 3 + 1]) < -1.7) continue; I.push(a, a + 1, b, b, a + 1, b + 1); } };
  const side = (x: number) => { const s = shoreAt(x), n = Math.round(15 / f), z = s + 36; return [s - 26, s - 12, s - 5, s - 1.5, s + 1.5, s + 5, s + 11, s + 18, s + 26, ...Array.from({ length: n + 1 }, (_, i) => z + ((IN.z1 - z) * i) / n)]; };
  sheet(X.filter((x) => x <= IN.x0), side); sheet(X.filter((x) => x >= IN.x1), side); const S = [...span(IN.z1, 300, 9 * f), ...span(300, 420, 13 * f), ...span(420, OUT.z1, 28 * f), OUT.z1]; sheet(X, () => S);
  sheet([-190, -166.8, -143.6], () => [33.4, 38, 42.6]);
  // (and a floor under the town and the ground west of it, in case nothing else lies there)
  { const o = P.length / 3; for (const x of [IN.x0, IN.x1]) for (const z of [-68, IN.z1]) { P.push(x, -0.14, z); N.push(0, 1, 0); } I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}

export function roadShape(tier: Tier): THREE.BufferGeometry {
  const pc = tier === "pc", P: number[] = [], C: number[] = [], N: number[] = [], K: number[] = [], I: number[] = [], quad = (a: number[], b: number[], c: number[], d: number[], k: number, t: number[]) => { const n = P.length / 3, u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - b[0], d[1] - b[1], d[2] - b[2]], q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...q) || 1; for (const p of [a, b, c, d]) { P.push(...p); N.push(q[0] / l, q[1] / l, q[2] / l); C.push(...t); K.push(k); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  const lines = ROADS.map((r) => ({ r, p: along(r.p, 3) })), inRoad = (x: number, z: number, not: unknown, m = 0) => lines.some((q) => q.r !== not && q.p.some((a) => Math.hypot(a.x - x, a.z - z) < 1.8 + q.r.w / 2 + m && Math.abs((x - a.x) * -a.dz + (z - a.z) * a.dx) < q.r.w / 2 + m && Math.abs((x - a.x) * a.dx + (z - a.z) * a.dz) < 1.6));
  const Y: number[] = [0.78, 0.5, 0.09], WH: number[] = [0.86, 0.85, 0.81]; let i = 0;
  for (const r of ROADS) {
    const e = 0.004 * i++, A = along(r.p, pc ? 3 : 5), h = r.w / 2, pt = (a: (typeof A)[0], o: number, y = 0): number[] => { const x = a.x - a.dz * o, z = a.z + a.dx * o; return [x, rise(x, z) + y + e, z]; };
    for (let j = 1; j < A.length; j++) {
      const a = A[j - 1], b = A[j], far = away(a.x, a.z); if (r.earth) continue; const cols = far > 160 ? [-h, h] : [-h, -h * 0.33, h * 0.33, h]; for (let c = 1; c < cols.length; c++) quad(pt(a, cols[c]), pt(b, cols[c]), pt(b, cols[c - 1]), pt(a, cols[c - 1]), 0, [0.98, 0.97, 0.96]);
      // Road beds are stepped in 4 mm increments. A stripe at 12 mm coincided with the third crossing road.
      if (r.dash && j % 2 && far < 260) quad(pt(a, 0.07, 0.018), pt(b, 0.07, 0.018), pt(b, -0.07, 0.018), pt(a, -0.07, 0.018), 2, Y); if (r.id === "carretera") for (const s of [-1, 1]) quad(pt(a, s * (h - 0.35) + 0.06, 0.012), pt(b, s * (h - 0.35) + 0.06, 0.012), pt(b, s * (h - 0.35) - 0.06, 0.012), pt(a, s * (h - 0.35) - 0.06, 0.012), 2, WH);
      if (r.walk && !(a.x < IN.x1 && a.z > 70 && a.z < 82)) for (const s of [1, -1]) { const m = (q: typeof a, o: number) => [q.x - q.dz * o * s, q.z + q.dx * o * s], ma = m(a, h + 0.5), mb = m(b, h + 0.5); if (inRoad(ma[0], ma[1], r, 0.3) || inRoad(mb[0], mb[1], r, 0.3)) continue; const near = inRoad(...(m(a, h + 0.5) as P2), r, 3.4) || inRoad(...(m(b, h + 0.5) as P2), r, 3.4), t = near && far < 120 ? [0.98, 0.6, 0.06] : [1.02, 1, 0.96], K0 = (q: typeof a, o: number, y: number) => pt(q, s * o, y), w = h + r.walk, f = (p: number[], q: number[], u: number[], v: number[], k: number, c: number[]) => (s > 0 ? quad(p, q, u, v, k, c) : quad(q, p, v, u, k, c));
        f(K0(b, h, 0), K0(a, h, 0), K0(a, h + 0.02, 0.132), K0(b, h + 0.02, 0.132), 1, t); f(K0(b, h + 0.02, 0.132), K0(a, h + 0.02, 0.132), K0(a, h + 0.16, 0.134), K0(b, h + 0.16, 0.134), 1, t); f(K0(b, h + 0.16, 0.133), K0(a, h + 0.16, 0.133), K0(a, w, 0.133), K0(b, w, 0.133), 1, [0.97, 0.95, 0.92]); f(K0(b, w, 0.133), K0(a, w, 0.133), K0(a, w + 0.03, -0.1), K0(b, w + 0.03, -0.1), 1, [0.8, 0.77, 0.72]); }
    } }
  // the runway's paint: its number, the stripes at its end, the middle line, lamps
  { const y = 0.13, bar = (x: number, z: number, w: number, d: number, c = WH) => quad([x, y, z + d], [x + w, y, z + d], [x + w, y, z], [x, y, z], 2, c); for (let k = 0; k < 8; k++) bar(RUNWAY[0] + 5, RUNWAY[1] + 1.6 + k * 2.75, 24, 1.5); for (let x = RUNWAY[0] + 62; x < 700; x += 42) bar(x, -5.25, 26, 0.6); for (const z of [RUNWAY[1] + 0.8, RUNWAY[3] - 1.2]) bar(RUNWAY[0], z, 480, 0.5); for (const z of [RUNWAY[1] + 5, RUNWAY[3] - 8]) bar(RUNWAY[0] + 92, z, 36, 3); bar(APRON[2] - 30, -5.2, RUNWAY[0] - APRON[2] + 44, 0.25, Y); for (const z of [-15.5, 12]) { bar(APRON[0] + 14, z, 30, 0.22, Y); bar(APRON[2] - 14, Math.min(z, -5), 0.22, Math.abs(z + 5), Y); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("aC", new THREE.Float32BufferAttribute(C, 3)); g.setAttribute("aK", new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); return g;
}
