// Who moves out there: people on the pavements of the outer streets (simple figures, never nearer than some fifteen metres), and now
// and then a small plane that takes off from the runway and flies out over the hills.
import * as THREE from "three";
import { rng, type RGB, type V3 } from "../kit";
import type { Look } from "../materials";
import { Build } from "./build";
import { ROADS, RUNWAY, along, away, rise } from "./plan";
import { builtMaterial } from "./surface";
import { plane } from "./things";

const SKIN: RGB[] = [[0.36, 0.19, 0.11], [0.27, 0.135, 0.075], [0.45, 0.26, 0.16]], TOP: RGB[] = [[0.75, 0.74, 0.7], [0.55, 0.08, 0.06], [0.08, 0.2, 0.42], [0.7, 0.42, 0.08], [0.1, 0.32, 0.3], [0.62, 0.3, 0.4], [0.05, 0.05, 0.06], [0.35, 0.5, 0.28]], LOW: RGB[] = [[0.06, 0.085, 0.16], [0.05, 0.05, 0.055], [0.38, 0.31, 0.21], [0.13, 0.17, 0.25], [0.5, 0.47, 0.42]];
/** One figure, about 1.7 m, facing +z. Its colours say what is what: r 1 shirt, g 1 trousers, b 1 skin; the rest as it is. */
function figure(b: Build) {
  const S: RGB = [1, 0, 0], T: RGB = [0, 1, 0], K: RGB = [0, 0, 1], H: RGB = [0.02, 0.014, 0.01], F: RGB = [0.05, 0.04, 0.035];
  for (const s of [-1, 1]) { b.lathe(s * 0.09, 0.07, 0, [[0.05, 0], [0.058, 0.36], [0.08, 0.62], [0.09, 0.84]], 6, "plaster", T, [0.6, 0.8]); b.box(s * 0.09, 0, 0.045, 0.09, 0.08, 0.25, "plaster", F); b.lathe(s * 0.235, 0.78, 0, [[0.03, 0], [0.036, 0.26], [0.05, 0.3], [0.056, 0.62], [0.03, 0.67]], 5, "plaster", K); b.lathe(s * 0.232, 1.1, 0, [[0.06, 0], [0.066, 0.3], [0.03, 0.36]], 5, "plaster", S); }
  const o = b.P.length; b.lathe(0, 0.84, 0, [[0.15, 0], [0.16, 0.1], [0.15, 0.24], [0.19, 0.44], [0.19, 0.55], [0.08, 0.64]], 8, "plaster", S, [0.7, 0.95]); for (let i = o + 2; i < b.P.length; i += 3) b.P[i] *= 0.68; // (a chest is wider than deep)
  b.lathe(0, 1.45, 0, [[0.052, 0], [0.05, 0.08], [0.082, 0.14], [0.092, 0.22], [0.08, 0.3], [0.03, 0.345]], 7, "plaster", K); const h = b.P.length; b.lathe(0, 1.63, -0.012, [[0.098, 0], [0.1, 0.07], [0.085, 0.14], [0, 0.18]], 7, "plaster", H); void h;
}
export class Life {
  readonly group = new THREE.Group(); private o: THREE.InstancedMesh; private at: { x0: number; z0: number; dx: number; dz: number; L: number; s: number; v: number }[] = []; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private v = new THREE.Vector3(); private Y = new THREE.Vector3(0, 1, 0); private k = new THREE.Vector3(); private phase: THREE.InstancedBufferAttribute; private fly: THREE.Mesh; private t = 18; private e = new THREE.Euler(0, 0, 0, "YZX");
  constructor(look: Look, sheets: THREE.Texture) {
    const b = new Build(), r = rng(77), n = look.tier === "pc" ? 30 : 16; figure(b); b.smooth(0); // (round, not faceted)
    const g = b.meshes(new THREE.MeshBasicMaterial(), 0, "x")[0].geometry, C = new Float32Array(n * 9); this.phase = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); this.phase.setUsage(THREE.DynamicDrawUsage);
    const lines = ["sur", "sur", "sur", "oriente", "oriente", "cedro", "cedro", "s1", "s1", "n1", "e2", "s2"]; for (let i = 0; i < n; i++) {
      const road = ROADS.find((q) => q.id === lines[i % lines.length])!, A = along(road.p, 2).filter((q) => away(q.x, q.z) > 15 && away(q.x, q.z) < 130 && q.x > -100), a = A[Math.floor(r() * (A.length - 14))], c = A[Math.min(A.length - 1, A.indexOf(a) + 9 + Math.floor(r() * 16))], s = r() < 0.5 ? 1 : -1, o = (road.w / 2 + road.walk * 0.55) * s, x0 = a.x - a.dz * o, z0 = a.z + a.dx * o, x1 = c.x - c.dz * o, z1 = c.z + c.dx * o, L = Math.hypot(x1 - x0, z1 - z0); const still = r() < 0.25; this.at.push({ x0, z0, dx: (x1 - x0) / L, dz: (z1 - z0) / L, L, s: r() * L * 2, v: still ? 0 : 0.95 + r() * 0.5 });
      C.set([...TOP[Math.floor(r() * TOP.length)], ...LOW[Math.floor(r() * LOW.length)], ...SKIN[Math.floor(r() * 3)]], i * 9); }
    const ib = new THREE.InstancedInterleavedBuffer(C, 9); g.setAttribute("aTop", new THREE.InterleavedBufferAttribute(ib, 3, 0)); g.setAttribute("aLow", new THREE.InterleavedBufferAttribute(ib, 3, 3)); g.setAttribute("aSkin", new THREE.InterleavedBufferAttribute(ib, 3, 6)); g.setAttribute("aStep", this.phase);
    this.o = new THREE.InstancedMesh(g, builtMaterial(look.tier, sheets, { head: "attribute vec3 aTop, aLow, aSkin; attribute vec2 aStep;", tint: "vC.rgb = vC.r > .9 ? aTop : vC.g > .9 ? aLow : vC.b > .9 ? aSkin : vC.rgb;",
      move: `{ float leg = step(p.y, .9) * step(abs(p.x), .175), arm = step(.176, abs(p.x)), sd = sign(p.x), a = 0., y0 = 0.; if (leg > .5) { a = sin(aStep.x) * sd * .46; y0 = .88; float kn = max(0., -cos(aStep.x) * sd) * .95 * smoothstep(.5, .38, p.y) * aStep.y; float c0 = cos(kn), s0 = sin(kn), py = p.y - .46; vec2 q = vec2(py * c0 - p.z * s0, py * s0 + p.z * c0); if (p.y < .5) { p.y = q.x + .46; p.z = q.y; } } else if (arm > .5) { a = -sin(aStep.x) * sd * .4; y0 = 1.4; }
        if (y0 > 0.) { a *= aStep.y; float c = cos(a), s = sin(a), py = p.y - y0; p = vec3(p.x, py * c - p.z * -s + y0, p.z * c - py * s); } p.y += abs(cos(aStep.x)) * .025 * aStep.y; } p = (instanceMatrix * vec4(p, 1.)).xyz; n = mat3(instanceMatrix) * n;` }), n); this.o.frustumCulled = false; this.o.name = "real-far-people"; this.o.castShadow = false; this.group.add(this.o);
    const f = new Build(); plane(f, 0, 0, 0, 1, false, [0.75, 0.3, 0.03], 0); this.fly = f.meshes(builtMaterial(look.tier, sheets, { two: true }), 0, "flyer")[0]; this.fly.matrixAutoUpdate = true; this.fly.castShadow = false; this.group.add(this.fly); this.update(0);
  }
  update(dt: number) {
    this.at.forEach((p, i) => { p.s = (p.s + p.v * dt) % (p.L * 2); const back = p.s > p.L, u = back ? 2 * p.L - p.s : p.s, x = p.x0 + p.dx * u, z = p.z0 + p.dz * u, d = back ? -1 : 1, turn = p.v ? 0 : 1.5 + i; this.m.compose(this.v.set(x, rise(x, z) + 0.135, z), this.q.setFromAxisAngle(this.Y, Math.atan2(p.dx * d, p.dz * d) + turn), this.k.setScalar(0.93 + ((i * 37) % 11) * 0.013)); this.o.setMatrixAt(i, this.m); this.phase.setXY(i, p.s * 4.1 + i, p.v ? 1 : 0); }); this.o.instanceMatrix.needsUpdate = true; this.phase.needsUpdate = true;
    // (the plane: waits, rolls, lifts off, climbs and turns away over the land; every minute and a half)
    this.t = (this.t + dt) % 95; const t = this.t - 24, a = Math.max(0, Math.min(t, 11)), run = a * a * 1.45, after = Math.max(0, t - 11), s = run + after * 33, up = after < 0.01 ? 0 : after * after * 0.35 / (1 + after * 0.07), bend = Math.max(0, after - 7) * 0.05, X = RUNWAY[0] + 16 + s; this.fly.visible = t > -14 && t < 44; this.fly.position.set(X - bend * bend * 60, 0.13 + up, -5 + bend * bend * 330); this.e.set(-Math.min(0.35, bend * 0.6), -Math.min(1, bend * 1.1), Math.min(0.16, after * 0.08)); this.fly.quaternion.setFromEuler(this.e); this.fly.updateMatrix();
  }
}
void ([] as V3[]);
