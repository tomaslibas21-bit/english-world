// The parts plants are put together from: cards with a twig's picture (leaves.ts) on them, bent strips for long leaves,
// tubes for wood. Every point also knows how open it lies to the sky and how it moves in the wind.
import * as THREE from "three";
import { SHEET } from "./leaves";
import { GUST_GLSL } from "../wind";
import type { RGB, V3 } from "../kit";

/** `o`: how open to the sky (0 to 1); `s`: wind, four numbers a point (see WIND below); `t`: where on the sheet, or [0, 0] for plain colour. */
export interface Shape { p: number[]; n: number[]; c: number[]; o: number[]; s: number[]; t: number[]; i: number[] }
export const shape = (): Shape => ({ p: [], n: [], c: [], o: [], s: [], t: [], i: [] });
export type Sway = [number, number, number, number];
/** The wind on a plant's point, in the plant's own space: the whole plant leans in gusts (`aSway.x`, metres / 0.6), each
 *  branch or frond swings by itself (`y`, metres / 0.6; `z` its own beat) and is pressed to the lee, leaves tremble (`w`). The gusts are the town's: wind.ts. */
export const WIND = `${GUST_GLSL} uniform float uTime; attribute vec4 aSway;
vec3 plantWind(vec3 p, vec3 n, vec3 at){ float t = uTime, h = fract(at.x * .137 + at.z * .311) * 6.283, g = gustAt(at.xz, t), q = aSway.z * 6.283 + h;
  vec3 o = vec3(.75, 0., .5) * aSway.x * .6 * (g * .7 + .3 * g * sin(t * 1.15 + h)); float b = aSway.y * .6 * (.12 + g), w = 1. + .5 * fract(aSway.z * 5.); o += vec3(sin(t * 1.55 * w + q), .7 * sin(t * 1.9 * w + q * 1.7), cos(t * 1.37 * w + q * 1.3)) * b + vec3(.75, .10, .5) * aSway.y * .75 * g * g;
  float f = t * (5.2 + 1.8 * fract(aSway.z * 7.)) + dot(p, vec3(7.1, 5.3, 6.7)) + h; o += (n * sin(f) + vec3(.4, .2, -.4) * sin(f * .73 + 1.)) * aSway.w * .035 * (.25 + 1.2 * g); return o; }`;

/** A shape as the graphics card wants it: plain lists, so that it can be made beside the page and handed over. */
export interface Geo { p: Float32Array<ArrayBuffer>; n: Int8Array<ArrayBuffer>; c: Uint8Array<ArrayBuffer>; s: Uint8Array<ArrayBuffer>; t: Uint16Array<ArrayBuffer>; i: Uint16Array<ArrayBuffer> | Uint32Array<ArrayBuffer>; /** the ball round it: x, y, z, r; its box: from, to */ ball: number[]; box: number[] }
export function packed(q: Shape): Geo {
  const n = q.p.length / 3, N = new Int8Array(n * 4), C = new Uint8Array(n * 4), S = new Uint8Array(n * 4), T = new Uint16Array(n * 2);
  for (let i = 0; i < n; i++) { const l = Math.hypot(q.n[i * 3], q.n[i * 3 + 1], q.n[i * 3 + 2]) || 1; for (let a = 0; a < 3; a++) { N[i * 4 + a] = Math.round((q.n[i * 3 + a] / l) * 127); C[i * 4 + a] = Math.min(255, Math.round(Math.sqrt(Math.max(0, q.c[i * 3 + a]) / 2) * 255)); } C[i * 4 + 3] = Math.round(Math.min(1, Math.max(0, q.o[i])) * 255); for (let a = 0; a < 4; a++) S[i * 4 + a] = Math.round(Math.min(1, Math.max(0, q.s[i * 4 + a])) * 255); T[i * 2] = Math.round(q.t[i * 2] * 65535); T[i * 2 + 1] = Math.round(q.t[i * 2 + 1] * 65535); }
  const p = new Float32Array(q.p), g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.computeBoundingSphere(); g.computeBoundingBox(); const b = g.boundingSphere!, o = g.boundingBox!; return { p, n: N, c: C, s: S, t: T, i: n > 65535 ? new Uint32Array(q.i) : new Uint16Array(q.i), ball: [...b.center.toArray(), b.radius], box: [...o.min.toArray(), ...o.max.toArray()] };
}
export function wrapped(q: Geo): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(q.p, 3)); g.setAttribute("normal", new THREE.BufferAttribute(q.n, 4, true)); g.setAttribute("aCol", new THREE.BufferAttribute(q.c, 4, true)); g.setAttribute("aSway", new THREE.BufferAttribute(q.s, 4, true)); g.setAttribute("uv", new THREE.BufferAttribute(q.t, 2, true)); g.setIndex(new THREE.BufferAttribute(q.i, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...q.ball), q.ball[3]); g.boundingBox = new THREE.Box3(new THREE.Vector3(...q.box), new THREE.Vector3(...q.box.slice(3))); return g;
}
export const toGeo = (q: Shape): THREE.BufferGeometry => wrapped(packed(q));

const A = new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Vector3(), Q = new THREE.Vector3(), OUT = new THREE.Vector3();
/** A twig's picture: `at` its foot, `way` where it grows, `out` where the plant's outside is from here. */
export interface Card { at: V3; way: V3; out: V3; size: number; wide: number; pic: number; c: RGB; open: number; s: Sway; /** turn about its own length */ roll: number; /** 0: the light falls on it as on a round bush, 1: as on a flat leaf */ flat?: number }
/** `fine`: bent across the middle (four triangles instead of two); `grow`: bigger, where fewer stand for many; `thin`: narrower (stands for its shade without the picture). */
export function card(to: Shape, q: Card, fine: boolean, grow = 1, thin = 1, centre = grow) {
  const [NX, NY] = SHEET, L = q.size * grow, W = L * q.wide * thin; A.set(...q.way).normalize(); OUT.set(...q.out); M.copy(OUT); M.y += 0.55; B.crossVectors(A, M); if (B.lengthSq() < 1e-4) B.set(1, 0, 0); B.normalize(); B.applyAxisAngle(A, q.roll); M.crossVectors(B, A).normalize();
  const o0 = to.p.length / 3, rows = fine ? [0, 0.5, 1] : [0, 1], cu = q.pic % NX, cv = NY - 1 - Math.floor(q.pic / NX), e = 0.005, f = q.flat ?? 0.5, nx = M.x * f + OUT.x * (1 - f), ny = M.y * f + (OUT.y + 0.25) * (1 - f), nz = M.z * f + OUT.z * (1 - f), back = (0.12 * (centre - 1) + 0.5 * (grow - centre)) * q.size;
  for (const t of rows) for (const s of [-0.5, 0.5]) { const h = fine ? (t === 0.5 ? 0.06 : t === 1 ? -0.1 : 0) * L : 0; Q.copy(A).multiplyScalar(t * L - back).addScaledVector(B, s * W).addScaledVector(M, h); to.p.push(q.at[0] + Q.x, q.at[1] + Q.y, q.at[2] + Q.z); to.n.push(nx + B.x * s * 0.5 + A.x * (t - 0.4) * 0.3, ny + B.y * s * 0.5 + A.y * (t - 0.4) * 0.3, nz + B.z * s * 0.5 + A.z * (t - 0.4) * 0.3); to.c.push(...q.c); to.o.push(q.open * (0.8 + 0.2 * t)); to.s.push(q.s[0], q.s[1], q.s[2], q.s[3] * (0.25 + 0.75 * t)); to.t.push((cu + e + (s + 0.5) * (1 - 2 * e)) / NX, (cv + e + t * (1 - 2 * e)) / NY); }
  for (let j = 0; j < rows.length - 1; j++) { const a = o0 + j * 2; to.i.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
}
/** A long leaf along a path: `w(t)` its half width; the picture `pic` runs along it. `fold`: its sides stand up from the middle like a V. */
export function strip(to: Shape, path: V3[], w: (t: number) => number, pic: number, c: RGB | ((t: number) => RGB), o: { fold?: number; open?: number; s: (t: number) => Sway; side?: V3; cols?: number; from?: number; /** the part of the picture's width it takes */ take?: number }) {
  const [NX, NY] = SHEET, cu = pic % NX, cv = NY - 1 - Math.floor(pic / NX), e = 0.01, n = path.length, o0 = to.p.length / 3, us = (o.cols ?? 2) === 2 ? [-1, 0, 1] : [-1, 1], fold = o.fold ?? 0.2, m = us.length;
  for (let j = 0; j < n; j++) { const a = path[Math.max(0, j - 1)], b = path[Math.min(n - 1, j + 1)], t = j / (n - 1), k = typeof c === "function" ? c(t) : c; A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); if (o.side) B.set(...o.side); else B.set(A.z, 0, -A.x); if (B.lengthSq() < 1e-6) B.set(1, 0, 0); B.addScaledVector(A, -B.dot(A)).normalize(); M.crossVectors(A, B); if (!o.side && M.y < 0) M.negate(); const h = w(t), v = (o.from ?? 0) + (1 - (o.from ?? 0)) * t;
    for (const u of us) { to.p.push(path[j][0] + B.x * h * u + M.x * Math.abs(u) * h * fold, path[j][1] + B.y * h * u + M.y * Math.abs(u) * h * fold, path[j][2] + B.z * h * u + M.z * Math.abs(u) * h * fold); to.n.push(M.x - B.x * u * fold * 1.4, M.y - B.y * u * fold * 1.4 + 0.15, M.z - B.z * u * fold * 1.4); to.c.push(...k); to.o.push((o.open ?? 1) * (0.7 + 0.3 * Math.min(1, t * 2.5))); to.s.push(...o.s(t)); to.t.push((cu + 0.5 + u * (o.take ?? 1) * (0.5 - e)) / NX, (cv + e + v * (1 - 2 * e)) / NY); } }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < m - 1; i++) { const a = o0 + j * m + i; to.i.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); }
}
/** Wood along a path. `r(t, angle)`: how thick; its bark's picture goes `round` times about it and once a metre along it. */
export function tube(to: Shape, path: V3[], r: (t: number, a: number) => number, seg: number, c: (t: number, a: number) => RGB, o: { open: (t: number) => number; s: (t: number) => Sway; round?: number; v0?: number; close?: boolean }) {
  const n = path.length, o0 = to.p.length / 3; let up = new THREE.Vector3(0, 1, 0), len = o.v0 ?? 0; const P: THREE.Vector3[] = [];
  for (let j = 0; j < n; j++) { const a = path[Math.max(0, j - 1)], b = path[Math.min(n - 1, j + 1)], t = n > 1 ? j / (n - 1) : 0; A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); if (!j) { up = new THREE.Vector3(1, 0, 0); if (Math.abs(A.x) > 0.9) up.set(0, 0, 1); } B.crossVectors(A, up).normalize(); up.crossVectors(B, A).normalize(); if (j) len += Math.hypot(path[j][0] - path[j - 1][0], path[j][1] - path[j - 1][1], path[j][2] - path[j - 1][2]);
    for (let i = 0; i <= seg; i++) { const g = (i / seg) * Math.PI * 2, q = r(t, g), C = Math.cos(g) * q, S = Math.sin(g) * q; P.push(new THREE.Vector3(path[j][0] + B.x * C + up.x * S, path[j][1] + B.y * C + up.y * S, path[j][2] + B.z * C + up.z * S)); to.c.push(...c(t, g)); to.o.push(o.open(t)); to.s.push(...o.s(t)); to.t.push(((o.round ?? 1) * i) / seg / 16, (len % 100) / 100); } }
  const at = (j: number, i: number) => P[Math.min(n - 1, Math.max(0, j)) * (seg + 1) + ((i + seg) % seg)];
  for (let j = 0; j < n; j++) for (let i = 0; i <= seg; i++) { A.subVectors(at(j, i + 1), at(j, i - 1)); B.subVectors(at(j + 1, i), at(j - 1, i)); A.cross(B); const p = P[j * (seg + 1) + i]; if (A.dot(M.set(p.x - path[j][0], p.y - path[j][1], p.z - path[j][2])) < 0) A.negate(); if (A.lengthSq() < 1e-12) A.copy(M); to.p.push(p.x, p.y, p.z); to.n.push(A.x, A.y, A.z); }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const a = o0 + j * (seg + 1) + i; to.i.push(a, a + seg + 1, a + 1, a + 1, a + seg + 1, a + seg + 2); }
}
/** A round thing (a coconut, a fruit). */
export function ball(to: Shape, at: V3, r: V3, c: RGB, open: number, s: Sway, n = 7) { const o0 = to.p.length / 3, m = Math.max(3, n >> 1); for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = (i / n) * 6.2832, b = (j / m) * Math.PI, x = Math.cos(a) * Math.sin(b), y = Math.cos(b), z = Math.sin(a) * Math.sin(b); to.p.push(at[0] + x * r[0], at[1] + y * r[1], at[2] + z * r[2]); to.n.push(x / r[0], y / r[1], z / r[2]); const k = 0.8 + 0.25 * y; to.c.push(c[0] * k, c[1] * k, c[2] * k); to.o.push(open); to.s.push(...s); to.t.push(0, 0); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = o0 + j * (n + 1) + i; to.i.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } }
/** plain flat pieces: points with their normals and colours, three by three */
export function join(to: Shape, a: Shape, at: V3, yaw: number, s: number, tint: RGB = [1, 1, 1]) { const o = to.p.length / 3, C = Math.cos(yaw), S = Math.sin(yaw); for (let i = 0; i < a.p.length; i += 3) { to.p.push(at[0] + (a.p[i] * C + a.p[i + 2] * S) * s, at[1] + a.p[i + 1] * s, at[2] + (-a.p[i] * S + a.p[i + 2] * C) * s); to.n.push(a.n[i] * C + a.n[i + 2] * S, a.n[i + 1], -a.n[i] * S + a.n[i + 2] * C); to.c.push(a.c[i] * tint[0], a.c[i + 1] * tint[1], a.c[i + 2] * tint[2]); } to.o.push(...a.o); to.s.push(...a.s); to.t.push(...a.t); for (const i of a.i) to.i.push(i + o); }
