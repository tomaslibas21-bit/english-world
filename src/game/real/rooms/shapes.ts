// Shapes that furniture is made of, beyond the kit's own (kit.ts): cushions, bent boards, vessels.
import type { Kit, PieceOpts, RGB, V3 } from "../kit";

const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
/** A smooth line through points: `n` steps between two of them. */
export function curve(p: V3[], n = 6): V3[] { const o: V3[] = [], q = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))]; for (let i = 0; i < p.length - 1; i++) for (let j = 0; j < n; j++) { const t = j / n, a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2); o.push([0, 1, 2].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t * t * t)) as V3); } o.push(p[p.length - 1]); return o; }
/** A cushion, a loaf, a stone: a box whose edges are round (`e` 0.2 nearly a box, 1 an egg), its top puffed up by `puff` metres. */
export function soft(k: Kit, mat: string, cx: number, y0: number, cz: number, w: number, h: number, d: number, o: PieceOpts & { e?: number; ev?: number; seg?: number; rows?: number; puff?: number; at?: (p: V3, u: number, v: number) => V3; /** how many rows from below nobody sees */ from?: number } = {}) {
  const { e = 0.35, ev = e, seg = 24, rows = 10, puff = 0, at, from = 0, ...q } = o, pw = (x: number, n: number) => Math.sign(x) * Math.abs(x) ** n, R: V3[][] = [];
  for (let j = from; j <= rows; j++) { const a = -Math.PI / 2 + (j / rows) * Math.PI, c = pw(Math.cos(a), ev), s = pw(Math.sin(a), ev); R.push(Array.from({ length: seg + 1 }, (_, i): V3 => { const b = -(i / seg) * Math.PI * 2, X = pw(Math.cos(b), e), Z = pw(Math.sin(b), e), p: V3 = [cx + (X * c * w) / 2, y0 + h / 2 + (s * h) / 2 + (s > 0 ? puff * (1 - (X * c) ** 2) * (1 - (Z * c) ** 2) : 0), cz + (Z * c * d) / 2]; return at ? at(p, i / seg, j / rows) : p; })); }
  k.grid(mat, R, q);
}
/** A board bent along a line: `w` wide in the direction `side`, `t` thick; its ends closed. */
export function board(k: Kit, mat: string, path: V3[], side: V3, w: number | ((t: number) => number), t: number, o: PieceOpts = {}) {
  const S = unit(side), n = path.length, W = typeof w === "number" ? () => w : w, C = path.map((p, i) => { const T = unit(add(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)], -1)), N = unit(cross(T, S)), a = W(i / (n - 1)) / 2; return [add(add(p, S, -a), N, -t / 2), add(add(p, S, a), N, -t / 2), add(add(p, S, a), N, t / 2), add(add(p, S, -a), N, t / 2)]; });
  for (let f = 0; f < 4; f++) k.grid(mat, C.map((c) => [c[f], c[(f + 1) % 4]]), f % 2 ? { rims: true, ...o, lm: (o.lm ?? k.opts.lm ?? 8) * 0.5 } : { rims: true, ...o });
  const a = C[0], b = C[n - 1]; k.grid(mat, [[a[3], a[2]], [a[0], a[1]]], o); k.grid(mat, [[b[0], b[1]], [b[3], b[2]]], o);
}
/** A turned leg or post from `a` to `b` (they may lean): [radius, share of the length] along it. */
export function turned(k: Kit, mat: string, a: V3, b: V3, prof: [number, number][], seg = 10, o: PieceOpts = {}) { const T = unit(add(b, a, -1)), X = unit(cross(Math.abs(T[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], T)), Z = cross(T, X); k.grid(mat, prof.map(([r, t]) => Array.from({ length: seg + 1 }, (_, i): V3 => { const q = (i / seg) * Math.PI * 2, c = Math.cos(q) * r, s = Math.sin(q) * r, m = add(a, add(b, a, -1), t); return [m[0] + X[0] * c + Z[0] * s, m[1] + X[1] * c + Z[1] * s, m[2] + X[2] * c + Z[2] * s]; })), o); }
/** A round plate or table top with a rounded edge: radius, thickness. */
export function round(k: Kit, mat: string, x: number, y: number, z: number, r: number, t: number, o: PieceOpts & { seg?: number; edge?: string; edgeTint?: RGB } = {}) {
  const { seg = 32, edge, edgeTint, ...q } = o, b = Math.min(t * 0.4, r * 0.2), rim: [number, number][] = [[r - b, 0], [r, b], [r, t - b], [r - b, t]]; k.lathe(edge ?? mat, x, y, z, rim, seg, edge ? { ...q, tint: edgeTint } : q);
  // (the flat top as one piece, so its grain runs straight across)
  const ring = (R: number): [number, number][] => Array.from({ length: seg }, (_, i) => { const a = (i / seg) * Math.PI * 2; return [Math.cos(a) * R, Math.sin(a) * R]; }); k.poly(mat, [x, y + t, z], [1, 0, 0], [0, 0, -1], ring(r - b), [], q); k.poly(edge ?? mat, [x, y, z], [1, 0, 0], [0, 0, 1], ring(r - b), [], { ...q, lm: 4, ...(edge ? { tint: edgeTint } : {}) });
}
/** A flat round piece, seen from above (its light has no seam). */
export const disc = (k: Kit, mat: string, x: number, y: number, z: number, r: number, o: PieceOpts & { seg?: number } = {}) => { const { seg = 18, ...q } = o; k.poly(mat, [x, y, z], [1, 0, 0], [0, 0, -1], Array.from({ length: seg }, (_, i): [number, number] => [Math.cos((i / seg) * Math.PI * 2) * r, Math.sin((i / seg) * Math.PI * 2) * r]), [], q); };
/** Something turned on a wheel, hollow: the outside from the bottom up, the wall's thickness, how deep it is filled and with what. */
export function vessel(k: Kit, mat: string, x: number, y: number, z: number, prof: [number, number][], wall: number, o: PieceOpts & { seg?: number; fill?: { at: number; mat?: string; tint: RGB } } = {}) {
  const { seg = 16, fill, ...q } = o, top = prof[prof.length - 1], inner = prof.slice().reverse().filter(([, h]) => h > wall).map(([r, h]): [number, number] => [Math.max(0.001, r - wall), h]); k.lathe(mat, x, y, z, [[prof[0][0] * 0.6, 0], ...prof, [top[0] - wall * 0.5, top[1] + wall * 0.35], ...inner], seg, q); if (!fill) disc(k, mat, x, y + wall, z, Math.max(0.001, prof[0][0] - wall * 0.5), { ...q, seg });
  if (fill) { let r = prof[0][0]; for (let i = 1; i < prof.length; i++) { const [r0, h0] = prof[i - 1], [r1, h1] = prof[i]; if (fill.at >= h0 && fill.at <= h1) r = r0 + ((r1 - r0) * (fill.at - h0)) / Math.max(1e-6, h1 - h0); } disc(k, fill.mat ?? "gloss", x, y + fill.at, z, r - wall * 0.8, { ...q, tint: fill.tint, seg }); }
}
/** A handle, a wire: a bent rod. */
export const rod = (k: Kit, mat: string, p: V3[], r: number, o: PieceOpts & { seg?: number; steps?: number } = {}) => { const { seg = 6, steps = 5, ...q } = o; k.tube(mat, p.length > 2 ? curve(p, steps) : p, r, seg, q); };
/** A front of upright half-round staves, `n` of them from x0, z0 in steps of dx, dz (one of the two is 0), seen from the right-hand side of that way turned out. */
export function staves(k: Kit, mat: string, x0: number, z0: number, dx: number, dz: number, n: number, y0: number, y1: number, tint: (i: number) => RGB, o: PieceOpts & { bulge?: number } = {}) { const { bulge = 0.7, ...q } = o, s = Math.hypot(dx, dz) * 0.5, U: V3 = [dx / (2 * s), 0, dz / (2 * s)], N: V3 = [-U[2], 0, U[0]]; for (let i = 0; i < n; i++) { const X = x0 + dx * (i + 0.5), Z = z0 + dz * (i + 0.5); k.grid(mat, [y0, y1].map((y) => Array.from({ length: 7 }, (_, j): V3 => { const a = Math.PI - (j / 6) * Math.PI, u = Math.cos(a) * s, v = Math.sin(a) * s * bulge; return [X + U[0] * u + N[0] * v, y, Z + U[2] * u + N[2] * v]; })), { lm: 9, rot: true, off: [i * 0.37, 0], ...q, tint: tint(i) }); } }
