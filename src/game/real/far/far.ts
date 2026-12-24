// The country beyond the town (the town itself: town/): roads that go on, neighbourhoods, the airfield, hotels along the bay, the
// church on its hill, fields, the lagoon, jungle and hills. Seen from every street, roof, boat and beach, never walked on. It has no light
// maps: one picture of its shade, drawn once, and the sky's light as numbers (shade.ts). What stands where: plan.ts.
import * as THREE from "three";
import { cells } from "../thrift";
import type { Look } from "../materials";
import { rng, type RGB } from "../kit";
import { Build, builtMaterial } from "./build";
import { makeLand, makeRoads } from "./ground";
import { farTrees, makeJungle, makeShallows } from "./green";
import { house } from "./houses";
import { Life } from "./life";
import { H, MILPAS, PLOTS, ROADS, along, away, rise, type P2 } from "./plan";
import { LIT, LIT_U, OUT, drawShade, noShade } from "./shade";
import { paintSheets } from "./sheets";
import { landmarks, poles, yards, type Wire } from "./things";

/** Wires are drawn at least a pixel wide and fade instead of breaking into dots. */
function wires(W: Wire[], look: Look): THREE.LineSegments {
  const p: number[] = [], k: number[] = []; for (const [a, b, r] of W) { p.push(...a, ...b); k.push(r, r); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("aR", new THREE.Float32BufferAttribute(k, 1));
  const m = new THREE.ShaderMaterial({ name: "real-far-wire", fog: true, transparent: true, depthWrite: false, uniforms: LIT_U(), vertexShader: "attribute float aR; varying vec3 vW; varying float vA; void main(){ vW = position; vec4 q = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * q; vA = clamp(aR * 2. * projectionMatrix[1][1] * 420. / max(1., -q.z) * 1.3, 0., 1.); }",
    fragmentShader: `varying vec3 vW; varying float vA; ${LIT(look.tier)} void main(){ gl_FragColor = vec4(hazed(vec3(.022, .022, .024), vW), vA); ${OUT} }` }); const o = new THREE.LineSegments(g, m); o.name = "real-far-wires"; o.matrixAutoUpdate = false; o.renderOrder = 4; return o;
}
/** Cars on the roads out there: simple bodies, many in one drawing. */
class Cars {
  readonly o: THREE.InstancedMesh; private at: { p: ReturnType<typeof along>; s: number; v: number; side: number; L: number }[] = []; private still = 0; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(0, 0, 0, "YZX"); private v = new THREE.Vector3(); private one = new THREE.Vector3(1, 1, 1);
  constructor(look: Look, sheets: THREE.Texture) {
    const b = new Build(), P: RGB = [1, 1, 1], G: RGB = [0.03, 0.035, 0.04], K: RGB = [0.03, 0.03, 0.03], W = 0.88, side: [number, number][] = [[-2.2, 0.32], [2.2, 0.32], [2.25, 0.72], [1.3, 0.95], [0.55, 1.46], [-1.35, 1.48], [-2.0, 0.98], [-2.25, 0.9]];
    for (const s of [1, -1]) { const q = (i: number, w = W): [number, number, number] => [side[i][0], side[i][1], s * w]; const f = (a: number[], c: RGB, w: number[] = [W, W, W, W]) => { const v = a.map((i, j) => q(i, w[j])); b.quad(...((s > 0 ? v : [...v].reverse()) as [never, never, never, never]), "plaster", c, [0.6, 0.95]); }; f([0, 1, 2, 7], P); f([7, 2, 3, 6], P); f([6, 3, 4, 5], G, [W, W, 0.72, 0.72]); }
    for (let i = 1; i < 8; i++) { const [x0, y0] = side[i], [x1, y1] = side[(i + 1) % 8], w = (y: number) => (y > 1.2 ? 0.72 : W); b.quad([x0, y0, w(y0)], [x0, y0, -w(y0)], [x1, y1, -w(y1)], [x1, y1, w(y1)], "plaster", i === 3 || i === 5 ? G : P, [0.9, 1]); }
    for (const x of [-1.35, 1.35]) for (const z of [-0.86, 0.86]) for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, c = ((i + 1) / 8) * 6.283, s = Math.sign(z), R = 0.32; const v = [[x, 0.32, z + s * 0.05], [x + Math.cos(a) * R, 0.32 + Math.sin(a) * R, z + s * 0.05], [x + Math.cos(c) * R, 0.32 + Math.sin(c) * R, z + s * 0.05]]; b.quad(...((s > 0 ? [v[0], v[1], v[2], v[2]] : [v[0], v[2], v[1], v[1]]) as [never, never, never, never]), "plaster", K, [0.6, 0.6]); }
    const g = b.meshes(new THREE.MeshBasicMaterial(), 0, "x")[0].geometry, r = rng(31), C: RGB[] = [[0.8, 0.79, 0.76], [0.55, 0.06, 0.04], [0.06, 0.16, 0.34], [0.35, 0.36, 0.37], [0.8, 0.79, 0.76], [0.62, 0.36, 0.04], [0.05, 0.05, 0.06], [0.1, 0.28, 0.26]];
    // (they come from far off and end behind houses, or the other way round; the first streets have the town's own cars, stage.ts)
    const bit = (id: string, x0: number, x1: number): P2[] => { const p = along(ROADS.find((q) => q.id === id)!.p, 12).filter((q) => q.x > Math.min(x0, x1) && q.x < Math.max(x0, x1)).map((q): P2 => [q.x, q.z]); return x0 < x1 ? p : p.reverse(); }, WAYS: [P2[], number, number][] = [[[...bit("oriente", 790, 322), [310, 40], [310, 116], [300, 118], [220, 118], [215, 122], [215, 174]], 9, 9], [[[96, 174], [6, 174], [1, 178], [0, 210], [-12, 236], [-30, 252], [-58, 264], [-86, 279]], 2, 6], [[[-92, 134], [44, 134], [50, 138], [50, 212]], 3, 6], [[[262, 176], [262, 82], [268, 76], [324, 78]], 2, 6], [bit("carretera", 440, 798), 7, 17], [bit("costera", 430, 758), 5, 13], [bit("poniente", -340, -698), 4, 14]];
    const moving = WAYS.flatMap(([p, w, v]) => Array.from({ length: look.tier === "pc" ? w : Math.ceil(w / 2) }, (_, i): [P2[], number, number] => [p, v, i])); moving.forEach(([w, v, i]) => { const p = along(w, 3), L = p[p.length - 1].s, d = i % 2 ? 1 : -1; this.at.push({ p, L, s: r() * L, v: v * (0.8 + r() * 0.4) * d, side: 2 * d }); }); this.still = this.at.length;
    const parked: [number, number, number][] = []; for (const id of ["s1", "s2", "s3", "n1", "n2", "n3", "e2", "sur", "cedro", "oriente", "v1", "v2"]) { const road = ROADS.find((q) => q.id === id)!; for (const q of along(road.p, 7)) for (const e of [1, -1]) if (r() < 0.1 && away(q.x, q.z) > 60 && away(q.x, q.z) < 260) parked.push([q.x - q.dz * e * (road.w / 2 - 1.05), q.z + q.dx * e * (road.w / 2 - 1.05), Math.atan2(-q.dz * e, q.dx * e)]); }
    const n = moving.length + parked.length, T = new Float32Array(n * 3); for (let i = 0; i < n; i++) T.set(C[Math.floor(r() * C.length)], i * 3); this.o = new THREE.InstancedMesh(g, builtMaterial(look.tier, sheets, { head: "attribute vec3 aTint;", move: "p = (instanceMatrix * vec4(p, 1.)).xyz; n = mat3(instanceMatrix) * n;", tint: "vC.rgb = vC.r > .9 ? aTint : vC.rgb;" }), n); this.o.frustumCulled = false; this.o.name = "real-far-cars"; this.o.castShadow = false; parked.forEach(([x, z, a], i) => { const c = Math.cos(a) * 2, e = -Math.sin(a) * 2; this.m.compose(this.v.set(x, rise(x, z), z), this.q.setFromEuler(this.e.set(0, a, Math.atan2(rise(x + c, z + e) - rise(x, z), 2))), this.one); this.o.setMatrixAt(this.still + i, this.m); });
    g.setAttribute("aTint", new THREE.InstancedBufferAttribute(T, 3)); this.update(0);
  }
  update(dt: number) {
    this.at.forEach((c, i) => { c.s += c.v * dt; if (c.s > c.L) c.s -= c.L; if (c.s < 0) c.s += c.L; const f = (c.s / c.L) * (c.p.length - 1), j = Math.min(c.p.length - 2, Math.floor(f)), t = f - j, a = c.p[j], b = c.p[j + 1], x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, d = Math.sign(c.v), X = x - a.dz * c.side, Z = z + a.dx * c.side, y = rise(X, Z), y2 = rise(X + a.dx * d * 2, Z + a.dz * d * 2); this.e.set(0, Math.atan2(-a.dz * d, a.dx * d), Math.atan2(y2 - y, 2)); this.m.compose(this.v.set(X, y, Z), this.q.setFromEuler(this.e), this.one); this.o.setMatrixAt(i, this.m); }); this.o.instanceMatrix.needsUpdate = true;
  }
}

export interface Far { group: THREE.Group; update(dt: number): void; /** draws its shade (once the trees stand) */ shade(renderer: THREE.WebGLRenderer, all: THREE.Object3D): void; stat: Record<string, number>; dispose(): void }
export function makeFar(renderer: THREE.WebGLRenderer, look: Look): Far {
  noShade(renderer); const t0 = performance.now(), pc = look.tier === "pc", group = new THREE.Group(); group.name = "real-far"; const b = new Build(), cut = new Build(), W: Wire[] = [], sheets = paintSheets(look.tier, Math.min(pc ? 8 : 4, renderer.capabilities.getMaxAnisotropy())), t1 = performance.now();
  for (const p of PLOTS()) house(b, cut, p); yards(b, cut); poles(b, W, pc); landmarks(b, cut, W, pc);
  // maize: rows of cut-out plants
  for (const [x, z, w, d, a] of MILPAS) { const C = Math.cos(a), S = Math.sin(a), n = Math.round(d / (pc ? 2.4 : 4)); for (let i = 0; i <= n; i++) { const e = -d / 2 + (i * d) / n, p = (u: number): [number, number, number] => { const X = x + C * u + S * e, Z = z - S * u + C * e; return [X, H(X, Z) - 0.05, Z]; }; for (let u = -w / 2; u < w / 2 - 1; u += 8) { const A = p(u), B = p(Math.min(w / 2, u + 8)); cut.quad(A, B, [B[0], B[1] + 2.1, B[2]], [A[0], A[1] + 2.1, A[2]], "maize", [1, 1, 1], [0.35, 1], [i * 0.7, 0, i * 0.7 + 8, 3]); } } }
  const M = builtMaterial(look.tier, sheets), MC = builtMaterial(look.tier, sheets, { cut: true }), solid = b.meshes(M, 150, "built"), holes = cut.meshes(MC, 0, "cut"); for (const o of holes) o.castShadow = false; group.add(...solid, ...holes, wires(W, look));
  const trees = farTrees(look.tier), t2 = performance.now(), land = makeLand(look, trees.map(([x, , z, s, , k]) => [x, z, (k.startsWith("palm") ? 2.6 : 4.4) * s])), roads = makeRoads(look), jungle = makeJungle(look.tier), cars = new Cars(look, sheets), life = new Life(look, sheets); group.add(life.group, land, ...(pc ? [roads.mesh, jungle] : [...cells(roads.mesh, 130), ...cells(jungle, 130)]), makeShallows(look.tier, look.time), cars.o);
  const tri = (o: THREE.Mesh) => o.geometry.index!.count / 3; let rt: THREE.WebGLRenderTarget | null = null; group.updateMatrixWorld(true);
  return { group, update: (dt) => { cars.update(dt); life.update(dt); }, shade(r, all) { rt?.dispose(); rt = drawShade(r, all, pc ? 4096 : 2048, new THREE.Vector3(-300, -1, -130), new THREE.Vector3(420, 34, 345)); }, stat: { built: b.tris, cut: cut.tris, wires: W.length, land: tri(land), roads: roads.tris, jungle: tri(jungle), trees: trees.length, sheets: Math.round(t1 - t0), houses: Math.round(t2 - t1), ground: Math.round(performance.now() - t2) }, dispose() { rt?.dispose(); noShade(); } };
}
