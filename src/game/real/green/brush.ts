// Whoever walks or runs through leaves: twigs and blades near the learner bend aside and down (the shader does that, see
// `brushed` in look.ts), swing back when they have gone by, a few leaves and petals come loose and flutter to the ground,
// and there is something to hear (`touch`). A big shrub has a woody middle: one goes along it, not through it (`aside`).
import * as THREE from "three";
import { rng, type RGB } from "../kit";
import { BRUSH, looseMaterial, type Tier } from "../materials";

/** A plant one can brush against: where, how wide and high its leaves are, the radius of its woody middle, the colour of what falls. */
export interface Leafy { x: number; z: number; y: number; r: number; h: number; core: number; c: RGB }
const N = BRUSH.at.value.length, C = 4, FALL = 48;
interface Bit { p: THREE.Vector3; v: THREE.Vector3; t: number; spin: number; yaw: number; s: number; floor: number }
export class Brush {
  readonly bits: THREE.InstancedMesh; /** how much of the learner is in the leaves, and how fast (0 to 1): for the sound */ touch = 0; private grid = new Map<string, Leafy[]>(); private was = new THREE.Vector3(1e6, 0, 0); private left: { x: number; y: number; z: number; k: number; t: number }[] = []; private far = 0; private fall: Bit[] = []; private r = rng(61); private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private s = new THREE.Vector3(); private off = new THREE.Vector2(); private next = 0; private speed = 0;
  constructor(tier: Tier, all: Leafy[], private ground: (x: number, z: number) => number) {
    for (const a of all) { const k = Math.floor(a.x / C) + "," + Math.floor(a.z / C); (this.grid.get(k) ?? this.grid.set(k, []).get(k)!).push(a); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.5, 0.26, 0.05, -0.05, 0, 0, 0.5, -0.26, 0.05, -0.05], 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0.3, 0.95, 0, 0, 1, 0, -0.3, 0.95, 0], 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
    this.bits = new THREE.InstancedMesh(g, looseMaterial({ tier }, { side: THREE.DoubleSide, roughness: 0.7, envMapIntensity: 0.7 }, undefined, "bits"), FALL); this.bits.count = 0; this.bits.frustumCulled = false; this.bits.name = "real-falling"; this.bits.receiveShadow = true; for (let i = 0; i < FALL; i++) this.bits.setColorAt(i, new THREE.Color(1, 1, 1));
  }
  /** all the plants it knows (the butterflies look for flowers there) */
  get plants(): Leafy[] { return [...this.grid.values()].flat(); }
  private near(x: number, z: number, f: (a: Leafy, d: number) => void) { const i = Math.floor(x / C), j = Math.floor(z / C); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const q of this.grid.get(a + "," + b) ?? []) f(q, Math.hypot(q.x - x, q.z - z)); }
  /** Where the learner is drawn: beside the wood of a shrub, softly (at most a third of a metre from where the game has them). */
  aside(p: THREE.Vector3, dt: number) { let x = 0, z = 0; this.near(p.x, p.z, (a, d) => { const R = a.core + 0.2; if (!a.core || d >= R || p.y > a.y + a.h) return; const k = (R - d) * 0.9; x += (d > 0.02 ? (p.x - a.x) / d : 1) * k; z += (d > 0.02 ? (p.z - a.z) / d : 0) * k; }); const l = Math.hypot(x, z), m = l > 0.33 ? 0.33 / l : 1, e = dt > 0 ? 1 - Math.exp(-dt * 9) : 1; this.off.x += (x * m - this.off.x) * e; this.off.y += (z * m - this.off.y) * e; p.x += this.off.x; p.z += this.off.y; }
  update(dt: number, me: THREE.Vector3) {
    if (dt <= 0) { BRUSH.on.value = 0; return; } // (a still picture)
    const moved = Math.hypot(me.x - this.was.x, me.z - this.was.z), jump = moved > 3; if (jump) this.left.length = 0; const v = dt > 0 && !jump ? moved / dt : 0; this.speed += (v - this.speed) * (1 - Math.exp(-dt * 8)); this.was.copy(me); const k = Math.min(1, 0.42 + this.speed * 0.15);
    // where they are now, and behind them the places they have left, each swinging back like a twig let go
    this.far += moved; for (const q of this.left) q.t += dt; if (this.far > 0.4 || !this.left.length) { this.far = 0; this.left.unshift({ x: me.x, y: me.y, z: me.z, k, t: 0 }); if (this.left.length > N - 1) this.left.length = N - 1; }
    const B = BRUSH.at.value; B[0].set(me.x, me.y, me.z, k); for (let i = 1; i < N; i++) { const q = this.left[i - 1]; if (q) B[i].set(q.x, q.y, q.z, q.k * Math.exp(-q.t * 2.6) * Math.cos(q.t * 8.5) * (Math.hypot(q.x - me.x, q.z - me.z) > 0.25 ? 1 : 0)); else B[i].w = 0; } BRUSH.on.value = 1;
    let deep = 0, of: Leafy | null = null; this.near(me.x, me.z, (a, d) => { if (me.y > a.y + a.h || a.y > me.y + 1.9) return; const q = Math.max(0, Math.min(1, (a.r + 0.28 - d) / 0.4)) * Math.min(1, 0.35 + a.h * 0.6); if (q > deep) { deep = q; of = a; } }); this.touch = deep * Math.min(1, this.speed / 3.2);
    this.next -= moved * deep; if (of && this.touch > 0.15 && this.next < 0) { this.next = 0.12 + this.r() * 0.5; this.drop(of, me); }
    let n = 0; for (const b of this.fall) { b.t += dt; const down = b.p.y > b.floor; if (down) { b.v.multiplyScalar(Math.exp(-dt * 2.2)); b.p.addScaledVector(b.v, dt); b.p.y -= dt * 0.75; const w = b.t * 5 + b.yaw; b.p.x += Math.sin(w) * dt * 0.3; b.p.z += Math.cos(w * 0.8) * dt * 0.26; } const gone = Math.min(1, Math.max(0, (9 - b.t) / 1.5)); this.e.set(down ? Math.sin(b.t * 6 + b.yaw) * 0.9 : 0.06, b.yaw + (down ? b.t * b.spin : 0), down ? Math.cos(b.t * 5) * 0.7 : 0.05); this.m.compose(b.p, this.q.setFromEuler(this.e), this.s.setScalar(b.s * gone)); this.bits.setMatrixAt(n++, this.m); } this.bits.count = n; if (n) this.bits.instanceMatrix.needsUpdate = true;
  }
  private drop(a: Leafy, me: THREE.Vector3) { const r = this.r, i = this.fall.length < FALL ? this.fall.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0, spin: 0, yaw: 0, s: 1, floor: 0 }) - 1 : this.fall.reduce((m, b, j) => (b.t > this.fall[m].t ? j : m), 0), b = this.fall[i], g = r() * 6.28, y = me.y + Math.min(1.5, Math.max(0.35, (a.y - me.y + a.h) * (0.45 + r() * 0.5))); b.p.set(me.x + Math.cos(g) * 0.35, y, me.z + Math.sin(g) * 0.35); b.v.set(Math.cos(g) * 0.7, 0.9 + r() * 0.8, Math.sin(g) * 0.7); b.t = 0; b.spin = (r() - 0.5) * 7; b.yaw = r() * 6.28; b.s = 0.045 + r() * 0.045; b.floor = this.ground(b.p.x, b.p.z) + 0.012; const gr = r() < 0.5, c = gr ? [0.1, 0.19, 0.035] : a.c, k = 0.8 + r() * 0.5; this.bits.setColorAt(i, new THREE.Color(c[0] * k, c[1] * k, c[2] * k)); this.bits.instanceColor!.needsUpdate = true; }
}
