// The learner's own feet, and those of whoever walks close by. The figure says when a foot comes down (hero-move.ts sets each
// on the ground and keeps it there), the place says on what.
import type { Desk } from "./desk";
import type { GroundKind, Shoe } from "./bank";

/** What the feet have to tell. */
export interface Walker { down(s: number): boolean }
export interface Moment { /** m/s */ speed: number; /** off the ground: how fast up or down (m/s), or null */ air: number | null; ground: GroundKind; /** in the water up to the ankles or deeper: the game's own splashes are heard there */ wet: boolean; /** how much of them is in leaves (0 to 1) */ leaves: number }
/** how loud the ground is under somebody's foot, against paving (dB) */
const LOUD: Record<GroundKind, number> = { paving: 0, asphalt: -1, sand: -3, wood: 2, grass: -4, tile: 0, boards: 1, shingle: -3, slate: -3, gravel: -3, brick: -3, deck: -3, damp: -2, carpet: -6 };
export const STEP = -14;
// From the hotel block's southeast corner (town/ground.ts) to the headland.
export const byHotel = (x: number, z: number) => x <= -74 && z <= -13;
// A heel can be much sharper than the average level of a step suggests. Keep
// even the hardest landings below the breakers all the way from the front door.
const shorePeak = (x: number, z: number) => z < -59.5 || byHotel(x, z) ? -25 : undefined;
export class Feet {
  private was = [true, true]; private last = [0, 0]; private up = 0; private flew = false; private fell = 0; private leaf = 0; /** how many steps have been heard, for the checks */ count = 0;
  constructor(private desk: Desk, readonly shoe: Shoe) {}
  /** what they will walk on soon */
  want(...g: GroundKind[]) { this.desk.store.first(...g.flatMap((k) => ["walk", "run", "land"].map((w) => `${k}-${this.shoe}-${w}`))); }
  /** A pause, a ride or a swim can hide a whole stride (or a landing). */
  rest() { this.was[0] = this.was[1] = true; this.flew = false; this.up = this.fell = 0; }
  update(dt: number, w: Walker, m: Moment, outdoors = true) {
    if (m.wet) { this.rest(); return; }
    const now = this.desk.ctx.currentTime, d = this.desk, loud = STEP + LOUD[m.ground], peak = outdoors ? shorePeak(d.ear.x, d.ear.z) : undefined;
    if (m.air !== null) { if (!this.flew && m.air > 0.5) d.shot("push", loud - 3, { rank: 1 }); this.flew = true; this.up += dt; this.fell = Math.min(0, m.air); this.was[0] = this.was[1] = true; return; }
    if (this.flew) { this.flew = false; const hard = Math.min(1, this.up / 0.55); this.up = 0; this.last[0] = this.last[1] = now + (m.speed > 0.6 ? 0 : 0.35); /* (whoever stands after it only settles) */ this.was[0] = w.down(0); this.was[1] = w.down(1); if ((hard > 0.15 || this.fell < -1) && d.shot(`${m.ground}-${this.shoe}-land`, loud + 1 + 4 * hard, { peak, rank: 1 })) this.count++; return; }
    for (const s of [0, 1]) {
      const on = w.down(s); if (on && !this.was[s] && now - this.last[s] > 0.16 && m.speed > 0.05) {
        // (a foot that is only set right while one stands is silent; the town's usual pace is 4.4 m/s, a sprint 7.4)
        const run = m.speed > 2.7, k = run ? Math.min(5, Math.max(-1, 0.5 + (m.speed - 4.4) * 1.2)) : m.speed > 0.5 ? Math.max(-4, (m.speed - 1.6) * 2.4) : -8; if (d.shot(`${m.ground}-${this.shoe}-${run ? "run" : "walk"}`, loud + k, { peak, rank: 1, side: s ? 0.09 : -0.09, rate: 1 + Math.min(0.06, m.speed * 0.008) })) this.count++; this.last[s] = now;
      } this.was[s] = on;
    }
    // through a hedge: the faster, the more often
    this.leaf -= dt; if (m.speed > 0.05 && m.leaves > 0.08 && this.leaf < 0) { d.shot("brush", -17 + 9 * Math.min(1, m.leaves), { rank: 0.8, rate: 0.9 + 0.25 * m.leaves }); this.leaf = (0.36 - 0.18 * m.leaves) * (0.6 + Math.random() * 0.8); }
  }
}
/** Whoever walks close by: at most two of them, each step where they are. */
export class Others {
  private by = new WeakMap<object, { x: number; z: number; d: number; v: number }>();
  constructor(private desk: Desk, private shoe: Shoe) {}
  update(dt: number, people: readonly { x: number; z: number }[], ground: (x: number, z: number) => GroundKind) {
    const e = this.desk.ear; let n = 0; for (const p of people) {
      const near = Math.hypot(p.x - e.x, p.z - e.z); if (near > 11) { this.by.delete(p); continue; } let q = this.by.get(p); if (!q) { this.by.set(p, (q = { x: p.x, z: p.z, d: Math.random() * 0.6, v: 0 })); continue; }
      const go = Math.hypot(p.x - q.x, p.z - q.z); q.x = p.x; q.z = p.z; if (go > 1.2 || dt <= 0) continue; q.v += (go / dt - q.v) * Math.min(1, dt * 6); if (q.v < 0.35) continue; q.d += go; if (q.d < 0.62 + q.v * 0.07) continue; q.d = 0; if (n++ > 1) continue;
      const g = ground(p.x, p.z); this.desk.shot(`${g}-${this.shoe}-walk`, STEP + LOUD[g] - 4, { peak: shorePeak(p.x, p.z), at: { x: p.x, z: p.z }, near: 1.6, far: 11, dull: 4200, rank: 0.3, rate: 0.86 + ((p.x * 7.3) % 0.2) });
    }
  }
}
