// The learner's feet in the game itself while the town is drawn in the realistic look: where this town's own shapes let
// them go, how high the floor is under them, a pace for stairs, and a jump as in life. Game.ts asks for it each frame
// (`Cinematic.feet`) and goes by its own walls, ledges and floors wherever the answer is no: in rooms and on rides, in the
// deep sea and the hotel's pool, west of the town, and in every other style.
import * as THREE from "three";
import { Hop } from "../movement";
import { floorY, SHORE } from "../water";
import type { NavGrid } from "../nav";
import { planDrop, planRise, rising, type Rise } from "./climb";
import { Brake, PULL, STEP, WIDE, FACE, keepOff, leap, level, onStairs, shove, turnTo, wallAhead, type Ground } from "./play";
import { groundY } from "./town/ground";
import { UP } from "./town/basin";
import { POOL } from "./town/props";
import { isWest } from "./west/plan";
import { LEAPS } from "./west/where";
import { townWays } from "./town/solid";
import { NO } from "./town/ways";
import { CELL } from "./walkable";

type Car = { x: number; z: number; rot: number; model: string };
/** The street's own height, as if nobody had built the bandstand on it: what the game takes for the ground. */
export const street = (x: number, z: number) => (Math.abs(x - 30) < 5 && z > -35 && z < -23 ? 0.152 : z < -80 && groundY(x, z) > 0.5 ? 0 /* (the lighthouse island: the game counts its height from the sea) */ : groundY(x, z));
/** level ground with nothing on it */
const NOWHERE: Ground = { resolve() {}, height: (x, z) => street(x, z), free: () => 1 };
const ease = (a: number, b: number, k: number) => a + (b - a) * (1 - Math.exp(-k));

/** The game's jump, in this look as in life: half a metre high, gravity as on earth, a moment's crouch before it; no
 *  somersaults. Where the look is not drawn it is the game's own again. */
class LifeHop extends Hop {
  placed = true; // until the first step or picture gives us the new coordinates
  private ready = 0; private again = 0;
  /** on their way up onto something, or down from it */ rise: Rise | null = null; /** how high over the street its start is */ low = 0;
  constructor(private life: () => boolean, private leap: () => number, private plan: () => Rise | null) { super(); }
  /** down for the jump, not off yet */
  get crouch() { return this.ready > 0; }
  override start() { if (!this.life()) return super.start(); if (this.air || this.ready > 0) return false; const r = this.placed ? null : this.plan(); if (r) return this.go(r); this.ready = 0.14; return true; }
  /** a step up or down begins */
  go(r: Rise) { this.rise = r; this.air = true; this.vy = 0; return true; }
  override flip() { if (!this.life()) return super.flip(); this.again = 0.2; return false; } // (just before landing: on into the next)
  override land(ground = 0) { this.placed = true; this.rise = null; super.land(ground); this.ready = this.again = 0; }
  override clearance(dt: number) { if (!this.life()) return super.clearance(dt); if (this.rise || !this.air || this.vy <= 0) return this.y; const t = Math.min(dt, this.vy / PULL); return this.y + t * (this.vy - 0.5 * PULL * t); }
  override update(dt: number, ground = 0, continuous = false) {
    if (!this.life()) { this.ready = this.again = 0; return super.update(dt, ground, continuous); }
    if (this.rise) { const r = this.rise; this.squash = 0; this.y = this.low + rising(r).y; if (r.t < r.T) return 0; this.rise = null; this.air = false; this.y = ground > this.y - 0.2 && ground < this.y + 0.2 ? ground : this.y; this.ground = this.y; return r.kind ? 0.12 : 0.2; }
    const was = this.ground; let landed = 0; this.ground = ground; this.again = Math.max(0, this.again - dt); this.squash = 0; if (this.ready > 0 && (this.ready -= dt) <= 0) { dt = -this.ready; this.ready = 0; this.air = true; this.vy = this.leap(); }
    if (!this.air) { if (!continuous && ground < Math.min(this.y, was) - STEP - 0.02) { this.air = true; this.vy = 0; } else this.y = ground > this.y ? Math.min(ground, this.y + Math.max(0.6 * dt, (ground - this.y) * Math.min(1, dt * 18))) : Math.max(ground, this.y - Math.max(4 * dt, (this.y - ground) * Math.min(1, dt * 30))); }
    if (this.air) { this.y += this.vy * dt - 0.5 * PULL * dt * dt; this.vy -= PULL * dt; if (this.y <= ground && this.vy < 0.4) { landed = Math.max(0.05, Math.min(1, -this.vy / 4.4)); this.y = ground; this.vy = 0; this.air = false; if (this.again > 0) { this.again = 0; this.ready = 0.07; } } }
    return landed;
  }
}

export class Feet {
  truck?: () => import("./drive/truck").TruckPose | null;
  readonly hop: LifeHop; /** the town's ground, once it is built; whether they are out in the town, whether this look draws where they are */ ground: Ground | null = null; out = false; life = false; /** what else is in the way there: cars that stand, cars that drive, people */ parked: () => Car[] = () => []; cars: () => Car[] = () => []; people: () => { x: number; z: number; r: number }[] = () => []; private p = new THREE.Vector3(); private y = 0; private from = 0; private dir = 0; private speed = 0; /** how fast they really went; which way the figure faces; a wall they run at brakes them */ private real = 0; private facing = 0; readonly brake = new Brake(); get stopped() { return this.brake.now; } private face: { d: number; x: number; z: number } | null = null; private o = { x: 0, z: 0 };
  constructor() { this.hop = new LifeHop(() => this.life, () => leap(isWest(this.p.x, this.p.z) ? LEAPS : this.out && this.ground ? this.ground : NOWHERE, this.p.x, this.p.z, street(this.p.x, this.p.z) + this.hop.y, this.dir, this.speed).up, () => { const g = this.out ? this.ground : null, p = this.p; if (!g || !this.here(p.x, p.z)) return null; const s = street(p.x, p.z); if (Math.abs((g.floor?.(p.x, p.z) ?? 99) - s - this.hop.y) > 0.2) return null; /* (in the sea the game's floor is not this town's) */ const r = this.local(planRise(g, p.x, p.z, s + this.hop.y, this.real > 0.4 ? this.dir : this.facing, this.real)); if (r) this.hop.low = this.hop.y; return r; }); }
  /** Let the game take over when the front of the body reaches the wading limit.
   * Otherwise the cinematic brake can stop a wader short of the handoff on the
   * island rocks. Keep the boards of the pier to their end. */
  here(x: number, z: number) { return this.out && !!this.ground && x > -109.5 && x < 181 && (z > SHORE.limit + WIDE || (z > -88 && x > -42 && x < -18)) && z < 94 && !POOL.some(([a, b, c, d]) => x > a - 1.3 && x < c + 1.3 && z > b - 1.3 && z < d + 1.3); } // (as far as one can wade, and El Muelle's deck to its end)
  /** Before the boat exit starts, check the landing against the pier we actually draw. */
  canStepOnDeck({ x, y, z }: THREE.Vector3) {
    const floor = this.ground?.floor?.(x, z);
    return floor != null && Math.abs(floor - y) <= STEP && (this.ground?.room?.(x, z, floor) ?? WIDE) >= WIDE;
  }
  /** The game saves x and z, but the jump starts at street level. Find the standing
   * surface again before either the first move or a jump from rest at the new place. */
  private arrive(x: number, z: number, dir: number) {
    const h = this.hop, g = this.ground;
    h.placed = false;
    this.speed = this.real = 0; this.dir = this.facing = dir; this.brake.off();
    const s = street(x, z), f = g?.floor?.(x, z);
    if (f != null && !h.air && h.y === 0 && f > s + STEP && (g?.room?.(x, z, f) ?? 0) >= WIDE - 0.02) h.y = h.ground = f - s;
    this.p.set(x, s + h.y, z);
  }
  /** Only move() advances a climb. Where the game takes over (e.g. by the pool), do an ordinary jump or fall. */
  private local(r: Rise | null) {
    if (!r) return null;
    const n = Math.ceil(r.to / 0.05);
    for (let i = 1; i <= n; i++) if (!this.here(r.x + r.X * r.to * i / n, r.z + r.Z * r.to * i / n)) return null;
    return r;
  }
  /** Goes on from `a` to `p`, or as far as this town lets them: round what stands there, up and down its steps. `up`: how high their feet get in this frame. */
  move(a: THREE.Vector3, p: THREE.Vector3, up: number, dt: number): void {
    if (this.hop.placed) { this.arrive(a.x, a.z, this.facing); up = Math.max(up, this.hop.y); }
    const g = this.ground!, r = this.hop.rise; if (r) { r.t += dt; const w = rising(r); p.x = this.p.x = r.x + r.X * w.s; p.z = this.p.z = r.z + r.Z * w.s; this.real = w.v; this.brake.off(); /* (the street under them may lie higher or lower there) */ this.hop.low += street(a.x, a.z) - street(p.x, p.z); return; }
    const air = this.hop.air, q = this.p, s = street(a.x, a.z); let dx = p.x - a.x, dz = p.z - a.z; const d = Math.hypot(dx, dz), f = g.floor?.(a.x, a.z) ?? null; q.set(a.x, s + up, a.z);
    // (put down by the game where something stands in this town: out of it, onto the nearest open ground)
    if (!air) { if (f !== null && f > q.y && f < q.y + 0.6) q.y = f; if ((g.room?.(q.x, q.z, q.y) ?? 1) < 0.05) { g.near?.(q, WIDE); q.y = g.floor?.(q.x, q.z) ?? q.y; } }
    if (d > 1e-5) this.dir = Math.atan2(dx, dz); this.speed = d / Math.max(dt, 1e-3);
    if (!air && this.speed > 0.9) { const k = onStairs(g, q.x, q.z, q.y, this.dir), w = this.speed > 5 ? 2.4 : 1.8, m = 1 + (w / this.speed - 1) * k; if (m < 1) { dx *= m; dz *= m; } }
    this.face = null; if (air || this.speed <= 0.6) this.brake.off(); else { const c = wallAhead(g, q.x, q.z, q.y, this.dir), k = this.brake.step(dt, c, this.speed); if (this.stopped) { dx *= k; dz *= k; this.face = { d: c + 0.4, x: FACE.x, z: FACE.z }; } if (this.speed < 2.4 && Math.abs(q.y - s - this.hop.y) < 0.2 && Math.abs(turnTo(this.facing, this.dir)) < 0.5) { const d = this.local(planDrop(g, q.x, q.z, q.y, this.dir, this.real)); if (d) { this.hop.low = this.hop.y; this.hop.go(d); return this.move(a, p, up, dt); } } }
    const x = q.x, z = q.z;
    g.move?.(q, dx, dz, WIDE, air ? 0.12 : STEP, shove(dx, dz, dt, air));
    if (!air) {
      keepOff(g, q, this.speed, dt);
      // The sidestep round a post and the extra space for arms can add up in one
      // frame. Ease along the resolved step, never across the obstacle toward it.
      const side = Math.abs((q.x - x) * Math.cos(this.dir) - (q.z - z) * Math.sin(this.dir));
      if (side > 3 * dt) {
        const k = 3 * dt / side, X = x + (q.x - x) * k, Z = z + (q.z - z) * k;
        if (g.floor?.(X, Z) != null && (g.room?.(X, Z, q.y, STEP) ?? 0) >= WIDE - 0.02) {
          q.x = X; q.z = Z;
        }
      }
    }
    p.x = q.x; p.z = q.z; this.real = Math.hypot(p.x - a.x, p.z - a.z) / Math.max(dt, 1e-3);
  }
  /** How high the floor is over the street there, for feet at `y`; or null: as the game has it. */
  floor(x: number, z: number, y: number): number | null { const s = street(x, z), f = this.ground?.floor?.(x, z) ?? null; return f === null || f > s + Math.max(0, y, this.hop.y) + STEP + 0.02 ? null : f - s >= 0.16 ? f - s : floorY(x, z) > 0 ? Math.max(0, f - s) : null; } // (the game's piers are higher than its streets; here the street's height already is the boards')
  /** whether they are in the hotel's pool (the game knows how deep it is; it lies as much higher here as the pavements) */
  pool(x: number, z: number) { return this.out && POOL.some(([a, b, c, d]) => x > a && x < c && z > b && z < d); }
  /** Where to draw them: their height in this town, gently over its steps; and what the figure has to know of a jump. */
  stand(dt: number, x: number, z: number, dir: number, fresh: boolean): { y: number; floor: number; air: { up: number; vy: number } | null } {
    if (this.hop.placed && this.here(x, z)) this.arrive(x, z, dir);
    this.facing = dir; if (this.hop.rise && !fresh) { const y = (this.y = street(x, z) + this.hop.y); this.from = this.hop.y; return { y, floor: this.ground?.floor?.(x, z) ?? y, air: null }; }
    if (this.pool(x, z)) { const y = this.hop.y + UP; this.y = fresh ? y : ease(this.y, y, dt * 10); this.from = this.hop.y; return { y: this.y, floor: Math.min(this.y, -0.6), air: this.hop.air ? { up: Math.max(0, this.y + 0.6), vy: this.hop.vy } : null }; }
    if (isWest(x, z)) { /* (out there the floors are the game's own: stairs, deck, water) */ const h = this.hop, y = street(x, z) + h.y; this.speed = fresh ? 0 : Math.hypot(x - this.p.x, z - this.p.z) / Math.max(dt, 1e-3); this.p.set(x, y, z); this.dir = dir; this.y = fresh ? y : h.air ? this.y + (h.y - this.from) : ease(this.y, y, dt * 16); this.from = h.y; return { y: this.y, floor: this.y - (h.air ? Math.max(0, h.y) : 0), air: h.air ? { up: Math.max(0, h.y), vy: h.vy } : h.crouch ? { up: 0, vy: 0 } : null }; }
    const g = this.ground ?? NOWHERE, h = this.hop, s = street(x, z), at = s + Math.max(0, h.y), floor = g.height(x, z, at + 0.02); if (!h.air) this.y = fresh ? floor : ease(this.y, level(g, x, z, dir, floor), dt * 14); else this.y = fresh ? at : ease(this.y + (h.y - this.from), at, dt * 9); this.from = h.y; this.y = Math.max(this.y, floor - (h.air ? 0.02 : 0.35));
    return { y: this.y, floor, air: h.air ? { up: Math.max(0, this.y - floor), vy: h.vy } : h.crouch ? { up: 0, vy: 0 } : null };
  }
  /** The wall, rail or bench right beside them: how far off, and which way leads away from it (feet and hands keep out of it: hero-move.ts). */
  beside(x: number, z: number, y: number): { d: number; x: number; z: number } | null { const g = this.ground; if (!g?.room || !this.here(x, z)) return null; const d = g.room(x, z, y, STEP, this.o), f = this.face; if (f) return d < 0.485 ? { d: Math.min(d, f.d), x: f.x, z: f.z } : f; const l = Math.hypot(this.o.x, this.o.z); return d > 0.485 || l < 0.4 ? null : { d, x: this.o.x / l, z: this.o.z / l }; }
  /** A car of this town's traffic in the way of somebody who goes towards (dx, dz): they wait for it (Game.ts, walking by itself). */
  carInWay(x: number, z: number, dx: number, dz: number) { return this.cars().some((c) => { const a = c.x - x, b = c.z - z, on = a * dx + b * dz; return on > 0 && on < 4.2 && Math.abs(a * dz - b * dx) < 2.6; }); }
  /** Whoever stands or sits there (who strolls by is gone before one gets there). By a door they would close the way: there one goes round them (town/solid.ts). */
  private standing() { const now = performance.now(), l = this.people().map(({ x, z }) => ({ x, z })); if (now - this.when > 400) { this.when = now; this.were = this.are; this.are = l; } return l.filter((p, i) => { const q = this.were[i]; return !q || Math.hypot(p.x - q.x, p.z - q.z) < 0.06; }); }
  private when = -1e9; private were: { x: number; z: number }[] = []; private are: { x: number; z: number }[] = [];
  /** The same way with fewer corners, as somebody would go who sees where they are going: straight on wherever a body has room (this town's map is finer than the game's), unless the way there is dearer (along the roadway, close past doors) or somebody stands in it. */
  private straight(L: [number, number][], nav: NavGrid): [number, number][] {
    const W = townWays(), cost = (x: number, z: number) => { const i = nav.idx(x, z); return i < 0 ? 9 : nav.cost[i]; }, others = [...(nav.dynamicObstacles?.() ?? [])].map((o) => ({ ...o, s: Math.sin(o.heading), c: Math.cos(o.heading) }));
    const clear = (a: [number, number], b: [number, number], most: number) => {
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / 0.12)); if (d > 45) return 1e9; let y = W.floor(...a), sum = 0; if (y === null) return 1e9;
      for (let i = 1; i < n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n, f = W.floor(x, z), end = Math.min(i, n - i) * 0.12 < 0.6; if (f === null || Math.abs(f - y) > 0.3 || (sum += (cost(x, z) * d) / n) > most || W.room(x, z, f, STEP) < (end ? 0.34 : 0.46)) return 1e9; y = f; if (!end) for (const o of others) { const X = x - o.x, Z = z - o.z; if (Math.abs(X) < 4 && Math.abs(Z) < 4 && Math.max(Math.abs(X * o.s + Z * o.c) - o.hl, Math.abs(X * o.c - Z * o.s) - o.hw) < 0.55) return 1e9; } }
      return sum;
    };
    // (what each piece costs as it is; then from each corner to the furthest one that can be had straight for no more)
    const bill = L.map(() => 0); for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / 0.25)); let s = 0; for (let q = 0; q < n; q++) s += (cost(a[0] + ((b[0] - a[0]) * (q + 0.5)) / n, a[1] + ((b[1] - a[1]) * (q + 0.5)) / n) * d) / n; bill[i] = bill[i - 1] + s; }
    const out = [L[0]]; for (let i = 0; i < L.length - 1; ) { let j = L.length - 1; while (j > i + 1 && clear(L[i], L[j], bill[j] - bill[i] + 0.2) > 1e8) j--; out.push(L[j]); i = j; }
    // (where somebody stands on a corner of it: past them, on the side the corner is)
    for (let i = 1; i < out.length - 1; i++) for (const q of this.people()) { const [x, z] = out[i], [a, b] = [out[i + 1][0] - out[i - 1][0], out[i + 1][1] - out[i - 1][1]], l = Math.hypot(a, b) || 1; if (Math.hypot(x - q.x, z - q.z) > 0.75) continue; const side = (z - q.z) * a - (x - q.x) * b < 0 ? -1 : 1; for (const s of [side, -side]) { const X = q.x - (b / l) * 0.8 * s, Z = q.z + (a / l) * 0.8 * s, f = W.floor(X, Z); if (f !== null && W.room(X, Z, f, 0.3) > 0.36) { out[i] = [X, Z]; break; } } }
    return out;
  }
  /** The way for the guide's trail and for walking by itself: over this town's open ground instead of the game's; round whoever stands about and what is parked. */
  roads(nav: NavGrid, doors: { x: number; z: number }[] = []) {
    const m = townWays().m, w = m.w, h = m.h, foot = new Uint8Array(w * h), room = (i: number) => (m.high[i] === NO ? 0 : Math.min(m.wall[i], m.low[i])), cell = (x: number, z: number) => Math.floor((z - m.z0) / CELL) * w + Math.floor((x - m.x0) / CELL), st = [cell(0, -8)];
    // (all that is reached on foot from the main street)
    foot[st[0]] = 1; while (st.length) { const i = st.pop()!, j = i % w; for (const d of [-1, 1, -w, w]) { const q = i + d; if (q < 0 || q >= w * h || foot[q] || (d === -1 && !j) || (d === 1 && j === w - 1) || room(q) < 31 || Math.abs(m.high[q] - m.high[i]) > 30) continue; foot[q] = 1; st.push(q); } }
    const ours = (x: number, z: number) => x > -109 && x < 181 && z > -70 && z < 94 && !POOL.some(([a, b, c, d]) => x > a - 2 && x < c + 2 && z > b - 2 && z < d + 2);
    // keepOff() steers a running learner 46 cm away from walls. Leave that space at turns.
    const B = nav.blocked, C = nav.cols;
    for (let i = 0; i < B.length; i++) {
      const [x, z] = nav.center(i);
      if (!ours(x, z)) continue;
      const q = cell(x, z);
      B[i] = foot[q] && room(q) >= 46 ? 0 : 1;
    }
    // a fence between two open places: the one nearer to it is closed, or the way would lead through it
    for (let i = 0; i < B.length; i++) for (const d of [1, C]) { const q = i + d; if (B[i] || q >= B.length || B[q] || (d === 1 && q % C === 0)) continue; const [x, z] = nav.center(i), [X, Z] = nav.center(q); if (!ours(x, z) || !ours(X, Z)) continue; for (let t = 1; t < 10; t++) if (!foot[cell(x + ((X - x) * t) / 10, z + ((Z - z) * t) / 10)]) { B[room(cell(x, z)) < room(cell(X, Z)) ? i : q] = 1; break; } }
    // (not close along a house's front, past its door, unless one wants to go in: whoever walks up to a door goes in)
    for (const d of doors) for (let i = 0; i < B.length; i++) { const [x, z] = nav.center(i); if (Math.abs(x - d.x) < 1.9 && Math.abs(z - d.z) < 1.9 && Math.hypot(x - d.x, z - d.z) < 1.9) nav.cost[i] = Math.max(nav.cost[i], 8); }
    // Check shortcuts *before* NavGrid drops the intermediate corners. A post between two
    // metre-grid centres can otherwise disappear from the path before straight() sees it.
    const blocked = nav.blockedLine;
    nav.blockedLine = (ax, az, bx, bz) => {
      if (blocked?.(ax, az, bx, bz)) return true;
      const n = Math.ceil(Math.hypot(bx - ax, bz - az) / (CELL / 2));
      for (let i = 1; i < n; i++) {
        const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
        if (ours(x, z) && room(cell(x, z)) < 45) return true;
      }
      return false;
    };
    // A diagonal can graze an obstacle even with both neighbouring cells free.
    // Remember such edges once, rather than sampling again at each search.
    const edges = new Uint8Array(B.length), step = nav.blockedStep;
    // Index offset, forward direction and reverse direction in NavGrid.path (E, S, SE, SW).
    const directions = [[1, 0, 1], [C, 2, 3], [C + 1, 4, 7], [C - 1, 6, 5]];
    for (let i = 0; i < B.length; i++) {
      if (B[i]) continue;
      const [x, z] = nav.center(i);
      if (!ours(x, z)) continue;
      for (const [d, a, b] of directions) {
        const j = i + d;
        if (j >= B.length || B[j]) continue;
        const [X, Z] = nav.center(j);
        if (Math.abs(X - x) > nav.cell || !ours(X, Z) || !nav.blockedLine(x, z, X, Z)) continue;
        edges[i] |= 1 << a;
        edges[j] |= 1 << b;
      }
    }
    nav.blockedStep = (i, d) => !!(edges[i] & (1 << d)) || !!step?.(i, d);
    const path = nav.path.bind(nav); nav.path = (...a) => { const L = path(...a); return L && this.ground ? this.straight(L, nav) : L; };
    const own = nav.dynamicObstacles; nav.dynamicObstacles = () => [...(own?.() ?? []), ...(this.ground ? [...this.standing().filter((p) => !doors.some((d) => Math.hypot(p.x - d.x, p.z - d.z) < 3)).map((p) => ({ x: p.x, z: p.z, heading: 0, hl: 0, hw: 0 })), ...this.parked().map((c) => ({ x: c.x, z: c.z, heading: c.rot + Math.PI / 2, hl: 2.1, hw: 0.9 }))] : [])];
  }
}
