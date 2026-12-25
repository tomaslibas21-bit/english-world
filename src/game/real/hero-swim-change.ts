// When the two main characters are in swimwear (hero-swim.ts), and how wet they are. Nobody sees them change: where the water reaches
// over their ankles the picture goes down to it for a second, to the bare feet that step in; twenty seconds after the water,
// dry again, to the shoes that walk on. A door, a jump over town, a ride, anything that takes them out of sight, does it
// unseen as well. Until they are dry water runs down, drops fall, and on stone and wood wet feet leave their prints.
import * as THREE from "three";
import type { Hero } from "./hero";
import { makeSwimmer, type Swimmer } from "./hero-swim";
import { SEE, type Tier } from "./materials";
import type { Field } from "./person";
import { Drops } from "./pool/drops";
import { groundAt } from "./sound";

const V = () => new THREE.Vector3(), clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), near = (a: number, b: number, dt: number, k: number) => a + (b - a) * (1 - Math.exp(-dt * k)), ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** seconds from the water's edge until they have their street clothes again; how long the look at their feet takes; how deep it is where it comes */
const DRY = 20, LOOK = { in: 1.15, out: 0.95 }, DEEP = 0.17;

export interface Water { /** m of water over what they stand on, its height, whether they swim or dive (0 to 1) */ depth: number; surf: number; swim: number; dive: number; /** nobody else throws up drops there: we do */ bare?: boolean }
export interface Moment { water: Water; floor: number; /** off the ground: they jump or fall */ air?: boolean; /** they have been put here from somewhere else, or nobody has seen the last moments */ fresh: boolean; speed: number; /** the picture is somebody else's now (a talk, a game, a gift): no look at their feet */ busy: boolean; /** in a car or on a boat */ riding: boolean; lawn: { on(x: number, z: number, m?: number): boolean } | null; /** how much of the way between two places is open */ free: (a: THREE.Vector3, b: THREE.Vector3) => number }

/** Prints of wet bare feet: dark on the stone, they dry from their edges within a minute. */
export class Prints {
  readonly mesh: THREE.InstancedMesh; private at = 0; private born: THREE.InstancedBufferAttribute; private n: number; private u = { uT: { value: 0 } }; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private s = V(); left = 0;
  constructor(tier: Tier) {
    const n = (this.n = tier === "pc" ? 90 : 48), g = new THREE.PlaneGeometry(0.13, 0.30).rotateX(-Math.PI / 2); this.born = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(-999), 3); g.setAttribute("aBorn", this.born);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, uniforms: this.u, vertexShader: "attribute vec3 aBorn; varying vec2 vP; varying vec3 vB; uniform float uT; void main(){ vP = position.xz; vB = vec3(uT - aBorn.x, aBorn.y, aBorn.z); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); if (vB.x > aBorn.y) gl_Position = vec4(2., 2., 2., 1.); }",
      // (the sole of a left foot: heel, the outer edge, the ball, five toes; `vB`: how old, how long it lasts, how wet)
      fragmentShader: `varying vec2 vP; varying vec3 vB; float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n1(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), f.x), f.y); }
        float el(vec2 p, vec2 c, vec2 r){ return length((p - c) / r) - 1.; } float sm(float a, float b, float k){ float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
        void main(){ vec2 p = vP * 100.; float d = el(p, vec2(.3, -8.8), vec2(2.9, 3.3)); d = sm(d, el(p, vec2(1.4, -2.), vec2(1.7, 6.)), .5); d = sm(d, el(p, vec2(-.2, 4.6), vec2(4.2, 3.2)), .5); d = min(d, el(p, vec2(-2.9, 10.), vec2(1.45, 1.75))); d = min(d, el(p, vec2(-.5, 10.6), vec2(.95, 1.2))); d = min(d, el(p, vec2(1.3, 10.), vec2(.85, 1.1))); d = min(d, el(p, vec2(2.9, 8.9), vec2(.8, 1.))); d = min(d, el(p, vec2(4.2, 7.5), vec2(.75, .9)));
          float age = vB.x / vB.y, k = smoothstep(.10, -.16, d + .28 * (n1(p * .9 + vB.x * .0) - .5) + age * age * 1.1); gl_FragColor = vec4(.020, .017, .014, k * .44 * vB.z * (1. - smoothstep(.75, 1., age))); }` });
    this.mesh = new THREE.InstancedMesh(g, m, n); this.mesh.name = "real-wet-prints"; this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; this.mesh.visible = false; const zero = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) this.mesh.setMatrixAt(i, zero);
  }
  put(p: THREE.Vector3, yaw: number, left: boolean, size: number, wet: number) { this.m.compose(p, this.q.setFromAxisAngle(this.s.set(0, 1, 0), yaw), this.s.set(left ? size : -size, 1, size)); this.mesh.setMatrixAt(this.at, this.m); this.born.setXYZ(this.at, this.u.uT.value, 28 + 34 * wet, 0.35 + 0.65 * wet); this.at = (this.at + 1) % this.n; this.born.needsUpdate = this.mesh.instanceMatrix.needsUpdate = true; this.left = 64; this.mesh.visible = true; }
  update(dt: number) { this.u.uT.value += dt; if (this.left > 0 && (this.left -= dt) <= 0) this.mesh.visible = false; }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}

export interface BatherHost { renderer: THREE.WebGLRenderer; tier: Tier; hero: Hero; at: string; field?: Field; group: THREE.Group; time: { value: number }; /** has the materials ready before they are seen */ ready?: (s: Swimmer) => Promise<void> | void }
export class Bather {
  swimmer: Swimmer | null = null; private asked = false; private gone = false; private prints: Prints; private drops: Drops; private out = 0; private high = 0; private fresh = 0; private drip = 0; private gush = 0; private head = 0; private side = 1;
  private look: { kind: "in" | "out"; t: number; from: THREE.Vector3; at: THREE.Vector3 } | null = null; private was = { p: V(), q: new THREE.Quaternion(), fov: 50, held: false }; private a = V(); private b = V(); private down = [true, true];
  constructor(private T: BatherHost) { this.prints = new Prints(T.tier); this.drops = new Drops(T.tier, T.time, -99); T.group.add(this.prints.mesh, this.drops.mesh); T.hero.root.userData.spray = (p: THREE.Vector3, n: number, up: number, out: number) => this.drops.burst(p, n, up, out, 0.009, 0.14); if (import.meta.env.DEV) Object.assign(globalThis, { BATHER: this }); }
  /** near the water: get it ready */
  private retry = 0;
  call() { if (this.asked || this.gone || performance.now() < this.retry) return; this.asked = true; const T = this.T; void makeSwimmer(T.renderer, T.tier, T.hero, T.at, T.field).then(async (s) => { if (this.gone) return s.dispose(); T.hero.root.userData.swimwear = s; /* (who draws them in a water of their own makes these ready, too: west/swim.ts) */ try { await T.ready?.(s); if (!this.gone) this.swimmer = s; } finally { if (!this.swimmer) { delete T.hero.root.userData.swimwear; s.dispose(); } } }).catch((e) => { if (!this.gone) { this.asked = false; this.retry = performance.now() + 15000; console.warn("swimwear", e); } }); }
  /** in swimwear, or about to be */
  get on() { return !!this.swimmer?.on; }
  /** they are out of sight: dry and dressed when they are seen again */
  dressed() { this.look = null; this.was.held = false; if (this.swimmer?.on) { this.swimmer.wear(false); this.T.hero.root.userData.shade = 1; } this.high = this.fresh = this.out = 0; }
  private clock = 0;
  /** they are somewhere else, seen by another camera (the grotto): what is wet dries all the same, and they stay as they are */
  idle() { this.look = null; this.was.held = false; const now = performance.now(), dt = Math.min(0.1, (now - this.clock) / 1000); this.clock = now; const S = this.swimmer; if (!S?.on) return; this.out += dt; this.fresh = Math.max(0, this.fresh - dt / 11); S.soak.value.x = Math.max(0, 1 - ss(5, DRY + 3, this.out) * 0.92); S.soak.value.y = 99; S.soak.value.z = this.fresh; S.flow.value = 0; }
  /** Once a picture, before the learner is posed. */
  step(dt: number, M: Moment, cam: THREE.PerspectiveCamera) {
    // (the camera goes on from where it would be, had it not looked down)
    if (this.was.held) { cam.position.copy(this.was.p); cam.quaternion.copy(this.was.q); cam.fov = this.was.fov; this.was.held = false; }
    // (from the ledge or the jetty into the water: the splash, and the look at it from low over the water, hide the change)
    const over = !!M.air && M.water.depth <= 0, plunge = this.flew && M.water.depth > 0; this.flew = over || (this.flew && !!M.air && !plunge); if (plunge && M.water.bare) { this.a.copy(this.T.hero.root.position).setY(M.water.surf); this.drops.burst(this.a, 240, 4.4, 0.9, 0.024, 0.20); this.drops.burst(this.a, 320, 2.3, 2.3, 0.017, 0.42); }
    const S = this.swimmer, w = M.water, hero = this.T.hero, wet = w.depth > 0.02 || w.swim > 0; this.prints.update(dt); if (this.look && (this.look.t += dt) > LOOK[this.look.kind]) this.look = null; if (!S) return;
    if (!S.on) { if (w.swim > 0 || w.depth > DEEP) { S.wear(true); this.high = this.fresh = this.out = 0; if (!M.fresh && !M.busy) this.glance("in", M, cam.aspect < 0.9, true, plunge); } else return; }
    // (put somewhere else in town, a talk chosen from the list: nobody stands on the square in swimwear)
    if (wet) this.sea.copy(hero.root.position); else if (M.fresh && this.sea.distanceTo(hero.root.position) > 12) { this.dressed(); return; }
    // ---- how wet: up to where the water has been; what is higher runs off first
    const u = S.soak.value, y0 = hero.root.position.y; if (wet) { this.out = 0; this.high = Math.max(w.swim > 0.4 ? 2.3 : 0, this.high, w.depth + 0.06); this.fresh = 1; u.x = near(u.x, 1, dt, 9); } else { this.out += dt; this.fresh = Math.max(0, this.fresh - dt / 11); if (this.out > 2.5) this.high = Math.max(0.3, this.high - dt * 0.05); u.x = Math.max(0, 1 - ss(5, DRY + 3, this.out) * 0.92); } u.y = w.swim > 0.4 ? 99 : y0 + this.high; u.z = wet ? 0.5 : this.fresh; S.water = wet ? w.surf : -1e3; S.flow.value = near(S.flow.value, wet ? ss(0.75, 1.0, w.depth) : 0, dt, 5);
    hero.root.userData.shade = 1 - 0.78 * ss(0.05, 0.6, w.depth);
    if (!wet && this.out > 0.05) this.drip2(dt);
    if (!wet && this.out > DRY && !this.look) { if (M.fresh || M.riding) { S.wear(false); this.high = 0; } else if (!M.busy && (this.tries -= dt) < 0) { if (this.glance("out", M, cam.aspect < 0.9, this.out > DRY + 25)) { S.wear(false); this.high = 0; } else this.tries = 0.4; /* (something stands in the way: a few steps further on) */ } }
  }
  private tries = 0; private flew = false; /** where they were in the water last */ private sea = V();
  /** a second for their feet: from the side and a little ahead, close to the ground. False: nowhere to look from (`must`: then from above). */
  private glance(kind: "in" | "out", M: Moment, tall: boolean, must: boolean, plunge = false): boolean {
    const r = this.T.hero.root, h = r.rotation.y, f = [Math.sin(h), Math.cos(h)], go = clamp(M.speed, 0, 4.5) * LOOK[kind] * (plunge ? 0.2 : 0.45), y = kind === "in" ? M.water.surf : M.floor, deep = plunge || M.water.swim > 0, at = V().set(r.position.x + f[0] * go, y + (plunge ? -0.2 : deep ? 0.12 : kind === "in" ? 0.05 : 0.12), r.position.z + f[1] * go), d = (plunge ? 3.1 : deep ? 2.1 : tall ? 1.35 : 1.05) + 0.12 * M.speed, from = V(), knee = V(), low = plunge ? 0.75 : deep ? 0.42 : kind === "in" ? 0.30 : 0.24; this.side = -this.side;
    for (const [s, up] of [[1, 0], [-1, 0], [1, 0.5], [-1, 0.5]] as const) { const g = this.side * s; from.set(at.x + (f[1] * g * 0.86 + f[0] * 0.5) * d, y + low + up, at.z + (-f[0] * g * 0.86 + f[1] * 0.5) * d); knee.copy(at).setY(at.y + 0.3); if ((M.free(at, from) >= 1 && M.free(knee, from) >= 1) || (must && up && s < 0)) { this.look = { kind, t: 0, at, from }; return true; } } return false;
  }
  private pool = { p: V(), look: V(), on: false };
  /** The camera for whoever swims in a pool: low over the water behind them, over its edge where that is higher (`deck`), never in the ground. */
  poolside(dt: number, cam: THREE.PerspectiveCamera, yaw: number, pitch: number, surf: number, deck: number, aspect: number, free: (a: THREE.Vector3, b: THREE.Vector3) => number) {
    const L = this.pool, h = this.T.hero.head, tall = aspect < 0.9, d = tall ? 3.9 : 3.0, pt = clamp(0.22 + (pitch - 0.62) * 0.85, 0.10, 1.05), a = this.a.set(h.x, surf + 0.16, h.z), c = this.b.set(a.x - Math.sin(yaw) * Math.cos(pt) * d, a.y + Math.sin(pt) * d, a.z - Math.cos(yaw) * Math.cos(pt) * d); c.lerpVectors(a, c, clamp(free(a, c), 0.35, 1)); c.y = Math.max(c.y, deck + 0.42);
    if (!L.on) { L.on = true; L.p.copy(cam.position); cam.getWorldDirection(L.look).multiplyScalar(d).add(cam.position); } const q = 5; L.p.set(near(L.p.x, c.x, dt, q), near(L.p.y, c.y, dt, q), near(L.p.z, c.z, dt, q)); L.look.set(near(L.look.x, a.x, dt, q * 1.3), near(L.look.y, a.y, dt, q), near(L.look.z, a.z, dt, q * 1.3)); L.p.y = Math.max(L.p.y, deck + 0.3); cam.position.copy(L.p); cam.lookAt(L.look); cam.fov = near(cam.fov, tall ? 60 : 50, dt, 4); cam.near = 0.08; SEE.a.value.w = 0;
  }
  /** they don't swim there now */
  dryside() { this.pool.on = false; }
  /** After the camera has its place: true, if it is down at their feet for now. */
  film(cam: THREE.PerspectiveCamera, aspect: number): boolean {
    this.drops.update(cam, this.T.renderer.domElement.height); this.swimmer?.near((2 * Math.tan((cam.fov * Math.PI) / 360)) / this.T.renderer.domElement.height * cam.position.distanceTo(this.T.hero.head)); const L = this.look; if (!L) return false;
    this.was.p.copy(cam.position); this.was.q.copy(cam.quaternion); this.was.fov = cam.fov; this.was.held = true; const p = this.T.hero.root.position; const dx = p.x - L.at.x, dz = p.z - L.at.z; this.a.set(L.at.x + dx * 0.9, L.at.y, L.at.z + dz * 0.9); cam.position.copy(L.from); cam.position.x += dx * 0.78; cam.position.z += dz * 0.78; cam.lookAt(this.a); cam.fov = aspect < 0.9 ? 46 : 34; cam.near = 0.05; SEE.a.value.w = 0; return true;
  }
  /** drops from fingers, elbows, hems and hair; a gush where they come out */
  private drip2(dt: number) {
    const S = this.swimmer!, hero = this.T.hero, B = (n: string) => hero.root.getObjectByName(n), k = this.fresh * S.soak.value.x, y = hero.root.position.y; this.drip += dt * (3 + 26 * k * k) * (k > 0.02 ? 1 : 0); this.gush = Math.max(0, this.gush - dt);
    while (this.drip > 1) { this.drip--; const r = Math.random(), sd = Math.random() < 0.5 ? "l" : "r", at = this.a, h = hero.root.rotation.y; if (r < 0.34) B("middle_02_" + sd)?.getWorldPosition(at); else if (r < 0.46) B("lowerarm_" + sd)?.getWorldPosition(at); else if (r < 0.9) { B("thigh_" + sd)?.getWorldPosition(at); B("calf_" + sd)?.getWorldPosition(this.b); at.lerp(this.b, hero.who === "man" ? 0.56 : 0.38); const a = Math.random() * 6.283; at.x += Math.cos(a) * 0.085; at.z += Math.sin(a) * 0.085; } else { at.copy(hero.head); at.y -= 0.02; at.x -= Math.sin(h) * 0.09; at.z -= Math.cos(h) * 0.09; } if (at.y < y + this.high) this.drops.burst(at, this.T.tier === "pc" ? 1 : 2, 0.05, 0.10 + 0.05 * hero.speed, 0.0055, 0.004); }
  }
  /** After they are posed: where a wet foot comes down on stone or wood it leaves its print. */
  after(M: Moment) {
    const S = this.swimmer; if (S?.on && M.water.swim > 0.3) { this.head = this.T.hero.head.y < M.water.surf - 0.02 ? this.head + 1 : 0; if (this.head > 3) S.drenched = true; } if (!S?.on || M.water.depth > 0.02 || M.riding || this.out > 17) return; // (hero-move.ts knows when a foot stands, where, and on what)
    const F = (this.T.hero.move as unknown as { feet: { s: number; down: boolean; at: THREE.Vector3; yaw: number; g: number }[] }).feet; F.forEach((f, i) => { if (f.down && !this.down[i]) { const g = groundAt(f.at.x, f.at.z, f.g, M.lawn); if (g !== "sand" && g !== "grass") { this.a.set(f.at.x + Math.sin(f.yaw) * 0.055, f.g + 0.008, f.at.z + Math.cos(f.yaw) * 0.055); this.prints.put(this.a, f.yaw, f.s === 0, this.T.hero.who === "man" ? 1 : 0.9, 1 - ss(3, 17, this.out)); } } this.down[i] = f.down; });
  }
  dispose() { this.gone = true; this.swimmer?.dispose(); this.swimmer = null; this.prints.dispose(); this.drops.dispose(); }
}
