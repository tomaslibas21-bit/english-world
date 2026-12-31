// The land west of the town as cinematic.ts asks for it. Maple Harbor's is Slate Cove (cove.ts): fetched when the learner comes near the town's west end, made in small steps so that the picture
// goes on, then a part of the town's own stage. Its floors, walls and doors are the game's own. (The other town of this look has the cenote and the ruins here.)
import type * as THREE from "three";
import { RING_STAIRS as S } from "../../world/slateCovePlan";
import { Arrival } from "../arrive";
import type { Tier } from "../materials";
import type { Field } from "../person";
import { unseen } from "../shaders/stroke";
import { breath, warm } from "../shaders/warm";
import { calm, moving } from "../turns";
import type { Stage } from "../stage";
import type { Cove } from "./cove";
import { WEST, base, isWest } from "./plan";

/** How far east of the place it is fetched (x), and up to where it is drawn once it is there: it comes and goes in fine points, far off. */
const CALL = { pc: 60, phone: -20 }, SOON = -74, SHOW = { pc: 40, phone: -30 }, EDGE = WEST.x1 + 12;
interface Host { r: THREE.WebGLRenderer; tier: Tier; stage: Stage; world: THREE.Scene; cam: THREE.PerspectiveCamera; at: string }
export class Out {
  west: Cove | null = null; /** it could not be made: the game's own look is drawn out there */ failed = false; readonly high = 0; private going: Promise<void> | null = null; private come: Arrival | null = null; private x = 0; private gone = false; private retry = 0;
  private awaySince: number | null = null;
  private widened = false;
  private life = new AbortController();
  /** It is made while they stand, talk or read; on their way only once they are close. */
  private later = () => moving() && this.x > SOON;
  constructor(private h: Host) {}
  /** Every frame: the learner is at `x`, `z`. */
  near(x: number, z: number) {
    this.x = x;
    const t = this.h.tier;
    if (x < CALL[t] && z < 60 && !this.later()) void this.call();
    this.come?.set(x < SHOW[t] + (this.come.there > 0 ? 8 : 0), x < EDGE);
    // As in cinematic.ts tidy: give a learner turning round twenty seconds.
    // Wait for the fade and leave a margin beyond the line that starts a new fetch.
    if (!this.west || this.come?.there || x < CALL[t] + 10) { this.awaySince = null; return; }
    const now = performance.now();
    this.awaySince ??= now;
    if (now - this.awaySince >= 20000) this.release();
  }
  /** Whether this look draws where they are; before it is there: null while it is on its way. */
  is(x: number, z: number): boolean | null { if (!isWest(x, z)) return false; if (this.west) return true; if (this.failed) return false; void this.call(); return null; }
  call(): Promise<void> {
    if (this.failed && performance.now() >= this.retry) { this.failed = false; this.going = null; }
    return (this.going ??= this.make().catch((e) => { if (this.gone) return; this.failed = true; this.retry = performance.now() + 15000; console.warn("the cove", e); }));
  }
  private async make() {
    const { r, tier, stage, world, cam } = this.h, { buildCove } = await import("./cove"); if (this.gone) return;
    const w = await buildCove(stage.look, this.life.signal);
    if (this.gone) { w.dispose(); return; } const come = new Arrival(w.group);
    try {
      await calm(this.later); await warm(r, tier === "pc", w.group, world, cam, undefined, false, [], undefined, () => this.gone, this.later);
      if (!this.gone) { await calm(this.later); await unseen(r, tier === "pc", w.group, world, cam, true, () => this.gone, this.later); }
    } catch (e) { w.dispose(); throw e; }
    if (this.gone) { w.dispose(); return; }
    stage.group.add(w.group); w.group.updateMatrixWorld(true); this.west = w; w.group.visible = false; (this.come = come).set(this.x < SHOW[tier], this.x < EDGE);
    // A phone keeps the town's distant shadow. Extending it draws the whole town in one turn.
    // The rocks already have their own height-map shade and SunShade picks them up as we approach.
    if (tier === "pc" && !this.widened) {
      await breath(); if (this.west !== w) return;
      const was = w.group.visible;
      stage.wider(-170, (on) => { w.group.visible = on || was; });
      this.widened = true;
    }
    // Only a jump or late arrival can put new rocks in the current 60 m shadow map.
    if (this.x < WEST.x1 + 45) {
      await breath(); if (this.west === w) stage.again();
    }
  }
  /** (its people stand in the light that lies at the town's edge) */
  light(_town: Field | undefined, _x: number) {}
  depth(_x: number, _z: number): number | null { return null; }
  bathe(..._: unknown[]) { return false; }
  film(_dt: number, _cam: unknown, _rig: unknown, _aspect: number, _free: (a: THREE.Vector3, b: THREE.Vector3) => number, _fresh: boolean) {}
  update(dt: number, ..._: unknown[]) { this.come?.update(dt); }
  bright(_x: number, _z: number): number | undefined { return undefined; }
  /** What stands in the camera's way there. */
  free(a: THREE.Vector3, b: THREE.Vector3): number { return this.west && Math.min(a.x, b.x) < WEST.x1 + 2 ? this.west.view.free(a, b) : 1; }
  /** Where a foot comes down: on the step itself, not on the slope the body goes up. */
  ground(x: number, z: number, y: number): number { const g = base(x, z); if (Math.abs(x - S.x) > S.half || z > S.foot || z < S.back) return y > g + 0.12 ? y : g; return g + (z < S.top ? S.rise : (Math.floor(((S.foot - z) / (S.foot - S.top)) * S.treads) + 1) * (S.rise / S.treads)); }
  top(..._: unknown[]) { return false; }
  private release() {
    this.west?.dispose();
    this.west = this.come = this.going = this.awaySince = null;
  }
  dispose() { this.gone = true; this.life.abort(); this.release(); }
}
