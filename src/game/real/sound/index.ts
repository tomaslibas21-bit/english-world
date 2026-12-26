// The sound of the realistic look in the game: it listens to what the look draws (cinematic.ts tells it after each picture) and
// takes the place of the game's own steps, its town's loops and a few small effects for as long as the look draws; the moment
// something else does, or the look is off, the game's own are heard again. All of it goes where the game's own world goes
// (audio.ts lookPlace), so its switch, its volume and its hush hold: silent in a talk, under a voice, while the microphone listens.
import * as THREE from "three";
import { useStore } from "../../../state/store";
import { audio } from "../../audio";
import { seaY } from "../town/swell";
import { groundY, onRoad } from "../town/ground";
import { ADOQUIN, STEPS, WALL_Z } from "../town/plan";
import { CEN, DECK, isWest } from "../west/plan";
import type { GroundKind } from "./bank";
import { Desk } from "./desk";
import { Ears, type Frame } from "./ears";
import { Store } from "./store";
import { SEASON } from "../hero-season";

export type { Frame } from "./ears";
/** What lies under the feet at a place in the town; `y`: how high they stand, `lawn`: where grass grows. */
export function groundAt(x: number, z: number, y: number, lawn: { on(x: number, z: number, m?: number): boolean } | null): GroundKind {
  // groundY includes the boards themselves. Use the walk, terraces and deck drawn in town/beach.ts.
  if (z <= -64 && ((Math.abs(x + 30) <= 1.5 && z >= -74.2) ||
      (Math.abs(x + 30) <= 10.6 && ((z <= -68.6 && z >= -71.6) || (z <= -73.9 && z >= -87.1))))) return "wood";
  if (!SEASON && isWest(x, z)) {
    if (Math.abs(z - CEN.z) <= DECK.half && x >= DECK.x - 4.6 && x <= DECK.x + 3.05) return "wood";
    return lawn?.on(x, z) ? "grass" : "paving";
  }
  if (x > 100 && onRoad(x, z)) return "asphalt";
  if (z < WALL_Z) {
    if (z >= WALL_Z - 0.64 && STEPS.some(([a, b]) => b - a < 4 && x >= a && x <= b)) return "paving";
    if (y > groundY(x, z) + 0.14) return "paving";
    return z < -70.1 ? "damp" : "sand";
  }
  if (lawn?.on(x, z)) return "grass";
  if (ADOQUIN.some(([a, b, c, d]) => x > a && x < c && z > b && z < d)) return "paving";
  return onRoad(x, z) ? "asphalt" : "paving";
}
type Mine = "step" | "land" | "jump" | "whoosh" | "ambience" | "townSounds" | "motor" | "sfx";
const pages = "button, [role=button], [role=tab], a[href], summary, select, input[type=checkbox], input[type=radio]";

export class Sound {
  private store: Store; private ears: Ears | null = null; private small: Desk | null = null; private ctx: BaseAudioContext | null = null; private live = false; private last = -1e9; private lent = 0; private revs = 0; private gone = false; private own = audio as unknown as Record<Mine, unknown>; private lawn: { on(x: number, z: number, m?: number): boolean } | null = null;
  constructor(private phone: boolean, private woman: boolean) { if (import.meta.env.DEV) Object.assign(window, { __sound: this }); this.store = new Store(phone); this.takeOver(); audio.lookSound(true);
    document.addEventListener("visibilitychange", this.visibility); window.addEventListener("pagehide", this.hide); window.addEventListener("pageshow", this.visibility);
    this.visibility(); document.addEventListener("click", this.tap, true); }
  private hide = () => { audio.hush("lookHidden", true, true); this.ears?.hear(null); this.small?.hush(); };
  private visibility = () => { if (document.hidden) this.hide(); else audio.hush("lookHidden", false); };
  /** the look drew the last picture, not something else */
  private get mine() { return performance.now() - this.last < 1500; }
  /** Where the game would play its own, ours is heard while the look draws. (Set on the one audio system itself and taken off again by `dispose`: its class stays as it is.) */
  private takeOver() {
    const A = audio, was = { step: A.step.bind(A), land: A.land.bind(A), jump: A.jump.bind(A), whoosh: A.whoosh.bind(A), ambience: A.ambience.bind(A), townSounds: A.townSounds.bind(A), motor: A.motor.bind(A), sfx: A.sfx.bind(A) };
    A.step = (...a) => { if (!this.mine) was.step(...a); }; A.land = (...a) => { if (!this.mine) was.land(...a); }; A.jump = (...a) => { if (!this.mine) was.jump(...a); }; A.whoosh = () => { if (!this.mine) was.whoosh(); };
    A.ambience = (on, o = {}) => { this.live = on; was.ambience(on, this.mine ? { cave: o.cave } : o); }; A.townSounds = (on, l) => was.townSounds(on && !this.mine, l);
    A.motor = (kind, revs = 0, pitch, out) => { if (kind === "car" && !out && this.mine && this.ears) { this.revs = revs; was.motor(null); } else was.motor(kind, revs, pitch, out); };
    A.sfx = (name, k = 1) => { const s = this.mine && this.small && audio.lookPlace() ? EVENTS[name] : undefined; if (!s || !this.small!.shot(s[0], s[1] + 20 * Math.log10(Math.max(0.1, k)), { rank: 1, rate: s[2] })) was.sfx(name, k); };
  }
  /** a fingertip on wood for whatever is pressed on the pages (never in a talk, where the microphone may listen) */
  private tap = (e: Event) => { if (!this.mine || !this.small || !audio.lookPlace() || useStore.getState().conv.active || !(e.target as Element | null)?.closest?.(pages) || (e.target as Element).closest(".jump-btn, .act-btn, .talk-btn, .joy")) return; this.small.shot("tap", -25, { rank: 0.5 }); };
  /** After each picture: what there is to hear now, or null when the look didn't draw. */
  frame(f: (() => Frame | null) | null, lawn: Sound["lawn"] = null) {
    if (this.gone) return; const P = audio.lookPlace(), now = performance.now(); if (f) { this.last = now; if (!this.asked) { this.asked = true; this.store.want("tap", "door", "air", "palms", "carDoor", "swell"); } } this.lawn = lawn ?? this.lawn; if (!P) { this.ears?.hear(null); this.small?.hush(); return; }
    if (P.ctx !== this.ctx) { this.ears?.dispose(); this.small?.dispose(); this.ctx = P.ctx; this.ears = new Ears(P.ctx, P.world, this.store, this.phone, SEASON ? "boot" : this.woman ? "sandal" : "sneaker"); this.ears.under = (x, z) => groundAt(x, z, 0.15, this.lawn); this.small = new Desk(P.ctx, P.fx, this.store, 4); this.small.volume(1, 0.01); this.lent = 0; }
    if (this.lent !== P.level) { this.lent = P.level; this.small!.volume(P.level, 0.1); }
    const F = f && this.live ? f() : null; if (F) { F.radio = P.radio || audio.playingBed !== null; /* (a small game with a room and music of its own) */ if (F.drive) F.drive.revs = this.revs; if (import.meta.env.DEV) this.note(F); } this.ears!.hear(F, P.level * (audio.playingBed ? 0.3 : P.radio ? 0.5 : 1));
  }
  private asked = false; private ids = new WeakMap<object, number>(); private id = 0; private clock = 0;
  /** (development only) a walk written down for tools/real/sound.mjs: set window.__heard = [] first */
  private note(F: Frame) { const L = (window as unknown as { __heard?: unknown[] }).__heard; if (!L) return; const near = <T extends { x: number; z: number }>(l: readonly T[], reach: number) => l.filter((o) => Math.hypot(o.x - F.x, o.z - F.z) < reach).map((o) => { let id = this.ids.get(o); if (id === undefined) this.ids.set(o, (id = this.id++)); return { id, x: +o.x.toFixed(2), z: +o.z.toFixed(2) }; }); this.clock += F.dt; L.push({ ...F, t: this.clock, people: near(F.people, 24), cars: near(F.cars, 80).map((q, i) => { const o = F.cars.filter((c) => Math.hypot(c.x - F.x, c.z - F.z) < 80)[i]; return { ...q, v: o.v, model: o.model }; }) }); }
  /** for the checks: how many play at once, how much memory the sounds take */
  get state() { return { busy: this.ears?.desk.busy ?? 0, bytes: this.store.size, done: this.store.done, steps: this.ears?.feet.count ?? 0 }; }
  dispose() { this.gone = true;
    document.removeEventListener("visibilitychange", this.visibility); window.removeEventListener("pagehide", this.hide); window.removeEventListener("pageshow", this.visibility);
    audio.lookSound(false); if (import.meta.env.DEV) { const dev = window as unknown as { __sound?: Sound }; if (dev.__sound === this) delete dev.__sound; } for (const k of ["step", "land", "jump", "whoosh", "ambience", "townSounds", "motor", "sfx"] as const) delete this.own[k]; document.removeEventListener("click", this.tap, true); this.ears?.dispose(); this.small?.dispose(); this.store.dispose(); }
}
/** The game's small effects that sound different here: which of ours, how loud, how high. */
const EVENTS: Partial<Record<string, [string, number, number?]>> = { door: ["door", -15], car: ["carDoor", -14], cheer: ["swell", -9], tick: ["tap", -20, 1.1], pop: ["tap", -20, 1.35] };
/** the way to the right of what a camera sees, on the ground */
const e0 = new THREE.Vector3(); export const rightOf = (cam: THREE.Camera | null): [number, number] => { if (!cam) return [1, 0]; e0.setFromMatrixColumn(cam.matrixWorld, 0); const l = Math.hypot(e0.x, e0.z) || 1; return [e0.x / l, e0.z / l]; };
/** whether they wade: the sea stands over their feet */
export const wades = (x: number, y: number, z: number, t: number) =>
  (z < -69 && seaY(x, z, t) > y + 0.03) || (!SEASON && x < -112 && y + 0.03 < CEN.y && Math.hypot(x - CEN.x, z - CEN.z) < CEN.R);
