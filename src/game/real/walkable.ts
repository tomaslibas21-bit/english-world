// Where one can walk, worked out from the shapes of a place: every surface that is flat enough and has room over it, in
// columns of 5 cm; from where the streets are to all that can be reached by steps of up to 30 cm, or by a jump; and how
// far it is from there to whatever stands in a body's way. The town's map is made with it beforehand
// (tools/real/walkmap.ts); a room is small enough to do it when it opens.
export const FINE = 0.05, CELL = 0.2, STEP = 0.3, HOP = 1.05, HEAD = 1.85, BROW = 1.6, BODY = 0.3, NONE = -32768;
/** how far the distances go (m, in whole centimetres; FAR: nothing near) */
export const REACH = 0.5, FAR = 51;

export interface Place {
  /** nine numbers a triangle: x, y, z of its three corners */
  tri: Float32Array; x0: number; z0: number; x1: number; z1: number;
  /** one for each triangle: 1 where a head may brush against it (thatch, cloth, twigs), 2 for goods laid out on something (nobody stands on them, and they are in nobody's way) */
  soft?: Uint8Array;
  /** where one certainly can stand */
  from: [number, number][];
}
/** The map: columns `fw` x `fh` (5 cm) and cells `w` x `h` (20 cm). */
export interface Walkable {
  x0: number; z0: number; w: number; h: number; fw: number; fh: number;
  /** a column's floor in millimetres (NONE: nowhere to stand) and how one gets there: 1 on foot, 2 by a jump, 3 only a foot reaches it */
  floor: Int16Array; way: Uint8Array;
  /** for the middle of each cell, in centimetres: how far to the nearest wall, how far to the nearest thing one can jump on, and that thing's height (mm) */
  wall: Uint8Array; low: Uint8Array; top: Int16Array;
  /** surfaces to stand on that nobody can reach: x, z, height, size (m2) */
  lost: number[][];
}

/** splits a polygon at `v` along axis `a`: what lies below goes to `p`, the rest to `q`; how many corners each has: N[0], N[1] */
const N = [0, 0];
function split(s: Float64Array, m: number, a: number, v: number, p: Float64Array, q: Float64Array) {
  let np = 0, nq = 0;
  for (let i = 0; i < m; i++) {
    const j = i + 1 === m ? 0 : i + 1, I = i * 3, J = j * 3, u = s[I + a] - v, w = s[J + a] - v;
    if (u <= 0) { p[np] = s[I]; p[np + 1] = s[I + 1]; p[np + 2] = s[I + 2]; np += 3; } if (u >= 0) { q[nq] = s[I]; q[nq + 1] = s[I + 1]; q[nq + 2] = s[I + 2]; nq += 3; }
    if ((u < 0 && w > 0) || (u > 0 && w < 0)) { const t = u / (u - w); for (let k = 0; k < 3; k++) p[np + k] = q[nq + k] = s[I + k] + (s[J + k] - s[I + k]) * t; np += 3; nq += 3; }
  }
  N[0] = np / 3; N[1] = nq / 3;
}

/** The lowest floor of every column (mm), in tiles, so that a whole town fits. */
function floors(P: Place, x0: number, z0: number, fw: number, fh: number): Int16Array {
  const T = P.tri, n = T.length / 9, F = new Int16Array(fw * fh).fill(NONE), S = 256, tw = Math.ceil(fw / S), th = Math.ceil(fh / S), bins: number[][] = Array.from({ length: tw * th }, () => []), c = FINE;
  for (let i = 0; i < n; i++) {
    const o = i * 9, a0 = Math.min(T[o], T[o + 3], T[o + 6]), a1 = Math.max(T[o], T[o + 3], T[o + 6]), b0 = Math.min(T[o + 2], T[o + 5], T[o + 8]), b1 = Math.max(T[o + 2], T[o + 5], T[o + 8]); if (Math.min(T[o + 1], T[o + 4], T[o + 7]) > 4.5) continue;
    for (let k = Math.max(0, Math.floor((b0 - z0) / c / S)); k <= Math.min(th - 1, Math.floor((b1 - z0) / c / S)); k++) for (let j = Math.max(0, Math.floor((a0 - x0) / c / S)); j <= Math.min(tw - 1, Math.floor((a1 - x0) / c / S)); j++) bins[k * tw + j].push(i);
  }
  let cap = 1 << 20, lo = new Float32Array(cap), hi = new Float32Array(cap), next = new Int32Array(cap), flat = new Uint8Array(cap); const head = new Int32Array(S * S), A = new Float64Array(48), B = new Float64Array(48), C = new Float64Array(48), D = new Float64Array(48), L: number[] = [];
  const grow = () => { cap *= 2; const f = (a: Float32Array) => { const b = new Float32Array(cap); b.set(a); return b; }; lo = f(lo); hi = f(hi); const q = new Int32Array(cap); q.set(next); next = q; const u = new Uint8Array(cap); u.set(flat); flat = u; };
  for (let tk = 0; tk < th; tk++) for (let tj = 0; tj < tw; tj++) {
    const ox = x0 + tj * S * c, oz = z0 + tk * S * c; head.fill(-1); let s = 0;
    for (const i of bins[tk * tw + tj]) {
      const o = i * 9, ux = T[o + 3] - T[o], uy = T[o + 4] - T[o + 1], uz = T[o + 5] - T[o + 2], vx = T[o + 6] - T[o], vy = T[o + 7] - T[o + 1], vz = T[o + 8] - T[o + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz); if (l < 1e-10) continue; const tall = Math.max(T[o + 1], T[o + 4], T[o + 7]) - Math.min(T[o + 1], T[o + 4], T[o + 7]), up = (ny / l > 0.72 || (ny / l > 0.5 && tall < 0.035) ? 1 : 0) | (P.soft?.[i] ?? 0) * 2; // (a cut edge counts as flat)
      for (let k = 0; k < 9; k++) A[k] = T[o + k]; let m = 3, k0 = Math.floor((Math.min(A[2], A[5], A[8]) - oz) / c); const k1 = Math.min(S - 1, Math.floor((Math.max(A[2], A[5], A[8]) - oz) / c)); if (k0 < 0) { split(A, m, 2, oz, C, B); m = N[1]; for (let k = 0; k < m * 3; k++) A[k] = B[k]; k0 = 0; }
      for (let k = k0; k <= k1 && m > 0; k++) {
        split(A, m, 2, oz + (k + 1) * c, C, B); let r = N[0]; m = N[1]; for (let q = 0; q < m * 3; q++) A[q] = B[q]; if (r < 1) continue; let a0 = 1e9, a1 = -1e9; for (let q = 0; q < r; q++) { const x = C[q * 3]; if (x < a0) a0 = x; if (x > a1) a1 = x; }
        let j0 = Math.floor((a0 - ox) / c); const j1 = Math.min(S - 1, Math.floor((a1 - ox) / c)); if (j0 < 0) { split(C, r, 0, ox, D, B); r = N[1]; for (let q = 0; q < r * 3; q++) C[q] = B[q]; j0 = 0; }
        for (let j = j0; j <= j1 && r > 0; j++) { split(C, r, 0, ox + (j + 1) * c, D, B); const e = N[0]; r = N[1]; for (let q = 0; q < r * 3; q++) C[q] = B[q]; if (e < 1) continue; let y0 = 1e9, y1 = -1e9; for (let q = 0; q < e; q++) { const y = D[q * 3 + 1]; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (s === cap) grow(); const h = k * S + j; lo[s] = y0; hi[s] = y1; flat[s] = up; next[s] = head[h]; head[h] = s++; }
      }
    }
    for (let k = 0; k < S && tk * S + k < fh; k++) for (let j = 0; j < S && tj * S + j < fw; j++) {
      let q = head[k * S + j]; if (q < 0) continue; L.length = 0; for (; q >= 0; q = next[q]) L.push(q); if (L.length > 1) L.sort((a, b) => lo[a] - lo[b]);
      // (what touches or nearly touches is one thing; its top counts when it is flat and has room over it)
      let top = -1e9, f = 0, got = NONE; const free = (i: number) => { for (; i < L.length; i++) { const g = lo[L[i]] - top; if (flat[L[i]] & 4) { if (g < 0.3) return false; continue; } if (g >= HEAD) return true; if (!(flat[L[i]] & 2) || g < BROW) return false; } return true; };
      for (let i = 0; i < L.length; i++) { const e = L[i]; if (flat[e] & 4) { if (lo[e] < top + 0.3) f = 0; continue; } if (lo[e] > top + 0.02) { if (f && free(i)) break; f = 0; top = -1e9; } if (hi[e] > top + 0.012) f = flat[e] & 1; else if (hi[e] > top - 0.012) f |= flat[e] & 1; if (hi[e] > top) top = hi[e]; } if (f) got = top;
      if (got > -2 && got < 2.6) F[(tk * S + k) * fw + tj * S + j] = Math.round(got * 1000);
    }
  }
  return F;
}

/** Takes away what is too narrow for two feet (rails, backs of benches): what is left is at least some 20 cm wide. */
function footing(F: Int16Array, w: number, h: number) {
  const core = new Uint8Array(w * h), W = [3, 5, 7, 7, 7, 5, 3], at = [-3, 3, -3 * w, 3 * w, -2 - 2 * w, 2 - 2 * w, -2 + 2 * w, 2 + 2 * w];
  for (let k = 3; k < h - 3; k++) for (let j = 3; j < w - 3; j++) { const o = k * w + j, y = F[o]; if (y === NONE) continue; let same = true; for (const a of at) if (F[o + a] !== y) { same = false; break; } if (same) { core[o] = 1; continue; }
    let n = 0; for (let b = -3; b <= 3; b++) { const m = (W[b + 3] - 1) / 2; for (let a = -m; a <= m; a++) { const v = F[o + b * w + a]; if (v !== NONE && v > y - 60 && v < y + 310) n++; } } if (n >= 25) core[o] = 1; }
  for (let pass = 0; pass < 4; pass++) { const add: number[] = []; for (let k = 1; k < h - 1; k++) for (let j = 1; j < w - 1; j++) { const o = k * w + j; if (core[o] || F[o] === NONE) continue; for (const a of [-1, 1, -w, w]) if (core[o + a] && Math.abs(F[o + a] - F[o]) < 60) { add.push(o); break; } } for (const o of add) core[o] = 1; }
  for (let o = 0; o < F.length; o++) if (!core[o]) F[o] = NONE;
}

/** How far (cm) each column is from the nearest wall, along the floor it belongs to: good to some 4 cm. */
function room(F: Int16Array, w: number, h: number): Uint8Array {
  const D = new Uint8Array(w * h), up = STEP * 1000 + 5;
  for (let k = 0; k < h; k++) for (let j = 0; j < w; j++) { const o = k * w + j, y = F[o]; if (y === NONE) continue; const wall = (v: number) => v === NONE || v > y + up; D[o] = j === 0 || k === 0 || j === w - 1 || k === h - 1 || wall(F[o - 1]) || wall(F[o + 1]) || wall(F[o - w]) || wall(F[o + w]) ? 2 : 250; }
  const pass = (from: number, to: number, d: number, near: [number, number][]) => { for (let o = from; o !== to; o += d) { if (D[o] < 3) continue; const y = F[o]; let m = D[o]; for (const [a, c] of near) { const p = o + a; if (D[p] + c < m && Math.abs(F[p] - y) <= up) m = D[p] + c; } D[o] = m; } };
  pass(w + 1, w * h, 1, [[-1, 5], [-w, 5], [-w - 1, 7], [-w + 1, 7]]); pass(w * h - w - 2, -1, -1, [[1, 5], [w, 5], [w + 1, 7], [w - 1, 7]]); return D;
}

/** Spreads out from `from` over all that can be reached. `back`: over all from where one could come back there. */
function spread(F: Int16Array, D: Uint8Array, w: number, h: number, from: number[], back = false): Uint8Array {
  const way = new Uint8Array(w * h), up = STEP * 1000 + 5, hop = HOP * 1000, need = Math.round(BODY * 100) - 3, dirs = Array.from({ length: 16 }, (_, i) => [Math.cos((i / 8) * Math.PI), Math.sin((i / 8) * Math.PI)]); let stack = from.filter((o) => F[o] !== NONE), cls = 1; for (const o of stack) way[o] = 1;
  // (columns beside a ledge, and those near them)
  const edge = new Uint8Array(w * h); for (let o = w; o < w * h - w; o++) { const y = F[o]; if (y === NONE) continue; for (const a of [1, w]) { const v = F[o + a]; if (v !== NONE && Math.abs(v - y) > up) { const k = Math.floor(o / w), j = o % w; for (let b = Math.max(0, k - 8); b <= Math.min(h - 1, k + 8); b++) edge.fill(1, b * w + Math.max(0, j - 8), b * w + Math.min(w, j + 9)); } } }
  while (stack.length) {
    const seen: number[] = []; while (stack.length) { const o = stack.pop()!, y = F[o]; if (edge[o]) seen.push(o); const j = o % w; for (const a of [-1, 1, -w, w]) { const p = o + a; if (p < 0 || p >= w * h || way[p] || D[p] < need || (a === -1 && j === 0) || (a === 1 && j === w - 1)) continue; if (Math.abs(F[p] - y) <= up) { way[p] = cls; stack.push(p); } } }
    // from the ledges: up by a jump or down by a fall, over nothing that stands higher
    cls = 2; const more: number[] = []; for (const o of seen) { const y = F[o], k = Math.floor(o / w), j = o % w; for (const [dx, dz] of dirs) { let high = y; for (let s = 1; s <= 16; s++) { const a = j + Math.round(dx * s), b = k + Math.round(dz * s); if (a < 0 || b < 0 || a >= w || b >= h) break; const p = b * w + a, v = F[p]; if (v === NONE) break; if (v > high) high = v; if ((back ? y - v : v - y) > hop || high > Math.max(y, v) + 100) break; if (s >= 5 && !way[p] && D[p] >= need && Math.abs(v - y) > up) { way[p] = 2; more.push(p); break; } } } } stack = more;
  }
  // where only a foot comes: beside the walls and on the edges
  let rim: number[] = []; for (let o = w + 1; o < w * h - w - 1; o++) if (way[o] && (!way[o - 1] || !way[o + 1] || !way[o - w] || !way[o + w])) rim.push(o); for (let i = 0; i < 8; i++) { const nx: number[] = []; for (const o of rim) for (const a of [-1, 1, -w, w]) { const p = o + a; if (p > w && p < w * h - w && !way[p] && F[p] !== NONE && Math.abs(F[p] - F[o]) <= up) { way[p] = 3; nx.push(p); } } rim = nx; }
  return way;
}

/** the nearest point of a flat polygon to (x, z), seen from above: into Q */
const Q = [0, 0, 0];
function nearest(p: Float64Array, m: number, x: number, z: number): number {
  let best = 1e9, side = 0, inside = true, area = 0;
  for (let i = 0; i < m; i++) { const j = i + 1 === m ? 0 : i + 1, ax = p[i * 3], az = p[i * 3 + 2], ex = p[j * 3] - ax, ez = p[j * 3 + 2] - az, l = ex * ex + ez * ez, t = l > 1e-12 ? Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / l)) : 0, dx = ax + ex * t - x, dz = az + ez * t - z, d = dx * dx + dz * dz, c = ex * (z - az) - ez * (x - ax); area += c; if (side === 0) side = Math.sign(c); else if (c * side < 0) inside = false; if (d < best) { best = d; Q[0] = ax + ex * t; Q[1] = az + ez * t; Q[2] = p[i * 3 + 1] + (p[j * 3 + 1] - p[i * 3 + 1]) * t; } }
  if (inside && Math.abs(area) > 1e-9) { Q[0] = x; Q[1] = z; return 0; } return Math.sqrt(best);
}

export function walkable(P: Place, say: (s: string) => void = () => {}): Walkable {
  // (cells a little off the round numbers, or a wall at x = 12 would lie between two of them)
  const x0 = P.x0 - 0.0123, z0 = P.z0 - 0.0123, w = Math.ceil((P.x1 - x0) / CELL), h = Math.ceil((P.z1 - z0) / CELL), K = Math.round(CELL / FINE), fw = w * K, fh = h * K, T = P.tri, n = T.length / 9;
  const F = floors(P, x0, z0, fw, fh); say("floors"); footing(F, fw, fh); const D = room(F, fw, fh); say("room"); const col = (x: number, z: number) => Math.min(fh - 1, Math.max(0, Math.floor((z - z0) / FINE))) * fw + Math.min(fw - 1, Math.max(0, Math.floor((x - x0) / FINE))), start = P.from.map(([x, z]) => col(x, z)), way = spread(F, D, fw, fh, start); say("ways");
  // what looks like a place to stand and cannot be reached
  const lost: number[][] = [], done = new Uint8Array(fw * fh); for (let o = 0; o < fw * fh; o++) { if (way[o] || done[o] || F[o] === NONE || D[o] < 27) continue; const st = [o]; done[o] = 1; let m = 0, sx = 0, sz = 0, y = 0; while (st.length) { const p = st.pop()!, j = p % fw; m++; sx += j; sz += Math.floor(p / fw); y = Math.max(y, F[p]); for (const a of [-1, 1, -fw, fw]) { const q = p + a; if (q < 0 || q >= fw * fh || done[q] || way[q] || F[q] === NONE || D[q] < 27 || Math.abs(F[q] - F[p]) > STEP * 1000 + 5 || (a === -1 && j === 0) || (a === 1 && j === fw - 1)) continue; done[q] = 1; st.push(q); } } lost.push([+(x0 + (sx / m) * FINE).toFixed(1), +(z0 + (sz / m) * FINE).toFixed(1), y / 1000, +(m * FINE * FINE).toFixed(2)]); }
  for (let o = 0; o < fw * fh; o++) if (!way[o]) F[o] = NONE; say("lost");
  // ---- how far to the walls, exactly, for the middle of every cell near something
  const wall = new Uint8Array(w * h), low = new Uint8Array(w * h).fill(FAR), top = new Int16Array(w * h), busy = new Uint8Array(w * h); const up = STEP * 1000 + 5;
  for (let k = 0; k < h; k++) for (let j = 0; j < w; j++) { let b = false; for (let q = 0; q < K && !b; q++) for (let r = 0; r < K; r++) { const o = (k * K + q) * fw + j * K + r, y = F[o]; if (y === NONE || (o + 1 < fw * fh && Math.abs(F[o + 1] - y) > up) || (o + fw < fw * fh && Math.abs(F[o + fw] - y) > up)) { b = true; break; } } if (b) for (let q = Math.max(0, k - 4); q <= Math.min(h - 1, k + 4); q++) busy.fill(1, q * w + Math.max(0, j - 4), q * w + Math.min(w, j + 5)); }
  const G = 0.5, gw = Math.ceil((w * CELL) / G) + 1, gh = Math.ceil((h * CELL) / G) + 1, count = new Int32Array(gw * gh + 1), range = (o: number) => [Math.max(0, Math.floor((Math.min(T[o], T[o + 3], T[o + 6]) - x0) / G)), Math.min(gw - 1, Math.floor((Math.max(T[o], T[o + 3], T[o + 6]) - x0) / G)), Math.max(0, Math.floor((Math.min(T[o + 2], T[o + 5], T[o + 8]) - z0) / G)), Math.min(gh - 1, Math.floor((Math.max(T[o + 2], T[o + 5], T[o + 8]) - z0) / G))], use = (o: number) => Math.min(T[o + 1], T[o + 4], T[o + 7]) < 4.2 && Math.max(T[o + 1], T[o + 4], T[o + 7]) > -1.2;
  // (the ground itself never stands in anybody's way)
  const ground = (o: number) => Math.max(T[o + 1], T[o + 4], T[o + 7]) < 0.3; for (let i = 0; i < n; i++) { const o = i * 9; if (!use(o) || ground(o)) continue; const [a, b, c, d] = range(o); for (let k = c; k <= d; k++) for (let j = a; j <= b; j++) count[k * gw + j + 1]++; } for (let i = 0; i < gw * gh; i++) count[i + 1] += count[i]; const list = new Int32Array(count[gw * gh]), fill = count.slice(); for (let i = 0; i < n; i++) { const o = i * 9; if (!use(o) || ground(o)) continue; const [a, b, c, d] = range(o); for (let k = c; k <= d; k++) for (let j = a; j <= b; j++) list[fill[k * gw + j]++] = i; }
  const stamp = new Int32Array(n).fill(-1), A = new Float64Array(48), B = new Float64Array(48), C = new Float64Array(48);
  for (let k = 0; k < h; k++) for (let j = 0; j < w; j++) {
    const i = k * w + j, o = (k * K + (K >> 1)) * fw + j * K + (K >> 1); let y = F[o]; if (y === NONE) y = Math.max(F[o - 1], F[o - fw], F[o - fw - 1]); if (y === NONE) continue; if (!busy[i]) { wall[i] = FAR; continue; }
    const x = x0 + (j + 0.5) * CELL, z = z0 + (k + 0.5) * CELL, lo = y / 1000 + STEP + 0.01; let dw = REACH + 0.01, dl = dw, tl = 0;
    for (let b = Math.max(0, Math.floor((z - REACH - z0) / G)); b <= Math.min(gh - 1, Math.floor((z + REACH - z0) / G)); b++) for (let a = Math.max(0, Math.floor((x - REACH - x0) / G)); a <= Math.min(gw - 1, Math.floor((x + REACH - x0) / G)); a++) for (let q = count[b * gw + a]; q < count[b * gw + a + 1]; q++) {
      const t = list[q]; if (stamp[t] === i || P.soft?.[t] === 2) continue; stamp[t] = i; const u = t * 9, hi = y / 1000 + (P.soft?.[t] ? BROW : HEAD); if (Math.max(T[u + 1], T[u + 4], T[u + 7]) <= lo || Math.min(T[u + 1], T[u + 4], T[u + 7]) >= hi) continue; const far = Math.max(dw, dl); if (Math.min(T[u], T[u + 3], T[u + 6]) > x + far || Math.max(T[u], T[u + 3], T[u + 6]) < x - far || Math.min(T[u + 2], T[u + 5], T[u + 8]) > z + far || Math.max(T[u + 2], T[u + 5], T[u + 8]) < z - far) continue;
      for (let e = 0; e < 9; e++) A[e] = T[u + e]; split(A, 3, 1, lo, C, B); if (N[1] < 1) continue; split(B, N[1], 1, hi, A, C); const m = N[0]; if (m < 1) continue; const d = nearest(A, m, x, z); if (d >= far) continue;
      const p = col(Q[0], Q[1]), v = F[p]; if (v === NONE || v <= y + up) { if (d < dw) dw = d; continue; }
      // (higher ground one can reach: stairs that go on up are no wall, a ledge is one until one jumps)
      const s = Math.max(1, Math.ceil(d / FINE)); let was = y, on = true; for (let e = 1; e <= s && on; e++) { const g = F[col(x + ((Q[0] - x) * e) / s, z + ((Q[1] - z) * e) / s)]; if (g === NONE || g > was + up) on = false; else was = g; } if (!on && d < dl) { dl = d; tl = v; }
    }
    wall[i] = Math.min(FAR, Math.round(dw * 100)); low[i] = Math.min(FAR, Math.round(dl * 100)); if (low[i] < FAR) top[i] = tl;
  }
  say("walls"); return { x0, z0, w, h, fw, fh, floor: F, way, wall, low, top, lost };
}
