// A townsperson as packed by tools/real/pack_folk.py: a light shape for afar, standing and sitting (everybody's in one file for the town,
// folk-far.bin; for a room beside the finer one), and a finer one for near, that comes when somebody gets there. Head, hair, hands and shoes are the same sitting and standing and stored
// once ("all"); clothes and what shows of the rest have a shape for each. Triangles are told by how one follows the other, points by
// how far they lie from where their neighbours would have them.
import * as THREE from "three";
import { Pack } from "../person";

export type N3 = [number, number, number];
export type Stance = "up" | "sit";
export interface Lod { n: number; t: number; /** pieces: [kind, whose colour, points] */ runs: N3[]; lo: N3; st: number; /** the stance it lies in the file in */ of?: Stance }
/** `joints`: as they hang, standing; `tips`: the ends of the fingers, thumb first, left and right; `eyes`: the left eye's middle and its size; `lift`: how thick the soles are;
 *  `look`: beard, stubble, age (0 to 1); `sit`: how the bones are turned (world) and where they are in the sitting shape, and how high its seat is. */
export interface Figure { joints: N3[]; man: boolean; bases: N3[]; hands: N3[]; tips: N3[][]; eye: number; eyes: number[]; tall: number; lift: number; look: number[]; /** how the hair lies: the middle of the head, the pole it leaves from, a way across it, whether it falls straight down below, how fine its curls are */ fur?: number[]; /** a head after a portrait: whose skin lies on it (folk/face-….webp), that skin's own colour, how the lids lie round the pupil (mm: inner corner, outer corner; the upper and the lower lid: how far, where, how full) */ head?: string; tone?: N3; lids?: number[]; sit?: { q: number[][]; at: N3[]; seat: number } }

/** What each number in `aK.x` means (the cars' passengers and owners know them, too). */
export const KIND = { skin: 0, hair: 2, cloth: 3, trim: 4, straw: 5, eye: 6, dark: 7, gold: 8, smooth: 9, lash: 10, /** hair right on the head, on shells */ fur: 11 } as const;
/** What a shape is made of, unpacked. */
export interface Raw { n: number; pos: Float32Array; nor: Float32Array; col: Uint8Array; K: Uint8Array; ao: Uint8Array; uv: Float32Array; wi: Uint8Array; ww: Uint8Array; idx: Uint16Array }

/** For a shape that brings none: which way each point looks, from the triangles round it (points in one place share it); hair looks out from the head. */
function normals(P: Int32Array, idx: Uint16Array, K: Uint8Array, pos: Float32Array, nor: Float32Array) {
  const n = P.length / 3, at = new Map<number, number>(), same = new Int32Array(n), S = new Float64Array(n * 3); for (let i = 0; i < n; i++) { const k = ((P[i * 3] * 4096 + P[i * 3 + 1]) * 4096 + P[i * 3 + 2]) * 16 + K[i * 2], j = at.get(k); same[i] = j ?? i; if (j === undefined) at.set(k, i); }
  for (let t = 0; t < idx.length; t += 3) { const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[c] - P[a], wy = P[c + 1] - P[a + 1], wz = P[c + 2] - P[a + 2], x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx; for (let e = 0; e < 3; e++) { const q = same[idx[t + e]] * 3; S[q] += x; S[q + 1] += y; S[q + 2] += z; } }
  let top = -9, z0 = 0, h = 0; for (let i = 0; i < n; i++) if (K[i * 2] === KIND.hair) { top = Math.max(top, pos[i * 3 + 1]); z0 += pos[i * 3 + 2]; h++; } z0 /= h || 1;
  for (let i = 0; i < n; i++) { let x, y, z; if (K[i * 2] === KIND.hair) { x = pos[i * 3]; y = Math.max(0, pos[i * 3 + 1] - top + 0.11); z = pos[i * 3 + 2] - z0; } else { const q = same[i] * 3; x = S[q]; y = S[q + 1]; z = S[q + 2]; } const l = 1 / (Math.hypot(x, y, z) || 1); nor[i * 3] = x * l; nor[i * 3 + 1] = y * l; nor[i * 3 + 2] = z * l; }
}
/** `nm`: its name in the file (nothing for a file of its own). */
export function unpack(p: Pack, nm: string, L: Lod): Raw {
  const n = L.n, O = p.raw(nm + "o") as Uint8Array, F = p.raw(nm + "r") as Uint16Array, Eb = p.raw(nm + "e") as Uint8Array, E = new Int16Array(Eb.buffer as ArrayBuffer, Eb.byteOffset, Eb.length >> 1), idx = new Uint16Array(L.t * 3), A = new Int32Array(n), B = new Int32Array(n), D = new Int32Array(n); let c = 0, t = 0, f = 0, e = 0;
  // ---- how the triangles hang together: from the last open edge on
  const U: number[] = [], V: number[] = [], W: number[] = [], LOOK = 64, start = () => { A[c] = B[c] = D[c] = Math.max(0, c - 1); return c++; }, tri = (a: number, b: number, d: number) => { idx[t++] = a; idx[t++] = b; idx[t++] = d; }, push = (a: number, b: number, d: number) => { U.push(a); V.push(b); W.push(d); };
  for (let i = 0; i < O.length; i++) {
    let o = O[i]; if (o === 6) { U.length = V.length = W.length = 0; continue; } if (o === 4) { const q = [0, 0, 0]; for (let k = 0; k < 3; k++) { const r = F[f++]; q[k] = r ? c - r : start(); } tri(q[0], q[1], q[2]); push(q[2], q[0], q[1]); push(q[1], q[2], q[0]); push(q[0], q[1], q[2]); continue; }
    let u = U.pop()!, v = V.pop()!, w = W.pop()!; while (u < 0) { u = U.pop()!; v = V.pop()!; w = W.pop()!; } if (o === 1) continue; if (o === 0) { A[c] = u; B[c] = v; D[c] = w; tri(v, u, c); push(c, v, u); push(u, c, v); c++; continue; }
    const m = U.length - 1, z = Math.max(-1, m - LOOK); let x = -1; if (o === 5) x = c - F[f++]; else for (let j = m; j > z; j--) if (U[j] >= 0 && (o === 2 ? V[j] === u : U[j] === v)) { x = o === 2 ? U[j] : V[j]; break; }
    tri(v, u, x); for (o = 0; o < 2; o++) { const a = o ? u : x, b = o ? x : v, d = o ? v : u, m2 = U.length - 1, z2 = Math.max(-1, m2 - LOOK); let j = m2; while (j > z2 && !(U[j] === b && V[j] === a)) j--; if (j > z2) U[j] = V[j] = -1; else push(a, b, d); }
  }
  // ---- numbers: a byte each, big ones from the list
  const num = (k: string, size: number, far: boolean) => { const R = p.raw(nm + k) as unknown as Int8Array, q = new Int32Array(n * size); for (let s = 0; s < size; s++) for (let i = 0; i < n; i++) { let r = R[s * n + i]; if (r === 127) r = E[e++]; const g = i ? (far ? q[A[i] * size + s] + q[B[i] * size + s] - q[D[i] * size + s] : (q[A[i] * size + s] + q[B[i] * size + s]) >> 1) : 0; q[i * size + s] = g + r; } return q; };
  const own_ = !!p.info.arrays?.[nm + "n"], P = num("p", 3, true), T = num("u", 2, true), a = num("a", 1, false), Nn = own_ ? num("n", 2, false) : null, g = num("c", 1, false), h = num("d", 2, false), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Uint8Array(n * 3), K = new Uint8Array(n * 2), ao = new Uint8Array(n), uv = new Float32Array(n * 2), wi = new Uint8Array(n * 4), ww = new Uint8Array(n * 4);
  let at = 0; for (const [kind, slot, m] of L.runs) for (let i = 0; i < m; i++, at++) { K[at * 2] = kind; K[at * 2 + 1] = slot; }
  for (let i = 0; i < n; i++) {
    for (let s = 0; s < 3; s++) pos[i * 3 + s] = L.lo[s] + P[i * 3 + s] * L.st; if (Nn) { let x = Nn[i * 2] / 127, y = Nn[i * 2 + 1] / 127; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const b = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1), d = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); x = b; y = d; } const l = 1 / (Math.hypot(x, y, z) || 1); nor[i * 3] = x * l; nor[i * 3 + 1] = y * l; nor[i * 3 + 2] = z * l; }
    ao[i] = a[i] * 4.0476; col[i * 3] = g[i]; col[i * 3 + 1] = g[i] + h[i * 2]; col[i * 3 + 2] = g[i] + h[i * 2 + 1]; const flat = K[i * 2] === KIND.cloth || K[i * 2] === KIND.trim; for (let s = 0; s < 2; s++) uv[i * 2 + s] = flat ? (T[i * 2 + s] / 4095) * 4 - 2 : T[i * 2 + s] / 4095;
  }
  if (!Nn) normals(P, idx, K, pos, nor);
  { const own = p.raw(nm + "b") as Uint8Array, I = p.raw(nm + "i") as Uint8Array, R = p.raw(nm + "w") as unknown as Int8Array, x = new Uint8Array(n * 3), b = new Uint8Array(n * 3), r = new Int16Array(n * 2); let k = 0; for (let s = 0; s < 2; s++) for (let i = 0; i < n; i++) { const q = R[s * n + i]; r[i * 2 + s] = q === 127 ? E[e++] : q; }
    for (let i = 0; i < n; i++) { const o = A[i] * 3; if (own[i]) { for (let s = 0; s < 3; s++) b[i * 3 + s] = I[k++]; x[i * 3 + 1] = r[i * 2]; x[i * 3 + 2] = r[i * 2 + 1]; } else { for (let s = 0; s < 3; s++) b[i * 3 + s] = b[o + s]; x[i * 3 + 1] = x[o + 1] + r[i * 2]; x[i * 3 + 2] = x[o + 2] + r[i * 2 + 1]; } x[i * 3] = 63 - x[i * 3 + 1] - x[i * 3 + 2]; let sum = 0; for (let s = 2; s >= 0; s--) { const y = b[i * 3 + s]; wi[i * 4 + s] = y === 63 ? 0 : y; const q = s ? Math.round(x[i * 3 + s] * 4.0476) : 255 - sum; ww[i * 4 + s] = q; sum += q; } } }
  return { n, pos, nor, col, K, ao, uv, wi, ww, idx };
}
/** Hair seen close by (computers): where a strip bends it gets more bends, so that a curl is round. The file has five to a turn. Done bit by bit, `rest` in between. */
export async function softer(r: Raw, rest: () => Promise<void>, few = false): Promise<Raw> {
  let began = performance.now(); const breath = async () => { if (performance.now() - began > 7) { await rest(); began = performance.now(); } };
  const { n, idx, K, uv, pos } = r, to = new Int32Array(n), root = (i: number) => { while (to[i] !== i) i = to[i] = to[to[i]]; return i; }; let h0 = n, h1 = 0; for (let i = 0; i < n; i++) { to[i] = i; if (K[i * 2] === KIND.hair) { h0 = Math.min(h0, i); h1 = i + 1; } } if (h0 >= h1) return r;
  const T: number[] = [], keep: number[] = []; for (let t = 0; t < idx.length; t += 3) { const a = idx[t]; if (K[a * 2] !== KIND.hair) { keep.push(a, idx[t + 1], idx[t + 2]); continue; } T.push(t); const x = root(a); to[root(idx[t + 1])] = x; to[root(idx[t + 2])] = x; }
  // ---- each strip: its points one after the other, on its two sides
  const S = new Map<number, number[]>(); for (let i = h0; i < h1; i++) if (K[i * 2] === KIND.hair) { const x = root(i), l = S.get(x); if (l) l.push(i); else S.set(x, [i]); } 
  const more: { a: number; b: number; p: number; q: number; u: number }[] = [], tri: number[] = [], way = (L: number[], R: number[], i: number, o: number[]) => { for (let s = 0; s < 3; s++) o[s] = pos[L[i + 1] * 3 + s] + pos[R[i + 1] * 3 + s] - pos[L[i] * 3 + s] - pos[R[i] * 3 + s]; const l = 1 / (Math.hypot(o[0], o[1], o[2]) || 1); o[0] *= l; o[1] *= l; o[2] *= l; return o; };
  const own = new Map<number, number[]>(); for (const t of T) { const x = root(idx[t]), l = own.get(x); if (l) l.push(t); else own.set(x, [t]); }
  for (const [x, P] of S) {
    await breath(); let lo = 9, hi = -9; for (const i of P) { lo = Math.min(lo, uv[i * 2]); hi = Math.max(hi, uv[i * 2]); } const mid = (lo + hi) / 2, by = (a: number, b: number) => uv[a * 2 + 1] - uv[b * 2 + 1], L = P.filter((i) => uv[i * 2] < mid).sort(by), R = P.filter((i) => uv[i * 2] >= mid).sort(by), m = L.length, mine = own.get(x); if (!mine) continue; const t0 = mine[0];
    if (m !== R.length || m < 3 || n + more.length > 60000) { for (const t of mine) tri.push(idx[t], idx[t + 1], idx[t + 2]); continue; }
    const [a, b, d] = [idx[t0], idx[t0 + 1], idx[t0 + 2]], turn = (uv[b * 2] - uv[a * 2]) * (uv[d * 2 + 1] - uv[a * 2 + 1]) - (uv[d * 2] - uv[a * 2]) * (uv[b * 2 + 1] - uv[a * 2 + 1]) > 0, quad = (p: number, q: number, s: number, e: number) => { if (turn) tri.push(p, q, e, q, s, e); else tri.push(p, e, q, q, e, s); }; // (p, q: left and right here, e, s: further on)
    const bend = new Float64Array(m); let w0 = way(L, R, 0, [0, 0, 0]); for (let i = 1; i < m - 1; i++) { const w1 = way(L, R, i, [0, 0, 0]); bend[i] = Math.acos(Math.max(-1, Math.min(1, w0[0] * w1[0] + w0[1] * w1[1] + w0[2] * w1[2]))); w0 = w1; }
    let l0 = L[0], r0 = R[0]; for (let i = 0; i < m - 1; i++) { const k = Math.max(bend[i], bend[i + 1]), z = few ? (k > 0.30 ? 1 : 0) : k > 0.75 ? 2 : k > 0.24 ? 1 : 0; for (let e = 1; e <= z; e++) { const u = e / (z + 1), at = n + more.length; more.push({ a: L[i], b: L[i + 1], p: L[Math.max(0, i - 1)], q: L[Math.min(m - 1, i + 2)], u }, { a: R[i], b: R[i + 1], p: R[Math.max(0, i - 1)], q: R[Math.min(m - 1, i + 2)], u }); quad(l0, r0, at + 1, at); l0 = at; r0 = at + 1; } quad(l0, r0, R[i + 1], L[i + 1]); l0 = L[i + 1]; r0 = R[i + 1]; }
  }
  if (!more.length) return r; const N = n + more.length, big = <T extends Float32Array | Uint8Array>(x: T, k: number): T => { const o = new (x.constructor as new (n: number) => T)(N * k); o.set(x); return o; }, o: Raw = { n: N, pos: big(pos, 3), nor: big(r.nor, 3), col: big(r.col, 3), K: big(K, 2), ao: big(r.ao, 1), uv: big(uv, 2), wi: big(r.wi, 4), ww: big(r.ww, 4), idx: new Uint16Array(keep.length + tri.length) }; o.idx.set(keep); o.idx.set(tri, keep.length);
  for (const [j, { a, b, p, q, u }] of more.entries()) { if (j % 512 === 0) await breath(); const i = n + j, u2 = u * u, u3 = u2 * u, f0 = -0.5 * u3 + u2 - 0.5 * u, f1 = 1.5 * u3 - 2.5 * u2 + 1, f2 = -1.5 * u3 + 2 * u2 + 0.5 * u, f3 = 0.5 * u3 - 0.5 * u2, near = u < 0.5 ? a : b; for (let s = 0; s < 3; s++) { o.pos[i * 3 + s] = pos[p * 3 + s] * f0 + pos[a * 3 + s] * f1 + pos[b * 3 + s] * f2 + pos[q * 3 + s] * f3; o.nor[i * 3 + s] = r.nor[a * 3 + s] * (1 - u) + r.nor[b * 3 + s] * u; o.col[i * 3 + s] = r.col[a * 3 + s] * (1 - u) + r.col[b * 3 + s] * u; } for (let s = 0; s < 2; s++) { o.uv[i * 2 + s] = uv[a * 2 + s] * (1 - u) + uv[b * 2 + s] * u; o.K[i * 2 + s] = K[a * 2 + s]; } o.ao[i] = r.ao[a] * (1 - u) + r.ao[b] * u; for (let s = 0; s < 4; s++) { o.wi[i * 4 + s] = r.wi[near * 4 + s]; o.ww[i * 4 + s] = r.ww[near * 4 + s]; } }
  return o;
}
const qa = new THREE.Quaternion(), va = new THREE.Vector3();
/** Takes a standing shape (or a piece of one) into the sitting one, by its bones. */
function seated(r: Raw, f: Figure): Raw {
  const S = f.sit!, M = f.joints.map((j, i) => { const e = new THREE.Matrix4().makeRotationFromQuaternion(qa.set(...(S.q[i] as [number, number, number, number]))).elements; va.set(...j).applyQuaternion(qa); return [e[0], e[4], e[8], S.at[i][0] - va.x, e[1], e[5], e[9], S.at[i][1] - va.y, e[2], e[6], e[10], S.at[i][2] - va.z]; }), pos = new Float32Array(r.pos.length), nor = new Float32Array(r.nor.length), m = new Float64Array(12);
  for (let i = 0; i < r.n; i++) { m.fill(0); for (let s = 0; s < 3; s++) { const w = r.ww[i * 4 + s] / 255; if (w) { const b = M[r.wi[i * 4 + s]]; for (let k = 0; k < 12; k++) m[k] += b[k] * w; } } const x = r.pos[i * 3], y = r.pos[i * 3 + 1], z = r.pos[i * 3 + 2], u = r.nor[i * 3], v = r.nor[i * 3 + 1], w = r.nor[i * 3 + 2]; for (let k = 0; k < 3; k++) { pos[i * 3 + k] = m[k * 4] * x + m[k * 4 + 1] * y + m[k * 4 + 2] * z + m[k * 4 + 3]; nor[i * 3 + k] = m[k * 4] * u + m[k * 4 + 1] * v + m[k * 4 + 2] * w; } const l = 1 / (Math.hypot(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]) || 1); nor[i * 3] *= l; nor[i * 3 + 1] *= l; nor[i * 3 + 2] *= l; }
  return { ...r, pos, nor };
}
/** What is the same in both stances and what belongs to one, together as something to draw, bound as `rests(f, how)` says. */
export function whole(all: Raw, of: Stance, own: Raw, f: Figure, how: Stance): THREE.BufferGeometry {
  const a = how === "sit" && of === "up" && f.sit ? seated(all, f) : all, g = new THREE.BufferGeometry(), join = <T extends Float32Array | Uint8Array>(x: T, y: T): T => { const o = new (x.constructor as new (n: number) => T)(x.length + y.length); o.set(x); o.set(y, x.length); return o; }, idx = new Uint16Array(a.idx.length + own.idx.length); idx.set(a.idx); for (let i = 0; i < own.idx.length; i++) idx[a.idx.length + i] = own.idx[i] + a.n;
  const put = (k: string, x: Float32Array | Uint8Array, size: number, norm = false) => g.setAttribute(k, new THREE.BufferAttribute(x, size, norm)); put("position", join(a.pos, own.pos), 3); put("normal", join(a.nor, own.nor), 3); put("color", join(a.col, own.col), 3, true); put("aK", join(a.K, own.K), 2); put("aO", join(a.ao, own.ao), 1, true); put("aFu", join(a.uv, own.uv), 2); put("skinIndex", join(a.wi, own.wi), 4); put("skinWeight", join(a.ww, own.ww), 4, true); g.setIndex(new THREE.BufferAttribute(idx, 1)); if (a.K.some((k, i) => i % 2 === 0 && k === KIND.fur)) put("aT", runs(g, idx, f, how), 3); return g;
}
/** Which way the hair runs, point by point: on strips along their length, right on the head away from its pole. */
function runs(g: THREE.BufferGeometry, idx: Uint16Array, f: Figure, how: Stance): Float32Array {
  const P = g.getAttribute("position").array, U = g.getAttribute("aFu").array, K = g.getAttribute("aK").array, n = K.length / 2, T = new Float32Array(n * 3), { C, P: Z } = lies(f, how), d = new THREE.Vector3(), t = new THREE.Vector3(), down = new THREE.Vector3();
  for (let i = 0; i < idx.length; i += 3) { const a = idx[i], b = idx[i + 1], c = idx[i + 2]; if (K[a * 2] !== KIND.hair) continue; const u1 = U[b * 2] - U[a * 2], v1 = U[b * 2 + 1] - U[a * 2 + 1], u2 = U[c * 2] - U[a * 2], v2 = U[c * 2 + 1] - U[a * 2 + 1], w = u1 * v2 - u2 * v1, s = w < 0 ? -1 : 1; let x = 0, y = 0, z = 0; { const q = (e: number) => s * (u1 * (P[c * 3 + e] - P[a * 3 + e]) - u2 * (P[b * 3 + e] - P[a * 3 + e])); x = q(0); y = q(1); z = q(2); } const l = 1 / (Math.hypot(x, y, z) || 1); for (const e of [a, b, c]) { T[e * 3] += x * l; T[e * 3 + 1] += y * l; T[e * 3 + 2] += z * l; } }
  down.copy(Z).negate(); for (let i = 0; i < n; i++) { if (K[i * 2] === KIND.fur) { d.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).sub(C); t.copy(down).addScaledVector(d, -down.dot(d) / (d.lengthSq() || 1)); } else if (K[i * 2] === KIND.hair) t.set(T[i * 3], T[i * 3 + 1], T[i * 3 + 2]); else continue; const l = t.length(); if (l > 1e-6) t.divideScalar(l); T[i * 3] = t.x; T[i * 3 + 1] = t.y; T[i * 3 + 2] = t.z; } return T;
}
/** How the hair lies, standing or sitting: the middle of the head, the pole it leaves from, a way across. */
export function lies(f: Figure, how: Stance) {
  const F = f.fur ?? [0, f.eye + 0.03, 0, 0, 0.928, -0.371, 1, 0, 0, 1, 0], S = how === "sit" ? f.sit : undefined, j = f.joints[5], at = S ? S.at[5] : j, q = new THREE.Quaternion(); if (S) q.set(...(S.q[5] as [number, number, number, number])); const turn = (i: number) => new THREE.Vector3(F[i], F[i + 1], F[i + 2]).applyQuaternion(q);
  return { C: new THREE.Vector3(F[0] - j[0], F[1] - j[1], F[2] - j[2]).applyQuaternion(q).add(va.set(at[0], at[1], at[2])), P: turn(3), X: turn(6), falls: F[9], curl: F[10] };
}
/** The bones' places in a shape as it lies there, the other way round: what takes a point from it into its bone's own room. */
export function rests(f: Figure, how: Stance): THREE.Matrix4[] {
  const one = new THREE.Vector3(1, 1, 1), S = how === "sit" ? f.sit : undefined; return f.joints.map((j, i) => (S ? new THREE.Matrix4().compose(new THREE.Vector3(...S.at[i]), new THREE.Quaternion(...(S.q[i] as [number, number, number, number])), one) : new THREE.Matrix4().makeTranslation(...j)).invert());
}
/** How far somebody's trunk with its clothes reaches, by height and direction, and, sitting, how high the lap is: hands and arms keep clear of it. */
export class Girth {
  constructor(private R: Uint8Array, readonly mid: N3) {}
  /** from the pelvis' upright, at height `y`, towards `a` (0 ahead, to their left more) */
  reach(y: number, a: number) { const j = (y - 0.3) / 0.025 - 0.5, i = Math.floor(j), u = j - i, b = ((a / (2 * Math.PI)) * 24 + 48) % 24, k = Math.floor(b), w = b - k, at = (h: number) => (h < 0 || h > 49 ? 0 : (this.R[h * 24 + (k % 24)] * (1 - w) + this.R[h * 24 + ((k + 1) % 24)] * w) / 400), p = at(i), q = at(i + 1); return p && q ? p * (1 - u) + q * u : Math.max(p, q); }
  get sits() { return this.R.length > 1200; }
  /** how high the lap is at a place beside (`x`) and ahead of (`z`) the pelvis; 0: nothing there */
  lap(x: number, z: number) { if (!this.sits) return 0; const a = (x + 0.32) / 0.04 - 0.5, b = z / 0.04 - 0.5, i = Math.floor(a), j = Math.floor(b); let m = 0; for (let k = 0; k < 4; k++) { const X = i + (k & 1), Z = j + (k >> 1); if (X >= 0 && X < 16 && Z >= 0 && Z < 20) m = Math.max(m, this.R[1200 + Z * 16 + X] / 200); } return m; }
}
