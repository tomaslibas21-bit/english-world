// What flies up round a car: tyre smoke, dust, steam, spray and mist as soft lit clouds that grow and thin out; sparks as
// short bright streaks; and small solid things that tumble and fall: chips of paint, crumbs of glass, leaves, blades of
// grass, clods, drops of water. Each kind of drawing is one mesh for all of them, worked out on the graphics card from
// where and when each began.
import * as THREE from "three";
import { FAR, FAR_R, farGlsl } from "../materials";
import { SUN, SUN_COLOR } from "../light";

export type Cloud = "smoke" | "dust" | "earth" | "steam" | "mist" | "tyre";
/** colour, how opaque, how it grows (from, to: metres), how long (s), how fast it rises, how soon the wind has it (1/s) */
const CLOUDS: Record<Cloud, [number[], number, number, number, number, number, number]> = {
  smoke: [[0.62, 0.62, 0.64], 0.34, 0.35, 2.7, 2.3, 0.55, 1.6], dust: [[0.60, 0.48, 0.33], 0.42, 0.35, 2.9, 2.6, 0.42, 1.8], earth: [[0.33, 0.25, 0.17], 0.36, 0.3, 1.7, 1.5, 0.35, 2.2], steam: [[0.86, 0.87, 0.88], 0.34, 0.22, 1.7, 2.2, 1.25, 1.5], mist: [[0.82, 0.90, 0.92], 0.42, 0.4, 2.2, 1.1, 0.1, 1.6],
  /* (off a tyre that slides: thin rags close to the ground, gone within half a second) */ tyre: [[0.60, 0.60, 0.61], 0.26, 0.09, 0.44, 0.42, 0.22, 3.4],
};
export type Bit = "paint" | "glass" | "leaf" | "blade" | "clod" | "drop" | "bark";
/** half length, half width, how much air holds it, how it bounces, how long it lies, shine */
const BITS: Record<Bit, [number, number, number, number, number, number]> = { paint: [0.022, 0.014, 0.8, 0.25, 9, 0.4], glass: [0.013, 0.012, 0.25, 0.35, 12, 1], leaf: [0.05, 0.028, 2.6, 0, 6, 0.1], blade: [0.055, 0.007, 2.2, 0, 4, 0.1], clod: [0.026, 0.022, 0.3, 0.12, 5, 0], drop: [0.03, 0.017, 0.15, 0, 0.0, 1], bark: [0.04, 0.012, 0.9, 0.1, 8, 0] };
const G = 9.81, r01 = Math.random;

export class Spray {
  readonly group = new THREE.Group(); private puffs: THREE.InstancedMesh; private pa: THREE.InstancedBufferAttribute; private pb: THREE.InstancedBufferAttribute; private pc_: THREE.InstancedBufferAttribute; private pn = 0; private NP: number; private ends: Float32Array; private live = 0;
  private bits: THREE.InstancedMesh; private B: { on: boolean; p: THREE.Vector3; v: THREE.Vector3; t: number; e: THREE.Euler; w: THREE.Vector3; kind: Bit; s: number; floor: number; down: number }[]; private bn = 0; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private s = new THREE.Vector3(); private hot = 0;
  private sparks: THREE.LineSegments; private S: { p: THREE.Vector3; v: THREE.Vector3; t: number; life: number; floor: number }[] = [];
  constructor(pc: boolean, readonly time: { value: number }) {
    const NP = (this.NP = pc ? 200 : 80), g = new THREE.PlaneGeometry(1, 1), at = (n: number) => new THREE.InstancedBufferAttribute(new Float32Array(NP * n), n).setUsage(THREE.DynamicDrawUsage); this.group.name = "real-spray"; this.ends = new Float32Array(NP);
    // where it began and when; its first speed and how long it lives; kind, size, a number of its own, how strong
    g.setAttribute("a", (this.pa = at(4))); g.setAttribute("b", (this.pb = at(4))); g.setAttribute("c", (this.pc_ = at(4))); this.pa.array.fill(-1e6);
    const K = Object.values(CLOUDS), arr = (f: (k: (typeof K)[number]) => string) => K.map(f).join(", ");
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: time, uS: { value: SUN }, uSc: { value: new THREE.Color(...SUN_COLOR) }, uFarMap: FAR.map, uFarM: FAR.m, uFarR: FAR_R, uWind: { value: new THREE.Vector3(0.75, 0, 0.3) } },
      vertexShader: `attribute vec4 a, b, c; uniform float uT; uniform vec3 uS, uWind; varying vec2 vP; varying vec4 vC; varying vec3 vL; varying float vSeed, vAge, vD; const vec3 COL[6] = vec3[6](${arr((k) => `vec3(${k[0].join(",")})`)}); const vec4 HOW[6] = vec4[6](${arr((k) => `vec4(${k[1].toFixed(3)}, ${k[2].toFixed(3)}, ${k[3].toFixed(3)}, ${k[5].toFixed(3)})`)}); const float AIR[6] = float[6](${arr((k) => k[6].toFixed(2))});
        void main(){ int k = int(c.x + .5); float t = uT - a.w, L = b.w, q = t / L; if (t < 0. || q >= 1.) { gl_Position = vec4(2., 2., 2., 1.); return; } vec4 H = HOW[k]; float d = AIR[k], go = (1. - exp(-d * t)) / d; vec3 p = a.xyz + b.xyz * go + uWind * (t - go) + vec3(0., H.w * (t - go * .6), 0.); float s = mix(H.y, H.z, 1. - pow(1. - q, 1.8)) * c.y, an = c.z * 6.283 + t * (c.z - .5) * .9;
          p.y = max(p.y, a.y - (k == 5 ? .02 : .1) + s * (k == 5 ? .12 : .32)); vec4 v = viewMatrix * vec4(p, 1.); vec2 o = position.xy, w = vec2(o.x * cos(an) - o.y * sin(an), o.x * sin(an) + o.y * cos(an)); v.xy += o * (k == 5 ? vec2(s * 1.5, s * .5) : vec2(s)); vP = o * 2.; vD = -v.z; vSeed = c.z * 40.; vAge = q; vC = vec4(COL[k], H.x * c.w * smoothstep(0., .06, q) * pow(1. - q, 1.35)); vL = (viewMatrix * vec4(uS, 0.)).xyz; gl_Position = projectionMatrix * v; void(w); }`.replace("void(w); ", ""),
      fragmentShader: `varying vec2 vP; varying vec4 vC; varying vec3 vL; varying float vSeed, vAge, vD; uniform vec3 uSc; float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); } float fb(vec2 p){ return n(p) * .55 + n(p * 2.1 + 3.) * .28 + n(p * 4.3 + 7.) * .17; }
        void main(){ float r = length(vP); if (r > 1.) discard; vec2 q = vP * 1.35 + vSeed; float f = fb(q + fb(q * .8 + vAge) * .7), a = smoothstep(1., .18, r + (f - .5) * 1.05) * smoothstep(.0, .5, 1. - r); a *= vC.a * (.55 + .9 * f) * smoothstep(.8, 3.2, vD); if (a < .004) discard;
          vec3 N = normalize(vec3(vP * (.8 + .5 * f), sqrt(max(.05, 1. - r * r)) + .25)); float sun = .30 + .52 * clamp(dot(N, vL) * .6 + .4, 0., 1.) * (.65 + .6 * f); vec3 c = vC.rgb * (vec3(.42, .50, .60) * (.75 + .35 * N.y) + uSc * sun * .36); gl_FragColor = vec4(c, a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    this.puffs = new THREE.InstancedMesh(g, m, NP); this.puffs.frustumCulled = false; this.puffs.renderOrder = 6; this.puffs.visible = false; this.puffs.name = "real-puffs"; for (let i = 0; i < NP; i++) this.puffs.setMatrixAt(i, this.m); void farGlsl;
    const NB = pc ? 150 : 70, bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute([0, 0.1, -1, 1, 0, -0.1, 0, 0.12, 1, -1, 0.06, 0.1, 0, -0.35, 0], 3)); bg.setIndex([0, 3, 2, 0, 2, 1, 0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4]); bg.computeVertexNormals(); this.bits = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({ roughness: 0.55, envMapIntensity: 0.8, side: THREE.DoubleSide }), NB); this.bits.frustumCulled = false; this.bits.receiveShadow = true; this.bits.name = "real-bits"; this.bits.count = 0; this.bits.setColorAt(0, new THREE.Color()); this.B = Array.from({ length: NB }, () => ({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0, e: new THREE.Euler(), w: new THREE.Vector3(), kind: "clod" as Bit, s: 1, floor: 0, down: -1 }));
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(90 * 6), 3).setUsage(THREE.DynamicDrawUsage)); sg.setAttribute("color", new THREE.BufferAttribute(new Float32Array(90 * 6), 3).setUsage(THREE.DynamicDrawUsage)); this.sparks = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.sparks.frustumCulled = false; this.sparks.visible = false; this.sparks.renderOrder = 7; this.sparks.name = "real-sparks";
    this.group.add(this.puffs, this.bits, this.sparks);
  }
  /** a cloud at p with a first speed; `size`, `k`: larger or thicker than usual */
  cloud(kind: Cloud, x: number, y: number, z: number, vx: number, vy: number, vz: number, size = 1, k = 1) {
    const i = this.pn, C = CLOUDS[kind], life = C[4] * (0.75 + r01() * 0.5); this.pn = (i + 1) % this.NP; this.pa.setXYZW(i, x, y, z, this.time.value); this.pb.setXYZW(i, vx, vy, vz, life); this.pc_.setXYZW(i, Object.keys(CLOUDS).indexOf(kind), size * (0.8 + r01() * 0.45), r01(), k); this.ends[i] = this.time.value + life; for (const a of [this.pa, this.pb, this.pc_]) a.needsUpdate = true; this.live = Math.max(this.live, this.ends[i]);
  }
  bit(kind: Bit, x: number, y: number, z: number, vx: number, vy: number, vz: number, color: THREE.ColorRepresentation, floor: number, size = 1) {
    const i = this.bn, b = this.B[i]; this.bn = (i + 1) % this.B.length; b.on = true; b.kind = kind; b.p.set(x, y, z); b.v.set(vx, vy, vz); b.t = 0; b.down = -1; b.floor = floor + 0.008; b.s = size * (0.65 + r01() * 0.7); b.e.set(r01() * 6, r01() * 6, r01() * 6); b.w.set((r01() - 0.5) * 22, (r01() - 0.5) * 22, (r01() - 0.5) * 22); this.bits.setColorAt(i, col.set(color)); this.bits.instanceColor!.needsUpdate = true; this.hot = Math.max(this.hot, i + 1);
  }
  spark(x: number, y: number, z: number, vx: number, vy: number, vz: number, floor: number) { if (this.S.length > 88) this.S.shift(); this.S.push({ p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(vx, vy, vz), t: 0, life: 0.25 + r01() * 0.45, floor }); }
  update(dt: number) {
    this.puffs.visible = this.live > this.time.value; if (dt <= 0) return; let n = 0;
    for (let i = 0; i < this.hot; i++) {
      const b = this.B[i], [l, w, air, bounce, lie] = BITS[b.kind]; if (!b.on) { this.bits.setMatrixAt(i, this.m.makeScale(0, 0, 0)); continue; } n = i + 1; b.t += dt; let s = b.s;
      if (b.down < 0) { b.v.y -= G * dt; b.v.multiplyScalar(Math.exp(-air * dt)); if (air > 2) { b.v.x += (0.75 + Math.sin(b.t * 5 + i) * 1.4) * dt * 2; b.v.z += (0.3 + Math.cos(b.t * 4 + i) * 1.4) * dt * 2; } b.p.addScaledVector(b.v, dt); b.e.x += b.w.x * dt; b.e.y += b.w.y * dt; b.e.z += b.w.z * dt; if (b.p.y < b.floor) { b.p.y = b.floor; if (!lie) b.on = false; else if (b.v.y < -1.1 && bounce) { b.v.y *= -bounce; b.v.x *= 0.6; b.v.z *= 0.6; b.w.multiplyScalar(0.6); } else { b.down = 0; b.e.x = 0.05; b.e.z = 0.06; } } }
      else { b.down += dt; s *= Math.min(1, (lie - b.down) / 1.2); if (b.down > lie) b.on = false; } if (b.t > 14) b.on = false; const long = b.kind === "drop" ? 1 + b.v.length() * 0.22 : 1; if (b.kind === "drop") b.e.set(0, Math.atan2(b.v.x, b.v.z), 0); this.bits.setMatrixAt(i, this.m.compose(b.p, this.q.setFromEuler(b.e), this.s.set(w * s, w * s, l * s * long)));
    } this.hot = n; this.bits.count = n; this.bits.visible = n > 0; if (n) this.bits.instanceMatrix.needsUpdate = true;
    const P = this.sparks.geometry.getAttribute("position") as THREE.BufferAttribute, C = this.sparks.geometry.getAttribute("color") as THREE.BufferAttribute; let k = 0; this.S = this.S.filter((q) => (q.t += dt) < q.life); for (const q of this.S) { q.v.y -= G * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < q.floor) { q.p.y = q.floor; q.v.y *= -0.4; } const f = 1 - q.t / q.life, l = 0.028; P.setXYZ(k, q.p.x, q.p.y, q.p.z); C.setXYZ(k++, 9 * f, 5.2 * f * f, 1.8 * f * f * f); P.setXYZ(k, q.p.x - q.v.x * l, q.p.y - q.v.y * l, q.p.z - q.v.z * l); C.setXYZ(k++, 2.4 * f, 0.8 * f * f, 0.1 * f); } this.sparks.visible = k > 0; this.sparks.geometry.setDrawRange(0, k); if (k) P.needsUpdate = C.needsUpdate = true;
  }
  clear() { this.pa.array.fill(-1e6); this.pa.needsUpdate = true; for (const b of this.B) b.on = false; this.S.length = 0; }
  dispose() { this.group.removeFromParent(); for (const m of [this.puffs, this.bits, this.sparks]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } this.puffs.dispose(); this.bits.dispose(); }
}
const col = new THREE.Color();
