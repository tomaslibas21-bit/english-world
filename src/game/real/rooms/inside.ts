// The rooms while one plays (cinematic.ts): gets a room ready while its door is near and behind the door's fade, draws it with the
// learner, the guests and whoever one talks to, with the camera behind the learner and over the shoulder in a talk, and hands
// back to the town. What a room is made of: room.ts and the rooms' own files.
import * as THREE from "three";
import { BUILDINGS } from "../../world/layout";
import { Folk, type Spot } from "../folk";
import type { Hero } from "../hero";
import { MOVES, SEE, type Tier } from "../materials";
import type { Field } from "../person";
import { withGuide } from "../guide";
import { Pace, Follow, castWalker, talkShot, turnTo } from "../play";
import type { Film } from "../stage";
import { LOTS } from "../town/plan";
import { guestsOf, standIn } from "./guests";
import { Talkers, expectTalkers, fetchTalkers, type Speaker } from "./talkers";
import { ROOMS, hasRoom } from "./index";
import { letters } from "./letters";
import { Pads } from "./pads";
import { PLANS, createRoom, warm, type RoomStage } from "./room";
import type { RoomSpec, Side } from "./set";
import { GAMES } from "../games";
import { marks } from "../games/marks";
import type { Play, PlayId, Scene } from "../games/types";

/** Somebody the game has in the room: their figure there tells where they stand, which way they look and whether they speak. */
export interface Actor { id: string; woman?: boolean; ch: Speaker["ch"] }
export interface Talk { id: string; free: { width: number; height: number; picture: { x0: number; x1: number; y0: number; y1: number } } | null }
/** How light it is where somebody stands (the room's light for people, six ways: tools/real/room_bake.py): what a face gets that looks along x, z. */
class Meter {
  private a: Uint8ClampedArray | null = null; private n = 40; private m = 32;
  constructor(f: Field | null, private w: number, private d: number) { const i = f?.map.image as CanvasImageSource & { width: number; height: number } | undefined; if (!i?.width) return; const c = document.createElement("canvas"); c.width = this.n = i.width; c.height = i.height; this.m = i.height / 6; const x = c.getContext("2d", { willReadFrequently: true }); if (!x) return; x.drawImage(i, 0, 0); this.a = x.getImageData(0, 0, c.width, c.height).data; }
  at(x: number, z: number, dx: number, dz: number) { if (!this.a) return 0; const i = Math.max(0, Math.min(this.n - 1, Math.floor((x / this.w + 0.5) * this.n))), j = Math.max(0, Math.min(this.m - 1, Math.floor((z / this.d + 0.5) * this.m))), l = (k: number) => { const q = ((k * this.m + j) * this.n + i) * 4, a = this.a!; return (0.2126 * a[q] ** 2 + 0.7152 * a[q + 1] ** 2 + 0.0722 * a[q + 2] ** 2) / 65025; }, r = Math.hypot(dx, dz) || 1; return (l(dx > 0 ? 0 : 1) * (dx / r) ** 2 + l(dz > 0 ? 4 : 5) * (dz / r) ** 2) * 0.75 + l(2) * 0.25; }
}
/** Where one stands in the street before each room's door. */
export const DOORS = LOTS.flatMap((b) => { const loc = BUILDINGS.find((q) => q.id === b.id)?.loc; if (!loc || !hasRoom(loc)) return []; const n = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] }[b.face], r = [-n[1], n[0]], ns = Math.abs(n[1]) > 0.5, o = b.door - (ns ? b.w : b.d) / 2, d = (ns ? b.d : b.w) / 2 + 0.8; return [{ id: loc, x: b.x + n[0] * d - r[0] * o, z: b.z + n[1] * d - r[1] * o }]; });
const v = new THREE.Vector3(), eyes = new THREE.Vector3(), his = new THREE.Vector3(), mix = new THREE.Vector3(), q0 = new THREE.Quaternion();

export class Inside {
  room: RoomStage | null = null; private folk: Folk | null = null; private cast: Talkers | null = null; private pads: Pads | null = null; private stand = new Map<string, Spot>(); private asked = new Set<string>(); private inn = false; private follow = new Follow(); private was = new THREE.Vector3(1e6, 0, 0); private speed = 0; private face = 0; private turn = 0; private talk = 0; private t = 0; private off = [0, 0]; private gone = false; private blocked = new Set<string>(); private meter: Meter | null = null; private eye = 1;
  constructor(private r: THREE.WebGLRenderer, private tier: Tier, private at: string, private hero: Hero, private field: Field | undefined, private time: { value: number }, private block: (id: string, boxes: number[][], stands?: Record<string, [number, number]>) => void = () => {}) { this.follow.reach = 0.76; }
  has(id: string | null): id is string { return !!id && hasRoom(id); }
  private urls(id: string) { const s = this.tier === "pc" ? "" : "-s", b = `${this.at}rooms/${id}`; return { light: `${b}${s}.webp`, field: `${b}-f.webp`, view: (d: Side) => `${b}-${d}${s}.webp` }; }
  /** Near a door: the room's pictures come down already, so that the door opens quickly. */
  hint(x: number, z: number) { this.tidy(x, z); for (const d of DOORS) { const q = Math.hypot(d.x - x, d.z - z); if (q < 9 && !this.expected.has(d.id) && this.room?.id !== d.id) { this.expected.add(d.id); expectTalkers(this.tier, d.id); } else if (q > 18 && this.expected.delete(d.id)) expectTalkers(this.tier, d.id, false); } for (const d of DOORS) if (!this.asked.has(d.id) && Math.hypot(d.x - x, d.z - z) < 16) { this.asked.add(d.id); void ROOMS[d.id]().then((s) => { const u = this.urls(d.id); for (const f of [u.light, u.field, ...(Object.keys(s.views ?? { front: 1 }) as Side[]).map(u.view)]) void fetch(f).catch(() => 0); fetchTalkers(this.at, this.tier, d.id); }).catch(() => 0); } }
  private expected = new Set<string>();
  /** The room one has left goes once its door is well behind (its pictures and shapes are half of what a phone can hold). */
  private tidy(x: number, z: number) { if (!this.room || this.inn || this.opening.size) return; const d = DOORS.find((q) => q.id === this.room!.id); if (d ? Math.hypot(d.x - x, d.z - z) > 24 : true) this.drop(); }
  /** Has the room ready to be drawn (behind the door's fade); `all`: with everybody in it, however long that takes. */
  prepare(id: string, all = false): Promise<boolean> {
    if (!this.has(id) || this.gone || this.failed.has(id)) return Promise.resolve(false); if (this.room?.id === id) return Promise.resolve(true); let p = this.opening.get(id); if (!p) { p = this.open(id, all).catch((e) => { console.warn("room", id, e); return false; }).then((ok) => { this.opening.delete(id); if (!ok) this.failed.add(id); return ok; }); this.opening.set(id, p); } return p;
  }
  private opening = new Map<string, Promise<boolean>>(); /** rooms that wouldn't open (tried again when one comes back from the street): there the game draws its own */ readonly failed = new Set<string>();
  private async open(id: string, all: boolean): Promise<boolean> {
    expectTalkers(this.tier, id); this.expected.delete(id); const m = await this.make(id).catch((e) => { console.warn("room", id, e); return null; }); if (!m) return false; if (this.gone) { m.dispose(); return false; }
    { if (!this.blocked.has(id)) { this.blocked.add(id); /* (one walks round those who stand there, too) */ const B = [...m.set.solids, ...(m.spec.people ?? []).filter((s) => s.seat === undefined && !s.way && !s.lie).map((s) => [s.x - 0.2, s.z - 0.2, s.x + 0.2, s.z + 0.2])]; if (B.length) this.block(id, B, m.spec.stands); } const P = m.plan, wear = (id2: string) => standIn(id2), spots: Spot[] = m.spec.people ?? guestsOf(id, P); this.stand.clear(); for (const n of P.npcs) { const s = wear(n.npc), sp: Spot = { who: s.who, x: n.x, z: n.z, rot: n.rot, move: s.move ?? (n.sit ? "sit" : "wait"), wear: s.wear as Spot["wear"], print: s.print, t: n.x * 3, ...(n.sit ? { seat: (n.seat ?? 0.5) - 0.035 } : {}) }; this.stand.set(n.npc, sp); spots.push(sp); } const s = this.tier === "pc" ? "" : "-s", folk = await Folk.load({ shapes: `${this.at}folk${s}.bin`, man: `${this.at}man-skin.webp`, woman: `${this.at}woman-skin.webp` }, this.tier, spots, m.field ?? undefined, () => 0); m.scene.add(folk.group); m.people.at = folk.at; const cast = new Talkers(this.r, this.tier, m); m.settle(); await cast.make(all ? Infinity : undefined).catch((e) => console.warn("cast", e));
      const pads = new Pads(spots.length + P.npcs.length + 8); m.scene.add(pads.mesh);
      // (every shader made before the first picture: the room's with its people, and the learner's in this room's light)
      await warm(this.r, this.tier === "pc", m.scene, m.scene, this.cam); await warm(this.r, this.tier === "pc", this.hero.root, m.scene, this.cam); if (this.gone) { pads.dispose(); cast.dispose(); folk.dispose(); m.dispose(); return false; } this.drop(); this.room = m; marks(m.id, { tier: this.tier, at: this.at }); this.folk = folk; this.cast = cast; this.pads = pads; this.meter = new Meter(m.field, m.plan.w, m.plan.d); }
    return true;
  }
  private async make(id: string) { await letters(this.at); const spec: RoomSpec = await ROOMS[id](), u = this.urls(id); return createRoom(this.r, this.tier, spec, u, this.time); }
  // ---- the small games (games/): their scene comes when one is offered, and stays as long as the room
  private away: [{ x: number }, number][] = []; private scene: { id: PlayId; s: Scene | null; on: boolean } | null = null;
  stageOf(id: PlayId) { return GAMES[id].room; }
  call(id: PlayId) { const R = this.room, cast = this.cast; if (!R || !cast || R.id !== GAMES[id].room || this.scene?.id === id) return; this.unplay(true); const it: NonNullable<Inside["scene"]> = (this.scene = { id, s: null, on: false }); void GAMES[id].make({ r: this.r, tier: this.tier, at: this.at, room: R, hero: this.hero, cast, time: this.time, folk: this.folk }).then(async (s) => { await s.ready; if (this.scene === it && !this.gone) it.s = s; else s.dispose(); }, (e) => console.warn("game", id, e)); }
  private unplay(all = false) { const q = this.scene; if (!q) return; if (q.on) { q.on = false; q.s?.leave(); for (const [p, x] of this.away.splice(0)) p.x = x; this.hero.root.visible = true; } if (all) { q.s?.dispose(); this.scene = null; } }
  /** Draws a game's picture; the room alone while its scene is still on its way. */
  play(g: Play, eye: THREE.PerspectiveCamera, actors: Actor[], film: Film | null, target: THREE.WebGLRenderTarget | null, size: THREE.Vector2, dt: number, fresh: boolean): boolean {
    const R = this.room, h = this.hero, r = this.r, cam = this.cam; if (!R || !g.now) return false; this.call(g.id); if (!this.inn) { this.inn = true; R.scene.add(h.root); R.enter(this.field); h.ground = () => 0; } const q = this.scene, s = q?.id === g.id ? q.s : null; if (q && s && !q.on) { q.on = true; s.enter(); fresh = true; /* (no stand-in for whom the scene moves) */ for (const id of s.own ?? []) { const w = this.stand.get(id), one = w && this.folk?.people.find((p) => p.s === w); if (one) one.x = 1e4; } for (const p of this.folk?.people ?? []) if (s.keep && !s.keep(p.x, p.z)) { this.away.push([p, p.x]); p.x = 1e4; } } this.was.set(1e6, 0, 0); this.talk = 0; this.follow.snap(); SEE.a.value.w = 0;
    cam.copy(eye, false); cam.near = 0.06; cam.far = 90; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); h.root.visible = !!s; const lens = s?.update({ dt, fresh, now: g.now, cam, size, actors }) ?? {}; cam.updateMatrixWorld(true); eyes.copy(h.head).setY(h.head.y + 0.055); R.update(dt); this.folk?.update(dt, cam, h.root.position, [h.root, ...(this.cast?.roots ?? [])]); this.cast?.update(dt, cam, size.y, eyes, actors.filter((a) => !s?.own?.has(a.id)), null, s?.own);
    if (this.pads) { const D = this.pads; D.begin(); for (const o of this.folk?.people ?? []) if (!o.s.lie) D.add(o.x, o.z, o.rot, o.s.seat !== undefined, 0); for (const [id2, p] of this.stand) { const o = this.cast?.get(id2)?.root; if (o?.visible && !s?.own?.has(id2)) D.add(o.position.x, o.position.z, o.rotation.y, p.seat !== undefined, 0); } for (const f of s?.feet?.() ?? []) D.add(...f, 0); if (h.root.visible && !s?.mine) D.add(h.root.position.x, h.root.position.z, h.root.rotation.y, false, 0); D.end(); } MOVES.on.value = 0; if (h.root.visible) castWalker(r, h); r.toneMappingExposure = R.exposure;
    if (film) { film.size(size.x, size.y); film.focus = lens.focus ?? 0; film.aperture = lens.aperture ?? 0; film.extra = null; film.render(R.scene, cam, target); } else { r.setRenderTarget(target); r.render(R.scene, cam); } return true;
  }
  private drop() { this.unplay(true); if (this.room) marks(null); if (this.inn) { this.inn = false; this.room?.leave(this.field); } /* (straight from one room into another: the learner comes along) */ this.pads?.dispose(); this.pads = null; this.cast?.dispose(); this.cast = null; this.folk?.dispose(); this.folk = null; this.room?.dispose(); this.room = null; }
  /** The camera the picture was taken with, for name tags and clicks. */
  readonly cam = new THREE.PerspectiveCamera(50, 1, 0.06, 90); /** how the game walks them just now (cinematic.ts) */ gait: { speed: number; braking: number } | null = null; private pace = new Pace();
  /** Draws the room; false: it isn't ready, the game draws its own. */
  draw(id: string, me: THREE.Object3D, rig: { yaw: number; pitch: number; mode: string }, actors: Actor[], chat: Talk | null, guide: THREE.Object3D, film: Film | null, target: THREE.WebGLRenderTarget | null, size: THREE.Vector2, dt: number, fresh: boolean, lean: number): boolean {
    const R = this.room, h = this.hero, r = this.r, cam = this.cam; if (!R || R.id !== id) return false; this.unplay(); if (!this.inn) { this.inn = true; R.scene.add(h.root); R.enter(this.field); h.ground = () => 0; this.follow.snap(); }
    me.getWorldPosition(v); const go = fresh || v.distanceTo(this.was) > 2 ? 0 : Math.hypot(v.x - this.was.x, v.z - this.was.z) / Math.max(dt, 1e-3); this.was.copy(v); this.speed = this.pace.now(dt, go, this.gait, h); const f = me.rotation.y, aspect = size.x / size.y, up = Math.max(0, v.y); this.turn += (turnTo(this.face, f) / Math.max(dt, 1e-3) - this.turn) * (1 - Math.exp(-dt * 12)); this.face = f; h.air = up > 0.012 ? { up, vy: 0 } : null; h.root.position.copy(v); h.root.rotation.y = f; h.root.visible = me.visible;
    const who = chat ? actors.find((a) => a.id === chat.id) : undefined; for (const a of actors) { const s = this.stand.get(a.id), one = s && this.folk?.people.find((p) => p.s === s); if (!one || !s) continue; if (this.cast?.get(a.id)) { one.x = 1e4; continue; } one.x = a.ch.root.position.x; one.z = a.ch.root.position.z; one.rot = a.ch.root.rotation.y; const speaks = (a.ch.talking ?? 0) > 0; if (s.seat === undefined) s.move = speaks ? "talkA" : (standIn(a.id).move ?? "wait"); }
    // (two may share a place, as those one can have dinner with: only whom the game has there today is seen)
    if (actors.length) for (const [id2, s] of this.stand) if (!actors.some((a) => a.id === id2)) { const one = this.folk?.people.find((p) => p.s === s); if (one) one.x = 1e4; }
    if (who) { const s = this.stand.get(who.id); his.copy(who.ch.root.position).setY((s?.seat !== undefined ? 1.18 : 1.6)); const n = this.cast?.get(who.id); if (n) { n.head.getWorldPosition(his); his.y += 0.075; } } h.look = who ? his : null; h.update(dt, this.speed, this.turn, cam, size.y); eyes.copy(h.head).setY(h.head.y + 0.055); this.talk += ((who ? 1 : 0) - this.talk) * (1 - Math.exp(-dt * 3)); if (who) this.t += dt; else this.t = 0;
    this.follow.yaw = rig.yaw; this.follow.pitch = Math.max(-0.3, Math.min(0.7, 0.1 + (rig.pitch - lean) * 0.8)); this.follow.update(dt, cam, v, h.height, f, 0, aspect, R.ground.free, h.phase); const k = this.talk;
    if (k > 0.01) { mix.copy(cam.position); q0.copy(cam.quaternion); const fov = cam.fov, L = chat?.free, w = L?.width ?? size.x, H = L?.height ?? size.y, b = L?.picture ?? { x0: 0, x1: w, y0: 0, y1: H }, tall = (b.y1 - b.y0) / H; talkShot(cam, eyes, his, false, this.t, (b.x1 - b.x0) / (b.y1 - b.y0)); cam.fov = (2 * Math.atan((Math.tan((cam.fov * Math.PI) / 360) * (tall < 0.5 ? 0.8 : 1)) / tall) * 180) / Math.PI; cam.position.lerp(mix, 1 - k); cam.quaternion.slerp(q0, 1 - k); cam.fov += (fov - cam.fov) * (1 - k); this.off[0] += (w / 2 - (b.x0 + b.x1) / 2 - this.off[0]) * (1 - Math.exp(-dt * 6)); this.off[1] += (H / 2 - (b.y0 + b.y1) / 2 - this.off[1]) * (1 - Math.exp(-dt * 6)); cam.setViewOffset(w, H, this.off[0] * k, this.off[1] * k, w, H); if (k > 0.5) SEE.a.value.w = 0; } else { this.off[0] = this.off[1] = 0; if (cam.view) cam.clearViewOffset(); }
    cam.aspect = aspect; cam.near = 0.06; cam.far = 90; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); R.update(dt); this.folk?.update(dt, cam, v, [h.root, ...(this.cast?.roots ?? [])]); this.cast?.update(dt, cam, size.y, eyes, actors, who?.id ?? null); if (this.pads) { const D = this.pads; D.begin(); for (const o of this.folk?.people ?? []) if (!o.s.lie) D.add(o.x, o.z, o.rot, o.s.seat !== undefined, 0); for (const [id2, s] of this.stand) { const o = this.cast?.get(id2)?.root; if (o?.visible) D.add(o.position.x, o.position.z, o.rotation.y, s.seat !== undefined, 0); } if (h.root.visible) D.add(v.x, v.z, f, false, up); D.end(); } MOVES.on.value = 0; castWalker(r, h);
    // (in a talk the camera opens for the face it looks at, as somebody who films would: by a window hardly, behind a counter under a dark shelf by half)
    if (who && this.meter) { const l = this.meter.at(his.x, his.z, v.x - his.x, v.z - his.z); this.eye += (Math.min(1.6, Math.max(1, (0.2 / Math.max(l, 0.01)) ** 0.6)) - this.eye) * (fresh ? 1 : 1 - Math.exp(-dt * 3)); if (import.meta.env.DEV) (window as unknown as { __eye?: number[] }).__eye = [l, this.eye]; } const ev = R.exposure * (1 + (this.eye - 1) * k); r.toneMappingExposure = ev;
    withGuide(guide, cam.position, v, () => { if (film) { film.size(size.x, size.y); film.focus = k > 0.05 && who ? cam.position.distanceTo(his) - 0.06 : 0; film.aperture = 0.0105 * k; film.extra = who ? null : guide; film.render(R.scene, cam, target); } else { r.setRenderTarget(target); r.render(R.scene, cam); if (!who) { const ac = r.autoClear; r.autoClear = false; r.render(guide, cam); r.autoClear = ac; } } }, ev, 0.3); return true;
  }
  /** Back in the street. */
  leave() { this.failed.clear(); if (!this.inn) return; this.inn = false; this.unplay(); this.room?.leave(this.field); this.talk = 0; SEE.a.value.w = 0; }
  get inside() { return this.inn; }
  dispose() { this.gone = true; this.leave(); this.drop(); }
}
export { PLANS };
