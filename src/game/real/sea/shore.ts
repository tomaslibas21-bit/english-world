// The bay for whoever goes into it or out on it, in the realistic look: near the beach the sea becomes the finer sheet the
// surf lesson uses (surf/water.ts), which keeps foam, takes a boat's waves and can be looked at from below; the learner wades,
// swims, dives and sits at the tiller (crew.ts); the boats go where the game's go (boats.ts). It only reads the game:
// cinematic.ts asks it every frame whether it has a say in how the learner and the camera are.
import { drawList } from "../cast/coarse";
import { PACE } from "../pace";
import * as THREE from "three";
import { SEA_LEVEL } from "../../water";
import type { Hero } from "../hero";
import type { Tier } from "../materials";
import type { Field } from "../person";
import type { Follow } from "../play";
import { FLOATS, seaY } from "../town/standing";
import { LEVEL, makeSurfWater, profileFor, type SurfWater } from "../surf/water";
import { makeSpray, type Spray } from "../surf/spray";
import { Afloat } from "./afloat";
import { Boats, SEATS, type Boat } from "./boats";
import { makeSeafarer, type Seafarer } from "./crew";
import { bedY, DEEP, MURK, Under } from "./under";
import { FAR_OFF, glance } from "../glance";
import { Wet, soak } from "./wet";
export { soak };

/** What the game knows of the bay. */
export interface BayRide { id: string; kind: string; mesh: THREE.Object3D; m: { x: number; z: number; heading: number; speed: number; steer: number }; townBoat?: { tint: string; beached?: boolean }; beach?: unknown }
export interface Bay { rides: readonly BayRide[]; ride: BayRide | null; step: { phase: string; t: number }; /** 0 to 1: swimming, diving */ swim: number; dive: number }
const floorOf = (surf: number, deep: number) => surf - deep, V3 = THREE.Vector3, clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), near = (a: number, b: number, dt: number, k: number) => a + (b - a) * (1 - Math.exp(-dt * k)), mix = (a: number, b: number, k: number) => a + (b - a) * k, ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, HOP = 0.55;
/** From here on towards the sea the finer sheet takes over (and back again a little further up the beach: no to and fro). */
const ON = -36, OFF = -28;

/** The bay's boats, there from the start: they lie in view of the whole beach. */
export class Fleet {
  readonly boats: Boats; private by = new Map<string, Boat>(); private rides = new Map<string, Afloat>();
  constructor(tier: Tier, private ground: (x: number, z: number) => number) { this.boats = new Boats(tier); }
  of(r: BayRide): Boat { let b = this.by.get(r.id); if (!b) this.by.set(r.id, (b = this.boats.add(r.townBoat ? "lancha" : "motor", r.townBoat?.tint ?? (r.id === "muelle" ? "#e39a1c" : "#c2246c")))); return b; }
  /** every boat where the game has it, on this sea; `now`: the clock of the town's own sea */
  update(rides: readonly BayRide[], eye: THREE.Vector3, water: SurfWater | null, now = performance.now() / 1000) { const near4: { d: number; r: BayRide; b: Boat }[] = [], sea = { at: (x: number, z: number) => ({ y: seaY(x, z, now) }) }; for (const r of rides) { if (r.kind !== "boat") continue; const b = this.of(r), p = r.mesh.position, g = b.group; let y: number; if (r.beach || (r.townBoat?.beached && p.z > -72.5)) y = this.ground(p.x, p.z) + 0.31; else { let q = this.rides.get(r.id); if (!q) this.rides.set(r.id, (q = new Afloat(this.rides.size * 2.4 + 0.7, b.model === "lancha"))); const o = r.mesh.rotation; q.step(performance.now() / 1000, p.x, p.z, o.y, r.m.speed, b.half, b.wide, LEVEL, water && (p.x - eye.x) ** 2 + (p.z - eye.z) ** 2 < 3000 ? water : sea, o); g.position.set(p.x, q.y - b.line, p.z); near4.push({ d: (p.x - eye.x) ** 2 + (p.z - eye.z) ** 2, r, b }); g.rotation.set(q.pitch, o.y, q.roll, "YXZ"); b.motor.rotation.y = r.m.steer * 0.5; continue; } g.position.set(p.x, y, p.z); g.rotation.copy(r.mesh.rotation as THREE.Euler); b.motor.rotation.y = r.m.steer * 0.5; }
    // (the water knows the nearest four: town/standing.ts; whoever steers one asks for it alone)
    if (rides.length > 1) { near4.sort((a, b) => a.d - b.d); for (let i = 0; i < 4; i++) { const q = near4[i], A = FLOATS.uFloat.value[i], B = FLOATS.uFloatB.value[i]; if (!q) { B.w = 0; continue; } const g = q.b.group; A.set(g.position.x, g.position.z, Math.sin(g.rotation.y), Math.cos(g.rotation.y)); B.set(q.b.half * 0.97, q.b.wide * 0.9, q.b.model === "motor" ? 0.55 : 0.62, Math.max(0, 1 - Math.abs(q.r.m.speed) / 1.5)); FLOATS.uFloatC.value[i].copy(this.tint(q.r)); } }
    this.boats.update(eye); }
  private tints = new Map<string, THREE.Vector3>();
  private tint(r: BayRide) { let v = this.tints.get(r.id); if (!v) { const c = new THREE.Color(r.townBoat?.tint ?? (r.id === "muelle" ? "#e39a1c" : "#c2246c")); this.tints.set(r.id, (v = new THREE.Vector3(c.r, c.g, c.b).multiplyScalar(0.8))); } return v; }
}

/** The shore that is there now, for the run out on the open sea (run.ts). */
export const HERE: { shore: Shore | null } = { shore: null };
/** A boat as somebody else moves it: where it is on the sheet, how it lies and goes. */
export interface Sailing { ride: BayRide; x: number; z: number; rotation: THREE.Euler; heading: number; speed: number; steer: number; /** what else lies in the water near it (x, z) */ floats?: THREE.Vector3[] }
export interface ShoreHost { renderer: THREE.WebGLRenderer; scene: THREE.Scene; tier: Tier; group: THREE.Group; hero: Hero; /** the learner's clothes know about the water already */ wet?: Wet; fleet: Fleet; sea: THREE.Object3D | null; /** the light round people */ field?: Field; ground(x: number, z: number): number }
/** What takes longest of the bay, beforehand and by itself. */
export async function ready(tier: Tier) { profileFor(tier); await new Promise((ok) => setTimeout(ok, 0)); }
export class Shore {
  readonly water: SurfWater; private spray: Spray; private who: Seafarer; private under: Under; private cube: THREE.WebGLCubeRenderTarget; private looked = false; on = false; /** the camera is under the water now */ below = false; /** they are in or on the water: the learner and the camera are this one's */ busy = false;
  private fog: THREE.FogExp2; private air: { color: THREE.Color; density: number }; private was = new V3(1e6, 0, 0); private lastV = 0; private lastH = 0; private lastY = 0; private side = 0; private ahead = 0; private bend = 0; private aboard = 0; private a = new V3(); private b = new V3(); private c = new V3(); private at = new V3(); private look = new V3(); private camP = new V3(); private ready = false; private acc = 0; private breath = 1; private step = 0; private wasSwim = 0; private dive = 0; private down = 0; private wasFoot = -1; private wasMouth = 0; private since = 0; private hidden: THREE.Object3D[] = []; private afar: THREE.Object3D[] = []; private bob = 0; private fov = 52;
  private wet: Wet; private helm = { frame: new THREE.Object3D(), seat: new V3(), floor: 0, grip: new V3(), along: new V3(), rail: new V3(), steer: 0, side: 0, ahead: 0, bump: 0, speed: 0 };
  constructor(readonly T: ShoreHost) {
    HERE.shore = this;
    const pc = T.tier === "pc"; this.fog = T.scene.fog as THREE.FogExp2; this.air = { color: this.fog.color.clone(), density: this.fog.density }; this.cube = new THREE.WebGLCubeRenderTarget(pc ? 512 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.water = makeSurfWater(T.renderer, T.tier, { value: this.cube.texture }, this.fog); this.water.free = true; this.spray = makeSpray(T.tier, this.water); this.who = makeSeafarer(T.hero); T.group.traverse((o) => { if (o.name === "real-seafloor" || o.name === "real-deep") this.hidden.push(o); if (o.name === "real-offing" || o.name === "real-far") this.afar.push(o); /* (sails, the ferry, the far coast: they would shine through the water) */ }); this.wet = T.wet ?? new Wet(T.hero.root, [], this.water.uniforms.uSunC.value as THREE.Vector3); this.wet.floor(this.hidden); this.under = new Under(T.tier, this.water.uniforms.tFoam as { value: THREE.Texture }, this.water.uniforms.uT as { value: number }); this.water.shade(T.hero.own.uniforms as unknown as Record<string, THREE.IUniform>);
    this.water.mesh.visible = this.spray.group.visible = false; T.group.add(this.water.mesh, this.spray.group, this.under.group); 
  }
  private see() { this.looked = true; const { renderer: r, scene } = this.T, c = new THREE.CubeCamera(0.3, 700, this.cube), tone = r.toneMapping, t = r.getRenderTarget(), hid = [this.water.mesh, this.spray.group, this.T.hero.root, ...(this.T.sea ? [this.T.sea] : [])].map((o) => [o, o.visible] as const); c.position.set(3, 1.4, -86); r.toneMapping = THREE.NoToneMapping; for (const [o] of hid) o.visible = false; scene.add(c); if (this.T.tier === "pc") c.update(r, scene); else glance(r, scene, c, FAR_OFF, 1); /* (a phone would need every shader of the town once more for this one picture: it stood still for seconds) */ scene.remove(c); for (const [o, v] of hid) o.visible = v; r.toneMapping = tone; r.setRenderTarget(t); }
  /** what comes into sight only when one is at the water */ get parts(): THREE.Object3D[] { return [this.water.mesh, this.spray.group, this.under.group]; }
  show(on: boolean) { if (on && !this.looked) this.see(); this.on = on; this.water.mesh.visible = this.spray.group.visible = on; this.wet.deep(on); if (this.T.sea) this.T.sea.visible = !on; if (!on) this.surface(); }
  private surface() { if (!this.below) return; this.below = false; this.under.group.visible = false; for (const o of [...this.hidden, ...this.afar]) o.visible = true; this.fog.color.copy(this.air.color); this.fog.density = this.air.density; this.water.uniforms.fogDensity.value = this.air.density; }
  /** the learner goes elsewhere: nothing of theirs stays with this one */
  rest() { if (this.busy) this.who.leave(); this.busy = false; this.wasSwim = 0; this.aboard = 0; this.ready = false; this.surface(); }

  /** Before the learner is posed. `v`: where the game has them (its own height), `ground`: the height of what they stand on here, `heading`, `speed`, `turn` as for hero.update. True: they are posed and `place` is where the camera has to look for them. */
  move(dt: number, B: Bay, v: THREE.Vector3, floor: number, heading: number, speed: number, turn: number, fresh: boolean, cam: THREE.PerspectiveCamera, h: number): boolean {
    const hero = this.T.hero, z = v.z; this.wet.dry(dt); if (this.on ? z > OFF && !B.ride : z < ON) this.show(!this.on); if (!this.on) { if (this.busy) this.rest(); return false; }
    const W = this.water; W.lane = W.rider = v.x; W.splats.length = 0; W.boards.length = 0; W.hull = null; this.acc += dt; const surf = W.at(v.x, v.z).y, deep = surf - floor;
    const ride = B.ride?.kind === "boat" ? B.ride : null, was = this.busy; this.dive = near(this.dive, B.dive > 0.35 ? 1 : 0, dt, 3.5); if (!was) this.since = 0; if (fresh) { this.ready = false; this.was.copy(v); this.lastV = ride?.m.speed ?? 0; this.lastH = ride?.m.heading ?? heading; }
    if (ride && z < -76 && !this.sent) { this.sent = true; void import("./run").then((m) => m.readyRun(this.T.renderer)); /* (the open sea may come next) */ }
    if (ride) this.sail(dt, ride, B.step, v, heading, cam, h);
    else if (B.swim > 0.001) this.swim(dt, B, v, floor, surf, heading, speed, turn, cam, h);
    else { if (was) { this.who.leave(); } this.busy = false; this.aboard = 0; this.wet.off(this.water); this.wet.foot(floor); hero.root.position.set(v.x, floor, v.z); if (deep > 0.03) this.wade(dt, deep, surf, speed, v); else this.who.wade(0); }
    this.busy = !!ride || B.swim > 0.001; this.wasSwim = B.swim; this.a.set(v.x, 0, Math.min(v.z, -76)); W.update(dt, this.a); this.was.copy(v); return this.busy;
  }
  /** the snorkel tour (tour.ts): nobody of ours is in the water, only the camera; `v`: where it is */
  drift(dt: number, v: THREE.Vector3) { if (this.busy) this.rest(); this.wet.off(this.water); if (!this.on) this.show(true); const W = this.water; W.lane = W.rider = v.x; W.splats.length = 0; W.boards.length = 0; W.hull = null; this.a.set(v.x, 0, Math.min(v.z, -76)); W.update(dt, this.a); this.was.copy(v); }
  /** how much higher this sea lies than the game's own */ readonly higher = LEVEL - SEA_LEVEL;
  /** the world under the water */ get bed() { return this.under; }
  /** somebody drives a car along the beach or into the sea (drive/): the sea goes on by itself; `churn`: where the wheels turn it to foam */
  pass(dt: number, v: THREE.Vector3, churn: readonly { x: number; z: number; r: number; k: number }[]) { if (this.busy) this.rest(); this.wet.dry(dt); if (this.on ? v.z > OFF : v.z < ON) this.show(!this.on); if (!this.on) return; const W = this.water; W.lane = W.rider = v.x; W.splats.length = 0; W.splats.push(...churn); W.boards.length = 0; W.hull = null; this.a.set(v.x, 0, Math.min(v.z, -76)); W.update(dt, this.a); this.was.copy(v); }
  /** after the hero has been posed on foot: feet and shins in the water leave rings and throw drops */
  private wade(dt: number, deep: number, surf: number, speed: number, v: THREE.Vector3) {
    this.who.wade(deep); this.wet.stand(floorOf(surf, deep), surf, deep); const hero = this.T.hero, W = this.water, go = ss(0.2, 1.6, speed), f = [Math.sin(hero.root.rotation.y), Math.cos(hero.root.rotation.y)]; W.splats.push({ x: v.x - f[0] * 0.12, z: v.z - f[1] * 0.12, r: 0.26 + 0.06 * go, k: 0.10 + 0.26 * go });
    if (hero.step && deep > 0.04) { this.step ^= 1; const s = this.step ? 0.1 : -0.1; this.a.set(v.x + f[1] * s + f[0] * 0.28, surf, v.z - f[0] * s + f[1] * 0.28); this.b.set(f[0] * speed * 0.7, 0.9 + 0.75 * speed * Math.min(1, deep * 2.5), f[1] * speed * 0.7); this.spray.burst(this.a, this.b, 34 + 50 * Math.min(1, speed / 3), { spread: 0.55, size: 0.0075, life: 0.42, mist: 0.06, box: 0.12 }); this.spray.burst(this.a, this.b.multiplyScalar(0.6), 4, { spread: 0.5, size: 0.05, life: 0.35, mist: 0.7, box: 0.1 }); W.splats.push({ x: this.a.x, z: this.a.z, r: 0.26, k: 0.34 }); } void dt;
  }
  private swim(dt: number, B: Bay, v: THREE.Vector3, floor: number, surf: number, heading: number, speed: number, turn: number, cam: THREE.PerspectiveCamera, h: number) {
    const hero = this.T.hero, W = this.water, k = B.swim, wasDown = this.down; this.lastY = v.y; this.bob = near(this.bob, surf, dt, 9); const y = this.ready ? this.bob : (this.bob = surf); this.ready = true; const depth = (this.down = this.ready && this.busy ? near(this.down, 1.9 * B.dive * B.dive * (3 - 2 * B.dive), dt, 2.6) : 0); /* (they go down as a body does: a moment after the game) */ hero.root.position.set(v.x, floor + (y - floor) * k, v.z); hero.root.rotation.set(0, heading, 0); hero.root.updateMatrixWorld(true); this.who.swim(dt, k, { v: speed, turn, water: surf, dive: B.dive, sink: dt > 0 ? clamp((depth - wasDown) / dt, -1.6, 1.6) : 0, deep: depth, bed: surf - floor }, cam, h); this.wet.swim(this.water, v.x, v.z, surf, k * (1 - ss(0.3, 0.9, B.dive)), this.below);
    const fx = Math.sin(heading), fz = Math.cos(heading), dry = 1 - ss(0.15, 0.6, B.dive), go = ss(0.3, 1.6, speed), fast = ss(2.8, 3.4, speed); if (dry > 0.05) {
      W.splats.push({ x: v.x + fx * 0.15, z: v.z + fz * 0.15, r: 0.34, k: (0.05 + 0.05 * go) * dry }); for (const s of [0, 1] as const) { const q = this.who.hands[s]; if (Math.abs(q.y - surf) < 0.16) W.splats.push({ x: q.x, z: q.z, r: 0.15, k: (0.08 + 0.10 * go + 0.10 * fast) * dry }); } const F = this.a.addVectors(this.who.feet[0], this.who.feet[1]).multiplyScalar(0.5); if (go > 0.2) W.splats.push({ x: F.x, z: F.z, r: 0.22 + 0.06 * fast, k: (0.08 + 0.26 * fast) * go * dry });
      if (this.who.stroke >= 0) { const q = this.who.stroke === 2 ? this.b.copy(this.who.chest).addScaledVector(this.c.set(fx, 0, fz), 0.45) : this.b.copy(this.who.hands[this.who.stroke as 0 | 1]); q.y = surf; this.spray.burst(q, this.c.set(fx * speed * 0.35, 1.0 + 0.9 * fast, fz * speed * 0.35), 30 + 60 * fast, { spread: 0.6, size: 0.0075, life: 0.45, mist: 0.08, box: 0.16 }); if (fast > 0.5) this.spray.burst(q, this.c.multiplyScalar(0.6), 4, { spread: 0.5, size: 0.05, life: 0.36, mist: 0.7, box: 0.12 }); }
      if (fast > 0.2 && this.acc > 0.05) { F.y = surf; this.spray.burst(F, this.c.set(-fx * 0.4, 1.7, -fz * 0.4), 14 * fast, { spread: 0.7, size: 0.008, life: 0.4, mist: 0.1, box: 0.16 }); this.spray.burst(F, this.c.multiplyScalar(0.55), 1.6 * fast, { spread: 0.5, size: 0.06, life: 0.34, mist: 0.75, box: 0.16 }); }
      if (this.wasSwim < 0.02 && !this.busy) { this.b.set(v.x, surf, v.z); this.spray.burst(this.b, this.c.set(fx * 0.6, 1.5, fz * 0.6), 110, { spread: 0.7, size: 0.011, life: 0.5, box: 0.3 }); W.splats.push({ x: v.x, z: v.z, r: 0.55, k: 0.26 }); }
    }
    // (legs that go under after a dive, a head that comes up: the water closes and opens)
    { const f = this.who.feet[0].y - surf, m = this.who.mouth.y - surf, now = this.ready && this.wasSwim > 0.5; if (now && this.wasFoot > 0.05 && f <= 0.05) { this.b.copy(this.who.feet[0]).setY(surf); this.spray.burst(this.b, this.c.set(0, 1.5, 0), 70, { spread: 0.5, size: 0.010, life: 0.5, mist: 0.1, box: 0.16 }); W.splats.push({ x: this.b.x, z: this.b.z, r: 0.45, k: 0.3 }); } if (now && B.dive > 0.02 && this.wasMouth < -0.08 && m >= -0.08) { this.b.copy(hero.head).setY(surf); this.spray.burst(this.b, this.c.set(0, 1.0, 0), 60, { spread: 0.8, size: 0.009, life: 0.45, mist: 0.1, box: 0.18 }); W.splats.push({ x: this.b.x, z: this.b.z, r: 0.5, k: 0.26 }); } this.wasFoot = f; this.wasMouth = m; }
    if (this.acc > 0.05) this.acc = 0; if (B.dive > 0.6 && (this.breath -= dt) < 0) { this.breath = 0.5 + Math.random() * 1.3; this.under.breathe(this.who.mouth, 5 + Math.floor(Math.random() * 9), W.uniforms.uT.value as number); } this.at.set(v.x, y - depth + 0.12, v.z);
  }
  private sail(dt: number, r: BayRide, st: Bay["step"], v: THREE.Vector3, heading: number, cam: THREE.PerspectiveCamera, h: number) {
    this.wet.off(this.water);
    const W = this.water, b = this.T.fleet.of(r), m = r.m, H = this.helm, S = SEATS[b.model], hero = this.T.hero, sp = Math.abs(m.speed), i = 1 / Math.max(dt, 1e-3); let dh = m.heading - this.lastH; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); const yr = dt > 0 ? clamp(dh * i, -2, 2) : 0; this.side = near(this.side, yr * m.speed, dt, 6); this.ahead = near(this.ahead, dt > 0 ? clamp((m.speed - this.lastV) * i, -9, 9) : 0, dt, 5); this.bend = near(this.bend, sp > 1.5 ? clamp(yr / m.speed, -0.2, 0.2) : 0, dt, 3); this.lastH = m.heading; this.lastV = m.speed;
    this.T.fleet.update([r], v, W); const g = b.group; g.updateMatrixWorld(true); const bump = this.ready && dt > 0 ? (g.position.y - this.lastY) * i : 0; this.lastY = g.position.y; this.ready = true; b.prop.rotation.z += dt * (6 + sp * 9) * (m.speed < -0.1 ? -1 : 1);
    const u = st.phase === "in" ? clamp(st.t / HOP, 0, 1) : st.phase === "out" ? 1 - clamp(st.t / HOP, 0, 1) : 1; this.aboard = u; H.frame = g; H.seat.set(...S.seat); H.floor = S.floor; b.grip(H.grip, H.along); H.rail.set(S.seat[0] - 0.13, S.seat[1] + 0.17, S.seat[2] + 0.44); H.steer = m.steer; H.side = this.side; H.ahead = this.ahead; H.bump = bump; H.speed = sp; if (u < 1) { hero.root.position.set(v.x, v.y + 0.1, v.z); hero.root.rotation.set(0, heading, 0); hero.root.updateMatrixWorld(true); } this.who.helm(dt, u, H, cam, h);
    // ---- what the boat does to the water
    const k = ss(0.4, 7, sp), fx = Math.sin(m.heading), fz = Math.cos(m.heading), afloat = !r.beach && g.position.z < -70.5; if (afloat) { W.hull = { x: g.position.x, z: g.position.z, yaw: m.heading, v: sp, half: b.half, wide: b.wide, bend: this.bend }; W.boards.push({ x: g.position.x, z: g.position.z, yaw: m.heading, len: b.half * 2 * 0.96, wid: b.wide * 2 * 1.02, k: 0.16 + 0.95 * k, lean: clamp(-this.side * 0.12, -1, 1) }); const place = (x: number, z: number, o: THREE.Vector3) => o.set(x, 0, z).applyMatrix4(g.matrixWorld); if (sp > 0.5) { /* (the screw throws the water up in heaps, now to one side, now to the other: white and green in turn, not one strip) */ { const T = this.acc, beat = 0.60 + 0.24 * Math.sin(T * 13.1) * Math.sin(T * 4.7 + 1) + 0.16 * Math.sin(T * 21.7 + 2); place(b.wide * 0.34 * Math.sin(T * 7.3) * Math.sin(T * 2.9 + 0.6), -b.half - 0.35, this.a); W.splats.push({ x: this.a.x, z: this.a.z, r: (0.46 + 0.32 * k) * (0.85 + 0.25 * beat), k: (0.45 + 0.55 * k) * beat }); } for (const s of [1, -1]) { place(s * b.wide * 0.9, b.half * 0.22, this.b); W.splats.push({ x: this.b.x, z: this.b.z, r: 0.34, k: 0.8 * k * clamp(1 - s * this.side * 0.12, 0.3, 1.3) }); } }
      // spray from the shoulders of the bow and the propeller's wash
      if (sp > 2 && dt > 0) { for (const s of [1, -1]) { const out = k * clamp(1 - s * this.side * 0.16, 0.25, 1.8) * (1 + clamp(-bump, 0, 1.5) * 1.4); place(s * b.wide * 0.8, b.half * (0.30 + 0.18 * Math.random()), this.b); this.b.y = W.at(this.b.x, this.b.z).y + 0.04; this.c.set(fx * sp * 0.42 + fz * s * (1.2 + 2.0 * k), 0.7 + 1.5 * out, fz * sp * 0.42 - fx * s * (1.2 + 2.0 * k)); this.spray.burst(this.b, this.c, 34 * out, { spread: 0.24, size: 0.010, life: 0.55, mist: 0.08, box: 0.2 }); this.spray.burst(this.b, this.c.multiplyScalar(0.8), 1.5 * out, { spread: 0.45, size: 0.055, life: 0.5, mist: 0.75, box: 0.25 }); } place(0, -b.half - 0.3, this.b); this.b.y = W.at(this.b.x, this.b.z).y; this.spray.burst(this.b, this.c.set(fx * sp * 0.25, 1.1 + 0.8 * k, fz * sp * 0.25), 7 * k, { spread: 0.5, size: 0.011, life: 0.5, mist: 0.1, box: 0.25 }); this.spray.burst(this.b, this.c.multiplyScalar(0.7), 1.6 * k, { spread: 0.4, size: 0.12, life: 0.5, mist: 0.8, box: 0.3 }); } }
    this.at.copy(g.position).setY(g.position.y + b.line + 0.55);
  }
  /** The camera for whoever is in or on the water. */
  film(dt: number, cam: THREE.PerspectiveCamera, follow: Follow, rig: { yaw: number; pitch: number }, lean: number, aspect: number, free: (a: THREE.Vector3, b: THREE.Vector3) => number, heading: number, fresh: boolean) {
    const tall = aspect < 0.9, W = this.water; follow.yaw = rig.yaw; follow.pitch = clamp(0.12 + (rig.pitch - lean) * 0.9, -0.35, 0.95);
    if (this.aboard > 0) { const yaw = rig.yaw, pt = clamp(0.17 + (rig.pitch - 0.47) * 0.85, 0.03, 1), sp = this.helm.speed, d = (tall ? 9.2 : 6.6) + 0.10 * sp, a = this.a.copy(this.at).addScaledVector(this.b.set(Math.sin(yaw), 0, Math.cos(yaw)), 0.6); a.y += 0.35; this.c.set(a.x - Math.sin(yaw) * Math.cos(pt) * d, a.y + Math.sin(pt) * d, a.z - Math.cos(yaw) * Math.cos(pt) * d); const f = clamp(free(a, this.c), 0.35, 1); this.c.lerpVectors(a, this.c, f); if (fresh) { this.camP.copy(this.c); this.look.copy(a); this.fov = tall ? 60 : 50; } else if (this.aboard < 0.02) this.camP.copy(cam.position); const w = this.aboard < 1 ? 3 : 9; this.camP.x = near(this.camP.x, this.c.x, dt, w * 1.4); this.camP.z = near(this.camP.z, this.c.z, dt, w * 1.4); this.camP.y = near(this.camP.y, this.c.y, dt, 3.2); this.look.x = near(this.look.x, a.x + Math.sin(yaw) * 3, dt, w * 1.6); this.look.z = near(this.look.z, a.z + Math.cos(yaw) * 3, dt, w * 1.6); this.look.y = near(this.look.y, a.y - (tall ? 0.35 : 0.1), dt, 5); this.fov = near(this.fov, (tall ? 60 : 50) + sp * 0.75, dt, 2.5); const t = W.uniforms.uT.value as number, sh = 0.0022 * sp; cam.position.copy(this.camP); cam.position.x += sh * Math.sin(t * 13.1); cam.position.y = Math.max(this.camP.y + sh * Math.sin(t * 17.3 + 1), W.at(this.camP.x, this.camP.z).y + 0.4); cam.lookAt(this.look); cam.fov = this.fov; cam.aspect = aspect; follow.snap(); this.since = 0; /* (whoever leaves the boat is filmed from here on, not from where they went aboard) */ }
    else {
      // (near and low behind whoever swims, high enough to see them through the water; with them under it)
      const yaw = rig.yaw, dive = this.dive, w = W.at(this.at.x, this.at.z).y, pt = clamp(mix(0.13, 0.24, dive) + (rig.pitch - 0.47) * 0.85, mix(0.05, -0.5, dive), 1.1), d = mix(tall ? 4.2 : 3.2, tall ? 4.3 : 3.5, dive), a = this.a.copy(this.at).addScaledVector(this.b.set(Math.sin(yaw), 0, Math.cos(yaw)), 0.25); a.y += mix(0.12, 0.1, dive); this.c.set(a.x - Math.sin(yaw) * Math.cos(pt) * d, a.y + Math.sin(pt) * d, a.z - Math.cos(yaw) * Math.cos(pt) * d); this.c.lerpVectors(a, this.c, clamp(free(a, this.c), 0.35, 1)); const over = Math.max(w, W.at(this.c.x, this.c.z).y, W.at(this.c.x + Math.sin(yaw) * 0.5, this.c.z + Math.cos(yaw) * 0.5).y); /* (low, but never half in: a hand above whatever wave is there) */ if (dive < 0.5) this.c.y = Math.max(this.c.y, over + 0.24); else this.c.y = clamp(this.c.y, bedY(this.c.x, this.c.z) + 0.35, w - 0.35);
      if (fresh) { this.camP.copy(this.c); this.look.copy(a); this.fov = tall ? 60 : 50; } else if (this.since === 0) { this.camP.copy(cam.position); cam.getWorldDirection(this.b); this.look.copy(cam.position).addScaledVector(this.b, d); this.fov = cam.fov; } this.since += dt; const q = 2.2 + 6 * ss(0, 1.2, this.since); this.camP.x = near(this.camP.x, this.c.x, dt, q); this.camP.z = near(this.camP.z, this.c.z, dt, q); this.camP.y = near(this.camP.y, this.c.y, dt, Math.min(q, 4)); this.look.x = near(this.look.x, a.x, dt, q * 1.3); this.look.z = near(this.look.z, a.z, dt, q * 1.3); this.look.y = near(this.look.y, a.y + (tall ? 0 : 0.22) * (1 - dive), dt, Math.min(q, 5)); this.fov = near(this.fov, tall ? 60 : 50, dt, 3); cam.position.copy(this.camP); if (dive < 0.5 && !this.below) cam.position.y = Math.max(cam.position.y, W.at(cam.position.x, cam.position.z).y + 0.17); cam.lookAt(this.look); cam.fov = this.fov; cam.aspect = aspect; follow.snap();
    }
  }
  // ---- lent to the run on the open sea: the sheet, the spray, the boat and the learner go over into its scene and come back
  private home: [THREE.Object3D, THREE.Object3D | null][] | null = null; private proxy = new THREE.Object3D();
  /** where the camera was, seen from the boat (for the way over into the run's own) */
  get last() { return { at: this.camP, look: this.look, fov: this.fov }; }
  lend(to: THREE.Object3D, ride: BayRide) { if (this.home) return; if (!this.on) this.show(true); this.surface(); this.water.mesh.visible = true; if (this.few) drawList(this.water.mesh.geometry, (this.few = 0)); const all = [this.water.mesh, this.spray.group, this.T.fleet.of(ride).group, this.T.hero.root]; this.home = all.map((o) => [o, o.parent]); to.add(...all); this.T.hero.root.visible = true; this.fresh = true; }
  /** the run's own things are gone: the next way out makes them again */
  again() { this.sent = false; }
  private fresh = false; private sent = false;
  giveBack() { if (!this.home) return; for (const [o, p] of this.home) p?.add(o); this.home = null; this.looked = false; this.water.roll = null; (this.water.uniforms.uO.value as THREE.Vector2).set(0, 0); this.spray.uniforms.uAway.value.set(0, 0); this.water.hull = null; this.rest(); this.water.reset(); this.see(); }
  /** One moment of the run. `away`: what to add to a place on the sheet to get the place in the world. */
  out(dt: number, s: Sailing, away: THREE.Vector2, cam: THREE.PerspectiveCamera, h: number) {
    const W = this.water; (W.uniforms.uO.value as THREE.Vector2).copy(away); this.spray.uniforms.uAway.value.copy(away); W.lane = W.rider = s.x; W.splats.length = 0; W.boards.length = 0; W.hull = null; this.acc += dt; const p = this.proxy; p.position.set(s.x, 0, s.z); p.rotation.copy(s.rotation); if (this.fresh) { this.fresh = this.ready = false; this.lastV = s.speed; this.lastH = s.heading; }
    const ride: BayRide = { id: s.ride.id, kind: "boat", mesh: p, townBoat: s.ride.townBoat && { tint: s.ride.townBoat.tint }, m: { x: s.x, z: s.z, heading: s.heading, speed: s.speed, steer: s.steer } }; this.busy = true; this.sail(dt, ride, { phase: "on", t: 9 }, p.position, s.heading, cam, h); for (const b of s.floats ?? []) if (W.splats.length < 6) W.splats.push({ x: b.x, z: b.z, r: 1.75, k: 0.8 }); W.update(dt, this.a.set(s.x, 0, s.z)); return this.T.fleet.of(s.ride);
  }
  /** what they swim in goes into this water, too (hero-swim.ts) */
  soak(parts: readonly THREE.Mesh[]) { for (const o of parts) this.wet.take(o.material as THREE.Material); }
  drops(dt: number, cam: THREE.PerspectiveCamera, h: number) { this.spray.update(dt, cam, h, 0); }
  get light() { return { water: this.water.uniforms, spray: this.spray.uniforms, cube: this.cube }; }

  /** the learner stands or swims in the hotel's pool (pool/): `deep` m of its water, up to `surf`; 0: out of it */
  bathe(dt: number, surf: number, deep: number, veil?: number) { if (deep > 0) { this.wet.dry(dt); this.wet.stand(surf - deep, surf, deep, veil); } else this.wet.off(this.water); }

  /** After the camera has its place, before the picture: spray, and the world under water. */
  /** The sheet is the largest shape of all: not drawn when one looks inland, and with fewer points from some way off. */
  private seen(cam: THREE.PerspectiveCamera) {
    const e = cam.matrixWorld.elements, off = cam.position.z + 72, up = Math.tan((cam.fov * Math.PI) / 360), side = up * cam.aspect, sees = off < 12 || -e[10] - Math.abs(e[2]) * side - Math.abs(e[6]) * up < 0.02;
    this.water.mesh.visible = sees; const k = off > (this.few ? 24 : 26) * PACE.reach ? 1 : 0; if (k !== this.few) drawList(this.water.mesh.geometry, (this.few = k));
  }
  private few = 0;
  frame(dt: number, cam: THREE.PerspectiveCamera, h: number, me: THREE.Vector3, diving: number) {
    if (!this.on) return; if (!this.home) this.seen(cam); this.spray.update(dt, cam, h, 0); const y = this.water.at(cam.position.x, cam.position.z).y, low = diving > 0.05 && cam.position.y < y - 0.02; if (!low) { this.surface(); return; }
    if (!this.below) { this.below = true; this.under.group.visible = true; for (const o of [...this.hidden, ...this.afar]) o.visible = false; this.fog.color.copy(DEEP); this.fog.density = MURK; this.water.uniforms.fogDensity.value = MURK; } this.under.update(dt, this.a.set(me.x, 0, me.z), cam.position, h / (2 * Math.tan((cam.fov * Math.PI) / 360)));
  }
  dispose() { if (this.sent) void import("./run").then((m) => m.endRun(this)); if (HERE.shore === this) HERE.shore = null; this.home = null; this.surface(); this.who.leave(); this.wet.dispose(); this.water.dispose(); this.spray.dispose(); this.under.dispose(); this.cube.dispose(); this.water.mesh.removeFromParent(); this.spray.group.removeFromParent(); }
}
