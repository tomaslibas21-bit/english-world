// Her shirt is worn open: the collar lies flat on the shoulders and shows the neck. (As it was sewn and draped it stood up on both sides
// of the neck.) Done once when she is made: every point near the neck goes outwards and down, then to its place over the skin that is
// there, lower things lower; the bones it follows are those of the skin it lies on now.
// (All of it can stop every few milliseconds, turns.ts: she is made while somebody fills in the title page.)
import * as THREE from "three";
import type { Body } from "./person";

const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
const C = 0.040, key = (x: number, y: number, z: number) => (Math.floor(x / C) + 512) * 1048576 + (Math.floor(y / C) + 512) * 1024 + Math.floor(z / C) + 512;
/** how far out the shirt's front goes, by height (m) */
const OUT: [number, number][] = [[1.16, 0], [1.26, 0.003], [1.33, 0.009], [1.40, 0.022], [1.45, 0.036], [1.52, 0.038]];
const out = (y: number) => { let i = 1; while (i < OUT.length - 1 && y > OUT[i][0]) i++; const [a, b] = [OUT[i - 1], OUT[i]]; return mix(a[1], b[1], Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0])))); };

/** Light from round about was worked out with the collar up: what lies free now (`g`'s points for which `use` is true, with nothing of `cover` over them) gets it again. */
export function* uncover(g: THREE.BufferGeometry, use: (i: number) => boolean, cover: number[], least = 0.86): Generator<void, void> {
  const p = g.getAttribute("position"), n = g.getAttribute("normal"), O = g.getAttribute("aO"), Q = 0.02, at = (x: number, y: number, z: number) => (Math.floor(x / Q) + 512) * 1048576 + (Math.floor(y / Q) + 512) * 1024 + Math.floor(z / Q) + 512, net = new Map<number, number[]>(); if (!O) return; for (let i = 0; i < cover.length; i += 3) { if (i % 6000 === 0) yield; const k = at(cover[i], cover[i + 1], cover[i + 2]), l = net.get(k); if (l) l.push(i); else net.set(k, [i]); }
  for (let i = 0; i < p.count; i++) { if (i % 500 === 0) yield; if (O.getX(i) >= least || !use(i)) continue; const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = n.getX(i), b = n.getY(i), c = n.getZ(i); let m = 1; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (let w = -1; w <= 1; w++) for (const j of net.get(at(x + u * Q, y + v * Q, z + w * Q)) ?? []) { const dx = cover[j] - x, dy = cover[j + 1] - y, dz = cover[j + 2] - z, up = dx * a + dy * b + dz * c; if (up < -0.004 || up > 0.032) continue; m = Math.min(m, Math.hypot(dx - a * up, dy - b * up, dz - c * up)); } const k = ss(0.003, 0.013, m), o = Math.max(O.getX(i), 0.45); O.setX(i, mix(o, Math.max(o, least), k)); }
}

export class OpenNeck {
  private net = new Map<number, number[]>();
  /** the skin of neck, shoulders and chest: one point for every 9 mm is enough */
  constructor(private body: Body) { const { p, s } = body, had = new Set<number>(), q = 0.009; for (let i = 0; i < s.n; i++) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; if (y < 1.08 || y > 1.56 || Math.abs(x) > 0.24) continue; const f = (Math.floor(x / q) + 512) * 1048576 + (Math.floor(y / q) + 512) * 1024 + Math.floor(z / q) + 512; if (had.has(f)) continue; had.add(f); const k = key(x, y, z), l = this.net.get(k); if (l) l.push(i); else this.net.set(k, [i]); } }
  private near = new Int32Array(4000); private far = new Float64Array(4000); private c = [0, 0, 0]; private n = [0, 0, 0]; /** 1 near the skin, 0 before the search for it ends (4 cm): what stands off further is left where it is, and nothing jumps from one point to the next */ private close = 0;
  /** how far a place is from the skin, which way out is there (`n`); 9 if there is none about. `w`: takes the bones of the skin there */
  over(x: number, y: number, z: number, w?: Float32Array): number {
    const { p, n, w: W, k } = this.body, L = this.near, D = this.far; let m = 1, u = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const l = this.net.get(key(x + a * C, y + b * C, z + c * C)); if (l) for (let j = 0; j < l.length; j++) { const i = l[j], e = p[i * 3] - x, f = p[i * 3 + 1] - y, g = p[i * 3 + 2] - z, d = e * e + f * f + g * g; if (d < m) m = d; L[u] = i; D[u++] = d; } } this.close = ss(0.0395, 0.031, Math.sqrt(m)); if (!this.close) return 9;
    const h = 0.010 + 0.35 * Math.sqrt(m), P = this.c, N = this.n; const h2 = 2 * h * h, end = m + h2 * 4; let s = 0; P.fill(0); N.fill(0); w?.fill(0); for (let v = 0; v < u; v++) { if (D[v] > end) continue; const i = L[v], e = Math.exp((m - D[v]) / h2); s += e; for (let c = 0; c < 3; c++) { P[c] += p[i * 3 + c] * e; N[c] += n[i * 3 + c] * e; } if (w) for (let j = 0; j < k; j++) w[j] += W[i * k + j] * e; } if (w) for (let j = 0; j < k; j++) w[j] /= s;
    const l = Math.hypot(N[0], N[1], N[2]) || 1; for (let c = 0; c < 3; c++) { P[c] /= s; N[c] /= l; } return (x - P[0]) * N[0] + (y - P[1]) * N[1] + (z - P[2]) * N[2];
  }
  /** A fine chain laid round the neck: a ring of points that keep their distances, sink and lie on the skin wherever they touch it. */
  *chain(P: [number, number, number][], long: number, times: number): Generator<void, [number, number, number][]> {
    const n = P.length, l = long / n; for (let t = 0; t < times; t++) { yield; for (const p of P) p[1] -= 0.0009; for (let z = 0; z < 4; z++) for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], x = b[0] - a[0], y = b[1] - a[1], q = b[2] - a[2], d = Math.hypot(x, y, q) || 1e-6, k = ((d - l) / d) * (d > l ? 0.5 : 0.10); a[0] += x * k; a[1] += y * k; a[2] += q * k; b[0] -= x * k; b[1] -= y * k; b[2] -= q * k; } for (const p of P) { const d = this.over(p[0], p[1], p[2]); if (d < 0.0022) for (let c = 0; c < 3; c++) p[c] += this.n[c] * (0.0022 - d); } }
    return P;
  }
  /** `strap`: the straps of the top under it, which only go outwards, under the shirt */
  *lay(g: THREE.BufferGeometry, strap = false): Generator<void, THREE.BufferGeometry> {
    const q = g.getAttribute("position"), N = g.getAttribute("normal"), I = g.getAttribute("skinIndex"), S = g.getAttribute("skinWeight"), X = g.index!.array, m = q.count, k = this.body.k, one = new Map<number, number>(), same = new Int32Array(m), first: number[] = []; for (let i = 0; i < m; i++) { const f = (Math.round(q.getX(i) * 2e4) + 8192) * 1073741824 + Math.round(q.getY(i) * 2e4) * 16384 + Math.round(q.getZ(i) * 2e4) + 8192; let v = one.get(f); if (v === undefined) { v = first.length; one.set(f, v); first.push(i); } same[i] = v; }
    // (which way the cloth looks, before and after: every point's own direction turns along with it)
    const facing = () => { const A = new Float32Array(first.length * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); for (let i = 0; i < X.length; i += 3) { a.fromBufferAttribute(q, X[i]); b.fromBufferAttribute(q, X[i + 1]).sub(a); c.fromBufferAttribute(q, X[i + 2]).sub(a); b.cross(c); for (let j = 0; j < 3; j++) { const v = same[X[i + j]] * 3; A[v] += b.x; A[v + 1] += b.y; A[v + 2] += b.z; } } return A; };
    yield; const before = facing(), to = new Float32Array(first.length * 3), how = new Float32Array(first.length), bones: (Float32Array | null)[] = first.map(() => null), w = new Float32Array(k);
    for (let v = 0; v < first.length; v++) { if (v % 50 === 0) yield; const i = first[v];
      const x = q.getX(i), y = q.getY(i), z = q.getZ(i), ax = Math.abs(x), dx = strap ? 0.021 * ss(1.275, 1.350, y) * ss(0.03, 0.05, ax) * ss(-0.030, 0.015, z) : out(y) * ss(0.012, 0.045, ax) * ss(0.205, 0.075, ax) * mix(0.30, 1, ss(-0.075, -0.005, z)); to[v * 3] = x; to[v * 3 + 1] = y; to[v * 3 + 2] = z; if (dx < 0.0004) continue;
      const d0 = this.over(x, y, z), c0 = this.close, flat = strap ? 0 : ss(1.36, 1.425, y) * ss(-0.075, -0.020, z), nx = x + Math.sign(x) * dx, ny = y - (strap ? 0.35 : 0.72) * dx * ss(1.35, 1.43, y); let p = [nx, ny, z];
      for (let t = 0; t < 2; t++) { const d1 = this.over(p[0], p[1], p[2], t ? w : undefined); if (d1 > 1) break; const k_ = this.close * Math.max(c0, flat), want = mix(d1, mix(d0 > 1 ? d1 : d0, 0.0058 + Math.max(0, Math.min(d0, 0.04) - 0.003) * 0.42, flat), k_); p = p.map((a, c) => a + this.n[c] * (want - d1)); if (t) { how[v] = Math.min(1, dx / 0.028) * k_; bones[v] = w.slice(); } }
      to.set(p, v * 3);
    }
    for (let i = 0; i < m; i++) { if (i % 500 === 0) yield; const v = same[i]; q.setXYZ(i, to[v * 3], to[v * 3 + 1], to[v * 3 + 2]); const b = bones[v]; if (!b) continue; const t = how[v]; for (let j = 0; j < k; j++) w[j] = b[j] * t; for (let j = 0; j < 4; j++) w[I.getComponent(i, j)] += S.getComponent(i, j) * (1 - t); let s = 0; const at = [0, 0, 0, 0], as = [0, 0, 0, 0]; for (let c = 0; c < 4; c++) { let m = 0, o = 0; for (let j = 0; j < k; j++) if (w[j] > m) { m = w[j]; o = j; } at[c] = o; as[c] = m; s += m; w[o] = 0; } for (let c = 0; c < 4; c++) { I.setComponent(i, c, at[c]); S.setComponent(i, c, as[c] / (s || 1)); } }
    yield; const after = facing(), u = new THREE.Vector3(), e = new THREE.Vector3(), r = new THREE.Quaternion(); for (let i = 0; i < m; i++) { if (i % 2000 === 0) yield; const v = same[i] * 3; u.set(before[v], before[v + 1], before[v + 2]); e.set(after[v], after[v + 1], after[v + 2]); if (u.lengthSq() < 1e-18 || e.lengthSq() < 1e-18) continue; r.setFromUnitVectors(u.normalize(), e.normalize()); u.fromBufferAttribute(N, i).applyQuaternion(r); N.setXYZ(i, u.x, u.y, u.z); }
    q.needsUpdate = N.needsUpdate = true; return g;
  }
}
