// The people the convertibles belong to: Valeria (pink, by the park), Don Rafa (turquoise, looking out to sea), Marisol and
// Beto (yellow). They are townspeople (folk.ts) with looks of their own, but where they are and what they do is the game's:
// lounging in their seats, hopping out when you take the car, standing by, strolling back to it, getting in again.
//
//   const owners = makeOwners(folk);                              // once the townspeople are there
//   owners.update(dt, [{ ride, car }, ...], learner's place);     // every frame, before folk.update; `ride`: the game's Ride, `car`: what draws it
//   owners.dispose();
import * as THREE from "three";
import type { Folk, One, Spot } from "../folk";
import { hop, keep, plan, type Kept, type Way } from "./hop";
import { HAND, HEAD, NECK, Paw, PEL, Puppet, Q4, S3, SIDE, UP, V3, clamp, drift, near, ss, turn, type V } from "./puppet";
import { OPEN, REST, Sitter, type Drive } from "./seat";
import { tuck } from "./tuck";
import type { RealCar } from "./types";

/** As much of the game's Ride and Owner (rides/Rides.ts) as is needed here. */
export interface OwnerOf { who: { id: string }; seat: [number, number]; state: "in" | "hop-out" | "out" | "walk" | "hop-in"; t: number; from: THREE.Vector3; to: THREE.Vector3; ch: { root: THREE.Object3D; anim?: string; talking?: number } }
export interface RideOf { id: string; owners: readonly unknown[] }
type Look = Pick<Spot, "who" | "wear" | "print" | "arms"> & { shades?: boolean; pace: number };
const LOOKS: Record<string, Look> = {
  // Valeria: cheerful, a flowery top, turquoise trousers
  park: { who: "lucy", wear: { skin: "#a86a42", hair: "#3b1f12", top: "#f7f3e8", bottom: "#2f7f86" }, print: [2, 0, "#ff5d8f"], pace: 1.12 },
  // Don Rafa: straw hat, white moustache, a striped shirt, all the time in the world
  east: { who: "frank", wear: { skin: "#9c6a45", hair: "#d8d4cc", top: "#f4efe2", bottom: "#6d6a58" }, print: [1, 0, "#5fb3b0"], shades: true, pace: 0.82 },
  // Marisol, dry, and Beto, who can't wait for you to try it
  west1: { who: "maggie", wear: { skin: "#9a5f3c", hair: "#2a1610", top: "#1f4f78", bottom: "#efe6d2" }, print: [4, 0, "#f4efe2"], pace: 0.95 },
  west2: { who: "gael", wear: { skin: "#a5683f", hair: "#1c120c", top: "#efe9da", bottom: "#3a5a52" }, print: [1, 0, "#d9542b"], pace: 1.15 },
};
const STILL: Drive = { going: { v: 0, steer: 0 }, side: 0, ahead: 0 }, m4 = new THREE.Matrix4(), mi = new THREE.Matrix4(), one = V3(1, 1, 1), v1 = V3(), q1 = Q4(), ID = Q4(), eu = new THREE.Euler();
const angle = (a: number, b: number) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };

/** some recordings stand a step beside their own middle: how far */
const mids = new Map<object, [number, number]>(), middle = (c: { n: number; m: Float32Array }) => { let o = mids.get(c); if (!o) { o = [0, 0]; for (let i = 0; i < c.n; i++) { o[0] += c.m[i * 3] / c.n; o[1] += c.m[i * 3 + 2] / c.n; } mids.set(c, o); } return o; };

/** Dark glasses, a hand's breadth of dark glass before whatever eyes a townsperson has: whose own are only in the finest shape wears these when further off. */
function shades(o: One): THREE.Mesh {
  const f = o.f, j = f.joints[HEAD], g = (o.near ?? o.far).geometry, P = g.getAttribute("position"), K = g.getAttribute("aK"); let z = 0; for (let i = 0; i < P.count; i++) if (K.getX(i) < 0.5 && Math.abs(P.getY(i) - f.eye) < 0.022 && Math.abs(Math.abs(P.getX(i)) - 0.032) < 0.018) z = Math.max(z, P.getZ(i)); const p: number[] = [], x: number[] = [], n = 14, face = (z || 0.11) + 0.004, at = (X: number, Y: number) => { p.push(X, Y, face - j[2] - X * X * 4.2); return p.length / 3 - 1; };
  for (const s of [1, -1]) { const c = at(s * 0.033, 0), r = [...Array(n).keys()].map((i) => { const a = (i / n) * 2 * Math.PI, C = Math.cos(a), S = Math.sin(a); return at(s * (0.033 + Math.sign(C) * Math.abs(C) ** 0.75 * 0.026), Math.sign(S) * Math.abs(S) ** 0.75 * 0.0195); }); for (let i = 0; i < n; i++) x.push(c, r[i], r[(i + 1) % n]); }
  { const y = 0.009, a = [at(-0.012, y + 0.002), at(0.012, y + 0.002), at(0.012, y - 0.002), at(-0.012, y - 0.002)]; x.push(a[0], a[2], a[1], a[0], a[3], a[2]); for (const s of [1, -1]) { const e = (d: number, z1: number) => { p.push(s * d, y + 0.003, z1); p.push(s * d, y - 0.003, z1); return p.length / 3 - 2; }, u = e(0.058, face - j[2] - 0.0142), v = e(0.076, 0.0); x.push(u, u + 1, v, v, u + 1, v + 1); } }
  const b = new THREE.BufferGeometry(); b.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); b.setIndex(x); b.computeVertexNormals(); const m = new THREE.Mesh(b, new THREE.MeshStandardMaterial({ color: "#120d0a", roughness: 0.08, metalness: 0.3, envMapIntensity: 1.1, side: THREE.DoubleSide })); m.position.set(0, f.eye - j[1] - 0.002, 0); m.name = "shades"; return m;
}

class Person {
  private glass?: THREE.Mesh; readonly one: One; readonly p: Puppet; readonly sit: Sitter; car: RealCar | null = null; o: OwnerOf | null = null; /** 1 sitting, 0 on their feet */ u = 1; private was = ""; private A: Kept | null = null; private B: Kept | null = null; private W: Way | null = null; private place = { at: V3(), rot: 0 }; /** where they stand (the world) and which way they look */ readonly at = V3(); rot = 0; v = 0; private T = 0; private wave = 0; private met = false; private hail = 0; look: V | null = null; private gaze = { y: 0, p: 0 }; /** in a talk: 1 speaking, -1 listening */ talk = 0; readonly where: "driver" | "passenger"; private go = 0; private beat = 0; private held = 0; private way = V3();
  constructor(readonly folk: Folk, readonly id: string, readonly L: Look, seat: number, n: number) {
    this.where = seat > 0 ? "driver" : "passenger"; const spot: Spot = { who: L.who, x: 0, z: 0, rot: 0, move: "wait", wear: L.wear, print: L.print, arms: L.arms, act: (o, dt) => this.act(o, dt), bare: true, t: n * 2.3, quiet: true }; this.one = folk.add(spot)!; const f = this.one.f;
    this.p = new Puppet(f.joints.slice(0, 22), folk.parents); this.p.hands = [0, 1].map((s) => { const j = f.joints.slice(22 + s * 10, 32 + s * 10); return new Paw(s ? -1 : 1, V3(...f.joints[HAND + s * SIDE]), [0, 1, 2, 3, 4].map((i) => [V3(...j[i * 2]), V3(...j[i * 2 + 1])]), f.tips[s].map((t) => V3(...t))); }); this.sit = new Sitter(this.p, f.man, n + 3); this.sit.ease = true; { const w = this.one; if (w.near) w.near.geometry = tuck(w.near.geometry); w.far.geometry = w.shade.geometry = tuck(w.far.geometry, 0.028); } this.glass = shades(this.one); this.one.bones[HEAD].add(this.glass); this.T = n * 3.7;
  }
  /** follows the game: where they are, what they do */
  step(dt: number, o: OwnerOf, car: RealCar, me: V | null) {
    const S = o.state, new_ = S !== this.was; this.o = o; this.car = car; this.T += dt; const seated = S === "in" || S === "hop-in", spot = S === "hop-out" ? o.to : S === "hop-in" ? o.from : o.ch.root.position; this.held += dt;
    if (new_) { this.held = 0; if ((S === "in" && this.was !== "hop-in") || !this.was) this.u = seated ? 1 : 0; if (S === "hop-out" || S === "hop-in") { this.W = null; if (S === "hop-out") { this.at.copy(o.to); this.at.y = this.folk.height(o.to.x, o.to.z); this.rot = Math.atan2(o.to.x - o.from.x, o.to.z - o.from.z); } } if (this.was === "hop-out" || (S === "out" && this.was === "walk")) this.wave = 1.9; this.was = S; }
    // the way out and in takes them a little longer than the game's half second; whoever has to cross the other seat goes second
    const late = S === "hop-out" && this.where === "driver" ? 0.1 : 0; if (this.held >= late || S !== "hop-out") this.u = clamp(this.u + (seated ? dt / 0.78 : -dt / 0.74), 0, 1);
    if (S === "walk" || S === "out") { const x = spot.x - this.at.x, z = spot.z - this.at.z, d = Math.hypot(x, z), v = dt > 0 ? d / dt : 0; if (d > 3) this.v = 0; else this.v = near(this.v, Math.min(v, 3), dt, 9); this.at.x = spot.x; this.at.z = spot.z; this.at.y = near(this.at.y, this.folk.height(spot.x, spot.z), dt, 12); const want = S === "walk" && d > 0.004 ? Math.atan2(x, z) : o.ch.root.rotation.y; this.rot += angle(this.rot, want) * (1 - Math.exp(-dt * (S === "walk" ? 7 : 4))); } else this.v = near(this.v, 0, dt, 10);
    this.wave = Math.max(0, this.wave - dt); this.hail = Math.max(0, this.hail - dt); const c = car.body.matrixWorld.elements, dm = me ? Math.hypot(me.x - c[12], me.z - c[14]) : 99; if (dm > 14) this.met = false; if (seated && dm < 6.5 && !this.met) { this.met = true; this.hail = 1.7; }
    this.look = me && dm < (seated ? 5.8 : 9) ? me : null; const w = this.one; car.body.updateWorldMatrix(true, false); if (this.u > 0.5) { w.x = c[12]; w.z = c[14]; } else { w.x = this.at.x; w.z = this.at.z; } w.root.position.y = this.u > 0.5 ? c[13] : this.at.y; w.s.bare = this.u > 0.02;
  }
  /** on their feet: a recorded way of standing or walking, the head to whoever is there, a wave */
  private stand(dt: number) {
    const { one: w, folk: F, p } = this, C = F.clips, k = ss(0.1, 0.8, this.v), idle = this.id === "east" ? C.hip : this.id === "west1" ? C.shift : C.wait; w.sample(idle, this.T * this.L.pace, 1); { const m = middle(idle); w.m[0] -= m[0]; w.m[2] -= m[1]; } if (k > 0) { const c = this.id === "east" ? C.stroll : this.p.legLen > 0.86 ? C.walkA : C.walkB; this.go += (this.v * dt) / c.metres; w.sample(c, this.go * c.sec, k); }
    for (let b = 0; b < p.n; b++) p.L[b].set(w.Q[b * 4], w.Q[b * 4 + 1], w.Q[b * 4 + 2], w.Q[b * 4 + 3]); p.hip.copy(p.J[PEL]).add(v1.set(...w.m)); const ar = 0.03; { const e = 0.45 * (1 - k); for (let b = PEL; b <= S3; b++) p.L[b].slerp(ID, e); } for (const s of [0, 1]) p.L[UP + s * SIDE].premultiply(turn(0, 0, (s ? -1 : 1) * ar, q1)); p.fk();
    // (the feet as they stand in the recording; the head turns)
    let yw = 0, pt = 0; if (this.look) { v1.copy(this.look).sub(this.at); yw = clamp(angle(this.rot, Math.atan2(v1.x, v1.z)), -1.2, 1.2); pt = clamp(Math.atan2(v1.y - w.f.eye, Math.hypot(v1.x, v1.z)), -0.3, 0.3); if (Math.abs(angle(this.rot, Math.atan2(v1.x, v1.z))) > 2) yw = 0; } this.gaze.y = near(this.gaze.y, yw, dt, 4); this.gaze.p = near(this.gaze.p, pt, dt, 4); const G = turn(-this.gaze.p, this.gaze.y, 0); if (Math.abs(this.gaze.y) + Math.abs(this.gaze.p) > 0.02) { const N = Q4().copy(p.G[S3]).slerp(G, 0.4); p.face(NECK, N); p.fk(NECK, NECK); p.face(HEAD, Q4().copy(p.G[HEAD]).slerp(G, 0.85)); }
    p.hands.forEach((h) => h!.lay(REST)); const a = ss(0, 0.3, this.wave) * ss(1.9, 1.55, this.wave); if (a > 0) this.raise(1, a, null);
  }
  /** a hand up to wave: the forearm goes to and fro, the hand open */
  private raise(s: 0 | 1, a: number, side: number | null) {
    const p = this.p, sd = s ? -1 : 1, b = UP + s * SIDE, w = Math.sin(this.T * 11) * 0.075, sh = p.P[b], to = V3(sd * (0.13 + w * 0.9), 0.27 - Math.abs(w) * 0.2, 0.20).applyQuaternion(p.G[S3]).add(sh), hw = p.hands[s]!, Q = Q4(), old = p.P[b + 2].clone(); void side; hw.turn(V3(sd * (0.12 + w * 3.4), 1, 0.05), V3(0, 0.08, 1), Q); Q.premultiply(q1.copy(p.G[S3])); const q0 = p.G[b + 2].clone(); p.limb(b, old.lerp(to, a), V3(sd * 0.75, -0.9, -0.1), q0.slerp(Q, a)); hw.lay(REST, OPEN, a);
  }
  private seated(dt: number) {
    const s = this.sit, T = this.T, outer = this.where === "driver" ? 0 : 1, inner = 1 - outer, car = this.car!, C = car.cockpit; mi.copy(car.body.matrixWorld).invert(); s.look = this.look ? v1.copy(this.look).applyMatrix4(mi).clone() : null;
    // the music: a nod on the beat, now more, now less
    this.beat += dt * (this.id === "east" ? 1.35 : 1.75); const deep = ss(-0.35, 0.5, drift(T * 0.45, 6)) * (this.talk ? 0.3 : 1); s.nod = deep * (0.5 - 0.5 * Math.cos(this.beat * 2 * Math.PI)); s.arms[outer] = { do: "door" };
    // talking to each other: whoever speaks looks across and uses the inner hand; else that arm lies along the other seat, or in the lap
    const other = C[this.where === "driver" ? "passenger" : "driver"].hip; if (this.talk && !s.look && drift(T * 1.1, 3) > (this.talk > 0 ? -0.75 : -0.35)) s.look = V3(other[0], other[1] + 0.68, other[2] - 0.1); const spoken = (this.o?.ch.talking ?? 0) > 0;
    if (this.talk > 0 || spoken) { const w = drift(T * 3.2, 1), h = C[this.where].hip, sd = inner ? -1 : 1; s.arms[inner] = { do: "free", to: V3(h[0] + sd * (0.12 + 0.05 * w), h[1] + 0.30 + 0.05 * drift(T * 4.3, 2), h[2] + 0.36 + 0.03 * w), fingers: V3(-sd * 0.15 + sd * 0.35 * w, 0.42 + 0.3 * drift(T * 4.1, 5), 1), palm: V3(-sd * 0.75, 0.55, -0.1), pole: V3(sd * 0.6, -1, -0.2) }; } else s.arms[inner] = { do: this.id === "west2" ? "over" : "lap" };
    s.update(dt, C, this.where, STILL, 0); const a = ss(0, 0.35, this.hail) * ss(1.7, 1.3, this.hail); if (a > 0) this.raise((this.id === "west2" ? 0 : inner) as 0 | 1, a, 1);
  }
  /** called by the townspeople's own drawing, only when somebody can see them */
  private act(w: One, dt: number): boolean {
    if (this.glass) this.glass.visible = !!this.L.shades || !w.near?.visible; const p = this.p, car = this.car; if (!car || !this.o) { w.root.visible = w.shade.visible = false; w.x = 1e4; return true; } mi.copy(car.body.matrixWorld).invert(); const heading = eu.setFromRotationMatrix(car.body.matrixWorld, "YXZ").y, own = this.u <= 0;
    if (this.u < 1) { this.stand(dt); if (!own) { this.A = keep(p, this.way.copy(this.at).applyMatrix4(mi), this.rot - heading, this.A ?? undefined); this.A.fingers = [REST, REST]; } }
    if (this.u > 0) { this.seated(dt); this.place.at.copy(this.sit.o); this.place.rot = 0; if (this.u < 1) { this.B = keep(p, this.sit.o, 0, this.B ?? undefined); this.B.fingers = this.sit.fingers; this.W ??= plan(p, this.A!, this.B, car.cockpit, car.roofed); hop(p, this.A!, this.B, this.W, this.u, this.place); } m4.makeRotationY(this.place.rot).setPosition(this.place.at).premultiply(car.body.matrixWorld).decompose(w.root.position, w.root.quaternion, one); } else { w.root.position.copy(this.at); w.root.quaternion.setFromAxisAngle(v1.set(0, 1, 0), this.rot); this.W = null; }
    w.bones[0].position.copy(p.hip); for (let i = 0; i < p.n; i++) w.bones[i].quaternion.copy(p.L[i]); p.hands.forEach((h, s) => h!.turns.forEach((q, i) => q.forEach((t, k) => w.bones[22 + s * 10 + i * 2 + k].quaternion.copy(t)))); w.root.updateMatrixWorld(true); return true;
  }
}

export interface Owners { readonly people: readonly Person[]; update(dt: number, rides: readonly { ride: RideOf; car: RealCar }[], me: V | null): void; dispose(): void }
export function makeOwners(folk: Folk): Owners {
  const all = new Map<string, Person>(), chat = new Map<string, { t: number; who: number }>(); const list: Person[] = [];
  return {
    people: list,
    update(dt, rides, me) {
      for (const q of list) q.car = null;
      for (const { ride, car } of rides) { const O = ride.owners as unknown as OwnerOf[]; O.forEach((o, i) => { let q = all.get(o.who.id); if (!q) { const L = LOOKS[o.who.id] ?? LOOKS.park; all.set(o.who.id, (q = new Person(folk, o.who.id, L, o.seat[0], list.length))); list.push(q); } q.step(dt, o, car, me); void i; });
        // two in a car talk to each other, by turns, with pauses
        if (O.length > 1) { let c = chat.get(ride.id); if (!c) chat.set(ride.id, (c = { t: 3, who: 0 })); c.t -= dt; if (c.t < 0) { const r = Math.random(); c.who = r < 0.3 ? -1 : r < 0.66 ? 0 : 1; c.t = c.who < 0 ? 2 + 4 * Math.random() : 2.2 + 3 * Math.random(); } const on = O.every((o) => o.state === "in") && c.who >= 0; O.forEach((o, i) => { const q = all.get(o.who.id)!; q.talk = on ? (c!.who === i ? 1 : -1) : 0; }); } }
    },
    dispose() { for (const q of list) { q.car = null; q.one.root.visible = q.one.shade.visible = false; } },
  };
}
