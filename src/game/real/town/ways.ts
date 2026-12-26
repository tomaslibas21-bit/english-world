// The town's map of where one can walk, as tools/real/walkmap.ts has worked it out from the shapes (walkable.ts) and packed
// it into ways.json: how high the floor is everywhere (5 cm fine where there are steps, kerbs and ledges), how far it is
// to the walls and railings, and what one can jump on.
import { atOnce } from "../turns";
import { CELL, FAR } from "../walkable";

/** Writes or reads one bit; `i`: which odds it goes by (they learn as they go), `b`: the bit to write. */
export interface Bits { bit(i: number, b: number): number }
/** The odds that it is a 0, in 4096ths; what is likely costs next to nothing. */
export const odds = () => new Uint16Array(4096).fill(2048);
class Read implements Bits {
  private p = odds(); private r = 0xffffffff; private c = 0; private i = 0;
  constructor(private d: Uint8Array) { for (let k = 0; k < 4; k++) this.c = ((this.c << 8) | (d[this.i++] ?? 0)) >>> 0; }
  bit(i: number) { const q = this.p[i], m = (this.r >>> 12) * q; let b = 0; if (this.c < m) { this.r = m; this.p[i] = q + ((4096 - q) >> 4); } else { b = 1; this.c -= m; this.r -= m; this.p[i] = q - (q >> 4); } while (this.r < 0x1000000) { this.r = (this.r << 8) >>> 0; this.c = ((this.c << 8) | (this.d[this.i++] ?? 0)) >>> 0; } return b; }
}

/** What the map holds. Heights are in centimetres; `NO`: no floor. `sub`: the 16 parts of an uneven cell, `at`: which one (0: even). */
export interface Cells { w: number; h: number; x0: number; z0: number; high: Int16Array; at: Uint16Array; sub: Int16Array; /** how many uneven ones */ n: number; wall: Uint8Array; low: Uint8Array; top: Int16Array }
export const NO = -999;
export const empty = (w: number, h: number, x0: number, z0: number): Cells => ({ w, h, x0, z0, high: new Int16Array(w * h).fill(NO), at: new Uint16Array(w * h), sub: new Int16Array(16 * 60000), n: 1, wall: new Uint8Array(w * h), low: new Uint8Array(w * h).fill(FAR), top: new Int16Array(w * h) });

/** Goes over the whole map in blocks of 8 x 8 cells, writing (`put`) or reading it: both by the same steps, or it would come out as nonsense. */
export const pass = (b: Bits, m: Cells, put: boolean): void => atOnce(passes(b, m, put));
/** (a row of blocks at a time: turns.ts) */
function* passes(b: Bits, m: Cells, put: boolean): Generator<void, void> {
  const { w, h, high, at, sub, wall, low, top } = m, v4 = new Int16Array(16);
  const kind = (q: number) => (q < 0 ? 0 : at[q] ? 2 : high[q] === NO ? 0 : 1), part = (i: number, q: number) => (i < 0 ? NO : at[i] ? sub[at[i] * 16 + q] : high[i]); // (a cell's 16 parts, row by row)
  // how far to the walls, or to what can be jumped on: along a wall it goes on as the three before it say
  const dist = (A: Uint8Array, c: number, i: number, l: number, u: number, d: number) => {
    const a = l < 0 ? FAR : A[l], e = u < 0 ? FAR : A[u], g = d < 0 ? FAR : A[d], n = (a === FAR ? 1 : 0) + (e === FAR ? 2 : 0) + (g === FAR ? 4 : 0) + (Math.min(a, e) > FAR - 21 ? 8 : 0), y = A[i]; if (b.bit(c + n, y === FAR ? 0 : 1) === 0) { A[i] = FAR; return; }
    const p = n === 0 || n === 8 ? Math.min(FAR - 1, Math.max(0, a + e - g)) : a !== FAR ? a : e !== FAR ? e : FAR - 20, r = n & 7 ? 3 : Math.min(2, (Math.abs(a - g) + Math.abs(e - g)) >> 4), v = p + num(b, c + 16 + r * 25, y - p); if (!put) A[i] = v;
  };
  const row = (bk: number) => { for (let bj = 0; bj < w; bj += 8) {
    const k1 = Math.min(h, bk + 8), j1 = Math.min(w, bj + 8), i0 = bk * w + bj, L = bj ? high[i0 - 1] : NO, U = bk ? high[i0 - w] : NO, c0 = (bj && wall[i0 - 1] === FAR ? 1 : 0) + (bk && wall[i0 - w] === FAR ? 2 : 0) + (L === NO ? 4 : 0) + (U === NO ? 8 : 0);
    // what is in this block: only one even floor, or nothing at all? any cell that is not even, any wall, anything to jump on?
    let one = 1, odd = 0, near = 0, hop = 0; if (put) { const y = high[i0]; for (let k = bk; k < k1; k++) for (let j = bj; j < j1; j++) { const i = k * w + j; if (high[i] !== y) one = 0; if (kind(i) !== 1) odd = 1; if (at[i]) one = 0; if (wall[i] !== FAR) near = 1; if (low[i] !== FAR) hop = 1; } if (hop || (near && y !== NO)) one = 0; }
    if (b.bit(1 + c0, one ? 0 : 1) === 0) {
      let y = high[i0]; if (b.bit(20 + (L === U ? 1 : 0), y === L ? 0 : 1) === 0) y = L; else if (b.bit(22, y === U ? 0 : 1) === 0) y = U; else if (b.bit(23, y === NO ? 1 : 0)) y = NO; else y = num(b, 24, y);
      if (!put) for (let k = bk; k < k1; k++) { high.fill(y, k * w + bj, k * w + j1); wall.fill(y === NO ? 0 : FAR, k * w + bj, k * w + j1); } continue;
    }
    odd = b.bit(40, odd); near = b.bit(41 + odd, near); hop = near ? b.bit(43, hop) : b.bit(44, hop);
    for (let k = bk; k < k1; k++) for (let j = bj; j < j1; j++) {
      const i = k * w + j, l = j ? i - 1 : -1, u = k ? i - w : -1, d = j && k ? i - w - 1 : -1, kl = kind(l), ku = kind(u), c = kl * 3 + ku + 9 * kind(d);
      // nothing, an even floor, or an uneven one
      let t = 1; if (odd) { t = kind(i); t = b.bit(60 + c, t === 1 ? 0 : 1) ? (b.bit(90 + c, t === 2 ? 1 : 0) ? 2 : 0) : 1; }
      if (t === 0) { if (!put) { high[i] = NO; wall[i] = 0; } continue; }
      if (t === 1) {
        let y = high[i]; const a = l < 0 ? NO : high[l], e = u < 0 ? NO : high[u], g = d < 0 ? NO : high[d]; if (kl === 1 && b.bit(120 + (ku === 1 ? (a === e ? 1 : a === g ? 2 : e === g ? 3 : 4) : 0), y === a ? 0 : 1) === 0) y = a; else if (ku === 1 && a !== e && b.bit(126 + (kl === 1 ? (a === g ? 1 : 2) : 0), y === e ? 0 : 1) === 0) y = e;
        else { const p = kl === 1 && ku === 1 && g !== NO ? a + e - g : kl === 1 ? a : ku === 1 ? e : 0; y = p + num(b, kl === 1 || ku === 1 ? 130 : 155, y - p); } if (!put) high[i] = y;
      } else {
        const o = (put ? at[i] : (at[i] = m.n++)) * 16; for (let q = 0; q < 16; q++) {
          const a = q & 3 ? v4[q - 1] : part(l, q + 3), e = q > 3 ? v4[q - 4] : part(u, q + 12), g = q & 3 ? (q > 3 ? v4[q - 5] : part(u, q + 11)) : q > 3 ? part(l, q - 1) : part(d, 15), f = a === e ? (g === a ? 0 : 1) : a === g ? 2 : e === g ? 3 : 4; let y = sub[o + q];
          if (a === e) y = b.bit(180 + f, y === a ? 0 : 1) ? other(b, y, a, a) : a; else if (b.bit(185 + f, y === e ? 0 : 1) === 0) y = e; else y = b.bit(190 + f, y === a ? 0 : 1) ? other(b, y, a, e) : a; v4[q] = y; if (!put) sub[o + q] = y;
        }
        if (!put) high[i] = sub[o + 10] === NO ? Math.max(sub[o + 5], sub[o + 6], sub[o + 9]) : sub[o + 10];
      }
      if (near) dist(wall, 200, i, l, u, d); else wall[i] = FAR; if (!hop) continue; dist(low, 330, i, l, u, d); if (low[i] === FAR) continue;
      let y = top[i]; const a = l < 0 || low[l] === FAR ? NO : top[l], e = u < 0 || low[u] === FAR ? NO : top[u]; if (a !== NO && b.bit(460 + (a === e ? 1 : 0), y === a ? 0 : 1) === 0) y = a; else if (e !== NO && e !== a && b.bit(462, y === e ? 0 : 1) === 0) y = e; else y = num(b, 470, y); if (!put) top[i] = y;
    }
  } };
  for (let bk = 0; bk < h; bk += 8) { row(bk); yield; }
}
/** a number either side of 0: is it 0, its sign, then its size, most likely small */
function num(b: Bits, c: number, v: number): number { if (!b.bit(c, v ? 1 : 0)) return 0; const s = b.bit(c + 1, v < 0 ? 1 : 0), a = Math.abs(v); let k = 0; while (k < 12 && b.bit(c + 2 + k, a >> (k + 1) ? 1 : 0)) k++; let x = 1; for (let i = k - 1; i >= 0; i--) x = x * 2 + b.bit(c + 15 + (i > 5 ? 5 : i), (a >> i) & 1); return s ? -x : x; }
/** a height that is neither of its neighbours': none, one a step or a kerb away, or any */
function other(b: Bits, y: number, a: number, e: number): number {
  const base = a !== NO ? a : e; if (base !== NO && b.bit(500, y === NO ? 1 : 0)) return NO; const c = base === NO ? 0 : base; const v = y - c, s = b.bit(501, v < 0 ? 1 : 0); let x = 0; const q = Math.abs(v); let t = 1; for (let i = 8; i >= 0; i--) { const n = b.bit(510 + t + (base === NO ? 512 : 0), (q >> i) & 1); t = t * 2 + n; x = x * 2 + n; } return c + (s ? -x : x);
}

interface Packed { w: number; h: number; x0: number; z0: number; data: string }
function* unpack(f: Packed): Generator<void, Cells> { const s = atob(f.data), d = new Uint8Array(s.length); for (let i = 0; i < d.length; i++) d[i] = s.charCodeAt(i); const m = empty(f.w, f.h, f.x0, f.z0); yield* passes(new Read(d), m, false); m.sub = m.sub.slice(0, m.n * 16); return m; }

// These four-corner lookups run many times a step. Don't make a new function capturing the map and height for each query.
function neighbour(m: Cells, y: number, J: number, K: number) { if (J < 0 || K < 0 || J >= m.w || K >= m.h) return y; const e = K * m.w + J, r = m.high[e]; return r === NO || m.at[e] || Math.abs(r - y) > 5 ? y : r; }
function clearance(m: Cells, up: number, J: number, K: number) { if (J < 0 || K < 0 || J >= m.w || K >= m.h) return 0; const i = K * m.w + J, r = m.high[i]; if (r === NO || r > up) return 0; return m.low[i] < m.wall[i] && m.top[i] > up ? m.low[i] : m.wall[i]; }

/** The map, ready to ask. All in metres. */
export class Ways {
  readonly m: Cells;
  constructor(f: Packed, m?: Cells) { this.m = m ?? atOnce(unpack(f)); }
  /** The same bit by bit: unpacking it takes a tenth of a second and more. */
  static *made(f: Packed): Generator<void, Ways> { return new Ways(f, yield* unpack(f)); }
  /** the floor's height at a place, or null where there is none */
  floor(x: number, z: number): number | null {
    const m = this.m, u = (x - m.x0) / CELL, v = (z - m.z0) / CELL, j = Math.floor(u), k = Math.floor(v); if (j < 0 || k < 0 || j >= m.w || k >= m.h) return null; const i = k * m.w + j, o = m.at[i];
    if (o) {
      const row = Math.floor((v - k) * 4), col = Math.floor((u - j) * 4), q = row * 4 + col, y = m.sub[o * 16 + q];
      // A narrow seam in open ground (the sandpit border, a steep patch of gravel).
      // Keep the cell's floor there, but never bridge a wall or a ledge.
      if (y === NO && m.high[i] !== NO && m.wall[i] === FAR && m.low[i] >= 30) {
        // At a missing corner on a slope the centre can be a whole tread too high.
        // Only interpolate between samples 10 cm either side if the slope continues for three samples.
        if ((col === 0 || col === 3) && (row === 0 || row === 3)) {
          for (const d of [col === 0 ? 1 : -1, row === 0 ? 4 : -4]) {
            const n = i - Math.sign(d) * (Math.abs(d) === 1 ? 1 : m.w);
            if (m.wall[n] !== FAR || m.low[n] < 30 || Math.abs(n % m.w - j) > 1) continue;
            const a = m.sub[o * 16 + q + d], b = m.sub[o * 16 + q + 2 * d], c = m.sub[o * 16 + q + 3 * d];
            const other = m.at[n] ? m.sub[m.at[n] * 16 + q + 2 * d] : m.high[n];
            if (a === NO || b === NO || c === NO || other === NO || (b - a) * (c - b) < 4 || (b - a) * (b - other) <= 0) continue;
            const mid = (b + other) / 2;
            if (Math.abs(b - other) <= 20 && Math.abs(mid - m.high[i]) <= 10) return mid / 100;
          }
        }
        return m.high[i] / 100;
      }
      return y === NO ? null : y / 100; }
    const y = m.high[i]; if (y === NO) return null;
    // (between the middles of even cells it goes over gently: slopes, sand)
    const p = u - 0.5, q = v - 0.5, a = Math.floor(p), b = Math.floor(q), s = p - a, t = q - b;
    return ((neighbour(m, y, a, b) * (1 - s) + neighbour(m, y, a + 1, b) * s) * (1 - t) + (neighbour(m, y, a, b + 1) * (1 - s) + neighbour(m, y, a + 1, b + 1) * s) * t) / 100;
  }
  /** How far it is to whatever is in the way of somebody whose feet are at `y` (up to about half a metre). `g`: gets the way out. */
  room(x: number, z: number, y: number, step: number, g?: { x: number; z: number }): number {
    const m = this.m, u = (x - m.x0) / CELL - 0.5, v = (z - m.z0) / CELL - 0.5, j = Math.floor(u), k = Math.floor(v), s = u - j, t = v - k, up = (y + step) * 100 + 1 + 1e-8; // e.g. -2 cm + 30 cm rounds just below 28 cm
    const a = clearance(m, up, j, k), b = clearance(m, up, j + 1, k), c = clearance(m, up, j, k + 1), d = clearance(m, up, j + 1, k + 1);
    if (g) { g.x = ((b - a) * (1 - t) + (d - c) * t) / (CELL * 100); g.z = ((c - a) * (1 - s) + (d - b) * s) / (CELL * 100); } return ((a * (1 - s) + b * s) * (1 - t) + (c * (1 - s) + d * s) * t) / 100;
  }
}
