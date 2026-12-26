// What stands out there besides houses: poles and wires along the streets, walls round the yards, the airfield with its hall, tower
// and planes, the light on the point, church, radio mast, water tower, boulders at the
// coast road.
import { rng, type RGB, type V3 } from "@/game/real/kit";
import { hex, mul } from "@/game/real/street";
import type { Build } from "@/game/real/far/build";
import { country } from "../maple/s5-hills";
import { gable } from "@/game/real/far/houses";
import { APRON, H, MAST, PLOTS, ROADS, TANK, along, away, clear, shoreAt } from "@/game/real/far/plan";

const WHITE: RGB = [0.82, 0.8, 0.75], NONE: RGB = [1, 1, 1], WOOD: RGB = [0.42, 0.32, 0.22], GREY: RGB = [0.62, 0.61, 0.58], BLACK: RGB = [0.035, 0.036, 0.038], RED: RGB = [0.62, 0.05, 0.03];
/** thin lines: from, to, how thick (m) */
export type Wire = [V3, V3, number];
const hang = (W: Wire[], a: V3, b: V3, sag: number, r: number, n: number) => { let q = a; for (let i = 1; i <= n; i++) { const t = i / n, p: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t]; W.push([q, p, r]); q = p; } };

export function poles(b: Build, W: Wire[], pc: boolean) {
  const r = rng(404); for (const road of ROADS) { if (!road.wires) continue; let last: V3 | null = null; const A = along(road.p, 1), off = (road.w / 2 + (road.walk ? 0.45 : 1.7)) * road.wires; for (let s = 6; s < A.length - 2; s += 24 + Math.floor(r() * 5)) { const q = A[s], x = q.x - q.dz * off, z = q.z + q.dx * off, y = H(x, z) + 0.1, near = away(x, z), h = 8.4; if (near > 330) break; const lean = (r() - 0.5) * 0.16; b.bar([x, y - 0.3, z], [x + lean, y + h, z + lean * 0.5], 0.15, "planks", WOOD, near < 70 ? 8 : 4, 0.105); const T: V3 = [x + lean, y + h, z];
      for (const e of [0.5, 1.25]) { const f = 0.9; b.bar([T[0] - q.dz * f, T[1] - e, T[2] + q.dx * f], [T[0] + q.dz * f, T[1] - e, T[2] - q.dx * f], 0.06, "planks", WOOD); if (near < 60) for (const o of [-0.8, 0, 0.8]) b.lathe(T[0] - q.dz * o, T[1] - e + 0.06, T[2] + q.dx * o, [[0.04, 0], [0.05, 0.05], [0.03, 0.13]], 6, "plaster", [0.42, 0.27, 0.18]); } if (r() < 0.3) b.lathe(T[0] + 0.34, T[1] - 2.5, T[2], [[0.22, 0], [0.22, 0.85], [0.17, 0.93], [0, 0.95]], near < 60 ? 10 : 6, "plaster", GREY);
      if (road.walk && r() < 0.5) { b.bar([T[0], T[1] - 1.7, T[2]], [T[0] + q.dz * 1.9 * road.wires, T[1] - 1.35, T[2] - q.dx * 1.9 * road.wires], 0.035, "plaster", GREY); b.box(T[0] + q.dz * 2.1 * road.wires, T[1] - 1.42, T[2] - q.dx * 2.1 * road.wires, 0.5, 0.11, 0.24, "plaster", GREY, { skip: "" }); }
      if (last) for (const [o, e, sag, k] of [[-0.8, 0.36, 0.5, 0.012], [0, 0.36, 0.58, 0.012], [0.8, 0.36, 0.5, 0.012], [0.3, 1.1, 0.75, 0.02], [0, 1.9, 0.9, 0.026]]) if (pc || o !== 0 || e > 1) hang(W, [last[0] - q.dz * o, last[1] - e, last[2] + q.dx * o], [T[0] - q.dz * o, T[1] - e, T[2] + q.dx * o], sag, k, near < 90 ? (pc ? 8 : 5) : 4);
      if (road.walk && near < 120) for (const p of PLOTS()) if (Math.hypot(p.x - x, p.z - z) < 15 && r() < 0.6) hang(W, [T[0], T[1] - 1.3, T[2]], [p.x + Math.sin(p.rot) * p.d * 0.5, H(p.x, p.z) + 4.4, p.z + Math.cos(p.rot) * p.d * 0.5], 0.5, 0.012, 5); last = T; } }
}
/** Walls and fences between the houses' fronts and the street, where the houses stand back. */
export function yards(b: Build, cut: Build) {
  const r = rng(88); for (const p of PLOTS()) { if (p.kind === "shop" || p.kind === "shed" || p.kind === "nah" || p.q < 1) continue; const W = p.w / 2, D = p.d / 2, y = H(p.x + Math.sin(p.rot) * D, p.z + Math.cos(p.rot) * D), a = r(), c = r() < 0.4 ? NONE : ([[0.7, 0.5, 0.3], [0.75, 0.73, 0.68], [0.6, 0.28, 0.2], [0.3, 0.5, 0.5]] as RGB[])[Math.floor(r() * 4)], l = c === NONE ? "block" : "plaster"; const behind = 3 + r() * 2.5;
    b.at(p.x, 0, p.z, p.rot, () => { // (the yard behind: a wall as high as a man, with whatever is kept there)
      if (a < 0.62) { b.at(0, 0, 0, 0, () => { b.box(0, y - 0.6, -D - behind, W * 2, 2.5, 0.15, l, c, { open: [0.6, 1] }); for (const s of [-1, 1]) b.box(s * (W - 0.08), y - 0.6, -D - behind / 2, 0.15, 2.4, behind, l, c, { open: [0.6, 1] }); }); }
      if (p.kind === "site") return; if (r() < 0.25) b.lathe((r() - 0.5) * W, y + 0.05, D + 0.45, [[0.18, 0], [0.24, 0.38], [0.2, 0.4], [0.17, 0.34], [0, 0.34]], 8, "brick", [0.8, 0.7, 0.6]); }); void cut; }
}

/** A plane with propellers, white with the colours of an airline that doesn't exist. (its nose = +x) */
export function plane(b: Build, x: number, z: number, rot: number, s: number, big: boolean, c: RGB, y0 = 0.15) {
  b.at(x, y0, z, rot, () => { const R = big ? 1.35 : 0.62, L = big ? 22 : 8, cy = big ? 2.35 : 1.35, n = big ? 14 : 10, prof: [number, number][] = big ? [[-0.5, 0.02], [-0.485, 0.22], [-0.4, 0.55], [-0.26, 0.92], [-0.1, 1], [0.34, 1], [0.41, 0.9], [0.46, 0.66], [0.49, 0.32], [0.5, 0.02]] : [[-0.5, 0.05], [-0.2, 0.5], [0, 1], [0.2, 1], [0.3, 0.7], [0.46, 0.62], [0.5, 0.2]], ring = (t: number, k: number): V3[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.28319; return [t * L * s, (cy + (t < -0.2 ? (-0.2 - t) * R * 2.1 : t > 0.4 ? -(t - 0.4) * R * 2 : 0)) * s + Math.sin(a) * R * k * s, Math.cos(a) * R * k * s]; });
    const from = b.P.length / 3; for (let j = 1; j < prof.length; j++) { const p = ring(...prof[j - 1]), q = ring(...prof[j]); for (let i = 0; i < n; i++) { const m = (i + 1) % n, a = ((i + 0.5) / n) * 6.283, low = Math.sin(a) < -0.45; b.quad(p[i], q[i], q[m], p[m], "plaster", (big ? j === 7 : j === 5) && Math.sin(a) > 0.3 ? [0.03, 0.04, 0.05] : low ? mul(c, 0.9) : WHITE, low ? [0.6, 0.6] : [0.9, 0.95]); } } b.smooth(from);
    const slab = (p: V3[], t: number, k: RGB) => { const q = p.map((v): V3 => [v[0] * s, v[1] * s, v[2] * s]), u = q.map((v): V3 => [v[0], v[1] - t * s, v[2]]); b.quad(q[0], q[1], q[2], q[3], "plaster", k, [1, 1]); b.quad(u[3], u[2], u[1], u[0], "plaster", k, [0.45, 0.45]); for (let i = 0; i < 4; i++) b.quad(u[i], u[(i + 1) % 4], q[(i + 1) % 4], q[i], "plaster", k); }, wy = cy + R * 0.92, sp = big ? 12.4 : 5; for (const e of [1, -1]) { const w: V3[] = [[big ? -1.2 : 0.2, wy, 0], [big ? 1.6 : 1.5, wy, 0], [big ? 1 : 1.3, wy + 0.25, e * sp], [big ? -0.4 : 0.4, wy + 0.25, e * sp]]; slab(e > 0 ? [w[3], w[2], w[1], w[0]] : w, big ? 0.32 : 0.14, WHITE);
      if (big) { const ex = 2.5, ez = e * 4.1, ey = wy - 0.32; b.at(0, 0, 0, 0, () => { b.box((ex - 1.4) * s, (ey - 0.5) * s, ez * s, 4.4 * s, 0.95 * s, 0.95 * s, "plaster", mul(c, 1), { skip: "" }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.5; b.bar([(ex + 0.95) * s, (ey - 0.02) * s, ez * s], [(ex + 0.95) * s, (ey + Math.sin(a) * 1.75) * s, (ez + Math.cos(a) * 1.75) * s], 0.09 * s, "plaster", BLACK, 4, 0.06 * s); } b.lathe((ex + 0.95) * s, (ey - 0.18) * s, ez * s, [[0.2 * s, 0], [0.2 * s, 0.35 * s]], 6, "plaster", WHITE); }); } const ty = big ? cy + 5.2 : cy + 0.35, tx = big ? -10.6 : -3.7, t: V3[] = [[tx - 0.9, ty, 0], [tx + (big ? 0.9 : 0.2), ty, 0], [tx + (big ? 0.2 : 0), ty, e * (big ? 3.4 : 1.6)], [tx - 0.8, ty, e * (big ? 3.4 : 1.6)]]; slab(e > 0 ? [t[3], t[2], t[1], t[0]] : t, 0.12, big ? c : WHITE); }
    const fin: V3[] = big ? [[-7.2, cy + 1.6, 0.1], [-9.6, cy + 5.3, 0.1], [-11.6, cy + 5.3, 0.1], [-10.6, cy + 1.6, 0.1]] : [[-2.4, cy + 0.2, 0.04], [-3.7, cy + 1.55, 0.04], [-4.3, cy + 1.55, 0.04], [-4, cy + 0.2, 0.04]]; for (const e of [1, -1]) { const f = fin.map((v): V3 => [v[0] * s, v[1] * s, v[2] * e * s]); b.quad(...((e > 0 ? [f[3], f[0], f[1], f[2]] : [f[0], f[3], f[2], f[1]]) as [V3, V3, V3, V3]), "plaster", c, [0.9, 1]); }
    if (big) for (const e of [1, -1]) { for (let i = 0; i < 13; i++) { const wx = -6 + i * 1.02; b.at(0, 0, 0, 0, () => { const z1 = e * R * 1.005 * s, p = [[wx - 0.17, 2.62], [wx + 0.17, 2.62], [wx + 0.17, 3.08], [wx - 0.17, 3.08]].map(([u, v]): V3 => [u * s, v * s, z1 * (v > 2.8 ? 0.9 : 0.995)]); b.quad(...((e > 0 ? p : [p[1], p[0], p[3], p[2]]) as [V3, V3, V3, V3]), "plaster", [0.03, 0.04, 0.05]); }); } }
    for (const [gx, gz] of big ? [[8, 0], [0, 1.9], [0, -1.9]] : [[2.4, 0], [0.4, 1], [0.4, -1]]) { b.bar([gx * s, 0.2 * s, gz * s], [gx * s, (cy - 0.4) * s, gz * s * 0.8], 0.06 * s, "plaster", GREY); b.at(gx * s, 0.3 * s, gz * s, 0, () => { const w = (big ? 0.38 : 0.2) * s; for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283, e = ((i + 1) / 10) * 6.283; for (const q of [1, -1]) b.quad(...((q > 0 ? [[0, 0, 0.13], [Math.cos(a) * w, Math.sin(a) * w, 0.13], [Math.cos(e) * w, Math.sin(e) * w, 0.13], [0, 0, 0.13]] : [[0, 0, -0.13], [Math.cos(e) * w, Math.sin(e) * w, -0.13], [Math.cos(a) * w, Math.sin(a) * w, -0.13], [0, 0, -0.13]]) as [V3, V3, V3, V3]), "plaster", BLACK); b.quad([Math.cos(a) * w, Math.sin(a) * w, 0.13], [Math.cos(a) * w, Math.sin(a) * w, -0.13], [Math.cos(e) * w, Math.sin(e) * w, -0.13], [Math.cos(e) * w, Math.sin(e) * w, 0.13], "plaster", BLACK); } }); } });
}
function airfield(b: Build, cut: Build) {
  const C = hex("#1f8f8a"); plane(b, 214, -9, Math.PI * 0.5 + 0.02, 1, true, C); plane(b, 208, 15.5, 2.6, 1, false, RED); plane(b, 222, 18.5, 2.75, 1, false, [0.1, 0.2, 0.42]);
  // the hangar, open to the apron; the tower; a windsock; the fence round it all
  b.at(238, 0.05, 17, Math.PI, () => { const W = 10, D = 8, h = 5.4, c: RGB = [0.68, 0.72, 0.72]; for (const s of [-1, 1]) { b.box(s * W, 0, 0, 0.2, h, D * 2, "tin", c, { open: [0.6, 0.9] }); b.box(s * (W - 1.6), 0, D, 3, h, 0.2, "tin", c); } b.box(0, 0, -D, W * 2, h, 0.2, "tin", c, { open: [0.45, 0.7] }); b.box(0, h - 0.9, D, W * 2, 0.9, 0.22, "tin", C); gable(b, W, D, h, 1.7, "tin", [0.85, 0.85, 0.85], "tin", c, 0.4); b.box(-3, 0, -2, 4, 1.7, 2, "plaster", [0.55, 0.1, 0.06]); });
  b.at(196, 0.05, 27.4, 0, () => { b.box(0, 0, 0, 5, 9.5, 5, "plaster", WHITE); b.box(0, 9.5, 0, 6.6, 0.4, 6.6, "plaster", WHITE, { skip: "" }); for (const s of [0, 1, 2, 3]) b.at(0, 9.9, 0, s * 1.5708, () => { b.quad([-2.5, 0, 2.5], [2.5, 0, 2.5], [2.9, 2.3, 2.9], [-2.9, 2.3, 2.9], "win0", NONE, [0.8, 0.6], [0, 0, 3, 1]); b.quad([-0.45, -9.8, 2.52], [0.45, -9.8, 2.52], [0.45, -7.7, 2.52], [-0.45, -7.7, 2.52], "door1", C, [0.7, 0.6], [0, 0, 1, 1]); for (const f of [2.4, 5.6]) b.quad([-1.4, f - 9.9 + 0.8, 2.52], [1.4, f - 9.9 + 0.8, 2.52], [1.4, f - 7.7, 2.52], [-1.4, f - 7.7, 2.52], "win3", NONE, [0.7, 0.6], [0, 0, 2, 1]); for (const e of [-2.5, 2.5]) b.bar([e, 0.95, 3.2], [-e, 0.95, 3.2], 0.03, "plaster", WHITE); }); b.box(0, 12.2, 0, 6.8, 0.35, 6.8, "plaster", C, { skip: "" }); b.bar([0, 12.5, 0], [0, 17, 0], 0.05, "plaster", RED); b.lathe(1.6, 12.55, 1.4, [[0.6, 0.6], [0.5, 1], [0, 1.2]], 8, "plaster", WHITE); });
  b.bar([256, 0, 14], [256, 6, 14], 0.06, "plaster", WHITE); { const q: V3[][] = [0, 1, 2, 3, 4].map((i) => { const x = 256 + i * 0.7 * 0.9, y = 5.8 - i * i * 0.05, r = 0.4 - i * 0.05; return Array.from({ length: 6 }, (_, k) => { const a = (k / 6) * 6.283; return [x, y + Math.sin(a) * r, 14 - i * 0.28 + Math.cos(a) * r]; }); }); for (let i = 1; i < 5; i++) for (let k = 0; k < 6; k++) b.quad(q[i - 1][k], q[i][k], q[i][(k + 1) % 6], q[i - 1][(k + 1) % 6], "plaster", i & 1 ? [0.85, 0.25, 0.04] : WHITE, [0.8, 0.9]); }
  const fence = (x0: number, z0: number, x1: number, z1: number) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 40); for (let i = 0; i < n; i++) { const t = i / n, u = (i + 1) / n, a: V3 = [x0 + (x1 - x0) * t, 0.05, z0 + (z1 - z0) * t], e: V3 = [x0 + (x1 - x0) * u, 0.05, z0 + (z1 - z0) * u]; cut.quad(a, e, [e[0], 2.05, e[2]], [a[0], 2.05, a[2]], "fence", NONE, [0.8, 1], [0, 0, L / n, 2]); } const m = Math.round(L / 3); for (let i = 0; i <= m; i++) b.bar([x0 + ((x1 - x0) * i) / m, 0, z0 + ((z1 - z0) * i) / m], [x0 + ((x1 - x0) * i) / m, 2.35, z0 + ((z1 - z0) * i) / m], 0.03, "plaster", GREY); };
  fence(183.2, -31.4, 216, -31.4); fence(216, -31.4, 246, -23.6); fence(246, -23.6, 420, -23.6); fence(183.2, 31.6, 420, 31.6); fence(183.2, -31.4, 183.2, 31.6);
}
export function landmarks(b: Build, cut: Build, W: Wire[], pc: boolean) {
  country(b,pc); airfield(b, cut);
  // the mast, red and white, held by wires
  { const [x, z, h] = MAST, y = H(x, z); for (let i = 0; i < 8; i++) { const a = y + (h * i) / 8, e = y + (h * (i + 1)) / 8, c = i % 2 ? WHITE : RED; for (let k = 0; k < 3; k++) { const p = (k / 3) * 6.283, q = ((k + 1) / 3) * 6.283, R = 0.8; cut.quad([x + Math.cos(p) * R, a, z - Math.sin(p) * R], [x + Math.cos(q) * R, a, z - Math.sin(q) * R], [x + Math.cos(q) * R, e, z - Math.sin(q) * R], [x + Math.cos(p) * R, e, z - Math.sin(p) * R], "lattice", c, [0.9, 1], [0, 0, 1, h / 8]); b.bar([x + Math.cos(p) * R, a, z - Math.sin(p) * R], [x + Math.cos(p) * R, e, z - Math.sin(p) * R], 0.09, "plaster", c); } } for (const k of [0, 1, 2]) for (const f of [0.45, 0.95]) { const a = k * 2.094 + 0.4; W.push([[x, y + h * f, z], [x + Math.cos(a) * 30, H(x + Math.cos(a) * 30, z + Math.sin(a) * 30), z + Math.sin(a) * 30], 0.03]); } b.lathe(x, y + h * 0.6, z + 1.1, [[0.9, 0], [0.9, 0.3]], 8, "plaster", WHITE); b.box(x + 4, y - 0.4, z + 3, 4, 3, 3, "plaster", WHITE); }
  // the water tower
  { const [x, z] = TANK, y = H(x, z), c: RGB = [0.62, 0.74, 0.76]; for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283; b.bar([x + Math.cos(a) * 2.9, y - 0.2, z + Math.sin(a) * 2.9], [x + Math.cos(a) * 2.3, y + 13, z + Math.sin(a) * 2.3], 0.17, "slab", WHITE); const e = ((k + 1) / 6) * 6.283; for (const h of [4.3, 8.6]) b.bar([x + Math.cos(a) * 2.7, y + h, z + Math.sin(a) * 2.7], [x + Math.cos(e) * 2.7, y + h, z + Math.sin(e) * 2.7], 0.1, "slab", WHITE); } b.lathe(x, y + 13, z, [[0.3, -0.6], [2.6, 0], [3.4, 0.7], [3.5, 3.6], [3.1, 4.4], [1.4, 5.1], [0.3, 5.3], [0, 5.35]], pc ? 18 : 12, "plaster", c); b.bar([x, y, z], [x, y + 13, z], 0.16, "plaster", c, 6); b.quad([x - 1.8, y + 14.6, z - 3.56], [x - 1.8, y + 14.6, z - 3.56], [x - 1.8, y + 14.6, z - 3.56], [x - 1.8, y + 14.6, z - 3.56], "plaster", c); }
  // boulders between the coast road and the water
  // Split granite below Sproutly. The tide darkens the lower course.
  // Tip the face of each outcrop towards a different bedding plane.
  const stone=rng(815);
  const granite=(x:number,z:number,w:number,d:number,h:number,chip=false)=>{
    const start=b.P.length/3, n=chip?4:6, a=stone()*6.28;
    const c=mul(stone()<.26?[.45,.39,.35]:[.30,.35,.41],.64+stone()*.58);
    const shift=(stone()-.5)*.49, pitch=(stone()-.5)*.95, tilt=(stone()-.5)*.68;
    const ring=Array.from({length:n},(_,i)=>{
      const t=a-i*2*Math.PI/n+(stone()-.5)*.32;
      const u=Math.cos(t)*(.79+stone()*.28), v=Math.sin(t);
      const k=.29+stone()*.35, top=h*(1+u*pitch+v*tilt);
      const foot:V3=[x+w*u,-.53,z+d*v];
      const shoulder:V3=[x+w*u*(.69+.22*stone()),top*.38-.074,z+d*v*.83];
      const crown:V3=[x+w*(u*k+shift),top,z+d*v*k];
      return chip?[foot,crown]:[foot,shoulder,crown];
    });
    for(let i=0;i<n;i++) {
      const p=ring[i],q=ring[(i+1)%n];
      if(!chip) b.quad(p[0],q[0],q[1],p[1],"slab",mul(c,.71),[.21,.77]);
      const j=chip?0:1;
      b.quad(p[j],q[j],q[j+1],p[j+1],"slab",c,[chip ? .22 : .68,1]);
    }
    b.smooth(start);
    const top=ring.map(row=>row[chip?1:2]);
    for(let i=1;i<n-1;i+=2) b.quad(top[0],top[i],top[i+1],top[i+2],"slab",c);
  };
  for(const x of [131,132.7,135.4,138.9,140,141.6,144.7,146.5,148.8,154,155.4,157,160.8,162,165.7,173.1,175.6,177.1,180.7]) {
    const w=.76+stone()*.88, d=.57+stone()*.51, h=.21+stone()*.49;
    const z=Math.min(-72.02,shoreAt(x)+.77)-d-stone()*.51;
    granite(x,z,w,d,h);
    granite(x+(stone()-.5)*2.6,-72.38-stone()*.55,w*.43,.21+stone()*.17,.06+stone()*.19,true);
  }
  {
    const r=rng(5150);
    for(let x=184;x<300;x+=.9+r()*.9) {
      const s=shoreAt(x), z=Math.max(s-.4,x<256?-73:s)+(r()-.6)*1.6;
      const k=.45+r()*.65, a=r()*6.28;
      if (x > 262 && r() < (x - 262) / 34) continue; const y = -0.4 + r() * 0.15, near = pc && x < 236, n = near ? 9 : 6, ph = r() * 9, c: RGB = mul([0.66, 0.62, 0.55], 0.7 + r() * 0.45), lump = (t: number, h: number) => 1 + 0.2 * Math.sin(t * 2 + ph) + 0.12 * Math.sin(t * 3 + ph * 2.3 + h * 3) + 0.07 * Math.sin(t * 5 - ph + h * 5), rows = (near ? [[-0.2, 1], [0.2, 1.08], [0.6, 0.98], [0.92, 0.72], [1.1, 0.36], [1.14, 0.02]] : [[-0.2, 1], [0.5, 1.02], [0.95, 0.6], [1.1, 0.02]]).map(([h, w]) => Array.from({ length: n }, (_, i): V3 => { const t = -(i / n) * 6.283 + a, g = lump(t, h); return [x + Math.cos(t) * k * w * g, y + h * k * (0.8 + 0.2 * lump(t + 2, h)), z + Math.sin(t) * k * w * g * 0.85]; })); const from = b.P.length / 3; for (let j = 1; j < rows.length; j++) for (let i = 0; i < n; i++) b.quad(rows[j - 1][i], rows[j - 1][(i + 1) % n], rows[j][(i + 1) % n], rows[j][i], "slab", c, [0.45 + (j / rows.length) * 0.5, 0.55 + (j / rows.length) * 0.45]); b.smooth(from);
    }
  }
  void APRON; void clear;
}
