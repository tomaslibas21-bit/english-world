// Those one talks to in a room (cast.ts), where the game has them: made while the door's fade is on, the nearest first; the
// others follow while one looks round, and until then a townsperson in their clothes stands there (guests.ts).
import * as THREE from "three";
import type { Npc } from "../cast";
import type { Tier } from "../materials";
import type { Speech } from "../person";
import { PLANS, type RoomStage } from "./room";

/** Somebody the game has in the room, as far as it is needed here: where they stand and what their mouth does. */
export interface Speaker { id: string; ch: { root: THREE.Object3D; talking?: number; mouthOpen?: number; vowel?: (() => number | null) | null } }
interface One { n: Npc; work: Npc["work"]; live: Speech; says: boolean; gaze: THREE.Vector3; t: number }
const v = new THREE.Vector3(), d = new THREE.Vector3(), ball = new THREE.Sphere(new THREE.Vector3(), 1.15), view = new THREE.Frustum(), m = new THREE.Matrix4();
/** The pictures and shapes of a room's people come down before its door opens. */
export function fetchTalkers(at: string, tier: Tier, id: string) { const L = PLANS[id]?.npcs ?? []; if (!L.length) return; const s = tier === "pc" ? "" : "-s", b = `${at}cast/`; void import("../cast").then(({ isCast }) => { const ids = L.map((n) => n.npc).filter(isCast); if (ids.length) for (const f of ["cast.bin", `skin${s}.webp`, "marks.webp", `relief${s}.webp`, "lines.webp", ...ids.map((x) => x + ".bin")]) void fetch(b + f).catch(() => 0); }).catch(() => 0); }

/** One stands before this room's door (`on`), or has walked on: its people are begun beside the page, or let go of again. */
export function expectTalkers(tier: Tier, id: string, on = true) { const L = (PLANS[id]?.npcs ?? []).map((n) => n.npc); if (L.length) void import("../cast").then((m) => { if (on) m.awaited(tier, L); else m.unawaited(tier, L); }).catch(() => 0); }

export class Talkers {
  private all = new Map<string, One>(); private gone = false; private n = 0;
  private desks = new Map<object, { y: number; z: number } | null>();
  /** (the desks are looked for at once: later the room's shapes are on the graphics card only) */
  constructor(private r: THREE.WebGLRenderer, private tier: Tier, private room: RoomStage) { for (const p of room.plan.npcs) this.desks.set(p, this.desk(p)); }
  get(id: string) { return this.all.get(id)?.n; }
  /** What stands under the feet: for the soft shadow on the floor. */
  get roots() { return [...this.all.values()].map((o) => o.n.root); }
  /** Makes them one after the other. Done when the first is there and `wait` ms are over, or all are. */
  async make(wait = 2500): Promise<void> {
    const { makeNpc, isCast, awaited } = await import("../cast"), P = this.room.plan, L = P.npcs.filter((n) => isCast(n.npc)).sort((a, b) => Math.hypot(a.x - P.spawn.x, a.z - P.spawn.z) - Math.hypot(b.x - P.spawn.x, b.z - P.spawn.z)), t0 = performance.now(); if (!L.length) return; awaited(this.tier, L.map((n) => n.npc));
    await new Promise<void>((ok) => { void (async () => { for (const p of L) { if (this.gone) break; try { const n = await makeNpc(this.r, this.tier, p.npc, this.room.field ?? undefined); if (this.gone) { n.dispose(); break; } n.root.position.set(p.x, 0, p.z); n.root.rotation.y = p.rot; const desk = this.desks.get(p) ?? null; n.place = p.sit ? { pose: "sit", seat: p.seat ?? 0.48, desk: desk ?? undefined } : desk ? { pose: "counter", desk } : { pose: "stand" }; if (!desk) n.work = null; this.room.scene.add(n.root); n.shadow(this.r); const f = new Float32Array(1); this.all.set(p.npc, { n, work: n.work, live: { rate: 0, n: 1, open: f.slice(), wide: f.slice(), round: f.slice(), teeth: f.slice(), loud: f.slice() }, says: false, gaze: new THREE.Vector3(), t: p.x * 3 + p.z }); } catch (e) { console.warn("cast", p.npc, e); } if (performance.now() - t0 > wait) ok(); } ok(); })(); });
  }
  /** The counter or table before them: how high, and how far off its edge is. */
  private desk(p: { x: number; z: number; rot: number; sit?: boolean }): { y: number; z: number } | null {
    const s = Math.sin(p.rot), c = Math.cos(p.rot), ray = new THREE.Raycaster(), top = (z: number) => { ray.set(v.set(p.x + s * z, 1.42, p.z + c * z), d.set(0, -1, 0)); ray.far = 1; const h = ray.intersectObject(this.room.group, true).find((q) => (q.face?.normal.y ?? 0) > 0.7); return h && h.point.y > (p.sit ? 0.6 : 0.8) && h.point.y < 1.2 ? h.point.y : null; };
    let far = -1; const reach = p.sit ? 0.62 : 0.72; this.room.group.updateMatrixWorld(true); let y = top(reach); if (y === null) return null; for (let z = reach; z > 0.16; z -= 0.08) { const h = top(z); if (h === null) break; far = z; y = Math.min(y, h); /* (not the saucer that stands on it) */ } let off = far - 0.08; for (let i = 0; i < 5; i++) { const z = (far + off) / 2; if (top(z) === null) off = z; else far = z; } return { y, z: Math.max(0.24, far) };
  }
  /** `me`: the learner's eyes; `chat`: whom they talk with. */
  update(dt: number, cam: THREE.PerspectiveCamera, height: number, me: THREE.Vector3, actors: Speaker[], chat: string | null, /** somebody else moves these just now */ not?: ReadonlySet<string>, /** on which side of whom one talks with the camera is not */ side = 0) {
    if (!this.all.size) return; this.n++; view.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); let i = 0;
    for (const [id, o] of this.all) { if (not?.has(id)) continue;
      const { n } = o, a = actors.find((q) => q.id === id); i++; if (!a && actors.length) { n.root.visible = false; continue; } if (a) { n.root.position.set(a.ch.root.position.x, 0, a.ch.root.position.z); n.root.rotation.y = a.ch.root.rotation.y; } const mine = chat === id, off = Math.hypot(me.x - n.root.position.x, me.z - n.root.position.z), near = mine || off < 2.6;
      const says = (a?.ch.talking ?? 0) > 0, w = a?.ch.mouthOpen ?? 0, q = a?.ch.vowel?.() ?? 0.4, L = o.live; L.open[0] = w * 0.95; L.loud[0] = w; L.round[0] = w * q * 0.8; L.wide[0] = w * (1 - q) * 0.7; L.teeth[0] = w * (1 - q) * 0.35; if (says !== o.says) { o.says = says; n.say(says ? L : null, () => 0); }
      ball.center.copy(n.root.position).setY(0.9); n.root.visible = view.intersectsSphere(ball); o.t += dt; if (!n.root.visible) continue;
      // (from afar they see to their work, or look about; whoever comes near is looked at)
      n.listen = mine && !says; n.side = mine ? side : 0; n.work = near ? null : o.work; if (near) n.look = me; else { const t = o.t, k = o.work && Math.sin(t * 0.31) > -0.5 ? 1 : 0, yaw = n.root.rotation.y + (k ? 0.12 * Math.sin(t * 0.4) : 0.6 * Math.sin(t * 0.23) + 0.3 * Math.sin(t * 0.11)); n.look = o.gaze.set(n.root.position.x + Math.sin(yaw) * (k ? 0.6 : 4), k ? 0.95 : 1.45, n.root.position.z + Math.cos(yaw) * (k ? 0.6 : 4)); }
      n.update(dt, cam, height); if ((mine && (this.tier === "pc" || this.n % 4 === 0)) || (this.n + i * 7) % 24 === 0) n.shadow(this.r);
    }
  }
  dispose() { this.gone = true; for (const o of this.all.values()) { o.n.root.removeFromParent(); o.n.dispose(); } this.all.clear(); }
}
