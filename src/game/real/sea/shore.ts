// Only the bay fleet differs. Keep the shared Shore and its single live instance for the sea run.
import * as THREE from "three";
import { RIDES } from "@/game/world/rides";
import type { Tier } from "@/game/real/materials";
import { FLOATS, seaY } from "@/game/real/town/standing";
import { LEVEL, type SurfWater } from "@/game/real/surf/water";
import { Afloat } from "@/game/real/sea/afloat";
import { Boats, type Boat } from "@/game/real/sea/boats";
import type { BayRide } from "@/game/real/sea/shore-shared";
export * from "@/game/real/sea/shore-shared";

// Read the same paint for the hull, outboard and its reflection.
const stripe = (r: Pick<BayRide, "id" | "townBoat">) =>
  r.townBoat?.tint ?? RIDES.boats.find(b => b.id === r.id)?.stripe ?? "#2f6db5";

/** The bay's boats, there from the start: they lie in view of the whole beach. */
export class Fleet {
  readonly boats: Boats; private by = new Map<string, Boat>(); private met = false; private rides = new Map<string, Afloat>();
  constructor(tier: Tier, private ground: (x: number, z: number) => number) { this.boats = new Boats(tier); }
  /** All of them (harbour.ts) before the game is there to say where they lie. */
  *made(all: Pick<BayRide, "id" | "townBoat">[]): Generator<void, void> { for (const r of all) { this.of(r); yield; } yield* this.boats.sketches(); }
  of(r: Pick<BayRide, "id" | "townBoat">): Boat { let b = this.by.get(r.id); if (!b) this.by.set(r.id, (b = this.boats.add(r.townBoat ? "lancha" : "motor", stripe(r)))); return b; }
  /** Finish the fleet in berth order before a restored sailor asks for a particular hull: only the first two are made ahead. */
  prepare(rides: readonly BayRide[]) {
    if (this.met || rides.length <= 1) return;
    const all = rides.filter((r) => r.kind === "boat");
    if (!all.length) return;
    this.met = true;
    if ([...this.by.keys()].some((id, i) => id !== all[i]?.id)) { this.by.clear(); this.boats.clear(); }
    for (const r of all) this.of(r);
  }
  /** every boat where the game has it, on this sea; `now`: the clock of the town's own sea */
  update(rides: readonly BayRide[], eye: THREE.Vector3, water: SurfWater | null, now = performance.now() / 1000) {
    this.prepare(rides); const near4: { d: number; r: BayRide; b: Boat }[] = [], sea = { at: (x: number, z: number) => ({ y: seaY(x, z, now) }) }; for (const r of rides) { if (r.kind !== "boat") continue; const b = this.of(r), p = r.mesh.position, g = b.group; let y: number; if (r.beach || (r.townBoat?.beached && p.z > -72.5)) y = this.ground(p.x, p.z) + 0.31; else { let q = this.rides.get(r.id); if (!q) this.rides.set(r.id, (q = new Afloat(this.rides.size * 2.4 + 0.7, b.model === "lancha"))); const o = r.mesh.rotation; q.step(performance.now() / 1000, p.x, p.z, o.y, r.m.speed, b.half, b.wide, LEVEL, water && (p.x - eye.x) ** 2 + (p.z - eye.z) ** 2 < 3000 ? water : sea, o); g.position.set(p.x, q.y - b.line, p.z); near4.push({ d: (p.x - eye.x) ** 2 + (p.z - eye.z) ** 2, r, b }); g.rotation.set(q.pitch, o.y, q.roll, "YXZ"); b.motor.rotation.y = r.m.steer * 0.5; continue; } g.position.set(p.x, y, p.z); g.rotation.copy(r.mesh.rotation as THREE.Euler); b.motor.rotation.y = r.m.steer * 0.5; }
    // (the water knows the nearest four: town/standing.ts; whoever steers one asks for it alone)
    if (rides.length > 1) { near4.sort((a, b) => a.d - b.d); for (let i = 0; i < 4; i++) { const q = near4[i], A = FLOATS.uFloat.value[i], B = FLOATS.uFloatB.value[i]; if (!q) { B.w = 0; continue; } const g = q.b.group; A.set(g.position.x, g.position.z, Math.sin(g.rotation.y), Math.cos(g.rotation.y)); B.set(q.b.half * 0.97, q.b.wide * 0.9, q.b.model === "motor" ? 0.55 : 0.62, Math.max(0, 1 - Math.abs(q.r.m.speed) / 1.5)); FLOATS.uFloatC.value[i].copy(this.tint(q.r)); } }
    this.boats.update(eye); }
  private tints = new Map<string, THREE.Vector3>();
  private tint(r: BayRide) { let v = this.tints.get(r.id); if (!v) { const c = new THREE.Color(stripe(r)); this.tints.set(r.id, (v = new THREE.Vector3(c.r, c.g, c.b).multiplyScalar(0.8))); } return v; }
}
