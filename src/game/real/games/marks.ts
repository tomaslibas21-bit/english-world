// Where the small games have their places in the realistic rooms, whose counters and tables differ from the game's own: the
// game's camera, and all it lays over the picture (bubbles, the handle at the cup), follow these. Set while the room is ours.
import * as THREE from "three";
import { CABINET_LOOK } from "../../arcade/mode";
import { COUNTER_VIEW } from "../../barista/framing";
import { BARISTA_MARKS as M } from "../../barista/mode";
import { CEIBA_PASTRY_TRAY } from "../../barista/props";
import { TABLE_SHOT } from "../../billiards/mode";
import { GYM_DRAWN } from "../../gym/drawn";
import { GYM_STAGE } from "../../world/gym";
import type { Tier } from "../materials";
import { KARAOKE_MARK, KARAOKE_VIEW } from "../../karaoke/stage";

const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** The barista's counter: how high the work board lies on it, the tray's middle, the cup and the plate on the tray, the learner, how far the tray is handed over and where it is then (x), where the guest stands. */
export const BAR = { top: 1.098, tray: V3(-1.60, 1.098, -3.44), cup: V3(-0.100, 0.0125, 0.005), plate: V3(0.105, 0.0125, 0), me: V3(-1.76, 0, -3.925), turn: 0.13, push: 0.265, over: -1.57, seat: V3(-1.45, 0, -2.46) };
const bar = { cup: BAR.tray.clone().add(BAR.cup), served: V3(BAR.over + BAR.cup.x, BAR.top + 0.012, BAR.tray.z + BAR.push), seat: BAR.seat, aside: V3(-0.22, 0, -2.24), intro: V3(1.55, 0, -4.10) };
/** The billiard table is where the game has it; only the camera stands lower, so that one sees the room and the players too (and the table is larger where the screen is low). */
export const TABLE_EYE = { pos: V3(0.24, 3.42, 2.52), look: V3(0.14, 0.84, 0), fov: 48, rate: 8 };
/** The camera's place during a match: the game goes by this very point, so the scene may move it (to the other side, when somebody leans over the table there). */
export const SINGER_NOW = { /** seconds sung */ t: 0, /** 0: the whole stage, 1: the singer from the knees up */ near: 0 };
export const TABLE_NOW: { eye: THREE.Vector3; x: number } = { eye: V3(0.46, 3.66, 2.86), x: 0.46 };
/** The workout: the two stand side by side on the mat and look towards the windows at the avenue, from where one sees them (behind them the painted wall and the ring); floor work they do half turned, so that one sees the line of the body. */
const MAT: typeof GYM_STAGE = { player: { x: -7.32, z: 2.25, heading: 0 }, trainer: { x: -5.48, z: 2.25, heading: 0 }, portraitMarks: { player: { x: -7.14, z: 2.25, heading: 0 }, trainer: { x: -5.66, z: 2.25, heading: 0 } }, look: { x: -6.4, y: 0.86, z: 2.3 }, portrait: { x: -6.4, y: 1.3, z: 6.62, fov: 66 }, desktop: { x: -6.4, y: 1.3, z: 6.45, fov: 44 }, shiftY: 0, turn: { toes: 0.95, squats: 0.8, lunges: 0.8, pushups: 0.85 } };
let undo: (() => void) | null = null;
const on: Record<string, () => () => void> = {
  "sunny-cup": () => {
    const was = Object.fromEntries(Object.entries(M).map(([k, v]) => [k, v.clone()])), tray = { ...CEIBA_PASTRY_TRAY }; for (const k of Object.keys(bar) as (keyof typeof bar)[]) M[k].copy(bar[k]); Object.assign(CEIBA_PASTRY_TRAY, { x: -0.86, z: -3.0, width: 0.5, depth: 0.24 });
    // (right behind their left shoulder, over the counter, as on the photograph: cup and hands in the middle, the guest's face beyond them, they themselves at the edge)
    COUNTER_VIEW.work = () => ({ pos: V3(-0.86, 1.57, -4.32), look: V3(-1.46, 1.20, -3.10) });
    COUNTER_VIEW.edges = (close) => ({ face: V3(BAR.seat.x, 1.50, BAR.seat.z), across: close ? 0.30 : 0.36, faceAnchor: 0.3, edges: [...[-0.17, 0.17].flatMap((x) => [1.30, 1.70].map((y) => V3(BAR.seat.x + x, y, BAR.seat.z))), ...[-0.27, 0.12].map((x) => V3(BAR.tray.x + x, BAR.top, BAR.tray.z - 0.15))] });
    // (karaoke: between the tables, the stage before one; at the end from beside the singer, the café clapping)
    KARAOKE_VIEW.preview = () => ({ pos: V3(2.75, 1.62, 1.62), look: V3(6.05, 1.16, 2.72), fov: 48, rate: 18 });
    KARAOKE_VIEW.aim = (shot, aspect, finish, beside) => { const tall = aspect < 0.9; if (finish) { shot.pos.set(tall ? 6.62 : 6.60, 1.72, tall ? 3.52 : 3.62); shot.look.set(tall ? 4.45 : 3.7, 1.02, tall ? 1.62 : 1.55); shot.fov = tall ? 64 : 52; } else if (beside) { const k = SINGER_NOW.near; shot.pos.set(1.95, 1.50 + 0.04 * k, 1.95); shot.look.set(KARAOKE_MARK.x, 1.00 + 0.17 * k, KARAOKE_MARK.z); shot.fov = 31.5 - 8 * k; /* (a long lens from between the tables: they fill the picture's height, the guests only its edge) */ } else { const k = SINGER_NOW.near; shot.pos.set(tall ? 1.35 : 0.30, 1.48, tall ? 2.05 : 1.75); shot.look.set(KARAOKE_MARK.x, (tall ? 0.62 + 0.34 * k : 0.80 + 0.24 * k), KARAOKE_MARK.z); shot.fov = tall ? 48 - 13 * k : 28 - 4 * k; /* (on a phone held upright the words cover the lower half: from the hips up) */ } };
    return () => { delete KARAOKE_VIEW.preview; delete KARAOKE_VIEW.aim; for (const k of Object.keys(was) as (keyof typeof bar)[]) M[k].copy(was[k]); Object.assign(CEIBA_PASTRY_TRAY, tray); delete COUNTER_VIEW.work; delete COUNTER_VIEW.edges; };
  },
  gym: () => { const was = structuredClone(GYM_STAGE); Object.assign(GYM_STAGE, structuredClone(MAT)); GYM_DRAWN.on = true; return () => { Object.assign(GYM_STAGE, was); GYM_DRAWN.on = false; delete GYM_DRAWN.hit; }; },
  "pool-hall": () => { TABLE_SHOT.stage = () => { const p = TABLE_NOW.eye.copy(TABLE_EYE.pos); const l = TABLE_EYE.look.clone(); if (innerWidth < innerHeight) { p.set(0.24, 4.45, 2.05); l.x = 0; } TABLE_NOW.x = p.x; return { ...TABLE_EYE, pos: p, look: l }; }; TABLE_SHOT.above = (w, h) => (w > 480 ? h * 0.135 : 0); TABLE_SHOT.below = (w, h) => (w > 480 ? h * 0.10 : 0); CABINET_LOOK.stepUp = true; return () => { delete TABLE_SHOT.stage; delete TABLE_SHOT.above; delete TABLE_SHOT.below; delete CABINET_LOOK.stepUp; }; },
};
/** The room `id` is drawn by us now (null: none). */
export function marks(id: string | null, o?: { tier: Tier; at: string }) {
  undo?.(); undo = id ? on[id]?.() ?? null : null;
  // (the museum's little cinema: its hall is ready while one is there)
  if (id === "museum" && o) { let close: (() => void) | null = null, gone = false; void import("./cinema").then((m) => { if (!gone) close = m.openHall(o.tier, o.at); }).catch((e) => console.warn("the cinema's hall", e)); undo = () => { gone = true; close?.(); }; }
}
/** The billiard table's cloth (rooms/billiards.ts): 1 while a game is on, whose lens is closed further than the room's: the cloth would be too dark for it. */
export { FELT } from "./felt";
