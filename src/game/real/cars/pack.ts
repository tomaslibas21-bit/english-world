// Reads a car's file (tools/real/cars_pack.py): each new point is told as the step from where one would expect it (across
// the edge its face hangs on), its normal as the step from what the faces round it say, faces as how long ago each corner came in, low and high bytes apart, all of it gzipped.
import * as THREE from "three";
import type { V3 } from "../kit";
import type { Seat } from "./types";

export interface CarInfo { driver: Seat; passenger: Seat; back: Seat[]; wheel: { at: V3; r: number; tilt: number; rim: number }; gas: V3; rest: V3; door: V3; mirror: V3; stands: { front: number; back: number; side: number; r: number }; size: V3; wheels: V3[]; hinge?: V3; roofed?: boolean; /** a stripe in the second colour: from and to (height), from and to (z) */ band?: [number, number, number, number]; /** where the wipers run (paint.ts) */ wipe?: [number, number, number, number]; /** a bus's folding doors: where each leaf hangs, how far it turns */ leaves?: { at: V3; turn: number }[] }
/** One piece of a car: what is solid, what one sees through. */
export type Piece = "body" | "door" | "wheel" | "steer" | `leaf${number}`;
export type Level = Partial<Record<Piece | "door-", { solid?: THREE.BufferGeometry; glass?: THREE.BufferGeometry; tris: number }>>;
export interface CarShape { name: string; info: CarInfo; levels: Level[] }
interface Sheet { P: Float32Array; N: Int16Array; U: Uint16Array; C: Uint8Array; F: Uint32Array }
/** how the files are written (FORM in tools/real/cars.py) */
const FORM = 2;
const unzig = (v: number) => (v & 1 ? -((v + 1) >> 1) : v >> 1);

/** `kinds`: the materials' names as garage.ts counts them; `other`: how to get the car this one is made from */
export async function readCar(url: string, kinds: string[], other: (name: string) => Promise<CarShape>): Promise<CarShape> {
  const file = async (o?: RequestInit) => { const got = await fetch(url, o); if (!got.ok) throw new Error(url); const b = await new Response(got.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(); return new TextDecoder().decode(new Uint8Array(b, 4, 12)).startsWith(`{"form": ${FORM},`) ? b : null; };
  const b = (await file()) ?? (await file({ cache: "reload" })); if (!b) throw new Error("written another way: " + url); // (one the browser has kept from before)
  const n0 = new DataView(b).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n0))) as { name: string; base: string | null; step: number; bits: number; kinds: string[]; info: CarInfo; lods: [string, Piece, number, number][][]; at: Record<string, [number, number]> }, base = 4 + n0, to = J.kinds.map((k) => Math.max(0, kinds.indexOf(k)));
  const planes = (k: string) => { const [o, n] = J.at[k], a = new Uint8Array(b, base + o, n * 2), r = new Uint16Array(n); for (let i = 0; i < n; i++) r[i] = a[i] | (a[n + i] << 8); return r; }, bytes = (k: string) => new Uint8Array(b, base + J.at[k][0], J.at[k][1]);
  const sheet = (key: string): Sheet => {
    const f = planes(key + "f"), F = new Uint32Array(f.length); let hw = -1; for (let i = 0; i < f.length; i++) { const v = hw + 1 - f[i]; F[i] = v; if (v > hw) hw = v; }
    const n = hw + 1, p = planes(key + "p"), q = planes(key + "n"), u = planes(key + "u"), K = bytes(key + "k"), O = bytes(key + "o"), D = [0, 1, 2].map((i) => p.subarray(i * n, i * n + n)).concat([0, 1].map((i) => q.subarray(i * n, i * n + n)), [0, 1].map((i) => u.subarray(i * n, i * n + n))), V = D.map(() => new Int32Array(n)), A = new Int32Array(n);
    // (the point across an edge: found again by the edge, kept in a table of its own)
    let size = 1024; while (size < f.length * 2.2) size *= 2; const ka = new Int32Array(size).fill(-1), kb = new Int32Array(size), kc = new Int32Array(size), slot = (a: number, z: number) => { let h = (Math.imul(a, 73856093) ^ Math.imul(z, 19349663)) & (size - 1); while (ka[h] >= 0 && (ka[h] !== a || kb[h] !== z)) h = (h + 1) & (size - 1); return h; }; let m = 0;
    for (let i = 0; i < F.length; i += 3) { for (let e = 0; e < 3; e++) if (F[i + e] === m) { let a = F[i + ((e + 1) % 3)], z = F[i + ((e + 2) % 3)], c = -1; if (a < m && z < m) { const h = slot(a, z); if (ka[h] >= 0) c = kc[h]; } else a = z = a < m ? a : z < m ? z : m - 1; for (let k = 0; k < 7; k++) { if (k === 3 || k === 4) continue; const v = V[k]; v[m] = (m ? (k < 3 && c >= 0 ? v[a] + v[z] - v[c] : (v[a] + v[z]) >> 1) : 0) + unzig(D[k][m]); } A[m] = ((m ? (A[a] + A[z]) >> 1 : 0) + ((O[m] << 24) >> 24)); m++; } for (let e = 0; e < 3; e++) { const a = F[i + ((e + 1) % 3)], z = F[i + e], h = slot(a, z); ka[h] = a; kb[h] = z; kc[h] = F[i + ((e + 2) % 3)]; } }
    // (which way a point looks: the step from what the faces round it say)
    const S = 2 ** J.bits / 2 - 1, Q = new Float64Array(n * 3), [X, Y, Z] = V; for (let i = 0; i < F.length; i += 3) { const a = F[i], b = F[i + 1], c = F[i + 2], ux = X[b] - X[a], uy = Y[b] - Y[a], uz = Z[b] - Z[a], wx = X[c] - X[a], wy = Y[c] - Y[a], wz = Z[c] - Z[a], nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; for (const q of [a * 3, b * 3, c * 3]) { Q[q] += nx; Q[q + 1] += ny; Q[q + 2] += nz; } }
    for (let i = 0; i < n; i++) { let x = Q[i * 3], y = Q[i * 3 + 1], z = Q[i * 3 + 2]; const l = Math.abs(x) + Math.abs(y) + Math.abs(z); if (l <= 1e-6) { x = 0; y = 1; z = 0; } else { x /= l; y /= l; z /= l; } if (z < 0) { const w = x; x = (1 - Math.abs(y)) * (w >= 0 ? 1 : -1); y = (1 - Math.abs(w)) * (y >= 0 ? 1 : -1); } V[3][i] = Math.round(x * S) + unzig(D[3][i]); V[4][i] = Math.round(y * S) + unzig(D[4][i]); }
    const P = new Float32Array(n * 3), N = new Int16Array(n * 3), U = new Uint16Array(n * 2), C = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) P[i * 3 + k] = V[k][i] * J.step; let x = V[3][i] / S, y = V[4][i] / S; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const w = x; x = (1 - Math.abs(y)) * (w < 0 ? -1 : 1); y = (1 - Math.abs(w)) * (y < 0 ? -1 : 1); } const l = 32767 / Math.hypot(x, y, z); N[i * 3] = x * l; N[i * 3 + 1] = y * l; N[i * 3 + 2] = z * l; U[i * 2] = V[5][i] * 16; U[i * 2 + 1] = V[6][i] * 16; C[i * 4] = to[K[i]]; C[i * 4 + 1] = Math.min(255, A[i] * 8.23); } return { P, N, U, C, F };
  };
  const twin = (s: Sheet): Sheet => { const P = s.P.slice(), N = s.N.slice(), F = s.F.slice(); for (let i = 0; i < P.length; i += 3) { P[i] = -P[i]; N[i] = -N[i]; } for (let i = 0; i < F.length; i += 3) { const a = F[i]; F[i] = F[i + 1]; F[i + 1] = a; } return { P, N, U: s.U, C: s.C, F }; };
  const levels = J.lods.map((l): Level => { const by = new Map<string, Sheet[]>(), put = (p: string, g: number, s: Sheet) => { const k = p + (g ? "|glass" : "|solid"); by.set(k, [...(by.get(k) ?? []), s]); }; for (const [key, piece, half, g] of l) { const s = sheet(key); put(piece, g, s); if (half && piece === "door") put("door-", g, twin(s)); else if (half && piece !== "wheel") put(piece, g, twin(s)); } const o: Level = {}; for (const [k, s] of by) { const [p, g] = k.split("|") as [Piece, "solid" | "glass"], e = (o[p] ??= { tris: 0 }); e[g] = whole(s); e.tris += s.reduce((a, q) => a + q.F.length / 3, 0); } return o; });
  if (J.base) { const B = (await other(J.base)).levels; levels.forEach((l, i) => { const o: Level = { ...B[i] }; for (const k of Object.keys(l) as (keyof Level)[]) { const a = l[k]!, z = o[k]; o[k] = z ? { solid: joined(z.solid, a.solid), glass: joined(z.glass, a.glass), tris: a.tris + z.tris } : a; } levels[i] = o; }); }
  return { name: J.name, info: J.info, levels };
}
const joined = (a?: THREE.BufferGeometry, b?: THREE.BufferGeometry) => { if (!a || !b) return a ?? b; const s = (g: THREE.BufferGeometry): Sheet => ({ P: g.getAttribute("position").array as Float32Array, N: g.getAttribute("normal").array as Int16Array, U: g.getAttribute("uv").array as Uint16Array, C: g.getAttribute("aCar").array as Uint8Array, F: Uint32Array.from(g.index!.array) }); return whole([s(a), s(b)]); };
/** Several sheets as one shape: place, normal, picture, what it is made of (which kind; how much light gets there). */
function whole(l: Sheet[]): THREE.BufferGeometry {
  const n = l.reduce((a, s) => a + s.P.length / 3, 0), f = l.reduce((a, s) => a + s.F.length, 0), P = new Float32Array(n * 3), N = new Int16Array(n * 3), U = new Uint16Array(n * 2), C = new Uint8Array(n * 4), F = n < 65536 ? new Uint16Array(f) : new Uint32Array(f); let v = 0, i = 0;
  for (const s of l) { P.set(s.P, v * 3); N.set(s.N, v * 3); U.set(s.U, v * 2); C.set(s.C, v * 4); for (let k = 0; k < s.F.length; k++) F[i + k] = s.F[k] + v; v += s.P.length / 3; i += s.F.length; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3, true)); g.setAttribute("uv", new THREE.BufferAttribute(U, 2, true)); g.setAttribute("aCar", new THREE.BufferAttribute(C, 4)); g.setIndex(new THREE.BufferAttribute(F, 1)); g.computeBoundingSphere(); return g;
}
