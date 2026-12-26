// Spend fewer triangles on small or distant curves.
// Choose from the original points after the light map has been laid out.
import { thinner, type Kit, type Piece, type V3 } from "../kit";

/** A closed end has a row of points all in the same place. Keep just the fan. */
function fan(p: Piece) {
  const { pos, idx } = p;
  const same = (i: number, j: number) => {
    const a = i * 3, b = j * 3;
    return Math.abs(pos[a] - pos[b]) + Math.abs(pos[a + 1] - pos[b + 1]) + Math.abs(pos[a + 2] - pos[b + 2]) < 1e-7;
  };
  let at = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i], b = idx[i + 1], c = idx[i + 2];
    if (same(a, b) || same(a, c) || same(b, c)) continue;
    idx[at++] = a; idx[at++] = b; idx[at++] = c;
  }
  idx.length = at;
}

/** Keep the rim, both ends and every point along a fold. */
function strips(p: Piece, du: number, dv: number) {
  const n = p.wide!, m = p.pos.length / 3 / n, idx = p.idx = [] as number[];
  for (let j = 0; j < m - 1; j += dv) for (let i = 0; i < n - 1; i += du) {
    const a = j * n + i, b = a + Math.min(n - i - 1, du), c = Math.min(m - 1, j + dv) * n + i, d = c + b - a;
    if (p.o.flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
  }
}

// Double the points along a closed ring, leaving the seam and the old
// contact points in place. The two sides of the icing use the same edge.
export function roundRing(k: Kit, p: Piece, sides = false) {
  const n = p.wide! - 1, m = p.pos.length / 3 / (n + 1);
  const rows = Array.from({ length: m }, (_, j) => {
    const row: V3[] = [];
    const at = (i: number, c: number) => p.pos[3 * (j * (n + 1) + (i + n) % n) + c];
    for (let i = 0; i < n; i++) {
      const halfway = (c: number) => (9 * (at(i, c) + at(i + 1, c)) - at(i - 1, c) - at(i + 2, c)) / 16;
      row.push([at(i, 0), at(i, 1), at(i, 2)], [halfway(0), (at(i, 1) + at(i + 1, 1)) / 2, halfway(2)]);
    }
    row.push(row[0]);
    return row;
  });
  const smooth: V3[][] = [];
  if (sides) {
    for (let j = 0; j < m - 1; j++) {
      const a = rows[Math.max(0, j - 1)], b = rows[j], c = rows[j + 1], d = rows[Math.min(m - 1, j + 2)];
      smooth.push(b, b.map((v, i): V3 => {
        const half = (l: number) => (9 * (v[l] + c[i][l]) - a[i][l] - d[i][l]) / 16;
        // Don't let a curve extend below the tray.
        return [half(0), Math.max(Math.min(v[1], c[i][1]), Math.min(Math.max(v[1], c[i][1]), half(1))), half(2)];
      }));
    }
    smooth.push(rows[m - 1]);
  }
  k.grid(p.mat, sides ? smooth : rows, p.o);
  const q = k.pieces.pop()!;
  Object.assign(p, { wide: q.wide, pos: q.pos, nor: q.nor, idx: q.idx, st: q.st, uv: q.uv });
}

/** (Tens of thousands of pieces: it can stop every few hundred, turns.ts.) */
export function* curves(k: Kit, phone: boolean, room?: "office" | "market"): Generator<void, void> {
  const office = room === "office";
  for (let i = 0; i < k.pieces.length; i++) {
    if (i % 200 === 199) yield;
    const p = k.pieces[i];
    if (p.o.gone || !p.wide || (phone && p.o.pc) || p.o.flat || p.pos.length <= 12) continue;
    if (!phone) {
      // The thin bent rails and stems carry most of the extra curves.
      if (office && p.wide <= 12 && p.wide >= 7 && p.pos.length >= p.wide * 18 && ["oak", "leafy2", "lacquer", "steel"].includes(p.mat)) {
        const q = thinner(p);
        if (p.ring) k.pieces[i] = q;
      }
      // The fern leaflets and the stacks of cups at the coffee end outnumber
      // the chairs. Keep the palm and every chair by the meeting table intact.
      if (office && p.pos[0] > -4.4) {
        const small = p.mat === "rubber" || p.mat === "clay" || p.mat === "weave";
        const cups = p.mat === "gloss" && p.pos[1] > 1.4 && p.wide === 13;
        if (p.mat === "leafy2" || small || cups) {
          const q = k.pieces[i] = thinner(p);
          if (q.mat === "leafy2" && q.wide === 2 && q.pos.length === 18) strips(q, 1, 2);
          if (q.mat === "rubber" && q.wide === 13 && q.ring && q.pos[1] < 0.1) strips(q, 2, 1);
        }
      }
      // The piles of fruit behind the vendor are three to eight metres away.
      if (room === "market" && p.mat === "fruta" && p.pos[2] < 1.65) k.pieces[i] = thinner(p);
      fan(k.pieces[i]);
      continue;
    }
    const q = thinner(p), n = q.wide!, m = q.pos.length / 3 / n;
    // Keep the full arc on broad leaves and on the palm by the meeting table.
    if (office && q.mat === "leafy2" && n === 2 && m === 3 && q.pos[0] > -6.4) strips(q, 1, 2);
    // Spend the office phone budget on the chairs. On the coffee bar the
    // warming cups are only 8 cm wide, their handles less than a centimetre.
    if (office && q.mat === "gloss" && q.pos[0] > 8.9 && q.pos[1] > 1.4 && q.pos[2] > 4.9) {
      if (q.ring && n === 13 && m === 9) strips(q, 2, 1);
      if (n === 6 && m === 5) strips(q, 1, 2);
    }
    // Small wheels at floor level, well below the eye.
    if (office && q.mat === "rubber" && q.ring && n === 13 && m === 4 && q.pos[1] < 0.1) strips(q, 2, 1);
    fan(q);
    // The points have already been chosen. Don't thin this grid again.
    if (!q.o.cols && (n >= 8 || m >= 5)) {
      const shade = q.o.shade;
      q.o = { ...q.o, cols: Array.from({ length: q.pos.length }, (_, a) => shade ? shade[Math.floor(a / 3) % shade.length] : 1) };
    }
    k.pieces[i] = q;
  }
}
