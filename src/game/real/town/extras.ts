// Whoever the game has standing in the street and the town doesn't show yet: the coconut seller, Doña Queta at her corner, a tourist with
// her camera, the guide at the cenote's hut, people who come and go with a task. Each gets a townsperson's figure in their own colours,
// where the game has them, so nobody ever talks to thin air (town/people.ts has those who are always there).
import * as THREE from "three";
import { NPCS } from "../../../content/npcs";
import type { Folk, One, Spot } from "../folk";
import type { Actor } from "../rooms/inside";
import { STAND, standIn } from "../rooms/guests";

/** Who of the townspeople comes closest to them; everybody else by `standIn`. */
const LIKE: Record<string, string> = { st_polo: "st_polo", queta: "mrs_lee", renata: "sophie", ines: "ines", custodio: "beto", pintora: "ana", rosario: "rosa", mark: "mark", /* (only in Maple Harbor; near by they have figures of their own) */ hana: "lucy", earl: "frank", maren: "surf" };
/** Whoever has other colours near by (cast/people.ts) than in the game's own list has them from afar, too: hair must not change as one comes nearer. */ const WEAR: Record<string, Spot["wear"]> = { maren: { skin: "#c88965", hair: "#6a4a31", top: "#b65233", bottom: "#26314a" } };
interface Extra { a: Actor; o: One }

export class Extras {
  private own = new Map<string, Extra>(); private t = 9;
  /** `skip`: those somebody else draws just now. */
  update(dt: number, folk: Folk, actors: Actor[], x: number, z: number, skip: (id: string) => boolean) {
    if ((this.t += dt) > 0.4) {
      this.t = 0; for (const [id, e] of this.own) if (!actors.includes(e.a) || folk.people.some((o) => !o.s.way && !this.mine.has(o) && o.x < 9e3 && Math.hypot(o.s.x - e.a.ch.root.position.x, o.s.z - e.a.ch.root.position.z) < 1.1) /* (back where the town has them already: never twice) */) { e.o.x = 1e4; this.own.delete(id); this.idle.set(id, e.o); }
      for (const a of actors) { const p = a.ch.root.position; if (this.own.has(a.id) || skip(a.id) || !a.ch.root.visible || Math.hypot(p.x - x, p.z - z) > 90) continue; if (folk.people.some((o) => !o.s.way && !this.mine.has(o) && Math.hypot(o.s.x - p.x, o.s.z - p.z) < 1.1)) continue; const o = this.idle.get(a.id) ?? this.make(folk, a); if (o) { this.idle.delete(a.id); this.own.set(a.id, { a, o }); } }
    }
    for (const [id, { a, o }] of this.own) { const r = a.ch.root, gone = skip(id) || !r.visible; o.x = gone ? 1e4 : r.position.x; o.z = r.position.z; o.rot = r.rotation.y; }
  }
  private idle = new Map<string, One>(); private mine = new Set<One>();
  private make(folk: Folk, a: Actor): One | null {
    const L = NPCS[a.id]?.look as { skin?: string; hair?: { color?: string }; top?: string; bottom?: string } | undefined, own = STAND[a.id], who = LIKE[a.id] ?? own?.who ?? standIn(a.id).who, sit = !!(a as { sit?: boolean }).sit, p = a.ch.root.position; const s: Spot = { who, x: p.x, z: p.z, rot: a.ch.root.rotation.y, move: sit ? "sitTalk" : own?.move ?? "shift", t: (a.id.charCodeAt(0) * 7 + a.id.length * 3) % 9, wear: { ...(WEAR[a.id] ?? own?.wear ?? { skin: L?.skin, hair: L?.hair?.color, top: L?.top, bottom: L?.bottom }) } as Spot["wear"], ...(sit ? { seat: ((a as { seat?: number }).seat ?? 0.5) - 0.02 } : {}) }; if (s.wear) for (const k of Object.keys(s.wear) as (keyof NonNullable<Spot["wear"]>)[]) if (!s.wear[k]) delete s.wear[k];
    const o = folk.add(s); if (o) this.mine.add(o); return o;
  }
}

const at = new THREE.Vector3();
/** Somebody who sits with their back to the learner: seen from before them, over what they sit at, the learner standing behind. `rot`: which way they face. */
export function acrossShot(cam: THREE.PerspectiveCamera, him: THREE.Vector3, me: THREE.Vector3, rot: number, t: number, aspect: number) {
  const x = Math.sin(rot), z = Math.cos(rot), s = (me.x - him.x) * z - (me.z - him.z) * x > 0 ? -1 : 1, tall = aspect < 0.9, slow = Math.min(1, t / 9), far = (tall ? 1.55 : 1.30) - 0.08 * slow, side = s * (0.34 + 0.02 * Math.sin(t * 0.35));
  cam.position.set(him.x + x * far + z * side, him.y + 0.10 + 0.005 * Math.sin(t * 0.6), him.z + z * far - x * side); cam.fov = (tall ? 40 : 30) - 1.2 * slow; cam.aspect = aspect; at.copy(him).lerp(me, 0.10); at.y = him.y - far * Math.tan((cam.fov * Math.PI) / 360) * 0.36; cam.lookAt(at);
}
