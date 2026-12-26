// The game's own passers-by in this look: whoever strolls through the town, stands about or sits, for whom a car stops and
// whom it startles, is one of the townspeople (folk.ts) at exactly the game's place, their feet going with the way they
// make. Those the town has sitting or standing at the same spot anyway are not made twice. And the town's further people,
// whom the game does not know, get out of a car's way by themselves.
import * as THREE from "three";
import { perifoneoRoute } from "../../ads/truck";
import type { Walker } from "../../ambient";
import { rng } from "../kit";
import type { Folk, One, Spot } from "../folk";
import type { Leash } from "../life/part";
import type { Ambient } from "../../ambient";

const MEN = ["luis", "rene", "mark", "beto", "gael"], WOMEN = ["ana", "sophie", "ines", "pili", "lucy"], wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
interface Led { w: Walker; o: One; x: number; z: number; /** how long ago something startled them (s) */ since: number }
/** A car people keep clear of: middle, heading, half its length and width, how fast it goes; `room`: how far off its side they keep (m). */
export interface Danger { x: number; z: number; h: number; hl: number; hw: number; v: number; room?: number; truck?: boolean }

// A truck following its fixed course cannot stop. Step clear of the street it is about to take, including the
// swing of its bumpers round a bend. Its current heading alone would send people into the next street.
function course() {
  const p = perifoneoRoute().getPoints(8);
  return p.slice(1).map((b, i) => {
    const { x, z } = p[i], d = Math.hypot(b.x - x, b.z - z);
    return { x, z, s: (b.x - x) / d, k: (b.z - z) / d, d };
  });
}
let streets: ReturnType<typeof course> | undefined;
export function aside(c: Pick<Danger, "x" | "z" | "h">, x: number, z: number, dx: number, dz: number, dt: number, ground?: import("../play").Ground): [number, number] {
  const u = x - c.x, w = z - c.z;
  if (u * u + w * w > 81 || u * Math.sin(c.h) + w * Math.cos(c.h) < -3.1) return [dx, dz];
  let s = 0, k = 0, b = 0, best = 2.4 ** 2, bend = false;
  for (const p of streets ??= course()) {
    const a = (x - p.x) * p.s + (z - p.z) * p.k, side = (x - p.x) * p.k - (z - p.z) * p.s;
    const d = (a - clamp(a, 0, p.d)) ** 2 + side * side;
    if (d >= best) continue;
    best = d; b = side; s = p.s; k = p.k; bend = a < 2 || a > p.d - 2;
  }
  if (!s && !k) return [dx, dz];
  // Beside a post or a stall the nearer pavement can be out of reach. Cross to the inside while there is time.
  let sign = b < -0.001 ? -1 : 1;
  if (ground && sign < 0 && b > -1.25 && u * u + w * w > 16) {
    const d = 1.4 + b, X = x - d * k, Z = z + d * s;
    if ((ground.room?.(X, Z, 0.15) ?? 1) < 0.3) sign = 1;
  }
  const room = bend && sign < 0 ? 2.05 : 1.49;
  const need = Math.min(2.6 * dt, room - sign * b);
  const move = sign * Math.max(0, need - sign * (dx * k - dz * s));
  return [dx + k * move, dz - s * move];
}
export class Walkers {
  private truck?: Danger;
  private led: Led[] = []; private all: Led[] = []; private theirs = new Set<One>(); private off = new Map<One, { x: number; z: number; v: number }>();
  /** every car that is about: nobody stands in one */ cars: readonly Danger[] = [];
  /** `known`: where the game's own people stand (a car stops for them, so they need not step aside) */
  constructor(readonly folk: Folk, ambient: Ambient, known: readonly { x: number; z: number }[]) {
    const W = ambient["walkers"], r = rng(311), spots = folk.people.slice(), here = known.map((k) => spots.find((o) => !o.s.way && Math.hypot(o.x - k.x, o.z - k.z) < 1.2)), pick = <T>(a: T[]) => a[Math.floor(r() * a.length)];
    for (const o of here) if (o) this.theirs.add(o);
    for (const w of W) {
      const p = w.ch.root.position, L = w.look, man = !w.female; if (w.kind !== "walk") { const q = spots.find((o) => !o.s.way && !o.s.act && Math.hypot(o.x - p.x, o.z - p.z) < 1.5 && !this.theirs.has(o)); if (q) { this.theirs.add(q); continue; } if (w.kind === "sit") continue; }
      const who = pick(man ? MEN : WOMEN), move = w.kind === "walk" ? (man ? "walkA" : pick(["walkB", "walkC"])) : pick(["talkA", "talkB", "shift", "hip"]), s: Spot = { who, x: p.x, z: p.z, rot: w.heading, move, t: r() * 9, size: 0.96 + r() * 0.07, wear: { skin: L?.skin, hair: L?.hair.color, top: L?.top, bottom: L?.bottom }, print: [pick([0, 0, 1, 2, 3, 5]), who === "ana" || who === "ines" ? 2 : 0, pick(["#fff1da", "#20303c", "#c23b6e", "#1f7f7c", "#f0b63c"])] };
      if (w.kind === "walk") { s.way = [[p.x, p.z], [p.x + 1, p.z]]; s.led = (o, dt) => this.follow(l, o, dt); } const o = folk.add(s); if (!o) continue; this.theirs.add(o); const l: Led = { w, o, x: p.x, z: p.z, since: 9 }; o.x = p.x; o.z = p.z; o.rot = w.heading; this.all.push(l); if (w.kind === "walk") { this.led.push(l); this.leash(l); }
    }
  }
  /** the game moves them by its own steps: the figure goes there, looks where it goes, and its legs keep the pace */
  private follow(l: Led, o: One, dt: number) {
    const p = l.w.ch.root.position, dx = p.x - l.x, dz = p.z - l.z, far = Math.hypot(dx, dz); l.x = p.x; l.z = p.z; if (far > 2) { o.x = p.x; o.z = p.z; o.v = 0; o.rot = l.w.heading; return; }
    // (a hand's breadth late, so that a step aside or a shove by the game is a step here too)
    const k = 1 - Math.exp(-dt * 11); let mx = (p.x - o.x) * k, mz = (p.z - o.z) * k;
    if (this.truck) {
      [mx, mz] = aside(this.truck, o.x, o.z, mx, mz, dt);
      const f = Math.max(1, Math.hypot(mx, mz) / (dt * 3.2));
      mx /= f; mz /= f;
    }
    const v = Math.hypot(mx, mz) / dt; o.x += mx; o.z += mz; const hop = l.w.hop !== undefined; o.v += (Math.min(3.2, v) - o.v) * (1 - Math.exp(-dt * (hop ? 20 : 9))); if (o.v < 0.03) o.v = 0;
    // (the cars of this look are a little longer than the game's: whoever waits before one or walks round it keeps a hand's breadth from its bodywork)
    for (const c of this.cars) { const cx = o.x - c.x, cz = o.z - c.z; if (Math.abs(cx) > 4 || Math.abs(cz) > 4) continue; const s = Math.sin(c.h), q = Math.cos(c.h), a = cx * s + cz * q, b = cx * q - cz * s, da = c.hl + 0.3 - Math.abs(a), db = c.hw + 0.3 - Math.abs(b); if (da <= 0 || db <= 0) continue; if (da < db) { const e = Math.sign(a) * da; o.x += s * e; o.z += q * e; } else { const e = Math.sign(b) * db; o.x += q * e; o.z -= s * e; } }
    const want = v > 0.5 && (hop || this.truck && Math.hypot(p.x - o.x, p.z - o.z) > 0.35) ? Math.atan2(mx, mz) : l.w.heading; o.rot += clamp(wrap(want - o.rot) * (1 - Math.exp(-dt * (hop ? 13 : 7))), -9 * dt, 9 * dt);
  }
  /** before the townspeople are drawn: those the game does not know step out of a moving car's way, and back when it has gone */
  yield(dt: number, cars: readonly Danger[]) {
    if (dt <= 0) return; this.truck = cars.find(c => c.truck); this.watch(dt, cars); for (const l of this.all) { l.since = l.w.hop !== undefined ? 0 : l.since + dt; const to = l.since < 0.55 ? 1 : 0; l.o.start += (to - l.o.start) * (1 - Math.exp(-dt * (to ? 16 : 3.2))); }
    for (const o of this.folk.people) {
      const known = this.theirs.has(o);
      if ((known && (o.s.led || !this.truck && !this.off.has(o))) || o.s.act || o.s.lie || o.s.seat !== undefined || o.s.play || o.s.move === "ground") continue; let px = 0, pz = 0, q = this.off.get(o);
      for (const c of cars) { if (known && !c.truck) continue; const dx = o.x - c.x, dz = o.z - c.z; if (Math.abs(dx) > 14 || Math.abs(dz) > 14) continue; const s = Math.sin(c.h), k = Math.cos(c.h), u = dx * s + dz * k, w = dx * k - dz * s, ahead = Math.min(9, Math.abs(c.v) * 0.95), hw = c.hw + (c.room ?? 0.75), a = c.v >= 0 ? -c.hl - 0.6 : -c.hl - 0.6 - ahead, b = c.v >= 0 ? c.hl + 0.6 + ahead : c.hl + 0.6; if (u < a || u > b || Math.abs(w) > hw) continue; const side = w >= 0 ? 1 : -1, need = hw - Math.abs(w); px += k * side * need; pz -= s * side * need; }
      if (!px && !pz && !q) continue; if (!q) this.off.set(o, (q = { x: 0, z: 0, v: 0 })); const need = Math.hypot(px, pz), back = Math.hypot(q.x, q.z);
      if (need > 0.01) { q.v += (Math.min(4.2, 1.2 + need * 5) - q.v) * (1 - Math.exp(-dt * 12)); const st = Math.min(need, q.v * dt) / need; q.x += px * st; q.z += pz * st; o.x += px * st; o.z += pz * st; o.rot += wrap(Math.atan2(px, pz) - o.rot) * (1 - Math.exp(-dt * 10)); o.v = Math.max(o.v, q.v * 0.9); if (!o.s.way) this.walk(o, dt, q.v); }
      else if (!o.s.way) { if (back < 0.02) { this.off.delete(o); o.x = o.s.x; o.z = o.s.z; o.v = 0; o.rot += wrap(o.s.rot - o.rot) * (1 - Math.exp(-dt * 5)); if (Math.abs(wrap(o.s.rot - o.rot)) > 0.03) this.off.set(o, q); else o.rot = o.s.rot; continue; } const near = cars.some((c) => Math.hypot(o.s.x - c.x, o.s.z - c.z) < 6); q.v += ((near ? 0 : Math.min(1.2, 0.3 + back * 1.5)) - q.v) * (1 - Math.exp(-dt * 4)); const st = Math.min(back, q.v * dt) / back; o.x -= q.x * st; o.z -= q.z * st; if (q.v > 0.2) o.rot += wrap(Math.atan2(-q.x, -q.z) - o.rot) * (1 - Math.exp(-dt * 6)); q.x *= 1 - st; q.z *= 1 - st; this.walk(o, dt, q.v); }
      else { this.off.delete(o); }
    }
  }
  private eyed = new Map<One, { t: number; c: Danger }>(); private rest = new Map<One, number>(); private at = 0;
  /** a car comes by within some metres: they turn their heads after it for a moment (not all of them, and not after every car) */
  private watch(dt: number, cars: readonly Danger[]) {
    for (const [o, e] of this.eyed) { e.t -= dt; const c = cars.find((q) => Math.hypot(q.x - e.c.x, q.z - e.c.z) < 1.5) ?? e.c; e.c = c; if (e.t <= 0 || Math.hypot(o.x - c.x, o.z - c.z) > 13) { o.passes = null; this.eyed.delete(o); this.rest.set(o, 5 + 9 * Math.abs(Math.sin(o.x * 7 + this.at))); } else (o.passes ??= { x: 0, z: 0 }, (o.passes.x = c.x), (o.passes.z = c.z)); }
    for (const [o, t] of this.rest) if (t > dt) this.rest.set(o, t - dt); else this.rest.delete(o); this.at += dt; if (Math.floor(this.at * 5) === Math.floor((this.at - dt) * 5)) return;
    for (const c of cars) { if (Math.abs(c.v) < 1.2) continue; const s = Math.sin(c.h) * Math.sign(c.v), k = Math.cos(c.h) * Math.sign(c.v); for (const o of this.folk.people) { const dx = o.x - c.x, dz = o.z - c.z; if (Math.abs(dx) > 10 || Math.abs(dz) > 10 || o.s.play || o.s.lie || this.eyed.has(o) || this.rest.has(o)) continue; const u = dx * s + dz * k, w = Math.abs(dx * k - dz * s), near = w < c.hw + 1.6; if (u < 0.5 || u > (near ? 9.5 : 7) || w > 5.5) continue; if (!near && Math.sin(o.x * 91.7 + o.z * 47.3) < 0.1) { this.rest.set(o, 6); continue; } this.eyed.set(o, { t: near ? 2.6 : 1.1 + 0.8 * Math.abs(Math.sin(o.z * 13)), c }); } }
  }
  /** somebody who has a place of their own walks: the legs of the strollers for as long as it takes */
  private walk(o: One, dt: number, v: number) { void dt; o.v = v; }
  /** the dogs some of them lead (life/pets.ts draws them) */
  readonly dogs: Leash[] = [];
  private leash(l: Led) { const d = l.w.dog; if (d) this.dogs.push({ o: l.o, at: d.root.position, get heading() { return d.heading; }, get sit() { return d["sitting"]; }, get sniff() { return d["sniff"] > 0; }, size: 0.8 + d.root.scale.x * 0.12, coat: this.dogs.length * 2 + 1 }); }
  /** the figure that stands for one of the game's passers-by */
  of(w: Walker): One | null { return this.led.find((l) => l.w === w)?.o ?? null; }
}
