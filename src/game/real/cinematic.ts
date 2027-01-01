// The "cinematic" world style in the game itself (Settings → "Pasaulio stilius", in trial builds only; off unless
// chosen): the whole town is drawn in the realistic look, with you as a man or a woman seen from behind, Don Rigo at his
// stand and the townspeople about; and so are the rooms that are ready (rooms/index.ts, rooms/inside.ts). In the other rooms, in
// rides and games, and in every other style, nothing changes: this only takes over the drawing of a frame, never the
// game's own state.
import "./hypot"; /* (before all others) */
import * as THREE from "three";
import { Boards, NOTICE, type BoardSource } from "./town/boards";
import { AFAR, Folk, type Spot } from "./folk";
import { Soles, shoesOf } from "./soles";
import { ShadeOnly, THRIFT, asleep, contextEpoch, forgetSheets } from "./thrift";
import { withGuide } from "./guide";
import { Squeezer } from "./squeeze";
import { drawing, restBones } from "./bones";
import { PICTURE, pictureTime } from "../picture";
import { BEAT, PACE, Pace as Steps, drawnSize } from "./pace";
import { stepsRow } from "./ui/steps";
import { SEE, WALKER, readyWalker } from "./materials";
import type { Speech } from "./person";
import type { Surf } from "../surf/Surf";
import type { SurfScene } from "./surf/scene";
import type { TourLife } from "./sea/tour";
import type { Bay, Shore } from "./sea/shore";
import { Bather, type Moment } from "./hero-swim-change";
import { SURF as POOL_TOP } from "./town/basin";
import { SURF_SPOT } from "../world/surf";
import { SHORE_ROCKS } from "../world/island";
import { Feet, street as streetY } from "./feet";
import type { Gait, Hop } from "../movement";
import type { NavGrid } from "../nav";
import { Course, Follow, Pace, REST, REST_TALL, Swing, WHEEL, castWalker, talkShot, turnTo, windClouds } from "./play";
import { rising } from "./climb";
import { HOME, learnerFor, rigoFor, type Learner } from "./pair";
import { dress, lowTalk, names } from "./ui/look";
import { Pause } from "./ui/pause";
import { EDITION } from "../../edition";
import { begin, begun, supported, thrifty, type Early, type SharedEarly } from "./early";
import { Film, loadGroundField } from "./stage";
import { WIND_TIME } from "./wind";
import { ROOMS, hasRoom } from "./rooms/index";
import { GAMES } from "./games";
import { groundY } from "./town/ground";
import { CEN as CENOTE, MOUTHS, isWest } from "./west/plan";
import { Inside, type Actor, type Bound } from "./rooms/inside";
import type { PoolBody, PoolScene } from "./pool/scene";
import { expectTalkers, fetchTalkers } from "./rooms/talkers";
import type { CaveSource, Show } from "./grotto/show";
import { Drive } from "./drive";
import { installFilm, solidPicture } from "./light";
import { ARRIVAL_SECONDS, arrivalAt } from "./arrival";
import { stroked, unseen } from "./shaders/stroke";
import { breath, foresee, warm, warmed, watch } from "./shaders/warm";
import { working } from "./line";
import { bits, Unwanted, before as beforePicture, calm, filming, frameSeconds, hold, mark, moment, moving, onWay, waited, type Later } from "./turns";
import { forget, needed, prewarm, settle, trickle } from "./shaders/prewarm";
import { Melt } from "./melt";
import { useStore } from "../../state/store";
import { pace as surfPace } from "./surf/pace";
import type { DriveSource } from "./drive/game";
import { Cocos } from "./town/cocos";
import { Extras, acrossShot } from "./town/extras";
import { Neighbours } from "./town/neighbours";
import type { LoteriaTable, LoteriaView } from "./games/loteria";
import type { Play } from "./games/types";
import { Finder, photoThings, visitorSeat, type Aim } from "./finder";
import type { PhotoSpot } from "../../content/townQuests";
import { Gifts, type Gift } from "./gifts";
import { Phone, type Call } from "./phone";
import { Attention, folkSights, townSights } from "./attend";
import { NOISY } from "./sound/noisy";
import { Acts } from "./talkacts";
import { OwnVoice } from "./ownvoice";
import { Voice } from "./cast/voice";
import { TalkCam, type Clear } from "./talkcam";
import { talkFilm } from "./talkfilm";
import { between } from "./rooms/block";
import { Friend, type Pal } from "./town/friend";
import { Strangers, streetScenery } from "./town/strangers";
import type { Stranger } from "../street/world";
import { Soft } from "./soft";
import { hearing } from "./sound/hearing";
import { Out } from "./west/hook";
import type { BeachPlane, Tow } from "./life/plane";
import { FOLLOW } from "../camera";

/** (for the title page: ui/ahead.ts) */
export { early, letGo, stands, whole } from "./early";
export { expectTalkers } from "./rooms/talkers";
/** What the drawing needs to know of the game. */
export interface TownView {
  /** The game flies the plane and owns both faces of its banner. */
  plane(): Tow | null;
  boards(): BoardSource;
  signal?: AbortSignal; renderer: THREE.WebGLRenderer; camera(): THREE.PerspectiveCamera; player(): THREE.Object3D; /** the game's own drawn places */ old(): THREE.Object3D[]; outside(): boolean; /** the room the learner walks about in, if any */ place(): string | null; /** the small game that is offered or being played (games/) */ game(): Play | null; /** who else is there, and who of them the learner is talking to */ people(): Actor[]; speaker(): string | null; /** a room of ours is drawn now: the camera follows there too */ follow(): void; /** a room of ours has more furniture than the game's: it stands in the way there too (once a room) */ block(id: string, boxes: number[][], stands: Record<string, [number, number]> | undefined, /** the room as this look has it, where the game's own is another one (Maple Harbor) */ plan?: import("./rooms/room").Plan): void; /** the boats, and whether the learner is in or on the water */ bay(): Bay; /** the snorkel tour, once it is on: whether they are in the bay, its animals and their clock */ tour(): { bay: boolean; wild: THREE.Object3D | null; time: number } | null; /** the surf lesson's scene while one is on */ surf(): Surf | null; /** the lotería on the square while they play it */ loteria(): LoteriaView | null; /** its cars, traffic and passers-by (drive/) */ drive(): DriveSource; /** what the photo walk's finder is after, once it is near, and all its things (finder.ts) */ finder(): Aim | null; spots(): PhotoSpot[]; /** the small thing one has just been given (gifts.ts) */ gift(): Gift | null; /** the friend who waits for one in the street (town/friend.ts) */ friend(): Pal | null; /** who has come up to them in the street with a word (town/strangers.ts) */ strangers(): readonly Stranger[]; /** the learner is on the phone: at their ear, or before them for a video call */ call(): Call | null; /** the grotto, while the learner is down there */ cave(): CaveSource | null; /** how the learner holds themselves in the pool's ball game while they play it (pool/) */ pool(): PoolBody["poolPose"] | null; /** the first visit's flight over the town: its second, or null */ flight(): number | null; rigo(): object | undefined; talking(): boolean; /** the learner's figure */ woman: boolean; /** how they walk by the keys just now, if they do */ gait(): Gait | null; /** the camera's turn and lean, what it is doing, and whether a hand turns it */ rig(): { yaw: number; pitch: number; /** the length the wheel sets (the game's own: FOLLOW.dist at first) */ dist: number; mode: string; manualFollow?: boolean; /** on the ruins' stairs and landing (ruinsCamera.ts) */ summit?: unknown }; /** the camera is not to turn by itself now */ still(): boolean; /** the game's guide lights: the way to the next task and the beam over it */ guide(): THREE.Object3D; /** the graphics card has thrown everything away: cover the picture until this is done */ away?(until: Promise<unknown>): void; /** the part of the picture a talk's panel leaves free */ free(): { width: number; height: number; picture: { x0: number; x1: number; y0: number; y1: number } } | null }
export interface TownView { /** Puerto Colibrí’s loudspeaker truck while on its round */ truck(): import("./drive/truck").TruckPose | null }
export interface TownView { /** Don Polo's order and the game's own playback clock, only while he opens it */
  cocos(): Readonly<{ straw: boolean; large: boolean; phase: string; elapsed: number; speechDuration: number }> | null }
export interface TownView { /** sitting on the bench outside the visitor centre */ bench?(): boolean }
export interface TownView { /** the door the learner has set out for (rooms/inside.ts) */ bound?(): Bound | null }
export interface Cinematic {
  notice: typeof NOTICE;
  draw(): boolean; /** whether the next picture is due (`t`: the time the browser gives with each picture of the screen; pace.ts `Beat`) */ due(t: number): boolean; /** ms from one of its pictures to the next */ beat(): number; /** the next pictures are to be made one ahead (stage.ts, `Film.ahead`): says whether they are; and shows the one that is waiting */ ahead(on: boolean): boolean; show(): boolean; /** the picture made last isn't on the page yet */ waiting(): boolean; dispose(): void; /** how long the first visit's flight takes here (s) */ arrival: number; /** whether this room has the realistic look */ room(id: string): boolean; /** where its guests are, once it is there, if this look has guests of its own (Maple Harbor) */ guests(id: string): { x: number; z: number }[] | null; /** where its staff with one line to say stand, if not where the game has them */ staff(id: string): Record<string, [number, number, number]> | undefined; /** whoever else is in the room one is in (this look has more people there than the game): one can say hello to them */ others(id: string): { x: number; z: number; female: boolean }[]; /** gets it ready, behind the door's fade (`all`: with everybody in it, however long that takes) */ prepare(id: string, all?: boolean): Promise<boolean>; /** whether that is done, for this room (`who`: and for this person in it); "town": are the townspeople there */ ready(id: string, who?: string): boolean; /** has everything the first pictures need on the graphics card, unseen: of the flight, if there is one, else round the learner */ rehearse(step?: (k: number) => void, /** the flight comes as a film: this returns only when nothing behind it holds it up any more */ film?: boolean): Promise<void>; /** the camera of the picture on the screen, if this drew it (name tags, clicks) */ eye(): THREE.PerspectiveCamera | null; /** the walls, steps and floors to go by at `p` instead of the game's own (feet.ts), or null */ feet(p: THREE.Vector3): Feet | null; /** the learner's jump, as in life where this draws */ hop: Hop; /** picture points for a point of the page, as this machine manages them (null: as the game has it) */ ratio(): number | null; /** the ways through this town, for the guide's trail */ roads(nav: NavGrid, doors: { x: number; z: number }[]): void }
/** The town as built (x from, x to, z from, z to). */
const AREA = [-112, 182, -86, 95], LEAN = FOLLOW.pitch;
/** Which way he stands for whoever comes out of the airport: he has turned round while they were still inside. */
const GREETS = Math.atan2(129.5 - HOME.x, -7.6 - HOME.z) - 0.25;

export async function cinematic(T: TownView): Promise<Cinematic> {
  // (what the graphics chip has drawn for itself goes with its context: when that is lost the town is built again once it
  // is back, behind pictures of it: `away`)
  if (T.signal?.aborted) throw new Unwanted();
  if (!supported(T.renderer) && !T.renderer.getContext().isContextLost()) { forget(); throw Object.assign(new Error("The cinematic look needs half-float targets and 4096px textures"), { weak: true }); }
  const doors = new Pause(T.renderer.domElement, `${import.meta.env.BASE_URL}real/`);
  mark("begins"); thrifty(T.renderer); SHORE_ROCKS.reach = 3; /* (the lighthouse island's ledges stand out of the water up to 3.6 m beyond the game's own edge: nobody swims or sails into them) */ const undress = dress(`${import.meta.env.BASE_URL}real/`, T.player()), feet = new Feet(); let live: Drawing | null = null, gone = false, losses = 0, well = () => {}, whole: Promise<void> = Promise.resolve(); const melt = new Melt(); const c = T.renderer.domElement; prewarm(`${import.meta.env.BASE_URL}real/`, THRIFT.phone, THRIFT.phone && useStore.getState().settings.quality === "high"); /* (begun behind the title page as a rule: else now, beside the building) */
  /** The town, built on a context that stayed whole meanwhile. */
  const activeRoom = () => {
    if (T.flight() !== null) return null;
    const p = T.place(); if (p && hasRoom(p)) return p;
    const g = T.game(); return g && hasRoom(GAMES[g.id].room) ? GAMES[g.id].room : null;
  };
  let interrupt: (() => void) | undefined;
  const make = async (): Promise<Drawing> => {
    while (!gone) {
      const wait = whole; await wait;
      if (gone) break;
      if (wait !== whole) continue;
      if (T.renderer.getContext().isContextLost()) { lost(); continue; }
      const n = losses, ep = contextEpoch(), off = () => gone || n !== losses || ep !== contextEpoch();
      const stopped = new Promise<never>((_, no) => { interrupt = () => no(new Unwanted()); });
      try {
        const b = await build(T, feet, off, stopped);
        if (!off()) return b;
        if (ep === contextEpoch()) b.dispose();
      } catch (e) { if (!off()) throw e; } finally { interrupt = undefined; }
    }
    throw new Unwanted();
  };
  const recoverRoom = async (room: string): Promise<{ drawing: Drawing; shared: SharedRoom; n: number; ep: number }> => {
    while (!gone) {
      const wait = whole; await wait;
      if (gone) break;
      if (wait !== whole) continue;
      if (T.renderer.getContext().isContextLost()) { lost(); continue; }
      const n = losses, ep = contextEpoch(), off = () => gone || n !== losses || ep !== contextEpoch();
      const stopped = new Promise<never>((_, no) => { interrupt = () => no(new Unwanted()); });
      try {
        const q = await quickRoom(T, feet, room, off, stopped);
        if (!off()) return { ...q, n, ep };
        if (ep === contextEpoch()) q.drawing.dispose();
      } catch (e) { if (!off()) throw e; } finally { interrupt = undefined; }
    }
    throw new Unwanted();
  };
  const lost = (e?: Event) => {
    e?.preventDefault();
    losses++; interrupt?.(); forgetSheets(); for (const o of T.old()) asleep(o); well(); whole = new Promise((ok) => (well = ok));
    if (!live) return;
    live.dispose(); live = null; feet.ground = null; feet.life = feet.out = false;
    const room = activeRoom();
    const rebuilding = (room ? recoverRoom(room).then(async ({ drawing: d, shared, n, ep }) => {
      if (gone || n !== losses || ep !== contextEpoch()) { if (ep === contextEpoch()) d.dispose(); return; }
      live = d; await d.rehearse();
      if (gone || n !== losses || ep !== contextEpoch()) return;
      void (async () => {
        const off = () => gone || n !== losses || ep !== contextEpoch();
        await new Promise((ok) => setTimeout(ok, 1200));
        if (off()) return;
        const stopped = new Promise<never>((_, no) => { interrupt = () => no(new Unwanted()); });
        try {
          const full = await build(T, feet, off, stopped, shared);
          if (off()) { if (ep === contextEpoch()) full.dispose(); return; }
          await full.rehearse();
          if (off()) { if (ep === contextEpoch()) full.dispose(); return; }
          shared.handedOff = true;
          live = full;
        } catch (err) { if (!off() && !(err instanceof Unwanted)) console.warn("cinematic town recovery", err); }
        finally { if (n === losses) interrupt = undefined; }
      })();
    }) : make().then(async (b) => {
      if (gone) return b.dispose();
      live = b; await b.rehearse();
    })).catch((err) => { if (!gone) console.warn("cinematic style", err); });
    T.away?.(rebuilding);
  }, back = () => well();
  const dispose = () => {
    if (gone) return;
    gone = true; interrupt?.(); well(); T.signal?.removeEventListener("abort", dispose);
    c.removeEventListener("webglcontextlost", lost); c.removeEventListener("webglcontextrestored", back);
    melt.dispose(); undress(); live?.dispose(); live = null; feet.ground = null; feet.life = feet.out = false;
    hold(false); filming(false); forget(); forgetSheets(); THRIFT.on = false; SHORE_ROCKS.reach = 0;
  };
  T.signal?.addEventListener("abort", dispose);
  c.addEventListener("webglcontextlost", lost); c.addEventListener("webglcontextrestored", back);
  try { live = await make(); } catch (e) { dispose(); throw e; }
  return { notice: NOTICE, arrival: ARRIVAL_SECONDS - 0.4, due: (t) => BEAT.due(t), beat: () => BEAT.ms, ahead: (on) => live?.ahead(on) ?? false, show: () => { const ok = live?.show() ?? false; if (ok) solidPicture(T.renderer); return ok; }, waiting: () => live?.waiting() ?? false, draw: () => { const ok = live?.draw() ?? false; if (ok) { if (!live?.waiting()) solidPicture(T.renderer); if (T.flight() === null) melt.go(); else if (useStore.getState().hud.fade > 0) melt.keep(c); } return ok; }, room: (id) => live?.room(id) ?? false, others: (id) => live?.others(id) ?? [], guests: (id) => live?.guests(id) ?? null, staff: (id) => live?.staff(id), prepare: async (id, all) => { const door = !all && id !== "town", end = all || (id === "town" ? live?.street?.() ?? true : live?.ready(id)) ? null : doors.door(id === "town" ? "town-square" : id, () => useStore.getState().hud.fade > 0); if (door) waited(true); try { return (await live?.prepare(id, all)) ?? false; } finally { if (door) waited(false); end?.(); } }, ready: (id, who) => live?.ready(id, who) ?? id === "town", rehearse: async (step, film) => { await live?.rehearse(step, film); }, eye: () => live?.eye() ?? null, feet: (p) => (feet.here(p.x, p.z) ? feet : null), hop: feet.hop, ratio: () => live?.ratio() ?? null, roads: (nav, doors) => feet.roads(nav, doors), dispose };
}

type Drawing = Omit<Cinematic, "notice" | "arrival" | "due" | "beat" | "feet" | "hop" | "roads"> & { /** whether everything of the street has been made ready (for whoever began in a room) */ street?(): boolean };
interface SharedRoom {
  early: SharedEarly;
  source: BoardSource;
  rooms: Inside;
  phone: Phone;
  lips: OwnVoice;
  gifts: Gifts;
  finder: Finder;
  pause: Pause;
  steps: Steps | null;
  row: ReturnType<typeof stepsRow> | null;
  tight: Squeezer;
  handedOff: boolean;
  stageOwnsField: boolean;
}
async function quickRoom(T: TownView, feet: Feet, first: string, cancelled: () => boolean, stopped: Promise<never>): Promise<{ drawing: Drawing; shared: SharedRoom }> {
  const ep = contextEpoch(), dead = () => cancelled() || ep !== contextEpoch();
  const r = T.renderer, pc = !matchMedia("(pointer: coarse)").matches, tier = pc ? "pc" : "phone", at = `${import.meta.env.BASE_URL}real/`, who = T.woman ? "woman" : "man";
  { const gl = r.getContext() as WebGL2RenderingContext; r.capabilities.maxTextures = gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS) as number; }
  installFilm(); readyWalker(r); expectTalkers(tier, first); fetchTalkers(at, tier, first);
  void ROOMS[first]?.().then((sp) => { if (dead()) return; const q = pc ? "" : "-s", b = `${at}rooms/${first}`; for (const f of [`${b}${q}.webp`, `${b}-f.webp`, ...Object.keys(sp.views ?? { front: 1 }).map((d) => `${b}-${d}${q}.webp`)]) void fetch(f).catch(() => 0); }).catch(() => 0);
  const preloaded = await Promise.race([loadGroundField(at, pc), stopped]);
  const freeField = () => { if (ep !== contextEpoch()) return; preloaded.field?.dispose(); preloaded.sides?.dispose(); preloaded.ground?.map.dispose(); };
  if (dead()) { freeField(); throw new Unwanted(); }
  let me: Learner;
  try { me = await Promise.race([learnerFor(r, tier, who, preloaded.ground), stopped]); } catch (e) { freeField(); throw e; }
  if (dead()) { if (ep === contextEpoch()) { me.wet.dispose(); me.hero.dispose(); } freeField(); throw new Unwanted(); }
  const { hero, wet } = me, film = pc ? Object.assign(new Film(r, 2, 2, 0), { flow: true }) : null, source = T.boards();
  const rooms = new Inside(r, tier, at, hero, preloaded.ground, WIND_TIME, (id, boxes, stands, plan) => T.block(id, boxes, stands, plan), source);
  const phone = new Phone(r, tier, hero, at, preloaded.ground), lips = new OwnVoice(), gifts = new Gifts(hero, tier), finder = new Finder();
  const pause = new Pause(r.domElement, at), steps = pc ? new Steps(r) : null, row = steps ? stepsRow(steps) : null;
  const tight = new Squeezer(r, pc ? 4096 : 2048); (window as unknown as { __tight?: Squeezer }).__tight = tight;
  const shared: SharedRoom = {
    early: { preloaded, learner: { who, it: Promise.resolve(me) }, film, onStage: () => { shared.stageOwnsField = true; } },
    source, rooms, phone, lips, gifts, finder, pause, steps, row, tight, handedOff: false, stageOwnsField: false,
  };
  let gone = false, drew: THREE.PerspectiveCamera | null = null, last = 0, rang = 0, swung = 0, n = 0, rested = 0, packs = 0, before = 0, slow = false, well = false, since = 0, slept = false, out = false, mine: Gait | null = null;
  const size = new THREE.Vector2(), swing = new Swing(), dusk = new THREE.Color();
  const night = () => { r.getClearColor(dusk); const a = r.getClearAlpha(); r.setClearColor(0x0b0907, 1); r.clear(); r.setClearColor(dusk, a); };
  const waiting = (place = "") => { if (!pause.wait(place)) return false; night(); return true; };
  const count = (ok: boolean) => { const now = performance.now(), here = T.outside(); if (here !== out) { out = here; since = 0; slept = false; } if (!ok) { since = 0; slept = false; return ok; } since ||= now; if (!slept && now - since > 4000) { slept = true; for (const o of T.old()) asleep(o); } return ok; };
  const drawRoom = (): boolean => {
    { const by = T.outside() ? null : T.gait(), now = pictureTime(); if (by) { (mine = by).soft = 1; swing.set(by, frameSeconds(now - swung)); } swung = now; }
    beforePicture(); pause.turn(); drew = null; names(T.people(), T.player().position);
    const call = T.call(); hero.pose = call?.kind ?? finder.hands(T.finder()) ?? null; { const now = pictureTime(), dt = frameSeconds(now - rang); phone.tick(dt, call); lips.tick(dt, hero); rang = now; rooms.ring = call ? (c, f, free) => phone.shoot(c, call, f, size, free) : null; }
    const gift = T.gift(); gifts.before(gift, !hero.over && !T.pool() && !T.bay().ride && !T.cave()); feet.out = feet.life = false;
    const game = T.game(); if (game) { rooms.call(game.id); if (game.now) { const id = rooms.stageOf(game.id); if (!rooms.has(id) || rooms.fallback(id)) return false; if (rooms.room?.id !== id) { last = 0; void rooms.prepare(id); return waiting(id); } const now = pictureTime(), fresh = !last || !rooms.inside, dt = fresh ? 1 / 60 : frameSeconds(now - last); last = now; drawnSize(r, size); n++; WIND_TIME.value += dt; const tone = r.toneMapping, ev = r.toneMappingExposure, target = r.getRenderTarget(), type = r.shadowMap.type, on = r.shadowMap.enabled; r.toneMapping = THREE.CustomToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; let ok = false; try { ok = rooms.play(game, T.camera(), T.people(), film, target, size, dt, fresh); } finally { r.toneMapping = tone; r.toneMappingExposure = ev; r.shadowMap.enabled = on; r.shadowMap.type = type; r.setRenderTarget(target); } if (ok) drew = rooms.cam; else last = 0; return ok; } }
    const place = T.place(); if (place) { rooms.gait = T.gait(); if (!rooms.has(place) || rooms.fallback(place)) return false; if (rooms.room?.id !== place) { last = 0; void rooms.prepare(place); return waiting(place); } const now = pictureTime(), fresh = !last || !rooms.inside, dt = fresh ? 1 / 60 : frameSeconds(now - last); last = now; T.follow(); drawnSize(r, size); n++; WIND_TIME.value += dt; const sp = T.speaker(), tone = r.toneMapping, ev = r.toneMappingExposure, target = r.getRenderTarget(), type = r.shadowMap.type, on = r.shadowMap.enabled; r.toneMapping = THREE.CustomToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; let ok = false; try { ok = rooms.draw(place, T.player(), T.rig(), T.people(), sp ? { id: sp, free: (lowTalk() ?? T.free()) } : null, T.guide(), film, target, size, dt, fresh, LEAN); } finally { r.toneMapping = tone; r.toneMappingExposure = ev; r.shadowMap.enabled = on; r.shadowMap.type = type; r.setRenderTarget(target); } if (ok) { drew = rooms.cam; feet.life = true; } else last = 0; return ok; }
    if (rooms.inside) { rooms.leave(); last = 0; }
    return waiting("town");
  };
  const drawingObj: Drawing = {
    ahead: (on) => { if (film) film.ahead = on; return on && !!film?.flow; }, show: () => film?.show() ?? false, waiting: () => film?.waiting ?? false,
    ratio: () => { r.getSize(size); const cap = r.capabilities.maxTextureSize / Math.max(1, size.x, size.y); return steps ? Math.min(cap, steps.ratio) : r.getPixelRatio() > cap ? cap : null; },
    others: (id) => (rooms.room?.id === id ? rooms.others() : []), room: (id) => rooms.has(id), guests: (id) => (EDITION.id === "en" && rooms.room?.id === id ? rooms.room.spec.people ?? rooms.room.plan.people : null),
    staff: (id) => (rooms.room?.id === id ? rooms.room.spec.staff : undefined),
    prepare: (id, all) => { if (all) filming(false); return rooms.prepare(id, all); },
    ready: (id, who2) => (id === "town" ? false : (rooms.room?.id === id && !(who2 && rooms.due(who2))) || rooms.failed.has(id)),
    eye: () => drew,
    async rehearse(step) {
      settle();
      for (let i = 0; i < 2 && !gone && !cancelled(); i++) { await breath(); if (!gone && !cancelled()) drawingObj.draw(); }
      step?.(1);
    },
    draw() {
      if (gone || r.domElement.width < 2 || r.domElement.height < 2) return false;
      if (well && ++packs % (tight.fast ? 1 : 3) === 0 && tight.tick() && slow) for (let i = 1; i < 16; i++) setTimeout(() => { if (!gone && !shared.handedOff) tight.tick(); }, i * 9);
      let ok = false; drawing(r); try { ok = count(drawRoom()); } finally { drawing(null); }
      if (++rested % 20 === 0 && rooms.room) restBones(rooms.room.scene);
      if (steps) { steps.frame(pictureTime(), ok && T.flight() === null && !T.talking() && !T.speaker(), tight.busy, PICTURE.page, PICTURE.wait, working()); row?.look(); }
      if (ok) { const now = performance.now(); slow = now - before > 200; trickle(now - before); before = now; }
      well = ok; return ok;
    },
    dispose() {
      if (gone) return; gone = true;
      if (mine) { mine.soft = 0; swing.free(mine); }
      if (shared.handedOff) return;
      film?.dispose(); tight.dispose();
      const tools = window as unknown as { __tight?: Squeezer }; if (tools.__tight === tight) delete tools.__tight;
      pause.dispose(); row?.dispose(); rooms.dispose(); gifts.dispose(); phone.dispose(); wet.dispose(); hero.dispose();
      SEE.a.value.w = 0; WALKER.on.value = 0;
      if (!shared.stageOwnsField) freeField();
    },
  };
  tight.rush(() => !gone && !shared.handedOff && performance.now() - before > 250);
  try {
    await Promise.race([rooms.prepare(first, false, false, 400), stopped]);
    if (dead()) { if (ep === contextEpoch()) drawingObj.dispose(); throw new Unwanted(); }
    const g0 = T.game(); if (g0) rooms.call(g0.id);
    return { drawing: drawingObj, shared };
  } catch (e) { if (ep === contextEpoch()) drawingObj.dispose(); throw e; }
}
async function build(T: TownView, feet: Feet, cancelled: () => boolean, stopped: Promise<never>, shared?: SharedRoom): Promise<Drawing> {
  const ep = contextEpoch(), dead = () => cancelled() || ep !== contextEpoch();
  const r = T.renderer, pc = !matchMedia("(pointer: coarse)").matches, tier = pc ? "pc" : "phone", s = pc ? "" : "-s", at = `${import.meta.env.BASE_URL}real/`, who = T.woman ? "woman" : "man";
  const first = shared ? null : T.flight() === null ? T.place() : null; if (first) expectTalkers(tier, first); /* (the first room's people take longest: begun beside the page while the town is built; the airport's come behind the title page or during the flight) */
  /* (the town stands already, or is being put up, where somebody took a moment over the title page, and so do the two: early.ts. If it came to nothing there, it is begun anew) */
  const all = async (E: Early) => {
    let second: ReturnType<typeof rigoFor> | undefined;
    let learner: ReturnType<typeof learnerFor> | undefined;
    try {
      const him = E.rigo(), her = E.learner(who), others = E.about(), stage = await Promise.race([E.stage, stopped]);
      if (dead()) throw new Unwanted();
      mark("town");
      const rigo = await Promise.race([him.catch(() => { if (dead()) throw new Unwanted(); return second = rigoFor(r, tier); }), stopped]);
      const me = await Promise.race([her.catch(() => { if (dead()) throw new Unwanted(); return learner = learnerFor(r, tier, who, stage.field); }), stopped]);
      mark("the two");
      const about = await Promise.race([others, stopped]);
      if (dead()) throw new Unwanted();
      return { world: E.world, stage, programs: E.programs, rigo, ...me, about, film: E.film(), done: E.done };
    } catch (e) {
      void second?.then((x) => { if (ep === contextEpoch()) x.dispose(); }, () => {});
      if (!shared) void learner?.then((x) => { if (ep === contextEpoch()) { x.wet.dispose(); x.hero.dispose(); } }, () => {});
      E.drop(); throw e;
    }
  }, anew = () => all(begin(r, new THREE.Scene(), tier, dead, shared?.early, T.flight() === null)), ahead = shared ? null : begun(r);
  const { world, stage, programs, rigo, hero, wet, about, film, done } = await (ahead ? all(ahead).catch((e) => { if (cancelled()) throw e; console.warn("begun behind the title page", e); return anew(); }) : anew());
  const source = shared?.source ?? T.boards(), boards = new Boards(stage.group, stage.look, source);
  about.posts.push(...boards.posts.map(([x, z]) => ({ x, z, r: 0.2 })));
  const bird = about.bird; stage.group.add(rigo.root); if (!shared?.rooms.inside) stage.group.add(hero.root); const drive = new Drive(r, world, stage, hero, rigo, about.garage, { ...T.drive(), truck: T.truck }, feet); if (T.flight() === null && (!contextEpoch() || T.drive().rides.riding)) void drive.cars();
  const reel = talkFilm(r, tier); /* (talks as film, if that is switched on) */
  const solid = about.ground, follow = new Follow(), cam = new THREE.PerspectiveCamera(50, 1, 0.08, 1200), size = new THREE.Vector2(), v = new THREE.Vector3(), was = new THREE.Vector3(1e6, 0, 0), eyes = new THREE.Vector3(), his = new THREE.Vector3(HOME.x - 0.06, 1.7, HOME.z), mix = new THREE.Vector3(), q0 = new THREE.Quaternion(), off = [0, 0], live: Speech = { rate: 0, n: 1, open: new Float32Array(1), wide: new Float32Array(1), round: new Float32Array(1), teeth: new Float32Array(1), loud: new Float32Array(1) };
  const cars = about.things.cars;
  about.things.cars = () => {
    const a = cars(), p = T.truck();
    return p ? [...a, { model: "pickup", x: p.x, z: p.z, rot: p.h - Math.PI / 2 }] : a;
  };
  feet.ground = solid; Object.assign(feet, about.things);
  Object.assign(cam, { street: streetScenery(() => stage.view) });
  follow.round = true; const outing = new Out({ r, tier, stage, world, cam, at }), street: typeof hero.ground = (x, z) => (feet.pool(x, z) ? v.y : isWest(x, z) ? outing.ground(x, z, stoodAt) : solid.height(x, z, v.y)); if (!shared?.rooms.inside) hero.ground = street; let stoodAt = 0; const shots = new TalkCam(), acts = new Acts(); /* the camera of a talk */ const open: Clear = Object.assign((f: THREE.Vector3, e: THREE.Vector3) => Math.min(solid.free(f, e), drive.clear(f, e), stage.view?.free(f, e) ?? 1) > 0.99 && !stage.view?.between(e, f) && !stage.view?.posts.some(([x, z, r, y]) => e.y < y && Math.hypot(x - e.x, z - e.z) < r + 0.25) && !folk?.people.some((p) => Math.hypot(p.x - f.x, p.z - f.z) > 0.45 && Math.hypot(p.x - aim.x, p.z - aim.z) > 0.45 && between(f, e, p.x, p.z, p.s.seat !== undefined ? 1.42 : 1.85)), { bars: (e: THREE.Vector3, f: THREE.Vector3) => !!stage.view?.between(e, f, true) });
  let unwatch: (() => void) | null = null, early: Soles | null = null, lens: Soft | null = null, folk: Folk | null = null, strangers: Strangers | null = null, gone = false, last = 0, speed = 0, face = 0, turn = 0, talk = 0, t = 0, n = 0; const pace = new Pace(), swing = new Swing(), course = new Course(), q1 = new THREE.Vector3(), q2 = new THREE.Vector3(), riding0 = () => drive.on, aim = his.clone(); let rode = false, greets = false, bow = 0, left = false, shot: string | null = null, host: { one: Folk["people"][number]; rot: number; move: Spot["move"] } | null = null; let mine: Gait | null = null;
  /* (`crowd`: they and the small life are there, with all their shaders) */ about.game.cars = () => drive.fleet?.boxes() ?? []; about.game.leads = () => strangers?.dogs.length ? [...drive.leads, ...strangers.dogs] : drive.leads; about.game.sea = () => (shore?.on ? shore.water : null); const crowd = about.folk.then((q) => { if (gone) return; folk = q.folk; early?.dispose(); early = null; drive.folk(q.folk, q.riders); strangers = new Strangers(q.folk, { tier, eye: cam, group: stage.group, shade: stage.moving, floor: streetY }); return about.whole.catch((e) => { if (!gone) console.warn("small life", e); }); }, (e) => { if (!gone) console.warn("townspeople", e); });
  // Only retry failed optional scenes after a pause. A missing file used to be requested on every frame.
  const retry: Record<string, number> = {};
  const failed = (name: string, e: unknown) => { if (!gone) { retry[name] = performance.now() + 15000; console.warn(name, e); } };
  // No airframe, sound or cloth before the game's first pass. A late import never starts a missed flight.
  let plane: BeachPlane | null = null, Plane: typeof BeachPlane | undefined, askingPlane = false;
  const callPlane = () => {
    if (askingPlane || performance.now() < retry.plane) return;
    askingPlane = true;
    void import("./life/plane").then(m => { if (!gone) Plane = m.BeachPlane; })
      .catch(e => { askingPlane = false; failed("plane", e); });
  };
  // the surf lesson: its people and its sea come in once one is near the school's boards (or a lesson starts)
  let surf: SurfScene | null = null, asked = false, surfWait: Promise<void> | null = null; const sea = stage.group.getObjectByName("real-sea"), callSurf = () => { if (asked || performance.now() < retry.surf) return surfWait ?? Promise.resolve(); asked = true; const surfEp = contextEpoch(), surfDead = () => gone || surfEp !== contextEpoch(); return surfWait = import("./surf/scene").then((m) => surfDead() ? null : m.makeSurfScene({ renderer: r, tier, group: stage.group, scene: world, field: stage.field, at, woman: T.woman, ground: groundY, off: surfDead })).then(async (s) => {
    if (!s) return;
    try {
      const g = stage.group.getObjectByName("surf-lesson"); if (g && !surfDead()) { await warm(r, pc, g, world, cam, undefined, false, [], undefined, surfDead); await unseen(r, pc, g, world, cam, true, surfDead); }
      if (!surfDead()) surf = s;
    } finally { if (surf !== s && surfEp === contextEpoch()) s.dispose(); }
  }).catch((e) => { asked = false; surfWait = null; if (!(e instanceof Unwanted)) failed("surf", e); }); };
  if (T.flight() === null && !shared && T.outside() && T.surf()?.active) void callSurf();
  /** Two of those on the beach look over while the learner rides, and for a moment after it. */
  const lookOver = (on: boolean) => { if (!on || !surf || !folk) { for (const o of eyed) o.passes = null; eyed.length = 0; return; } if (!eyed.length) eyed.push(...folk.people.filter((o) => !o.passes && !o.s.play && !o.s.lie && Math.hypot(o.x - surf!.me.x, o.z - surf!.me.z) < 45 && Math.abs(Math.atan2(Math.sin(Math.atan2(surf!.me.x - o.x, surf!.me.z - o.z) - o.rot), Math.cos(Math.atan2(surf!.me.x - o.x, surf!.me.z - o.z) - o.rot))) < 1.5).sort((p, q) => Math.hypot(p.x - surf!.me.x, p.z - surf!.me.z) - Math.hypot(q.x - surf!.me.x, q.z - surf!.me.z)).slice(0, 2)); for (const o of eyed) (o.passes ??= { x: 0, z: 0 }, (o.passes.x = surf.me.x), (o.passes.z = surf.me.z)); }, eyed: Folk["people"][number][] = [];
  // the snorkel tour in the bay (sea/tour.ts): the learner's own eyes, the game's way and animals
  let life: TourLife | null = null, askedLife = false;
  const drawTour = (tour: { wild: THREE.Object3D | null; time: number }): boolean => {
    if (!called) callShore(); if (!shore) { last = 0; return tour.wild ? false : waiting(); } if (!life && !askedLife && !(performance.now() < retry.tour)) { askedLife = true; const S = shore, trEp = contextEpoch(); void import("./sea/tour").then((m) => { if (!gone && trEp === contextEpoch()) life = new m.TourLife(tier, S.bed); }).catch((e) => { askedLife = false; failed("tour", e); }); }
    // The game can already be asking about its fish and turtles. Keep them in view while ours load.
    if (tour.wild && !life) { last = 0; return false; }
    const now = pictureTime(), fresh = !last, dt = fresh ? 1 / 60 : frameSeconds(now - last); last = now; n++; drawnSize(r, size); T.player().getWorldPosition(v); shore.drift(dt, v); hero.root.visible = rigo.root.visible = false; WALKER.on.value = 0; SEE.a.value.w = 0;
    const more = shore.higher; cam.copy(T.camera(), false); cam.near = 0.05; cam.far = 1200; cam.position.y = Math.max(cam.position.y + more, groundY(cam.position.x, cam.position.z) + 0.25); cam.aspect = size.x / size.y; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); fleet.update(T.bay().rides, v, shore.water); life?.update(tour.wild, tour.time, more);
    const tone = r.toneMapping, ev = r.toneMappingExposure, target = r.getRenderTarget(), type = r.shadowMap.type, on = r.shadowMap.enabled; r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = 1.2 * stage.adapt(dt, v.x, Math.max(-60, v.z)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    try { windClouds(stage.time.value); folk?.update(dt, cam, v, []); stage.update(dt, cam, v); shore.frame(dt, cam, size.y, v, 1); if (film) { film.size(size.x, size.y); film.focus = 0; film.aperture = 0; film.extra = null; film.render(world, cam, target); } else { r.setRenderTarget(target); r.render(world, cam); } } finally { r.toneMapping = tone; r.toneMappingExposure = ev; r.shadowMap.enabled = on; r.shadowMap.type = type; r.setRenderTarget(target); }
    was.set(1e6, 0, 0); return true;
  };
  /** The surf school's people and boards are still being made (a lesson begun from the list of tasks, far away from the beach): meanwhile the beach from the school's side, the camera going slowly along it, instead of the game's own flat one. */
  let waits = 0; const overlook = () => {
    const S = SURF_SPOT?.start; if (!S) return false; const now = pictureTime(), dt = last ? frameSeconds(now - last) : 1 / 60; if (!last) waits = 0; last = now; waits += dt; drawnSize(r, size); hero.root.visible = rigo.root.visible = false; WALKER.on.value = 0; SEE.a.value.w = 0; if (sea) sea.visible = true; if (cam.view) cam.clearViewOffset();
    const x = S.x - 5.9 + 0.13 * waits, z = S.z + 8.8 - 0.05 * waits; cam.aspect = size.x / size.y; const tall = cam.aspect < 0.9; cam.position.set(x, 2.2, z); cam.near = 0.1; cam.far = 1200; cam.fov = tall ? 58 : 46; cam.up.set(0, 1, 0); cam.lookAt(tall ? S.x - 3 : x, tall ? 1.5 : 1.3, tall ? S.z - 3 : S.z - 13); /* (over the wall: boards, the school's counter, the sea) */ cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); v.set(S.x, groundY(S.x, S.z), S.z);
    const tone = r.toneMapping, ev = r.toneMappingExposure, target = r.getRenderTarget(), type = r.shadowMap.type, on = r.shadowMap.enabled; r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = 1.2 * stage.adapt(dt, v.x, v.z); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    try { windClouds(stage.time.value); eyes.copy(v).setY(1.6); folk?.update(dt, cam, v, []); stage.update(dt, cam, v); bird.update(dt, eyes); if (film) { film.size(size.x, size.y); film.focus = 0; film.aperture = 0; film.extra = null; film.render(world, cam, target); } else { r.setRenderTarget(target); r.render(world, cam); } } finally { r.toneMapping = tone; r.toneMappingExposure = ev; r.shadowMap.enabled = on; r.shadowMap.type = type; r.setRenderTarget(target); }
    was.set(1e6, 0, 0); return true;
  };
  /** A frame of the lesson: true when it was drawn. */
  const drawLesson = (L: Surf) => {
    callSurf(); surfPace.hurry = asked && !surf; if (!surf) {
      if (asked && L.logic?.phase === "intro" && !L.demonstrating) return overlook();
      last = 0; return waiting(EDITION.id === "en" ? "harbor-surf" : "surf-palapa");
    }
    if (shore?.on) { shore.rest(); shore.show(false); } const now = pictureTime(), fresh = !last || !surf.on, dt = fresh ? 1 / 60 : frameSeconds(now - last); last = now; drawnSize(r, size); surf.show(true); hero.root.visible = false; if (sea) sea.visible = false; if (cam.view) cam.clearViewOffset(); SEE.a.value.w = 0;
    const tone = r.toneMapping, ev = r.toneMappingExposure, target = r.getRenderTarget(), type = r.shadowMap.type, on = r.shadowMap.enabled; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    try {
      surf.update(dt, L, cam, size.x / size.y, size.y); const g = T.camera().view; if (g?.enabled) cam.setViewOffset(g.fullWidth, g.fullHeight, g.offsetX, g.offsetY, g.width, g.height); else cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); r.toneMapping = THREE.CustomToneMapping; { /* (out on the bright sea the eye closes a little: the sky deep blue, the clouds with shade in them, as on a photograph) */ const out = Math.min(1, Math.max(0, (-72 - surf.me.z) / 8)); r.toneMappingExposure = 1.2 * stage.adapt(dt, surf.me.x, Math.max(-70, surf.me.z)) * (1 - 0.23 * out * out * (3 - 2 * out)); }
      windClouds(stage.time.value); eyes.copy(surf.me).setY(1.6); lookOver(L.logic?.phase === "ride" || L.logic?.phase === "again"); folk?.update(dt, cam, surf.me, []); stage.update(dt, cam, surf.me); rigo.root.visible = false; bird.update(dt, eyes); surf.shadows(); WALKER.on.value = 0;
      if (film) { film.size(size.x, size.y); film.focus = 0; film.aperture = 0; film.extra = null; film.render(world, cam, target); } else { r.setRenderTarget(target); r.render(world, cam); }
    } finally { r.toneMapping = tone; r.toneMappingExposure = ev; r.shadowMap.enabled = on; r.shadowMap.type = type; r.setRenderTarget(target); }
    was.set(1e6, 0, 0); return true;
  };
  // the bay: its boats are always there; the finer sea, swimming and the tiller come in once one is near the beach
  /* what they wear in the water, how wet they are */ const bather = new Bather({ renderer: r, tier, hero, at, field: stage.field, group: stage.group, time: stage.time, ready: async (s) => { shore?.soak(s.parts); await warm(r, pc, hero.root, world, cam); } });
  /** Where the learner is and how fast they go, by where they were in the last pictures: on their way or not (turns.ts, `onWay`). */
  const going = { x: 0, z: 0, t: 0, v: 0, yaw: 0, pitch: 0 }, underway = () => { const p = T.player().getWorldPosition(aside), rig = T.rig(), looks = T.talking() || T.speaker() ? 0 : Math.abs(turnTo(going.yaw, rig.yaw)) + Math.abs(rig.pitch - going.pitch); going.yaw = rig.yaw; going.pitch = rig.pitch; const now = pictureTime(), d = (now - going.t) / 1000, far = Math.hypot(p.x - going.x, p.z - going.z); if (d <= 0) return; if (d > 0.7 || far > 4) going.v = 0; else going.v += (far / d - going.v) * Math.min(1, d * 6); going.x = p.x; going.z = p.z; going.t = now; onWay((going.v > 0.7 || looks > 0.004 /* (or they look round) */ || ((drive.on || drive.lift.on) && !T.talking()) /* (a car that waits at a corner goes on in a moment) */) && T.flight() === null); }, aside = new THREE.Vector3();
  const fleet = about.fleet; let shore: Shore | null = null, called = false; /* (made while the learner stands, talks or reads; on their way only once they are close to the beach) */ const shoreLater = () => moving() && going.z > -46, callShore = () => { if (called || performance.now() < retry.bay) return; called = true; const shEp = contextEpoch(), shDead = () => gone || shEp !== contextEpoch(); void import("./sea/shore").then(async (m) => { await calm(shoreLater); await m.ready(tier); await calm(shoreLater); if (shDead()) return; /* (the sea's floor learns about the finer water, which is a new shader: made before) */ const bed: THREE.Object3D[] = []; stage.group.traverse((o) => { if (o.name === "real-seafloor") bed.push(o); }); const free = await foresee(r, pc, bed, world, cam, m.soak); if (shDead()) { if (shEp === contextEpoch()) free(); return; } let s: Shore | null = null; try { await calm(shoreLater); s = new m.Shore({ renderer: r, scene: world, tier, group: stage.group, hero, wet, fleet, sea: sea ?? null, field: stage.field, ground: groundY }); if (bather.swimmer) s.soak(bather.swimmer.parts); await s.made(shDead, shoreLater); await Promise.all([...bed, ...s.parts].map((o) => warm(r, pc, o, world, cam, undefined, false, [], undefined, shDead, shoreLater))); /* (and a stroke of each thing, or the first look at the bay would wait for all of them) */ for (const o of s.parts) if (!shDead()) await unseen(r, pc, o, world, cam, true, shDead, shoreLater); if (!shDead()) shore = s; } finally { if (shEp === contextEpoch()) { if (s && s !== shore) s.dispose(); free(); } } }).catch((e) => { called = false; if (!(e instanceof Unwanted)) failed("bay", e); }); };
  // the hotel's pool: the three children with their ball, and the learner among them (pool/); fetched when one comes near
  const attention = new Attention(), around = function* (p: THREE.Vector3) { yield* folkSights(folk?.people, p, streetY); yield* townSights(T.spots(), p, NOISY); };
  const phone = shared?.phone ?? new Phone(r, tier, hero, at, stage.field), lips = shared?.lips ?? new OwnVoice(), tells = new Voice(); let rang = 0; const gifts = shared?.gifts ?? new Gifts(hero, tier), finder = shared?.finder ?? new Finder(), restoreSpots = photoThings(T.spots()); let friend: Friend | null = null; let pool: PoolScene | null = null, askedPool = false; const callPool = () => { if (askedPool || performance.now() < retry.pool) return; askedPool = true; const plEp = contextEpoch(); void import("./pool/scene").then((m) => { if (gone || plEp !== contextEpoch()) return; const top = () => { let o = T.player(); while (o.parent) o = o.parent; return o; }; let own: { ball: THREE.Object3D | null; rings: THREE.Mesh | null } | null = null; pool = new m.PoolScene({ renderer: r, tier, group: stage.group, hero, field: stage.field, time: stage.time, shore: () => shore, things: () => (own ??= { ball: top().getObjectByName("hotel-pool-ball") ?? null, rings: (top().getObjectByName("hotel-pool-rings") as THREE.Mesh | undefined) ?? null }) }); }).catch((e) => { askedPool = false; failed("pool", e); }); };
  const only = new ShadeOnly(r, stage.group); const rooms = shared?.rooms ?? new Inside(r, tier, at, hero, stage.field, stage.time, (id, boxes, stands, plan) => T.block(id, boxes, stands, plan), source); let drew: THREE.PerspectiveCamera | null = null;
  // the grotto under the cenote (grotto/): fetched when one comes near the cenote, drawn while one is down there
  let grotto: Show | null = null, askedGrotto = false; const callGrotto = () => { if (askedGrotto || performance.now() < retry.grotto) return; askedGrotto = true; const grEp = contextEpoch(); void import("./grotto/show").then(async (m) => { if (gone || grEp !== contextEpoch()) return; const s = new m.Show(r, tier, at, hero, stage.field); await s.prepare(0, 2); if (gone || grEp !== contextEpoch()) { if (grEp === contextEpoch()) s.dispose(); } else grotto = s; }).catch((e) => { askedGrotto = false; failed("grotto", e); }); };
  const below = (src: CaveSource): boolean => {
    callGrotto(); void outing.call(); if (!grotto) return false; const now = pictureTime(), fresh = !last || !grotto.inside, dt = fresh ? 1 / 60 : frameSeconds(now - last); last = now; drawnSize(r, size); n++; stage.time.value += dt; const who = T.speaker(), tone = r.toneMapping, ev = r.toneMappingExposure, target = r.getRenderTarget(); r.toneMapping = THREE.CustomToneMapping;
    try { return grotto.draw(src, T.player(), T.rig(), T.camera(), T.people(), who ? { id: who, free: (lowTalk() ?? T.free()) } : null, T.guide(), film, target, size, dt, fresh, LEAN); } finally { r.toneMapping = tone; r.toneMappingExposure = ev; r.setRenderTarget(target); }
  };
  // the lotería on the square (games/loteria.ts): its table and people come in once one is near
  let lot: LoteriaTable | null = null, askedLot = false; const callLot = () => { if (askedLot || performance.now() < retry.lot) return; askedLot = true; const ltEp = contextEpoch(); const ltDead = () => gone || ltEp !== contextEpoch(); void import("./games/loteria").then(async (m) => { if (ltDead()) return; const t = new m.LoteriaTable(r, tier, stage.field, (id) => `${import.meta.env.BASE_URL}loteria/${id}.webp`); await bits(t.making(), ltDead); await warm(r, pc, t.group, world, cam, undefined, false, [], undefined, ltDead); await unseen(r, pc, t.group, world, cam, true, ltDead); if (ltDead()) { if (ltEp === contextEpoch()) t.dispose(); return; } lot = t; stage.group.add(t.group); t.call(stage.field); }).catch((e) => { askedLot = false; if (!(e instanceof Unwanted)) failed("lot", e); }); };
  /** What one has walked far away from goes back to the card after a while, and is fetched again, unseen, as it was the first time: the surf lesson, the grotto, the pool's children, the lotería. */
  let westward = false, tidied = 0, hinted = 0; const goneSince: Record<string, number> = {}, tidy = (x: number, z: number) => {
    const now = performance.now(), away = (k: string, there: boolean, ax: number, az: number, m: number) => { if (!there || Math.hypot(x - ax, z - az) < m) { delete goneSince[k]; return false; } goneSince[k] ??= now; if (now - goneSince[k] < 20000) return false; delete goneSince[k]; return true; };
    if (SURF_SPOT && away("surf", !!surf && !surf.on, SURF_SPOT.start.x, SURF_SPOT.start.z, 110)) { surf!.dispose(); surf = null; asked = false; surfWait = null; } if (away("grotto", !!grotto && !grotto.inside, MOUTHS.x, MOUTHS.z, 130)) { grotto!.dispose(); grotto = null; askedGrotto = false; }
    if (away("pool", !!pool, -106, -30, 120)) { pool!.dispose(); pool = null; askedPool = false; } if (away("lot", !!lot && !lot.on, 22.8, -27.6, 70)) { lot!.dispose(); lot = null; askedLot = false; }
  };
  /** The first visit's flight over the town (arrival.ts), `at` its second. */
  const flying = (at: number, /** time stands: whoever is in the picture is simply there, and the eyes are used to its light */ still = false): boolean => {
    const now = pictureTime(), fresh = !last, dt = still ? 0 : fresh ? 1 / 60 : frameSeconds(now - last); last = now; n++; drawnSize(r, size); arrivalAt(at, cam, v); cam.aspect = size.x / size.y; if (cam.aspect < 1) cam.fov = Math.min(74, cam.fov * 1.32); /* (held upright one sees less to the sides: a wider look) */ cam.near = 0.3; cam.far = 1200; if (cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); hero.root.visible = false; bird.root.visible = cam.position.distanceTo(bird.at) < 34; SEE.a.value.w = 0; WALKER.on.value = 0;
    const tone = r.toneMapping, ev = r.toneMappingExposure, target = r.getRenderTarget(), type = r.shadowMap.type, on = r.shadowMap.enabled; r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = 1.2 * stage.adapt(dt, v.x, Math.max(-60, v.z)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    try { windClouds(stage.time.value); folk?.update(dt, cam, v, [rigo.root]); fleet.update(T.bay().rides, v, null, stage.time.value); stage.update(dt, cam, v); rigo.root.visible = Math.hypot(HOME.x - cam.position.x, HOME.z - cam.position.z) < AFAR[tier] * 2; if (rigo.root.visible) { rigo.update(dt, cam, size.y); if (!shaded) { shaded = true; rigo.shadow(r); } } if (film) { film.size(size.x, size.y); film.focus = 0; film.aperture = 0; film.extra = null; film.render(world, cam, target); } else { r.setRenderTarget(target); r.render(world, cam); } } finally { r.toneMapping = tone; r.toneMappingExposure = ev; r.shadowMap.enabled = on; r.shadowMap.type = type; r.setRenderTarget(target); }
    was.set(1e6, 0, 0); return true;
  };
  /** What the flight shows only near its end, or not at all, gets ready while it is on: whatever hasn't been drawn yet, Don Rigo, the airport, and then the learner for the street. (Behind the title page all of it is done before.) */
  const behind = (later?: Later) => {
    const off = () => gone, ready = async (o: THREE.Object3D) => { if (gone) return; await warm(r, pc, o, world, cam, undefined, false, [], undefined, off, later); if (!gone) await unseen(r, pc, o, world, cam, true, off, later); };
    return {
      town: async () => { await unseen(r, pc, stage.group, world, cam, true, off, later); mark("behind: the town"); await ready(rigo.root); mark("behind: Rigo"); },
      rest: async () => { if (!gone && T.flight() !== null) await rooms.prepare("airport", true); mark("behind: the airport"); await ready(hero.root); if (!gone) { const all = await drive.cars(); /* (each car as it will stand there, or the first picture out of doors would make them) */ if (!gone) await drive.fleet?.all(off, later); for (const o of all) await ready(o); } mark("behind: the learner, the cars"); /* (and both pictures of the shade, whose programs only drawing makes: whoever began in a room waited for them in the first picture of the street, up to 1.7 seconds) */ if (!gone) await bits(stage.shades(cam), off, later); mark("behind: shades"); },
    };
  };
  /** The street for whoever begins in a room: each thing out there, Don Rigo, the learner and the cars get their programs and a stroke while they stand or talk inside. Who goes out sooner sees the soft picture until it is through.
   *  (Else the first picture of the street made all that was missing, in one piece: up to ten seconds of dark on a busy laptop.) */
  let leaving = false, paved = false, paving: Promise<void> | null = null; const pave = () => (paving ??= (async () => { const { town, rest } = behind(Object.assign(() => moving() && !leaving, { soon: true })); await town(); await rest(); await Promise.race([crowd, new Promise((ok) => setTimeout(ok, 8000))]); })().catch((e) => { if (!gone && !(e instanceof Unwanted)) console.warn("the street", e); }).then(() => { paved = true; }));
  const dusk = new THREE.Color(), night = () => { r.getClearColor(dusk); const a = r.getClearAlpha(); r.setClearColor(0x0b0907, 1); r.clear(); r.setClearColor(dusk, a); };
  /** What isn't ready yet shows its soft picture (ui/pause.ts), never a moment of the drawn look. But nobody waits for ever: after a minute the game draws its own until ours is there. */
  const pause = shared?.pause ?? new Pause(r.domElement, at), waiting = (place = "") => { if (!pause.wait(place)) return false; night(); return true; };
  let swung = 0;
  let peopled = false; void crowd.then(() => { peopled = true; }); /* (or they didn't come at all) */
  let entered = rooms.inside, inHead = false, shaded = false; // (whether Don Rigo has his own shade on the card: without it he isn't drawn at all)
  /** a frame in a room of ours */
  const indoors = (id: string): boolean => {
    if (!rooms.has(id) || rooms.fallback(id)) return false; if (rooms.room?.id !== id) { last = 0; void rooms.prepare(id); return waiting(id); }
     const now = pictureTime(), fresh = !last || !rooms.inside, dt = fresh ? 1 / 60 : frameSeconds(now - last); last = now; T.follow(); drawnSize(r, size); n++; stage.time.value += dt; if (id === "airport" && !greets) { greets = true; rigo.root.rotation.y = GREETS; shaded = false; }
    const who = T.speaker(), tone = r.toneMapping, ev = r.toneMappingExposure, target = r.getRenderTarget(), type = r.shadowMap.type, on = r.shadowMap.enabled; r.toneMapping = THREE.CustomToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    try { return rooms.draw(id, T.player(), T.rig(), T.people(), who ? { id: who, free: (lowTalk() ?? T.free()) } : null, T.guide(), film, target, size, dt, fresh, LEAN); } finally { r.toneMapping = tone; r.toneMappingExposure = ev; r.shadowMap.enabled = on; r.shadowMap.type = type; r.setRenderTarget(target); }
  };
  // (the game's own town leaves the graphics card once this look has drawn for a while: it comes back by itself where it is still needed)
  let since = 0, slept = false, out = false; const count = (ok: boolean) => { const now = performance.now(), here = T.outside(); if (here !== out) { out = here; since = 0; slept = false; } if (!ok) { since = 0; slept = false; return ok; } since ||= now; if (!slept && now - since > 4000) { slept = true; for (const o of T.old()) asleep(o); } return ok; };
  /** a frame of a small game in a room of ours */
  const playing = (g: Play): boolean => {
    const id = rooms.stageOf(g.id); if (!rooms.has(id) || rooms.fallback(id)) return false; if (rooms.room?.id !== id) { last = 0; void rooms.prepare(id); return waiting(id); } const now = pictureTime(), fresh = !last || !rooms.inside, dt = fresh ? 1 / 60 : frameSeconds(now - last); last = now; drawnSize(r, size); n++; stage.time.value += dt;
    const tone = r.toneMapping, ev = r.toneMappingExposure, target = r.getRenderTarget(), type = r.shadowMap.type, on = r.shadowMap.enabled; r.toneMapping = THREE.CustomToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    try { return rooms.play(g, T.camera(), T.people(), film, target, size, dt, fresh); } finally { r.toneMapping = tone; r.toneMappingExposure = ev; r.shadowMap.enabled = on; r.shadowMap.type = type; r.setRenderTarget(target); }
  };
  let cocos: Cocos | null = null;
  const extras = new Extras(), neighbours = new Neighbours({ renderer: r, tier, scene: world, group: stage.group, field: stage.field, floor: streetY, gone: (o) => reel?.forget(o) }), POOL = new Set(["vale", "diego", "santi"]); /* (those have a scene of their own: pool/) */
  const steps = shared ? shared.steps : pc ? new Steps(r) : null, row = shared ? shared.row : steps ? stepsRow(steps) : null;
  const own: Drawing = {
    ahead: (on) => { if (film) film.ahead = on; return on && !!film?.flow; }, show: () => film?.show() ?? false, waiting: () => film?.waiting ?? false,
    ratio: () => {
      r.getSize(size);
      const cap = r.capabilities.maxTextureSize / Math.max(1, size.x, size.y);
      return steps ? Math.min(cap, steps.ratio) : r.getPixelRatio() > cap ? cap : null;
    },
    others: (id) => (rooms.room?.id === id ? rooms.others() : []), room: (id) => rooms.has(id), guests: (id) => (EDITION.id === "en" && rooms.room?.id === id ? rooms.room.spec.people ?? rooms.room.plan.people : null), staff: (id) => (rooms.room?.id === id ? rooms.room.spec.staff : undefined), street: () => paved, prepare: (id, all) => { if (id === "town") { if (paved) return Promise.resolve(true); leaving = true; return pave().then(() => true); } if (all) filming(false); /* (somebody waits for it) */ return rooms.prepare(id, all); }, ready: (id, who) => (id === "town" ? who === "vinnie" || !!folk || peopled : (rooms.room?.id === id && !(who && rooms.due(who))) || rooms.failed.has(id)), eye: () => drew,
    async rehearse(step, filmed) {
      { const p = T.player().getWorldPosition(v); if (T.outside() && isWest(p.x, p.z)) await Promise.race([outing.call(), new Promise((ok) => setTimeout(ok, 40000))]); } // (put down out there at once)
      // (the programs of the town are made beside the page; meanwhile the room one is in is got ready. On the first flight nobody waits for what it doesn't show: Don Rigo is seen after sixteen seconds, the learner and the airport not at all, `behind`)
      const flight = T.flight() !== null, id = shared || flight ? null : T.place(); if (flight) about.crowd(); if (id && rooms.has(id)) void rooms.prepare(id, true);
      if (!flight && !shared && T.outside() && T.surf()?.active) void callSurf();
      /* (programs that were never made before take seconds in which the page has nothing to do: then the airport is begun) */ const idle = flight ? window.setTimeout(() => void crowd.then(() => { if (!gone && T.flight() !== null) void rooms.prepare("airport", true); }), 1500) : 0;
      mark("built"); try { await programs; if (gone || cancelled()) return; const had0 = stroked(r, world); await warm(r, pc, world, world, cam, (k) => step?.(k * 0.5), false, flight ? [rigo.root, hero.root] : [], (o) => had0(o) || warmed(r, o), () => gone || cancelled()); } finally { clearTimeout(idle); } if (gone || cancelled()) return; mark("programs"); if (!gone) unwatch ??= watch(r, pc, stage.group, world, cam);
      if (!flight && !shared && T.outside() && T.surf()?.active) await Promise.race([callSurf(), new Promise((ok) => setTimeout(ok, 15000))]);
      if (!flight) { settle(); if (!shared) for (let i = 0; i < 3 && !gone; i++) { await breath(); if (!gone) own.draw(); } step?.(1); window.setTimeout(() => { if (!gone && !cancelled()) about.crowd(); }, 900); if (T.outside()) paved = true; else window.setTimeout(() => { if (!gone && !cancelled()) void pave(); }, 2500); return; }
      await Promise.race([crowd, new Promise((ok) => setTimeout(ok, 12000))]); if (gone) return; mark("people"); if (!filmed) settle(); step?.(0.6); if (!gone) for (const one of [rigo, hero]) one.shadow(r); /* (each has a shade of their own, whose program can only be made by drawing it) */
      // (a few pictures along the way, unseen, with everybody in them: shapes, pictures and shadows are on the card when it starts. Where each thing had its stroke behind the title page, one from the middle does. The last is the one it begins with)
      const way = done ? [4, 0] : [6, 5, 4, 3, 2, 1, 0]; hold(true); try { for (const [k, i] of way.entries()) { if (gone) break; flying((i / 8) * ARRIVAL_SECONDS, !i); step?.(0.6 + (0.4 * k) / way.length); await moment(); } } finally { hold(false); } mark("first pictures"); if (filmed && !gone) { await Promise.race([needed(), new Promise((ok) => setTimeout(ok, 25000))]); settle(); mark("all programs"); } if (gone) return; const { town, rest } = behind(), first = town(); /* (a film's first second isn't the time for four hundred strokes) */ if (filmed) await first.catch(() => 0); paving = first.then(rest).catch((e) => { if (!(e instanceof Unwanted)) console.warn("behind the flight", e); }).then(() => { paved = true; });
    },
    draw() {
      const tow = T.plane();
      if (!tow && plane) { plane.dispose(); plane = null; }
      // (in rooms and caves, too, the turn's limit is set anew with every step: the last one from the street, kept, made every turn in a room take a second and a half)
      { const by = T.outside() ? null : T.gait(), now = pictureTime(); if (by) { (mine = by).soft = 1; swing.set(by, frameSeconds(now - swung)); } swung = now; }
      boards.update();
      const cue = T.cocos();
      if (cocos && T.speaker() !== "st_polo") { cocos.dispose(); cocos = null; }
      if (!cue) cocos?.stop();
      underway(); beforePicture(); pause.turn(); drew = null; names(T.people(), T.player().position); const call = T.call(); hero.pose = call?.kind ?? finder.hands(T.finder()) ?? null; { const now = pictureTime(); const gone = frameSeconds(now - rang); phone.tick(gone, call); lips.tick(gone, hero); rang = now; rooms.ring = call ? (c, f, free) => phone.shoot(c, call, f, size, free) : null; } const gift = T.gift(); gifts.before(gift, !hero.over && !T.pool() && !T.bay().ride && !T.cave()); feet.out = feet.life = false; const air = T.flight(); filming(air !== null); if (air !== null) return flying(air); const cave = T.cave(); if (cave) { bather.idle(); const ok = below(cave); if (ok) drew = grotto!.cam; else last = 0; return ok; } if (grotto?.inside) { grotto.leave(); stage.group.add(hero.root); hero.ground = street; last = 0; }
      const game = T.game(); if (game) { rooms.call(game.id); if (game.now) { entered = true; bather.dressed(); const ok = playing(game); if (ok) drew = rooms.cam; else last = 0; return ok; } } const place = T.place(); if (place) { entered = true; bather.dressed(); rooms.gait = T.gait(); const ok = indoors(place); if (ok) { drew = rooms.cam; feet.life = true; } else last = 0; return ok; } if (entered || rooms.inside) { entered = false; rooms.leave(); stage.group.add(hero.root); hero.ground = street; last = 0; }
      const tour = T.outside() ? T.tour() : null; if (tour && !called) callShore(); if (tour?.bay) { const ok = drawTour(tour); if (ok && shore) drew = cam; return ok; } life?.rest();
      const lesson = T.outside() ? T.surf() : null; if (lesson?.active) { bather.dressed(); const ok = drawLesson(lesson); if (ok) drew = cam; return ok; } surfPace.hurry = false; if (surf?.on) { lookOver(false); surf.show(false); if (sea) sea.visible = true; last = 0; }
      if (!asked && SURF_SPOT && T.outside()) { T.player().getWorldPosition(v); if (Math.hypot(v.x - SURF_SPOT.start.x, v.z - SURF_SPOT.start.z) < (moving() ? 26 : 45)) callSurf(); }
      if (!T.outside()) { last = 0; return false; }
      // A rally needs both the ball and the players to pass it to.
      if (T.pool() && !pool?.ready) { callPool(); last = 0; return waiting("hotel"); }
      const me = T.player(); me.getWorldPosition(v); const lift = drive.lift; if (lift.on) { lift.stand(v, cam); } if (!askedGrotto && Math.hypot(v.x - MOUTHS.x, v.z - MOUTHS.z) < (pc && !moving() ? 46 : 22) && !(import.meta.env.DEV && (window as unknown as { __noGrotto?: boolean }).__noGrotto)) callGrotto(); /* (a phone fetches it when one is as near as the water: it has the cenote itself to hold by then) */ if (!askedPool && v.x > -113 && Math.hypot(v.x + 106, v.z + 30) < (moving() ? 26 : 60)) callPool(); outing.near(v.x, v.z); const west = outing.is(v.x, v.z); if (west === null) { last = 0; if (!westward) { westward = true; T.away?.(outing.call().finally(() => { westward = false; })); } return false; } /* (west of the town by a jump from the list: pictures of the town until it has come, as after a lost card) */ const far = drive.on || lift.on ? 60 : 0; /* (out of town by car: as far as the desert road begins) */ if (!called && v.z < -12 && v.x > AREA[0] && v.x < AREA[1] && !shoreLater()) callShore(); /* (asked for before anything else: whoever is out in a boat before it has come gets this look back as soon as it is there) */ if ((v.x < AREA[0] - far && !west) || v.x > AREA[1] + far || v.z < (shore ? -152 : AREA[2] - (west ? 6 : 0)) || v.z > AREA[3] + far) { last = 0; return !shore && !west && v.z > -152 && v.z < AREA[2] && v.x > AREA[0] && v.x < AREA[1] && waiting("the-pier"); } if (!called && v.z < -12 && !shoreLater()) callShore(); surfPace.soon = v.z < -64 || (askedPool && Math.hypot(v.x + 106, v.z + 30) < 20) || (v.x < -112 && Math.hypot(v.x + 136, v.z + 6) < 16); if ((v.z < -24 || askedPool || v.x < -100) && (!moving() || surfPace.soon)) bather.call(); const bay = T.bay(); if (bay.ride?.kind === "boat" && !shore) { callShore(); last = 0; return waiting("the-pier"); } feet.out = feet.life = true;
      const now = pictureTime(), fresh = !last || v.distanceTo(was) > 4, dt = fresh ? 1 / 60 : frameSeconds(now - last); last = now; if (now - hinted > 250) { hinted = now; rooms.hint(v.x, v.z, drive.on || lift.on ? null : speed, T.bound?.() ?? null); } if (last - tidied > 2000) { tidied = last; tidy(v.x, v.z); } const rig = T.rig(); drawnSize(r, size); const aspect = size.x / size.y; n++;
      // somebody else in the street one talks to: both turn to each other, and the camera goes over the learner's shoulder, as with Don Rigo
      if (folk) extras.update(dt, folk, T.people(), v.x, v.z, (id) => id === "vinnie" || POOL.has(id) || neighbours.shows(id) || (!!T.loteria() && (id === "beto" || id === "tona")));
      const sp = drive.on || T.talking() || rig.mode !== "talk" ? null : T.speaker(), other = sp && sp !== "vinnie" ? T.people().find((a) => a.id === sp) : undefined; let there = false, back: number | null = null; /* (who sits with their back to the learner is seen from before, the learner behind them) */
      if (other) { other.ch.root.getWorldPosition(mix); const one = folk?.people.find((p) => !p.s.way && Math.hypot(p.x - mix.x, p.z - mix.z) < 0.9); if (one && Math.hypot(v.x - one.x, v.z - one.z) < 6) { there = true; aim.set(one.x, one.root.position.y + one.f.eye * one.size, one.z); if (one.s.seat !== undefined) { one.bones[5].getWorldPosition(aim); aim.y += 0.075 * one.size; } one.heed = { voice: (other.ch.talking ?? 0) > 0 ? 1 : 0 }; if (host && host.one !== one) host.one.heed = null; if (host?.one !== one) host = { one, rot: one.rot, move: one.s.move }; if (one.s.seat === undefined) { one.rot = other.ch.root.rotation.y; one.s.move = (other.ch.talking ?? 0) > 0 ? "talkA" : host.move === "drink" ? "shift" : host.move; } else back = Math.cos(turnTo(one.rot, Math.atan2(v.x - one.x, v.z - one.z))) < 0.1 ? one.rot : null; } else if (neighbours.eyes(other.id, aim)) there = true; else if (!one && Math.hypot(v.x - mix.x, v.z - mix.z) < 8) { there = true; aim.set(mix.x, mix.y + ((other.ch as { height?: number }).height ?? 1.6) * 0.87 + streetY(mix.x, mix.z), mix.z); } /* (somebody with a scene of their own: the children in the pool) */ } else if (T.talking()) aim.copy(his);
      strangers?.update(T.strangers(), v); const pal = T.friend(); if (pal && !friend) friend = new Friend({ renderer: r, tier, group: stage.group, hero, field: stage.field, floor: streetY, free: (a, b) => solid.free(a, b) }); if (pal?.talks && friend?.here) { there = true; aim.copy(friend.eyes); }
      if (host && !there) { const o = host.one; o.heed = null; o.s.move = host.move; const d = turnTo(o.rot, host.rot); o.rot += d * (1 - Math.exp(-3 * dt)); if (Math.abs(d) < 0.01) { o.rot = host.rot; host = null; } }
      // the learner: as the game moves them, in the new figure
      const go = fresh ? 0 : Math.hypot(v.x - was.x, v.z - was.z) / Math.max(dt, 1e-3); was.copy(v); const by = lift.on ? null : T.gait(); if (by) { (mine = by).soft = 1; swing.set(by, dt); } const up = lift.on || riding0() ? null : feet.hop.rise; speed = up ? rising(up).v : pace.now(dt, go, riding0() ? null : by, hero, feet.stopped); bow += ((there ? 1 : 0) - bow) * (1 - Math.exp(-dt * 5)); const theirs = lift.on || riding0() || !feet.here(v.x, v.z), f = lift.on ? lift.face : (theirs ? me.rotation.y : course.now(dt, v.x, v.z, me.rotation.y, fresh, up ? up.dir : null)) + (bow > 0.01 ? turnTo(me.rotation.y, Math.atan2(aim.x - v.x, aim.z - v.z)) * bow : 0); turn += (turnTo(face, f) / Math.max(dt, 1e-3) - turn) * (1 - Math.exp(-dt * 12)); face = f; mix.copy(v); const stood = feet.stand(dt, v.x, v.z, f, fresh); v.y = stood.y; stoodAt = stood.air ? stood.floor : stood.y; outing.light(stage.field, v.x); hero.root.userData.floor = stood.floor; drive.begin(dt, cam, size.y, v, shore?.on ? shore.water : null); const riding = drive.on || drive.aboard; if (riding) shore?.pass(dt, v, drive.churn); else { drive.stand(); hero.air = stood.air; const M = hero.move; M.rise = up; M.wall = theirs || up ? null : feet.beside(v.x, v.z, v.y); M.front = null; if (feet.stopped && !theirs) { q1.set(v.x, v.y + 1.3, v.z); q2.set(v.x + Math.sin(f) * 0.75, v.y + 1.3, v.z + Math.cos(f) * 0.75); M.front = solid.face?.(q1, q2) ?? null; } /* (only where there really is a wall, and at its face) */ stage.brush.aside(v, dt); } const inPool = !riding && feet.pool(v.x, v.z), ceno0 = west && !riding ? outing.depth(v.x, v.z) : null, ceno = ceno0 !== null && stood.air ? CENOTE.y - v.y : ceno0, bath: Moment = { at: v, water: { depth: inPool ? POOL_TOP - v.y : ceno !== null ? ceno : west ? 0 : shore?.on && !riding && !bay.ride ? shore.water.at(v.x, v.z).y - (stood.air ? v.y : stood.floor) : 0, surf: inPool ? POOL_TOP : ceno !== null ? CENOTE.y : (shore?.water.at(v.x, v.z).y ?? 0), swim: riding || bay.ride ? 0 : bay.swim, dive: bay.dive, bare: ceno !== null }, air: !!stood.air, floor: inPool ? v.y : stood.floor, fresh, speed, busy: T.talking() || there || rig.mode !== "follow" || !!gift, riding: riding || !!bay.ride, lawn: stage.lawn, free: solid.free }; bather.step(dt, bath, cam); if (bath.water.depth > 1.3 && !bay.swim && !stood.air && !bay.ride && ceno === null && !inPool) v.y += bath.water.depth - 1.3; /* (just off the boat: at the surface, not down on the bed) */ const wet = !riding && !inPool && (shore?.move(dt, bay, mix, stood.air ? v.y : stood.floor, f, speed, turn, fresh, cam, size.y) ?? false); if (riding) drive.seat(dt, cam, size.y); else if (!wet) { hero.root.position.copy(v); hero.root.rotation.y = f; } fleet.update(bay.rides, v, shore?.on ? shore.water : null, stage.time.value); hero.root.visible = riding || lift.on || me.visible;
      if (!riding && !wet && !by) visitorSeat(hero, me);
      // Game puts them at the middle of the plank. The sitting pose places the hips 40 cm behind the feet.
      if (!riding && T.bench?.()) {
        hero.pose = "sit"; hero.seat = 0.457; hero.air = null; hero.move.wall = hero.move.front = null;
        hero.root.position.set(v.x, streetY(v.x, v.z), v.z + 0.4); hero.root.rotation.y = 0;
      }
      const round = T.loteria(); if (round || (!askedLot && EDITION.id === "es" && Math.hypot(v.x - 22.8, v.z + 27.6) < 14)) callLot(); /* (Maple Harbor's square has a farmers' market there: no picture cards) */ if (round && lot) lot.seat(hero, round, dt); else if (lot?.on) lot.leave(hero); const play = T.pool(), inCenote = !!west && !riding && outing.bathe(hero, dt, mix, f, { v: speed, turn, swim: bay.swim, dive: bay.dive }, cam, size.y), swims = (inPool && !!pool?.learner(dt, v, f, speed, turn, bay, play, cam, size.y, fresh)) || inCenote; if (!inPool) pool?.leave();
      const chat = T.talking() || there || (lift.on && !riding), voice = (T.talking() ? T.rigo() : other?.ch ?? (pal?.talks ? pal.ch : undefined)) as { talking?: number; mouthOpen?: number } | undefined, near = Math.hypot(v.x - HOME.x, v.z - HOME.z), close = Math.hypot(v.x - aim.x, v.z - aim.z); if (!riding) { hero.chat = chat; hero.look = lift.on ? lift.eyes : chat ? aim : call?.kind === "call" ? phone.past : near < 3 ? his : play && pool?.on ? pool.toy : null; const M = hero.move; M.open = true; M.glance = attention.update(dt, v, hero.height * 0.93, f, speed, !hero.look && !call && !wet && !swims && !hero.pose && !finder.in, () => around(v), (a, b) => solid.free(a, b)); if (!chat) M.mood.greet = attention.nod; } if (!riding && close < 4) { if (chat) acts.update(dt, hero, shots, eyes, aim, null, () => null); else if (talk > 0.02) acts.stop(hero); } acts.light(dt, hero, stage.field, 0); if (!wet && !riding && !swims) hero.update(dt, speed, turn, cam, size.y); bather.after(bath); eyes.copy(hero.head).setY(hero.head.y + 0.055); talk += ((chat ? 1 : 0) - talk) * (1 - Math.exp(-dt * 3)); if (chat) t += dt; else { t = 0; if (talk < 0.05) shot = null; if (shots.end()) talk = 0; }
      // Hold the last shot while the coconut warms, then cut straight to the hand. A pan spends half the close-up looking out to sea.
      const handoff = gift?.close && (gift.kind as string) === "cold_coconut", hold = handoff && !gifts.ready ? cam.clone() : null;
      if (handoff) talk = 0;
      // the camera: over the shoulder while walking (it turns by itself, play.ts; the game's own then gets the same turn, for the keys go by what one sees); for a talk with Don
      // Rigo over your shoulder at him; else where the game has put it
      if (lift.on) { SEE.a.value.w = 0; drive.shot(dt, cam, rig, size, solid.free, fresh); } else if (wet) { SEE.a.value.w = 0; cam.near = 0.08; cam.far = 1200; shore!.film(dt, cam, follow, rig, LEAN, aspect, (a, b) => stage.view?.free(a, b) ?? 1, f, fresh); } else if (inCenote) { SEE.a.value.w = 0; cam.near = 0.08; cam.far = 1200; follow.yaw = rig.yaw; follow.snap(); outing.film(dt, cam, rig, aspect, (a, b) => outing.free(a, b), fresh); } else if (riding && rig.mode === "follow") drive.shot(dt, cam, rig, size, solid.free, fresh); else if (rig.mode === "follow") { if (rode && drive.chase.ready) rig.yaw = drive.chase.heading; follow.by(rig, fresh || T.still()); if (rode && !fresh) follow.freest(v, hero.height, (a, b) => Math.min(solid.free(a, b), drive.clear(a, b)), aspect < 0.9); follow.pitch = Math.max(-0.35, Math.min(0.95, (aspect < 0.9 ? REST_TALL : REST) + (rig.pitch - LEAN) * 0.9)); follow.far = Math.max(WHEEL[0], Math.min(WHEEL[1], (rig.dist / FOLLOW.dist) ** 0.8)); if (fresh || rode) follow.snap(); follow.update(dt, cam, v, hero.height, f, rig.summit && outing.high > 0.05 ? 0 : speed, aspect, (a, b) => Math.min(solid.free(a, b), drive.clear(a, b), outing.free(a, b)), hero.phase, solid.aside); rig.yaw = follow.yaw; cam.near = Math.max(0.08, follow.clip * (1 - Math.min(1, talk * 1.6))); if (outing.west && !riding) { if (outing.top(dt, cam, v, rig.summit, !!rig.manualFollow)) SEE.a.value.w = 0; } finder.update(dt, cam, eyes, { yaw: follow.yaw, pitch: follow.pitch }, speed, T.finder(), fresh); if (finder.in) { hero.root.visible = false; cam.near = 0.08; SEE.a.value.w = 0; /* (nobody stands between their own eyes and the thing: whoever is in the picture stays whole) */ } } else { cam.copy(T.camera(), false); cam.near = 0.08; cam.far = 1200; cam.position.y += streetY(v.x, v.z); SEE.a.value.w = 0; if (round && lot) lot.film(cam, round); if (gift?.close && gifts.at(mix)) { /* (what one has just bought, from near) */ cam.position.set(mix.x + 0.62 * Math.cos(f) + 0.92 * Math.sin(f), mix.y + 0.34, mix.z - 0.62 * Math.sin(f) + 0.92 * Math.cos(f)); cam.lookAt(mix); } }
      if (talk > 0.01 && close < 8) { mix.copy(cam.position); q0.copy(cam.quaternion); const fov = cam.fov, L = (lowTalk() ?? T.free()), w = L?.width ?? size.x, h = L?.height ?? size.y, b = L?.picture ?? { x0: 0, x1: w, y0: 0, y1: h }, tall = (b.y1 - b.y0) / h; const wide = (b.x1 - b.x0) / (b.y1 - b.y0); if (chat && shot !== (sp ?? "")) { shot = sp ?? ""; /* (a post or a trunk between them: over the other shoulder) */ const way = (q: boolean) => { talkShot(cam, eyes, aim, false, 0, wide, q); const V = stage.view; return V ? V.free(aim, cam.position) - (V.between(cam.position, aim) ? 0.5 : 0) : 1; }, right = way(false); left = right < 0.95 && way(true) > right + 0.1; } if (!chat) shots.hold(cam); else if (back !== null) { acrossShot(cam, aim, eyes, back, t, wide); shots.remember(cam); shots.sharp.copy(aim); shots.open = 1; } else if (!shots.shot(cam, eyes, aim, voice, dt, wide, open)) { talkShot(cam, eyes, aim, false, t, wide, left); shots.remember(cam); } if (chat) shots.frame(cam, tall); /* (closer where the picture is small) */ cam.position.lerp(mix, 1 - talk); cam.quaternion.slerp(q0, 1 - talk); cam.fov += (fov - cam.fov) * (1 - talk); shots.offset(off, w, h, b, dt); cam.setViewOffset(w, h, off[0] * talk, off[1] * talk, w, h); } else { off[0] = off[1] = 0; if (cam.view && !drive.talks && !round) cam.clearViewOffset(); }
      if (!chat && !call && !riding && !wet && boards.focus(cam, speed, dt, fresh)) hero.root.visible = false;
      if (hold) cam.copy(hold, false);
      else if (handoff && gift.straw && aspect < 1) {
        // The next task can open over the upper half of the phone. Keep the straw beside it.
        const card = document.querySelector(".objective-card:not(.collapsed)");
        if (card && card.getBoundingClientRect().bottom > innerHeight * 0.38) cam.setViewOffset(size.x, size.y, -0.18 * size.x, 0, size.x, size.y);
      }
      if (!cocos && sp === "st_polo" && host?.one.s.who === sp) cocos = new Cocos(host.one, tier);
      if (cue && cocos?.show(cue)) { cocos.frame(cam, size, T.free()); shots.open = 0; }
      const ring = call ? phone.shoot(cam, call, f, size, (a, b) => solid.free(a, b)) : null; if (ring) SEE.a.value.w = 0;
      if (inPool && swims && rig.mode === "follow") { bather.poolside(dt, cam, rig.yaw, rig.pitch, POOL_TOP, 0.152, aspect, (a, b) => stage.view?.free(a, b) ?? 1); follow.snap(); } else bather.dryside(); bather.film(cam, aspect); rode = riding; drive.end(dt, cam, v, fresh); cam.aspect = aspect; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); if (!riding) shore?.frame(dt, cam, size.y, v, bay.dive);
      // his voice: the same loudness and vowels that move the old figure's mouth
      const guest = drive.voice, him = (guest ?? T.rigo()) as { talking?: number; mouthOpen?: number; vowel?: (() => number | null) | null; root?: THREE.Object3D } | undefined, says = (him?.talking ?? 0) > 0, o = him?.mouthOpen ?? 0, q = him?.vowel?.() ?? 0.4; live.open[0] = o * 0.95; live.loud[0] = o; live.round[0] = o * q * 0.8; live.wide[0] = o * (1 - q) * 0.7; { const line = guest ? null : tells.read(dt, undefined, "vinnie"); /* (in a talk: the words of his line along his voice) */ if (line) rigo.say(line, tells.clock); else rigo.say(says ? live : null, () => 0); } if (!guest) { if (him?.root) { rigo.root.position.copy(HOME); const rest = Math.abs(him.root.rotation.y + Math.PI / 2) < 0.03; if (Math.hypot(v.x - HOME.x, v.z - HOME.z) > 48) greets = false; const d = turnTo(rigo.root.rotation.y, rest && greets && !T.talking() ? GREETS : him.root.rotation.y), most = dt * 3.2; rigo.root.rotation.y += Math.min(most, Math.max(-most, d)); } rigo.look = eyes; }
      const tone = r.toneMapping, ev = r.toneMappingExposure, target = r.getRenderTarget(), type = r.shadowMap.type, on = r.shadowMap.enabled; r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = 1.2 * stage.adapt(dt, v.x, v.z, inPool ? 2.4 /* (the light over the ground knows nothing of the basin) */ : outing.bright(v.x, v.z)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
      const guide = T.guide(), low = guide.position.y; guide.position.y = low + 0.16 - 0.1 * Math.min(1, Math.max(0, (-111 - v.x) / 6)); // (over this town's pavements, which are higher; the meadow west of it lies about as the game has it)
      try {
        if (tow) {
          if (Plane) (plane ??= new Plane(stage, tow)).update(tow, dt, cam);
          else callPlane();
        }
        windClouds(stage.time.value); if (round && lot) lot.update(dt, round, cam, size.y, folk); friend?.update(dt, pal, cam, size.y, eyes); const pass = drive.on || lift.on ? "car" : going.v > 3 ? "run" : null; stage.peeks.quick = pass !== null; if (folk) neighbours.update(dt, folk, T.people(), cam, size.y, eyes, there && other ? other.id : null, 0, pass); if (!folk) { /* (as long as the townspeople, who do this for everybody, are on their way: the dark under the learner's own shoes, or they would float) */ early ??= new Soles(1, pc ? 0.82 : 0.48, 2); if (!early.mesh.parent) stage.group.add(early.mesh); early.begin(); const y0 = (hero.root.userData.floor as number | undefined) ?? hero.root.position.y; if (!riding && hero.root.visible) early.put(shoesOf(hero.root), y0, (x, z) => { const h = solid.height(x, z); return Math.abs(h - y0) < 0.3 ? h : y0; }); early.end(); } folk?.update(dt, cam, v, riding ? guest || lift.on ? [] : [rigo.root] : [hero.root, rigo.root, ...(friend?.roots ?? []), ...neighbours.roots], chat && !riding ? aim : null); stage.update(dt, cam, v, drive.ahead); outing.update(dt, cam, v); drive.after(dt); bird.update(dt, eyes); pool?.update(dt, cam, size.y, eyes, T.people() as { id: string; ch: PoolBody }[], T.speaker()); if (guest) { if (rigo.root.visible) rigo.shadow(r); } else rigo.root.visible = !folk || Math.hypot(HOME.x - cam.position.x, HOME.z - cam.position.z) < AFAR[tier]; if (reel) {
          const his_ = T.talking() && !riding && !guest && !drive.talks && close < 8; if (near < 14) reel.near("vinnie", rigo.root, world, cam);
          // (and whoever else stands about in the street: whose clips are there already, whose come next)
          const figure = (id: string, at: THREE.Vector3) => { const k = neighbours.figure(id); if (k) return k; const o = folk?.people.find((q) => !q.s.way && Math.hypot(q.x - at.x, q.z - at.z) < 0.9); return o ? { root: o.root as THREE.Object3D, lap: o.s.seat !== undefined ? o.root.position.y + o.s.seat + 0.12 : undefined, arms: [o.bones[8], o.bones[16]] } : null; };
          if (n % 12 === 0) for (const a of T.people()) if (a.id !== "vinnie" && reel.has(a.id)) { a.ch.root.getWorldPosition(mix); const d = Math.hypot(mix.x - v.x, mix.z - v.z); reel.near(a.id, d < 5 && a.ch.root.visible ? figure(a.id, mix)?.root : undefined, world, cam, a.ch.root.visible ? Math.max(0.01, d) : 99); }
          const her = !his_ && there && other && !riding && !guest && !drive.talks && close < 8 && reel.has(other.id) ? figure(other.id, aim) : null, whom = his_ ? { id: "vinnie", root: rigo.root, eyes: aim } : her && other ? { id: other.id, ...her, eyes: aim } : null; reel.stand(dt, whom?.id ?? null, mix.copy(aim)); reel.update(dt, cam, world, whom, shots);
        } if (rigo.root.visible && !guest) { rigo.update(dt, cam, size.y); if (!shaded || (near < (pc ? 14 : 7) && (pc || n % 3 === 0))) { shaded = true; rigo.shadow(r); } }
        if (plane) plane.shadow.walker(r, hero); else castWalker(r, hero); { const d = cam.position.distanceTo(hero.head); if ((inHead = !riding && !lift.on && !ring && (rig.mode === "follow" || talk > 0.01) && (d < (inHead ? 0.42 : 0.38) || ((!chat || shots.kind === "eyes") && d < (inHead ? 0.6 : 0.45))))) hero.root.visible = false; } /* (when a talk starts or ends the camera may pass through the learner's head: nobody sees that from inside. Their shadow stays) */
        drive.before(cam); only.on(); const marks = drive.marks.begin(dt, r.toneMappingExposure, chat || drive.talks ? null : guide, cam, size.y / (r.getPixelRatio() * PACE.scale)); withGuide(guide, cam.position, v, () => { if (film) { film.size(size.x, size.y); film.focus = drive.talks ? drive.focus : talk > 0.05 && close < 8 ? cam.position.distanceTo(shots.sharp) - 0.06 : round && lot ? lot.focus : 0; film.aperture = drive.talks ? drive.aperture : round && lot ? lot.aperture : 0.0105 * talk * shots.open; if (ring && !drive.talks) { film.focus = ring.focus; film.aperture = ring.aperture; } film.extra = marks; film.render(world, cam, target); } else { /* (in a talk the learner before the lens is out of focus: soft.ts) */ const F = talk > 0.05 && close < 8 && !target && !drive.talks && !riding ? cam.position.distanceTo(shots.sharp) - 0.06 : 0, soft = F && (lens ??= new Soft(r)).apart(hero.root, world, cam, size, Soft.circle(hero.head, cam, F, 0.0105 * talk * shots.open)); r.setRenderTarget(target); r.render(world, cam); if (soft) lens!.over(); if (marks) { const ac = r.autoClear; r.autoClear = false; r.render(marks, cam); r.autoClear = ac; } } }, r.toneMappingExposure);
      } finally { only.off(); drive.drawn(); drive.marks.end(); guide.position.y = low; r.toneMapping = tone; r.toneMappingExposure = ev; r.shadowMap.enabled = on; r.shadowMap.type = type; r.setRenderTarget(target); }
      drew = cam; return true;
    },
    dispose() { if (gone) return; gone = true; const ownsShared = !shared || shared.handedOff; restoreSpots(); unwatch?.(); neighbours.dispose(); early?.dispose(); if (ownsShared) { film?.dispose(); tight.dispose(); const tools = window as unknown as { __tight?: Squeezer }; if (tools.__tight === tight) delete tools.__tight; } surfPace.hurry = false;
      plane?.dispose();
      boards.dispose();
      cocos?.dispose();
      if (ownsShared) pause.dispose(); lens?.dispose(); if (ownsShared) row?.dispose(); heard.dispose(); only.end(); if (mine) { mine.soft = 0; swing.free(mine); } if (ownsShared) rooms.dispose(); reel?.dispose(); grotto?.dispose(); surf?.dispose(); lot?.dispose(); pool?.dispose(); friend?.dispose(); strangers?.dispose(); if (ownsShared) { gifts.dispose(); phone.dispose(); } if (shore) shore.dispose(); else if (ownsShared) wet.dispose(); bather.dispose(); outing.dispose(); SEE.a.value.w = 0; WALKER.on.value = 0; drive.dispose(); life?.dispose(); about.dispose(); if (ownsShared) hero.dispose(); rigo.dispose(); stage.dispose(); },
  }; const drawIt = own.draw, heard = hearing({ T, stage, hero, drive, rooms, feet, phone: !pc, grotto: () => !!grotto?.inside, away: () => !!surf?.on, under: () => !!shore?.below, eye: () => drew ?? cam }); /* (between two pictures a finished picture is made smaller, a phone has little room) */ const tight = shared?.tight ?? (ahead?.pack && !ahead.pack.over ? ahead.pack : new Squeezer(r, pc ? 4096 : 2048)); (window as unknown as { __tight?: Squeezer }).__tight = tight; /* (tools/real/machine.mjs) */ let before = 0, rested = 0, packs = 0, slow = false, well = false; own.draw = () => { if (gone || r.domElement.width < 2 || r.domElement.height < 2) return false; if (well && ++packs % (tight.fast ? 1 : 3) === 0 && tight.tick() && slow) for (let i = 1; i < 16; i++) setTimeout(() => { if (!gone) tight.tick(); }, i * 9); /* (where a picture takes long, several steps between two. Before the drawing, not after it: some of its steps ask the graphics process something and wait for the answer, which comes at once as long as no new picture has been handed over) */ let ok = false; drawing(r); try { ok = count(drawIt()); } finally { drawing(null); } heard.after(ok); if (++rested % 20 === 0) { restBones(world); if (rooms.room) restBones(rooms.room.scene); } if (steps) { steps.frame(pictureTime(), ok && T.flight() === null && !T.talking() && !T.speaker(), tight.busy, PICTURE.page, PICTURE.wait, working()); row?.look(); } if (ok) { const now = performance.now(); slow = now - before > 200; trickle(now - before); before = now; } well = ok; return ok; };
  /* (behind the waiting pictures and the flight's film, and in a tab nobody looks at, nothing is drawn: then as fast as it can. Beside the game only small steps, on a strong card too: a large one, ten milliseconds of the card's, made the picture beside it late, up to nine a second for as long as there was something left to do, above all while one ran and new things came) */ tight.rush(() => performance.now() - before > 250);
  return own;
}
