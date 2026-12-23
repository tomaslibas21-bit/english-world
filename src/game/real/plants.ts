// Everything that grows in the realistic taxi street: coconut palms, shade trees and flamboyans, hedges, potted palms,
// agaves and bougainvillea. A handful of leaf shapes, each drawn many times in one call; leaves let the sun through
// (they glow when it is behind them) and move in the wind.
import * as THREE from "three";
import { Kit, rng, type RGB, type V3 } from "./kit";
import { WIND_GLSL } from "./light";
import { looseMaterial, type Tier } from "./materials";
import { COLORS, POTS } from "./street";

type R = () => number;
/** Coconut palms: x, z, height, lean direction. The ones southwest of the stand lay their shade over the taxis. */
export const PALMS: [number, number, number, number][] = [
  [107.8, 6.3, 8.6, 0.4], [101.6, -15.2, 9.2, 2.2], [119.4, -15.5, 8.3, 3.6], [130.2, 7.6, 7.6, 1.2], [132.1, 11.2, 9.0, 5.2], [129.6, 13.4, 6.6, 2.6], [124.3, 11.2, 9.4, 4.0],
  [95.2, -0.6, 8.6, 1.0], [82, -15.4, 9.4, 0.2], [71, -0.5, 8.8, 2], [58, -15.5, 9, 4], [130.4, -22.5, 8.6, 3.0], [131.6, -27, 7.4, 0.6], [104, -40, 9, 1], [120, -52, 10, 3.3], [88, -58, 9.6, 5], [96, -60, 8.4, 2], [132, -57, 9.8, 4.4],
];
/** Shade trees in the park: x, z, size, flamboyan (in flower). */
const TREES: [number, number, number, boolean][] = [[116.5, -22.6, 1.0, true], [106.4, -21.2, 1.08, false], [95.5, -22.4, 1.12, false], [85, -21, 1.0, true], [124.4, -29.5, 1.1, false], [111, -33.5, 1.15, false], [99, -34, 1.05, true], [88, -36, 1.15, false], [118, -43, 1.2, false], [79, -28, 1.05, false], [104, -47, 1.2, false], [126.5, 24, 1.2, false], [138, 26, 1.3, false], [115, 32, 1.3, true], [98, 27, 1.2, false], [146, 34, 1.4, false], [30, -24, 1.4, false], [24, 10, 1.5, false], [14, -14, 1.7, false], [12, 2, 1.7, false]];

const crownOf = (x: number, z: number, h: number, a: number): V3 => [x + Math.cos(a) * h * 0.13, h, z + Math.sin(a) * h * 0.13];
/** The trunks and limbs (still, so they are part of the light map). */
export function buildTrunks(k: Kit) {
  for (const [x, z, h, a] of PALMS) {
    const c = crownOf(x, z, h, a), p: V3[] = [];
    for (let i = 0; i <= 9; i++) { const t = i / 9; p.push([x + (c[0] - x) * t * t, 0.1 + h * t, z + (c[2] - z) * t * t]); }
    k.tube("trunk", p, (t) => (t < 0.08 ? 0.25 - t * 1.1 : 0.165 - t * 0.055), 9, { lm: x > 100 ? 5 : 2, rot: false });
    k.lathe("soil", x, 0.156, z, [[0.62, 0], [0.4, 0.03], [0, 0.05]], 12, { lm: 5, noCast: true });
  }
  TREES.forEach(([x, z, s], n) => { for (const b of limbs(rng(40 + (n % 3)))) k.tube("bark", b.path.map(([a, c, d]): V3 => { const q = n * 1.9, X = a * Math.cos(q) + d * Math.sin(q), Z = -a * Math.sin(q) + d * Math.cos(q); return [x + X * s, 0.08 + c * s, z + Z * s]; }), (t) => (b.r0 + (b.r1 - b.r0) * t) * s, 7, { lm: x > 90 ? 3 : 1 }); });
}
interface Limb { path: V3[]; r0: number; r1: number; end: boolean }
function limbs(r: R): Limb[] {
  const out: Limb[] = [{ path: [[0, 0, 0], [0.05, 0.9, 0.03], [0.0, 1.8, 0.1], [0.08, 2.5, 0.05]], r0: 0.3, r1: 0.2, end: false }], n = 5;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r() * 0.7, l = 2.3 + r() * 0.8, e: V3 = [Math.cos(a) * l, 3.9 + r() * 0.9, Math.sin(a) * l];
    out.push({ path: [[0.06, 2.35, 0.06], [e[0] * 0.35, 3.0 + r() * 0.2, e[2] * 0.35], [e[0] * 0.7, 3.55, e[2] * 0.7], e], r0: 0.15, r1: 0.06, end: true });
    for (const s of [-1, 1]) { const b = a + s * (0.45 + r() * 0.3), m = l + 0.7 + r() * 0.7; out.push({ path: [[e[0] * 0.6, 3.42, e[2] * 0.6], [Math.cos(b) * m * 0.75, 3.95 + r() * 0.3, Math.sin(b) * m * 0.75], [Math.cos(b) * m, 4.4 + r() * 0.8, Math.sin(b) * m]], r0: 0.07, r1: 0.03, end: true }); }
  }
  out.push({ path: [[0.08, 2.4, 0.05], [0.2, 3.6, 0.1], [0.1, 5.2, -0.1]], r0: 0.13, r1: 0.04, end: true });
  return out;
}

/** Many copies of one shape: gathers places and colours, then makes the one mesh. */
class Many {
  m: THREE.Matrix4[] = []; c: RGB[] = [];
  put(p: V3, q: THREE.Quaternion, s: number | V3, c: RGB) { this.m.push(new THREE.Matrix4().compose(new THREE.Vector3(...p), q, typeof s === "number" ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s))); this.c.push(c); }
  mesh(name: string, g: THREE.BufferGeometry, mat: THREE.Material, cast = true) {
    const o = new THREE.InstancedMesh(g, mat, this.m.length); this.m.forEach((m, i) => o.setMatrixAt(i, m));
    o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.c.flat()), 3); o.castShadow = cast; o.receiveShadow = true; o.name = "real-" + name; o.computeBoundingSphere(); return o;
  }
}
const quat = (yaw: number, pitch: number, roll: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, "YXZ"));
interface Shape { p: number[]; n: number[]; c: number[]; s: number[]; i: number[] }
const shape = (): Shape => ({ p: [], n: [], c: [], s: [], i: [] });
const toGeo = (q: Shape) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(q.n, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(q.c, 3)); g.setAttribute("aSway", new THREE.Float32BufferAttribute(q.s, 1)); g.setIndex(q.i); return g; };

/** A palm frond, 1 long, growing along +z and bending down: the rib and its leaflets, each folded along its middle. */
function frond(n: number, droop: number, r: R): THREE.BufferGeometry {
  const q = shape(), at = (t: number): V3 => [0, Math.sin(t * 0.95) * 0.3 - t * t * droop, Math.sin(Math.min(1.35, t * 1.18)) * 0.93];
  const v = (p: V3, nn: V3, c: number, s: number) => { q.p.push(...p); q.n.push(...nn); q.c.push(c, c, c); q.s.push(s); return q.p.length / 3 - 1; };
  for (let i = 0; i < 8; i++) { const a = at(i / 8), b = at((i + 1) / 8), w = 0.011 * (1 - i / 9), w2 = 0.011 * (1 - (i + 1) / 9); const o = q.p.length / 3; v([-w, a[1], a[2]], [-0.6, 0.8, 0], 1.25, i / 8 * 0.6); v([w, a[1], a[2]], [0.6, 0.8, 0], 1.25, i / 8 * 0.6); v([-w2, b[1], b[2]], [-0.6, 0.8, 0], 1.25, (i + 1) / 8 * 0.6); v([w2, b[1], b[2]], [0.6, 0.8, 0], 1.25, (i + 1) / 8 * 0.6); q.i.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const t = 0.13 + (0.86 * (i + (s > 0 ? 0.5 : 0) + r() * 0.3)) / n, b = at(t), b2 = at(Math.min(1, t + 0.012 + 0.2 / n)), L = 0.27 * Math.pow(Math.sin(Math.min(1, t * 0.86 + 0.17) * Math.PI * 0.93), 0.65) * (0.9 + r() * 0.2) + 0.03;
    const f = 0.5 + t * 0.35, hang = 0.32 + r() * 0.25 + t * 0.15, mid: V3 = [b[0] + s * L * 0.55, b[1] + 0.02 - hang * L * 0.22, b[2] + L * f * 0.55], tip: V3 = [b[0] + s * L * 0.86, b[1] - hang * L * 0.85, b[2] + L * f * 1.0], w = 0.0085 + 0.35 / n * 0.16;
    const up: V3 = [s * -0.25, 0.94, -0.2], dn: V3 = [s * 0.45, 0.85, 0.15], c0 = 0.62, c1 = 1.02;
    const a0 = v([b[0], b[1], b[2]], up, c0, t * 0.6), a1 = v([b2[0], b2[1], b2[2]], up, c0, t * 0.6), m0 = v([mid[0], mid[1], mid[2] - w], up, c1, t * 0.6 + 0.25), m1 = v([mid[0], mid[1] - 0.004, mid[2] + w], dn, c1, t * 0.6 + 0.25), e = v(tip, dn, 1.12, t * 0.6 + 0.55);
    if (s > 0) q.i.push(a0, a1, m0, a1, m1, m0, m0, m1, e); else q.i.push(a0, m0, a1, a1, m0, m1, m0, e, m1);
  }
  return toGeo(q);
}
/** A single leaf, 1 long along +z: a bent diamond (or a finer blade). */
function leaf(fine: boolean): THREE.BufferGeometry {
  const q = shape(), rows = fine ? [[0, 0.02, 0], [0.18, 0.2, 0.03], [0.42, 0.3, 0.05], [0.7, 0.2, 0.03], [1, 0.0, -0.06]] : [[0, 0.03, 0], [0.45, 0.32, 0.05], [1, 0, -0.03]];
  rows.forEach(([z, w, y], j) => { for (const s of fine ? [-1, 0, 1] : [-1, 1]) { q.p.push(s * w, y + (s ? 0.05 * (w / 0.3) : 0), z); q.n.push(s * 0.25, 0.95, 0.05); const c = 0.9 + z * 0.15 + (s ? 0 : 0.15); q.c.push(c, c, c); q.s.push(0.3 + z * 0.3); } const m = fine ? 3 : 2; if (j) for (let i = 0; i < m - 1; i++) { const a = (j - 1) * m + i; q.i.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); } });
  return toGeo(q);
}
/** An agave's leaf: thick, grooved, ending in a point. */
function spike(): THREE.BufferGeometry {
  const q = shape(), rows = [[0, 0.1, 0], [0.25, 0.115, 0.03], [0.55, 0.095, 0.1], [0.82, 0.05, 0.2], [1, 0.0, 0.29]];
  rows.forEach(([z, w, y], j) => { for (const [s, d, ny] of [[-1, 0.03, 0.7], [0, -0.012, 1], [1, 0.03, 0.7], [0, -0.05, -1]] as const) { q.p.push(s * w, y + d * (1 - z * 0.8), z); q.n.push(s * 0.6, ny, -0.3); const c = s ? 1.25 : 0.88; q.c.push(c, c, c * 0.95); q.s.push(0); } if (j) for (let i = 0; i < 4; i++) { const a = (j - 1) * 4 + i, b = (j - 1) * 4 + ((i + 1) % 4); q.i.push(a, a + 4, b, b, a + 4, b + 4); } });
  return toGeo(q);
}

export function buildPlants(tier: Tier, time: { value: number }): THREE.Group {
  const pc = tier === "pc", g = new THREE.Group(), r = rng(77);
  const mat = (trans: RGB, rough: number, key: string) => looseMaterial({ tier }, { vertexColors: true, side: THREE.DoubleSide, roughness: rough, envMapIntensity: 0.62 }, (sh) => {
    sh.uniforms.uTime = time; sh.uniforms.uTrans = { value: new THREE.Vector3(...trans) };
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nattribute float aSway; ${WIND_GLSL}`)
      .replace("#include <project_vertex>", "vec4 wP = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nwP = instanceMatrix * wP;\n#endif\nwP = modelMatrix * wP; wP.xyz += windAt(wP.xyz, aSway * .075); vec4 mvPosition = viewMatrix * wP; gl_Position = projectionMatrix * mvPosition;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uTrans;")
      .replace("#include <lights_fragment_begin>", `#include <lights_fragment_begin>
        #if NUM_DIR_LIGHTS > 0
        reflectedLight.directDiffuse += directLight.color * saturate(-dot(geometryNormal, directLight.direction) * .8 + .2) * diffuseColor.rgb * uTrans * RECIPROCAL_PI;
        #endif`);
  }, key);
  const green = mat([1.5, 1.55, 0.5], 0.52, "leaf"), petal = mat([1.0, 0.75, 0.85], 0.7, "leaf"), stiff = mat([0.25, 0.3, 0.15], 0.5, "leaf");
  const L = (c: RGB, k: number, y = 0): RGB => [c[0] * k * (1 + y), c[1] * k, c[2] * k];
  const PALM: RGB = [0.105, 0.17, 0.035], DRY: RGB = [0.3, 0.2, 0.09];
  // palms: big crowns, and the potted ones from the same frond
  const near = new Many(), far = new Many(), up = new THREE.Vector3();
  for (const [x, z, h, a] of PALMS) {
    const c = crownOf(x, z, h, a), n = pc ? 21 : 17, M = x > 92 && z > -30 ? near : far;
    for (let i = 0; i < n; i++) { const t = i / n, yaw = i * 2.39996 + r() * 0.3, pitch = -1.15 + t * 1.75 + r() * 0.16, s = (3.1 + r() * 0.7) * (h / 8.6) * (t < 0.12 ? 0.72 : 1), old = t > 0.9; M.put([c[0], c[1] + 0.08 + (1 - t) * 0.25, c[2]], quat(yaw, pitch, (r() - 0.5) * 0.5), s, old ? L(DRY, 0.8 + r() * 0.5) : L(PALM, 0.75 + r() * 0.5 + (1 - t) * 0.2, r() * 0.35)); }
  }
  const pot = (x: number, y: number, z: number, s: number, n: number) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; near.put([x + (r() - 0.5) * 0.12 * s, y, z + (r() - 0.5) * 0.12 * s], quat(i * 2.4 + r(), -1.32 + t * 0.82, (r() - 0.5) * 0.4), (1.0 + r() * 0.45) * s, L([0.09, 0.2, 0.035], 0.85 + r() * 0.5, r() * 0.3)); } };
  POTS.forEach(([x, z, s], i) => { if (i % 3 !== 1) pot(x, 0.66 * s, z, s * 1.12, pc ? 17 : 12); });
  g.add(near.mesh("fronds", frond(pc ? 40 : 21, 0.42, r), green)); g.add(far.mesh("fronds-far", frond(pc ? 22 : 13, 0.42, r), green));
  // shade trees: leaves in clouds round the limbs' ends, darker inside and underneath; the flamboyans in flower
  const leaves = new Many(), n0 = new THREE.Vector3(0, 0, 1), dir = new THREE.Vector3(), q0 = new THREE.Quaternion(), sp = new THREE.Quaternion();
  const cloud = (M: Many, p: V3, rad: V3, n: number, size: number, col: (o: number, u: number) => RGB) => { for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * 6.283, w = Math.sqrt(1 - u * u), o = Math.pow(r(), 0.38); dir.set(Math.cos(a) * w, u, Math.sin(a) * w); up.copy(dir); up.y += 0.55; up.x += (r() - 0.5) * 1.3; up.z += (r() - 0.5) * 1.3; up.normalize(); q0.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up); sp.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.283); q0.multiply(sp); M.put([p[0] + dir.x * rad[0] * o, p[1] + dir.y * rad[1] * o, p[2] + dir.z * rad[2] * o], q0, size * (0.75 + r() * 0.6), col(o, u)); } };
  TREES.forEach(([x, z, s, fl], n) => {
    const q = n * 1.9, close = x > 84 && z > -37 && z < 0, k = close ? (pc ? 1 : 0.42) : pc ? 0.45 : 0.2, sz = (close ? 0.24 : 0.34) * (pc ? 1 : 1.5);
    for (const b of limbs(rng(40 + (n % 3)))) if (b.end) { const e = b.path[b.path.length - 1], X = e[0] * Math.cos(q) + e[2] * Math.sin(q), Z = -e[0] * Math.sin(q) + e[2] * Math.cos(q); cloud(leaves, [x + X * s, 0.1 + (e[1] + 0.25) * s, z + Z * s], [1.45 * s, (fl ? 0.62 : 0.95) * s, 1.45 * s], Math.round(150 * k), sz * s, (o, u) => { const sh = (0.35 + 0.65 * o) * (0.72 + 0.28 * u + 0.1), f = fl && u > -0.1 && r() < 0.5; return f ? [0.78 * sh, (0.09 + r() * 0.07) * sh, 0.03 * sh] : L(fl ? [0.12, 0.2, 0.05] : [0.075, 0.13, 0.03], sh * (0.8 + r() * 0.6), r() * 0.35); }); }
  });
  // hedges and flower beds
  const bush = (x: number, y: number, z: number, s: number, flower: RGB | null, n: number) => cloud(leaves, [x, y + s * 0.5, z], [s * 0.75, s * 0.55, s * 0.62], n, 0.15 * (pc ? 1 : 1.45), (o, u) => { const sh = (0.35 + 0.65 * o) * (0.8 + 0.25 * u); return flower && o > 0.75 && r() < 0.16 ? [flower[0] * sh * 1.2, flower[1] * sh * 1.2, flower[2] * sh * 1.2] : L([0.07, 0.14, 0.03], sh * (0.8 + r() * 0.6), r() * 0.3); });
  const nb = pc ? 170 : 62, red: RGB = [0.8, 0.09, 0.07], pink: RGB = [0.85, 0.16, 0.35], gold: RGB = [0.9, 0.42, 0.03];
  for (let x = 78; x < 125.5; x += 1.15) if (x < 97.6 || x > 100.8) bush(x, 0.1, -17.45 + (r() - 0.5) * 0.3, 0.95 + r() * 0.35, [red, pink, gold][Math.floor(x / 5) % 3], x > 98 ? nb : nb >> 1);
  for (const [x, z] of [[133.2, -19.5], [133.2, -21.2], [133.1, -25], [133.2, -28.6], [133.3, 3.4], [133.2, 4.8]]) bush(x, 0.15, z, 1.0 + r() * 0.3, pink, nb);
  for (let i = 0; i < 9; i++) bush(118.6 + i * 0.82, 0.1, 14.3 + (r() - 0.5) * 0.5, 1.1, gold, nb >> 1);
  g.add(leaves.mesh("leaves", leaf(false), green));
  // big-leaved plants in the other pots
  const big = new Many();
  POTS.forEach(([x, z, s], i) => { if (i % 3 === 1) for (let j = 0; j < 16; j++) { const t = j / 16; big.put([x, 0.6 * s, z], quat(j * 2.4, -1.25 + t * 1.05, (r() - 0.5) * 0.3), [0.85 * s, 0.85 * s, (0.85 + r() * 0.35) * s], L([0.05, 0.13, 0.03], 0.9 + r() * 0.7, r() * 0.3)); } });
  g.add(big.mesh("big-leaves", leaf(true), stiff));
  // agaves in the airport's planter
  const ag = new Many(); for (const [x, z, s] of [[130.2, 7.0, 0.9], [131.9, 8.2, 1.05], [130.4, 9.6, 0.95], [131.8, 10.6, 0.8], [130.3, 11.8, 1.0], [132.2, 12.0, 0.8], [131.0, 6.6, 0.7]]) for (let j = 0; j < 24; j++) { const t = j / 24; ag.put([x, 0.74, z], quat(j * 2.39996, -1.42 + t * 1.2, 0), s * (0.72 + 0.2 * r()), [0.13 + r() * 0.03, 0.2 + r() * 0.03, 0.14]); }
  g.add(ag.mesh("agaves", spike(), stiff));
  // bougainvillea: over the pergola's corner, and down the pink house's balconies
  const bo = new Many(), MAG: RGB = [0.72, 0.035, 0.27];
  const spill = (p: V3, d: V3, n: number, s: number) => cloud(bo, p, d, n, s, (o, u) => { const sh = 0.5 + 0.5 * o + 0.12 * u; return r() < 0.2 ? L([0.07, 0.14, 0.03], sh) : L(MAG, sh * (0.75 + r() * 0.6), r() * 0.15); });
  const q = pc ? 1 : 0.45, bs = pc ? 0.085 : 0.125;
  spill([126.75, 2.75, 4.3], [0.55, 0.35, 0.75], 420 * q, bs); spill([126.6, 2.62, 3.1], [0.35, 0.22, 0.7], 240 * q, bs); spill([126.62, 2.2, 4.5], [0.28, 0.55, 0.3], 260 * q, bs); spill([127.6, 2.98, 4.6], [0.8, 0.22, 0.35], 260 * q, bs); spill([126.6, 1.3, 4.62], [0.16, 0.75, 0.16], 150 * q, bs);
  for (const x of [62.2, 66.1, 69.9, 73.6]) { spill([x, 4.6, -15.6], [1.0, 0.4, 0.4], 260 * q, 0.15); spill([x + 0.4, 3.9, -15.5], [0.6, 0.7, 0.25], 160 * q, 0.15); }
  g.add(bo.mesh("bougainvillea", leaf(false), petal));
  // blades of grass along the lawn by the stand (computers)
  if (pc) { const bl = new Many(); for (let i = 0; i < 9000; i++) { const x = 117.9 + r() * 7.6, z = 0.66 + Math.pow(r(), 1.5) * 8; bl.put([x, 0.09, z], quat(r() * 6.28, -0.75 - r() * 0.65, 0), [0.026, 0.06, 0.05 + r() * 0.06], L([0.1, 0.14, 0.035], 0.75 + r() * 0.7, r() * 0.8)); } g.add(bl.mesh("grass-blades", leaf(false), green, false)); }
  void n0; void COLORS;
  return g;
}
