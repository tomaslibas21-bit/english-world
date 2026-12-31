// A room of the realistic look while it is being built: its shapes (kit.ts), lamps, windows, plants and pictures, as the
// room's own file puts them together (cafe.ts is the pattern). The floor's middle is 0, 0; the back wall is at -d/2, the
// front with the door at +d/2, exactly as in the game (world/interiors.ts), so everybody and everything keeps its place.
import type { Spot } from "../folk";
import { Kit, rng, type PieceOpts, type RGB, type V3 } from "../kit";
import { hex, mul } from "../street";
import type { Face } from "../town/plan";
import { atOnce } from "../turns";

export type Side = "back" | "front" | "left" | "right";
/** A lamp: where its light comes from, its colour and how strong it is (a 60 W bulb's light is about 9). */
export interface Lamp { p: V3; power: number; color?: RGB; r?: number }
/** An opening in a wall. `x`: its left edge from the wall's left end, seen from inside; `y`: its lower edge. */
export interface Hole { x: number; y: number; w: number; h: number; /** how high the round top is */ arch?: number; /** an alcove instead: so deep, with a back of its own */ blind?: number }
export interface RoomSpec {
  id: string; /** which way the building looks in the town (plan.ts) */ face: Face; /** the ceiling's height */ h: number;
  /** the light map's size on computers (half of it on phones): 1024, or 2048 for the halls */ size?: number;
  /** a room's own three colours and ground for `pasta`, `pastaflor`, `ajedrez` (first and last), `talavera` */ palettes?: Record<string, RGB[]>;
  /** how far the film's eye opens (4.2): higher = brighter */ exposure?: number; /** how bright the street is behind the windows (1.5; 1 = as when one stands in it) */ outside?: number;
  /** how much further apart its light and dark are drawn (room.ts `DEEP`, 0.35); below 0: nearer to each other, as in a white, empty room full of daylight */ deep?: number;
  /** how rough its floor is against others of its kind (1; 0.5: waxed, the windows show in it) */ polish?: number;
  /** how much stronger the sky's light comes in than outdoors (5: as a photographer's lamp outside the window would help it) */ day?: number;
  /** the walls' sides through which one sees out, and how far off the houses there are (m) */ views?: Partial<Record<Side, number>>; /** a tree in leaf stands so many metres outside that side's windows (2.5 to 5): sunlit leaves before the street, drawn in the glass itself, no shapes, no new light */ trees?: Partial<Record<Side, number>>; /** instead of what stands there: a garden, its trees from so many metres on (park.ts) */ park?: Partial<Record<Side, number>>; /** the sea, the water's edge so many metres off (park.ts) */ sea?: Partial<Record<Side, number>>;
  /** Soft images of upright objects in a polished floor, set up before static geometry is released. */
  floorImages?(scene: import("three").Scene, group: import("three").Group): void;
  /** steam over what cooks there: where it leaves the pot (x, y, z), how wide and how high it goes, how thick it is (0 to 1) */ steam?: [number, number, number, number, number, number][];
  /** all that stands in it. (`*build` with a `yield` between its parts: one may be walking up to its door, or flying to it. tools/real/room_steps.mjs puts them in.) */ build(R: RoomSet): void | Generator<void, void>; /** the guests (folk.ts); those one talks to come from the game */ people?: Spot[];
  /** the chair the learner sits down on to talk to somebody who sits (x, z, the way it looks, how high) */ chairs?: Record<string, [number, number, number, number]>;
  /** who sits or stands turned another way than the game has them (0 looks to +z): their chair here is turned, too */ faces?: Record<string, number>;
  /** Eyes on a video screen in this room, by speaker. */ screens?: Record<string, [number, number, number]>;
  /** where one stops to talk to somebody, when the game sends one behind their desk (x, z) */ stands?: Record<string, [number, number]>;
  /** staff of the game with one line to say (world/roomPeople.ts `says`) who work at another place in this look (x, z, which way they face); one of `people` stands there */ staff?: Record<string, [number, number, number]>;
}
/** All of it in one go (room.ts goes through it bit by bit). */
export const fill = (spec: RoomSpec, R: RoomSet) => { const w = spec.build(R); if (w) atOnce(w); };
/** Draws a picture; a long one as a `function*` that pauses (`yield`) every few rows or strokes. */
export type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void | Generator<void, void>;
/** The sheet every picture, board and label of the room is drawn on. */
const SHEET = 4096;
export class RoomSet {
  /** Choose curves for this screen after packing the light map. */
  detail?: (phone: boolean) => Generator<void, void>;
  readonly k = new Kit(); readonly lamps: Lamp[] = []; readonly pics: { x: number; y: number; w: number; h: number; draw: Draw }[] = []; readonly glass: { side: Side; p: V3; u: V3; v: V3 }[] = [];
  /** what else stands in the way of whoever walks here (x0, z0, x1, z1), besides what the game itself knows */ readonly solids: number[][] = [];
  /** walls inside the room that keep the camera out (x0, z0, x1, z1, height, and where it begins if not on the ground: a loft) */ readonly tall: number[][] = [];
  /** the same for cupboards, machines and stalls, worked out from the shapes (tall.json): only the camera behind the learner keeps off them */ readonly wide: number[][] = [];
  /** ceiling fans: their blades turn */ readonly fans: { x: number; y: number; z: number; tint: RGB; /** how much bigger than a household fan: turns slower */ s?: number }[] = []; readonly r = rng(7);
  private row = { x: 4, y: 4, h: 0 }; private same = new Map<string, [number, number, number, number]>();
  constructor(readonly spec: RoomSpec, readonly w: number, readonly d: number) { this.k.edge = 0.3; this.k.rims = true; this.k.inside = [w, d]; }
  get h() { return this.spec.h; }
  /** A picture on the room's sheet: `w` by `h` metres at `px` pixels a metre (computers; half on phones); drawn once for the same `key`.
   *  Gives the place to hand to a piece of the material `pic` (`pic-gloss` behind glass): k.rect("pic", …, { pic: R.pic(…) }). */
  pic(w: number, h: number, draw: Draw, px = 300, key?: string): [number, number, number, number] {
    const old = key && this.same.get(key); if (old) return old; const W = Math.min(SHEET - 8, Math.max(8, Math.round(w * px))), H = Math.min(SHEET - 8, Math.max(8, Math.round(h * px))), q = this.row; if (q.x + W + 4 > SHEET) { q.x = 4; q.y += q.h + 4; q.h = 0; } if (q.y + H + 4 > SHEET) throw new Error(`${this.spec.id}: the sheet of pictures is full`);
    const o: [number, number, number, number] = [(q.x + 0.5) / SHEET, 1 - (q.y + H - 0.5) / SHEET, (q.x + W - 0.5) / SHEET, 1 - (q.y + 0.5) / SHEET]; this.pics.push({ x: q.x, y: q.y, w: W, h: H, draw }); q.x += W + 4; q.h = Math.max(q.h, H); if (key) this.same.set(key, o); return o;
  }
  /** Draws the sheet `size` pixels wide, only as high as it is used; `k`: how much higher the whole one would be. */
  /** (it pauses after each of them, and within the long ones: together they are a third of a second of drawing and more, and somebody may be running past outside) */
  *sheet(size: number): Generator<void, { canvas: HTMLCanvasElement; k: number }> { const canvas = document.createElement("canvas"), q = size / SHEET, used = Math.min(SHEET, Math.ceil((this.row.y + this.row.h + 4) / 16) * 16); canvas.width = size; canvas.height = Math.max(4, Math.round(used * q)); const g = canvas.getContext("2d")!; for (const p of this.pics) { yield; g.save(); g.setTransform(q, 0, 0, q, p.x * q, p.y * q); g.beginPath(); g.rect(-2, -2, p.w + 4, p.h + 4); g.clip(); const w = p.draw(g, p.w, p.h); if (w) yield* w; g.restore(); } return { canvas, k: SHEET / used }; }
  /** Goes to a wall: x along it from its left end as one looks at it from inside, y up, z out of it into the room. */
  wall(side: Side, fn: (k: Kit, len: number) => void) { const { w, d } = this, [x, z, r, l] = ({ back: [-w / 2, -d / 2, 0, w], right: [w / 2, -d / 2, -Math.PI / 2, d], left: [-w / 2, d / 2, Math.PI / 2, d], front: [w / 2, d / 2, Math.PI, w] } as Record<Side, number[]>)[side]; this.k.at(x, 0, z, r, () => fn(this.k, l)); }
  lamp(p: V3, power: number, color: RGB = [1, 0.76, 0.52], r = 0.05) { this.lamps.push({ p: this.k.place(p).p, power, color, r }); }
}
export { hex, mul, type PieceOpts, type RGB, type V3 };
