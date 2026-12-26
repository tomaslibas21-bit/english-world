// Fewer triangles for phones: takes points out of a shape one by one, always the one whose loss shows least (Garland and Heckbert's
// error quadrics, only towards points that are there already), so that everything each point knows stays right: its bones, its
// light, its place on the pattern. Open edges and seams keep their lines.
import type { HeroPack } from "./hero-pack";
import { atOnce } from "./turns";

/** The phone uses the same fixed cuts every time. The packer stores which
 * triangles survive and where their corners land. Use the original rig's
 * points and UVs, keeping the full geometry available to animation.
 * A fresh, unbaked pack still works with the regular simplifier. */
export function phoneFaces(pack: HeroPack, part: string, p: Float32Array, f: Uint32Array,
                           t: Uint32Array, share: number, care: (v: number) => number) {
  const name = part + "_mobile";
  if (!pack.has(name)) return thin(p,f,t,share,care);
  const bytes = pack.bytes(name), head = new DataView(bytes.buffer,bytes.byteOffset);
  const size = head.getUint32(0,true), offset = head.getUint32(4,true);
  if (f.length !== head.getUint32(8,true) || share !== head.getFloat64(12,true)) {
    return thin(p,f,t,share,care);
  }
  const F = new Uint32Array(size), T = new Uint32Array(size);
  const n = (bytes.length-offset)/4;
  let j = 0, bit = 0;
  const corner = (i: number) => {
    const k = offset+t[i];
    F[j] = f[i] + ((bytes[k] | bytes[k+n]<<8)<<16>>16);
    T[j] = t[i] + ((bytes[k+2*n] | bytes[k+3*n]<<8)<<16>>16);
    j++;
  };
  const triangle = (a: number,b: number,c: number) => {
    if (bytes[20+(bit>>3)] & (1<<(bit&7))) {
      corner(a); corner(b); corner(c); corner(c);
    }
    bit++;
  };
  for (let i=0;i<f.length;i+=4) {
    triangle(i,i+1,i+2);
    if (f[i+2] !== f[i+3]) triangle(i,i+2,i+3);
  }
  return { f:F, t:T };
}

/** `p`: points; `f`, `t`: four corners a face (a triangle repeats its last), points and places on the sheet; `share`: how much to
 * keep of the triangles; `care`: how much a point matters (1 as a rule). Returns the faces that are left. */
export const thin = (...a: Parameters<typeof thinning>) => atOnce(thinning(...a));
/** The same, stopping every few milliseconds. */
export function* thinning(p: Float32Array, f: Uint32Array, t: Uint32Array, share: number, care: (v: number) => number,
                          record?: (points: number[], uv: number[], alive: Uint8Array) => void): Generator<void, { f: Uint32Array; t: Uint32Array }> {
  const n = p.length / 3, A: number[] = [], B: number[] = []; for (let i = 0; i < f.length; i += 4) { A.push(f[i], f[i + 1], f[i + 2]); B.push(t[i], t[i + 1], t[i + 2]); if (f[i + 2] !== f[i + 3]) { A.push(f[i], f[i + 2], f[i + 3]); B.push(t[i], t[i + 2], t[i + 3]); } }
  const m = A.length / 3, alive = new Uint8Array(m).fill(1), of: number[][] = Array.from({ length: n }, () => []), Q = new Float64Array(n * 10), stamp = new Int32Array(n), open = new Uint8Array(n); let left = m; for (let i = 0; i < A.length; i++) of[A[i]].push((i / 3) | 0);
  yield;
  // The importance of a point depends only on the rest mesh. The same
  // point can enter the queue dozens of times as its neighbours change.
  const importance = new Float64Array(n);
  for (let i = 0; i < n; i++) importance[i] = care(i);
  const add = (v: number, a: number, b: number, c: number, d: number, w: number) => { const o = v * 10; Q[o] += w * a * a; Q[o + 1] += w * a * b; Q[o + 2] += w * a * c; Q[o + 3] += w * a * d; Q[o + 4] += w * b * b; Q[o + 5] += w * b * c; Q[o + 6] += w * b * d; Q[o + 7] += w * c * c; Q[o + 8] += w * c * d; Q[o + 9] += w * d * d; };
  const N = [0, 0, 0], normal = (a: number, b: number, c: number) => { const ux = p[b * 3] - p[a * 3], uy = p[b * 3 + 1] - p[a * 3 + 1], uz = p[b * 3 + 2] - p[a * 3 + 2], vx = p[c * 3] - p[a * 3], vy = p[c * 3 + 1] - p[a * 3 + 1], vz = p[c * 3 + 2] - p[a * 3 + 2]; N[0] = uy * vz - uz * vy; N[1] = uz * vx - ux * vz; N[2] = ux * vy - uy * vx; return Math.hypot(N[0], N[1], N[2]); };
  const E = new Map<number, [number, number, number]>(); // (how many triangles an edge has, and the places on the sheet the first one gives it)
  for (let k = 0; k < m; k++) { if (k % 1500 === 0) yield; const a = A[k * 3], b = A[k * 3 + 1], c = A[k * 3 + 2], l = normal(a, b, c); if (l > 1e-14) { const x = N[0] / l, y = N[1] / l, z = N[2] / l, d = -(x * p[a * 3] + y * p[a * 3 + 1] + z * p[a * 3 + 2]); for (const v of [a, b, c]) add(v, x, y, z, d, l * 0.5 * importance[v]); } for (let j = 0; j < 3; j++) { const u = A[k * 3 + j], v = A[k * 3 + ((j + 1) % 3)], lo = Math.min(u, v), key = lo * n + Math.max(u, v), tu = B[k * 3 + j], tv = B[k * 3 + ((j + 1) % 3)], e = E.get(key); if (!e) E.set(key, u === lo ? [1, tu, tv] : [1, tv, tu]); else { e[0]++; if ((u === lo ? tu : tv) !== e[1] || (u === lo ? tv : tu) !== e[2]) e[0] = 9; } } }
  // open edges and seams are held by planes that stand on them
  for (let k = 0; k < m; k++) { if (k % 1500 === 0) yield; const T = [A[k * 3], A[k * 3 + 1], A[k * 3 + 2]], l = normal(T[0], T[1], T[2]); if (l < 1e-14) continue; const nx = N[0] / l, ny = N[1] / l, nz = N[2] / l; for (let j = 0; j < 3; j++) { const u = T[j], v = T[(j + 1) % 3], e = E.get(Math.min(u, v) * n + Math.max(u, v))![0]; if (e === 2) continue; if (e === 1) open[u] = open[v] = 1; const ex = p[v * 3] - p[u * 3], ey = p[v * 3 + 1] - p[u * 3 + 1], ez = p[v * 3 + 2] - p[u * 3 + 2]; let x = ey * nz - ez * ny, y = ez * nx - ex * nz, z = ex * ny - ey * nx; const q = Math.hypot(x, y, z) || 1; x /= q; y /= q; z /= q; const d = -(x * p[u * 3] + y * p[u * 3 + 1] + z * p[u * 3 + 2]), w = (ex * ex + ey * ey + ez * ez) * (e === 1 ? 2.5 : 1); add(u, x, y, z, d, w); add(v, x, y, z, d, w); } }
  const err = (a: number, b: number) => { const o = a * 10, x = p[b * 3], y = p[b * 3 + 1], z = p[b * 3 + 2]; return Q[o] * x * x + 2 * Q[o + 1] * x * y + 2 * Q[o + 2] * x * z + 2 * Q[o + 3] * x + Q[o + 4] * y * y + 2 * Q[o + 5] * y * z + 2 * Q[o + 6] * y + Q[o + 7] * z * z + 2 * Q[o + 8] * z + Q[o + 9]; };
  // The heap moves integer slots instead of allocating a five-element
  // array for every queued collapse. A pop leaves the freed slot at the
  // back of the heap, ready to be filled again. Preserve tie ordering.
  let capacity = Math.max(32, E.size * 3), size = 0;
  let heap = new Uint32Array(capacity), cost = new Float64Array(capacity);
  let entries = new Int32Array(4 * capacity);
  for (let i = 0; i < capacity; i++) heap[i] = i;
  const grow = () => {
    capacity *= 2;
    const h = new Uint32Array(capacity), c = new Float64Array(capacity), a = new Int32Array(4 * capacity);
    h.set(heap); c.set(cost); a.set(entries);
    for (let i = size; i < capacity; i++) h[i] = i;
    heap = h; cost = c; entries = a;
  };
  const put = (a: number, b: number) => {
    if (size === capacity) grow();
    const l = (p[a * 3] - p[b * 3]) ** 2 + (p[a * 3 + 1] - p[b * 3 + 1]) ** 2 + (p[a * 3 + 2] - p[b * 3 + 2]) ** 2;
    const value = Math.max(0, err(a, b)) + l * l * 1e-3 * importance[a];
    let i = size++;
    const slot = heap[i], o = 4 * slot;
    cost[slot] = value;
    entries[o] = a; entries[o+1] = b;
    entries[o+2] = stamp[a]; entries[o+3] = stamp[b];
    while (i) {
      const parent = (i - 1) >> 1;
      if (cost[heap[parent]] <= value) break;
      heap[i] = heap[parent]; i = parent;
    }
    heap[i] = slot;
  };
  const take = () => {
    const slot = heap[0], last = heap[--size], value = cost[last];
    let i = 0;
    for (;;) {
      let child = 2 * i + 1;
      if (child >= size) break;
      if (child + 1 < size && cost[heap[child + 1]] < cost[heap[child]]) child++;
      if (cost[heap[child]] >= value) break;
      heap[i] = heap[child]; i = child;
    }
    heap[i] = last;
    heap[size] = slot;
    return 4 * slot;
  };
  { let i = 0; for (const key of E.keys()) { if (i++ % 3000 === 0) yield; const a = Math.floor(key / n), b = key % n; put(a, b); put(b, a); } }
  const map = new Map<number, number>();
  const goal = m * share, mark = new Int32Array(n).fill(-1); let turn = 0, tries = 0;
  while (left > goal && size) {
    if (++tries % 500 === 0) yield;
    const offset = take(), a = entries[offset], b = entries[offset + 1];
    if (stamp[a] !== entries[offset + 2] || stamp[b] !== entries[offset + 3]) continue;
    const Ta = of[a];
    let both = 0, bad = false;
    map.clear();
    for (const k of Ta) { if (!alive[k]) continue; const o = k * 3; for (let j = 0; j < 3; j++) if (A[o + j] === b) { both++; for (let i = 0; i < 3; i++) if (A[o + i] === a) { const q = map.get(B[o + i]); if (q !== undefined && q !== B[o + j]) bad = true; map.set(B[o + i], B[o + j]); } } } if (bad || !both || both > 2 || (open[a] && !(open[b] && both === 1))) continue;
    turn++; let shared = 0; for (const k of of[b]) if (alive[k]) for (let j = 0; j < 3; j++) mark[A[k * 3 + j]] = turn; for (const k of Ta) { if (!alive[k]) continue; const o = k * 3; let has = false; for (let j = 0; j < 3; j++) { const v = A[o + j]; if (v === b) has = true; if (v !== a && v !== b && mark[v] === turn) { mark[v] = -turn; shared++; } } if (has) continue; const i = A[o] === a ? 0 : A[o + 1] === a ? 1 : 2, u = A[o + ((i + 1) % 3)], v = A[o + ((i + 2) % 3)]; if (!map.has(B[o + i])) { bad = true; break; } const l0 = normal(a, u, v), x = N[0], y = N[1], z = N[2], l1 = normal(b, u, v); if (l1 < 1e-12 || x * N[0] + y * N[1] + z * N[2] < 0.35 * l0 * l1) { bad = true; break; } } if (bad || shared !== both) continue;
    for (const k of Ta) { if (!alive[k]) continue; const o = k * 3; if (A[o] === b || A[o + 1] === b || A[o + 2] === b) { alive[k] = 0; left--; continue; } const i = A[o] === a ? 0 : A[o + 1] === a ? 1 : 2; A[o + i] = b; B[o + i] = map.get(B[o + i])!; of[b].push(k); }
    for (let j = 0; j < 10; j++) Q[b * 10 + j] += Q[a * 10 + j]; stamp[a] = -1; stamp[b]++; of[b] = of[b].filter((k) => alive[k]); turn++; for (const k of of[b]) for (let j = 0; j < 3; j++) { const v = A[k * 3 + j]; if (v !== b && mark[v] !== turn) { mark[v] = turn; put(b, v); put(v, b); } }
  }
  // The offline packer needs the input triangle IDs before compaction.
  record?.(A, B, alive);
  yield; const F: number[] = [], T: number[] = []; for (let k = 0; k < m; k++) if (alive[k]) { const o = k * 3; F.push(A[o], A[o + 1], A[o + 2], A[o + 2]); T.push(B[o], B[o + 1], B[o + 2], B[o + 2]); } return { f: Uint32Array.from(F), t: Uint32Array.from(T) };
}
