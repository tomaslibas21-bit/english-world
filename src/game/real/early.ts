// The look begins while somebody still writes their name: behind the title page a canvas of the game's own kind is made, the town is put up on it bit by bit, and all its shader programs
// are asked for; then each thing is drawn once, unseen, so that it is on the card. When one starts, the game takes this canvas instead of a new one (rendererSlot.ts) and the look goes on from there (cinematic.ts, `build`): whoever took ten seconds over
// their name finds the town standing, whoever is quicker waits for the rest. While somebody types, taps or scrolls it holds still; else it takes a few milliseconds after each picture.
// Only for the 3D town, and only once the form has been touched (ui/ahead.ts). When the graphics card forgets everything meanwhile, or another kind of canvas is wanted, it is let go.
import * as THREE from "three";
import townCollisionAsset from "virtual:town-collision-url";
import { makeAbout, type About } from "./about";
import { installStableSunShadowFilter } from "../sunShadow";
import { quickBounds, quickBones } from "./bones";
import { sorts } from "./kinds";
import { rendererSlot } from "../rendererSlot";
import { readTownCollision, type TownWalls } from "../townCollisionCache";
import { townSlot } from "../townSlot";
import { Ambient } from "../ambient";
import type { NavGrid } from "../nav";
import { townInParts, type Town } from "../world/town";
import { townWalkerPlaces, townWalkingNav } from "../world/walkerPlaces";
import { parkedCars } from "./drive/fleet";
import type { Who } from "./hero";
import type { Tier } from "./materials";
import { learnerFor, rigoFor, type Learner } from "./pair";
import type { Rigo } from "./rigo";
import { letters } from "./rooms/letters";
import { unseen } from "./shaders/stroke";
import { warm } from "./shaders/warm";
import { Film, createStage, type PreloadedField, type Stage } from "./stage";
import { Squeezer } from "./squeeze";
import { THRIFT, contextEpoch, forgetSheets, thinMorphs } from "./thrift";
import { Unwanted, atOnce, bits, breath, hold, holding, mark, pace } from "./turns";

/** The environment cube and the film both need renderable half floats. */
export function supported(r: THREE.WebGLRenderer) {
  return r.capabilities.maxTextureSize >= 4096 && (r.extensions.has("EXT_color_buffer_float") || r.extensions.has("EXT_color_buffer_half_float"));
}
/** What the look does to three.js and to its canvas before anything else. */
export function thrifty(r: THREE.WebGLRenderer) { THRIFT.on = true; THRIFT.phone = matchMedia("(pointer: coarse)").matches; thinMorphs(); quickBones(); quickBounds(); sorts(r); if (!import.meta.env.DEV) r.debug.checkShaderErrors = false; /* (asking after each one makes the page wait for it) */ }
/** Everything that is always there, begun on this canvas in `world`: the town, and on request Don Rigo and the learner (made as soon as the town only waits for its programs, or stands) and who and what else is about (once it stands: about.ts). */
export interface Early { r: THREE.WebGLRenderer; world: THREE.Scene; tier: Tier; stage: Promise<Stage>; /** settles when the town can be drawn at once (asked for as soon as it stands) */ programs: Promise<void>; rigo(): Promise<Rigo>; learner(who: Who): Promise<Learner>; about(): Promise<About>; /** the computers' film */ film(): Film | null; /** nothing of it is left to do for the first picture */ done: boolean; /** computers: whoever makes the finished pictures smaller, begun already */ pack?: Squeezer; /** lets the build go, including anything that arrives late */ drop(): void }
export interface SharedEarly { preloaded: PreloadedField; learner: { who: Who; it: Promise<Learner> }; film: Film | null; onStage?: () => void }
export function begin(r: THREE.WebGLRenderer, world: THREE.Scene, tier: Tier, off?: () => boolean, shared?: SharedEarly, deferFolk = false): Early {
  let dropped = false, dark: (e: unknown) => void = () => {};
  const ep = contextEpoch(), gone = () => dropped || ep !== contextEpoch() || !!off?.();
  const at = `${import.meta.env.BASE_URL}real/`, s = tier === "pc" ? "" : "-s"; let light: (f: Stage["field"]) => void = () => {}, rigo: Promise<Rigo> | null = null, me: { who: Who; it: Promise<Learner> } | null = shared?.learner ?? null, others: Promise<About> | null = null, film: Film | null = shared?.film ?? null; const lit = new Promise<Stage["field"]>((ok, no) => { light = ok; dark = no; }), heard = <T>(q: Promise<T>) => { q.catch(() => {}); /* (whoever waits for it hears of it) */ return q; };
  heard(lit);
  const stage = heard(createStage(r, world, tier, { clouds: `${at}clouds${s}.webp`, light: (z) => `${at}light-${z}${s}.webp`, field: `${at}field.webp`, preloaded: shared?.preloaded, cars: parkedCars(), gone, waits: light })), programs = heard(stage.then((q) => { light(q.field); /* (phones: only now are its programs asked for) */ return gone() ? undefined : warm(r, tier === "pc", world, world, new THREE.PerspectiveCamera(), undefined, false, [], undefined, gone); }));
  void stage.then(() => shared?.onStage?.(), dark);
  const leave = () => { void me?.it.then((x) => { if (ep === contextEpoch()) { x.wet.dispose(); x.hero.dispose(); } }, () => {}); me = null; };
  return { r, world, tier, stage, programs, rigo: () => (rigo ??= heard(lit.then(() => rigoFor(r, tier)))), learner: (w) => { if (me?.who !== w) { if (!shared) leave(); me = { who: w, it: heard(lit.then((f) => learnerFor(r, tier, w, f))) }; } return me!.it; }, about: () => (others ??= heard(stage.then((q) => makeAbout(r, tier, world, q, gone, deferFolk)))), film: () => { if (tier === "pc" && !film) { film = new Film(r, 2, 2, 0); film.flow = true; } return film; }, done: false, drop() { if (dropped) return; dropped = true; dark(new Unwanted()); if (!shared && ep === contextEpoch()) film?.dispose(); void stage.then((s) => { if (ep === contextEpoch()) s.dispose(); }, () => {}); void rigo?.then((x) => { if (ep === contextEpoch()) x.dispose(); }, () => {}); void others?.then((x) => { if (ep === contextEpoch()) x.dispose(); }, () => {}); if (!shared) leave(); } };
}

interface Begun extends Early { smooth: boolean; /** the title page is over */ stop(): void; /** whether it has been let go */ life: { gone: boolean }; /** it is known who they will be */ meet(who: Who): void; /** settles when the town, Don Rigo and everybody about are through */ whole: Promise<unknown> }
let now: Begun | null = null;
const USED = ["keydown", "pointerdown", "input", "touchmove", "scroll", "wheel"] as const, SHARE = 8;

/** Begins behind the title page, once. `smooth`: the game's best pictures (its settings: smoothed edges, shadows); `who`: who they will be, as soon as that is known (they may still change their mind). */
export function early(smooth: boolean, who: Who | null) {
  if (now) { if (who) now.meet(who); return; } if (document.querySelector(".ew-loading, .stage")) return; let r: THREE.WebGLRenderer; try { r = new THREE.WebGLRenderer({ antialias: smooth && matchMedia("(pointer: coarse)").matches, powerPreference: "high-performance" }) /* (../worldStyles.ts, `smoothsItself`) */; } catch { return; }
  if (!supported(r)) { r.dispose(); r.forceContextLoss(); return; }
  // (as Game.ts dresses its own, and in the same order: what it changes in three.js itself comes before the look's own changes, or the programs would be others)
  mark("ahead: canvas"); installStableSunShadowFilter(); r.shadowMap.enabled = smooth; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1; r.outputColorSpace = THREE.SRGBColorSpace; thrifty(r);
  const tier: Tier = matchMedia("(pointer: coarse)").matches ? "phone" : "pc", world = new THREE.Scene(), c = r.domElement; let calm = 0, over = false, met: Who | null = null, her: Promise<Learner | null> | null = null;
  const quiet = () => { clearTimeout(calm); hold(true); calm = window.setTimeout(() => hold(false), 320); }, onLost = () => letGo();
  const stop = () => { if (over) return; over = true; clearTimeout(calm); for (const e of USED) document.removeEventListener(e, quiet, true); c.removeEventListener("webglcontextlost", onLost); pace(null); hold(false); };
  for (const e of USED) document.addEventListener(e, quiet, { capture: true, passive: true }); c.addEventListener("webglcontextlost", onLost); pace(SHARE);
  const cam = new THREE.PerspectiveCamera(50, 1, 0.08, 1200), pc = tier === "pc", life = { gone: false }, here = () => !life.gone && now === n, tell = (e: unknown) => { if (!(e instanceof Unwanted)) console.warn("the town, behind the title page", e); };
  /* (its programs, then a stroke of each thing; once the look has it, its own first pictures do that) */ const ready = async (o: THREE.Object3D, what: string, asked?: Promise<void>) => { mark(`ahead: ${what}`); if (!life.gone) await (asked ?? warm(r, pc, o, world, cam)); mark(`ahead: ${what}, programs`); if (here()) await unseen(r, pc, o, world, cam, false, () => !here()); mark(`ahead: ${what}, strokes`); };
  const n: Begun = { ...begin(r, world, tier, () => life.gone), smooth, stop, life, whole: Promise.resolve(),
    meet(w) { if (met === w) return; met = w; her = n.rigo().then(() => (here() && met === w ? n.learner(w) : null)); her.then(async (x) => { if (!x || met !== w || !here()) return; x.hero.shadow(r); await ready(x.hero.root, "learner"); }).catch(tell); } };
  /* (the flight waits for the learner: whatever it can do without comes after them, or they would take turns with it to the end; they may change their mind meanwhile) */ const first = async () => { for (let q: unknown = null; here() && her && her !== q; ) { q = her; await her.catch(() => {}); } };
  /* (the game's own town as well, and its passers-by: this look draws nothing of them, but the walls, doors, seats and ways are theirs, and making them was most of the game's own start) */
  const old = townInParts({ movableParking: true, finalParking: true }), quality = smooth ? "high" : "low"; let kept: Town | null = null, walls: TownWalls | undefined, people: { nav: NavGrid; ambient: Ambient; come: Generator<void, void> } | null = null;
  const own = (townSlot.take = (q) => { townSlot.take = null; const t = kept ?? atOnce(old); if (!people || q !== quality) return { town: t, walls }; atOnce(people.come); return { town: t, walls, people }; });
  n.stage.then(async () => {
    /* (taken, or let go and begun anew: two at a time would write into the same lists) */ const off = () => townSlot.take !== own; await letters(`${import.meta.env.BASE_URL}real/`); if (off()) return; const t = (kept = await bits(old, off)); await breath(); if (off()) return;
    /* (its walls are read now, too, where no file has them ready, as for Maple Harbor: or the game does it after Go, and the longest part of it falls into the flight. Once begun it goes on to its end, whoever has the town by then) */
    if (!townCollisionAsset) { await new Promise<void>((ok) => { walls = readTownCollision(t, (next) => void breath().then(() => { if (life.gone) return ok(); next(); if (walls!.ledges.ready) ok(); })); if (walls.ledges.ready) ok(); }); await breath(); if (off()) return; }
    const nav = townWalkingNav(t.colliders), ambient = new Ambient(nav, townWalkerPlaces(t.doors), quality, t.seats, t.colliders, true, true); people = { nav, ambient, come: ambient.come(quality, t.seats, true) }; await bits(people.come, off); mark("ahead: the game's own town");
  }).catch((e) => { if (townSlot.take === own) { townSlot.take = null; tell(e); } });
  if (pc) { const pack = (n.pack = new Squeezer(r, 4096)), drop = n.drop; pack.rush(() => !life.gone && !holding()); n.drop = () => { pack.dispose(); drop(); }; }
  now = n; rendererSlot.take = take; const town = n.stage.then(() => ready(world, "town", n.programs)).catch(tell), him = n.rigo().then((x) => { if (!here()) return; x.shadow(r); /* (each has a shade of their own, or their programs would ask for one that isn't there) */ return ready(x.root, "Rigo"); }).catch(tell); if (who) n.meet(who);
  /* (who and what else is about, once the two have had their turn; each part with its programs and a stroke of each thing) */ n.whole = Promise.all([town, him]).then(async () => { await first(); if (!here()) return; const x = await n.about(); if (here()) await x.boats(); const strokes = async (what: string) => { mark(`ahead: ${what}`); if (here()) await unseen(r, pc, (await n.stage).group, world, cam, false, () => !here()); mark(`ahead: ${what}, strokes`); }; for (const o of x.still) if (here()) await warm(r, pc, o, world, cam); await strokes("ways out"); await x.folk; await strokes("people"); await first(); await x.whole; await strokes("small life"); await first(); if (here()) await x.busy(); await strokes("doings");
    /* (what only a first picture would make: the film's own steps, both pictures of the shade) */ if (here()) n.film()?.render(new THREE.Scene(), cam); await breath(); if (here()) await bits((await n.stage).shades(cam), () => !here()); n.done = here(); mark("ahead: shades"); if (here()) await x.garage(); mark("ahead: cars"); }).catch(tell);
}
/** When the town made behind the title page stands, and when everything made there is through (or nothing is). */
export const stands = (): Promise<unknown> => now?.stage.catch(() => 0) ?? Promise.resolve(), whole = (): Promise<unknown> => now?.whole ?? Promise.resolve();
/** The game starts: from now on everything goes at full speed. */
function take(kind: THREE.WebGLRendererParameters, best: boolean): THREE.WebGLRenderer | null {
  const n = now; rendererSlot.take = null; if (!n) return null; if (best !== n.smooth || !!kind.antialias !== !!n.r.getContextAttributes()?.antialias || kind.logarithmicDepthBuffer || kind.reversedDepthBuffer || n.r.getContext().isContextLost()) { letGo(); return null; } n.stop();
  /* (the card forgets everything before the look has come for it: then what stands here is empty, and all of it is made anew) */ n.r.domElement.addEventListener("webglcontextlost", () => { if (now !== n) return; now = null; n.drop(); forgetSheets(); }, { once: true }); return n.r;
}
/** What has been begun on this canvas (only once: whoever has to build again begins anew). */
export function begun(r: THREE.WebGLRenderer): Early | null { const n = now; if (!n) return null; if (n.r !== r || r.getContext().isContextLost()) { letGo(n.r !== r); return null; } now = null; return n; }
/** There will be no town after all, or not on this canvas. */
export function letGo(keep = false) { const n = now; if (!n) return; now = null; rendererSlot.take = null; townSlot.take = null; n.life.gone = true; n.stop(); n.r.forceContextLoss(); n.drop(); if (!keep) { THRIFT.on = false; forgetSheets(); } n.r.dispose(); }
