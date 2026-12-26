// In the yards and along the roads the trees stand singly. Further off we
// draw a skin of crowns up to the ridges. The old names here are row keys
// in plants.ts. The gardener in s5-land picks a local tree for each site.
import * as THREE from "three";
import { rng } from "@/game/real/kit";
import type { Tier } from "@/game/real/materials";
import { CHURCH, FIELD, FREE, H, HOTELS, IN, LAGOON, LAWN, MILPAS, OUT, PLOTS, ROAD, ROADS, WATER, along, away, clear, shoreAt, use } from "@/game/real/far/plan";

/** x, y, z, size, turn, kind (plants.ts names them) */
export type Tree = [number, number, number, number, number, string];
/** the quarters, where trees stand singly between houses */
export const quarter = (x: number, z: number) => (x > 182 && x < 336 && z > 42 && z < 196) || (x > -112 && x < 116 && z > 97 && z < 276 && !(Math.abs(x) > 64 && z < 126));
const YARD = ["mango0", "almond0", "flame0", "palm1", "laurel0", "almond1", "palm2", "mango2", "plumeria0", "flame1", "guayacan0"], WOOD = ["mango0", "laurel1", "mango1", "flame0", "almond1", "mango2", "laurel0", "ceiba0"];
export function farTrees(tier: Tier): Tree[] {
  const pc = tier === "pc", r = rng(606), T: Tree[] = [], pick = (a: string[]) => a[Math.floor(r() * a.length)], add = (x: number, z: number, s: number, k: string) => T.push([x, H(x, z) - 0.1, z, s * (k.startsWith("palm") ? 1.05 : 1), r() * 6.28, k]);
  // yards
  for (let x = -110; x < 336; x += 6.5) for (let z = 99; z < 276; z += 6.5) { const a = x + (r() - 0.5) * 5, b = z + (r() - 0.5) * 5; if (quarter(a, b) && clear(a, b, 1.2) && away(a, b) > 1.5 && r() < 0.62) add(a, b, 0.5 + r() * 0.42, pick(YARD)); }
  for (let x = 190; x < 336; x += 6.5) for (let z = 46; z < 99; z += 6.5) { const a = x + (r() - 0.5) * 5, b = z + (r() - 0.5) * 5; if (clear(a, b, 1.2) && r() < 0.62) add(a, b, 0.5 + r() * 0.4, pick(YARD)); }
  // young trees in the pavements
  for (const id of ["sur", "oriente", "cedro", "s1", "n1", "e2", "s2"]) { const road = ROADS.find((q) => q.id === id)!, A = along(road.p, 1); for (const s of [1, -1]) for (let i = 9 + Math.floor(r() * 8); i < Math.min(A.length - 3, 210); i += 13 + Math.floor(r() * 15)) { const q = A[i], o = (road.w / 2 + 0.75) * s, x = q.x - q.dz * o, z = q.z + q.dx * o; if (x < IN.x1 + 3 && z < IN.z1 + 3) continue; if (ROADS.some((e) => e !== road && along(e.p, 4).some((g) => Math.hypot(g.x - x, g.z - z) < e.w / 2 + 3.4))) continue; add(x, z, 0.42 + r() * 0.24, pick(["almond0", "laurel0", "flame0", "laurel1", "plumeria1"])); } }
  // Rows of trees along the coast road and the lanes.
  for (const road of ROADS) { if (road.walk || road.earth || road.id === "norte") continue; const A = along(road.p, 1), coast = road.id === "costera"; for (const s of [1, -1]) for (let i = 4; i < A.length - 2; i += coast ? 11 + Math.floor(r() * 5) : 15 + Math.floor(r() * 12)) { const q = A[i], o = (road.w / 2 + (coast ? 2.4 : 4.5 + r() * 3)) * s, x = q.x - q.dz * o, z = q.z + q.dx * o; if (z < shoreAt(x) + 2.5 || use(x, z) === FIELD || use(x, z) === WATER || away(x, z) > 420) continue; add(x, z, coast ? 0.9 + r() * 0.35 : 0.7 + r() * 0.5, coast ? "palm" + Math.floor(r() * 4) : pick(WOOD)); } }
  for (const h of HOTELS) for (let i = 0; i < (pc ? 26 : 14); i++) { const a = r() * 6.28, d = 0.62 + r() * 0.35, x = h.x + Math.cos(a) * (h.w * d + 6), z = h.z + Math.sin(a) * (h.d + 14) * d * 1.3; if (z > shoreAt(x) + 7 && (use(x, z) === FREE || use(x, z) === LAWN) && Math.abs((x - h.x) * Math.sin(h.rot) + (z - h.z) * Math.cos(h.rot)) > h.d / 2 + 3) add(x, z, 0.85 + r() * 0.5, "palm" + Math.floor(r() * 4)); }
  for (let x = 250; x < 780; x += pc ? 5 : 9) { const z = shoreAt(x) + 13 + r() * 16; if (use(x, z) === FREE) add(x, z, 0.75 + r() * 0.5, "palm" + Math.floor(r() * 4)); }
  for (let x = -640; x < -196; x += pc ? 7 : 12) { const z = shoreAt(x) + 9 + r() * 12; if (use(x, z) === FREE) add(x, z, 0.7 + r() * 0.45, r() < 0.5 ? "palm" + Math.floor(r() * 4) : "almond0"); }
  // Birch and pine along the sheltered water.
  for (let i = 0; i < (pc ? 190 : 90); i++) { const a = r() * 6.283, d = 1.02 + r() * 0.16; add(LAGOON.x + Math.cos(a) * LAGOON.rx * d, LAGOON.z + Math.sin(a) * LAGOON.rz * d * 1.02, 0.42 + r() * 0.25, pick(["laurel0", "laurel1", "mango1"])); }
  // The woods are thickest round the edge.
  const st = pc ? 8.2 : 11.5, reach = pc ? 235 : 185; for (let x = IN.x0 - reach; x < IN.x1 + reach + 60; x += st) for (let z = -60; z < IN.z1 + reach + 60; z += st) { const a = x + (r() - 0.5) * st * 0.9, b = z + (r() - 0.5) * st * 0.9, d = away(a, b); if (b < IN.z1 + 2 && a > IN.x0 - 2 && a < IN.x1 + 4) continue; if (d > reach + 30 || quarter(a, b) || b < shoreAt(a) + 14 || !clear(a, b, 4.5)) continue; const near = a > 190 && a < 272 && b < 162 ? 0 : b > 98 && b < 177 && a > -202 && a < 272 ? 0.12 : a < -190 && a > -204 ? 0.4 : 0.86; if (r() < near * (a > 190 && b < 34 ? 0.35 : 1)) add(a, b, 0.85 + r() * 0.7, pick(WOOD)); }
  // some that stand above the rest, far out, and some by the fields and the church
  for (let i = 0; i < (pc ? 420 : 190); i++) { const x = OUT.x0 + 60 + r() * 1440, z = 60 + r() * 560; if (away(x, z) > 190 && use(x, z) === FREE && !quarter(x, z)) { add(x, z, 1.15 + r() * 0.65, pick(WOOD)); T[T.length - 1][1] -= 1.4; /* (their feet in the wood: a crown over nothing hung in the haze) */ } }
  if (pc) { const r2 = rng(911); /* (and enough of them that from the town one sees trees there, crown behind crown, and no roof) */ for (let i = 0; i < 1500; i++) { const x = OUT.x0 + 60 + r2() * 1440, z = 60 + r2() * 560, d = away(x, z), k = WOOD[Math.floor(r2() * WOOD.length)], q = 1.05 + r2() * 0.6, yaw = r2() * 6.28; if (d > 185 && d < 520 && use(x, z) === FREE && !quarter(x, z)) T.push([x, H(x, z) - 1.3, z, q, yaw, k]); } }
  for (const [x, z, w, d] of MILPAS) for (let i = 0; i < 5; i++) { const a = r() * 6.28, q = x + Math.cos(a) * w * 0.7, e = z + Math.sin(a) * d * 0.8; if (clear(q, e, 2)) add(q, e, 0.6 + r() * 0.5, pick(YARD)); } for (const s of [-1, 1]) for (let i = 0; i < 4; i++) add(CHURCH.x + s * 15, CHURCH.z - 14 + i * 9, 0.62 + r() * 0.2, i % 2 ? "laurel0" : "flame1");
  // Low pines above the ledges. Keep a clearing round the light.
  for(let i=0;i<(pc?156:93);i++){
    const x=302+r()*104,z=shoreAt(x)+13+r()*58;
    if(Math.hypot(x-340,z+192)<13 || Math.hypot(x-355,z+182)<10 || !clear(x,z,2)) continue;
    add(x,z,.63+r()*.59,pick(WOOD));
  }
  // Keep the coast road trees clear of both foundations too. Leave the
  // strip of ledge facing the town open all the way down to the sea.
  return T.filter(([x,,z])=>x<294 || x>370 || (Math.hypot(x-340,z+192)>8 &&
    Math.hypot(x-355,z+182)>9 && (x>340 || Math.abs(z+192+(x-340)*.46)>7)));
}

/** Bushes in front of the first houses and in their yards: kind (plants.ts), x, y, z, size. */
export function farBushes(tier: Tier): [string, number, number, number, number][] {
  const r = rng(733), out: [string, number, number, number, number][] = [], K = ["hibiscusRed", "hibiscusPink", "green", "croton", "ixora", "lantana", "hibiscusGold", "dark", "palmlet", "agave", "fern"], put = (k: string, x: number, z: number, s: number) => { if (use(x, z) !== ROAD && away(x, z) > 0.5) out.push([k, x, H(x, z) - 0.02, z, s]); };
  for (const p of PLOTS()) { const d = away(p.x, p.z); if (d > (tier === "pc" ? 95 : 48) || p.kind === "site") continue; const C = Math.cos(p.rot), S = Math.sin(p.rot), at = (a: number, b: number): [number, number] => [p.x + C * a + S * b, p.z - S * a + C * b]; let k = K[Math.floor(r() * K.length)];
    if (p.kind !== "shop") for (const s of [-1, 1]) for (let i = 0; i < 2; i++) if (r() < 0.62) { if (r() < 0.4) k = K[Math.floor(r() * K.length)]; put(k, ...at(s * (p.w / 2 - 0.5 - i * 0.9), p.d / 2 + 0.5 + r() * 0.35), 0.6 + r() * 0.4); }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) if (r() < 0.36) put(r() < 0.3 ? "plantain" : r() < 0.3 ? "reed" : K[Math.floor(r() * K.length)], ...at(s * (p.w / 2 + 0.7 + r() * 0.8), -p.d / 2 + r() * p.d), 0.7 + r() * 0.6); for (let i = 0; i < 3; i++) if (r() < 0.6) put(r() < 0.6 ? "plantain" : "green", ...at((r() - 0.5) * p.w, -p.d / 2 - 1.2 - r() * 2), 0.9 + r() * 0.5); }
  return out;
}

/** The woods seen from above and the hills behind them. */
export function jungleShape(tier: Tier): THREE.BufferGeometry {
  const pc = tier === "pc", P: number[] = [], N: number[] = [], I: number[] = [], K: number[] = [], st = pc ? 13 : 19, from = pc ? 168 : 130, nx = Math.round((OUT.x1 - OUT.x0) / st), nz = Math.round((OUT.z1 - OUT.z0) / st), up = new Float32Array((nx + 1) * (nz + 1));
  // (how high the roof is at each point: it comes down where the land is used, and towards the town, where single trees stand)
  const open = (x: number, z: number) => use(x, z) === FREE && z > shoreAt(x) + 24 && !quarter(x, z) && away(x, z) > from ? 1 : 0;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = OUT.x0 + i * st, z = OUT.z0 + j * st; let k = 0; for (const [a, b] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) k += open(x + a, z + b); up[j * (nx + 1) + i] = k === 5 ? 6.6 + 2.2 * Math.sin(x * 0.043 + z * 0.02) + 1.6 * Math.sin(z * 0.061 - x * 0.017) + ((i * 7 + j * 13) % 5) * 0.3 : k ? 1.5 : -3; }
  const at = new Map<number, number>(), vert = (i: number, j: number) => { const k = j * (nx + 1) + i, h = at.get(k); if (h !== undefined) return h; const x = OUT.x0 + i * st, z = OUT.z0 + j * st, y = (a: number, b: number) => { const c = Math.min(nx, Math.max(0, a)), d = Math.min(nz, Math.max(0, b)); return H(OUT.x0 + c * st, OUT.z0 + d * st) + up[d * (nx + 1) + c]; }, n = [y(i - 1, j) - y(i + 1, j), 2 * st, y(i, j - 1) - y(i, j + 1)], l = Math.hypot(...n), o = P.length / 3; P.push(x, y(i, j), z); N.push(n[0] / l, n[1] / l, n[2] / l); K.push(1); at.set(k, o); return o; };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const u = [up[j * (nx + 1) + i], up[j * (nx + 1) + i + 1], up[(j + 1) * (nx + 1) + i], up[(j + 1) * (nx + 1) + i + 1]]; if (Math.max(...u) < 2) continue; const a = vert(i, j), b = vert(i + 1, j), c = vert(i, j + 1), d = vert(i + 1, j + 1); I.push(a, c, b, b, c, d); }
  // hills: three ridges, one behind the other, open towards the sea
  // (no wave of any length: a row of sines made a row of tents. Peaks and saddles come as chance has it, large ones, smaller ones on them, and treetops)
  const chance = (n: number) => { const q = Math.sin(n * 127.1 + 311.7) * 43758.5453; return q - Math.floor(q); }, soft = (x: number) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return 2 * (chance(i) * (1 - u) + chance(i + 1) * u) - 1; };
  const r = rng(12), ph = Array.from({ length: 12 }, () => r() * 6.28); [[640, 36, 0.2], [790, 61, 1.7], [955, 82, 3.1]].forEach(([R, h, s], l) => { const n = pc ? 920 : 230, m = 5, /* (short pieces: the crest is a row of treetops, no line) */ o = P.length / 3, a0 = -0.42 - l * 0.02, a1 = Math.PI + 0.40 + l * 0.02; for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + (a1 - a0) * t, end = Math.min(1, Math.min(t, 1 - t) * 9), k = h * end * Math.max(0.14, 0.53 + 0.30 * soft(a * 2.3 + ph[l]) + 0.19 * soft(a * 5.3 + s * 9) + 0.10 * soft(a * 12.1 + ph[l + 3] * 3) + 0.05 * soft(a * 28 + ph[l + 6] * 5) + 0.022 * soft(a * 66 + ph[l + 7] * 7)); for (let j = 0; j <= m; j++) { const f = j / m, q = R + f * 90 - 30, x = 35 + Math.cos(a) * q, z = 10 + Math.sin(a) * q; P.push(x, -4 + (k + 6) * Math.sin(f * 1.45) + (j ? (j === m && pc ? 1.3 + l * 0.55 : (0.5 + l * 0.35) * (j === m ? 1 : 1.5)) * (2 * chance(i * 1.7 + j * 31.3 + l * 7.9) - 1) : 0), z); const g = Math.sin(f * 1.4 + 0.12), c = 0.62 * Math.sin(a * 19 + j * 0.6 + ph[l + 8]) + 0.42 * Math.sin(a * 43 - j * 0.9 + ph[l + 2]); /* (spurs and gullies) */ N.push(-Math.cos(a + c) * (1 - g * 0.6), 0.45 + g * 0.5, -Math.sin(a + c) * (1 - g * 0.6)); K.push(0); } } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = o + i * (m + 1) + j, b = a + m + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("aK", new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); return g;
}

/** Shallow, light water along the outer beaches. */
export function shallowsShape(tier: Tier): THREE.BufferGeometry {
  const P: number[] = [], A: number[] = [], I: number[] = [], run = (x0: number, x1: number) => { const o = P.length / 3, st = tier === "pc" ? 7 : 12, n = Math.round((x1 - x0) / st), D = [3.5, 0, -4, -12, -30, -64]; for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, z = shoreAt(x); for (const d of D) { P.push(x + d * 0.25 * Math.sign(x), d > 0 ? H(x, z + d) + 0.05 : 0.07 + d * -0.001, z + d); A.push(-d, x, Math.min(1, Math.min(i, n - i) / 5)); } } const m = D.length; for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = o + i * m + j, b = a + m; I.push(a, b, a + 1, b, b + 1, a + 1); } }; run(238, 800); run(-760, -192);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("aA", new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I); return g;
}
