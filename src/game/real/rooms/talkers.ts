// Those one talks to in a room (cast.ts), where the game has them: made while the door's fade is on, the nearest first; the
// others follow while one looks round, and until then a townsperson in their clothes stands there (guests.ts).
import * as THREE from "three";
import { contextEpoch } from "../thrift";
import { warm } from "../shaders/warm";
import type { Npc } from "../cast";
import { Turns, Voice, type Speaks } from "../cast/voice";
import type { Tier } from "../materials";
import type { Speech } from "../person";
import { stands } from "../talkfilm";
import { useStore } from "../../../state/store";
import { PLANS, breath, type RoomStage } from "./room";

/** Somebody the game has in the room, as far as it is needed here: where they stand and what their mouth does. */
export interface Speaker { id: string; ch: { root: THREE.Object3D } & Speaks }
interface One { n: Npc; work: Npc["work"]; voice: Voice; line: Speech | null; gaze: THREE.Vector3; t: number }
const v = new THREE.Vector3(), d = new THREE.Vector3(), ball = new THREE.Sphere(new THREE.Vector3(), 1.15), view = new THREE.Frustum(), m = new THREE.Matrix4();
/** The pictures and shapes of a room's people come down before its door opens. */
export function fetchTalkers(at: string, tier: Tier, id: string) { const L = PLANS[id]?.npcs ?? []; if (!L.length) return; const s = tier === "pc" ? "" : "-s", b = `${at}cast/`; void import("../cast").then(({ isCast, fileOf }) => { const ids = L.map((n) => n.npc).filter(isCast).map(fileOf); if (ids.length) for (const f of ["cast.bin", `skin${s}.webp`, "marks.webp", `relief${s}.webp`, "lines.webp", ...ids.map((x) => x + ".bin")]) void fetch(b + f).catch(() => 0); }).catch(() => 0); }

/** One stands before this room's door (`on`), or has walked on: its people are begun beside the page, or let go of again. */
export function expectTalkers(tier: Tier, id: string, on = true) { const L = (PLANS[id]?.npcs ?? []).map((n) => n.npc); if (L.length) void import("../cast").then((m) => { if (on) m.awaited(tier, L); else m.unawaited(tier, L); }).catch(() => 0); }

/** What looks upwards at the height of a table, within reach of each of these places: nine numbers a triangle. (Asked of the shapes once, in one go: a ray for each question took half a second.) */
export function flats(g: THREE.Object3D, L: { x: number; z: number }[]): number[][] {
  const out = L.map((): number[] => []), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), id = new THREE.Matrix4(); g.updateMatrixWorld(true); if (!L.length) return out;
  const take = () => { if (Math.max(a.y, b.y, c.y) < 0.42 || Math.min(a.y, b.y, c.y) > 1.42) return;
    const nx = (b.y - a.y) * (c.z - a.z) - (b.z - a.z) * (c.y - a.y), ny = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z), nz = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x); if (ny <= 0.7 * Math.hypot(nx, ny, nz)) return;
    L.forEach((p, k) => { if (Math.min(a.x, b.x, c.x) < p.x + 0.8 && Math.max(a.x, b.x, c.x) > p.x - 0.8 && Math.min(a.z, b.z, c.z) < p.z + 0.8 && Math.max(a.z, b.z, c.z) > p.z - 0.8) out[k].push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); }); };
  g.traverse((o) => { const q = o as THREE.Mesh; if (!q.isMesh || !q.geometry.index) return; const P = q.geometry.getAttribute("position"), X = q.geometry.index, M = q.matrixWorld.equals(id) ? null : q.matrixWorld, A = P.array, plain = !M && !(P as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute && P.itemSize === 3 && !P.normalized;
    if (plain) { const I = X.array; for (let i = 0; i < X.count; i += 3) { const u = I[i] * 3, y = A[u + 1]; if (y < 0.35 || y > 1.5) continue; const v = I[i + 1] * 3, w = I[i + 2] * 3; a.set(A[u], y, A[u + 2]); b.set(A[v], A[v + 1], A[v + 2]); c.set(A[w], A[w + 1], A[w + 2]); take(); } return; }
    for (let i = 0; i < X.count; i += 3) { const u = X.getX(i), v = X.getX(i + 1), w = X.getX(i + 2); a.fromBufferAttribute(P, u); b.fromBufferAttribute(P, v); c.fromBufferAttribute(P, w); if (M) { a.applyMatrix4(M); b.applyMatrix4(M); c.applyMatrix4(M); } take(); } });
  return out;
}
/** The highest of them over (x, z), up to a seated person's chin; -1: none. */
function onTop(T: number[], x: number, z: number): number {
  let y = -1; for (let i = 0; i < T.length; i += 9) { const ax = T[i] - x, az = T[i + 2] - z, bx = T[i + 3] - x, bz = T[i + 5] - z, cx = T[i + 6] - x, cz = T[i + 8] - z, u = bx * cz - bz * cx, v = cx * az - cz * ax, w = ax * bz - az * bx, s = u + v + w; if (!s || (u < 0 || v < 0 || w < 0) && (u > 0 || v > 0 || w > 0)) continue; const h = (T[i + 1] * u + T[i + 4] * v + T[i + 7] * w) / s; if (h > y && h < 1.42 && h > 0.42) y = h; } return y;
}

export class Talkers {
  private all = new Map<string, One>(); private turns = new Turns(); private gone = false; private n = 0;
  private desks = new Map<string, { y: number; z: number } | null>();
  /** (the desks are looked for at once: later the room's shapes are on the graphics card only) */
  constructor(private r: THREE.WebGLRenderer, private tier: Tier, private room: RoomStage) { const L = room.plan.npcs.map((p) => ({ ...p, rot: this.faces(p.npc, p.rot) })), tops = flats(room.group, L); L.forEach((p, i) => this.desks.set(p.npc, this.desk(p, tops[i]))); }
  /** Which way they look: as the game has them, or as their chair stands in this room. */
  private faces(id: string, rot: number) { return this.room.spec.faces?.[id] ?? rot; }
  get(id: string) { return this.all.get(id)?.n; }
  /** Whoever is still on the way: a stand-in is seen for them. */
  readonly due = new Set<string>();
  /** What stands under the feet: for the soft shadow on the floor. */
  get roots() { return [...this.all.values()].map((o) => o.n.root); }
  /** Makes them one after the other. Done when the first is there and `wait` ms are over, or all are. */
  async make(wait = 2500): Promise<void> {
    const ep = contextEpoch(), dead = () => this.gone || ep !== contextEpoch();
    const active = useStore.getState().conv.npcId;
    const { makeNpc, isCast, awaited } = await import("../cast"), P = this.room.plan, L = P.npcs.filter((n) => isCast(n.npc)).sort((a, b) => (a.npc === active ? -1 : b.npc === active ? 1 : 0) || Math.hypot(a.x - P.spawn.x, a.z - P.spawn.z) - Math.hypot(b.x - P.spawn.x, b.z - P.spawn.z)), t0 = performance.now(); if (!L.length) return; awaited(this.tier, L.map((n) => n.npc)); for (const n of L) this.due.add(n.npc);
    await new Promise<void>((ok) => { let settled = false; const finish = () => { if (!settled) { settled = true; ok(); } }; void (async () => { for (const p of L) { if (settled) await new Promise((r) => setTimeout(r, 600)); if (dead()) break; try { const n = await makeNpc(this.r, this.tier, p.npc, this.room.field ?? undefined); await breath(); if (dead()) { if (ep === contextEpoch()) n.dispose(); break; } n.root.position.set(p.x, 0, p.z); n.root.rotation.y = this.faces(p.npc, p.rot); const free = stands(p.npc), desk = free ? null : this.desks.get(p.npc) ?? null; if (free) n.life.stand = "hang"; n.place = p.sit ? { pose: "sit", seat: p.seat ?? 0.48, desk: desk ?? undefined } : desk ? { pose: "counter", desk } : { pose: "stand" }; if (!desk) n.work = null; n.own.open(this.r); await warm(this.r, this.tier === "pc", n.root, this.room.scene, new THREE.PerspectiveCamera(), undefined, false, [], undefined, dead); if (dead()) { if (ep === contextEpoch()) n.dispose(); break; } n.shadow(this.r); this.room.scene.add(n.root); this.all.set(p.npc, { n, work: n.work, voice: new Voice(), line: null, gaze: new THREE.Vector3(), t: p.x * 3 + p.z }); } catch (e) { console.warn("cast", p.npc, e); } this.due.delete(p.npc); if (performance.now() - t0 > wait) finish(); } finish(); })(); });
  }
  /** The counter or table before them: how high, and how far off its edge is. */
  private desk(p: { x: number; z: number; rot: number; sit?: boolean }, T: number[]): { y: number; z: number } | null {
    const s = Math.sin(p.rot), c = Math.cos(p.rot), top = (z: number) => { const y = onTop(T, p.x + s * z, p.z + c * z); return y > (p.sit ? 0.6 : 0.8) && y < 1.2 ? y : null; };
    let far = -1; const reach = p.sit ? 0.62 : 0.72; let y = top(reach); if (y === null) return null; for (let z = reach; z > 0.16; z -= 0.08) { const h = top(z); if (h === null) break; far = z; y = Math.min(y, h); /* (not the saucer that stands on it) */ } let off = far - 0.08; for (let i = 0; i < 5; i++) { const z = (far + off) / 2; if (top(z) === null) off = z; else far = z; } return { y, z: Math.max(0.24, far) };
  }
  /** `me`: the learner's eyes; `chat`: whom they talk with. */
  update(dt: number, cam: THREE.PerspectiveCamera, height: number, me: THREE.Vector3, actors: Speaker[], chat: string | null, /** somebody else moves these just now */ not?: ReadonlySet<string>, /** on which side of whom one talks with the camera is not */ side = 0) {
    if (!this.all.size) return; this.n++; view.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); let i = 0;
    for (const [id, o] of this.all) { if (not?.has(id)) continue;
      const { n } = o, a = actors.find((q) => q.id === id); i++; if (!a && actors.length) { n.root.visible = false; continue; } if (a) { n.root.position.set(a.ch.root.position.x, 0, a.ch.root.position.z); n.root.rotation.y = this.faces(id, a.ch.root.rotation.y); } const mine = chat === id, off = Math.hypot(me.x - n.root.position.x, me.z - n.root.position.z), near = mine || off < 2.6;
      const line = o.voice.read(dt, a?.ch, id), says = !!line; if (line !== o.line) { o.line = line; n.say(line, o.voice.clock); } n.life.turn = mine ? this.turns.read(dt, says) : null;
      ball.center.copy(n.root.position).setY(0.9); const was = n.root.visible; n.root.visible = view.intersectsSphere(ball); o.t += dt; if (!n.root.visible) continue;
      // (from afar they see to their work, or look about; whoever comes near is looked at)
      n.listen = mine && !says; n.side = mine ? side : 0; n.work = near ? null : o.work; if (near) n.look = mine ? o.gaze.set(me.x, me.y + 0.07, me.z) /* (a little higher than the learner's eyes: the camera stands above them, and eyes that look down look sleepy) */ : me; else { const t = o.t, k = o.work && Math.sin(t * 0.31) > -0.5 ? 1 : 0, yaw = n.root.rotation.y + (k ? 0.12 * Math.sin(t * 0.4) : 0.6 * Math.sin(t * 0.23) + 0.3 * Math.sin(t * 0.11)); n.look = o.gaze.set(n.root.position.x + Math.sin(yaw) * (k ? 0.6 : 4), k ? 0.95 : 1.45, n.root.position.z + Math.cos(yaw) * (k ? 0.6 : 4)); }
      n.update(dt, cam, height); if ((mine && (this.tier === "pc" || !was || this.n % 4 === 0)) || (this.n + i * 7) % 24 === 0) n.shadow(this.r);
    }
  }
  dispose() { this.gone = true; for (const o of this.all.values()) { o.n.root.removeFromParent(); o.n.dispose(); } this.all.clear(); }
}
