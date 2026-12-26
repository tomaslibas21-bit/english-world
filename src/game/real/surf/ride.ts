// How the learner's board goes on the wave, picture by picture: down the face after the pop-up, round at the bottom, then along the
// wave in small rises and falls, the way a longboard is ridden. The rules (logic.ts) only know a place and a lean; everything here
// is laid over that place, stays within a metre of it and changes nothing they count. The board lies on the water it really has
// under it (seven places), a rail in the face, and answers to it like something with weight.
import * as THREE from "three";
import type { Deck } from "./boards";

const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), near = (a: number, b: number, dt: number, k: number) => a + (b - a) * (1 - Math.exp(-dt * k)), bell = (a: number, b: number, c: number, x: number) => ss(a, b, x) * ss(c, b, x);
/** A thing on a spring that never swings over. */
export class Eased { v = 0; constructor(public x = 0) {} to(t: number, w: number, dt: number) { const e = Math.exp(-w * dt), d = this.x - t, k = (this.v + w * d) * dt; this.v = (this.v - w * k) * e; this.x = t + (d + k) * e; return this.x; } set(x: number) { this.x = x; this.v = 0; } }
/** Two real presses and stretches now and then, once one rides quietly (-1 stretched, 1 pressed down): the body does it (rider.ts), the board goes with it. `t`: seconds on the feet. */
export const press = (t: number) => { const u = (t - 2.6) % 5.2; return t < 2.6 || u > 2.3 ? 0 : Math.sin((u / 1.15) * 2 * Math.PI) * ss(0, 0.2, u) * ss(2.3, 1.95, u); };
export interface Under { y: number; dx: number; dz: number }
export interface RideIn { /** the rules' place, and where the board is while one lies or sits on it */ x: number; z: number; /** seconds on the feet (below 0: not up) */ t: number; lean: number; crouch: number; pitch: number; boost: number; skid: number; rail: number; wobble: number; /** 0 on the wave, 1 on flat water by the sand */ flat: number; /** and how it lies there */ yaw: number; /** 0 to 1: the wave is broken and spends itself: straight in before the white water */ spent: number; deck: Deck; at(x: number, z: number): Under; time: number }

export class Ride {
  /** the board's middle, its turn (0: straight to the beach, a quarter turn: along the wave), nose down, roll */
  readonly p = new THREE.Vector3(); yaw = 0; pitch = 0; roll = 0;
  /** how fast it goes over the water (m/s), how hard its rail works (-1: the one to the beach, 1: the one in the wave), how fast it goes down the face (m/s) */
  speed = 0; load = 0; fall = 0; /** how fast it turns (rad/s) */ turning = 0; /** where it is about to turn (rad, above 0: into the wave): head, shoulders and rail are there before the board is */ lead = 0; private goal = NaN;
  private q = new Eased(); private s = new Eased(); private a = new Eased(); private h = new Eased(); private n = new Eased(); private r = new Eased(); private ld = new Eased(); private was = [NaN, 0, 0]; private rate = [0, 0, 0];
  /** The board was here a moment ago, laid by somebody else (lying, sitting): go on from there. */
  from(x: number, y: number, z: number, yaw: number, pitch: number, roll: number, px: number, pz: number) { this.q.set(z - pz); this.s.set(x - px); this.a.set(yaw); this.h.set(y); this.n.set(pitch); this.r.set(roll); this.p.set(x, y, z); this.yaw = yaw; this.pitch = pitch; this.roll = roll; this.speed = 1.2; this.ld.set(0); this.was = [NaN, 0, 0]; this.rate = [0, 0, 0]; this.goal = NaN; this.lead = 0; }
  /** What it is after (height, nose, roll) a little ahead of time, for a spring runs behind whatever moves: a wave that sinks away left the board in the air. */
  private ahead(i: 0 | 1 | 2, to: number, w: number, dt: number) { const v = Number.isNaN(this.was[0]) || dt <= 0 ? 0 : clamp((to - this.was[i]) / dt, -3, 3); this.rate[i] = near(this.rate[i], v, dt, 16); this.was[i] = to; return to + (this.rate[i] * 1.5) / w; }
  step(dt: number, I: RideIn) {
    const { t, lean, deck: D } = I, on = 1 - I.flat, T = I.time;
    // ---- where on the face: a drop, a turn at the bottom, up again, then never quite still
    const drop = bell(0.25, 1.15, 2.3, t), trim = ss(1.3, 2.4, t), slow = Math.sin(T * 0.83) * 0.6 + Math.sin(T * 1.37 + 1.3) * 0.4, pump = press(t);
    const down = (0.44 + 0.42 * drop + trim * (0.17 * slow + 0.10 * pump) + 0.26 * lean - 0.12 * I.crouch + 0.22 * I.boost * Math.sign(I.rail || 1) + 0.12 * I.skid + 1.5 * ss(0, 0.7, I.spent)) * on;
    this.q.to(down, 4.2, dt); this.s.to((0.18 * Math.sin(T * 0.61 + 2) * trim - 0.10 * drop) * on, 3, dt); this.fall = this.q.v;
    // ---- which way: first nearly straight down, then along the wave; whoever goes down the face points down it, whoever climbs points up
    /* (along the wave is where the water neither rises nor falls: its crest trails back beside her; a little below that one goes fastest) */ const g = I.at(I.x + this.s.x, I.z + this.q.x), level = clamp(Math.atan2(Math.abs(g.dz) + 0.05, g.dx), 1.2, 2.0), course = 0.24 + (level - 0.34 - 0.24) * ss(0.55, 1.95, t) + 0.10 * bell(1.6, 2.2, 3.1, t) - (level - 0.95) * ss(0, 0.6, I.spent);
    const goal = (course - lean * (lean > 0 ? 0.46 : 0.17) - clamp(this.q.v * 0.42, -0.3, 0.12 + 0.28 * trim) + 0.05 * Math.sin(T * 1.1 + 0.4) * trim + 0.16 * I.skid * Math.sin(T * 21) + 0.05 * I.wobble * Math.sin(T * 8)) * on + I.yaw * I.flat; /* (first the rail, then the turn: the board follows a tenth of a second behind what it is told) */ this.goal = Number.isNaN(this.goal) ? goal : near(this.goal, goal, dt, 7); this.lead = near(this.lead, clamp(goal - this.a.x, -0.9, 0.9) * on, dt, 18); this.a.to(this.goal, 6.6, dt); this.yaw = this.a.x; this.turning = this.a.v * on;
    this.p.x = I.x + this.s.x; this.p.z = I.z + this.q.x;
    // ---- what the water does under it
    const f = Math.sin(this.yaw), c = Math.cos(this.yaw), L = D.len, W = D.wid, w = (x: number, z: number) => I.at(this.p.x + c * x + f * z, this.p.z - f * x + c * z).y, m = w(0, 0), nose = w(0, L * 0.34), tail = w(0, -L * 0.36), wl = w(W * 0.44, L * 0.12), wr = w(-W * 0.44, L * 0.12), tl = w(W * 0.42, -L * 0.2), tr = w(-W * 0.42, -L * 0.2);
    const along = Math.atan((nose - tail) / (L * 0.70)), across = Math.atan((wl - wr + tl - tr) / (W * 1.72));
    // (it planes: the nose is a little free of the water; standing back, forward, low: what the learner does)
    const chop = 0.012 * Math.sin(T * 9.1) * Math.sin(T * 3.3) + 0.009 * Math.sin(T * 14.3 + 1), n = clamp(-along * 0.70, -0.3, 0.27) - 0.03 * ss(0.4, 1.4, t) + 0.05 * I.pitch - 0.02 * I.crouch + chop, turn = clamp((this.lead * -0.5 + this.a.v * -0.09 + I.skid * 0.4 * I.rail) * on, -0.42, 0.42 - 0.40 * ss(0, 0.25, I.spent)), r = across * 0.90 + turn + (0.03 * Math.sin(T * 1.9) + 0.02 * Math.sin(T * 3.7 + 1)) * trim * on + 0.10 * I.wobble * Math.sin(T * 9);
    const fresh = Number.isNaN(this.was[0]); this.pitch = this.n.to(this.ahead(1, n * on, 15, dt), 15, dt); this.roll = this.r.to(this.ahead(2, clamp(r, -0.74, 0.74) * on + across * 0.6 * I.flat, 13, dt), 13, dt);
    // ---- how high: its rail one to three centimetres in the water, deeper the harder it works, its bottom never above it
    const sn = Math.sin(this.roll), low = (x: number, z: number) => sn * x - Math.sin(this.pitch) * z, sink = (g: number, x: number, z: number) => g - low(x, z), work = this.ld.to(clamp((this.roll - across * 0.9) * -1.7 + this.a.v * 0.22, -1, 1), 8, dt), up = Math.max(sink(wl, W * 0.44, L * 0.12), sink(tl, W * 0.42, -L * 0.2)), dn = Math.max(sink(wr, -W * 0.44, L * 0.12), sink(tr, -W * 0.42, -L * 0.2)); this.load = work;
    const want = Math.min(Math.max(up, dn) - 0.026 - 0.036 * Math.abs(work), m + 0.004 - 0.02 * trim * on, dn + 0.045, sink(tail, 0, -L * 0.36) + 0.02 - 0.06 * trim * on) - 0.004 * Math.sin(T * 7.3);
    if (fresh) this.was[0] = want; this.p.y = this.h.to(this.ahead(0, want, 28, dt), 28, dt);
    // (two feet land on it: it gives a little, tail first, and comes up again)
    { const k = bell(0.28, 0.38, 0.74, t) * on; this.p.y -= 0.034 * k; this.pitch -= 0.075 * k; this.roll += 0.035 * Math.sin(k * 5) * k; }
    // On the steep advanced wave the crest can rise faster than the
    // spring during the pop. Keep the centre of the hull in contact and
    // the deck above water, with enough travel for the rail to bite.
    const contact = clamp(this.p.y, m - D.thick * .72, m + .008);
    this.h.x += contact - this.p.y;
    this.p.y = contact;
    this.speed = near(this.speed, (3.1 + 1.1 * ss(0.3, 1.2, t) + 0.7 * trim * (0.5 + 0.5 * slow) + clamp(this.q.v, -0.8, 1.2) * 1.1 + 0.9 * I.boost - 1.2 * I.skid) * on + 0.5 * I.flat, dt, 2.6);
  }
}
