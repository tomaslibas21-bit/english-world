// The friend who rings one up and then waits before a door in the street (src/game/phone/meeting.ts): Andrea, with her red curls. The game
// says where she waits, when she speaks and when she goes; here she is made when one comes near, looks at whoever comes, and walks off.
import * as THREE from "three";
import { V3 } from "../cars/puppet";
import { Actor3, walkOf } from "../games/figure";
import type { Hero } from "../hero";
import type { Tier } from "../materials";
import type { Field } from "../person";
import { put } from "../shaders/stroke";

/** What the game knows of her. */
export interface Pal { id: string; ch: { root: THREE.Object3D; talking?: number; mouthOpen?: number; vowel?: (() => number | null) | null }; /** one talks with her now */ talks: boolean; /** she is on her way */ leaving: boolean }
export interface PalHost { renderer: THREE.WebGLRenderer; tier: Tier; group: THREE.Group; hero: Hero; field?: Field; /** how high the ground is */ floor(x: number, z: number): number; /** how much of the way from a to b is free (0 to 1) */ free(a: THREE.Vector3, b: THREE.Vector3): number }
const NEAR = 60, a = V3(), b = V3();

export class Friend {
  private her: Actor3 | null = null; private asked = false; private gone = false; private off = 0; private at = V3(1e6, 0, 0); /** where her eyes are, while she is there */ readonly eyes = V3();
  constructor(private T: PalHost) {}
  /** She can be seen. */
  get here() { return !!this.her?.root.visible; }
  private async make(id: string) {
    const { makeNpc } = await import("../cast"); try { const n = await makeNpc(this.T.renderer, this.T.tier, id, this.T.field); if (this.gone) { n.dispose(); return; } n.place = { pose: "stand" }; n.work = null; n.root.visible = false; this.T.group.add(n.root); await put(this.T.renderer, this.T.tier === "pc", n.root, null, () => this.gone).catch(() => 0); if (this.gone) { n.root.removeFromParent(); n.dispose(); return; } this.her = new Actor3(n, walkOf(this.T.hero), this.T.renderer); } catch (e) { console.warn("friend", id, e); setTimeout(() => { this.asked = false; }, 15000); /* (once more after a while: else nobody stands there) */ }
  }
  /** `me`: the learner's eyes. */
  update(dt: number, p: Pal | null, cam: THREE.PerspectiveCamera, height: number, me: THREE.Vector3) {
    if (p && !this.asked) { p.ch.root.getWorldPosition(a); if (a.distanceTo(me) < NEAR) { this.asked = true; void this.make(p.id); } } const h = this.her; if (!h) return;
    if (p && !p.leaving) { p.ch.root.getWorldPosition(a); if (Math.hypot(a.x - this.at.x, a.z - this.at.z) > 0.3 || this.off) { this.at.copy(a); this.off = 0; h.put(a.x, a.z, p.ch.root.rotation.y); } h.root.visible = true; }
    else if (p?.leaving && !this.off) { // (as far along the street as there is room; then she is out of sight)
      this.off = 1; const r = p.ch.root.rotation.y; h.pace = 1.55; a.copy(h.root.position).setY(h.root.position.y + 0.9); b.set(a.x + Math.sin(r) * 16, a.y, a.z + Math.cos(r) * 16); const far = Math.max(2.4, this.T.free(a, b) * 16 - 0.6); h.go(a.x + Math.sin(r) * far, a.z + Math.cos(r) * far);
    } else if (!p && this.off && !h.walking) { this.off += dt; b.copy(h.root.position).setY(1).project(cam); if (this.off > 1.6 && (Math.abs(b.x) > 1.1 || b.z > 1 || this.off > 9)) h.root.visible = false; } else if (!p && !this.off) h.root.visible = false;
    if (!h.root.visible) return; h.root.position.y = this.T.floor(h.root.position.x, h.root.position.z); const near = Math.hypot(me.x - h.root.position.x, me.z - h.root.position.z) < 7;
    h.update(dt, cam, height, { rot: this.off ? h.root.rotation.y : p?.ch.root.rotation.y ?? h.root.rotation.y, look: near && !h.walking ? me : null, ch: p?.ch, listen: p?.talks, shade: p?.talks ? 2 : 6 }); h.npc.head.getWorldPosition(this.eyes); this.eyes.y += 0.07;
  }
  /** whom the townspeople and the soft shade have to know of */
  get roots() { return this.here ? [this.her!.root] : []; }
  dispose() { this.gone = true; if (this.her) { this.her.root.removeFromParent(); this.her.dispose(); } }
}
