// When a leaf or a piece of cloth bends, the weave and the light stay with it.
import { Kit, type Piece, type V3 } from "../kit";
import { curves } from "./curves";
import { KIND } from "./greens";
import type { RoomSet } from "./set";

export function normals(p: Piece) {
  const k = new Kit(), n = p.wide!;
  k.grid(p.mat, Array.from({ length: p.pos.length / 3 / n }, (_, j) => Array.from({ length: n }, (_, i) => p.pos.slice(3 * (j * n + i), 3 * (j * n + i + 1)) as V3)), { flip: p.o.flip });
  p.nor = k.pieces[0].nor;
}

/** Light through the edges. Vary how far each leaf hangs under its own weight. */
export function windowLeaves(R: RoomSet) {
  const first = R.detail, k = R.k;
  R.detail = function* (phone) {
    if (first) yield* first(phone);
    else yield* curves(k, phone);
    for (let i = 0; i < k.pieces.length; i++) {
      if (i % 2048 === 2047) yield;
      const p = k.pieces[i], n = p.wide, v = p.pos;
      if (!n || p.mat !== "leafy2" || p.o.gone || (phone && p.o.pc) || Math.abs(v[0]) > R.w / 2 || Math.abs(v[2]) > R.d / 2) continue;
      const kind = Math.floor(p.uv[0]), sword = kind === KIND.sword;
      if (!sword && kind !== KIND.long) continue;
      const cols: number[] = [], m = v.length / 3 / n, a = i * 2.4, b = Math.sin(i * 5.41);
      const length = Math.hypot(v.at(-3)! - v[0], v.at(-2)! - v[1], v.at(-1)! - v[2]);
      for (let j = 0; j < m; j++) {
        // The phone keeps more rows at a point than along a straight edge.
        // Measure the bend along the blade, even when those rows bunch up.
        const t = p.st[2 * j * n + 1], arc = length * t * t, bend = arc * (sword ? 0.115 + 0.08 * b : 0.12);
        for (let q = 0; q < n; q++) {
          const u = q / (n - 1), h = (j * n + q) * 3;
          v[h] += bend * Math.sin(a);
          v[h + 2] += bend * Math.cos(a);
          v[h + 1] += arc * (sword ? -0.07 : -0.26 - b * 0.16) + length * Math.sin(t * Math.PI) * (sword ? 0.01 : 0.08 + (u - 0.5) * 0.09 * b);
          const edge = sword ? Math.abs(Math.cos(u * Math.PI * 2)) : Math.abs(u - 0.5) * 2;
          const light = (0.32 + t * 1.24 + 0.53 * edge) * (0.98 + 0.28 * b) * (sword ? 0.56 : 1);
          cols.push(1 + 1.48 * light, 1 + light, 1 + light * 0.44);
        }
      }
      p.o = { ...p.o, cols }; normals(p);
    }
  };
}
