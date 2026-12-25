// The look begins while somebody still writes their name: behind the title page a canvas of the game's own kind is made, the town is put up on it bit by bit, and all its shader programs
// are asked for; then each thing is drawn once, unseen, so that it is on the card. When one starts, the game takes this canvas instead of a new one (rendererSlot.ts) and the look goes on from there (cinematic.ts, `build`): whoever took ten seconds over
// their name finds the town standing, whoever is quicker waits for the rest. While somebody types, taps or scrolls it holds still; else it takes a few milliseconds after each picture.
// Only for the 3D town, and only once the form has been touched (ui/ahead.ts). When the graphics card forgets everything meanwhile, or another kind of canvas is wanted, it is let go.
import * as THREE from "three";
import { installStableSunShadowFilter } from "../sunShadow";
import { rendererSlot } from "../rendererSlot";
import { parkedCars } from "./drive/fleet";
import type { Who } from "./hero";
import type { Tier } from "./materials";
import { learnerFor, rigoFor, type Learner } from "./pair";
import type { Rigo } from "./rigo";
import { unseen } from "./shaders/stroke";
import { warm } from "./shaders/warm";
import { createStage, type Stage } from "./stage";
import { THRIFT, forgetSheets, thinMorphs } from "./thrift";
import { Unwanted, hold, mark, pace } from "./turns";

/** What the look does to three.js and to its canvas before anything else. */
export function thrifty(r: THREE.WebGLRenderer) { THRIFT.on = true; THRIFT.phone = matchMedia("(pointer: coarse)").matches; thinMorphs(); if (!import.meta.env.DEV) r.debug.checkShaderErrors = false; /* (asking after each one makes the page wait for it) */ }
/** The town for `scene`, of the computer's or the phone's kind. */
export function stageFor(r: THREE.WebGLRenderer, scene: THREE.Scene, tier: Tier, gone?: () => boolean): Promise<Stage> { const at = `${import.meta.env.BASE_URL}real/`, s = tier === "pc" ? "" : "-s"; return createStage(r, scene, tier, { clouds: `${at}clouds${s}.webp`, light: (z) => `${at}light-${z}${s}.webp`, field: `${at}field.webp`, cars: parkedCars(), gone }); }

export interface Early { r: THREE.WebGLRenderer; world: THREE.Scene; tier: Tier; stage: Promise<Stage>; /** Don Rigo and the learner, as far as they are (else begun now) */ rigo(): Promise<Rigo>; learner(who: Who): Promise<Learner> }
interface Begun extends Early { smooth: boolean; /** the title page is over */ stop(): void; gone: boolean; /** it is known who they will be */ meet(who: Who): void; /** lets the two go again */ drop(): void }
let now: Begun | null = null;
const USED = ["keydown", "pointerdown", "input", "touchmove", "scroll", "wheel"] as const, SHARE = 8;

/** Begins, once. `smooth`: the game's best pictures (its settings: smoothed edges, shadows); `who`: who they will be, as soon as that is known (they may still change their mind). */
export function early(smooth: boolean, who: Who | null) {
  if (now) { if (who) now.meet(who); return; } let r: THREE.WebGLRenderer; try { r = new THREE.WebGLRenderer({ antialias: smooth, powerPreference: "high-performance" }); } catch { return; }
  // (as Game.ts dresses its own, and in the same order: what it changes in three.js itself comes before the look's own changes, or the programs would be others)
  mark("ahead: canvas"); installStableSunShadowFilter(); r.shadowMap.enabled = smooth; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1; r.outputColorSpace = THREE.SRGBColorSpace; thrifty(r);
  const tier: Tier = matchMedia("(pointer: coarse)").matches ? "phone" : "pc", world = new THREE.Scene(), c = r.domElement; let calm = 0, over = false;
  const quiet = () => { clearTimeout(calm); hold(true); calm = window.setTimeout(() => hold(false), 320); };
  const stop = () => { if (over) return; over = true; clearTimeout(calm); for (const e of USED) document.removeEventListener(e, quiet, true); c.removeEventListener("webglcontextlost", letGo); pace(null); hold(false); };
  for (const e of USED) document.addEventListener(e, quiet, { capture: true, passive: true }); c.addEventListener("webglcontextlost", letGo); pace(SHARE);
  let rigo: Promise<Rigo> | null = null, me: { who: Who; it: Promise<Learner> } | null = null, met: Who | null = null; const leave = () => { void me?.it.then((x) => { x.wet.dispose(); x.hero.dispose(); }, () => {}); me = null; };
  const n: Begun = { r, world, tier, smooth, stop, gone: false, stage: stageFor(r, world, tier, () => n.gone),
    rigo: () => (rigo ??= n.stage.then(() => rigoFor(r, tier))), learner: (w) => { if (me?.who !== w) { leave(); me = { who: w, it: n.stage.then((s) => learnerFor(r, tier, w, s.field)) }; } return me!.it; },
    meet(w) { if (met === w) return; met = w; town.then(async () => { if (!here() || met !== w) return; const x = await n.learner(w); if (met !== w || !here()) return; x.hero.own.open(r); await ready(x.hero.root, "learner"); }).catch(tell); }, drop() { void rigo?.then((x) => x.dispose(), () => {}); leave(); } };
  now = n; rendererSlot.take = take; const cam = new THREE.PerspectiveCamera(50, 1, 0.08, 1200), pc = tier === "pc", here = () => !n.gone && now === n, tell = (e: unknown) => { if (!(e instanceof Unwanted)) console.warn("the town, behind the title page", e); };
  /* (its programs, then a stroke of each thing; once the look has it, its own first pictures do that) */ const ready = async (o: THREE.Object3D, what: string) => { mark(`ahead: ${what}`); if (!n.gone) await warm(r, pc, o, world, cam); mark(`ahead: ${what}, programs`); if (here()) await unseen(r, pc, o, world, cam, false, () => !here()); mark(`ahead: ${what}, strokes`); };
  /* (programs take long, but not on the page: while the town's are made, Don Rigo is, and then the learner) */ const town: Promise<unknown> = n.stage.then(() => { ready(world, "town").catch(tell); return here() ? n.rigo().then((x) => { x.own.open(r); ready(x.root, "Rigo").catch(tell); }) : null; }); town.catch(tell); if (who) n.meet(who);
}
/** The game starts: from now on everything goes at full speed. */
function take(kind: THREE.WebGLRendererParameters): THREE.WebGLRenderer | null {
  const n = now; rendererSlot.take = null; if (!n) return null; if (!!kind.antialias !== n.smooth || kind.logarithmicDepthBuffer || kind.reversedDepthBuffer || n.r.getContext().isContextLost()) { letGo(); return null; } n.stop(); return n.r;
}
/** What has been begun on this canvas (only once: whoever has to build again begins anew). */
export function begun(r: THREE.WebGLRenderer): Early | null { const n = now; if (!n) return null; if (n.r !== r || r.getContext().isContextLost()) { letGo(); return null; } now = null; return n; }
/** There will be no town after all, or not on this canvas. */
export function letGo() { const n = now; if (!n) return; now = null; rendererSlot.take = null; n.gone = true; n.stop(); n.drop(); void n.stage.then((s) => s.dispose(), () => {}); forgetSheets(); n.r.dispose(); n.r.forceContextLoss(); }
