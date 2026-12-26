// What the learner looks at while nobody talks to them: a board on the wall, whoever comes past, the sea, a dog. They notice what is near and new to them, turn to it (eyes, head,
// chest: hero-move.ts `glance`), stay with it as long as it is worth, look round freely for a while, and find something else. On the way, too, but shorter and only ahead.
// A place gives its sights (`Sight`): rooms by themselves from their pictures, windows and people (`roomSights`), the town from its people, its animals and a few places.
import * as THREE from "three";
import type { RoomSet } from "./rooms/set";

export type Kind = "read" | "far" | "one" | "thing";
/** `o`: whoever or whatever it is, where it is just now; `y`: the height one looks at; `w`: how much it is worth (0 to 1); `r`: from how far one notices it (m) */
export interface Sight { o: { x: number; z: number }; y: number; w: number; r: number; kind: Kind; /** which way it faces (rad): what is on a wall is seen from before only */ f?: number }
const turn = (a: number, b: number) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
const EYE = new THREE.Vector3(), TO = new THREE.Vector3();

export class Attention {
  /** what they look at now, for `hero.move.glance` */ now: { p: THREE.Vector3; kind: Kind; quick?: boolean } | null = null;
  /** a nod for somebody who has just come close and whose eyes they met: 0, or how far it has got (hero.move.mood.greet) */ nod = 0;
  private s: Sight | null = null; private t = 0; private T = 0; private rest = 0.8; private time = 0; private seen = new Map<object, number>(); private seed = 7; private near = new Map<object, number>(); private look = 0;
  constructor() { if (import.meta.env?.DEV && typeof window !== "undefined") ((window as unknown as { __attend?: Attention[] }).__attend ??= []).push(this); }
  private r() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  /** At a run nothing holds them but whoever they will pass within arm's reach: half a look, then the way again. */
  private pass(dt: number, p: THREE.Vector3, f: number, all: () => Iterable<Sight>) {
    const S = Math.sin(f), C = Math.cos(f), at = (s: Sight) => { const x = s.o.x - p.x, z = s.o.z - p.z; return [x * S + z * C, Math.abs(x * C - z * S)]; }; this.rest = Math.max(this.rest, 0.7);
    if (this.s && this.now?.quick) { this.t += dt; const [a] = at(this.s); if (this.t > this.T || a < 0.7) { this.seen.set(this.s.o, this.time); this.s = this.now = null; this.look = 0.5; } else { this.now.p.x = this.s.o.x; this.now.p.z = this.s.o.z; } return this.now; }
    this.s = this.now = null; this.look -= dt; if (this.look > 0) return null; this.look = 0.12;
    for (const s of all()) { if (s.kind !== "one") continue; const [a, b] = at(s); if (a < 1.6 || a > 5.5 || b > 1.25 || this.time - (this.seen.get(s.o) ?? -99) < 8) continue; this.s = s; this.t = 0; this.T = 0.38 + this.r() * 0.2; this.now = { p: new THREE.Vector3(s.o.x, s.y, s.o.z), kind: "one", quick: true }; break; }
    return this.now;
  }
  /** Each picture. `p`: where they stand, `f`: which way they face, `v`: how fast they go; `free`: nobody talks to them, their eyes are their own; `all`: what there is to see; `clear`: 1 if nothing stands between. */
  update(dt: number, p: THREE.Vector3, eye: number, f: number, v: number, free: boolean, all: () => Iterable<Sight>, clear: (a: THREE.Vector3, b: THREE.Vector3) => number) {
    this.time += dt; if (this.nod > 0) { this.nod += dt / 0.85; if (this.nod > 1.7) this.nod = 0; } const goes = v > 0.35; if (free && v > 2.4) return this.pass(dt, p, f, all); if (!free || this.now?.quick) { this.s = this.now = null; this.rest = Math.max(this.rest, 0.7); if (!free) return null; }
    if (this.s) { // (as long as it is worth it, and as long as one can still turn to it)
      this.t += dt; const s = this.s, x = s.o.x - p.x, z = s.o.z - p.z, a = Math.abs(turn(f, Math.atan2(x, z))), d = Math.hypot(x, z); if (this.t > (goes ? Math.min(this.T, 1.5) : this.T) || a > (goes ? 1.35 : 1.9) || d > s.r * 1.3 || d < 0.35) { this.seen.set(s.o, this.time); this.s = this.now = null; this.rest = (goes ? 1.6 : 1.0) + this.r() * (goes ? 3.4 : 2.6); }
      else { const w = this.now!.p, k = 1 - Math.exp(-dt * 9); w.x += (s.o.x - w.x) * k; w.z += (s.o.z - w.z) * k; w.y = s.y; } }
    this.rest -= dt; this.look -= dt; if (this.look > 0) return this.now; this.look = 0.3;
    // whoever comes close is noticed at once, whatever one was looking at
    let best: Sight | null = null, top = 0.12, quick = false; const wide = goes ? 1.0 : 1.75, list: [Sight, number][] = [];
    for (const s of all()) { const x = s.o.x - p.x, z = s.o.z - p.z, d = Math.hypot(x, z); if (d > s.r || d < 0.5) { if (s.kind === "one") this.near.delete(s.o); continue; } const a = Math.abs(turn(f, Math.atan2(x, z))); if (a > wide) continue; if (s.f !== undefined && Math.cos(turn(s.f, Math.atan2(-x, -z))) < 0.25) continue;
      if (s.kind === "one" && d < 2.4 && !this.near.has(s.o)) { this.near.set(s.o, this.time); if (this.time - (this.seen.get(s.o) ?? -99) > 12 && s !== this.s && this.r() < 0.6) { best = s; quick = true; break; } }
      if (this.s || this.rest > 0) continue; const old = this.time - (this.seen.get(s.o) ?? -99), fresh = Math.min(1, Math.max(0.08, (old - 6) / 26)); list.push([s, s.w * (1.15 - d / s.r) * (1 - 0.35 * (a / wide)) * fresh * (0.55 + 0.9 * this.r())]); }
    if (!quick) { list.sort((a, b) => b[1] - a[1]); for (const [s, q] of list.slice(0, 3)) { if (q <= top) break; EYE.set(p.x, p.y + eye, p.z); TO.set(s.o.x, s.y, s.o.z); const d = EYE.distanceTo(TO); if (clear(EYE, TO.lerp(EYE, Math.min(0.9, (s.kind === "one" ? 0.45 : 0.3) / d))) > 0.97) { best = s; top = q; break; } this.seen.set(s.o, this.time - 30); } }
    if (best) { if (quick && this.nod === 0 && this.r() < 0.5) this.nod = 0.001; if (this.s) this.seen.set(this.s.o, this.time); this.s = best; this.t = 0; this.T = quick ? 0.9 + this.r() * 0.7 : best.kind === "read" ? 3.2 + this.r() * 4 : best.kind === "far" ? 3 + this.r() * 3.5 : best.kind === "one" ? 1.3 + this.r() * 1.8 : 1.8 + this.r() * 2.2; const o = this.now?.p; this.now = { p: (o ?? new THREE.Vector3()).set(best.o.x, best.y, best.o.z), kind: best.kind }; } else if (!this.s && this.rest <= 0) this.rest = 0.8 + this.r() * 1.6;
    return this.now;
  }
}

/** Those who stand, sit or walk near by, as sights. */
export function* folkSights(L: Iterable<{ x: number; z: number; s?: { seat?: number }; size?: number }> | undefined, p: { x: number; z: number }, floor: (x: number, z: number) => number, reach = 7): Iterable<Sight> { if (L) for (const o of L) if (Math.abs(o.x - p.x) < reach && Math.abs(o.z - p.z) < reach) yield { o, y: floor(o.x, o.z) + (o.s?.seat !== undefined ? 1.18 : 1.52) * (o.size ?? 1), w: 0.6, r: reach, kind: "one" }; }
/** The town's: what the photo walk has, the church, the letters, the kiosk; `sea`: beside the beach the horizon goes along with them. */
const WORTH: Record<string, [number, number, Kind]> = { lighthouse: [0.9, 70, "far"], kiosco: [0.55, 15, "thing"], pinata: [0.6, 9, "thing"], elotes: [0.5, 7, "thing"], mailbox: [0.3, 4.5, "thing"], palapa: [0.3, 8, "thing"], temple: [0.95, 45, "far"], papel: [0.4, 10, "thing"], lancha: [0.6, 22, "far"], colectivo: [0.4, 13, "thing"], hammock: [0.4, 9, "thing"] };
const sea = { x: 0, z: -140 }, more: Sight[] = [{ o: { x: 2.75, z: -63.5 }, y: 1.2, w: 0.8, r: 15, kind: "thing" }];
export function* townSights(spots: Iterable<{ id: string; x: number; y: number; z: number }>, p: { x: number; y: number; z: number }, moving: Iterable<{ x: number; z: number }>): Iterable<Sight> {
  for (const s of spots) { const q = WORTH[s.id] ?? [0.35, 8, "thing"]; if (Math.hypot(s.x - p.x, s.z - p.z) < q[1]) yield { o: s, y: s.y, w: q[0], r: q[1], kind: q[2] }; } yield* more; for (const o of moving) if (Math.hypot(o.x - p.x, o.z - p.z) < 14) yield { o, y: p.y + 0.6, w: 0.7, r: 14, kind: "thing" }; if (p.z < -50 && p.z > -90) { sea.x = p.x + 12 * Math.sin(p.x * 0.7); yield { o: sea, y: 1.6, w: 0.62, r: 110, kind: "far" }; }
}
/** The counters of a room, with how high their tops are: a place to lay a hand on. */
export function roomDesks(R: RoomSet, boxes: (number | string)[][]): number[][] {
  return boxes.filter((b) => b[4] === "counter").map((b) => b.slice(0, 4) as number[]).flatMap((b) => { let top = 0, most = 0; for (const p of R.k.pieces) { if (p.o.gone || p.nor.length < 3 || p.nor[1] < 0.9) continue; const y = p.pos[1]; if (y < 0.68 || y > 1.3) continue; let x0 = 9e9, x1 = -9e9, z0 = 9e9, z1 = -9e9; for (let i = 0; i < p.pos.length; i += 3) { x0 = Math.min(x0, p.pos[i]); x1 = Math.max(x1, p.pos[i]); z0 = Math.min(z0, p.pos[i + 2]); z1 = Math.max(z1, p.pos[i + 2]); } const w = Math.min(x1, b[2]) - Math.max(x0, b[0]), d = Math.min(z1, b[3]) - Math.max(z0, b[1]); if (w > 0.2 && d > 0.1 && w * d > most) { most = w * d; top = y; } } return top ? [[...b, top]] : []; });
}
const LAID = new THREE.Vector3();
/** Where the right hand can lie on one of them, if whoever stands at `p` and faces `f` is right before it. */
export function deskAt(D: number[][], p: { x: number; y: number; z: number }, f: number): THREE.Vector3 | null {
  const s = Math.sin(f), c = Math.cos(f), hx = p.x - c * 0.2, hz = p.z + s * 0.2; /* (their right side) */ for (const [x0, z0, x1, z1, y] of D) { const x = Math.min(x1 - 0.09, Math.max(x0 + 0.09, hx + s * 0.3)), z = Math.min(z1 - 0.09, Math.max(z0 + 0.09, hz + c * 0.3)), dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), ahead = dx * s + dz * c; if (d < 0.62 && ahead > 0.2 && ahead / d > 0.6) return LAID.set(x, p.y + y, z); } return null;
}
/** What there is to see in a room: whatever is painted, written or framed on its walls and counters, its windows. (Its people come and go: whoever draws the room adds them.) */
export function roomSights(R: RoomSet): Sight[] {
  const out: (Sight & { a: number })[] = [], hw = R.w / 2, hd = R.d / 2;
  for (const p of R.k.pieces) { if (!/^pic/.test(p.mat) || p.o.gone || !p.o.pic) continue; const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; let nx = 0, nz = 0; for (let i = 0; i < p.pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], p.pos[i]); hi[i % 3] = Math.max(hi[i % 3], p.pos[i]); } for (let i = 0; i < p.nor.length; i += 3) { nx += p.nor[i]; nz += p.nor[i + 2]; } const h = hi[1] - lo[1], w = Math.hypot(hi[0] - lo[0], hi[2] - lo[2]), a = h * w, y = (lo[1] + hi[1]) / 2; if (h < 0.14 || a < 0.05 || y < 0.6 || y > 4.2 || Math.hypot(nx, nz) < 1e-3) continue;
    const s = { o: { x: (lo[0] + hi[0]) / 2, z: (lo[2] + hi[2]) / 2 }, y: Math.min(y, 3), w: Math.min(1, 0.42 + Math.sqrt(a) * 0.32), r: Math.min(12, 2.6 + Math.sqrt(a) * 4.5), kind: "read" as const, f: Math.atan2(nx, nz), a }; if (Math.abs(s.o.x) > hw + 0.4 || Math.abs(s.o.z) > hd + 0.4) continue; const twin = out.find((q) => Math.hypot(q.o.x - s.o.x, q.o.z - s.o.z, q.y - s.y) < 0.55); if (twin) { if (twin.a < a) Object.assign(twin, s); } else out.push(s); }
  out.sort((a, b) => b.w - a.w); out.length = Math.min(out.length, 40);
  for (const g of R.glass) { const x = g.p[0] + (g.u[0] + g.v[0]) / 2, z = g.p[2] + (g.u[2] + g.v[2]) / 2; if (!out.some((q) => q.kind as Kind === "far" && Math.hypot(q.o.x - x, q.o.z - z) < 1.4)) out.push({ o: { x, z }, y: 1.75, w: 0.42, r: 6, kind: "far", a: 0 } as never); }
  return out;
}
