// His hair: short, a little tousled, swept to his right from a parting on his left, longer in front than behind, tapered round the
// ears and in the neck. It hangs together in small locks that run out into points, as clean hair does by itself; which way it grows
// everywhere, how long it is and how high it stands are numbers read off pictures (heights over the eyes).
import * as THREE from "three";
import { together } from "./cast/coarse";
import { FibreBuffer } from "./hero-fibre";
import { type HairLook, Dome, fineMaterial, lockMaterial, singleMaterial } from "./hero-hair";
import type { Body } from "./person";

type N3 = [number, number, number]; type V3 = THREE.Vector3;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const table = (T: [number, number][], x: number) => { let i = 1; while (i < T.length - 1 && x > T[i][0]) i++; const [a, b] = [T[i - 1], T[i]]; return mix(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1)); };

/** where it begins, above or below the eyes (m), going round from the forehead (0) to the neck (3.14) */
export const EDGE: [number, number][] = [[0, 0.0690], [0.07, 0.0694], [0.17, 0.0716], [0.32, 0.0732], [0.47, 0.0738], [0.56, 0.0726], [0.63, 0.0698], [0.69, 0.0655], [0.76, 0.0585], [0.82, 0.0490], [0.865, 0.0395], [0.91, 0.0312], [0.965, 0.0235], [1.00, 0.0110], [1.018, -0.0030], [1.036, -0.0165], [1.060, -0.0238], [1.10, -0.0256], [1.150, -0.0252], [1.185, -0.0175], [1.225, -0.0045], [1.28, 0.0040], [1.38, 0.0100], [1.52, 0.0150], [1.66, 0.0150], [1.76, 0.0095], [1.83, -0.0030], [1.90, -0.0180], [2.02, -0.0380], [2.20, -0.0600], [2.42, -0.0765], [2.62, -0.0842], [2.85, -0.0880], [3.15, -0.0885]];
export const edgeAt = (f: number) => table(EDGE, f) + 0.0011 * Math.sin(f * 11.3 + 2) + 0.0012 * Math.sin(f * 27.1 + 0.4) + 0.0009 * Math.sin(f * 58.7);
/** how long it is at the sides and behind, by height over the eyes (mm, mm) */
const LONG: [number, number][] = [[-78, 9], [-55, 16], [-20, 25], [10, 29], [40, 33], [70, 40], [95, 50]];
const a_ = V(), b_ = V(), no = V();
/** soft noise over places (m), -1 to 1: neighbouring locks go the same way */
const drift = (p: V3, size: number, z: number) => { const x = p.x / size, y = p.y / size, q = p.z / size; return (Math.sin(x * 2.1 + y * 1.3 + z) + Math.sin(y * 2.3 - q * 1.7 + z * 2.3) + Math.sin(q * 2.0 + x * 1.1 + z * 3.1) + 0.6 * Math.sin(x * 4.1 - q * 3.7 + z * 1.7)) / 3.0; };

/** All at once (behind the curtain), or a bit at a time (`growShort`): it is a tenth of a second and more. */
export function shortHair(...a: Parameters<typeof growShort>) {
  a[1] = { ...a[1], cut: "crop" };
  const g = growShort(...a);
  for (;;) { const s = g.next(); if (s.done) return s.value; }
}
export function* growShort(body: Body, L: HairLook, hc: N3, EY: number, head: number, r: () => number, /** below 0: what belongs to an ear */ mark?: Float32Array, neck = head - 1): Generator<void, { g: THREE.BufferGeometry; m: THREE.Material; name: string }[]> {
  const pc = L.tier === "pc", C = V(...hc), P = body.p, k = body.k, dome = new Dome(C, P, (i) => body.w[i * k + head] + body.w[i * k + neck] > 0.9 && !(mark && mark[i] < -0.15) && Math.abs(P[i * 3]) < 0.0755 && P[i * 3 + 1] > EY - (P[i * 3 + 2] < C.z - 0.01 ? 0.108 : 0.078), body.s.f), PART = 0.047;
  const NA = 40, NE = 30, share = (() => { const s = new Float32Array(NA * NE), c = new Float32Array(NA * NE); for (let i = 0; i < body.s.n; i++) { const h = body.w[i * k + head], x = P[i * 3] - C.x, y = P[i * 3 + 1] - C.y, z = P[i * 3 + 2] - C.z; if (h + body.w[i * k + neck] < 0.9 || Math.abs(x) > 0.0755 || y < -0.15) continue; const j = Math.round((Math.asin(y / Math.hypot(x, y, z)) / Math.PI + 0.5) * (NE - 1)) * NA + (Math.round((Math.atan2(x, z) / 6.283185 + 1) * NA) % NA); s[j] += h; c[j]++; } for (let j = 0; j < s.length; j++) s[j] = c[j] ? s[j] / c[j] : 1; return s; })();
  /** how much of a hair that grows there goes with the head (the rest with the neck) */
  const ofHead = (p: V3) => { const x = p.x - C.x, y = p.y - C.y, z = p.z - C.z; return y > -0.06 ? 1 : share[clamp(Math.round((Math.asin(y / Math.hypot(x, y, z)) / Math.PI + 0.5) * (NE - 1)), 0, NE - 1) * NA + (Math.round((Math.atan2(x, z) / 6.283185 + 1) * NA) % NA)]; };
  const on = (d: V3) => {
    const radius = d.length() || 1;
    return d.multiplyScalar(dome.at(d.x, d.y, d.z, radius) / radius).add(C);
  };
  const crown = on(V(0.020, 0.056, -0.058));
  const inside = (p: V3) => p.y - EY - edgeAt(Math.abs(Math.atan2(p.x - C.x, p.z - C.z)));
  const ear = (p: V3) => p.z > C.z - 0.022 && p.z < C.z + 0.022 && Math.abs(p.x) > 0.055 && p.y < EY + 0.006;
  /** which way it is brushed there (along the scalp), how high it stands, how long it is, and how much it belongs to the hair on top */
  const at = (p: V3, n: V3) => {
    const x = (p.x - C.x) * 1000, y = (p.y - EY) * 1000, z = (p.z - C.z) * 1000, top = Math.max(ss(66, 92, y), ss(48, 70, z) * ss(52, 64, y)), right = ss(PART * 1000 + 13, PART * 1000 - 13, x), front = ss(-20, 72, z), back = ss(-28, -62, z), low = ss(24, 6, y) * ss(-8, 14, z), s = x < 0 ? -1 : 1;
    // on top forward and over to his right; left of the parting out and down; at the sides down and back; behind down, in the neck a little to the middle
    const over = ss(2, -46, x), d = V(mix(0.85, -mix(mix(0.40, 0.95, ss(-40, 40, z)), 0.42, over * ss(-10, 40, z)), right), mix(-0.35, mix(-0.10, -0.30, over), right), mix(-0.30, mix(mix(0.95, 0.10, ss(-40, 46, z)), -0.80, over * ss(-25, 45, z)), right)), q = a_.set(-s * 0.16 * ss(-8, -55, y) * back, -1, -mix(mix(0.85, 0.14, low), 0.10, back)); d.z -= 1.3 * right * (1 - right); d.lerp(q, 1 - top);
    const lid = ss(38, 22, y) * ss(6, 15, y) * ss(-26, -16, z) * ss(29, 17, z); if (lid > 0) { d.normalize(); d.lerp(a_.set(0, -0.16, -1), lid * 0.9); }
    const near = ss(0.052, 0.016, p.distanceTo(crown)); if (near > 0) { b_.subVectors(p, crown); b_.addScaledVector(n, -b_.dot(n)); if (b_.lengthSq() > 1e-8) d.normalize().lerp(b_.normalize(), near * 0.9); }
    d.addScaledVector(n, -d.dot(n)).normalize();
    const side = table(LONG, y) * mix(1, 0.62, ss(33, 15, y) * ss(-18, -2, z) * ss(0.050, 0.062, Math.abs(p.x))), long = mix(side, mix(mix(40, 46, front), mix(49, 69, front) * mix(1, 0.66, ss(-20, -55, x)), right), top) / 1000, tall = mix(mix(4.5, s < 0 ? 8.6 : 7.4, ss(-10, 62, y)) * mix(1, 0.32, low), mix(mix(12, 17, ss(-50, 10, z)), 18.6, front) * mix(0.44, 1, right), top) / 1000;
    return { d, long, tall, top, front, right, /** hair along the forehead: it rises first and only then goes over to the side */ rise: top * right * ss(36, 62, z) };
  };
  const scalp = (lo: number): V3 => {
    const point = V();
    for (let g = 0; g < 400; g++) {
      const a = r() * 6.283, z = 1 - r() * 1.93, q = Math.sqrt(Math.max(0, 1 - z * z));
      on(point.set(Math.sin(a) * q, z, Math.cos(a) * q));
      if (inside(point) > lo && !ear(point)) return point;
    }
    return point.set(0, C.y + .1, C.z);
  };
  /** one lock's line: it leaves the skin steeply where it stands high, bends over the way it is brushed, and its end comes down again */
  const lay = (p0: V3, seg: number, o: { long: number; tall: number; turn: number; curl: number }) => {
    const n = V(), p = p0.clone(), dir = V(); let distance = dome.out(p, n); const q0 = at(p, n), ph = 2.6 * drift(p0, 0.024, 17) + 0.8 * r(), am = mix(0.10, 0.30, q0.top), len = q0.long * o.long, tall = q0.tall * o.tall, st = len / seg, line = [p.clone()], N = [n.clone()], up = V(-0.30 * ss(0.01, -0.05, p.x) - 0.05, 0, -1); const first = (n: V3, d: V3, u: number) => { if (q0.rise > 0) { b_.copy(up).addScaledVector(n, -up.dot(n)).normalize(); d.lerp(b_, q0.rise * (1 - ss(0.12, 0.62, u))).normalize(); } return d; }; dir.copy(first(n, q0.d, 0)).applyAxisAngle(n, o.turn).multiplyScalar(mix(0.75, 0.42, q0.top * q0.front)).addScaledVector(n, mix(0.44, 0.81, q0.top * mix(0.4, 1, q0.right))).normalize();
    for (let i = 1; i <= seg; i++) { const u = i / seg, h = distance, w = at(p, n), want = tall * ss(0, 0.42, u) * (1 - (pc ? 0.42 : 0.80) * ss(0.45, 1, u)) + 0.0012, t = first(n, w.d, u).applyAxisAngle(n, o.turn * (1 - 0.4 * u) + o.curl * u * u + am * Math.cos(ph + (u * len) / 0.0058)).addScaledVector(n, clamp((want - h) / 0.011, -1.1, 1.3)); dir.lerp(t.normalize(), pc ? mix(0.30, 0.42, u) : 1 - (1 - mix(0.30, 0.42, u)) ** (10 / seg)).normalize(); /* (phones take fewer steps: each bends more, or their hair would stand up in spikes) */ p.addScaledVector(dir, st); const d = dome.out(p, no); if (d < 0.0010) p.addScaledVector(no, 0.0010 - d); line.push(p.clone()); N.push(no.clone());
      // The next step starts at the end of this one. Its normal and
      // distance are still valid unless contact moved the point.
      if (i < seg) {
        if (d < .001) distance = dome.out(p, n);
        else { distance = d; n.copy(no); }
      }
    }
    return { line, N, len, ...{ top: q0.top, front: q0.front, right: q0.right } };
  };
  // ---- locks: slender ones, even over the head; neighbours go more or less the same way, and stand higher and lower in groups
  interface Lock { q: V3; line: V3[]; N: V3[]; len: number; top: number; R: number; shade: number; h: number }
  const SEG = pc ? 10 : 6, locks: Lock[] = [], cells = new Map<number, V3[]>(), CE = 0.009, cell = (x: number, y: number, z: number) => (Math.floor(x / CE) + 512) * 1048576 + (Math.floor(y / CE) + 512) * 1024 + Math.floor(z / CE) + 512;
  // A candidate only wins when *all* its neighbours are farther away
  // than the current best. Skip the remaining cells as soon as it loses.
  const nearest = (p: V3, best: number) => {
    let d = 9;
    const centre = cell(p.x, p.y, p.z);
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
      const group = cells.get(centre + x*1048576 + y*1024 + z);
      if (!group) continue;
      for (let i = 0; i < group.length; i++) {
        d = Math.min(d, group[i].distanceToSquared(p));
        if (d <= best) return d;
      }
    }
    return d;
  };
  for (let i = 0, n = pc ? 980 : 834; i < n; i++) { if (i % 40 === 39) yield; let best: V3 | null = null, bd = -1; const rim = i % 4 === 0; for (let j = 0; j < 9; j++) { let p = scalp(0.0015); for (let g = 0; rim && g < 60 && (p.z < C.z + 0.012 || inside(p) > 0.011); g++) p = scalp(0.0015); const d = nearest(p, bd); if (d > bd) { bd = d; best = p; } } if (best) { const c = cell(best.x, best.y, best.z), l = cells.get(c); if (l) l.push(best); else cells.set(c, [best]); const w = (0.45 + 0.55 * ss(0.02, 0.07, best.y - EY)) * (pc ? 1 : 0.6), l2 = lay(best, pc ? SEG : best.y > EY + 0.055 ? 9 : 5, { long: 0.90 + 0.14 * drift(best, 0.016, 1) + 0.24 * (r() - 0.4), tall: (pc ? 1.0 : .875) + 0.24 * drift(best, 0.017, 4) + 0.24 * (r() - 0.5), turn: (0.42 * drift(best, 0.021, 7) + 0.34 * (r() - 0.5)) * w, curl: (0.75 * drift(best, 0.019, 11) + 0.7 * (r() - 0.5)) * w }); locks.push({ q: best, line: l2.line, N: l2.N, len: l2.len, top: l2.top, R: mix(0.0048, 0.0066, l2.top), shade: pc ? 0.94 + 0.26 * drift(best, 0.012, 13) + 0.34 * (r() - 0.5) : 0.957 + 0.21 * drift(best, 0.012, 13) + 0.25 * (r() - 0.5), h: ofHead(best) }); } }
  for (const [a, turn, long] of pc ? [[-0.42, -1.5, 0.52], [-0.24, -1.9, 0.44], [-0.05, -1.3, 0.50], [0.17, -1.1, 0.46], [-0.52, -2.0, 0.40], [0.40, 1.2, 0.42]] : []) { const e = Math.asin(0.40), q = on(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e))); for (let g = 0; g < 60 && inside(q) < 0.0035; g++) q.copy(on(q.clone().sub(C).add(a_.set(0, 0.001, 0)))); const l = lay(q, SEG, { long, tall: 0.42, turn, curl: turn > 0 ? 0.9 : -0.6 }); locks.push({ q, line: l.line, N: l.N, len: l.len, top: l.top, R: 0.0034, shade: 0.95, h: 1 }); }
  const dark: N3 = [0.0100, 0.0070, 0.0064], light: N3 = [0.040, 0.0268, 0.0222], tint = (u: number, k0: number, g: number): N3 => { const t = ss(0.15, 1, u) * k0; return [0, 1, 2].map((i) => mix(dark[i], light[i], t) * g) as N3; };
  const at_ = (l: V3[], u: number, o: V3) => { const x = clamp(u, 0, 1) * (l.length - 1), i = Math.min(l.length - 2, Math.floor(x)), f = x - i, a = l[Math.max(0, i - 1)], b = l[i], c = l[i + 1], d = l[Math.min(l.length - 1, i + 2)], h = (p: number, q: number, s: number, e: number) => 0.5 * (2 * q + (s - p) * f + (2 * p - 5 * q + 4 * s - e) * f * f + (3 * q - p - 3 * s + e) * f * f * f); return o.set(h(a.x, b.x, c.x, d.x), h(a.y, b.y, c.y, d.y), h(a.z, b.z, c.z, d.z)); };
  interface Line { p: V3[]; n: V3[]; u: number[]; a: number[] }
  /** a hair or strip of a lock: from its own root to the lock's middle, with which it runs out into a point; `deep`: 0 on top, 1 underneath */
  const strand = (c: Lock, root: V3, seg: number, deep: number, long: number, gather: number): Line => { const o: Line = { p: [], n: [], u: [], a: [] }, off = root.clone().sub(c.q); for (let i = 0; i <= seg; i++) { const u = i / seg, p = at_(c.line, u * long, V()), n = c.N[Math.min(c.N.length - 1, Math.round(u * long * (c.N.length - 1)))], f = 1 - gather * ss(0.04, 0.95, u); p.addScaledVector(off, f).addScaledVector(n, -deep * 0.0055 * ss(0, 0.35, u)); const d = dome.out(p, no, i ? .0009 : Infinity); if (i === 0) p.addScaledVector(no, 0.0002 - d); else if (d < 0.0009) p.addScaledVector(no, 0.0009 - d); o.p.push(p); o.n.push(n.clone().addScaledVector(off, 120 * f).normalize()); o.u.push(u); o.a.push(mix(1, 0.55, deep) * mix(0.62, 1, ss(0, 0.40, u))); } return o; };
  const S = new FibreBuffer(pc ? 280000 : 2500), F = new FibreBuffer(pc ? 140000 : 7500);
  const bonesAtRoot = [head,neck,0,0], weights = [1,0,0,0];
  let count = 0, bind = 1;
  const hair = (l: Line, width: number, g: number, k0: number, S0 = S, loose = false) => { const m = l.p.length;
    S0.begin(m,(count++ * .61803398875)%1);
    weights[0] = bind; weights[1] = 1-bind;
    for (let j = 0; j < m; j++) { const t = a_.subVectors(l.p[Math.min(m - 1, j + 1)], l.p[Math.max(0, j - 1)]).normalize(), u = l.u[j], w = width * (1 - 0.72 * ss(0.5, 1, u)), c = tint(u, k0, g); S0.point(l.p[j],l.n[j],t,w,c,u,loose ? -width : width,l.a[j],bonesAtRoot,weights);
    }
  };
  const K = { P: [] as number[], N: [] as number[], T: [] as number[], U: [] as number[], C: [] as number[], X: [] as number[], B: [] as number[] }, card = (l: Line, wide: number, g: number, col: number) => { const b = K.P.length / 3, m = l.p.length, /* (phones: every strip catches the light at another place, or their gloss would lie in rows, like that of scales) */ tilt = pc ? 0 : 0.17 * (((b * 0.0927) % 1) - 0.5); for (let j = 0; j < m; j++) { const t = V().subVectors(l.p[Math.min(m - 1, j + 1)], l.p[Math.max(0, j - 1)]).normalize(), n = l.n[j], e = V().crossVectors(t, n).normalize(), u = l.u[j], c = tint(pc ? u : 0.38 + 0.47 * u, 0.5, g); for (const s of [-1, 1]) { let w = (wide / 2) * (0.34 + 0.66 * ss(0, 0.25, u)) * (1 - (pc ? 0.72 : 0.74) * ss(pc ? 0.45 : 0.30, 1, u)); for (let z = 0; z < 5 && inside(b_.copy(l.p[j]).addScaledVector(e, w * s)) < 0.004 && l.p[j].z > C.z; z++) w *= 0.6; K.P.push(l.p[j].x + e.x * w * s - n.x * w * 0.3, l.p[j].y + e.y * w * s - n.y * w * 0.3, l.p[j].z + e.z * w * s - n.z * w * 0.3); K.N.push(n.x + e.x * 0.4 * s, n.y + e.y * 0.4 * s, n.z + e.z * 0.4 * s); if (tilt) t.addScaledVector(n, tilt).normalize(); K.T.push(t.x, t.y, t.z, u); if (tilt) t.addScaledVector(n, -tilt); K.U.push((col + (s + 1) / 2) / 4, 0.06 + 0.94 * u); K.C.push(...c, pc ? l.a[j] : mix(0.53, 1, l.a[j])); K.B.push(bind); } if (j) { const v = b + j * 2; K.X.push(v - 2, v - 1, v, v - 1, v + 1, v); } }
    /* (phones: all steps, half and a third of them for further off) */ if (!pc) far.forEach((X, z) => { const k = Math.max(1, Math.ceil((m - 1) / (z + 1))); for (let j = 0; j < k; j++) { const v = b + Math.round((j * (m - 1)) / k) * 2, w = b + Math.round(((j + 1) * (m - 1)) / k) * 2; X.push(v, v + 1, w, v + 1, w + 1, w); } }); }, far: number[][] = [[], [], []];
  const about = (q: V3, d: number) => { const a = r() * 6.283, h = d * Math.sqrt(r()); return on(q.clone().add(a_.set(Math.cos(a) * h, Math.sin(a) * h * 0.6, Math.sin(a) * h)).sub(C)); };
  // (phones: strips begin ragged, and at the crown all of them run outwards, so that its skin would show: a few lie across it as a whorl)
  if (!pc) { const n0 = V(), e1 = V(1, 0, 0), e2 = V(); dome.out(crown, n0); e1.addScaledVector(n0, -e1.dot(n0)).normalize(); e2.crossVectors(n0, e1); for (let i = 0; i < 11; i++) { const a = i * 2.4 + 0.4 * r(), l: Line = { p: [], n: [], u: [], a: [] }, off = 0.0015 + 0.0050 * (i / 11); for (let j = 0; j <= 4; j++) { const u = j / 4, s = mix(-0.013, 0.026, u), w = off + 7 * s * s, x = Math.cos(a) * s - Math.sin(a) * w, y = Math.sin(a) * s + Math.cos(a) * w, n = V(), q = on(crown.clone().addScaledVector(e1, x).addScaledVector(e2, y).sub(C)); dome.out(q, n); l.p.push(q.addScaledVector(n, 0.0025 + 0.0045 * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.1)))); l.n.push(n); l.u.push(u); l.a.push(mix(0.62, 1, ss(0, 0.5, u))); } bind = 1; card(l, 0.0105, 0.84 + 0.12 * r(), i % 4); } }
  yield; for (const [i, c] of locks.entries()) {
    if (i % 40 === 39) yield;
    bind = c.h; if (c.len > 0.018 && inside(c.q) > (pc || c.q.z > C.z - 0.02 ? 0.011 : 0.019) + .014*ss(.025,.002,c.q.y-EY)*ss(.012,.030,c.q.z-C.z)) card(strand(c, c.q, pc ? SEG : c.len > 0.045 ? 5 : c.len > 0.028 ? 4 : 3, pc ? 0.75 : .68 - .36 * c.top + .24 * ((i * .618) % 1), pc ? 0.90 : 1.025, 0), c.R * (pc ? 1.42 : 1.35), (pc ? 0.80 : 0.86) * c.shade, i % 4);
    const m = pc ? 13 : i % 5 ? 0 : 1; for (let j = 0; j < m; j++) { const q = about(c.q, c.R * 1.25); if (inside(q) < -0.001 || ear(q)) continue; const deep = r() * r() * (pc ? .9 : .53), own = r() < 0.16; hair(strand(c, q, pc ? (c.len > 0.042 ? 15 : 8) : c.len > 0.042 ? 9 : 5, deep, (pc ? .8 : .76) + 0.24 * r(), own ? 0.3 : 0.62 + 0.30 * r()), (pc ? 0.000155 : 0.00019) * (0.8 + 0.4 * r()), c.shade * (own ? 0.7 + 0.7 * r() : 0.86 + 0.28 * r()), mix(1, 0.4, deep)); }
  }
  yield; // loose ones over the top, and short fine ones at all edges, which thin out into the skin
  for (let i = 0; i < (pc ? 420 : 24); i++) { const q = scalp(0.004), n = V(); dome.out(q, n); bind = ofHead(q); const l = lay(q, pc ? 14 : 10, { long: 0.85 + 0.3 * r(), tall: (pc ? .83 : .74) + 0.22 * r(), turn: (r() - 0.5) * 1.3, curl: (r() - 0.5) * 1.6 }); hair({ p: l.line, n: l.N, u: l.line.map((_, j) => j / (l.line.length - 1)), a: l.line.map(() => 1) }, (pc ? 0.00010 : 0.00017) * (0.8 + 0.4 * r()), 0.9 + 0.4 * r(), 0.8, F, true); }
  for (let i = 0; i < (pc ? 12500 : 816); i++) {
    if (i % 300 === 299) yield;
    let p = scalp(-0.006), g = 0; const side = r() < 0.52; while ((side ? p.y > C.y + 0.004 || inside(p) > 0.030 * r() + 0.004 : p.y < C.y + 0.004 || inside(p) > 0.024 || r() > ss(-0.0045, 0.0100, inside(p))) && g++ < 160) p = scalp(-0.006); /* (over the forehead they begin one by one and get denser over a centimetre and a half) */ const n = V(); dome.out(p, n); bind = ofHead(p); const w = at(p, n), x = p.x - C.x, fore = !side && p.z > C.z + 0.02 ? 1 : 0, thin = ss(-0.006, 0.013, inside(p)), wild = fore && r() < 0.13, /* (at his temples a part of them turns forward, over the edge) */ face = side && r() < 0.55 ? ss(0.009, 0.002, inside(p)) * ss(C.z + 0.004, C.z + 0.022, p.z) * ss(EY + 0.004, EY + 0.018, p.y) : 0;
    // (over the forehead they sweep outwards from the middle, and about every third one goes its own way)
    // At the sideburn the tapered hairs end at different heights over skin.
    const tip = ss(.013,-.009,p.y-EY)*ss(.015,.031,p.z-C.z);
    // Staggered tips around the turn of the ear and into the nape.
    const soft = Math.max(tip,ss(-.042,-.067,p.y-EY)*ss(-.030,-.071,p.z-C.z));
    const spill = soft*ss(.013,-.004,inside(p));
    const len = (1-.45*tip+.85*spill)*Math.min(fore ? 0.026 : 0.018, w.long * 0.55) * (0.5 + 0.6 * r()) * mix(0.42, 1, thin) * (wild ? 0.7 : 1), tuft = fore ? 0.55 * drift(p, 0.0045, 23) : 0, STEP = fore && pc ? 5 : 3, dir = (w.rise > 0 ? w.d.lerp(b_.set(-0.1 + Math.sign(x + 0.002) * 1.25 * ss(0.002, 0.030, Math.abs(x + 0.002)), 0.1, -1).addScaledVector(n, -b_.dot(n)).normalize(), w.rise) : w.d).lerp(b_.set(-Math.sign(x) * 0.15, -0.55, 0.85).addScaledVector(n, -b_.dot(n)).normalize(), face * (0.35 + 0.65 * r())).normalize().applyAxisAngle(n, (r() - 0.5) * (wild ? 2.2 : fore ? 0.45 : 0.8+1.12*spill) + tuft), bent = (r() - 0.5) * (wild ? 2.2 : fore ? 0.8 : 0.5+.69*spill) + tuft * 0.8, l: Line = { p: [], n: [], u: [], a: [] }, e = V().crossVectors(dir, n); for (let j = 0; j <= STEP; j++) { const u = j / STEP, q = p.clone().addScaledVector(dir, len * u).addScaledVector(e, bent * len * u * u * 0.4).addScaledVector(n, 0.0003 + Math.min(0.004, len * 0.3) * Math.sin(u * 1.9)), d = dome.out(q, no, 0.0004); if (d < 0.0004) q.addScaledVector(no, 0.0004 - d); l.p.push(q); l.n.push(n); l.u.push(u); l.a.push(fore ? 0.45 : 0.62); } hair(l, (pc ? (fore ? 0.000086 : 0.000098) : 0.00017) * (0.75 + 0.4 * r())*(1.-.26*spill), mix(0.8, 0.52, ss(0.02, 0.05, p.y - EY)) + 0.35 * r(), 0.16, F); }
  // a few long single ones that hang into the forehead, bent, some of them side by side
  for (const [a, side, many] of (pc ? [[-0.50, -1, 5], [-0.30, -1, 2], [-0.08, -1, 2], [0.10, 1, 1], [0.26, 1, 2], [0.47, 1, 3], [-0.62, -1, 3]] : [[-0.50, -1, 2], [-0.08, -1, 1], [0.26, 1, 1], [0.47, 1, 1]]) as [number, number, number][]) { const n = V(), way = 0.9 + 0.7 * r(), long = 0.016 + 0.014 * r(), cu = 0.9 + 0.8 * r(); for (let z = 0; z < many; z++) { const e = Math.asin(0.42), f = a + (r() - 0.5) * 0.05, q0 = on(V(Math.sin(f) * Math.cos(e), Math.sin(e), Math.cos(f) * Math.cos(e))); for (let g = 0; g < 80 && inside(q0) < 0.004 + 0.002 * r(); g++) q0.copy(on(q0.clone().sub(C).add(a_.set(0, 0.001, 0)))); dome.out(q0, n); const down = V(0, -1, 0).addScaledVector(n, n.y).normalize(), out = V().crossVectors(down, n).multiplyScalar(-side).normalize(), len = long * (0.75 + 0.45 * r()), w2 = way + (r() - 0.5) * 0.35, l: Line = { p: [], n: [], u: [], a: [] }; for (let j = 0; j <= 7; j++) { const u = j / 7, an = w2 - cu * 1.5 * u, q = q0.clone().addScaledVector(down, len * u * Math.cos(an) * 0.9).addScaledVector(out, len * u * Math.sin(an)).addScaledVector(n, 0.0004 + 0.0042 * Math.sin(u * 2.5)), d = dome.out(q, no, 0.0005); if (d < 0.0005) q.addScaledVector(no, 0.0005 - d); l.p.push(q); l.n.push(n.clone()); l.u.push(u); l.a.push(0.6); } bind = 1; hair(l, (pc ? 0.00011 : 0.00024) * (0.8 + 0.4 * r()), 0.85, 0.3, F); } }
  const bones = (B: number[], g: THREE.BufferGeometry) => { const n = B.length, I = new Uint16Array(n * 4), W = new Float32Array(n * 4); for (let i = 0; i < n; i++) { I[i * 4] = head; I[i * 4 + 1] = neck; W[i * 4] = B[i]; W[i * 4 + 1] = 1 - B[i]; } g.setAttribute("skinIndex", new THREE.BufferAttribute(I, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(W, 4)); return g; }, f32 = (a: number[], n: number) => new THREE.Float32BufferAttribute(a, n);
  yield; const g1 = new THREE.BufferGeometry(); g1.setAttribute("position", f32(K.P, 3)); g1.setAttribute("normal", f32(K.N, 3)); g1.setAttribute("aT", f32(K.T, 4)); g1.setAttribute("uv", f32(K.U, 2)); g1.setAttribute("aC", f32(K.C, 4)); g1.setIndex(K.X); bones(K.B, g1); if (!pc) together(g1, far.map((x) => Uint32Array.from(x)));
  yield; const g2 = S.geometry(pc ? .00030 : .0007);
  yield; const g3 = F.geometry(.0002,true);
  return [{ g: g1, m: lockMaterial(L, pc ? 0.32 : 0.19, pc ? 34 : 44, !pc, pc ? 0 : 5), name: "hero-hair" }, { g: g2, m: singleMaterial(L, 0.40), name: "hero-strands" }, { g: g3, m: fineMaterial(L, 0.36), name: "hero-hairs" }];
}
