// Puerto Colibrí's taxi in the realistic look: a plain white saloon with the green band and the roof sign of the
// conversations' pictures. Its body is worked out from its outline seen from above and its profile, so the reflections
// run smoothly along it. Front = +x, metres, the wheels on y 0. No make's design, no badges.
import * as THREE from "three";
import { Kit, type RGB, type V3 } from "./kit";
import { looseMaterial, type Tier } from "./materials";

const A = 2.14, B = 0.845, N = 4.4, WX = [1.3, -1.27] as const, WR = 0.312, ARCH = 0.365;
const pw = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ss = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const curve = (p: [number, number][], x: number) => { if (x <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (x <= p[i][0]) { const t = (x - p[i - 1][0]) / (p[i][0] - p[i - 1][0]); return lerp(p[i - 1][1], p[i][1], t * t * (3 - 2 * t) * 0.5 + t * 0.5); } return p[p.length - 1][1]; };
/** The body's outline from above at an angle (0 = the nose, a quarter = the right side, +z). */
const outline = (a: number): [number, number] => [A * pw(Math.cos(a), 2 / N), B * pw(Math.sin(a), 2 / N)];
/** The angle where the outline's side is at x. */
const angle = (x: number) => Math.acos(pw(x / A, N / 2));
const outNormal = (a: number): [number, number] => { const e = 1e-3, p = outline(a - e), q = outline(a + e), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; };
const shoulder = (x: number) => curve([[-2.14, 0.93], [-1.95, 0.965], [-1.5, 0.965], [-0.8, 0.93], [0.6, 0.915], [1.05, 0.9], [1.55, 0.835], [1.95, 0.745], [2.14, 0.66]], x);
/** How far the side lies in from the outline, from the sill (t 0) up to the edge of the bonnet, roof or boot (t 1). */
const SIDE: [number, number, number][] = [[0, 0.1, 0.12], [0.08, 0.035, 0.05], [0.2, 0.012, 0.012], [0.38, 0.004, 0.0], [0.56, 0.0, 0.012], [0.72, 0.004, 0.03], [0.8, 0.012, 0.045], [0.88, 0.036, 0.075], [0.94, 0.07, 0.13], [0.98, 0.11, 0.21], [1, 0.16, 0.3]];
const YT: [number, number][] = [[0, 0], [0.94, 0.94], [0.98, 0.985], [1, 1]];
export function side(a: number, t: number, off = 0): V3 {
  const [x, z] = outline(a), [nx, nz] = outNormal(a), f = Math.abs(nx) ** 1.5; let i = 1; while (i < SIDE.length - 1 && SIDE[i][0] < t) i++;
  const p = SIDE[i - 1], q = SIDE[i], u = (t - p[0]) / (q[0] - p[0]), inn = lerp(lerp(p[1], q[1], u), lerp(p[2], q[2], u), f) - off;
  return [x - nx * inn, 0.2 + (shoulder(x) - 0.2) * curve(YT, t), z - nz * inn];
}
// the cabin: from the waistline up to the roof's edge
const CB = { cx: -0.3, a: 1.37, b: 0.752 }, CR = { cx: -0.44, a: 0.735, b: 0.565 }, NC = 5;
const cabin = (a: number, v: number, off = 0): V3 => { const c = pw(Math.cos(a), 2 / NC), s = pw(Math.sin(a), 2 / NC), bulge = Math.sin(v * Math.PI) * 0.024, x0 = CB.cx + CB.a * c, x1 = CR.cx + CR.a * c, z0 = CB.b * s, z1 = CR.b * s, y0 = shoulder(x0) - 0.012, l = Math.hypot(c, s) || 1; return [lerp(x0, x1, v) + (c / l) * (bulge + off), lerp(y0, 1.425, v * (1.06 - 0.06 * v)) + off * 0.4, lerp(z0, z1, v) + (s / l) * (bulge + off)]; };
const cabinAngle = (x: number) => Math.acos(pw(Math.min(1, Math.max(-1, (x - CB.cx) / CB.a)), NC / 2));

const WHITE: RGB = [0.8, 0.795, 0.775], GREEN: RGB = [0.012, 0.2, 0.105], BLACK: RGB = [0.012, 0.013, 0.014], GREY: RGB = [0.05, 0.052, 0.055];
export function buildTaxi(k: Kit, pc: boolean) {
  const paint = { tint: WHITE }, range = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));
  // ---- the sides, all round, with the wheel arches cut out of them
  const around: number[] = []; { const M = pc ? 236 : 150, raw = range(0, Math.PI * 2, 4000), L = [0]; for (let i = 1; i < raw.length; i++) { const p = outline(raw[i - 1]), q = outline(raw[i]); L.push(L[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); } let j = 0; for (let i = 0; i <= M; i++) { const w = (L[L.length - 1] * i) / M; while (j < L.length - 1 && L[j] < w) j++; around.push(raw[j]); } }
  const ts = [0, 0.04, 0.08, 0.13, 0.2, 0.28, 0.36, 0.44, 0.52, 0.6, 0.68, 0.75, 0.8, 0.84, 0.88, 0.91, 0.94, 0.965, 0.985, 1], P = ts.map((t) => around.map((a) => side(a, t))), m = around.length;
  const inArch = (p: V3) => WX.some((w) => Math.abs(p[2]) > 0.5 && Math.hypot(p[0] - w, p[1] - WR) < ARCH);
  const cut = new Set<number>(); for (let j = 0; j < ts.length - 1; j++) for (let i = 0; i < m - 1; i++) { const c = [P[j][i], P[j][i + 1], P[j + 1][i], P[j + 1][i + 1]]; if (c.filter(inArch).length >= 3 || (c.filter(inArch).length === 2 && inArch([(c[0][0] + c[3][0]) / 2, (c[0][1] + c[3][1]) / 2, c[0][2]]))) cut.add(j * m + i); }
  const Q = P.map((r) => r.map((p): V3 => [...p] as V3)), touched = new Map<string, V3>();
  for (let j = 0; j < ts.length; j++) for (let i = 0; i < m; i++) { const f = [[j - 1, i - 1], [j - 1, i], [j, i - 1], [j, i]].filter(([a, b]) => a >= 0 && b >= 0 && a < ts.length - 1 && b < m - 1), n = f.filter(([a, b]) => cut.has(a * m + b)).length; if (n && n < f.length && j > 0) { const p = Q[j][i], w = WX[Math.abs(p[0] - WX[0]) < Math.abs(p[0] - WX[1]) ? 0 : 1], d = Math.hypot(p[0] - w, p[1] - WR) || 1; p[0] = w + ((p[0] - w) / d) * ARCH; p[1] = WR + ((p[1] - WR) / d) * ARCH; touched.set(j + "," + i, p); } }
  k.grid("paint", Q, { ...paint, flip: true }); // (seen from outside the outline runs left)
  const piece = k.pieces[k.pieces.length - 1], keep: number[] = []; for (let q = 0; q < piece.idx.length; q += 6) { const c = q / 6, w = m - 1; if (!cut.has(Math.floor(c / w) * m + (c % w))) keep.push(...piece.idx.slice(q, q + 6)); } piece.idx = keep;
  for (const w of WX) for (const s of [-1, 1]) { // the arches' lips and the dark wells behind
    const arc = range(-0.42, Math.PI + 0.42, 22).map((a): [number, number] => [w + Math.cos(a) * ARCH, WR + Math.sin(a) * ARCH]), zAt = (x: number) => s * (Math.abs(side(angle(Math.min(1.95, Math.max(-1.95, x))), 0.5)[2]) - 0.002), g = (r: number, z: (x: number) => number) => arc.map(([x, y]): V3 => { const X = w + (x - w) * r, Y = WR + (y - WR) * r; return [X, Y, z(x)]; });
    k.grid("trim", [g(1.0, zAt), g(0.985, (x) => zAt(x) - s * 0.02), g(1.03, () => s * 0.45)], { tint: BLACK, flip: s < 0 }); k.grid("trim", [g(1.03, () => s * 0.45), g(0.05, () => s * 0.44)], { tint: BLACK, flip: s < 0 });
  }
  // ---- bonnet, scuttle and boot
  const half = range(0.0005, Math.PI - 0.0005, pc ? 72 : 46), cap = half.map((a) => { const p = side(a, 1), row: V3[] = []; const n = pc ? 14 : 9; for (let j = 0; j <= n; j++) { const u = 1 - (2 * j) / n; row.push([p[0], p[1] + 0.045 * (1 - u * u) * ss(0, 0.5, Math.abs(p[2])), p[2] * u]); } return row; });
  k.grid("paint", cap, paint);
  // ---- the cabin: pillars, rails, glass, roof
  const strip = (mat: string, a0: number, a1: number, v0: number, v1: number, n: number, mv: number, tint: RGB, off = 0) => { for (const s of [1, -1]) k.grid(mat, range(v0, v1, mv).map((v) => range(a0, a1, n).map((a): V3 => { const p = cabin(a, v, off); return [p[0], p[1], p[2] * s]; })), { tint, flip: s > 0 }); };
  const aF = 0.62, aA = cabinAngle(0.83), aB0 = cabinAngle(-0.37), aB1 = cabinAngle(-0.45), aC = cabinAngle(-1.24), aR = Math.PI - 0.6;
  strip("paint", aF, aA, 0, 1, 5, 8, WHITE); strip("trim", aB0, aB1, 0, 1, 2, 6, BLACK); strip("paint", aC, aR, 0, 1, 10, 8, WHITE); strip("paint", aA, aC, 0.93, 1, 30, 2, WHITE); strip("trim", aA, aC, 0, 0.05, 30, 1, BLACK, 0.004); strip("trim", aA, aC, 0.905, 0.935, 30, 1, BLACK, 0.003);
  for (const [a, b] of [[-aF, aF], [Math.PI - (Math.PI - aR), Math.PI + (Math.PI - aR)]]) { const full = (mat: string, v0: number, v1: number, n: number, tint: RGB, off: number, t = 0) => k.grid(mat, range(v0, v1, 6).map((v) => range(a + t, b - t, n).map((q) => cabin(q, v, off))), { tint, flip: true }); full("paint", 0.945, 1, 20, WHITE, 0); full("trim", 0, 0.05, 20, BLACK, 0.002); full("glass", 0.045, 0.95, 20, [1, 1, 1], 0.001); full("trim", 0.9, 0.95, 20, BLACK, 0.003); }
  strip("glass", aA, aB0, 0.045, 0.91, 14, 6, [1, 1, 1], -0.004); strip("glass", aB1, aC, 0.045, 0.91, 12, 6, [1, 1, 1], -0.004);
  strip("trim", aF - 0.03, aF + 0.03, 0.03, 0.95, 1, 6, BLACK, 0.004); strip("trim", aR - 0.03, aR + 0.03, 0.03, 0.95, 1, 6, BLACK, 0.004); strip("trim", cabinAngle(-0.93), cabinAngle(-0.96), 0.03, 0.91, 1, 4, BLACK, 0.001);
  k.grid("paint", range(0.0005, Math.PI - 0.0005, 40).map((a) => { const p = cabin(a, 1), row: V3[] = []; for (let j = 0; j <= 10; j++) { const u = 1 - j / 5; row.push([p[0], p[1] + 0.052 * (1 - u * u) * ss(0, 0.45, Math.abs(p[2])) + 0.012 * ss(0, 0.3, Math.abs(p[2])), p[2] * u]); } return row; }), paint);
  // ---- lines, band, lamps, plates: thin patches on the same surfaces
  const patch = (mat: string, a0: number, a1: number, t0: number | ((q: number) => number), t1: number | ((q: number) => number), n: number, mt: number, o: { tint?: RGB; off?: number; both?: boolean } = {}) => { const f = (v: typeof t0, q: number) => (typeof v === "number" ? v : v(q)); for (const s of o.both === false ? [1] : [1, -1]) { k.grid(mat, range(0, 1, mt).map((w) => range(a0, a1, n).map((a, i): V3 => { const q = i / n, p = side(a, lerp(f(t0, q), f(t1, q), w), o.off ?? 0.0015); return [p[0], p[1], p[2] * s]; })), { tint: o.tint ?? [1, 1, 1], flip: s > 0 }); const g = k.pieces[k.pieces.length - 1]; const W = g.w, H = g.h; for (let i = 0; i < g.uv.length; i += 2) { g.uv[i] = g.uv[i] / W; g.uv[i + 1] = g.uv[i + 1] / H; if (s > 0) g.uv[i] = 1 - g.uv[i]; } } };
  const bandAt = (x0: number, x1: number, n: number) => patch("paint", angle(x0), angle(x1), 0.43, 0.6, n, 2, { tint: GREEN, off: 0.0012 }); bandAt(0.9, -0.88, 24); bandAt(1.72, 1.69, 1); patch("paint", angle(1.98), angle(1.69), 0.43, 0.6, 8, 2, { tint: GREEN }); patch("paint", angle(0.93), angle(0.9), 0.43, 0.6, 1, 2, { tint: GREEN }); patch("paint", angle(-1.66), angle(-2.09), 0.43, 0.6, 10, 2, { tint: GREEN });
  const seam = (x: number, t0: number, t1: number, bend = 0) => { for (const s of [1, -1]) k.grid("trim", range(t0, t1, 10).map((t) => [-0.0028, 0.0028].map((d): V3 => { const p = side(angle(x + bend * (1 - ss(0.35, 0.8, t)) + d), t, 0.0022); return [p[0], p[1], p[2] * s]; })), { tint: BLACK, flip: s > 0 }); };
  seam(0.86, 0.12, 0.99); seam(-0.41, 0.12, 0.985); seam(-1.12, 0.5, 0.97, 0.2); patch("trim", angle(0.86), angle(-0.9), 0.117, 0.123, 20, 1, { tint: BLACK, off: 0.0022 }); patch("trim", angle(1.62), angle(-1.6), 0.0, 0.055, 30, 1, { tint: GREY, off: 0.002 });
  patch("lamp", 0.3, 0.74, (q) => 0.66 + q * 0.06, (q) => 0.845 + q * 0.03, 12, 4, { off: 0.004 }); patch("tail", Math.PI - 0.74, Math.PI - 0.3, 0.66, 0.9, 12, 4, { off: 0.004 });
  patch("trim", -0.24, 0.24, 0.655, 0.79, 14, 2, { tint: BLACK, off: 0.003, both: false }); for (let i = 0; i < 4; i++) patch("metal", -0.225, 0.225, 0.672 + i * 0.03, 0.684 + i * 0.03, 12, 1, { tint: [0.6, 0.61, 0.62], off: 0.008, both: false });
  patch("trim", -0.42, 0.42, 0.17, 0.36, 16, 2, { tint: BLACK, off: 0.003, both: false }); patch("trim", 0.5, 0.66, 0.2, 0.34, 4, 2, { tint: BLACK, off: 0.003 }); patch("trim", Math.PI - 0.5, Math.PI + 0.5, 0.02, 0.2, 14, 1, { tint: GREY, off: 0.003, both: false });
  patch("plate", -0.075, 0.075, 0.41, 0.56, 4, 1, { off: 0.012, both: false }); patch("plate", Math.PI - 0.075, Math.PI + 0.075, 0.66, 0.81, 4, 1, { off: 0.012, both: false });
  patch("door", angle(0.72), angle(-0.3), 0.6, 0.84, 6, 1, { off: 0.002 });
  for (const s of [1, -1]) { // bonnet and boot edges, handles, mirrors
    const top = (x: number, z: number): V3 => { const p = side(angle(x), 1), u = z / Math.max(0.05, Math.abs(p[2])); return [x, p[1] + 0.045 * (1 - u * u) + 0.0015, z * s]; };
    k.grid("trim", [0, 0.006].map((d) => range(1.02, 1.93, 14).map((x) => top(x, 0.6 - d - ss(1.5, 1.95, x) * 0.14))), { tint: BLACK, flip: s < 0 }); k.grid("trim", [0, 0.006].map((d) => range(-2.0, -1.62, 6).map((x) => top(x, 0.58 - d - ss(-1.85, -2.05, x) * 0.1))), { tint: BLACK, flip: s < 0 });
    for (const x of [-0.24, -0.98]) { const p = side(angle(x), 0.845); k.at(p[0], p[1] - 0.015, p[2] * s, 0, () => { k.box("paint", 0, 0, 0.018 * s, 0.17, 0.03, 0.03, { tint: WHITE, bevel: 0.01, skip: "" }); k.box("trim", 0, -0.012, 0.002 * s, 0.12, 0.05, 0.006, { tint: BLACK, skip: "" }); }); }
    k.at(0.8, 0.93, 0.865 * s, 0, () => { const e = (rx: number, ry: number, rz: number, cx: number, cy: number, cz: number, mat: string, tint: RGB) => k.grid(mat, range(-Math.PI / 2, Math.PI / 2, 8).map((v) => range(0, Math.PI * 2, 14).map((u): V3 => [cx + rx * pw(Math.cos(v), 0.7) * pw(Math.cos(-u), 0.75), cy + ry * pw(Math.sin(v), 0.8), cz + rz * pw(Math.cos(v), 0.7) * pw(Math.sin(-u), 0.75)])), { tint }); e(0.075, 0.078, 0.115, 0, 0.06, 0.05 * s, "paint", WHITE); k.rect("mirror", [-0.078, 0.0, (0.05 - 0.09) * s + (s < 0 ? -0.0 : 0)], [0, 0, 0.18 * s], [0, 0.12, 0], { tint: [0.8, 0.82, 0.85], flip: s < 0 }); k.box("trim", 0.01, -0.02, -0.05 * s, 0.09, 0.05, 0.1, { tint: BLACK, bevel: 0.015, skip: "" }); });
    k.tube("trim", [[1.0, 0.935, 0.12 * s + 0.2], [0.86, 1.005, 0.3 * s + 0.12], [0.72, 1.09, 0.42 * s + 0.1]], 0.008, 5, { tint: BLACK });
  }
  k.grid("trim", [range(-0.55, 0.55, 8).map((z): V3 => [1.93 + 0.0, 0.0, z]).map(([, , z]): V3 => { const p = side(angle(1.93), 1); return [1.935 - (z * z) * 0.12, p[1] + 0.03, z]; }), range(-0.55, 0.55, 8).map((z): V3 => { const p = side(angle(1.93), 1); return [1.929 - (z * z) * 0.12, p[1] + 0.033, z]; })], { tint: BLACK, flip: true });
  // ---- inside: seats, dashboard, wheel; the floor
  const seat = (x: number, z: number, w: number) => { k.box("seat", x, 0.42, z, 0.5, 0.2, w, { tint: GREY, bevel: 0.05 }); k.at(x - 0.26, 0.55, z, 0, () => { k.grid("seat", [[-0.02, 0], [0.07, 0.02], [0.06, 0.5], [0.02, 0.58], [-0.05, 0.56], [-0.07, 0.05]].map(([a, b]) => range(-w / 2, w / 2, 6).map((q): V3 => [a - b * 0.28, b, -q])), { tint: GREY, flip: true }); for (const q of w > 0.7 ? [-0.38, 0.38] : [0]) k.box("seat", -0.21, 0.62, q, 0.1, 0.18, 0.26, { tint: GREY, bevel: 0.045, skip: "" }); }); };
  seat(0.14, 0.36, 0.48); seat(0.14, -0.36, 0.48); seat(-0.78, 0, 1.2); k.box("trim", 0.74, 0.62, 0, 0.42, 0.3, 1.36, { tint: [0.025, 0.026, 0.028], bevel: 0.07, skip: "" }); k.box("trim", -0.3, 0.2, 0, 2.7, 0.2, 1.36, { tint: BLACK, skip: "" }); k.box("trim", 0, 0.17, 0, 3.9, 0.04, 1.3, { tint: BLACK, skip: "" });
  k.at(0.5, 0.86, -0.36, 0, () => k.tube("trim", range(0, Math.PI * 2, 18).map((a): V3 => [Math.sin(a) * 0.07, Math.sin(a) * 0.17, Math.cos(a) * 0.185]), 0.014, 6, { tint: BLACK })); k.box("trim", 0.42, 1.26, 0, 0.03, 0.06, 0.2, { tint: BLACK, bevel: 0.01, skip: "" });
  // ---- wheels: tyre, rim with its spokes, disc
  for (const w of WX) for (const s of [-1, 1]) k.at(w, WR - 0.004, s * 0.725, s > 0 ? 0 : Math.PI, () => {
    const turn = (mat: string, prof: [number, number][], seg: number, tint: RGB) => k.grid(mat, prof.map(([r, z]) => range(0, Math.PI * 2, seg).map((a): V3 => [Math.cos(a) * r, Math.sin(a) * r, z])), { tint });
    turn("rubber", [[0.2, -0.09], [0.27, -0.098], [0.302, -0.085], [WR, -0.05], [WR, 0.05], [0.302, 0.085], [0.272, 0.099], [0.215, 0.094], [0.2, 0.086]], pc ? 40 : 26, [0.022, 0.022, 0.023]);
    turn("metal", [[0.2, 0.086], [0.208, 0.095], [0.198, 0.092], [0.188, 0.06], [0.185, 0.0]], pc ? 40 : 26, [0.42, 0.43, 0.44]); turn("trim", [[0.19, 0.02], [0.02, 0.02]], 20, BLACK); turn("metal", [[0.125, 0.035], [0.03, 0.035]], 24, [0.2, 0.2, 0.2]);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; const v = (r: number, d: number, z: number): V3 => [Math.cos(a) * r - Math.sin(a) * d, Math.sin(a) * r + Math.cos(a) * d, z]; k.grid("metal", [[0.05, 0.03, 0.078], [0.12, 0.022, 0.082], [0.196, 0.034, 0.088]].map(([r, d, z]) => [v(r, -d, z - 0.02), v(r, -d * 0.7, z), v(r, d * 0.7, z), v(r, d, z - 0.02)]), { tint: [0.5, 0.51, 0.52], flip: true }); }
    turn("metal", [[0.062, 0.07], [0.055, 0.092], [0.0, 0.096]], 18, [0.5, 0.51, 0.52]);
  });
  // ---- the roof sign
  k.at(-0.28, 1.478, 0, 0, () => { k.grid("signside", [[0.13, 0], [0.09, 0.17]].map(([x, y]) => [[x, y, 0.33 - y * 0.2], [x, y, -0.33 + y * 0.2]] as V3[]), { tint: [1, 1, 1] }); k.grid("signside", [[-0.13, 0], [-0.09, 0.17]].map(([x, y]) => [[x, y, -0.33 + y * 0.2], [x, y, 0.33 - y * 0.2]] as V3[]), { tint: [1, 1, 1] });
    for (const g of k.pieces.slice(-2)) for (let i = 0; i < 4; i++) { g.uv[i * 2] = i % 2; g.uv[i * 2 + 1] = i > 1 ? 1 : 0; }
    for (const s of [1, -1]) k.grid("paint", [[[-0.13 * s, 0, 0.33 * s], [0.13 * s, 0, 0.33 * s]], [[-0.09 * s, 0.17, 0.296 * s], [0.09 * s, 0.17, 0.296 * s]]], paint); k.rect("paint", [-0.09, 0.17, 0.296], [0.18, 0, 0], [0, 0, -0.592], paint); k.box("trim", 0, -0.03, 0, 0.3, 0.035, 0.72, { tint: BLACK, bevel: 0.01, skip: "" }); });
}

const draw = (w: number, h: number, f: (x: CanvasRenderingContext2D) => void) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d")!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const FONT = "'Nunito', 'Helvetica Neue', Arial, sans-serif";
/** The taxis at `places` (x, z, turn), one set of draw calls for all of them. */
export function makeTaxis(tier: Tier, places: [number, number, number][]): THREE.Group {
  const k = new Kit(), pc = tier === "pc"; buildTaxi(k, pc); k.pack(1024);
  const dust = (sh: THREE.WebGLProgramParametersWithUniforms) => { sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vL;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvL = position;"); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vL; float dh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float dn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(dh(i), dh(i + vec2(1.,0.)), f.x), mix(dh(i + vec2(0.,1.)), dh(i + vec2(1.,1.)), f.x), f.y); }")
    .replace("#include <color_fragment>", "#include <color_fragment>\nfloat du = smoothstep(.62, .2, vL.y + (dn(vL.xy * 9. + vL.z) - .5) * .22) * .55 + dn(vL.xz * 14. + vL.y * 9.) * .05; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34,.27,.19), du); diffuseColor.rgb *= smoothstep(-.12, .3, vL.y) * .55 + .45;")
    .replace("#include <clearcoat_normal_fragment_begin>", "#include <clearcoat_normal_fragment_begin>").replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= 1. - du * .9; material.clearcoatRoughness = mix(material.clearcoatRoughness, .5, du * .7);\n#endif"); };
  const M: Record<string, THREE.Material> = {
    paint: looseMaterial({ tier }, { physical: true, vertexColors: true, roughness: 0.5, clearcoat: 1, clearcoatRoughness: 0.045, envMapIntensity: 1 }, dust, "paint"),
    trim: looseMaterial({ tier }, { vertexColors: true, roughness: 0.55 }), rubber: looseMaterial({ tier }, { vertexColors: true, roughness: 0.85, envMapIntensity: 0.5 }), seat: looseMaterial({ tier }, { vertexColors: true, roughness: 0.9, envMapIntensity: 0.4 }),
    metal: looseMaterial({ tier }, { vertexColors: true, roughness: 0.32, metalness: 0.9 }), mirror: looseMaterial({ tier }, { vertexColors: true, roughness: 0.03, metalness: 1 }),
    glass: looseMaterial({ tier }, { physical: true, color: "#0a0f0f", roughness: 0.03, ior: 1.75, transparent: true, opacity: 0.55, envMapIntensity: 1.15, side: THREE.DoubleSide }),
    lamp: looseMaterial({ tier }, { physical: true, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.02, map: draw(512, 256, (x) => { const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "#c9ced1"); g.addColorStop(1, "#7f878b"); x.fillStyle = g; x.fillRect(0, 0, 512, 256); for (const [cx, r] of [[170, 88], [345, 80]]) { const q = x.createRadialGradient(cx, 130, 4, cx, 130, r); q.addColorStop(0, "#fff"); q.addColorStop(0.24, "#fdfcf5"); q.addColorStop(0.3, "#59636a"); q.addColorStop(0.62, "#cdd5d9"); q.addColorStop(0.9, "#eef2f3"); q.addColorStop(1, "#4a5257"); x.fillStyle = q; x.beginPath(); x.arc(cx, 130, r, 0, 7); x.fill(); } x.fillStyle = "#e08a1f"; x.fillRect(446, 40, 50, 170); x.strokeStyle = "#15181a"; x.lineWidth = 14; x.strokeRect(4, 4, 504, 248); }) }),
    tail: looseMaterial({ tier }, { physical: true, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.02, map: draw(256, 256, (x) => { x.fillStyle = "#8d0d10"; x.fillRect(0, 0, 256, 256); x.strokeStyle = "rgba(255,90,80,.35)"; x.lineWidth = 3; for (let i = 0; i < 256; i += 12) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); } x.fillStyle = "#e9e4dc"; x.fillRect(20, 96, 216, 46); x.fillStyle = "#d9791a"; x.fillRect(20, 24, 216, 56); x.strokeStyle = "#1a0506"; x.lineWidth = 10; x.strokeRect(3, 3, 250, 250); }) }),
    plate: looseMaterial({ tier }, { roughness: 0.5, map: draw(512, 256, (x) => { x.fillStyle = "#f1efe8"; x.fillRect(0, 0, 512, 256); x.fillStyle = "#1c7a55"; x.fillRect(0, 0, 512, 52); x.fillStyle = "#fff"; x.textAlign = "center"; x.font = `800 34px ${FONT}`; x.fillText("PUERTO COLIBRÍ", 256, 38); x.fillStyle = "#16181a"; x.font = `800 128px ${FONT}`; x.fillText("A·027·PC", 256, 188, 480); x.strokeStyle = "#1c7a55"; x.lineWidth = 8; x.strokeRect(6, 6, 500, 244); }) }),
    door: looseMaterial({ tier }, { roughness: 0.45, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, map: draw(1024, 256, (x) => { x.clearRect(0, 0, 1024, 256); x.fillStyle = "#0f6a48"; x.textAlign = "center"; x.font = `900 150px ${FONT}`; x.fillText("TAXI  027", 512, 150, 900); x.font = `700 52px ${FONT}`; x.fillText("SITIO AEROPUERTO · PUERTO COLIBRÍ", 512, 222, 940); }) }),
    signside: looseMaterial({ tier }, { roughness: 0.4, emissive: "#ffffff", emissiveIntensity: 0.06, map: draw(512, 160, (x) => { x.fillStyle = "#f3f1ea"; x.fillRect(0, 0, 512, 160); x.fillStyle = "#14704c"; x.beginPath(); x.roundRect(22, 16, 468, 128, 22); x.fill(); x.fillStyle = "#fff"; x.textAlign = "center"; x.font = `900 104px ${FONT}`; x.fillText("TAXI", 256, 118); }) }),
  };
  const src = k.build((n) => M[n] ?? M.trim, 1024), g = new THREE.Group();
  for (const o of src.children as THREE.Mesh[]) {
    const im = new THREE.InstancedMesh(o.geometry, o.material, places.length); places.forEach(([x, z, a], i) => im.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(x, 0.035, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a), new THREE.Vector3(1, 1, 1))));
    im.name = "taxi-" + o.name; const n = o.name.replace("real-", ""); im.castShadow = !["glass", "door", "plate"].includes(n); im.receiveShadow = true; if (n === "glass") im.renderOrder = 5; im.computeBoundingSphere(); g.add(im);
  }
  return g;
}
