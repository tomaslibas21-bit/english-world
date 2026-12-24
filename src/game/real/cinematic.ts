// The "cinematic" world style in the game itself (Settings → "Pasaulio stilius", in trial builds only; off unless
// chosen): the whole town is drawn in the realistic look, with you as a man or a woman seen from behind, Don Rigo at his
// stand and the townspeople about; and so are the rooms that are ready (rooms/index.ts, rooms/inside.ts). In the other rooms, in
// rides and games, and in every other style, nothing changes: this only takes over the drawing of a frame, never the
// game's own state.
import * as THREE from "three";
import { makeColibri, makeSeabirds } from "./air";
import { AFAR, Folk, type Spot } from "./folk";
import { THRIFT, asleep, slimMorphs, thinMorphs } from "./thrift";
import { withGuide } from "./guide";
import { heroFiles, makeHero } from "./hero";
import { SEE, WALKER } from "./materials";
import type { Speech } from "./person";
import type { Surf } from "../surf/Surf";
import type { SurfScene } from "./surf/scene";
import { Fleet, type Bay, type Shore } from "./sea/shore";
import { SURF_SPOT } from "../world/surf";
import { Feet, street as streetY } from "./feet";
import type { Gait, Hop } from "../movement";
import type { NavGrid } from "../nav";
import { Follow, Pace, castWalker, talkShot, turnTo, windClouds } from "./play";
import { makeRigo } from "./rigo";
import { dress, lowTalk } from "./ui/look";
import { Film, createStage } from "./stage";
import { groundY } from "./town/ground";
import { townsfolk } from "./town/people";
import { Inside, type Actor } from "./rooms/inside";
import type { PoolBody, PoolScene } from "./pool/scene";
import { expectTalkers } from "./rooms/talkers";
import type { CaveSource, Show } from "./grotto/show";
import { townGround } from "./town/solid";
import { Drive, parkedCars } from "./drive";
import { solidPicture } from "./light";
import { ARRIVAL_SECONDS, arrivalAt } from "./arrival";
import { breath, warm } from "./rooms/room";
import type { DriveSource } from "./drive/game";
import type { Play } from "./games/types";
import { hearing } from "./sound/hearing";

/** What the drawing needs to know of the game. */
export interface TownView { renderer: THREE.WebGLRenderer; camera(): THREE.PerspectiveCamera; player(): THREE.Object3D; /** the game's own drawn places */ old(): THREE.Object3D[]; outside(): boolean; /** the room the learner walks about in, if any */ place(): string | null; /** the small game that is offered or being played (games/) */ game(): Play | null; /** who else is there, and who of them the learner is talking to */ people(): Actor[]; speaker(): string | null; /** a room of ours is drawn now: the camera follows there too */ follow(): void; /** a room of ours has more furniture than the game's: it stands in the way there too (once a room) */ block(id: string, boxes: number[][]): void; /** the boats, and whether the learner is in or on the water */ bay(): Bay; /** the surf lesson's scene while one is on */ surf(): Surf | null; /** its cars, traffic and passers-by (drive/) */ drive(): DriveSource; /** the grotto, while the learner is down there */ cave(): CaveSource | null; /** how the learner holds themselves in the pool's ball game while they play it (pool/) */ pool(): PoolBody["poolPose"] | null; /** the first visit's flight over the town: its second, or null */ flight(): number | null; rigo(): object | undefined; talking(): boolean; /** the learner's figure */ woman: boolean; /** how they walk by the keys just now, if they do */ gait(): Gait | null; /** the camera's turn and lean, what it is doing, and whether a hand turns it */ rig(): { yaw: number; pitch: number; mode: string; manualFollow?: boolean }; /** the camera is not to turn by itself now */ still(): boolean; /** the game's guide lights: the way to the next task and the beam over it */ guide(): THREE.Object3D; /** the part of the picture a talk's panel leaves free */ free(): { width: number; height: number; picture: { x0: number; x1: number; y0: number; y1: number } } | null }
export interface Cinematic { draw(): boolean; dispose(): void; /** how long the first visit's flight takes here (s) */ arrival: number; /** whether this room has the realistic look */ room(id: string): boolean; /** gets it ready, behind the door's fade (`all`: with everybody in it, however long that takes) */ prepare(id: string, all?: boolean): Promise<boolean>; /** has everything the first pictures need on the graphics card, unseen: of the flight, if there is one, else round the learner */ rehearse(step?: (k: number) => void): Promise<void>; /** the camera of the picture on the screen, if this drew it (name tags, clicks) */ eye(): THREE.PerspectiveCamera | null; /** the walls, steps and floors to go by at `p` instead of the game's own (feet.ts), or null */ feet(p: THREE.Vector3): Feet | null; /** the learner's jump, as in life where this draws */ hop: Hop; /** the ways through this town, for the guide's trail */ roads(nav: NavGrid, doors: { x: number; z: number }[]): void }
/** The town as built (x from, x to, z from, z to), and where Don Rigo stands. */
const AREA = [-112, 182, -86, 95], HOME = new THREE.Vector3(124.5, 0.142, -1.4), LEAN = 0.62;
const BLOSSOMS: [number, number, number][] = [[126.02, 1.62, 4.2], [126.05, 2.25, 3.35], [126.1, 1.25, 4.75], [126.15, 2.5, 2.85], [126.35, 2.05, 5.0]];

export async function cinematic(T: TownView): Promise<Cinematic> {
  // (what the graphics chip has drawn for itself goes with its context: when that is lost the old look fills in, and the
  // town is built again once it is back)
  THRIFT.on = true; thinMorphs(); if (!import.meta.env.DEV) T.renderer.debug.checkShaderErrors = false; /* (asking after each one makes the page wait for it) */ const undress = dress(`${import.meta.env.BASE_URL}real/`, T.player()), feet = new Feet(); let live: Drawing | null = null, gone = false; live = await build(T, feet); const c = T.renderer.domElement, lost = () => { live?.dispose(); live = null; feet.ground = null; }, back = () => { void build(T, feet).then((b) => { if (gone || live) b.dispose(); else live = b; }, (e) => console.warn("cinematic style", e)); };
  c.addEventListener("webglcontextlost", lost); c.addEventListener("webglcontextrestored", back);
  return { arrival: ARRIVAL_SECONDS - 0.4, draw: () => { const ok = live?.draw() ?? false; if (ok) solidPicture(T.renderer); return ok; }, room: (id) => live?.room(id) ?? false, prepare: async (id, all) => (await live?.prepare(id, all)) ?? false, rehearse: async (step) => { await live?.rehearse(step); }, eye: () => live?.eye() ?? null, feet: (p) => (feet.here(p.x, p.z) ? feet : null), hop: feet.hop, roads: (nav, doors) => feet.roads(nav, doors), dispose() { gone = true; undress(); c.removeEventListener("webglcontextlost", lost); c.removeEventListener("webglcontextrestored", back); lost(); } };
}

type Drawing = Omit<Cinematic, "arrival" | "feet" | "hop" | "roads">;
async function build(T: TownView, feet: Feet): Promise<Drawing> {
  const r = T.renderer, pc = !matchMedia("(pointer: coarse)").matches, tier = pc ? "pc" : "phone", s = pc ? "" : "-s", at = `${import.meta.env.BASE_URL}real/`, who = T.woman ? "woman" : "man", world = new THREE.Scene();
  const first = T.flight() !== null ? "airport" : T.place(); if (first) expectTalkers(tier, first); /* (the first room's people take longest: begun beside the page while the town is built) */
  const stage = await createStage(r, world, tier, { clouds: `${at}clouds${s}.webp`, light: (z) => `${at}light-${z}${s}.webp`, field: `${at}field.webp`, cars: parkedCars() }), rigo = await makeRigo(r, tier, { shape: `${at}rigo.bin`, skin: `${at}skin${s}.webp`, relief: `${at}skin-h${s}.webp` });
  rigo.root.position.copy(HOME); rigo.root.rotation.y = -Math.PI / 2; const hero = await makeHero(r, tier, who, heroFiles(at, who), stage.field), birds = makeSeabirds(9, new THREE.Vector3(60, 0, -66), stage.time), bird = makeColibri(tier, BLOSSOMS); stage.group.add(rigo.root, hero.root, birds, bird.root); slimMorphs(rigo.root); slimMorphs(hero.root); rigo.root.updateMatrixWorld(true); const drive = new Drive(r, world, stage, hero, rigo, at, T.drive());
  const solid = townGround(() => [...feet.parked(), ...feet.cars()], () => feet.people(), () => stage.view), follow = new Follow(), cam = new THREE.PerspectiveCamera(50, 1, 0.08, 1200), film = pc ? new Film(r, 2, 2, 4) : null, size = new THREE.Vector2(), v = new THREE.Vector3(), was = new THREE.Vector3(1e6, 0, 0), eyes = new THREE.Vector3(), his = new THREE.Vector3(HOME.x - 0.06, 1.7, HOME.z), mix = new THREE.Vector3(), q0 = new THREE.Quaternion(), off = [0, 0], live: Speech = { rate: 0, n: 1, open: new Float32Array(1), wide: new Float32Array(1), round: new Float32Array(1), teeth: new Float32Array(1), loud: new Float32Array(1) };
  feet.ground = solid; feet.parked = () => stage.cars.list.filter((_, i) => i < stage.parked && !stage.cars.away(i)); feet.cars = () => stage.traffic.at; feet.people = () => [{ x: HOME.x, z: HOME.z, r: 0.3 }, ...stage.people.at.map((p) => ({ x: p.x, z: p.z, r: 0.28 }))];
  follow.round = true; hero.ground = (x, z) => (feet.pool(x, z) ? v.y : solid.height(x, z, v.y)); let folk: Folk | null = null, gone = false, last = 0, speed = 0, face = 0, turn = 0, talk = 0, t = 0, n = 0; const pace = new Pace(), riding0 = () => drive.on, aim = his.clone(); let bow = 0, host: { one: Folk["people"][number]; rot: number; move: Spot["move"] } | null = null; let mine: Gait | null = null;
  void Folk.load({ shapes: `${at}folk${s}.bin`, man: `${at}man-skin.webp`, woman: `${at}woman-skin.webp` }, tier, townsfolk(!pc, solid.resolve), stage.field, (x, z) => solid.height(x, z)).then((f) => { if (gone) { f.dispose(); return; } folk = f; stage.group.add(f.group); stage.moving.add(f.shade); stage.people.at = f.at; drive.folk(f); void import("./life/life").then((m) => { if (!gone) stage.life = m.makeLife({ renderer: r, tier, stage, at, field: stage.field, folk: () => folk, ground: (x, z) => solid.height(x, z) }); }, (e) => console.warn("small life", e)); }, (e) => console.warn("townspeople", e));
  // the surf lesson: its people and its sea come in once one is near the school's boards (or a lesson starts)
  let surf: SurfScene | null = null, asked = false; const sea = stage.group.getObjectByName("real-sea"), callSurf = () => { if (asked) return; asked = true; void import("./surf/scene").then((m) => m.makeSurfScene({ renderer: r, tier, group: stage.group, scene: world, field: stage.field, at, woman: T.woman, ground: groundY })).then((s) => { if (gone) s.dispose(); else surf = s; }, (e) => console.warn("surf lesson", e)); };
  /** A frame of the lesson: true when it was drawn. */
  const drawLesson = (L: Surf) => {
    callSurf(); if (!surf) return false; if (shore?.on) { shore.rest(); shore.show(false); } const now = performance.now(), fresh = !last || !surf.on, dt = fresh ? 1 / 60 : Math.min(0.1, (now - last) / 1000); last = now; r.getDrawingBufferSize(size); surf.show(true); hero.root.visible = false; if (sea) sea.visible = false; if (cam.view) cam.clearViewOffset(); SEE.a.value.w = 0;
    const tone = r.toneMapping, ev = r.toneMappingExposure, target = r.getRenderTarget(), type = r.shadowMap.type, on = r.shadowMap.enabled; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    try {
      surf.update(dt, L, cam, size.x / size.y, size.y); const g = T.camera().view; if (g?.enabled) cam.setViewOffset(g.fullWidth, g.fullHeight, g.offsetX, g.offsetY, g.width, g.height); else cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = 1.2 * stage.adapt(dt, surf.me.x, Math.max(-70, surf.me.z));
      windClouds(stage.time.value); eyes.copy(surf.me).setY(1.6); folk?.update(dt, cam, surf.me, []); stage.update(dt, cam, surf.me); rigo.root.visible = false; bird.update(dt, eyes); surf.shadows(); WALKER.on.value = 0;
      if (film) { film.size(size.x, size.y); film.focus = 0; film.aperture = 0; film.extra = null; film.render(world, cam, target); } else { r.setRenderTarget(target); r.render(world, cam); }
    } finally { r.toneMapping = tone; r.toneMappingExposure = ev; r.shadowMap.enabled = on; r.shadowMap.type = type; r.setRenderTarget(target); }
    was.set(1e6, 0, 0); return true;
  };
  // the bay: its boats are always there; the finer sea, swimming and the tiller come in once one is near the beach
  const fleet = new Fleet(tier, groundY); stage.group.add(fleet.boats.group); let shore: Shore | null = null, called = false; const callShore = () => { if (called) return; called = true; void import("./sea/shore").then((m) => { if (!gone) shore = new m.Shore({ renderer: r, scene: world, tier, group: stage.group, hero, fleet, sea: sea ?? null, field: stage.field, ground: groundY }); }, (e) => console.warn("the bay", e)); };
  // the hotel's pool: the three children with their ball, and the learner among them (pool/); fetched when one comes near
  let pool: PoolScene | null = null, askedPool = false; const callPool = () => { if (askedPool) return; askedPool = true; void import("./pool/scene").then((m) => { if (gone) return; const top = () => { let o = T.player(); while (o.parent) o = o.parent; return o; }; let own: { ball: THREE.Object3D | null; rings: THREE.Mesh | null } | null = null; pool = new m.PoolScene({ renderer: r, tier, group: stage.group, hero, field: stage.field, time: stage.time, shore: () => shore, things: () => (own ??= { ball: top().getObjectByName("hotel-pool-ball") ?? null, rings: (top().getObjectByName("hotel-pool-rings") as THREE.Mesh | undefined) ?? null }) }); }, (e) => { askedPool = false; console.warn("the pool", e); }); };
  const rooms = new Inside(r, tier, at, hero, stage.field, stage.time, (id, boxes) => T.block(id, boxes)), street = hero.ground; let drew: THREE.PerspectiveCamera | null = null;
  // the grotto under the cenote (grotto/): fetched when one comes near the cenote, drawn while one is down there
  let grotto: Show | null = null, askedGrotto = false; const callGrotto = () => { if (askedGrotto) return; askedGrotto = true; void import("./grotto/show").then(async (m) => { const s = new m.Show(r, tier, at, hero, stage.field); await s.prepare(0, 2); if (gone) s.dispose(); else grotto = s; }, (e) => { askedGrotto = false; console.warn("grotto", e); }); };
  const below = (src: CaveSource): boolean => {
    callGrotto(); if (!grotto) return false; const now = performance.now(), fresh = !last || !grotto.inside, dt = fresh ? 1 / 60 : Math.min(0.1, (now - last) / 1000); last = now; r.getDrawingBufferSize(size); n++; stage.time.value += dt; const who = T.speaker(), tone = r.toneMapping, ev = r.toneMappingExposure, target = r.getRenderTarget(); r.toneMapping = THREE.CustomToneMapping;
    try { return grotto.draw(src, T.player(), T.rig(), T.camera(), T.people(), who ? { id: who, free: (lowTalk() ?? T.free()) } : null, T.guide(), film, target, size, dt, fresh, LEAN); } finally { r.toneMapping = tone; r.toneMappingExposure = ev; r.setRenderTarget(target); }
  };
  /** The first visit's flight over the town (arrival.ts), `at` its second. */
  const flying = (at: number): boolean => {
    const now = performance.now(), fresh = !last, dt = fresh ? 1 / 60 : Math.min(0.1, (now - last) / 1000); last = now; n++; r.getDrawingBufferSize(size); arrivalAt(at, cam, v); cam.aspect = size.x / size.y; if (cam.aspect < 1) cam.fov = Math.min(74, cam.fov * 1.32); /* (held upright one sees less to the sides: a wider look) */ cam.near = 0.3; cam.far = 1200; if (cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); hero.root.visible = false; SEE.a.value.w = 0; WALKER.on.value = 0;
    const tone = r.toneMapping, ev = r.toneMappingExposure, target = r.getRenderTarget(), type = r.shadowMap.type, on = r.shadowMap.enabled; r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = 1.2 * stage.adapt(dt, v.x, Math.max(-60, v.z)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    try { windClouds(stage.time.value); folk?.update(dt, cam, v, [rigo.root]); fleet.update(T.bay().rides, v, null); stage.update(dt, cam, v); rigo.root.visible = Math.hypot(HOME.x - cam.position.x, HOME.z - cam.position.z) < AFAR[tier] * 2; if (rigo.root.visible) { rigo.update(dt, cam, size.y); if (!shaded) { shaded = true; rigo.shadow(r); } } if (film) { film.size(size.x, size.y); film.focus = 0; film.aperture = 0; film.extra = null; film.render(world, cam, target); } else { r.setRenderTarget(target); r.render(world, cam); } } finally { r.toneMapping = tone; r.toneMappingExposure = ev; r.shadowMap.enabled = on; r.shadowMap.type = type; r.setRenderTarget(target); }
    was.set(1e6, 0, 0); return true;
  };
  const dusk = new THREE.Color(); let shaded = false; // (whether Don Rigo has his own shade on the card: without it he isn't drawn at all)
  const night = () => { r.getClearColor(dusk); const a = r.getClearAlpha(); r.setClearColor(0x0b0907, 1); r.clear(); r.setClearColor(dusk, a); };
  /** a frame in a room of ours */
  const indoors = (id: string): boolean => {
    if (!rooms.has(id) || rooms.failed.has(id)) return false; if (rooms.room?.id !== id) { last = 0; void rooms.prepare(id); night(); return true; } // (dark until it is ready: never a moment of the drawn look)
     const now = performance.now(), fresh = !last || !rooms.inside, dt = fresh ? 1 / 60 : Math.min(0.1, (now - last) / 1000); last = now; T.follow(); r.getDrawingBufferSize(size); n++; stage.time.value += dt;
    const who = T.speaker(), tone = r.toneMapping, ev = r.toneMappingExposure, target = r.getRenderTarget(), type = r.shadowMap.type, on = r.shadowMap.enabled; r.toneMapping = THREE.CustomToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    try { return rooms.draw(id, T.player(), T.rig(), T.people(), who ? { id: who, free: (lowTalk() ?? T.free()) } : null, T.guide(), film, target, size, dt, fresh, LEAN); } finally { r.toneMapping = tone; r.toneMappingExposure = ev; r.shadowMap.enabled = on; r.shadowMap.type = type; r.setRenderTarget(target); }
  };
  // (the game's own town leaves the graphics card once this look has drawn for a while: it comes back by itself where it is still needed)
  let since = 0, slept = false, out = false; const count = (ok: boolean) => { const now = performance.now(), here = T.outside(); if (here !== out) { out = here; since = 0; slept = false; } if (!ok) { since = 0; slept = false; return ok; } since ||= now; if (!slept && now - since > 4000) { slept = true; for (const o of T.old()) asleep(o); } return ok; };
  /** a frame of a small game in a room of ours */
  const playing = (g: Play): boolean => {
    const id = rooms.stageOf(g.id); if (!rooms.has(id) || rooms.failed.has(id)) return false; if (rooms.room?.id !== id) { last = 0; void rooms.prepare(id); night(); return true; } const now = performance.now(), fresh = !last || !rooms.inside, dt = fresh ? 1 / 60 : Math.min(0.1, (now - last) / 1000); last = now; r.getDrawingBufferSize(size); n++; stage.time.value += dt;
    const tone = r.toneMapping, ev = r.toneMappingExposure, target = r.getRenderTarget(), type = r.shadowMap.type, on = r.shadowMap.enabled; r.toneMapping = THREE.CustomToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    try { return rooms.play(g, T.camera(), T.people(), film, target, size, dt, fresh); } finally { r.toneMapping = tone; r.toneMappingExposure = ev; r.shadowMap.enabled = on; r.shadowMap.type = type; r.setRenderTarget(target); }
  };
  const own: Drawing = {
    room: (id) => rooms.has(id), prepare: (id, all) => rooms.prepare(id, all), eye: () => drew,
    async rehearse(step) {
      await warm(r, pc, world, world, cam); step?.(0.5); if (gone || T.flight() === null) { for (let i = 0; i < 3 && !gone; i++) { await breath(); own.draw(); } step?.(1); return; }
      // (a few pictures along the way, unseen: shapes, pictures and shadows are on the card when it starts)
      for (let i = 0; i <= 8 && !gone; i++) { flying((i / 8) * ARRIVAL_SECONDS); step?.(0.5 + i / 16); await breath(); }
    },
    draw() {
      drew = null; feet.out = feet.life = false; const air = T.flight(); if (air !== null) return flying(air); const cave = T.cave(); if (cave) { const ok = below(cave); if (ok) drew = grotto!.cam; else last = 0; return ok; } if (grotto?.inside) { grotto.leave(); stage.group.add(hero.root); hero.ground = street; last = 0; }
      const game = T.game(); if (game) { rooms.call(game.id); if (game.now) { const ok = playing(game); if (ok) drew = rooms.cam; else last = 0; return ok; } } const place = T.place(); if (place) { rooms.gait = T.gait(); const ok = indoors(place); if (ok) { drew = rooms.cam; feet.life = true; } else last = 0; return ok; } if (rooms.inside) { rooms.leave(); stage.group.add(hero.root); hero.ground = street; last = 0; }
      const lesson = T.outside() ? T.surf() : null; if (lesson?.active) { const ok = drawLesson(lesson); if (ok) drew = cam; return ok; } if (surf?.on) { surf.show(false); if (sea) sea.visible = true; last = 0; }
      if (!asked && SURF_SPOT && T.outside()) { T.player().getWorldPosition(v); if (Math.hypot(v.x - SURF_SPOT.start.x, v.z - SURF_SPOT.start.z) < 45) callSurf(); }
      if (!T.outside()) { last = 0; return false; } const me = T.player(); me.getWorldPosition(v); if (!askedGrotto && Math.hypot(v.x + 136, v.z + 6) < 60) callGrotto(); if (!askedPool && Math.hypot(v.x + 106, v.z + 30) < 60) callPool(); const far = drive.on ? 60 : 0; /* (out of town by car: as far as the desert road begins) */ if (v.x < AREA[0] - far || v.x > AREA[1] + far || v.z < (shore?.on ? -152 : AREA[2]) || v.z > AREA[3] + far) { last = 0; return false; } if (!called && v.z < -12) callShore(); const bay = T.bay(); if (bay.ride?.kind === "boat" && !shore) { last = 0; return false; } feet.out = feet.life = true;
      const now = performance.now(), fresh = !last || v.distanceTo(was) > 4, dt = fresh ? 1 / 60 : Math.min(0.1, (now - last) / 1000); last = now; if (n % 20 === 0) rooms.hint(v.x, v.z); const rig = T.rig(); r.getDrawingBufferSize(size); const aspect = size.x / size.y; n++;
      // somebody else in the street one talks to: both turn to each other, and the camera goes over the learner's shoulder, as with Don Rigo
      const sp = drive.on || T.talking() || rig.mode !== "talk" ? null : T.speaker(), other = sp && sp !== "vinnie" ? T.people().find((a) => a.id === sp) : undefined; let there = false;
      if (other) { other.ch.root.getWorldPosition(mix); const one = folk?.people.find((p) => !p.s.way && Math.hypot(p.x - mix.x, p.z - mix.z) < 0.9); if (one && Math.hypot(v.x - one.x, v.z - one.z) < 6) { there = true; aim.set(one.x, one.root.position.y + (one.f.eye * one.size + (one.s.seat !== undefined ? -0.42 : 0)), one.z); if (host?.one !== one) host = { one, rot: one.rot, move: one.s.move }; if (one.s.seat === undefined) { one.rot = other.ch.root.rotation.y; one.s.move = (other.ch.talking ?? 0) > 0 ? "talkA" : host.move === "drink" ? "shift" : host.move; } } } else if (T.talking()) aim.copy(his);
      if (host && !there) { const o = host.one; o.s.move = host.move; const d = turnTo(o.rot, host.rot); o.rot += d * (1 - Math.exp(-0.05)); if (Math.abs(d) < 0.01) { o.rot = host.rot; host = null; } }
      // the learner: as the game moves them, in the new figure
      const go = fresh ? 0 : Math.hypot(v.x - was.x, v.z - was.z) / Math.max(dt, 1e-3); was.copy(v); const by = T.gait(); if (by) (mine = by).soft = 1; speed = pace.now(dt, go, riding0() ? null : by, hero); bow += ((there ? 1 : 0) - bow) * (1 - Math.exp(-dt * 5)); const f = me.rotation.y + (bow > 0.01 ? turnTo(me.rotation.y, Math.atan2(aim.x - v.x, aim.z - v.z)) * bow : 0); turn += (turnTo(face, f) / Math.max(dt, 1e-3) - turn) * (1 - Math.exp(-dt * 12)); face = f; mix.copy(v); const stood = feet.stand(dt, v.x, v.z, f, fresh); v.y = stood.y; hero.root.userData.floor = stood.floor; drive.begin(dt, cam, size.y, v, shore?.on ? shore.water : null); const riding = drive.on; if (riding) shore?.pass(dt, v, drive.churn); else { drive.stand(); hero.air = stood.air; stage.brush.aside(v, dt); } const inPool = !riding && feet.pool(v.x, v.z), wet = !riding && !inPool && (shore?.move(dt, bay, mix, stood.air ? v.y : stood.floor, f, speed, turn, fresh, cam, size.y) ?? false); if (riding) drive.seat(dt, cam, size.y); else if (!wet) { hero.root.position.copy(v); hero.root.rotation.y = f; } fleet.update(bay.rides, v, shore?.on ? shore.water : null); hero.root.visible = riding || me.visible; const play = T.pool(), swims = inPool && !!pool?.learner(dt, v, f, speed, turn, bay, play, cam, size.y, fresh); if (!inPool) pool?.leave();
      const chat = T.talking() || there, near = Math.hypot(v.x - HOME.x, v.z - HOME.z), close = Math.hypot(v.x - aim.x, v.z - aim.z); if (!riding) { hero.chat = chat; hero.look = chat ? aim : near < 3 ? his : play && pool?.on ? pool.toy : null; } if (!wet && !riding && !swims) hero.update(dt, speed, turn, cam, size.y); eyes.copy(hero.head).setY(hero.head.y + 0.055); talk += ((chat ? 1 : 0) - talk) * (1 - Math.exp(-dt * 3)); if (chat) t += dt; else t = 0;
      // the camera: over the shoulder while walking (it turns by itself, play.ts; the game's own then gets the same turn, for the keys go by what one sees); for a talk with Don
      // Rigo over your shoulder at him; else where the game has put it
      if (wet) { SEE.a.value.w = 0; cam.near = 0.08; cam.far = 1200; shore!.film(dt, cam, follow, rig, LEAN, aspect, (a, b) => stage.view?.free(a, b) ?? 1, f, fresh); } else if (riding && rig.mode === "follow") drive.shot(dt, cam, rig, size, solid.free, fresh); else if (rig.mode === "follow") { follow.by(rig, fresh || T.still()); follow.pitch = Math.max(-0.35, Math.min(0.95, 0.12 + (rig.pitch - LEAN) * 0.9)); if (fresh) follow.snap(); follow.update(dt, cam, v, hero.height, f, speed, aspect, (a, b) => Math.min(solid.free(a, b), drive.clear(a, b)), hero.phase, solid.aside); rig.yaw = follow.yaw; } else { cam.copy(T.camera(), false); cam.near = 0.08; cam.far = 1200; cam.position.y += streetY(v.x, v.z); SEE.a.value.w = 0; }
      if (talk > 0.01 && close < 6) { mix.copy(cam.position); q0.copy(cam.quaternion); const fov = cam.fov, L = (lowTalk() ?? T.free()), w = L?.width ?? size.x, h = L?.height ?? size.y, b = L?.picture ?? { x0: 0, x1: w, y0: 0, y1: h }, tall = (b.y1 - b.y0) / h; talkShot(cam, eyes, aim, false, t, (b.x1 - b.x0) / (b.y1 - b.y0)); cam.fov = (2 * Math.atan((Math.tan((cam.fov * Math.PI) / 360) * (tall < 0.5 ? 0.8 : 1)) / tall) * 180) / Math.PI; /* (closer where the picture is small) */ cam.position.lerp(mix, 1 - talk); cam.quaternion.slerp(q0, 1 - talk); cam.fov += (fov - cam.fov) * (1 - talk); off[0] += (w / 2 - (b.x0 + b.x1) / 2 - off[0]) * (1 - Math.exp(-dt * 6)); off[1] += (h / 2 - (b.y0 + b.y1) / 2 - off[1]) * (1 - Math.exp(-dt * 6)); cam.setViewOffset(w, h, off[0] * talk, off[1] * talk, w, h); } else { off[0] = off[1] = 0; if (cam.view && !drive.talks) cam.clearViewOffset(); }
      drive.end(dt, cam, v, fresh); cam.aspect = aspect; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); if (!riding) shore?.frame(dt, cam, size.y, v, bay.dive);
      // his voice: the same loudness and vowels that move the old figure's mouth
      const guest = drive.talk?.on ? drive.talk.voice : null, him = (guest ?? T.rigo()) as { talking?: number; mouthOpen?: number; vowel?: (() => number | null) | null; root?: THREE.Object3D } | undefined, says = (him?.talking ?? 0) > 0, o = him?.mouthOpen ?? 0, q = him?.vowel?.() ?? 0.4; live.open[0] = o * 0.95; live.loud[0] = o; live.round[0] = o * q * 0.8; live.wide[0] = o * (1 - q) * 0.7; rigo.say(says ? live : null, () => 0); if (!guest) { if (him?.root) { rigo.root.position.copy(HOME); rigo.root.rotation.y = him.root.rotation.y; } rigo.look = eyes; }
      const tone = r.toneMapping, ev = r.toneMappingExposure, target = r.getRenderTarget(), type = r.shadowMap.type, on = r.shadowMap.enabled; r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = 1.2 * stage.adapt(dt, v.x, v.z); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
      const guide = T.guide(), low = guide.position.y; guide.position.y = low + 0.16; // (over this town's pavements, which are higher)
      try {
        windClouds(stage.time.value); folk?.update(dt, cam, v, riding ? guest ? [] : [rigo.root] : [hero.root, rigo.root]); stage.update(dt, cam, v, drive.ahead); drive.after(dt); bird.update(dt, eyes); pool?.update(dt, cam, size.y, eyes, T.people() as { id: string; ch: PoolBody }[], T.speaker()); if (guest) { if (rigo.root.visible) rigo.shadow(r); } else rigo.root.visible = !folk || Math.hypot(HOME.x - cam.position.x, HOME.z - cam.position.z) < AFAR[tier]; if (rigo.root.visible && !guest) { rigo.update(dt, cam, size.y); if (!shaded || (near < (pc ? 14 : 7) && (pc || n % 3 === 0))) { shaded = true; rigo.shadow(r); } } castWalker(r, hero);
        const marks = drive.marks.begin(dt, r.toneMappingExposure, chat || drive.talks ? null : guide); withGuide(guide, cam.position, v, () => { if (film) { film.size(size.x, size.y); film.focus = drive.talks ? drive.talk!.focus : talk > 0.05 && close < 6 ? cam.position.distanceTo(aim) - 0.06 : 0; film.aperture = drive.talks ? drive.talk!.aperture : 0.0105 * talk; film.extra = marks; film.render(world, cam, target); } else { r.setRenderTarget(target); r.render(world, cam); if (marks) { const ac = r.autoClear; r.autoClear = false; r.render(marks, cam); r.autoClear = ac; } } }, r.toneMappingExposure);
      } finally { drive.marks.end(); guide.position.y = low; r.toneMapping = tone; r.toneMappingExposure = ev; r.shadowMap.enabled = on; r.shadowMap.type = type; r.setRenderTarget(target); }
      drew = cam; return true;
    },
    dispose() { gone = true; heard.dispose(); if (mine) mine.soft = 0; rooms.dispose(); grotto?.dispose(); surf?.dispose(); pool?.dispose(); shore?.dispose(); fleet.boats.dispose(); SEE.a.value.w = 0; WALKER.on.value = 0; drive.dispose(); folk?.dispose(); hero.dispose(); rigo.dispose(); stage.dispose(); },
  }; const drawIt = own.draw, heard = hearing({ T, stage, hero, drive, rooms, feet, phone: !pc, grotto: () => !!grotto?.inside, away: () => !!surf?.on, under: () => !!shore?.below, eye: () => drew ?? cam }); own.draw = () => { const ok = count(drawIt()); heard.after(ok); return ok; };
  return own;
}
