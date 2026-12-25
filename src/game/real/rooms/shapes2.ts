// More shapes for walls and feasts: plates on a wall, strings of cut paper.
import type { Kit, PieceOpts, RGB, V3 } from "../kit";
import { rng } from "../kit";
import { hex, mul, type RoomSet } from "./set";

/** A turned shape whose axis comes out of a wall (in a wall's frame): [radius, how far out]. */
export function dish(k: Kit, mat: string, x: number, y: number, z: number, prof: [number, number][], seg = 24, o: PieceOpts = {}) { k.grid(mat, prof.map(([r, h]) => Array.from({ length: seg + 1 }, (_, i): V3 => { const a = -(i / seg) * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z + h]; })), o); }
const PAPER = ["#e0256b", "#f28c1e", "#1fa7a0", "#f5c518", "#7a3fa0", "#2f9e4f", "#e8452c"].map(hex);
type P2 = [number, number];
/** Papel picado: a string from `a` to `b`, `sag` deep, with `n` sheets of cut paper (400 triangles each with both sides, phones too: a feast without its flags is a bare string). */
export function bunting(R: RoomSet, a: V3, b: V3, sag: number, n: number, first = 0, breeze = false) {
  const { k } = R, L = Math.hypot(b[0] - a[0], b[2] - a[2]), U: V3 = [(b[0] - a[0]) / L, 0, (b[2] - a[2]) / L], at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t], r = rng(n + first * 7); k.tube("linen", Array.from({ length: 25 }, (_, i) => at(i / 24)), 0.004, 5, { tint: [0.85, 0.82, 0.75], lm: 2 });
  const w = (L / n) * 0.86, h = w * 0.72; for (let i = 0; i < n; i++) { const t0 = (i + 0.07) / n, p = at(t0), q = at((i + 0.93) / n), c: RGB = mul(PAPER[(i * 3 + first) % PAPER.length], 1.75) /* (thin paper: the light comes through) */, lean = (r() - 0.5) * 0.16, V: V3 = [-U[2] * lean, -1, U[0] * lean], u: V3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], out: P2[] = [[0, 0]], m = 7; for (let j = 0; j <= m * 4; j++) { const x = j / (m * 4), y = h * (0.92 + 0.08 * Math.abs(Math.sin(x * m * Math.PI))); out.push([x * w, y]); } out.push([w, 0]);
    const holes: P2[][] = [], dia = (x: number, y: number, a1: number, b1: number) => holes.push([[x - a1, y], [x, y - b1], [x + a1, y], [x, y + b1]]), petal = (cx: number, cy: number, a0: number, l: number, wd: number, s: number) => { const C = Math.cos(a0), S = Math.sin(a0), f = (e: number, g: number): P2 => [cx + C * e - S * g, cy + S * e + C * g]; holes.push([f(s, 0), f(s + l * 0.45, -wd), f(s + l, 0), f(s + l * 0.45, wd)]); };
    for (let j = 0; j < 8; j++) petal(w / 2, h * 0.5, (j / 8) * Math.PI * 2 + (i % 2) * 0.39, h * 0.2, h * 0.055, h * 0.09); for (const s of [-1, 1]) { for (let j = 0; j < 3; j++) petal(w / 2 + s * w * 0.33, h * 0.48, (j - 1) * 0.75 + (s > 0 ? 0 : Math.PI), h * 0.13, h * 0.035, h * 0.035); } for (let j = 0; j < 9; j++) dia(w * (0.1 + j * 0.1), h * 0.12, w * 0.022, h * 0.035); for (let j = 0; j < 7; j++) dia(w * ((j + 0.5) / 7), h * 0.87, w * 0.026, h * 0.045);
    // (both sides, since one walks under it)
    if (breeze) {
      // Keep the string still. The cut edges curl away from it.
      const turn = r() * 5, lift = 0.12 + r() * 0.46;
      for (const flip of [true, false]) {
        k.poly("linen", p, u, V, out, holes, { tint: c, lm: 9, flip });
        const { pos, nor, st } = k.pieces[k.pieces.length - 1];
        for (let j = 0; j < pos.length / 3; j++) {
          const t = st[j * 2 + 1], a = turn + st[j * 2] * 5.5, b = lift + 0.23 * Math.sin(a);
          const d = h * t * t * b, dx = h / w * t * t * 1.265 * Math.cos(a), dy = lean + 2 * t * b;
          pos[j * 3] -= U[2] * d; pos[j * 3 + 1] += d * b * 0.52; pos[j * 3 + 2] += U[0] * d;
          const m = (flip ? 1 : -1) / Math.hypot(dx, dy, 1);
          nor[j * 3] = (-U[2] - dx * U[0]) * m; nor[j * 3 + 1] = dy * m; nor[j * 3 + 2] = (U[0] - dx * U[2]) * m;
        }
      }
      continue;
    }
    k.poly("linen", p, u, V, out, holes, { tint: c, lm: 9, flip: true }); k.poly("linen", [q[0], q[1], q[2]], [-u[0], -u[1], -u[2]], V, out, holes, { tint: c, lm: 9, flip: true }); }
}
