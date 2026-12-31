// Some of those one talks to in the street are drawn as finely as the people in rooms (cast.ts, cast/people.ts) as soon as one comes near: Paola, Ximena, Doña Mari, Doña Queta, Renata,
// Nayeli, Don Pancho, Don Efraín and Doña Chela; in Maple Harbor Hana, Earl and Maggie too. Until they are made, and from further off, the townsperson in their clothes stands there (people.ts, extras.ts).
import * as THREE from "three";
import { useStore } from "../../../state/store";
import type { Npc } from "../cast";
import { Turns, Voice, type Speaks } from "../cast/voice";
import type { Folk, One } from "../folk";
import type { Tier } from "../materials";
import type { Field, Speech } from "../person";
import { warm } from "../shaders/warm";

export const NEIGHBOURS = new Set(["lucy", "sophie", "mrs_lee", "queta", "renata", "surf", "frank", "custodio", "dot", /* (only in Maple Harbor) */ "hana", "earl", "maren", "maggie"]);
/** Who sits: at a table (how high it is, how far its edge is before them), or, null, with their hands in their lap. (Nobody yet: the lotería's own Doña Toña has other hair than the one on the square and in her film.) */
const SITS: Record<string, { y: number; z: number } | null> = {};
/** Who stands a little further back than the game has them (m): Nayeli leaned with her chest on the counter. */
const BACK: Record<string, number> = { surf: 0.20, maren: 0.20 };
export interface NeighbourHost { renderer: THREE.WebGLRenderer; tier: Tier; scene: THREE.Scene; group: THREE.Group; field?: Field; /** how high the ground is */ floor(x: number, z: number): number; /** somebody's figure is thrown away */ gone?(root: THREE.Object3D): void }
interface Person { id: string; ch: { root: THREE.Object3D } & Speaks }
interface Kept { n: Npc; voice: Voice; line: Speech | null; gaze: THREE.Vector3; shade: THREE.Group; /** who stands there otherwise, and where */ stand: { o: One; x: number } | null; on: boolean; t: number }
const p = new THREE.Vector3(), ball = new THREE.Sphere(new THREE.Vector3(), 1.2), view = new THREE.Frustum(), m = new THREE.Matrix4();

export class Neighbours {
  private all = new Map<string, Kept>(); private asked = new Set<string>(); private turns = new Turns(); private gone = false; private n = 0; private busy = false; private dark: THREE.MeshBasicMaterial | null = null;
  constructor(private T: NeighbourHost) {}
  /** somebody else needn't draw them just now */
  shows(id: string) { return !!this.all.get(id)?.on; }
  /** where their eyes are, if they are drawn here */
  eyes(id: string, out: THREE.Vector3): THREE.Vector3 | null { const k = this.all.get(id); if (!k?.on) return null; k.n.head.getWorldPosition(out); out.y += 0.075; return out; }
  /** who is drawn here, and how high their lap is if they sit (m): for the talks as film */
  figure(id: string): { root: THREE.Object3D; lap?: number } | null { const k = this.all.get(id); return k?.on ? { root: k.n.root, lap: k.n.place.pose === "sit" ? k.n.root.position.y + (k.n.place.seat ?? 0.48) + 0.12 : undefined } : null; }
  /** what stands on the ground: for the soft shade under shoes */
  get roots() { return [...this.all.values()].filter((k) => k.on).map((k) => k.n.root); }
  private async make(id: string, folk: Folk) {
    this.busy = true; try {
      const { makeNpc, isCast } = await import("../cast"); if (!isCast(id)) return; const { renderer, tier, group, field, scene } = this.T, n = await makeNpc(renderer, tier, id, field); if (this.gone) { n.dispose(); return; } n.place = { pose: id in SITS ? "sit" : "stand", desk: SITS[id] ?? null }; if (SITS[id] === null) n.life.rests = ["knees"]; n.work = null; n.root.visible = false;
      await warm(renderer, tier === "pc", n.root, scene, new THREE.PerspectiveCamera()); if (this.gone) { n.dispose(); return; } group.add(n.root);
      // (their shade on the ground: the same shapes on the same bones, in the picture the sun's moving shade is drawn from)
      const shade = new THREE.Group(); this.dark ??= new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); n.root.traverse((o) => { const q = o as THREE.SkinnedMesh; if (!q.isSkinnedMesh || !/face|skin|clothes|draped|cast-hair$|under/.test(q.name)) return; const s = new THREE.SkinnedMesh(q.geometry, this.dark!); s.bindMode = THREE.DetachedBindMode; s.bind(q.skeleton, new THREE.Matrix4()); s.frustumCulled = false; s.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.3); /* (three.js would work it out from every point) */ shade.add(s); }); shade.visible = false; folk.shade.add(shade);
      this.all.set(id, { n, voice: new Voice(), line: null, gaze: new THREE.Vector3(), shade, stand: null, on: false, t: id.length * 1.7 });
    } catch (e) { console.warn("neighbour", id, e); setTimeout(() => this.asked.delete(id), 15000); /* (once more after a while) */ } finally { this.busy = false; }
  }
  private hide(id: string, k: Kept) { if (k.stand) k.stand.o.x = k.stand.x; k.stand = null; k.on = k.n.root.visible = k.shade.visible = false; void id; }
  private drop(id: string, k: Kept) { this.hide(id, k); k.shade.removeFromParent(); k.n.root.removeFromParent(); this.T.gone?.(k.n.root); k.n.dispose(); this.all.delete(id); this.asked.delete(id); }
  /** `me`: the learner's eyes; `chat`: whom they talk with; `skip`: those a small game has for itself. */
  update(dt: number, folk: Folk, people: Person[], cam: THREE.PerspectiveCamera, height: number, me: THREE.Vector3, chat: string | null, side = 0, /** the learner comes past at a run (only who is close gets their finer figure then) or by car (nobody) */ pass: "run" | "car" | null = null) {
    this.n++; const pc = this.T.tier === "pc", [near, on, far] = pc ? [36, 30, 75] : [18, 14, 45], ask = pass === "car" ? 0 : pass ? 10 : near;
    if (this.n % 15 === 1 && !this.busy) { /* (one at a time, the nearest first) */ let next = "", best = ask; for (const a of people) if (NEIGHBOURS.has(a.id) && !this.asked.has(a.id) && a.ch.root.visible) { a.ch.root.getWorldPosition(p); const d = Math.hypot(p.x - me.x, p.z - me.z); if (d < best) { best = d; next = a.id; } } if (next) { this.asked.add(next); void this.make(next, folk); } }
    if (!this.all.size) return; view.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); let i = 0;
    for (const [id, k] of this.all) {
      const a = people.find((q) => q.id === id), { n } = k; i++; if (!a || !a.ch.root.visible) { this.hide(id, k); continue; } a.ch.root.getWorldPosition(p); const d = Math.hypot(p.x - me.x, p.z - me.z), mine = chat === id; if (d > far) { this.drop(id, k); continue; } if (!(mine || d < on + (k.on ? 4 : 0))) { this.hide(id, k); continue; }
      if (!k.on) { /* (never in the middle of a talk) */ if (mine && useStore.getState().conv.active) continue; k.on = true; const o = folk.people.find((q) => !q.s.way && q.x < 9e3 && Math.hypot(q.s.x - p.x, q.s.z - p.z) < 1.1); if (o) k.stand = { o, x: o.x }; } if (k.stand) k.stand.o.x = 1e4;
      /* (whoever sits is where their seat is) */ const s = id in SITS ? k.stand?.o.s : null; if (s) { p.x = s.x; p.z = s.z; n.place.seat = s.seat; } n.root.rotation.y = s?.rot ?? a.ch.root.rotation.y; const back = BACK[id]; if (back) { p.x -= Math.sin(n.root.rotation.y) * back; p.z -= Math.cos(n.root.rotation.y) * back; } n.root.position.set(p.x, this.T.floor(p.x, p.z), p.z); const line = k.voice.read(dt, a.ch, id), says = !!line; if (line !== k.line) { k.line = line; n.say(line, k.voice.clock); } n.life.turn = mine ? this.turns.read(dt, says) : null; k.t += dt;
      ball.center.copy(n.root.position); ball.center.y += 0.9; const was = n.root.visible; n.root.visible = view.intersectsSphere(ball); k.shade.visible = d < 22; if (!n.root.visible && !k.shade.visible) continue;
      n.listen = mine && !says; n.side = mine ? side : 0; const t = k.t, yaw = n.root.rotation.y + 0.6 * Math.sin(t * 0.23) + 0.3 * Math.sin(t * 0.11); n.look = mine ? k.gaze.set(me.x, me.y + 0.07, me.z) : d < 5 ? me : k.gaze.set(p.x + Math.sin(yaw) * 5, n.root.position.y + 1.45, p.z + Math.cos(yaw) * 5);
      n.update(dt, cam, height); if (!was || (d < 9 && (pc || this.n % 4 === 0)) || (this.n + i * 7) % 24 === 0) n.shadow(this.T.renderer);
    }
  }
  dispose() { this.gone = true; for (const [id, k] of [...this.all]) this.drop(id, k); this.dark?.dispose(); }
}
