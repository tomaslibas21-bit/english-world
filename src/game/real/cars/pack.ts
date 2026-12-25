// Reads a car's file (tools/real/cars_pack.py): each new point is told as the step from where one would expect it (across
// the edge its face hangs on), its normal as the step from what the faces round it say, faces as how long ago each corner came in, low and high bytes apart, all of it gzipped.
import * as THREE from "three";
import type { V3 } from "../kit";
import { bits } from "../turns";
import type { Seat } from "./types";
import { fetchFile } from "../line";

export interface CarInfo { driver: Seat; passenger: Seat; back: Seat[]; wheel: { at: V3; r: number; tilt: number; rim: number }; gas: V3; rest: V3; door: V3; mirror: V3; stands: { front: number; back: number; side: number; r: number }; size: V3; wheels: V3[]; hinge?: V3; roofed?: boolean; /** a stripe in the second colour: from and to (height), from and to (z) */ band?: [number, number, number, number]; /** where the wipers run (paint.ts) */ wipe?: [number, number, number, number]; /** a bus's folding doors: where each leaf hangs, how far it turns */ leaves?: { at: V3; turn: number }[] }
/** One piece of a car: what is solid, what one sees through. */
export type Piece = "body" | "door" | "wheel" | "steer" | `leaf${number}`;
export type Level = Partial<Record<Piece | "door-", { solid?: THREE.BufferGeometry; glass?: THREE.BufferGeometry; tris: number }>>;
export interface CarShape { name: string; info: CarInfo; levels: Level[] }
interface Sheet { P: Float32Array; N: Int16Array; U: Uint16Array; C: Uint8Array; F: Uint32Array }
/** how the files are written (FORM in tools/real/cars.py) */
const FORM = 2;
// The two pairs of opposite edges of a pane. Store the distances in the glass's unused
// picture coordinates and two spare bytes. This also works for a window made of just two triangles.
function* seals(g: THREE.BufferGeometry, glass: number): Generator<void, void> {
  const { position: p, aCar: k, uv } = g.attributes, f = g.index!;
  const points = Array.from({ length: p.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(p, i));
  const edges = new Map<number, [number, number, number]>();
  for (let i = 0; i < f.count; i += 3) {
    if (k.getX(f.getX(i)) !== glass) continue;
    for (let j = 0; j < 3; j++) {
      const a = f.getX(i + j), b = f.getX(i + (j + 1) % 3);
      if (Math.abs(points[a].x) + Math.abs(points[b].x) < 0.001) continue;
      const key = Math.min(a, b) * p.count + Math.max(a, b);
      if (!edges.delete(key)) edges.set(key, [a, b, f.getX(i + (j + 2) % 3)]);
    }
  }
  yield;
  const along = new THREE.Vector3(), inwards = new THREE.Vector3(), v = new THREE.Vector3();
  const sides: { line: THREE.Line3; slot: number }[] = [];
  for (const [a, b, c] of edges.values()) {
    along.subVectors(points[b], points[a]).normalize();
    inwards.subVectors(points[c], points[a]);
    inwards.addScaledVector(along, -inwards.dot(along)).normalize();
    const slot = Math.abs(inwards.y) > Math.abs(along.y) ? (inwards.y > 0 ? 0 : 1) : along.y > 0 ? 2 : 3;
    sides.push({ line: new THREE.Line3(points[a], points[b]), slot });
  }
  for (let i = 0; i < p.count; i++) {
    if (k.getX(i) !== glass) continue;
    if (i % 64 === 0) yield;
    const d = [1, 1, 1, 1];
    for (const { line, slot } of sides) d[slot] = Math.min(d[slot], line.closestPointToPoint(points[i], true, v).distanceToSquared(points[i]));
    uv.setXY(i, Math.sqrt(d[0]), Math.sqrt(d[1]));
    k.setZ(i, Math.round(255 * Math.sqrt(d[2]))); k.setW(i, Math.round(255 * Math.sqrt(d[3])));
  }
}

const unzig = (v: number) => (v & 1 ? -((v + 1) >> 1) : v >> 1);

// The chrome below the saloon's front window used to stay on the body,
// right across the opening. Give its existing triangles to the moving door.
function windowStrip(s: Sheet, chrome: number): Sheet | null {
  const edge = (i: number) => {
    const x = s.P[i * 3], y = s.P[i * 3 + 1], z = s.P[i * 3 + 2];
    return s.C[i * 4] === chrome && x > 0.71 && y > 0.912 && y < 0.936 && z >= -0.42 && z < 0.72;
  };
  let n = 0;
  const ids = new Map<number, number>(), faces: number[] = [];
  for (let i = 0; i < s.F.length; i += 3) {
    const a = s.F[i], b = s.F[i + 1], c = s.F[i + 2];
    if (edge(a) && edge(b) && edge(c)) {
      for (const j of [a, b, c]) {
        if (!ids.has(j)) ids.set(j, ids.size);
        faces.push(ids.get(j)!);
      }
    } else {
      s.F[n++] = a; s.F[n++] = b; s.F[n++] = c;
    }
  }
  if (!faces.length) return null;
  s.F = s.F.subarray(0, n);
  const P = new Float32Array(ids.size * 3), N = new Int16Array(P.length), U = new Uint16Array(ids.size * 2), C = new Uint8Array(ids.size * 4);
  ids.forEach((j, i) => {
    P.set(s.P.subarray(i * 3, i * 3 + 3), j * 3); N.set(s.N.subarray(i * 3, i * 3 + 3), j * 3);
    U.set(s.U.subarray(i * 2, i * 2 + 2), j * 2); C.set(s.C.subarray(i * 4, i * 4 + 4), j * 4);
  });
  return { P, N, U, C, F: new Uint32Array(faces) };
}

/** `kinds`: the materials' names as garage.ts counts them; `other`: how to get the car this one is made from (it stops at each `yield`: turns.ts) */
export async function readCar(url: string, kinds: string[], other: (name: string) => Promise<CarShape>): Promise<CarShape> {
  const file = async (o?: RequestInit) => { const got = await fetchFile(url, o); if (!got.ok) throw new Error(url); const b = await new Response(got.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(); return new TextDecoder().decode(new Uint8Array(b, 4, 12)).startsWith(`{"form": ${FORM},`) ? b : null; };
  const b = (await file()) ?? (await file({ cache: "reload" })); if (!b) throw new Error("written another way: " + url); // (one the browser has kept from before)
  const n0 = new DataView(b).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n0))) as { name: string; base: string | null; step: number; bits: number; kinds: string[]; info: CarInfo; lods: [string, Piece, number, number][][]; at: Record<string, [number, number]> }, base = 4 + n0, to = J.kinds.map((k) => Math.max(0, kinds.indexOf(k)));
  const planes = (k: string) => { const [o, n] = J.at[k], a = new Uint8Array(b, base + o, n * 2), r = new Uint16Array(n); for (let i = 0; i < n; i++) r[i] = a[i] | (a[n + i] << 8); return r; }, bytes = (k: string) => new Uint8Array(b, base + J.at[k][0], J.at[k][1]);
  function* sheet(key: string): Generator<void, Sheet> {
    const f = planes(key + "f"), F = new Uint32Array(f.length); let hw = -1; for (let i = 0; i < f.length; i++) { const v = hw + 1 - f[i]; F[i] = v; if (v > hw) hw = v; }
    const n = hw + 1, p = planes(key + "p"), q = planes(key + "n"), u = planes(key + "u"), K = bytes(key + "k"), O = bytes(key + "o"), D = [0, 1, 2].map((i) => p.subarray(i * n, i * n + n)).concat([0, 1].map((i) => q.subarray(i * n, i * n + n)), [0, 1].map((i) => u.subarray(i * n, i * n + n))), V = D.map(() => new Int32Array(n)), A = new Int32Array(n);
    // (the point across an edge: found again by the edge, kept in a table of its own)
    let size = 1024; while (size < f.length * 2.2) size *= 2; const ka = new Int32Array(size).fill(-1), kb = new Int32Array(size), kc = new Int32Array(size), slot = (a: number, z: number) => { let h = (Math.imul(a, 73856093) ^ Math.imul(z, 19349663)) & (size - 1); while (ka[h] >= 0 && (ka[h] !== a || kb[h] !== z)) h = (h + 1) & (size - 1); return h; }; let m = 0; yield;
    for (let i = 0; i < F.length; i += 3) { if (i % 6144 === 0) yield; for (let e = 0; e < 3; e++) if (F[i + e] === m) { let a = F[i + ((e + 1) % 3)], z = F[i + ((e + 2) % 3)], c = -1; if (a < m && z < m) { const h = slot(a, z); if (ka[h] >= 0) c = kc[h]; } else a = z = a < m ? a : z < m ? z : m - 1; for (let k = 0; k < 7; k++) { if (k === 3 || k === 4) continue; const v = V[k]; v[m] = (m ? (k < 3 && c >= 0 ? v[a] + v[z] - v[c] : (v[a] + v[z]) >> 1) : 0) + unzig(D[k][m]); } A[m] = ((m ? (A[a] + A[z]) >> 1 : 0) + ((O[m] << 24) >> 24)); m++; } for (let e = 0; e < 3; e++) { const a = F[i + ((e + 1) % 3)], z = F[i + e], h = slot(a, z); ka[h] = a; kb[h] = z; kc[h] = F[i + ((e + 2) % 3)]; } }
    yield; // (which way a point looks: the step from what the faces round it say)
    const S = 2 ** J.bits / 2 - 1, Q = new Float64Array(n * 3), [X, Y, Z] = V; for (let i = 0; i < F.length; i += 3) { const a = F[i], b = F[i + 1], c = F[i + 2], ux = X[b] - X[a], uy = Y[b] - Y[a], uz = Z[b] - Z[a], wx = X[c] - X[a], wy = Y[c] - Y[a], wz = Z[c] - Z[a], nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; for (const q of [a * 3, b * 3, c * 3]) { Q[q] += nx; Q[q + 1] += ny; Q[q + 2] += nz; } } yield;
    for (let i = 0; i < n; i++) { let x = Q[i * 3], y = Q[i * 3 + 1], z = Q[i * 3 + 2]; const l = Math.abs(x) + Math.abs(y) + Math.abs(z); if (l <= 1e-6) { x = 0; y = 1; z = 0; } else { x /= l; y /= l; z /= l; } if (z < 0) { const w = x; x = (1 - Math.abs(y)) * (w >= 0 ? 1 : -1); y = (1 - Math.abs(w)) * (y >= 0 ? 1 : -1); } V[3][i] = Math.round(x * S) + unzig(D[3][i]); V[4][i] = Math.round(y * S) + unzig(D[4][i]); }
    yield; const P = new Float32Array(n * 3), N = new Int16Array(n * 3), U = new Uint16Array(n * 2), C = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { if (i % 4096 === 4095) yield; for (let k = 0; k < 3; k++) P[i * 3 + k] = V[k][i] * J.step; let x = V[3][i] / S, y = V[4][i] / S; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const w = x; x = (1 - Math.abs(y)) * (w < 0 ? -1 : 1); y = (1 - Math.abs(w)) * (y < 0 ? -1 : 1); } const l = 32767 / Math.hypot(x, y, z); N[i * 3] = x * l; N[i * 3 + 1] = y * l; N[i * 3 + 2] = z * l; U[i * 2] = V[5][i] * 16; U[i * 2 + 1] = V[6][i] * 16; C[i * 4] = to[K[i]]; C[i * 4 + 1] = Math.min(255, A[i] * 8.23); } return { P, N, U, C, F };
  }
  const twin = (s: Sheet): Sheet => { const P = s.P.slice(), N = s.N.slice(), F = s.F.slice(); for (let i = 0; i < P.length; i += 3) { P[i] = -P[i]; N[i] = -N[i]; } for (let i = 0; i < F.length; i += 3) { const a = F[i]; F[i] = F[i + 1]; F[i + 1] = a; } return { P, N, U: s.U, C: s.C, F }; };
  function* read(l: (typeof J.lods)[0]): Generator<void, Level> { const by = new Map<string, Sheet[]>(), put = (p: string, g: number, s: Sheet) => { const k = p + (g ? "|glass" : "|solid"); by.set(k, [...(by.get(k) ?? []), s]); }; for (const [key, piece, half, g] of l) { const s = yield* sheet(key); yield;
    if (!g && piece === "body" && l === J.lods[0] && (J.name === "van" || J.name === "sedan"))
      roundLips(s, J.info, kinds.indexOf("wing"));
    if (J.name === "sedan" && l === J.lods[0] && piece === "body" && half && !g) {
      const strip = windowStrip(s, kinds.indexOf("chrome"));
      if (strip) { put("door", 0, strip); put("door-", 0, twin(strip)); }
    }
    put(piece, g, s); if (half && piece === "door") put("door-", g, twin(s)); else if (half && piece !== "wheel") put(piece, g, twin(s)); } const o: Level = {}; for (const [k, s] of by) { yield; const [p, g] = k.split("|") as [Piece, "solid" | "glass"], e = (o[p] ??= { tris: 0 }); e[g] = whole(s); e.tris += s.reduce((a, q) => a + q.F.length / 3, 0); } return o; }
  const levels: Level[] = []; for (const l of J.lods) levels.push(await bits(read(l)));
  // The lens is a wraparound strip. Measure along the face and then round the corner.
  const tail = kinds.indexOf("tail"), amber = kinds.indexOf("amber");
  for (const level of levels) {
    if (!level.body?.solid) continue;
    const { position: p, uv, aCar: k } = level.body.solid.attributes;
    const bounds = Array.from({ length: 4 }, () => new THREE.Box2()), q = new THREE.Vector2();
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < p.count; i++) {
      const t = k.getX(i);
      if (t !== tail && t !== amber) continue;
      const z = p.getZ(i), box = bounds[(t === tail ? 0 : 2) + (z > 0 ? 1 : 0)];
      q.set(Math.abs(p.getX(i)) - Math.abs(z), p.getY(i));
      if (!pass) box.expandByPoint(q);
      else if (box.max.x > box.min.x && box.max.y > box.min.y) {
        box.getParameter(q, q);
        uv.setXY(i, q.x, q.y);
      }
    }
  }
  for (const [i, level] of levels.entries()) for (const part of Object.values(level)) {
    if (part?.glass) await bits(seals(part.glass, kinds.indexOf("glass")));
    // The signs have to sit just outside the rounded housings, even on the simpler shapes.
    if (!part?.solid || !["bus", "taxi", "pickup"].includes(J.name)) continue;
    const { position: p, aCar: k } = part.solid.attributes;
    for (let j = 0; j < p.count; j++) {
      const name = kinds[k.getX(j)], x = Math.abs(p.getX(j)), y = p.getY(j), z = p.getZ(j);
      if (name === "sheet" && y > 1.45) {
        if (J.name === "taxi") p.setZ(j, z + Math.sign(z + 0.24) * 0.013);
        if (J.name === "bus" && y > 2.4 && z > 4) p.setZ(j, z + 0.062);
      }
      if (J.name === "pickup" && i > 0 && name === "dark" && x < 0.48 && y > 0.62 && y < 0.83 && z > 2.07) {
        p.setZ(j, Math.max(z, 2.19 - x * x * 0.12));
        part.solid.attributes.uv.setX(j, 1);
      }
      // A triangle across the pickup's nose used to cover the grille and half the lamps.
      if (J.name === "pickup" && i > 0 && name === "wing" && z > 2.05 && y > 0.595 && y < 0.83 && x < 0.79)
        p.setZ(j, Math.min(z, 2.108 - x * x * 0.17));
    }
  }
  if (J.base) { const B = (await other(J.base)).levels; levels.forEach((l, i) => { const o: Level = { ...B[i] }; for (const k of Object.keys(l) as (keyof Level)[]) { const a = l[k]!, z = o[k]; o[k] = z ? { solid: joined(z.solid, a.solid), glass: joined(z.glass, a.glass), tris: a.tris + z.tris } : a; } levels[i] = o; }); }
  // On the vans and lorries the door steps round the wheel arch. The hinge
  // belongs at its front edge, well ahead of the bottom corner in the file.
  const hinge = J.info.hinge, door = levels[0].door?.solid;
  if (hinge && door && hinge[2] - J.info.driver.hip[2] < 0.6) {
    door.computeBoundingBox();
    hinge[2] = door.boundingBox!.max.z - 0.01;
  }
  return { name: J.name, info: J.info, levels };
}
const joined = (a?: THREE.BufferGeometry, b?: THREE.BufferGeometry) => { if (!a || !b) return a ?? b; const s = (g: THREE.BufferGeometry): Sheet => ({ P: g.getAttribute("position").array as Float32Array, N: g.getAttribute("normal").array as Int16Array, U: g.getAttribute("uv").array as Uint16Array, C: g.getAttribute("aCar").array as Uint8Array, F: Uint32Array.from(g.index!.array) }); return whole([s(a), s(b)]); };
/** Several sheets as one shape: place, normal, picture, what it is made of (which kind; how much light gets there). */
function whole(l: Sheet[]): THREE.BufferGeometry {
  const n = l.reduce((a, s) => a + s.P.length / 3, 0), f = l.reduce((a, s) => a + s.F.length, 0), P = new Float32Array(n * 3), N = new Int16Array(n * 3), U = new Uint16Array(n * 2), C = new Uint8Array(n * 4), F = n < 65536 ? new Uint16Array(f) : new Uint32Array(f); let v = 0, i = 0;
  for (const s of l) { P.set(s.P, v * 3); N.set(s.N, v * 3); U.set(s.U, v * 2); C.set(s.C, v * 4); for (let k = 0; k < s.F.length; k++) F[i + k] = s.F[k] + v; v += s.P.length / 3; i += s.F.length; }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 3, true)); g.setAttribute("uv", new THREE.BufferAttribute(U, 2, true)); g.setAttribute("aCar", new THREE.BufferAttribute(C, 4)); g.setIndex(new THREE.BufferAttribute(F, 1)); g.computeBoundingSphere(); return g;
}

// Where a chord of the wheel opening is long, carry its middle out to the circle.
// Both triangles along that edge must use the same new point.
function roundLips(s: Sheet, info: CarInfo, wing: number) {
  const { P, C, F } = s, { front, back, r } = info.stands, y = r + .004;
  const mid = new Map<number, number>(), pairs: [number, number, number, number][] = [], faces: number[] = [];
  const split = (a: number, b: number) => {
    if (C[4*a] !== wing || C[4*b] !== wing) return -1;
    const A = 3*a, B = 3*b, z = P[A+2] > 0 ? front : back;
    const ax = P[A+2]-z, ay = P[A+1]-y, bx = P[B+2]-z, by = P[B+1]-y;
    const ra = Math.hypot(ax,ay), rb = Math.hypot(bx,by);
    if (Math.max(Math.abs(ra-r-.06),Math.abs(rb-r-.06)) > .037 || Math.abs(ra-rb) > .029) return -1;
    const d = (ra+rb) / Math.max(.001, Math.hypot(ax+bx,ay+by));
    if (d < 1.002 || d > 1.09) return -1;
    const key = Math.min(a,b)*P.length + Math.max(a,b), old = mid.get(key);
    if (old !== undefined) return old;
    const i = P.length / 3 + pairs.length;
    mid.set(key,i); pairs.push([a,b,y+(ay+by)*.5*d,z+(ax+bx)*.5*d]); return i;
  };
  for (let i=0; i<F.length; i+=3) {
    const a=F[i], b=F[i+1], c=F[i+2];
    if (C[4*a] !== wing) { faces.push(a,b,c); continue; }
    const ab=split(a,b), bc=split(b,c), ca=split(c,a);
    const cut = (x:number,y:number,z:number,u:number,v:number) => {
      faces.push(x,u,z);
      if(v<0) faces.push(u,y,z); else faces.push(u,y,v, u,v,z);
    };
    if (ab>=0 && bc>=0 && ca>=0) faces.push(a,ab,ca, b,bc,ab, c,ca,bc, ab,bc,ca);
    else if (ab>=0 && ca<0) cut(a,b,c,ab,bc);
    else if (bc>=0) cut(b,c,a,bc,ca);
    else if (ca>=0) cut(c,a,b,ca,ab);
    else faces.push(a,b,c);
  }
  if (!pairs.length) return;
  const more = (src: ArrayLike<number>, w:number) => {
    const out = Array.from(src);
    for(const [a,b,Y,Z] of pairs) for(let j=0;j<w;j++)
      out.push(src === P ? (j===1 ? Y : j===2 ? Z : (P[3*a]+P[3*b])*.5) : Math.round((src[a*w+j]+src[b*w+j])*.5));
    return out;
  };
  s.P = Float32Array.from(more(P,3)); s.N = Int16Array.from(more(s.N,3));
  s.U = Uint16Array.from(more(s.U,2)); s.C = Uint8Array.from(more(C,4)); s.F = Uint32Array.from(faces);
}
