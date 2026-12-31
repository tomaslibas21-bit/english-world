// Driving in the realistic town, and all the game's cars and passers-by in it. The game drives, bumps, startles and talks as
// ever; this only draws it: the cars at their places on this town's ground (fleet.ts), who sits in them (cars/riders.ts,
// owners.ts, crowd.ts, guest.ts), who walks about (walkers.ts), what the wheels do to the world (effects.ts) and the camera behind
// the car (chase.ts) or, in the taxi's talks, in it (talk.ts). cinematic.ts calls it:
//
//   const drive = new Drive(…);                 drive.cars() fetches the cars (else the first picture out of doors does); drive.folk(f, r) once the townspeople and riders are there (about.ts)
//   drive.begin(dt, cam, at, fresh)             every picture out of doors, first of all: all cars take their places
//   drive.on                                    the learner is in one: then drive.seat (instead of hero.update) and drive.shot (the camera)
//   drive.end(dt, cam)                          after the camera has its place
import * as THREE from "three";
import { HOPS } from "../../rides/Rides";
import { reducedMotion } from "../../quality";
import { poolAt, waterY } from "../../water";
import type { Crowd } from "../cars/crowd";
import type { FullGarage } from "../cars/garage";
import { makeOwners, type Owners } from "../cars/owners";
import { INTO, OVER, makeDriver, type Driver } from "../cars/riders";
import { SEE } from "../see";
import type { Feet } from "../feet";
import { canStepOut, withBikes } from "./landing";
import { bendGap, streetPose } from "./traffic";
import type { Folk } from "../folk";
import type { Hero } from "../hero";
import type { Ground } from "../play";
import type { Rigo } from "../rigo";
import type { Stage } from "../stage";
import { Chase, clearOf, overCars, type Box } from "./chase";
import { rememberChase } from "./crest";
import { Effects } from "./effects";
import { Fleet, type Live } from "./fleet";
import { ridden, type DriveSource, type Ride } from "./game";
import { LiftFilm } from "./lift";
import { ground } from "./stance";
import { TaxiTalk } from "./talk";
import { Marks } from "./marks";
import { Walkers, type Danger } from "./walkers";

export { parkedCars } from "./fleet";
const v = new THREE.Vector3(), ahead = new THREE.Vector3(), q0 = new THREE.Quaternion(), SEA = -0.125, ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** how high this town's sea stands at a place just now (the same waves as in town/water.ts) */
export function seaY(x: number, z: number, t: number): number { const f = ss(-71, -84, z), w = Math.sin(z * 0.62 - t * 1.36 + Math.sin(x * 0.045) * 1.6 + Math.sin(x * 0.013 + 2) * 2); return SEA + 0.045 * Math.sin(t * 0.55 + x * 0.021) + 0.075 * w * ss(-70.5, -76, z) + 0.05 * Math.sin(x * 0.31 + z * 0.23 + t * 1.1) * f; }

// Include the awnings of the three street carts (town/props.ts) when looking past them.
const CARTS: Box[] = [[33.5, -17.3], [-34, -14.7], [-14, -63.6]].map(([x, z]) => ({ x, z, hw: 0.96, hl: 0.65, h: 0, top: 2.45 }));

export class Drive {
  fleet: Fleet | null = null; effects: Effects | null = null; /** Don Rigo's lift at the edge of town */ readonly lift: LiftFilm; readonly chase = new Chase(); talk: TaxiTalk | null = null; readonly marks: Marks; /** where the fine shadows are wanted: ahead of the car */ ahead: THREE.Vector3 | undefined; private driver: Driver; private walkers: Walkers | null = null; private owners: Owners | null = null; private crowd: Crowd | null = null; private f: Folk | null = null; private gone = false; private inside = false; private ride: Ride | null = null; private casts = new THREE.Group(); private mid = new THREE.Vector3();
  /** where the wheels turn the sea to foam just now (sea/shore.ts) */ readonly churn: { x: number; z: number; r: number; k: number }[] = []; private sea: { at(x: number, z: number): { y: number } } | null = null;
  /** a place to look from and to, for a script's pictures */ from: number[] | null = null;
  private last = { p: new THREE.Vector3(), q: new THREE.Quaternion(), fov: 50, on: false, me: new THREE.Vector3(), k: 0, from: new THREE.Vector3(), aim: new THREE.Vector3(), fq: new THREE.Quaternion(), ff: 50 }; private hit: unknown = null; private shake = false; /** a talk in the car is filmed just now */ talks = false; private cut = false;
  constructor(private renderer: THREE.WebGLRenderer, private world: THREE.Scene, readonly stage: Stage, readonly hero: Hero, readonly rigo: Rigo, private garage: () => Promise<FullGarage>, readonly G: DriveSource, feet: Feet) {
    G.ambient.setStreetPose(streetPose);
    G.ambient.bendGap = bendGap;
    G.rides.withRiders = (people) => withBikes(people, stage.traffic.light);
    G.rides.canStepOut = (x, z, seconds) => canStepOut(feet, G.ambient.traffic, x, z, seconds);
    if (import.meta.env.DEV) Object.assign(window, { __drive: this }); // (for tools/real/drive.mjs)
    this.marks = new Marks(G); this.driver = makeDriver(hero); this.lift = new LiftFilm(() => this.talk, () => this.fleet, () => this.effects, hero, rigo, this.driver, () => G.road?.["mode"], stage); stage.moving.add(this.casts);
  }
  private come: Promise<THREE.Object3D[]> | null = null;
  /** the cars come in, and what their wheels do to the world (nobody sees them before the street: on the first flight they can wait) */
  cars() {
    if (this.come) return this.come; const { G, stage } = this; return (this.come = this.garage().then((g) => { if (this.gone) return []; this.fleet = new Fleet(g, G, stage); this.fleet.crowd = this.crowd; this.effects = new Effects(stage, this.fleet); stage.group.add(this.fleet.group, this.effects.group); return [this.fleet.group, this.effects.group]; }).catch((e) => { console.warn("cars", e); setTimeout(() => { this.come = null; }, 15000); /* (asked for again after a while) */ return []; }));
  }
  /** the townspeople are there: the game's passers-by, the owners and whoever drives about are made of them */
  folk(f: Folk, riders: Crowd) { this.f = f; this.talk = new TaxiTalk(this.renderer, this.world, this.rigo, f, this.G, this.stage.tier === "pc", this.hero); this.walkers = new Walkers(f, this.G.ambient, this.G.rides.host.people()); this.owners = makeOwners(f); this.crowd = riders; if (this.fleet) this.fleet.crowd = this.crowd; }
  /** the learner sits in a car, gets into one or out of it (not: brought ashore on foot while the car is still in the water) */
  get on(): boolean { const r = ridden(this.G); return !!this.fleet && !!r && !(this.G.rides.water?.returning && this.G.rides.water.assistedOnFoot); }
  /** the learner sits in a car that is not theirs to drive in town: Don Rigo's, about to leave for the desert */
  get aboard(): boolean { return this.lift.aboard && !!this.fleet; }
  /** the taxi's talk is filmed, or would be as soon as the people are there */
  private get opens(): boolean { return this.talk ? this.talk.talking : !!this.G.taxi?.active && this.G.taxi.stage === "opening"; }
  /** whose voice Don Rigo's mouth goes with, while he is with one of his cars; null: he is at his stand */
  get voice(): { talking?: number; mouthOpen?: number; vowel?: (() => number | null) | null } | null { return this.talk?.on ? this.talk.voice : this.lift.busy ? (this.lift.voice as { talking?: number } | undefined) ?? { talking: 0, mouthOpen: 0 } : null; }
  /** the dogs the game's passers-by lead */
  get leads() { return this.walkers?.dogs ?? []; }
  get focus(): number { return this.lift.on ? this.lift.focus : this.talk?.focus ?? 0; }
  get aperture(): number { return this.lift.on ? this.lift.aperture : this.talk?.aperture ?? 0; }
  get car(): Live | null { return this.fleet?.of(this.ride) ?? null; }
  /** how high the car stands in the water, or null on land: as deep as the game has it, against this sea */
  private wet = (r: Ride): number | null => { const w = this.G.rides.water; if (!w || !w.owns(r)) return null; const s = this.surface(r); if (s === null) return null; const live = waterY(r.m.x, r.m.z, this.G.time()); return live === null ? null : s - Math.max(0.5, live - r.mesh.position.y); }; // (never less than up to the sills: this sea has less swell than the game's)
  private surface(r: Ride): number | null { const { x, z } = r.m; if (poolAt(x, z)) return 0.18; const s = this.sea?.at(x, z).y ?? seaY(x, z, this.stage.time.value); return z < -69.5 && s > ground(x, z) - 0.02 ? s : null; }
  begin(dt: number, cam: THREE.PerspectiveCamera, h: number, me: THREE.Vector3, sea: { at(x: number, z: number): { y: number } } | null = null) {
    void this.cars(); this.sea = sea; const lifted = this.lift.on; this.lift.begin(dt); if (this.lifted && !lifted) { this.talks = false; this.cut = true; } this.lifted = lifted;
    const F = this.fleet; this.ride = this.on ? ridden(this.G) : null; if (!F) return; HOPS.open = OVER; HOPS.closed = INTO; HOPS.wait = 0.8; F.filmed = this.opens ? "taxi" : null; F.update(dt, cam, me, this.ride, this.wet); this.casts.children = F.casts as THREE.Object3D[]; const L = this.car;
    this.boxes = F.boxes(this.ride); if (this.walkers && this.f) { const cars: Danger[] = F.live.filter((l) => l.shown && l.car && l.d < 60 && (l === L || Math.abs(l.going.v) > 0.3)).map((l) => ({ x: l.stance.at.x, z: l.stance.at.z, h: l.was.h, hl: l.car!.size[0], hw: l.car!.size[1], v: l.going.v, room: l === L ? 0.85 : 0.5, truck: !!l.truck })); this.walkers.cars = this.fleet!.boxes(null); this.walkers.yield(dt, cars); F.people = this.f.people; }
    if (this.talk) { if (this.talk.on && L) this.talk.sit(dt, L, cam, h); else this.talk.rise(); } if (this.lift.busy) this.lift.him(dt, cam, h);
    if (this.owners) { v.copy(this.hero.head); if (!Number.isFinite(v.x) || v.lengthSq() < 1) v.copy(me).setY(me.y + 1.6); this.owners.update(dt, F.live.filter((l) => l.ride?.owners.length && l.car).map((l) => ({ ride: l.ride!, car: l.car! })), v); } this.crowd?.update(dt);
    if (L) { const m = L.ride!.m, a = Math.min(12, 3 + m.pace * 0.9); this.mid.set(me.x + m.fx * a * Math.sign(m.speed + 0.01), 0, me.z + m.fz * a * Math.sign(m.speed + 0.01)); this.ahead = this.mid; } else this.ahead = undefined;
    this.churn.length = 0; if (L && L.ride!.m.z < -69.5) { const m = L.ride!.m, k = Math.min(0.16, m.pace * 0.045); if (k > 0.02) for (const [a, b] of [[0.7, 1.4], [-0.7, 1.4], [0.75, -1.4], [-0.75, -1.4], [0, 2.1]]) { const x = m.x + m.fx * b + m.fz * a, z = m.z + m.fz * b - m.fx * a; if (ground(x, z) < (this.surface(L.ride!) ?? -9)) this.churn.push({ x, z, r: 0.3, k }); } }
  }
  /** put into the seat for a talk */ private put = false; /** the car that carries the learner's weight */ private sunk: Live | null = null;
  /** the learner in the car, as cars/riders.ts has it */
  seat(dt: number, cam: THREE.PerspectiveCamera, h: number) {
    if (this.aboard) { this.inside = true; this.lift.sit(dt, cam, h); return; } const L = this.car!, r = L.ride!, R = this.G.rides, D = this.driver, w = { going: L.going, side: L.side, ahead: L.ahead, bump: L.stance.bump }; this.inside = true; if (this.sunk && this.sunk !== L) this.sunk.stance.load = 0; this.sunk = L; const hopS = L.car!.roofed ? HOPS.closed : HOPS.open; { const p = R.phase, t = Math.min(1, Math.max(0, R["phaseT"] - (p === "in" ? R["hopWait"] : 0)) / hopS); L.stance.load = p === "in" ? ss(0.55, 0.95, t) : p === "out" ? ss(0.6, 0.25, t) : 1; } this.hero.root.visible = true; this.hero.chat = false; this.hero.look = null;
    const sat = R.phase === "in" && this.opens; if (sat) { L.stance.load = 1; if (!this.put) { this.put = true; D.leave(); } } else this.put = false; /* (the taxi's talk begins with both of them in their seats: nobody climbs in while it is filmed) */
    if (!sat && (R.phase === "in" || R.phase === "out")) { const out = R.phase === "out", wait = out ? 0 : R["hopWait"], k = Math.min(1, Math.max(0, R["phaseT"] - wait) / hopS), a = out ? R["to"] : R["from"], x = a.x, z = a.z; D.hop(dt, L.car!, { out, k, at: v.set(x, ground(x, z), z), yaw: out ? Math.atan2(R["to"].x - R["from"].x, R["to"].z - R["from"].z) : R["fromRot"] }, cam, h); }
    else { D.look = this.talk?.eyes(L) ?? this.glance(dt, L); this.ease(dt, L); D.drive(dt, L.car!, w, cam, h); } if (L.car!.roofed) L.car!.door?.(D.side, D.door);
  }
  private seen: { o: { x: number; z: number } | null; t: number; wait: number } = { o: null, t: 0, wait: 2 }; private eye = new THREE.Vector3(); private calm = 0;
  /** whom the driver looks at: whoever is close before the car, and now and then somebody at the side of the street */
  private glance(dt: number, L: Live): THREE.Vector3 | null {
    const S = L.stance.at, g = this.seen, s = Math.sin(L.was.h), k = Math.cos(L.was.h), v = L.going.v, place = (o: { x: number; z: number }) => { const dx = o.x - S.x, dz = o.z - S.z; return [dx * s + dz * k, dx * k - dz * s]; }; if (v < -0.2 || Math.abs(L.going.steer) > 0.45) { g.o = null; return null; } g.t -= dt; g.wait -= dt;
    if (g.o) { const [u] = place(g.o); if (g.t <= 0 || u < 0.6) { g.o = null; g.wait = 2.4 + 3.6 * Math.abs(Math.sin(S.x * 3 + S.z)); } } if (!g.o && this.f) { let best = 1e9; for (const o of this.f.people) { const [u, w] = place(o), a = Math.abs(w); if (u < 1.8 || u > 15 || a > 7) continue; const before = a < 1.7 && u < 9; if (!before && (g.wait > 0 || a / u > 1.1)) continue; const d = u + a * 0.5 - (before ? 20 : 0); if (d < best) { best = d; g.o = o; g.t = before ? 0.9 : 0.6 + 0.5 * Math.abs(Math.sin(o.x)); } } }
    return g.o ? this.eye.set(g.o.x, S.y + 1.45, g.o.z) : null;
  }
  /** rolling straight ahead in an open car the left arm goes onto the door; both hands are on the wheel for a bend, a stop or when it goes fast */
  private ease(dt: number, L: Live) {
    const A = this.driver.sitter.arms, g = L.going, v = Math.abs(g.v); this.calm = !L.car!.roofed && g.v > 1.5 && v < 16.5 && Math.abs(g.steer) < 0.1 && Math.abs(L.ahead) < 2.4 && Math.abs(L.stance.bump) < 0.22 ? this.calm + dt : this.calm > 2.2 && Math.abs(g.steer) < 0.22 && g.v > 0.8 && L.ahead > -2 ? this.calm : 0; const to = this.calm > 2.2 ? "door" : "wheel"; if (A[0].do !== to) A[0] = { do: to };
  }
  /** on their feet again */
  stand() { if (this.sunk) { this.sunk.stance.load = 0; this.sunk = null; } if (!this.inside) return; this.inside = false; this.calm = 0; this.driver.sitter.arms[0] = { do: "wheel" }; this.driver.leave(); }
  shot(dt: number, cam: THREE.PerspectiveCamera, rig: { yaw: number; pitch: number }, size: THREE.Vector2, free: Ground["free"], fresh: boolean) {
    if (this.lift.on) { this.talks = true; this.lift.film(dt, cam, size.x, size.y); return; }
    if (!this.talk && this.opens) { /* (begun before the townspeople have come: the taxi from the kerb until they are there, no flight through the street) */ const m = this.car!.car!.body.matrixWorld, aspect = size.x / size.y; this.talks = true; cam.position.set(3.4, 1.35, 4.6).applyMatrix4(m); cam.up.set(0, 1, 0); cam.lookAt(v.set(0, 0.95, 0.1).applyMatrix4(m)); cam.fov = aspect < 0.9 ? 50 : 34; cam.near = 0.12; cam.far = 1200; return; }
    const aspect = size.x / size.y, was = this.talks; this.talks = this.talk?.film(dt, this.car!, cam, size.x, size.y) ?? false; if (this.talks) return; if (was) { fresh = this.cut = true; this.behind = 1; }
    // (after a talk the game's camera still stands where it was until the car moves; this one is behind the car at once and goes over to the game's when that has come round)
    // (and whoever has just sat down is seen from behind before they drive off: the camera begins to come round as they settle, it is there 0.9 s later)
    const L = this.car!; { const R = this.G.rides, sits = R.phase === "on" || (R.phase === "in" && R["phaseT"] - R["hopWait"] > (L.car!.roofed ? HOPS.closed : HOPS.open) - 0.25); if (!sits) { this.came = 0; this.recover = false; } else if (this.came === 0) this.came = this.behind > 0 || was ? 2 : 1; { /* (thrown round by a knock and creeping on, with nobody turning the camera: round behind it again) */ const m = L.ride!.m, d = Math.atan2(Math.sin(m.heading - rig.yaw), Math.cos(m.heading - rig.yaw)), rests = Math.atan2(Math.sin(rig.yaw - this.wasYaw), Math.cos(rig.yaw - this.wasYaw)) * Math.sign(d) > -2e-3; /* (whoever drags it away from there wants to look aside) */ this.astray = this.came === 2 && this.behind < 1 && rests && Math.abs(d) > 0.38 && (m.speed > 0.15 || m.bump > 0.02 || this.astray > 0) ? this.astray + dt : 0; if (this.astray > 0.14) { this.astray = 0; this.came = 1; this.recover = true; } if (this.behind === 0) this.wasYaw = rig.yaw; } if (this.came === 1) { this.behind = Math.min(1, this.behind + dt / (this.recover ? 0.54 : 0.9)); if (this.behind >= 1) this.came = 2; } }
    if (this.behind > 0) { const m = L.ride!.m, d = Math.atan2(Math.sin(m.heading - rig.yaw), Math.cos(m.heading - rig.yaw)); if (this.came !== 1 && (Math.abs(d) < 0.2 || (m.pace < 0.5 && Math.abs(rig.yaw - this.wasYaw) > 1e-4 && dt > 0 && !was))) this.behind = Math.max(0, this.behind - dt * 1.4); const k = this.behind; rig = { yaw: rig.yaw + d * k * k * (3 - 2 * k), pitch: rig.pitch }; this.wasYaw = rig.yaw - d * k * k * (3 - 2 * k); }
    const c = this.G.rides.crashes.last(); if (fresh) this.chase.snap(); if (c !== this.hit) { this.hit = c; if (c && this.shake) this.chase.knock(c.k); } this.shake = true; 
    // (standing or slow, people gather round the car: the camera looks over whoever comes between)
    const S = L.stance.at, folk: Box[] = L.ride!.m.pace < 4 && this.f ? this.f.people.filter((o) => Math.abs(o.x - S.x) < 7 && Math.abs(o.z - S.z) < 7).map((o) => ({ x: o.x, z: o.z, h: 0, hl: 0.1, hw: 0.1, top: 1.6 })) : [];
    this.getsOut = this.G.rides.phase === "out" ? Math.min(1, this.getsOut + dt / 0.9) : 0;
    this.chase.update(dt, cam, L, rig, aspect, free, this.stage.view, this.boxes.concat(folk, CARTS), reducedMotion(), this.getsOut, this.getsOut > 0 ? this.hero.root.position : this.last.me);
  }
  /** how much of the way from a to b is free of cars (0 to 1), for the walker's camera */
  clear(a: THREE.Vector3, b: THREE.Vector3): number { return this.fleet ? clearOf(a, b, this.boxes) : 1; }
  private getsOut = 0; private boxes: Box[] = []; private behind = 0; /** 0: not in a car, 1: the camera comes round behind it, 2: it is there */ private came = 0; private astray = 0; private recover = false; private wasYaw = 0; private lifted = false;
  /** from the walker's camera to the car's and back in one movement; then what depends on the picture's place */
  end(dt: number, cam: THREE.PerspectiveCamera, me: THREE.Vector3, fresh: boolean) {
    if (this.talks || this.cut) { this.cut = false; fresh = true; }
    const l = this.last, on = this.ride !== null; if (on !== l.on && !fresh) { l.k = 1; l.from.copy(l.p).sub(l.me); l.fq.copy(l.q); l.ff = l.fov; l.aim.set(0, 0, -Math.max(1.5, l.from.length())).applyQuaternion(l.q).add(l.from); } l.on = on; if (fresh) l.k = 0;
    if (l.k > 0) { l.k = Math.max(0, l.k - dt / 0.95); const k = l.k * l.k * (3 - 2 * l.k); ahead.set(0, 0, -Math.max(1.5, cam.position.distanceTo(me))).applyQuaternion(cam.quaternion).add(cam.position); v.copy(l.from).add(me); cam.position.lerp(v, k); cam.up.set(0, 1, 0); cam.lookAt(ahead.lerp(v.copy(l.aim).add(me), k)); cam.fov += (l.ff - cam.fov) * k; cam.near = Math.max(0.08, Math.min(cam.near * (1 - k) + 0.12 * k, cam.position.distanceTo(this.hero.head) - 0.45)); }
    // (never through a car: on its way from one camera to the other, or as one goes by, it rises over it in time)
    cam.position.y += overCars(cam.position, this.boxes);
    if (import.meta.env.DEV && this.from) { const [x, y, z, a, b, c, f = 50] = this.from; cam.position.set(x, y, z); cam.lookAt(a, b, c); cam.fov = f; if (cam.view) cam.clearViewOffset(); if (SEE.a.value.w > 0) SEE.a.value.set(x, y, z, 0.42); /* (what stands before the learner is cut open for this camera, too) */ return; }
    if (this.G.road?.inStrip && this.car) rememberChase(this.renderer, cam, this.car.stance);
    l.p.copy(cam.position); l.q.copy(cam.quaternion); l.fov = cam.fov; l.me.copy(me);
  }
  /** what nobody sees from behind a car is left out of the picture: loose hairs, brows and lashes; and far things may be simpler while one goes by fast */
  private fine: THREE.Object3D[] | null = null; private bare = false;
  before(cam: THREE.PerspectiveCamera) {
    // The line that clears pedestrians ends at the driver, even halfway through the door.
    if (this.car && SEE.a.value.w > 0) { const p = this.hero.root.position; SEE.me.value.set(p.x, p.z, 1); }
    this.fine ??= this.hero.root.children.filter((o) => /^hero-(brows|fine|hairs|strands)$/.test(o.name)); const L = this.car, behind = !!L && this.G.rides.phase === "on" && !this.talks && !this.lift.on && cam.position.distanceTo(this.hero.head) > 3.6 && v.copy(cam.position).sub(this.hero.head).dot(ahead.set(L.ride!.m.fx, 0, L.ride!.m.fz)) < 0; this.bare = behind; if (behind) for (const o of this.fine) o.visible = false;
  }
  drawn() { if (this.bare) { this.bare = false; for (const o of this.fine!) o.visible = true; } }
  /** after the stage has had its turn (its brush is the learner's on foot) */
  after(dt: number) { const L = this.car, pace = L && !this.talks ? Math.min(1, Math.max(0, (L.ride!.m.pace - 3) / 3)) : L && this.talk?.talking && this.stage.tier === "phone" ? 1 : 0; /* (in a talk in the car the street is only behind the panes) */ this.stage.hurry += (pace - this.stage.hurry) * (1 - Math.exp(-dt * (pace > this.stage.hurry ? 2 : 0.7))); this.effects?.update(dt, L, L && this.wet(L.ride!) !== null ? this.surface(L.ride!) : null); }
  dispose() { this.gone = true; this.G.ambient.setStreetPose(); this.G.ambient.bendGap = undefined; this.G.rides.withRiders = undefined; this.G.rides.canStepOut = undefined; HOPS.open = HOPS.closed = 0.55; HOPS.wait = 0.4; this.talk?.dispose(); this.marks.dispose(); this.casts.children = []; this.casts.removeFromParent(); this.owners?.dispose(); this.effects?.dispose(); this.fleet?.dispose(); }
}
