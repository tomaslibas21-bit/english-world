// Every car that can move, drawn where the game has it: the three convertibles, the taxi at the stand, whatever of the
// parked cars somebody has taken (the others stay with the town's, taxi.ts), and the traffic, which is the game's own: what
// one sees is what one bumps into. Each stands on this town's ground (stance.ts), its wheels turn and steer, its lamps say
// what it does, dents come where the game has them, somebody sits at the wheel (cars/crowd.ts).
import * as THREE from "three";
import type { TrafficCar } from "../../ambient";
import { EDITION } from "../../../edition";
import { CONVERTIBLE, PARKED_CARS, TAXI } from "../../world/layout";
import { trafficPose } from "../../world/trafficRoad";
import { lockAt } from "../../rides/drive";
import type { Crowd } from "../cars/crowd";
import { lookOf } from "../cars/fleet";
import type { Garage, Going } from "../cars/types";
import type { RGB, V3 } from "../kit";
import type { Stage } from "../stage";
import { hex } from "../street";
import type { Car as Parked } from "../taxi";
import { PARKED } from "../town/plan";
import { onRoad } from "../town/ground";
import { rolls } from "../shaders/movers";
import { bits, type Later } from "../turns";
import type { DriveSource, Ride } from "./game";
import { stands, type Car } from "./garage";
import { Passing } from "./passing";
import { Truck } from "./truck";
import { Stance, ground, rideOf, type Wheels } from "./stance";

/** The game's candy colours as car paint in this light. */
const PAINT: Record<string, string> = { "#f0508f": "#dd4f7e", "#18b7ae": "#1d9a94", "#f6b21b": "#dfa21c", "#25cbb4": "#2f8f94", "#f0529e": "#a5355c", "#ffbc42": "#d99a24", "#4278eb": "#2c5cae", "#f2f2f2": "#efece2" };
const near = (x: number, z: number) => PARKED.find((p) => Math.hypot(p[1] - x, p[2] - z) < 1.6), HOMES = PARKED_CARS.filter((c) => c !== TAXI);
/** (some of the game's small cars are round old ones here) */
const kind = (model: string, i: number) => (model === "hatchback" && i > 3 && i % 2 ? "beetle" : model);
// The green car on Oak stands just on the kerb between the truck and the taxi drop at Ximena’s.
// Keep it there when it becomes a ride and let it come down as it pulls away.
const kerb = (x: number, z: number) => x === -42 && z === 41.46 ? 1.78 : 0;
/** The town's parked cars as the game has them (its list, places and kinds; this town's paint). */
export const parkedCars = (): Parked[] => {
  const cars = HOMES.map(({ model, x, z, rot, color }, i) => {
  const at = z + kerb(x, z);
  return { model: kind(model, i), x, z: at, rot: rot - Math.PI / 2, color: (model === "taxi" ? [1, 1, 1] : hex(near(x, z)?.[4] ?? color)) as RGB, y: onRoad(x, at) ? 0.02 : 0.152 };
});
  // Margarita’s car for sale has its own collider but no ride. Keep all the parked ride indices intact.
  if (EDITION.id === "es") cars.push({ ...CONVERTIBLE, model: "convertible", rot: CONVERTIBLE.rot - Math.PI / 2, color: hex("#cf1f3a"), y: 0.152 });
  return cars;
};

/** Something the game has just broken on a car: where in the world, which way it went in, how hard. */
export interface Hit { car: Live; at: THREE.Vector3; dir: THREE.Vector3; k: number; scrape: number; side: string; mine: boolean }
/** The taxi where somebody else has it (lift.ts): place, heading, speed and how hard it speeds up, which side blinks, its two front doors (left, right; 0 to 1). */
export interface Led { x: number; z: number; h: number; v: number; a: number; blink: number; doors: [number, number] }
export interface Live { truck?: Truck; passing?: Passing; id: string; model: string; paint: string; inside?: string; ride: Ride | null; traffic: TrafficCar | null; car: Car | null; stance: Stance; W: Wheels; going: Going; /** to the left (m/s²), ahead (m/s²) */ side: number; ahead: number; shown: boolean; d: number; casts: THREE.Mesh[]; crew: number[]; was: { h: number; v: number; steer: number; yaw: number }; seen: WeakSet<object>; broken: boolean; blinkT: number; still: boolean; /** where its back axle is, and how far one sees it turned against the game's heading */ tail?: { x: number; z: number; off: number }; /** the game's heading a step ago, and how much of a wall's blow one doesn't see yet */ knock?: { h: number; off: number }; /** its shadow stands in the town's own picture of them (it does not move), and since when */ rests: boolean; restT: number; dark: THREE.Mesh | null; /** (what is seen of it goes along with it from picture to picture: shaders/movers.ts) */ unroll?: () => void }
const v1 = new THREE.Vector3(), m4 = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), ease = (a: number, b: number, dt: number, k: number) => a + (b - a) * (1 - Math.exp(-dt * k));

export class Fleet {
  private truck?: Truck;
  readonly group = new THREE.Group(); readonly live: Live[] = []; readonly hits: Hit[] = []; crowd: Crowd | null = null; led: Led | null = null; /** the car whose inside is filmed just now */ filmed: string | null = null; private doors = false; /** what of them throws a shadow just now */ readonly casts: THREE.Object3D[] = []; private view = new THREE.Frustum(); private ball = new THREE.Sphere(); private seed = 7; private changed = false; /** whom a driver can see (the townspeople) */ people: readonly { x: number; z: number }[] = []; private minds = new Map<Live, { o: { x: number; z: number } | null; t: number; wait: number; waved: number }>();
  constructor(readonly garage: Garage, readonly G: DriveSource, readonly stage: Stage) {
    this.group.name = "real-fleet"; const add = this.add;
    for (const r of G.rides.list) if (r.kind === "car") add(r.id, "convertible", r.tint, r, null); if (G.taxi) add("taxi", "taxi", "#ffffff", G.taxi.car, null);
    HOMES.forEach((c, i) => { const r = G.rides.find(`parked-${i}`); if (r) add(r.id, kind(c.model, i), near(c.x, c.z)?.[4] ?? c.color, r, null); });
    for (const t of G.ambient.traffic) add(`traffic-${t.index}`, kind(t.model ?? t.kind, t.index), t.kind === "bus" ? "#2a8c88" : t.color, null, t); // (the game's bus is green by its model)
  }
  private add = (id: string, model: string, paint: string, ride: Ride | null, traffic: TrafficCar | null, inside?: string) => { if (ride) ride.mesh.userData.worn = { model, paint: PAINT[paint] ?? paint }; this.live.push({ id, model, paint: PAINT[paint] ?? paint, inside, ride, traffic, car: null, stance: new Stance(), W: { front: 1.3, back: -1.3, side: 0.75, r: 0.32 }, going: { v: 0, steer: 0 }, side: 0, ahead: 0, shown: false, d: 1e6, casts: [], crew: [], was: { h: 0, v: 0, steer: 0, yaw: 0 }, seen: new WeakSet(), broken: false, blinkT: 0, still: false, rests: false, restT: 0, dark: null }); return this.live[this.live.length - 1]; };
  /** which way it is about to turn (1 left, -1 right): told some two seconds before the bend, till it is through */
  private turns(t: TrafficCar, yaw: number): number { if (Math.abs(yaw) > 0.06) return Math.sign(yaw); if (Math.abs(t.x) < 84) return 0; const d = wrap(trafficPose(t.route, t.x + t.dir * 14).heading - trafficPose(t.route, t.x).heading); return Math.abs(d) > 0.22 ? Math.sign(d) : 0; }
  of(r: Ride | null): Live | null { return r ? this.live.find((l) => l.ride === r) ?? null : null; }
  /** makes a car (the first time it is wanted) */
  ready(l: Live): Car { if (l.car) return l.car; const c = (l.car = this.garage.make(l.model, l.paint, l.inside)); l.truck?.dress(c, this.stage.tier); l.W = stands(c); l.stance.ride = rideOf(l.model); if (/^parked-\d/.test(l.id)) c.own?.(...(lookOf(Number(l.id.slice(7)), l.model).slice(0, 3) as [number, number, number])); else if (l.traffic) c.own?.((l.traffic.index * 0.377 + 0.13) % 1, 0.3 + (l.traffic.index % 3) * 0.1, 0.15 + (l.traffic.index % 4) * 0.12); l.dark = c.root.getObjectByName("car-shade") as THREE.Mesh ?? null; if (l.dark) l.dark.castShadow = false; this.group.add(c.root); c.root.visible = false; l.unroll = rolls(c.body, c.size[1] + 0.07, c.size[0] + 0.09, Math.max(c.size[2], c.roofed ? 0 : 1.74) + 0.07); if (c.shade) { const m = new THREE.Mesh(c.shade); m.matrixAutoUpdate = false; m.matrix = c.body.matrixWorld; l.casts.push(m); if (l.truck?.rack) l.casts.push(...l.truck.rack.casts); } else c.root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.visible && !(m.material as THREE.Material).transparent) l.casts.push(m); }); return c; }
  /** Makes every car before anybody goes out, one after the other. */
  async all(off?: () => boolean, later?: Later) { await bits((function* (F: Fleet) { for (const l of F.live) { if (!l.car) F.ready(l); yield; } })(this), off, later); }
  private crew(l: Live, on: boolean) {
    const C = this.crowd, c = l.car; if (!C || !c) return; if (!on) { for (const id of l.crew) C.leave(id); l.crew.length = 0; return; } if (l.crew.length) return; const s = l.truck ? 219 : (l.traffic!.index + 1) * 17, put = (seat: typeof c.cockpit.driver, wheel?: typeof c.cockpit.wheel) => { const id = C.board(s + l.crew.length * 5, seat, wheel); if (id >= 0) l.crew.push(id); };
    put(c.cockpit.driver, c.cockpit.wheel); if (l.truck) return; const many = c.cockpit.back.length; if (many > 3) c.cockpit.back.forEach((q, i) => { if (Math.sin((i + 1) * 78.2 + s) > -0.25) put(q); }); else if (l.traffic!.kind === "taxi") { if (s % 2) put(c.cockpit.back[1] ?? c.cockpit.passenger); } else if (s % 3 === 1) put(c.cockpit.passenger);
  }
  /** `me`: the learner's place; `mine`: the car they are in */
  update(dt: number, cam: THREE.PerspectiveCamera, me: THREE.Vector3, mine: Ride | null, wet: (r: Ride) => number | null) {
    const G = this.G, pc = this.stage.tier === "pc", far = pc ? 270 : 190, D = G.rides["crashEffects"]["damage"], now = G.rides["crashEffects"]["now"]; this.view.setFromProjectionMatrix(m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); this.casts.length = 0; this.hits.length = 0; if (dt > 0) this.seed++;
    // (a car the game has put there since: the taxi one comes back in from the desert)
    const extra = G.rides["modeCars"]; for (const r of extra.keys()) if (!this.of(r)) this.add(r.id, r.model ?? "sedan", r.model === "taxi" ? "#ffffff" : r.tint, r, null);
    const nowTruck = G.truck?.() ?? null;
    if (nowTruck && !this.truck) this.add("perifoneo", "pickup", "#247a78", null, null).truck = this.truck = new Truck();
    this.truck?.step(dt, nowTruck, G.time());
    for (const l of this.live) {
      const truck = l.truck, ad = truck?.pose;
      if (truck && !ad) {
        if (l.shown) { l.shown = false; l.car!.root.visible = false; this.crew(l, false); }
        continue;
      }
      const r = l.ride, t = l.traffic, P = l.id === "taxi" ? this.led : null;
      let x = ad ? ad.x : P ? P.x : r ? r.m.x : t!.x, z = ad ? ad.z : P ? P.z : r ? r.m.z : t!.mesh.position.z;
      const path = this.truck?.pose;
      if (t && path && t.lane > -20 && Math.abs(x - path.x) < 52) {
        const pass = l.passing ??= new Passing(x, z, t.speed);
        pass.step(dt, path, x, z, t.dir, t.speed, this.ready(l).size[0]);
        x = pass.x; z = pass.z;
      } else if (t && l.passing) {
        const pass = l.passing;
        if (Math.abs(pass.x - x) > 40 || (Math.abs(pass.x - x) < 0.1 && Math.abs(pass.z - z) < 0.02)) l.passing = undefined;
        else { pass.step(dt, null, x, z, t.dir, t.speed, l.car!.size[0]); x = pass.x; z = pass.z; }
      }
      l.d = Math.hypot(x - cam.position.x, z - cam.position.z); const parked = r?.parked && /^parked-\d/.test(r.id) ? Number(r.id.slice(7)) : -1;
      let on = l.d < far || (r !== null && r === mine) || P !== null; if (t) on = on && t.hidden <= 0 && t.mesh.visible && x > -262 && x < 300;
      if (parked >= 0) { // (as long as nobody has touched it the town's own parked car stands there)
        const up = kerb(r!.home.x, r!.home.z);
        if (up) z += up * (1 - THREE.MathUtils.smoothstep(Math.hypot(x - r!.home.x, z - r!.home.z), 0, 8));
        const moved = r === mine || Math.abs(x - r!.home.x) + Math.abs(r!.m.z - r!.home.z) + Math.abs(wrap(r!.m.heading - r!.home.rot)) > 0.01 || D.has(r!); if (moved !== l.still && (moved || l.d > 26 || !l.car)) { l.still = moved; this.stage.cars.hide(parked, moved); this.changed = true; } if (!l.still) { if (l.car) l.car.root.visible = false; l.shown = false; if (Math.hypot(x - me.x, z - me.z) < 7 && !l.car) this.ready(l); continue; } on = true; }
      if (r && r.model && parked < 0 && l.id !== "taxi" && !extra.has(r)) on = false;
      if (!on) { if (l.shown) { l.shown = false; l.car!.root.visible = false; if (t || truck) this.crew(l, false); } continue; }
      const c = this.ready(l), fresh = !l.shown; if (fresh) { l.shown = true; c.root.visible = true; l.stance.snap(); l.was.h = ad ? ad.h : r ? r.m.heading : t!.mesh.rotation.y; l.was.v = t?.speed ?? 0; }
      // ---- how it goes
      const g = l.going, own = r !== null && r === mine, h = ad ? ad.h : P ? P.h : r ? r.m.heading : t!.mesh.rotation.y; let pitch = 0, roll = 0, afloat: number | null = null;
      if (r) { const m = r.m; g.v = own ? m.speed : 0; l.side = own ? -m.yaw * m.speed : 0; l.ahead = own ? (Math.abs(m.speed) < 0.05 && m.surge < 0 ? 0 : m.surge) : 0; /* (the game lets its number fade for a quarter of a second after the car has stopped: a nose that stays down) */ g.steer = own ? clamp((-m.steer * lockAt(m.speed)) / 0.78 - (Math.abs(m.slip) > 0.8 ? m.drifted * 0.6 : 0), -1, 1) : ease(g.steer, g.steer, dt, 1); { /* (the pedal: on at once, off only when it has really been let go, never for less than an eighth of a second) */ const press = own && (m.surge < (g.brake ? -1.1 : -2.2) && m.speed > 0.1 || m.speed < (g.brake ? 0.5 : 0.25) && m.speed > -0.05); if (press) { g.brake = true; l.blinkT = 0.16; } else if ((l.blinkT -= dt) <= 0 || !own) g.brake = false; } /* (the game kicks its flat car up at a tope and a kerb; here those are there, and the springs do it) */ pitch = m.bump * 0.02; afloat = wet(r); if (afloat !== null) { pitch += r.mesh.rotation.x * 0.8; roll += Math.sin(now * 1.7) * 0.012; } }
      else { const v = truck ? truck.speed : l.passing?.v ?? t!.speed, yaw = dt > 0 ? wrap(h - l.was.h) / dt : 0; l.was.yaw = ease(l.was.yaw, clamp(yaw, -1.2, 1.2), dt, 6); g.v = v; if (dt > 0) l.ahead = ease(l.ahead, clamp((v - l.was.v) / dt, -9, 4), dt, 7); l.side = l.was.yaw * v; g.steer = ease(g.steer, clamp(Math.atan2(l.was.yaw * 2.6, Math.max(2.5, v)) / 0.6, -1, 1), dt, 5); if (l.ahead < -0.9) l.blinkT = 0.35; else l.blinkT -= dt; g.brake = l.blinkT > 0 || v < 0.15; g.lights = t && t.index % 3 === 1 ? 1 : 0; }
      if (P) { g.steer = dt > 0 ? clamp((wrap(h - l.was.h) / dt) * 2.6 / Math.max(2.5, P.v), -1, 1) : 0; g.v = P.v; l.ahead = P.a; if (dt > 0) l.side = ease(l.side, clamp(wrap(h - l.was.h) / dt, -1.2, 1.2) * P.v, dt, 6); g.brake = P.a < -0.5 || (P.v < 0.05 && P.a <= 0); g.lights = 1; }
      l.was.h = h; l.was.v = truck ? truck.speed : P ? P.v : l.passing?.v ?? t?.speed ?? 0; const dam = D.get((r ?? t)!) as { dents: { x: number; y: number; z: number; nx: number; nz: number; side: string; k: number; scrape?: number }[]; hazardUntil: number } | undefined; g.blink = P ? P.blink : dam && dam.hazardUntil > now ? 2 : t ? this.turns(t, l.was.yaw) : 0;
      const moved = l.stance.place(dt, { x, z, heading: own ? this.trail(l, x, z, this.knock(l, h, r!.m.yaw, dt, fresh), g.v, r!.m.drifted, dt, fresh) : h, side: l.side, ahead: l.ahead, up: 0, pitch, roll, afloat }, l.W); l.stance.to(c.root, c.body); if (c.wheels) c.wheels.forEach((w, i) => { w.position.y = l.stance.wheel[i]; }); if (moved || fresh) { const S = l.stance, sx = Math.sin(S.heading), cx = Math.cos(S.heading); c.shades?.(S.spot, S.lift, l.d < 45 && afloat === null && Math.abs(S.pitch) + Math.abs(S.roll) > 0.012 ? (a, b) => ground(S.at.x + sx * b + cx * a, S.at.z + cx * b - sx * a) - (S.y - S.pitch * b + S.roll * a) : null); } if (this.filmed === l.id) c.lod?.(2, true); else c.lod?.(l.d, truck && truck.fade < 1);
      if (truck) {
        c.fade?.(truck.fade);
        truck.rack?.update(dt, !!nowTruck?.calling, truck.fade);
      }
      c.go(dt, g); if (l.id === "taxi" && (P || this.doors)) { this.doors = !!P; c.door?.(1, P?.doors[0] ?? 0); c.door?.(-1, P?.doors[1] ?? 0); } c.root.updateMatrixWorld(true);
      // ---- what the game has broken on it
      if (dam) { l.broken = true; for (const q of dam.dents) { if (l.seen.has(q)) continue; l.seen.add(q); const S = c.size, bx = r ? r.m.spec.wide : t!.half.z, bz = r ? r.m.spec.half : t!.half.x, at: V3 = [(q.x / bx) * S[1], q.y, (q.z / bz) * S[0]]; c.dent?.(at, [q.nx, 0, q.nz], q.k, q.scrape ?? 0); this.hits.push({ car: l, at: v1.set(...at).applyMatrix4(c.body.matrixWorld).clone(), dir: v1.set(q.nx, 0, q.nz).transformDirection(c.root.matrixWorld).clone(), k: q.k, scrape: q.scrape ?? 0, side: q.side, mine: own }); } } else if (l.broken) { l.broken = false; c.heal?.(); }
      this.ball.center.copy(l.stance.at); this.ball.radius = c.size[0] + 1; c.root.visible = this.view.intersectsSphere(this.ball) || l.d < 26; if (t || truck) { this.crew(l, (!truck || truck.fade > 0.6) && l.d < (pc ? 70 : 40) && this.view.intersectsSphere(this.ball)); for (const id of l.crew) this.crowd!.place(id, c.body.matrixWorld, g.steer, l.side); if (t && l.crew.length && dt > 0) this.mind(l, dt, me, mine !== null); }
      const at = l.stance; l.restT = !own && !P && r && Math.abs(at.bump) < 0.01 && l.was.v === 0 && !moved ? l.restT + dt : 0; if (l.rests !== l.restT > 0.4) { l.rests = !l.rests; if (l.dark) l.dark.castShadow = l.rests; this.changed = true; } if ((!truck || truck.fade > 0.55) && !l.rests && Math.hypot(x - me.x, z - me.z) < 34) this.casts.push(...l.casts);
    }
    if (this.changed) { this.changed = false; this.stage.again(); }
  }
  /** A wall or a planter turns the game's car by up to fourteen degrees in one step; the one we see comes round within a fifth of a second. What the wheels steer (`yaw`, rad/s) is not held back. */
  private knock(l: Live, h: number, yaw: number, dt: number, fresh: boolean): number {
    const k = l.knock ?? (l.knock = { h, off: 0 }), d = wrap(h - k.h); k.h = h; if (fresh || dt <= 0 || Math.abs(d) > 0.6) { if (fresh || Math.abs(d) > 0.6) k.off = 0; return h + k.off; } const more = Math.abs(d) - Math.abs(yaw) * dt * 1.25 - 0.012; if (more > 0) k.off = clamp(k.off - Math.sign(d) * more, -0.45, 0.45); k.off -= clamp(k.off * (1 - Math.exp(-dt * 11)), -dt * 2.4, dt * 2.4); return h + k.off;
  }
  /** The game turns a car round its own middle; a real one's back axle runs after the front and never sideways. So the back axle is pulled along behind the middle, and the car is drawn from there: in a tight bend its nose comes round
   *  up to 26 degrees after the game's, and it is straight again some metres on. Backwards, sliding on purpose or standing it is as the game has it. Gives back the heading one sees. */
  private trail(l: Live, x: number, z: number, h: number, v: number, slides: number, dt: number, fresh: boolean): number {
    const b = Math.max(1, -l.W.back), q = l.tail ?? (l.tail = { x: 0, z: 0, off: 0 }); if (fresh || Math.hypot(x - q.x, z - q.z) > 3 + b) { q.off = 0; q.x = x - Math.sin(h) * b; q.z = z - Math.cos(h) * b; return h; } if (dt <= 0) return h + q.off;
    let off = wrap(Math.atan2(x - q.x, z - q.z) - h); if (v < 0.3) off = q.off * Math.exp(-dt * (Math.abs(v) < 0.05 ? 0.8 : 4)); off = clamp(off, -0.45, 0.45) * (1 - clamp((Math.abs(slides) - 0.12) * 3, 0, 1)); q.off += clamp(off - q.off, -dt * 3.2, dt * 3.2); const a = h + q.off; q.x = x - Math.sin(a) * b; q.z = z - Math.cos(a) * b; return a;
  }
  /** what a driver of the traffic looks at: whoever is in the way (and lifts a hand from the wheel for the learner they have stopped for), or somebody at the kerb now and then */
  private mind(l: Live, dt: number, me: THREE.Vector3, riding: boolean) {
    let q = this.minds.get(l); if (!q) this.minds.set(l, (q = { o: null, t: 0, wait: 1 + (l.traffic!.index % 4), waved: -99 })); const S = l.stance.at, s = Math.sin(l.was.h), k = Math.cos(l.was.h), hl = l.car!.size[0], v = l.going.v, place = (o: { x: number; z: number }) => { const dx = o.x - S.x, dz = o.z - S.z; return [dx * s + dz * k - hl * 0.2, dx * k - dz * s]; }; q.t -= dt; q.wait -= dt; q.waved -= dt;
    if (l.d < 45 && !riding) { const [u, w] = place(me), a = Math.abs(w); if (u > 0.5 && u < 11 && a < 3.4 && (l.ahead < -0.6 || v < 1.5)) { q.o = me; q.t = 0.7; if (v < 0.4 && u < 8 && q.waved < -9) q.waved = 1.7; } }
    if (q.t <= 0) { if (q.o) { q.o = null; q.wait = 2 + ((l.traffic!.index * 1.7) % 4); } if (q.wait <= 0 && l.d < 45) { let best = 12; for (const o of this.people) { if (Math.abs(o.x - S.x) > 14 || Math.abs(o.z - S.z) > 14) continue; const [u, w] = place(o), a = Math.abs(w); if (u > 1 && a < u * 1.2 && a < 6 && u + a < best) { best = u + a; q.o = o; } } q.t = q.o ? 0.8 : 0; if (!q.o) q.wait = 1; } }
    if (q.o) { const [u, w] = place(q.o); this.crowd!.look(l.crew[0], clamp(Math.atan2(w - l.car!.cockpit.driver.hip[0], Math.max(0.2, u + hl * 0.2)), -1.2, 1.2), -0.05); } this.crowd!.wave(l.crew[0], q.waved > 0 ? 1 : 0);
  }
  /** what a camera or somebody on foot has to keep out of */
  boxes(but: Ride | null = null): { x: number; z: number; h: number; hl: number; hw: number; top: number; v: number }[] { return this.live.filter((l) => l.shown && l.car && (l.truck ? l.truck.fade > 0.5 : l.ride !== but)).map((l) => ({ x: l.stance.at.x, z: l.stance.at.z, h: l.was.h, hl: l.car!.size[0], hw: l.car!.size[1], top: (l.truck ? 2.32 : l.car!.size[2]) + l.stance.at.y, v: l.going.v })); }
  dispose() { this.truck?.rack?.dispose(); this.group.removeFromParent(); for (const l of this.live) { l.unroll?.(); l.car?.dispose(); } /* the garage came from About and goes with it */ }
}
