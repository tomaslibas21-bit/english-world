// The west in the game itself (cinematic.ts asks here): fetched when the learner comes near the town's west end, made in small
// steps so that the picture goes on, then a part of the town's own stage: its ground, its light for people, its walls for the camera.
import * as THREE from "three";
import { RuinsSummitView, type Summit } from "../../ruinsCamera";
import type { Tier } from "../materials";
import { lightPeople, type Field } from "../person";
import { breath, warm } from "../rooms/room";
import { calm, moving } from "../turns";
import { unseen } from "../shaders/stroke";
import type { Stage } from "../stage";
import { Arrival } from "../arrive";
import { slim } from "../thrift";
import { FAR_CUT } from "../far/surface";
import { CEN, WEST, base, floor, isWest, treads } from "./plan";
import type { West } from "./west";

/** How far east of the place it is fetched (x), and up to where it is drawn once it is there: it comes and goes in fine points, far off. The road through town still sees the distant hills. */
const CALL = { pc: 80, phone: -20 }, SOON = -74, SHOW = { pc: -12, phone: 45 }, NONE = { free: () => 1 };
interface Host { r: THREE.WebGLRenderer; tier: Tier; stage: Stage; world: THREE.Scene; cam: THREE.PerspectiveCamera; at: string }
export class Out {
  west: West | null = null; /** it could not be made: the game's own look is drawn out there */ failed = false; /** it is being made */ private going: Promise<void> | null = null; private come: Arrival | null = null; private x = 0; private gone = false; private lit = false; private summit = new RuinsSummitView(); private q = new THREE.Quaternion(); private m = new THREE.Matrix4(); private to = new THREE.Vector3(); /** how much the special camera on the castillo counts now (0 to 1) */ high = 0; /** the longest piece of work while it was made (ms), and all of it */ took = [0, 0];
  constructor(private h: Host) { if (import.meta.env.DEV) Object.assign(window, { __west: this }); }
  /** Every frame: the learner is at `x`, `z` (or below, in the grotto: then it is made ready for when they come up). */
  near(x: number, z: number) { this.x = x; const t = this.h.tier; if (x < CALL[t] && z < 60 && !this.later()) void this.call(); this.come?.set(x < SHOW[t] + (this.come.there > 0 ? 8 : 0), x < WEST.x1 + 12); }
  /** Whether this look draws where they are; before it is there: null while it is on its way. */
  is(x: number, z: number): boolean | null { if (!isWest(x, z)) return false; if (this.west) return true; if (this.failed) return false; void this.call(); return null; }
  /** It is made while they stand, talk or read; on their way only once they are close. */ private later = () => moving() && this.x > SOON;
  private retry = 0;
  call(): Promise<void> {
    if (this.failed && !this.west && performance.now() >= this.retry) { this.failed = false; this.going = null; }
    return (this.going ??= this.make().catch((e) => { this.failed = true; this.retry = performance.now() + 15000; console.warn("the west", e); }));
  }
  private async make() {
    const { r, tier, stage, world, cam, at } = this.h, s = tier === "pc" ? "" : "-s", { createWest, slices } = await import("./west"); if (this.gone) return;
    const w = await createWest({ renderer: r, tier, at, look: stage.look, own: { sheet: stage.plants.sheet, barks: stage.plants.barks }, light: (p) => `${at}west-${p}${s}.webp`, field: `${at}west-field.webp`, sky: stage.env, sun: stage.sun, later: this.later }); if (this.gone) { w.dispose(); return; }
    slim(w.group); /* (its shapes lie on the card only, as soon as they are there: 25 MB) */ const come = new Arrival(w.group); try { await warm(r, tier === "pc", w.group, world, cam, undefined, false, [], undefined, () => this.gone, this.later); } catch (e) { w.dispose(); throw e; } if (this.gone) { w.dispose(); return; }
    // onto the graphics card in steps: its pictures first, then its shapes a few at a time
    const seen = new Set<THREE.Texture>(); for (const t of Object.values(w.surfaces)) for (const q of [t.map, t.normal]) seen.add(q); const pics: THREE.Texture[] = []; w.group.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m && !Array.isArray(m)) for (const t of [m.map, m.lightMap, m.normalMap]) if (t && !seen.has(t) && !(t as THREE.Texture & { isRenderTargetTexture?: boolean }).isRenderTargetTexture && t.image) { seen.add(t); pics.push(t); } }); for (const t of pics) { try { r.initTexture(t); } catch { /* (then with the first picture) */ } await breath(); await calm(this.later); if (this.gone) { w.dispose(); return; } }
    /* (and a stroke of each thing: at the first sight of the ruins there were forty new ones in one picture) */ await unseen(r, tier === "pc", w.group, world, cam, true, () => this.gone, this.later).catch(() => {}); if (this.gone) { w.dispose(); return; }
    stage.group.add(w.group); stage.moving.add(w.shade); w.group.updateMatrixWorld(true); this.west = w; this.took = slices(); w.group.visible = false; (this.come = come).set(this.x < SHOW[tier], this.x < WEST.x1 + 12); this.cut();
    await breath(); if (this.gone) return; let was = true; stage.wider(-178, (on) => { if (on) { was = w.group.visible; w.group.visible = true; } else w.group.visible = was; w.detail.all(!on); w.far(on); }); await breath(); if (!this.gone) stage.again();
  }
  /** The learner's own field and ours are one set of numbers all people share: this place's when they are out here. */
  light(town: Field | undefined, x: number) { if (!this.west?.field || !town) return; const on = this.lit ? x < -111 : x < -112.5; if (on === this.lit) return; this.lit = on; lightPeople(town, on ? this.west.field : null); }
  /** How deep the cenote is at a place (m of water over its bed or its steps), or null: no water there. */
  depth(x: number, z: number): number | null { if (!this.west || Math.hypot(x - CEN.x, z - CEN.z) > 7.6) return null; const f = floor(x, z), d = f === null ? 0 : CEN.y - base(x, z) - f; return d > 0.02 ? d : null; }
  /** The learner in the cenote's water: true while they swim (then the figure is placed and posed there). */
  bathe(...a: Parameters<West["bathe"]>): boolean { return this.west?.bathe(...a) ?? false; }
  film(...a: Parameters<West["film"]>) { this.west?.film(...a); }
  /** (what lies there from afar stays until all of it has come) */
  private cut() { if (this.come?.there === 1) FAR_CUT.value.set(WEST.x0 + 1, WEST.z0, WEST.x1, WEST.z1 - 1); else FAR_CUT.value.set(0, 0, 0, 0); }
  update(dt: number, cam: THREE.PerspectiveCamera, me: THREE.Vector3) { if (this.come) { this.come.update(dt); this.cut(); } if (this.west?.group.visible) this.west.update(dt, cam, me); }
  /** How bright it is out here (for the eyes), or undefined in the town. */
  bright(x: number, z: number): number | undefined { return this.west?.field && isWest(x, z) ? this.west.bright(x, z) : undefined; }
  free(a: THREE.Vector3, b: THREE.Vector3): number { return this.west && Math.min(a.x, b.x) < WEST.x1 + 2 ? this.west.view.free(a, b) : 1; }
  /** Where a foot comes down: on the step itself, not on the slope the body goes up; on top of a wall or a stone when they stand on one (`y`: how high the body stands). */
  ground(x: number, z: number, y: number): number { const g = base(x, z), f = floor(x, z), t = treads(x, z); return t !== null ? g + t : f !== null ? g + f : y > g + 0.12 ? y : g; }
  /** The view from the castillo's top, as the game has it (ruinsCamera.ts), with this look's camera; `summit`: the game's own. True while it counts. */
  top(dt: number, cam: THREE.PerspectiveCamera, me: THREE.Vector3, summit: Summit | undefined, by: boolean): boolean {
    const v = this.west?.view ?? NONE, y = summit ? base(summit.x, summit.topZ) : 0; if (summit) summit = { ...summit, height: summit.height + y }; this.summit.update(dt, me, summit, { free: (a, b) => v.free(a, b), inside: () => false }, by);
    const w = this.summit.weight; this.high += (w - this.high) * (1 - Math.exp(-dt * (w > this.high ? 9 : 3.5))); if (!summit && this.high < 0.004) { this.high = 0; return false; } if (this.high < 0.004) return false;
    if (w > 0) this.to.copy(this.summit.look).sub(this.summit.position); const k = this.high; if (w > 0) cam.position.lerp(this.summit.position, k); this.m.lookAt(cam.position, w > 0 ? this.summit.look : this.to.clone().add(cam.position), cam.up); this.q.setFromRotationMatrix(this.m); cam.quaternion.slerp(this.q, k); return w > 0;
  }
  dispose() { this.gone = true; if (import.meta.env.DEV) { const dev = window as unknown as { __west?: Out }; if (dev.__west === this) delete dev.__west; } FAR_CUT.value.set(0, 0, 0, 0); if (this.lit) this.lit = false; this.west?.dispose(); this.west = null; }
}
