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
/** Everything that is always there, begun on this canvas in `world`: the town, and on request Don Rigo and the learner. Those two are made as soon as the town only waits for its programs, or stands. */
export interface Early { r: THREE.WebGLRenderer; world: THREE.Scene; tier: Tier; stage: Promise<Stage>; /** settles when the town can be drawn at once (asked for as soon as it stands) */ programs: Promise<void>; rigo(): Promise<Rigo>; learner(who: Who): Promise<Learner>; /** lets the two go again */ drop(): void }
export function begin(r: THREE.WebGLRenderer, world: THREE.Scene, tier: Tier, gone?: () => boolean): Early {
  const at = `${import.meta.env.BASE_URL}real/`, s = tier === "pc" ? "" : "-s"; let light: (f: Stage["field"]) => void = () => {}, rigo: Promise<Rigo> | null = null, me: { who: Who; it: Promise<Learner> } | null = null; const lit = new Promise<Stage["field"]>((ok) => (light = ok)), heard = <T>(q: Promise<T>) => { q.catch(() => {}); /* (whoever waits for it hears of it) */ return q; };
  const stage = heard(createStage(r, world, tier, { clouds: `${at}clouds${s}.webp`, light: (z) => `${at}light-${z}${s}.webp`, field: `${at}field.webp`, cars: parkedCars(), gone, waits: light })), programs = heard(stage.then((q) => { light(q.field); /* (phones: only now are its programs asked for) */ return gone?.() ? undefined : warm(r, tier === "pc", world, world, new THREE.PerspectiveCamera()); }));
  const leave = () => { void me?.it.then((x) => { x.wet.dispose(); x.hero.dispose(); }, () => {}); me = null; };
  return { r, world, tier, stage, programs, rigo: () => (rigo ??= heard(lit.then(() => rigoFor(r, tier)))), learner: (w) => { if (me?.who !== w) { leave(); me = { who: w, it: heard(lit.then((f) => learnerFor(r, tier, w, f))) }; } return me!.it; }, drop() { void rigo?.then((x) => x.dispose(), () => {}); leave(); } };
}

interface Begun extends Early { smooth: boolean; /** the title page is over */ stop(): void; /** whether it has been let go */ life: { gone: boolean }; /** it is known who they will be */ meet(who: Who): void; /** settles when the town and Don Rigo are through */ whole: Promise<unknown> }
let now: Begun | null = null;
const USED = ["keydown", "pointerdown", "input", "touchmove", "scroll", "wheel"] as const, SHARE = 8;

/** Begins behind the title page, once. `smooth`: the game's best pictures (its settings: smoothed edges, shadows); `who`: who they will be, as soon as that is known (they may still change their mind). */
export function early(smooth: boolean, who: Who | null) {
  if (now) { if (who) now.meet(who); return; } let r: THREE.WebGLRenderer; try { r = new THREE.WebGLRenderer({ antialias: smooth, powerPreference: "high-performance" }); } catch { return; }
  // (as Game.ts dresses its own, and in the same order: what it changes in three.js itself comes before the look's own changes, or the programs would be others)
  mark("ahead: canvas"); installStableSunShadowFilter(); r.shadowMap.enabled = smooth; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1; r.outputColorSpace = THREE.SRGBColorSpace; thrifty(r);
  const tier: Tier = matchMedia("(pointer: coarse)").matches ? "phone" : "pc", world = new THREE.Scene(), c = r.domElement; let calm = 0, over = false, met: Who | null = null;
  const quiet = () => { clearTimeout(calm); hold(true); calm = window.setTimeout(() => hold(false), 320); };
  const stop = () => { if (over) return; over = true; clearTimeout(calm); for (const e of USED) document.removeEventListener(e, quiet, true); c.removeEventListener("webglcontextlost", letGo); pace(null); hold(false); };
  for (const e of USED) document.addEventListener(e, quiet, { capture: true, passive: true }); c.addEventListener("webglcontextlost", letGo); pace(SHARE);
  const cam = new THREE.PerspectiveCamera(50, 1, 0.08, 1200), pc = tier === "pc", life = { gone: false }, here = () => !life.gone && now === n, tell = (e: unknown) => { if (!(e instanceof Unwanted)) console.warn("the town, behind the title page", e); };
  /* (its programs, then a stroke of each thing; once the look has it, its own first pictures do that) */ const ready = async (o: THREE.Object3D, what: string, asked?: Promise<void>) => { mark(`ahead: ${what}`); if (!life.gone) await (asked ?? warm(r, pc, o, world, cam)); mark(`ahead: ${what}, programs`); if (here()) await unseen(r, pc, o, world, cam, false, () => !here()); mark(`ahead: ${what}, strokes`); };
  const n: Begun = { ...begin(r, world, tier, () => life.gone), smooth, stop, life, whole: Promise.resolve(),
    meet(w) { if (met === w) return; met = w; n.rigo().then(async () => { if (!here() || met !== w) return; const x = await n.learner(w); if (met !== w || !here()) return; x.hero.shadow(r); await ready(x.hero.root, "learner"); }).catch(tell); } };
  now = n; rendererSlot.take = take; const town = n.stage.then(() => ready(world, "town", n.programs)).catch(tell), him = n.rigo().then((x) => { if (!here()) return; x.shadow(r); /* (each has a shade of their own, or their programs would ask for one that isn't there) */ return ready(x.root, "Rigo"); }).catch(tell); n.whole = Promise.all([town, him]); if (who) n.meet(who);
}
/** When what is made behind the title page is through (or nothing is). */
export const whole = (): Promise<unknown> => now?.whole ?? Promise.resolve();
/** The game starts: from now on everything goes at full speed. */
function take(kind: THREE.WebGLRendererParameters): THREE.WebGLRenderer | null {
  const n = now; rendererSlot.take = null; if (!n) return null; if (!!kind.antialias !== n.smooth || kind.logarithmicDepthBuffer || kind.reversedDepthBuffer || n.r.getContext().isContextLost()) { letGo(); return null; } n.stop(); return n.r;
}
/** What has been begun on this canvas (only once: whoever has to build again begins anew). */
export function begun(r: THREE.WebGLRenderer): Early | null { const n = now; if (!n) return null; if (n.r !== r || r.getContext().isContextLost()) { letGo(); return null; } now = null; return n; }
/** There will be no town after all, or not on this canvas. */
export function letGo() { const n = now; if (!n) return; now = null; rendererSlot.take = null; n.life.gone = true; n.stop(); n.drop(); void n.stage.then((s) => s.dispose(), () => {}); forgetSheets(); n.r.dispose(); n.r.forceContextLoss(); }
