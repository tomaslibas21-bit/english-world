// The rooms while one plays (cinematic.ts): gets a room ready while its door is near and behind the door's fade, draws it with the
// learner, the guests and whoever one talks to, with the camera behind the learner and over the shoulder in a talk, and hands
// back to the town. What a room is made of: room.ts and the rooms' own files.
import { Boards, type BoardSource } from "../town/boards";
import { Attention, deskAt, folkSights, roomDesks, roomSights, type Sight } from "../attend";
import * as THREE from "three";
import { pixels } from "../six";
import { BUILDINGS } from "../../world/layout";
import { useStore } from "../../../state/store";
import { Folk, type Spot } from "../folk";
import type { Hero } from "../hero";
import { SUN, adapted } from "../light";
import { MOVES, SEE, type Tier } from "../materials";
import type { Field } from "../person";
import { withGuide } from "../guide";
import { Acts } from "../talkacts";
import { TalkCam, type Clear } from "../talkcam";
import { PLAIN, talkFilm, type TalkFilm } from "../talkfilm";
import { between } from "./block";
import { Seat } from "./seat";
import { LIBRARY_CHAIRS } from "../../world/libraryRoom";
import { Melt } from "../melt";
import { FOLLOW } from "../../camera";
import { Pace, Follow, castWalker, talkShot, turnTo } from "../play";
import type { Film } from "../stage";
import { LOTS } from "../town/plan";
import { guestsOf, standIn } from "./guests";
import { Talkers, expectTalkers, fetchTalkers, type Speaker } from "./talkers";
import { EDITION } from "../../../edition";
import { ROOMS, hasRoom } from "./index";
import { letters } from "./letters";
import { Pads } from "./pads";
import { PLANS, breath, createRoom, type Plan, type RoomStage } from "./room";
import { contextEpoch } from "../thrift";
import { unseen } from "../shaders/stroke";
import { warm, watch } from "../shaders/warm";
import { standstill } from "../line";
import { hurried, paced, Unwanted, mark } from "../turns";
import { Soft } from "../soft";
import type { RoomSpec, Side } from "./set";
import { GAMES } from "../games";
import { marks } from "../games/marks";
import type { Play, PlayId, Scene } from "../games/types";

/** The door they have set out for; `sure`: they are led there, else the marker only stands over it. */
export interface Bound { id: string; sure: boolean }
/** Somebody the game has in the room: their figure there tells where they stand, which way they look and whether they speak. */
export interface Actor { id: string; woman?: boolean; ch: Speaker["ch"] }
/** What a camera of the phone's asks for: where it is sharp, how open it is, on which side of the learner it is not (light comes from there). */
export interface Rung { focus: number; aperture: number; side: number; /** what the learner looks at while they listen */ gaze?: THREE.Vector3 }
export interface Talk { id: string; free: { width: number; height: number; picture: { x0: number; x1: number; y0: number; y1: number } } | null }
/** How light it is where somebody stands (the room's light for people, six ways: tools/real/room_bake.py): what a face gets that looks along x, z. */
export class Meter {
  private a: Uint8ClampedArray | Uint8Array | null = null; private n = 40; private m = 32;
  constructor(f: Field | null, private w: number, private d: number) { if (!(f?.map.image as { width?: number } | undefined)?.width) return; const q = pixels(f!.map); this.n = q.w; this.m = q.h / 6; this.a = q.d; }
  at(x: number, z: number, dx: number, dz: number) { if (!this.a) return 0; const i = Math.max(0, Math.min(this.n - 1, Math.floor((x / this.w + 0.5) * this.n))), j = Math.max(0, Math.min(this.m - 1, Math.floor((z / this.d + 0.5) * this.m))), l = (k: number) => { const q = ((k * this.m + j) * this.n + i) * 4, a = this.a!; return (0.2126 * a[q] ** 2 + 0.7152 * a[q + 1] ** 2 + 0.0722 * a[q + 2] ** 2) / 65025; }, r = Math.hypot(dx, dz) || 1; return (l(dx > 0 ? 0 : 1) * (dx / r) ** 2 + l(dz > 0 ? 4 : 5) * (dz / r) ** 2) * 0.75 + l(2) * 0.25; }
}
/** Where one stands in the street before each room's door. */
export const DOORS = LOTS.flatMap((b) => { const loc = BUILDINGS.find((q) => q.id === b.id)?.loc; if (!loc || !hasRoom(loc)) return []; const n = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] }[b.face], r = [-n[1], n[0]], ns = Math.abs(n[1]) > 0.5, o = b.door - (ns ? b.w : b.d) / 2, d = (ns ? b.d : b.w) / 2 + 0.8; return [{ id: loc, x: b.x + n[0] * d - r[0] * o, z: b.z + n[1] * d - r[1] * o }]; });
const v = new THREE.Vector3(), eyes = new THREE.Vector3(), his = new THREE.Vector3(), mix = new THREE.Vector3(), from = new THREE.Vector3(), on = new THREE.Vector3(), q0 = new THREE.Quaternion(), smooth = (t: number) => t * t * (3 - 2 * t);

const HER = new Set("ana sophie pili ines lucy maggie rosa dot queta mrs_lee tona renata".split(" "));
export class Inside {
  private boards?: Boards;
  room: RoomStage | null = null; private folk: Folk | null = null; private cast: Talkers | null = null; private pads: Pads | null = null; private stand = new Map<string, Spot>(); private asked = new Set<string>(); private inn = false; private follow = new Follow(); private was = new THREE.Vector3(1e6, 0, 0); private speed = 0; private face = 0; private turn = 0; private talk = 0; private t = 0; private off = [0, 0]; private gone = false; private blocked = new Set<string>(); private meter: Meter | null = null; private eye = 1; /** the camera of a talk */ private film = new TalkCam(); /** what the learner does in it */ private acts = new Acts(); private top = (x: number, z: number) => this.room?.block.top(x, z) ?? null;
  private chair: Seat | null = null;
  private melt = new Melt();
  /** talks as film, if that is switched on */ private reel: TalkFilm | null;
  /** Whoever is in the room besides those the game itself knows (they have a talk of their own): one can say hello to them. */
  others(): { x: number; z: number; female: boolean }[] { const known = new Set(this.stand.values()); return (this.folk?.people ?? []).filter((p) => p.x < 1e3 && !known.has(p.s)).map((p) => ({ x: p.x, z: p.z, female: HER.has(p.s.who) })); }
  private aroundChair(actors: Actor[]) {
    return [...actors.map(a => a.ch.root.position), ...(this.folk?.people ?? [])];
  }
  private letGo() { this.chair?.release(this.hero); this.chair = null; }
  /** Is the way from a face to the camera free: of the room's things and of its guests? */
  private clear: Clear = (f, e) => { const R = this.room; if (!R || R.ground.open!(f, e) < 0.99 || !R.block.clear(f, e)) return false; for (const p of this.folk?.people ?? []) if (p.x < 1e3 && between(f, e, p.x, p.z, p.s.lie ? 0.6 : p.s.seat !== undefined ? 1.42 : 1.85)) return false; for (const r of this.cast?.roots ?? []) if (r.visible && Math.hypot(r.position.x - his.x, r.position.z - his.z) > 0.45 && between(f, e, r.position.x, r.position.z, 1.85)) return false; return true; };
  constructor(private r: THREE.WebGLRenderer, private tier: Tier, private at: string, private hero: Hero, private field: Field | undefined, private time: { value: number }, private block: (id: string, boxes: number[][], stands: Record<string, [number, number]> | undefined, plan?: Plan) => void = () => {}, private source?: BoardSource) { this.follow.reach = 0.76; this.reel = talkFilm(r, tier); }
  has(id: string | null): id is string { return !!id && hasRoom(id); }
  private urls(id: string) { const s = this.tier === "pc" ? "" : "-s", b = `${this.at}rooms/${id}`; return { light: `${b}${s}.webp`, field: `${b}-f.webp`, view: (d: Side) => `${b}-${d}${s}.webp` }; }
  /** Near a door: the room's pictures come down already, so that the door opens quickly. `speed`: how fast they walk; null: they sit in a car, and nobody goes in from there.
   *  (Whoever only came past had each room on the way begun all the same, on foot and by car: on a laptop with other programs beside it that was a stop of up to a second at every door.) */
  hint(x: number, z: number, speed: number | null = 0, bound: Bound | null = null) { this.bound = speed === null ? null : bound?.id ?? null; this.tidy(x, z); if (speed === null) { this.step.set(1e6, 0); return; } this.ahead(x, z, bound); const to = this.toward(x, z, speed); for (const d of DOORS) { const q = Math.hypot(d.x - x, d.z - z); if (q < 9 && (speed < 0.7 || to === d.id) && !this.expected.has(d.id) && this.room?.id !== d.id) { this.expected.add(d.id); expectTalkers(this.tier, d.id); } else if (q > 18 && this.expected.delete(d.id)) expectTalkers(this.tier, d.id, false); } for (const d of DOORS) if (!this.asked.has(d.id) && Math.hypot(d.x - x, d.z - z) < 16 && (speed < 2.4 || to === d.id)) { this.asked.add(d.id); void ROOMS[d.id]().then((s) => { if (this.gone) return; const u = this.urls(d.id); for (const f of [u.light, u.field, ...(Object.keys(s.views ?? { front: 1 }) as Side[]).map(u.view)]) void fetch(f).catch(() => 0); fetchTalkers(this.at, this.tier, d.id); }).catch(() => 0); } }
  private tell = new Map<string, () => void>(); private expected = new Set<string>(); private step = new THREE.Vector2(1e6, 0);
  private bound: string | null = null; private begun: string | null = null; private left: { id: string; q: number } | null = null;
  /** Where they have set out for: that room is begun further off, or it is still being made when they stand before it. Once each time they come near. (The way to a door has corners: that it leads there shows only on its last metres, 0.2 seconds before the café's.) */
  private ahead(x: number, z: number, to: Bound | null) {
    const d = to && DOORS.find((q) => q.id === to.id), q = d ? Math.hypot(d.x - x, d.z - z) : Infinity, was = this.left; this.left = to ? { id: to.id, q } : null; if (!to || q > 60 || this.begun !== to.id) this.begun = null; if (!to) return;
    if (this.begun || this.inn || this.room?.id === to.id || this.opening?.id === to.id || q > (to.sure ? 45 : 28) || (this.opening && !to.sure)) return;
    /* (the marker stands over it, but they only look about) */ if (!to.sure && !(was?.id === to.id && was.q - q > Math.max(0.1, 0.5 * Math.hypot(x - this.step.x, z - this.step.y)))) return;
    /* (a phone holds the room one has left until its door is well behind) */ if (this.tier !== "pc" && this.room) return;
    this.begun = to.id; void this.prepare(to.id);
  }
  /** Whoever walks up to a door finds its room ready: begun some metres before it, one at a time. Only when their way leads to the door itself, not past it. Which one it is. */
  private toward(x: number, z: number, speed: number): string | null {
    const dx = x - this.step.x, dz = z - this.step.y, l = Math.hypot(dx, dz); this.step.set(x, z); if (l < 0.12 || l > 8 || this.inn) return null; let to: string | null = null;
    for (const d of DOORS) { const a = d.x - x, b = d.z - z, q = Math.hypot(a, b); if (q > 12) { this.failed.delete(d.id); continue; } const on = (a * dx + b * dz) / l, past = Math.abs(a * dz - b * dx) / l; if (to || on <= 0 || past > (q < 3 ? 1.5 : speed > 2.4 ? 0.8 : 1.1)) continue; to = d.id; if (this.opening || this.room?.id === d.id || this.failed.has(d.id)) continue; void this.prepare(d.id); }
    return to;
  }
  /** The room one has left goes once its door is well behind (its pictures and shapes are half of what a phone can hold). */
  private tidy(x: number, z: number) { if (!this.room || this.inn || this.opening) return; const d = DOORS.find((q) => q.id === this.room!.id); if (d ? Math.hypot(d.x - x, d.z - z) > (this.room.id === this.bound ? 60 : 24) : true) { if (this.begun === this.room.id) this.begun = null; this.drop(); } }
  /** Has the room ready to be drawn (behind the door's fade); `all`: with everybody in it, however long that takes. */
  prepare(id: string, all = false, retry = false, wait?: number): Promise<boolean> {
    if (!this.has(id) || this.gone || (!retry && this.failed.has(id))) return Promise.resolve(false);
    if (this.opening?.id === id) return this.opening.done;
    this.opening?.cancel();
    if (this.room?.id === id) return Promise.resolve(true);
    // A second door can open before the first one finishes. Only the last may change the room.
    let stop!: () => void, cancelled = false;
    const stopped = new Promise<false>((ok) => { stop = () => { cancelled = true; ok(false); }; });
    const end = standstill(() => { console.warn("room took too long", id); stop(); }, 50000);
    const off = () => cancelled || this.gone;
    const done = Promise.race([this.open(id, all, off, stopped, wait), stopped]).catch((e) => {
      if (!off() && !(e instanceof Unwanted)) console.warn("room", id, e); return false;
    }).then((ok) => {
      end();
      if (this.opening?.done === done) { this.opening = null; if (ok) this.failed.delete(id); else this.failed.set(id, retry ? Infinity : performance.now() + 15000); }
      return ok;
    });
    this.opening = { id, done, cancel: () => { this.opening = null; stop(); } }; return done;
  }
  private opening: { id: string; done: Promise<boolean>; cancel(): void } | null = null;
  private unwatch?: () => void;
  readonly failed = new Map<string, number>();
  /** Keep the game's own room in sight while trying once more, after a pause or as soon as the line is back. */
  fallback(id: string) {
    const next = this.failed.get(id); if (next === undefined) return false;
    if (navigator.onLine === false) this.failed.set(id, 0);
    else if (!this.opening && performance.now() >= next) void this.prepare(id, false, true);
    return true;
  }
  private async open(id: string, all: boolean, off: () => boolean, stopped: Promise<false>, wait?: number): Promise<boolean> {
    const ep = contextEpoch(), dead = () => off() || ep !== contextEpoch();
    expectTalkers(this.tier, id); for (const d of this.expected) if (d !== id) expectTalkers(this.tier, d, false); this.expected.clear(); /* (whoever was expected behind other doors: not now) */ if (id === "museum") await import("../games/cinema").catch(() => 0); /* (its little cinema's hall is there as soon as the room is: marks.ts) */ if (dead()) return false;
    let boards: Boards | undefined;
    mark(`room ${id}: asked`); const m = await this.make(id, dead); mark(`room ${id}: made`); let folk: Folk | null = null, cast: Talkers | null = null, pads: Pads | null = null;
    try {
      if (dead()) return false;
      if (this.source?.spots.some(s => s.zone === id)) boards = new Boards(m.scene, m.look, this.source, id, m.field);
      const sights = roomSights(m.set), desks = roomDesks(m.set, m.plan.boxes);
      const P = m.plan, wear = (id2: string) => standIn(id2), spots: Spot[] = [...(m.spec.people ?? guestsOf(id, P))]; /* (a list of its own: the stand-ins of an earlier visit must not stay in the room's) */ const stand = new Map<string, Spot>(); for (const n of P.npcs) { const s = wear(n.npc), sp: Spot = { who: s.who, x: n.x, z: n.z, rot: n.rot, move: s.move ?? (n.sit ? "sit" : "wait"), wear: s.wear as Spot["wear"], print: s.print, t: n.x * 3, ...(n.sit ? { seat: (n.seat ?? 0.5) - 0.035 } : {}) }; stand.set(n.npc, sp); spots.push(sp); } const s = this.tier === "pc" ? "" : "-s";
      const people = Folk.load({ shapes: `${this.at}folk${s}.bin`, man: `${this.at}man-skin.webp`, woman: `${this.at}woman-skin.webp` }, this.tier, spots, m.field ?? undefined, () => 0);
      const f = await Promise.race([people, stopped]);
      if (!f) { void people.then((p) => { if (ep === contextEpoch()) p.dispose(); }, () => {}); return false; }
      folk = f; mark(`room ${id}: guests`); if (dead()) return false; m.scene.add(folk.group); m.people.at = folk.at; await breath(); if (dead()) return false; cast = new Talkers(this.r, this.tier, m); await breath(); m.settle(); await breath();
      if (dead()) return false;
      mark(`room ${id}: settled`); await Promise.race([cast.make(all ? Infinity : wait).catch((e) => console.warn("cast", e)), stopped]);
      mark(`room ${id}: talkers`); if (dead()) return false;
      pads = new Pads(spots.length + P.npcs.length + 8); m.scene.add(pads.mesh);
      // (every shader made before the first picture: the room's with its people, and the learner's in this room's light)
      await warm(this.r, this.tier === "pc", m.scene, m.scene, this.cam, undefined, false, [], undefined, dead); if (dead()) return false; await warm(this.r, this.tier === "pc", this.hero.root, m.scene, this.cam, undefined, false, [], undefined, dead);
      mark(`room ${id}: all programs`);
      // Maple Harbor phones also need the uploads spread over pictures on foot, after the flight.
      if (paced() || (EDITION.id === "en" && this.tier === "phone")) for (const q of [m.scene, this.hero.root]) await unseen(this.r, this.tier === "pc", q, m.scene, this.cam, true, dead);
      // (one is still on the way: whatever can go onto the card now needn't in the first picture, behind the dark)
      else if (this.tier === "pc" && !hurried()) await unseen(this.r, true, m.scene, m.scene, this.cam, true, () => dead() || hurried()).catch((e) => { if (!(e instanceof Unwanted) || dead()) throw e; });
      if (dead()) return false;
      const meter = new Meter(m.field, m.plan.w, m.plan.d);
      this.drop();
      if (!this.blocked.has(id)) { this.blocked.add(id); /* (one walks round those who stand there, too) */ const B = [...m.set.solids, ...(m.spec.people ?? []).filter((s) => s.seat === undefined && !s.way && !s.lie).map((s) => [s.x - 0.2, s.z - 0.2, s.x + 0.2, s.z + 0.2])]; const stands = m.spec.stands; const own = EDITION.id === "en" ? m.plan : undefined; /* (Puerto Colibrí's rooms are the game's own, wall for wall) */ if (B.length || own) this.tell.set(id, () => this.block(id, B, stands, own)); /* (told as one comes in: the game builds its own room for it) */ }
      marks(m.id, { tier: this.tier, at: this.at }); this.unwatch = watch(this.r, this.tier === "pc", m.scene, m.scene, this.cam);
      mark(`room ${id}: ready`); this.boards = boards;
      this.room = m; this.sights = sights; this.desks = desks; this.stand = stand; this.folk = folk; this.cast = cast; this.pads = pads; this.meter = meter;
      return true;
    } finally {
      if (this.room !== m && ep === contextEpoch()) { boards?.dispose(); pads?.dispose(); cast?.dispose(); folk?.dispose(); m.dispose(); }
    }
  }
  private async make(id: string, off: () => boolean) { await letters(this.at); if (off()) throw new Unwanted(); const spec: RoomSpec = await ROOMS[id](), u = this.urls(id); return createRoom(this.r, this.tier, spec, u, this.time, off); }
  // ---- the small games (games/): their scene comes when one is offered, and stays as long as the room
  /** since when a game waits for its people */ private held = 0;  /** the room one has walked about in since one came in */ private seen = ""; private away: [{ x: number }, number][] = []; private scenes = new Map<PlayId, { id: PlayId; s: Scene | null; on: boolean; cancel?: () => void }>(); /** the one that is played, or was offered last */ private scene: { id: PlayId; s: Scene | null; on: boolean; cancel?: () => void } | null = null; /** where camera and learner were as a game ended, and how far they have come back */ private back: { cam: THREE.PerspectiveCamera; at: THREE.Vector3; t: number } | null = null;
  stageOf(id: PlayId) { return GAMES[id].room; }
  private unavailable = new Set<PlayId>();
  call(id: PlayId) { const R = this.room; if (!R || R.id !== GAMES[id].room) return; if (this.scene?.id !== id) { this.unplay(); this.scene = this.fetch(id); } /* (once it is there: the room's other games, one after the other) */ if (this.scene?.s && R.id === "pool-hall") for (const o of Object.keys(GAMES) as PlayId[]) if (GAMES[o].room === R.id && !this.scenes.get(o)?.s) { this.fetch(o); break; } }
  private fetch(id: PlayId) {
    const R = this.room, cast = this.cast;
    if (!R || !cast || this.unavailable.has(id)) return null;
    const old = this.scenes.get(id); if (old) return old;
    const it: NonNullable<Inside["scene"]> = { id, s: null, on: false };
    this.scenes.set(id, it);
    const failed = (e: unknown) => {
      if (this.scenes.get(id) !== it) return;
      console.warn("game", id, e); this.unavailable.add(id); this.scenes.delete(id); if (this.scene === it) this.scene = null;
    };
    const ep = contextEpoch();
    let pending: Scene | null = null;
    const timer = setTimeout(() => { it.cancel?.(); failed(new Error("game took too long")); }, 60000);
    it.cancel = () => { clearTimeout(timer); if (ep === contextEpoch()) pending?.dispose(); pending = null; };
    void GAMES[id].make({ r: this.r, tier: this.tier, at: this.at, room: R, hero: this.hero, cast, time: this.time, folk: this.folk }).then(async (s) => {
      if (this.scenes.get(id) !== it || ep !== contextEpoch()) { if (ep === contextEpoch()) s.dispose(); void s.ready.catch(() => {}); return; }
      pending = s; await s.ready;
      if (this.scenes.get(id) === it && ep === contextEpoch()) { it.s = s; pending = null; }
    }).catch(failed).finally(() => { it.cancel?.(); delete it.cancel; });
    return it;
  }
  private unplay(all = false) { const q = this.scene; if (q?.on) { q.on = false; if (q.s?.soft && !all) this.back = { cam: this.cam.clone(), at: this.hero.root.position.clone(), t: 0 }; q.s?.leave(); for (const [p, x] of this.away.splice(0)) p.x = x; this.hero.root.visible = true; } if (all) { for (const o of this.scenes.values()) { o.cancel?.(); o.s?.dispose(); } this.scenes.clear(); this.scene = this.back = null; } }
  /** Draws a game's picture; the room alone while its scene is still on its way. */
  play(g: Play, eye: THREE.PerspectiveCamera, actors: Actor[], film: Film | null, target: THREE.WebGLRenderTarget | null, size: THREE.Vector2, dt: number, fresh: boolean): boolean {
    this.boards?.update(); this.reel?.leave();
    const R = this.room, h = this.hero, r = this.r, cam = this.cam; if (!R || !g.now) return false; this.call(g.id); if (this.unavailable.has(g.id)) return false; if (!this.inn) { this.inn = true; this.tell.get(R.id)?.(); this.tell.delete(R.id); R.scene.add(h.root); R.enter(this.field); h.ground = () => 0; }
    // Reading has its own hands, book and lens. Walk to the armchair while
    // these load, and let the scene take over only once on the cushion.
    let melt = false;
    if (g.id === "reading") {
      const c = LIBRARY_CHAIRS[g.now.chair] ?? LIBRARY_CHAIRS[0], p = h.root.position;
      if (this.chair && this.chair.chair[0] !== c.x) this.letGo();
      if (!this.chair) {
        const near = this.seen === R.id && Math.hypot(p.x - c.approach.x, p.z - c.approach.z) < 0.5;
        this.chair = new Seat(R, [c.x, c.z, c.rot, 0.46], near ? p : c.approach, near ? h.root.rotation.y : c.rot + Math.PI, this.aroundChair(actors), true);
        melt = near && this.chair.cut;
      }
    } else if (this.chair) this.letGo();
    const seat = this.chair, taking = seat && seat.time < seat.total;
    if (seat && !taking) h.pose = "sit";
    const q = this.scene, s0 = q?.id === g.id ? q.s : null, /* (whom one plays with is being made still: the game waits for them behind the fade, instead of beginning with a stand-in) */ late = !!s0 && !!q && !q.on && [...(s0.own ?? [])].some((id) => this.stand.has(id) && !this.cast?.get(id)) && (this.held ||= performance.now()) + 15000 > performance.now(), s = late || taking ? null : s0; if (!late) this.held = 0; let from: THREE.PerspectiveCamera | undefined; if (q && s && !q.on) { q.on = true; if (s.soft && !fresh) from = cam.clone(); this.back = null; s.enter(); fresh = true; for (const p of this.folk?.people ?? []) if (s.keep && !s.keep(p.x, p.z)) { this.away.push([p, p.x]); p.x = 1e4; } } this.was.set(1e6, 0, 0); this.talk = 0; this.follow.snap(); SEE.a.value.w = 0; for (const o of this.scenes.values()) if (o !== q) o.s?.idle?.();
    /* (its scene isn't there yet: the room as one saw it last, until it is) */ if (!s && this.seen !== R.id) { /* (one has only just come in: from the door, over the learner's shoulder) */ const P = R.plan.spawn; this.seen = R.id; h.root.position.set(P.x, 0, P.z); h.root.rotation.y = P.rot; cam.position.set(P.x - Math.sin(P.rot) * 1.5 - Math.cos(P.rot) * 0.45, 1.72, P.z - Math.cos(P.rot) * 1.5 + Math.sin(P.rot) * 0.45); cam.up.set(0, 1, 0); cam.lookAt(P.x + Math.sin(P.rot) * 3, 1.25, P.z + Math.cos(P.rot) * 3); cam.fov = size.x < size.y ? 62 : 46; cam.zoom = 1; }
    const wait = !s; if (!wait) cam.copy(eye, false); else { cam.aspect = size.x / size.y; if (cam.view) cam.clearViewOffset();
      if (seat && !melt) {
        seat.step(h, dt, true); h.look = null; h.chat = false;
        h.update(dt, seat.speed, seat.spin, cam, size.y);
        cam.zoom = 1; seat.view(cam, h, cam.aspect, this.clear);
      } else h.update(dt, 0, 0, cam, size.y);
    } cam.near = 0.06; cam.far = 90; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); h.root.visible = !!s || wait; /* (no stand-in for whom the scene moves) */ for (const id of this.stand.keys()) { if (!s?.own?.has(id) && !this.cast?.get(id)) continue; const w = this.stand.get(id), one = w && this.folk?.people.find((p) => p.s === w); if (one) one.x = 1e4; } const lens = s?.update({ dt, fresh, now: g.now, cam, size, actors, from }) ?? {}; cam.updateMatrixWorld(true); eyes.copy(h.head).setY(h.head.y + 0.055); R.update(dt); h.root.userData.floor = undefined; this.folk?.update(dt, cam, h.root.position, [h.root, ...(this.cast?.roots ?? [])]); this.cast?.update(dt, cam, size.y, eyes, actors.filter((a) => !s?.own?.has(a.id)), null, s?.own);
    if (this.pads) { const D = this.pads; D.begin(); for (const [id2, p] of this.stand) { const o = this.cast?.get(id2)?.root; if (o?.visible && !s?.own?.has(id2)) D.add(o.position.x, o.position.z, o.rotation.y, p.seat !== undefined); } for (const f of s?.feet?.() ?? []) D.add(...f); D.end(); } MOVES.on.value = 0; if (h.root.visible) { const lit = h.lamp.fill.value < 0.999; if (lit) { mix.copy(SUN); SUN.copy(h.lamp.dir.value); } castWalker(r, h); if (lit) SUN.copy(mix); } s?.shades?.(); r.toneMappingExposure = adapted(R.exposure * (lens.stop ?? 1), R.white);
    if (film) { film.size(size.x, size.y); film.focus = lens.focus ?? 0; film.aperture = lens.aperture ?? 0; film.extra = null; film.render(R.scene, cam, target); } else { r.setRenderTarget(target); r.render(R.scene, cam); }
    if (melt && !target) { this.melt.keep(r.domElement); this.melt.go(true); }
    return true;
  }
  /** Is this person still on the way? */
  due(who: string) { return this.cast?.due.has(who) ?? false; }
  private planFocus = 0; private inHead = false;
  private drop() { this.unwatch?.(); this.unwatch = undefined; this.unplay(true); this.unavailable.clear(); if (this.room) marks(null); if (this.inn) this.exit();
    this.boards?.dispose(); this.boards = undefined;
    this.meter = null; this.sights = []; this.desks = []; this.stand.clear(); this.follow.inside = null; /* (straight from one room into another: the learner comes along) */ this.pads?.dispose(); this.pads = null; this.cast?.dispose(); this.cast = null; this.folk?.dispose(); this.folk = null; this.room?.dispose(); this.room = null; }
  /** The camera the picture was taken with, for name tags and clicks. */
  readonly cam = new THREE.PerspectiveCamera(50, 1, 0.06, 90); /** how the game walks them just now (cinematic.ts) */ gait: { speed: number; braking: number; left?: number } | null = null; private pace = new Pace();
  /** The learner is on the phone: their own camera (phone.ts). */
  ring: ((cam: THREE.PerspectiveCamera, f: number, free: (a: THREE.Vector3, b: THREE.Vector3) => number) => Rung | void) | null = null; private rung: Rung | null = null;
  /** what the learner looks at while nobody talks to them (attend.ts) */ private eyes = new Attention(); private sights: Sight[] = []; private desks: number[][] = [];
  private *around(p: { x: number; z: number }, actors: Actor[]): Iterable<Sight> { yield* this.sights; yield* folkSights(this.folk?.people, p, () => 0, 6); for (const a of actors) { const o = this.cast?.get(a.id)?.root; if (o) yield { o: o.position, y: 1.5, w: 0.7, r: 7, kind: "one" }; } }
  /** Draws the room; false: it isn't ready, the game draws its own. */
  draw(id: string, me: THREE.Object3D, rig: { yaw: number; pitch: number; dist: number; mode: string; hurry?: boolean; wait?: boolean }, actors: Actor[], chat: Talk | null, guide: THREE.Object3D, film: Film | null, target: THREE.WebGLRenderTarget | null, size: THREE.Vector2, dt: number, fresh: boolean, lean: number): boolean {
    this.boards?.update();
    const R = this.room, h = this.hero, r = this.r, cam = this.cam; if (!R || R.id !== id) return false; this.seen = id; this.unplay(); for (const o of this.scenes.values()) o.s?.idle?.(); const B = this.back; if (B && (fresh || chat || (B.t += dt / 0.7) >= 1 || B.at.distanceTo(me.getWorldPosition(v)) > 2)) this.back = null; if (!this.inn) { this.inn = true; this.tell.get(R.id)?.(); this.tell.delete(R.id); R.scene.add(h.root); R.enter(this.field); h.ground = () => 0; this.follow.snap(); }
    me.getWorldPosition(v); const go = fresh || v.distanceTo(this.was) > 2 ? 0 : Math.hypot(v.x - this.was.x, v.z - this.was.z) / Math.max(dt, 1e-3); this.was.copy(v); this.speed = this.pace.now(dt, go, this.gait, h); const f = me.rotation.y, aspect = size.x / size.y, up = Math.max(0, v.y); this.turn += (turnTo(this.face, f) / Math.max(dt, 1e-3) - this.turn) * (1 - Math.exp(-dt * 12)); this.face = f; h.air = up > 0.012 ? { up, vy: 0 } : null; h.root.position.copy(v); h.root.userData.floor = v.y - up; if (this.back) h.root.position.lerp(this.back.at, 1 - smooth(this.back.t)).setY(v.y); h.root.rotation.y = f; h.root.visible = me.visible;
    // Keep the first chair when the other person at the table speaks.
    const c = chat && R.spec.chairs?.[chat.id];
    let melt = false;
    if (this.chair && (fresh || (!c && (chat || this.ring || up > 0.02)))) {
      this.letGo(); this.talk = 0; this.film.end();
    }
    if (c && !this.chair) {
      this.chair = new Seat(R, c, v, f, this.aroundChair(actors));
      melt = this.chair.cut;
    }
    const seat = this.chair;
    if (seat && !melt) {
      seat.step(h, dt, !!c); this.speed = seat.speed; this.turn = seat.spin;
    }
    const who = chat ? actors.find((a) => a.id === chat.id) : undefined; { const A = this.eyes, M = h.move; M.open = false; M.desk = who || h.pose || this.speed > 0.05 ? null : deskAt(this.desks, v, f); M.glance = A.update(dt, v, h.height * 0.93, f, this.speed, !who && !this.ring && !this.back && !h.pose, () => this.around(v, actors), R.ground.free); if (!who) M.mood.greet = A.nod; }
    for (const a of actors) { const s = this.stand.get(a.id), one = s && this.folk?.people.find((p) => p.s === s); if (!one || !s) continue; if (this.cast?.get(a.id)) { one.x = 1e4; continue; } one.x = a.ch.root.position.x; one.z = a.ch.root.position.z; one.rot = R.spec.faces?.[a.id] ?? a.ch.root.rotation.y; const speaks = (a.ch.talking ?? 0) > 0; if (s.seat === undefined) s.move = speaks ? "talkA" : (standIn(a.id).move ?? "wait"); }
    // (two may share a place, as those one can have dinner with: only whom the game has there today is seen)
    if (actors.length) for (const [id2, s] of this.stand) if (!actors.some((a) => a.id === id2)) { const one = this.folk?.people.find((p) => p.s === s); if (one) one.x = 1e4; }
    const screen = who && R.spec.screens?.[useStore.getState().conv.npcId]; this.film.screen = !!screen;
    if (screen) his.fromArray(screen); else if (who) { const s = this.stand.get(who.id); his.copy(who.ch.root.position).setY((s?.seat !== undefined ? 1.18 : 1.6)); const n = this.cast?.get(who.id); if (n) { n.head.getWorldPosition(his); his.y += 0.075; } else if (this.reel && PLAIN.has(who.id)) { const o = this.folk?.people.find((p) => p.s === s); if (o) his.setY(o.root.position.y + o.f.eye * o.size); } } this.reel?.stand(dt, who && !screen ? who.id : null, his); h.look = h.move.chair?.hold ? h.move.chair.rail : who ? his : this.rung?.gaze ?? null; h.chat = !!who; this.film.sits = !!this.chair; if (who) this.acts.update(dt, h, this.film, eyes, his, this.cast?.get(who.id) ?? null, this.top, !!this.chair); else if (this.talk > 0.02) this.acts.stop(h); const lit = this.acts.light(dt, h, R.field, who ? this.film.hand : this.rung?.side ?? 0); h.update(dt, this.speed, this.turn, cam, size.y); eyes.copy(h.head).setY(h.head.y + 0.055); this.talk += ((who ? 1 : 0) - this.talk) * (1 - Math.exp(-dt * 3)); if (who) this.t += dt; else { this.t = 0; if (this.film.end()) this.talk = 0; }
    this.follow.yaw = rig.yaw; this.follow.pitch = Math.max(-0.3, Math.min(0.7, (aspect < 0.9 ? -0.02 : 0.10) + (rig.pitch - lean) * 0.8)); this.follow.inside = R.ground; this.follow.reach = aspect < 0.9 ? 0.77 : 0.70; this.follow.far = Math.max(0.7, Math.min(1.35, (rig.dist / FOLLOW.dist) ** 0.8)); /* (whoever is behind a counter ahead is not to be hidden by the learner: the camera takes a step to the side, to the one that brings them out from behind her) */ { let hid = 0; const C = cam.position, ax = v.x - C.x, az = v.z - C.z, la = Math.hypot(ax, az), on = this.follow.step; if (!who && la > 0.8) { const at = (x: number, z: number) => { const bx = x - C.x, bz = z - C.z, lb = Math.hypot(bx, bz); if (hid || lb < la + 0.7 || lb > la + 5.5) return; if ((ax * bx + az * bz) / (la * lb) > Math.cos((on ? 0.36 : 0.3) / la + 0.2 / lb)) hid = Math.sign(on) || (ax * bz - az * bx >= 0 ? 1 : -1); }; for (const a of actors) at(a.ch.root.position.x, a.ch.root.position.z); for (const p of this.folk?.people ?? []) at(p.x, p.z); } this.follow.step = hid * (aspect < 0.9 ? 0.2 : hid > 0 ? 0.45 : 0.78); } this.follow.on = this.speed > 0.4; this.follow.update(dt, cam, v, h.height, f, 0, aspect, R.ground.free, h.phase); rig.hurry = this.follow.on && this.follow.pressed; R.ground.close = false; if (Math.abs(turnTo(rig.yaw, f)) > 2.6) { from.set(v.x, 1.3, v.z); on.set(v.x + Math.sin(f) * 3.4, 1.3, v.z + Math.cos(f) * 3.4); rig.wait = R.ground.close = R.ground.free(from, on) < 0.95; } const k = melt ? 0 : this.chair ? 1 : this.talk;
    // By the town plan, look over the two visitors' heads so the little street names can be read. Step back or turn away to see the room again.
    if (EDITION.id === "es" && id === "visitor-center") {
      const s = THREE.MathUtils.smoothstep, close = s(-v.z, 3, 3.72) * (1 - s(Math.abs(v.x - 4.1), 1.25, 1.9)) * s(-Math.cos(rig.yaw), 0.68, 0.94) * (1 - s(this.speed, 0.8, 2.4));
      this.planFocus += (close - this.planFocus) * (1 - Math.exp(-dt * (close > this.planFocus ? 4 : 9)));
      const t = smooth(this.planFocus), tall = aspect < 0.9;
      cam.position.y += ((tall ? 3.13 : 2.66) - cam.position.y) * t;
      cam.fov += ((tall ? 34 : 19) + 3 * s(-v.z, 3.7, 5.1) - cam.fov) * t;
    }
    if (k > 0.01) { mix.copy(cam.position); q0.copy(cam.quaternion); const fov = cam.fov, L = chat?.free, w = L?.width ?? size.x, H = L?.height ?? size.y, b = L?.picture ?? { x0: 0, x1: w, y0: 0, y1: H }, tall = (b.y1 - b.y0) / H, moving = !!seat && seat.time < seat.total; if (moving) {
      // The panel may leave just the top fifth of a phone. Make the cut
      // straight into the free rectangle, with room for both head and feet.
      this.off[0] = w / 2 - (b.x0 + b.x1) / 2;
      this.off[1] = H / 2 - (b.y0 + b.y1) / 2;
      this.film.cues.read(dt, who?.ch);
      seat.view(cam, h, (b.x1 - b.x0) / (b.y1 - b.y0), this.clear);
      this.film.sharp.copy(eyes); this.film.open = 0;
    } else if (!who) this.film.hold(cam); else if (!this.film.shot(cam, eyes, his, screen ? undefined : who.ch, dt, (b.x1 - b.x0) / (b.y1 - b.y0), this.clear)) { talkShot(cam, eyes, his, false, this.t, (b.x1 - b.x0) / (b.y1 - b.y0)); this.film.remember(cam); } if (who || moving) this.film.frame(cam, tall, moving ? 1 : undefined); cam.position.lerp(mix, 1 - k); cam.quaternion.slerp(q0, 1 - k); cam.fov += (fov - cam.fov) * (1 - k); this.film.offset(this.off, w, H, b, dt); cam.setViewOffset(w, H, this.off[0] * k, this.off[1] * k, w, H); if (k > 0.5) SEE.a.value.w = 0; } else { this.off[0] = this.off[1] = 0; if (cam.view) cam.clearViewOffset(); }
    if (this.back) { const b = this.back.cam, u = 1 - smooth(this.back.t); cam.position.lerp(b.position, u); cam.quaternion.slerp(b.quaternion, u); cam.fov += (b.fov - cam.fov) * u; if (b.view?.enabled) cam.setViewOffset(size.x, size.y, b.view.offsetX * u, b.view.offsetY * u, size.x, size.y); } if (this.ring && !who) { this.rung = this.ring(cam, f, R.ground.free) ?? null; SEE.a.value.w = 0; } else this.rung = null; cam.aspect = aspect; cam.near = this.back || (this.ring && !who) ? 0.06 : Math.max(0.06, this.follow.clip * (1 - Math.min(1, k * 1.6))); cam.far = 90;
    if (!chat && !this.ring && this.boards?.focus(cam, this.speed, dt, fresh)) h.root.visible = false; if (who && this.film.face && Math.hypot(cam.position.x - eyes.x, cam.position.z - eyes.z) < 0.24) h.root.visible = false; /* (the camera is where their own eyes are) */
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); R.update(dt); this.folk?.update(dt, cam, v, [h.root, ...(this.cast?.roots ?? [])]); if (import.meta.env.DEV) Object.assign(window, { __has: (q: string) => !!this.figure(q) }); this.cast?.update(dt, cam, size.y, eyes, actors, who?.id ?? null, undefined, -this.film.hand); if (this.reel) { for (const a of actors) { const o = this.figure(a.id)?.root; if (o) this.reel.near(a.id, o, R.scene, cam, Math.max(0.01, Math.hypot(o.position.x - v.x, o.position.z - v.z))); } const n = who && !screen ? this.figure(who.id) : null; this.reel.update(dt, cam, R.scene, n ? { id: who!.id, ...n, eyes: his } : null, this.film); } if (this.pads) { const D = this.pads; D.begin(); for (const [id2, s] of this.stand) { const o = this.cast?.get(id2)?.root; if (o?.visible) D.add(o.position.x, o.position.z, o.rotation.y, s.seat !== undefined); } D.end(); } MOVES.on.value = 0; if (lit) { /* (their own shade falls away from the lamp) */ mix.copy(SUN); SUN.copy(h.lamp.dir.value); castWalker(r, h); SUN.copy(mix); } else castWalker(r, h); { const d = cam.position.distanceTo(h.head); if ((this.inHead = !this.ring && (d < (this.inHead ? 0.42 : 0.38) || ((!who || this.film.kind === "eyes") && d < (this.inHead ? 0.6 : 0.45))))) h.root.visible = false; } /* (and on the way to or from a talk through their head; their shadow stays) */
    // (in a talk the camera opens for the face it looks at, as somebody who films would: by a window hardly, behind a counter under a dark shelf by half)
    if (who && this.meter) { const F = this.film.sharp, mine = Math.hypot(F.x - v.x, F.z - v.z) < 0.6, l = mine ? this.meter.at(v.x, v.z, his.x - v.x, his.z - v.z) : this.meter.at(his.x, his.z, v.x - his.x, v.z - his.z) * R.open; this.eye += (Math.min(1.9, Math.max(1, (0.2 / Math.max(l, 0.01)) ** 0.6)) - this.eye) * (fresh || this.film.cut ? 1 : 1 - Math.exp(-dt * 3)); if (import.meta.env.DEV) Object.assign(window, { __eye: [l, this.eye], __hero: h, __him: this.cast?.get(who.id) }); } const ev = R.exposure * (1 + (this.eye - 1) * k); r.toneMappingExposure = adapted(ev, R.white);
    withGuide(guide, cam.position, v, () => { if (film) { film.size(size.x, size.y); film.focus = k > 0.05 && who ? cam.position.distanceTo(this.film.sharp) - 0.06 : 0; film.aperture = 0.0105 * k * this.film.open; if (this.rung) { film.focus = this.rung.focus; film.aperture = this.rung.aperture; } film.extra = who ? null : guide; film.render(R.scene, cam, target); } else { /* (whoever stands before the lens in a talk is out of focus: soft.ts) */ const F = who && k > 0.05 && !target ? cam.position.distanceTo(this.film.sharp) - 0.06 : 0, o = F ? this.cast?.get(who!.id) : null, mine = F ? Soft.circle(h.head, cam, F, 0.0105 * k * this.film.open) : 0, their = o ? Soft.circle(his, cam, F, 0.0105 * k * this.film.open) : 0, soft = F && (this.soft ??= new Soft(r)).apart(their > mine ? o!.root : h.root, R.scene, cam, size, Math.max(mine, their)); r.setRenderTarget(target); r.render(R.scene, cam); if (soft) this.soft!.over(); if (!who) { const ac = r.autoClear; r.autoClear = false; r.render(guide, cam); r.autoClear = ac; } } }, ev, 0.3);
    // Keep the seat camera through the last step. The walking camera
    // may already be across the room. Movement can take over at once.
    if (seat && !c && (!seat.time || go > 0.1)) {
      melt = seat.cut || go > 0.1 || h.root.position.distanceTo(this.was) > 0.04;
      this.letGo(); this.talk = 0;
    }
    if (melt && !target) { this.melt.keep(r.domElement); this.melt.go(true); }
    return true;
  }
  /** Back in the street. */
  leave() {
    this.opening?.cancel(); this.failed.clear(); this.unavailable.clear(); if (this.inn) this.exit();
    // A quick return may reuse the room. Keep finished games, but a late failure must not block the next visit.
    for (const [id, game] of this.scenes) if (!game.s) {
      this.scenes.delete(id); if (this.scene === game) this.scene = null; game.cancel?.();
    }
  }
  /** The figure a film stands on: the fine one, or, for whoever has none (`PLAIN`), the one from the street. `lap`: how high it is where they sit; `arms`: their forearms. */
  private figure(id: string): { root: THREE.Object3D; lap?: number; arms?: THREE.Object3D[] } | null {
    const n = this.cast?.get(id); if (n) return { root: n.root, lap: n.place.pose === "sit" ? n.root.position.y + (n.place.seat ?? 0.48) + 0.12 : undefined };
    const s = PLAIN.has(id) ? this.stand.get(id) : undefined, o = s && this.folk?.people.find((p) => p.s === s); return o ? { root: o.root as THREE.Object3D, lap: o.s.seat !== undefined ? o.root.position.y + o.s.seat + 0.12 : undefined, arms: [o.bones[8], o.bones[16]] } : null;
  }
  private exit() { this.reel?.leave();
    this.planFocus = 0;
    this.inn = false; this.seen = ""; this.unplay(); this.back = null; this.held = 0; this.room?.leave(this.field);
    if (this.talk || this.chair) this.acts.stop(this.hero);
    this.letGo(); this.melt.dispose(); this.film.end(); this.talk = this.t = 0; this.rung = null; this.off.fill(0); SEE.a.value.w = 0;
  }
  get inside() { return this.inn; }
  private soft: Soft | null = null;
  dispose() { this.gone = true; this.leave(); for (const id of this.expected) expectTalkers(this.tier, id, false); this.expected.clear(); this.drop(); this.soft?.dispose(); }
}
export { PLANS };
