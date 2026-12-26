// Maple Harbor Airport. The vault, glass ridge and apron follow the shared plan.
// The carved gulls turn from the entrance towards the plane.
import type { Spot } from "@/game/real/folk";
import { type Kit, type V3, rng } from "@/game/real/kit";
import { restroom } from "@/game/real/rooms/art";
import { HARBOR, milkPendant } from "../maple/in-parts";
import { coastChart } from "../maple/in-art";
import { harborPainting } from "../maple/in-coast";
import { muffin, paperCup, mapleSyrup, croissant, cookie } from "../maple/in-food";
import { asters } from "../maple/in-garden";
import { imprint, terminal } from "../maple/r2-lettering";
import { bagLabel, passPrint, printerStock, way, both, flights, stars, grass, flowers, compass, gull } from "../maple/r-airport";
import { BRASS, WHITE, cafeTable, caneChair, cup, drumTable, floorLamp, framed, jar, napkins, plate, posy, pot, rattanChair, shelf, socket, sofa, till } from "@/game/real/rooms/furniture";
import { bottle, labels } from "@/game/real/rooms/goods";
import { fern, fig, within } from "@/game/real/rooms/greens";
import { bin, exitSign, powerStrip, handCard } from "@/game/real/rooms/details";
import { cardReader, leaflets, papers } from "@/game/real/rooms/halls";
import { SANS, SERIF, fit, menu, plaque, sign } from "@/game/real/rooms/letters";
import { espresso, grinder } from "@/game/real/rooms/machines";
import { door, entrance, leaf, wall, windowIn } from "@/game/real/rooms/parts";
import { onFloor, onWall, shade } from "@/game/real/rooms/years";
import { hex, mul, type Draw, type Hole, type RGB, type RoomSet, type RoomSpec } from "@/game/real/rooms/set";
import { board, curve, disc, rod, soft } from "@/game/real/rooms/shapes";
import { COAL, STEEL, belts as posts, formScreen, hang, icon, keyboard, monitor, rowSeats, suitcase, type Bag } from "@/game/real/rooms/travel";

const LIME = hex("#f5eee0"), OAK: RGB = hex("#8a7767"), BRONZE = hex("#2b2622"), NAVY = HARBOR.navy, DEEP = hex("#162737"), RUSSET = HARBOR.madder, STONE = hex("#efe6d6"), SAND = hex("#d9c4a0"), SAGE = hex("#a7b596"), LINEN = hex("#e9dfcc"), CORAL = hex("#d8694a"), AMBER = hex("#e8a33d");
const townMap = coastChart(), poster = harborPainting("Maple Harbor", 41);
/** The vault: how high the walls go, and its ridge. */
const E = 4.7, TOP = 8.5, HD = 13, SKY = 1.75, P = Math.PI;
const vault = (z: number, up = 0) => E + (TOP - E) * Math.sqrt(Math.max(0, 1 - (z / (HD + 0.02)) ** 2)) + up;
/** The middles of the eleven bays between the bent beams. */
const BAYS = Array.from({ length: 11 }, (_, i) => -20 + i * 4), RIBS = Array.from({ length: 10 }, (_, i) => -18 + i * 4);

const at = (who: string, x: number, z: number, rot: number, move: string, seat: number | undefined, wear: Spot["wear"], more: Partial<Spot> = {}): Spot => ({ who, x, z, rot, move, ...(seat ? { seat } : {}), t: (x * 7 + z * 3 + 90) % 9, wear, ...more });
const people: Spot[] = [
  // in line at the airline's counter, and at immigration's second desk
  at("ana", 6.9, -5.6, P, "wait", undefined, { top: "#efe4d0", bottom: "#4a5560" }), at("mark", 7.35, -4.5, P + 0.1, "shift", undefined, { top: "#7f93a0", bottom: "#d8cbb2" }, { hold: "phone" }), at("sophie", -12, -5.85, P, "hip", undefined, { top: "#d8694a", bottom: "#efe4d2", hair: "#5e4a3a" }), at("rene", -12, -8.75, 0, "wait", undefined, { top: "#2f4a5c", bottom: "#26303a", skin: "#8a5a3c" }), at("frank", -12.9, -4.55, P - 0.15, "shift", undefined, { top: "#e6dcc8", bottom: "#5a6a78" }),
  // waiting for their suitcases
  at("pili", -12.4, 4.4, P, "wait", undefined, { top: "#8fa39a", bottom: "#efe4d2" }), at("luis", -11.6, 4.55, P + 0.35, "talkA", undefined, { top: "#efe7d6", bottom: "#4a5560", skin: "#a8734b" }), at("maggie", -16.4, 0.45, 0.2, "hip", undefined, { top: "#d9c4a0", bottom: "#6f7a56" }),
  // the taxi and tour desk, the souvenir stand, the café
  at("beto", -8.6, 8.55, 0, "wait", undefined, { top: "#1f6f6a", bottom: "#26303a", skin: "#8a5a3c" }), at("ines", 8.6, 6.62, 0, "wait", undefined, { top: "#d8694a", bottom: "#e6dcc8", skin: "#a8734b" }), at("vera", 11.0, -12.1, 0, "wait", undefined, { top: "#efe4d2", bottom: "#2b2622", hair: "#1f1a17" }), at("lucy", 10.62, -9.1, -P / 2, "sit", 0.455, { top: "#e8c9a0", bottom: "#4a5560" }),
  // the gate
  at("luis", 16.4, 1.02, 0, "sit", 0.42, { top: "#6f7a56", bottom: "#d8cbb2" }), at("ana", 17.6, 1.02, 0, "sitTalk", 0.42, { top: "#c98263", bottom: "#4a4a44", skin: "#c08a60" }), at("sophie", 20.1, 1.02, 0, "sit", 0.42, { top: "#efe6d4", bottom: "#8a5a44", hair: "#2b1d16", skin: "#a8734b" }), at("rene", 19.4, 4.02, 0, "sitTalk", 0.42, { top: "#e9e2cf", bottom: "#35506e" }), at("pili", 20.0, 4.02, 0, "sitTalk", 0.42, { top: "#7d9a6a", bottom: "#efe4d2" }),
  at("frank", 13.6, 9.0, 0, "sit", 0.42, { top: "#dfe3e0", bottom: "#4a3a30" }), at("maggie", -12.6, 5.42, P, "sit", 0.42, { top: "#efe4d2", bottom: "#c98263" }), at("mark", 13.35, 3.1, P, "wait", undefined, { top: "#f2ead8", bottom: "#3a4048", skin: "#8a5a3c" }), at("beto", 21.0, 7.8, -P / 2, "sit", 0.38, { top: "#8a9a6e", bottom: "#e6dcc8" }),
];

export const airport: RoomSpec = {
  id: "airport", face: "w", h: 8.75, size: 2048, views: { front: 32, right: 26, back: 60 }, people, day: 9, exposure: 4.5, outside: 1.27, deep: 0.06, polish: 0.3,
  staff: { airport_coffee: [11.0, -12.1, 0] }, // (the live game has a stand of its own by the gate; here she keeps the coffee shop)
  build,
};
/** It is put together while the first flight is on the screen: a pause wherever a picture may come between. */
function* build(R: RoomSet): Generator<void, void> {
  const { k, w, d } = R;
  // ---- the shell
  yield; const inn = entrance(R, { w: 2.4, h: 2.7, frame: BRONZE, leaf: BRONZE, mat: hex("#3a3a34") }), bay = (c: number, y: number, h: number, bw = 3.4): Hole => ({ x: c + 22 - bw / 2, y, w: bw, h }), front: Hole[] = [{ x: 20.3, y: 2.98, w: 3.4, h: 1.4 }, ...[-16, -12, -8, -4, 4, 8, 12, 16].map((c) => bay(c, 0.45, 3.93))], back: Hole[] = [...[-20, -16, -12, -8, -4, 0, 4, 8].map((c) => bay(c, 0.24, 4.14)), bay(16, 3.05, 1.33), bay(12, 3.35, 1.03), bay(20, 0.02, 4.36)], right: Hole[] = [0, 1, 2, 3].map((i) => ({ x: 0.75 + i * 6.3, y: 0.24, w: 5.6, h: 4.14 })), L = { mat: "beadboard", tint: LIME, top: E, skirt: { h: 0.16, tint: hex("#cbbfa8"), mat: "marble" }, crown: null, lm: 7 };
  yield; wall(R, "front", [inn, ...front], L); yield; wall(R, "back", back, L); yield; wall(R, "right", right, L); yield; wall(R, "left", [], L);
  yield; for (const q of front) { yield; windowIn(R, "front", q, { frame: HARBOR.putty, panes: q.h > 2 ? [3, 3] : [3, 1], sill: q.h > 2 ? 0.06 : undefined, sillMat: "marble", sillTint: STONE }); } for (const q of right) { yield; windowIn(R, "right", q, { frame: HARBOR.putty, panes: [4, 3], sill: 0.05, sillMat: "marble", sillTint: STONE }); } for (const q of back) { yield; apronGlass(R, q); }
  yield; yield* roof(R); yield; yield* ground(R); yield; yield* outside(R); yield; yield* flock(R); yield;
  yield; for (const x of [-12.6,-5.42,5.42,12.6]) milkPendant(R,x,4.91,2.25,1.35,12,vault(2.25));
  yield; for (const x of [-16,-12,4,8]) milkPendant(R,x,2.68,-9.6,.92,6,vault(-9.6));
  yield;
  // Three views of the coast in the arrivals hall.
  yield; R.wall("left", () => {
    for (let i=0;i<3;i++) framed(k,4.5+8.5*i,2.35,7.76,3.54,R.pic(7.76,3.54,harborPainting(i===1?"Maple Harbor":"",24+i),122),OAK,{f:.064});
  });
  // ---- arrivals: immigration, the belt, lost luggage, customs, taxis and tours
  yield; yield* screenWall(R, -18.1, -9.9, 2.9); yield; yield* immigration(R); yield; yield* belt(R); yield; yield* lost(R); yield; yield* customs(R); yield; yield* tours(R); yield;
  // ---- departures: the airline, the café, the restrooms, security, the gate
  yield; yield* screenWall(R, 2.6, 9.4, 2.9); yield; yield* airline(R); yield; yield* cafe(R); yield; yield* restrooms(R); yield; yield* security(R); yield; yield* gate(R); yield; yield* stand(R); yield;
  // ---- the middle: where the ways part
  yield; yield* fork(R); yield; yield* planter(R, -12.6, 6.6, 1); yield; yield* planter(R, 14.6, 7.6, 2); yield; yield* welcome(R); R.wall("front", () => exitSign(R, 22, 2.84, { w: 0.4 })); yield; bin(R, -6.4, 11.35, P, "swing"); yield; bin(R, 11.2, 11.35, P, "swing"); yield; powerStrip(k, 20.9, 3.6, P / 2, [[0.5, -0.4], [-0.6, -0.5]]); yield; k.with({ pc: true }, () => staff(R)); yield; // (phones leave the small things out)
  // ---- plants, lamps, small things
  yield; const IN = [-w / 2 + 0.05, -d / 2 + 0.05, w / 2 - 0.05, d / 2 - 0.05]; for (const [x, z, h, s, t] of [[-20.5, 11, 2.7, 4, RUSSET], [20.5, 11, 2.7, 7, STONE], [-3.5, 11.4, 1.75, 11, STONE], [3.5, 11.4, 1.75, 13, RUSSET], [-1, -11.5, 2.3, 17, STONE]] as [number, number, number, number, RGB][]) { const r = h > 2.5 ? 0.38 : 0.29; pot(k, x, z, r, r * 1.45, t); within(k, IN, () => fig(k, x, r * 1.36, z, h - r, s, { leaf: .18 })); yield; }
  yield; R.wall("front", () => { for (const [x, t] of [[2, 0], [42, 1]] as [number, number][]) framed(k, x, 1.95, 2.3, 1.5, R.pic(2.3, 1.5, t ? townMap : poster, 300), OAK, { f: 0.035, mount: 0 }); });
}

// ---------------------------------------------------------------------------------------------- the shell
/** The vault: bent beams that come up from the floor, painted boards between them, sky along the ridge, slats in the ends. */
function* roof(R: RoomSet): Generator<void, void> {
  const { k, w } = R, hw = w / 2, r = rng(3), N = 9, a0 = Math.asin(SKY / HD), ang = (s: number, i: number) => s * (P / 2 - ((P / 2 - a0) * i) / N), pt = (a: number, up = 0): [number, number] => [Math.sin(a) * HD, E + (TOP - E + up) * Math.cos(a) + (Math.abs(Math.sin(a)) > 0.999 ? 0 : 0)];
  // (z grows from row to row, so one sees them from below)
  yield; for (const s of [-1, 1]) for (let i = 0; i < N; i++) { let A = pt(ang(s, i)), B = pt(ang(s, i + 1)); if (A[0] > B[0]) [A, B] = [B, A]; const M = pt((Math.asin(A[0] / HD) + Math.asin(B[0] / HD)) / 2); for (let b = 0; b < 11; b++) { const x0 = b === 0 ? -hw - 0.3 : BAYS[b] - 1.95, x1 = b === 10 ? hw + 0.3 : BAYS[b] + 1.95; k.grid("boards", [A, M, B].map(([z, y]): V3[] => [[x0, y, z], [x1, y, z]]), { tint: mul(HARBOR.chalk, 0.94 + r() * 0.09), lm: 4.5, off: [r() * 3, r() * 3] }); } k.grid("hood", [A, B].map(([z, y]): V3[] => [[-hw - 0.5, y + 0.2, z], [hw + 0.5, y + 0.2, z]]), { tint: [0.3, 0.3, 0.3], lm: 0.05 }); }
  yield; for (const s of [-1, 1]) for (let i = 0; i <= N; i++) { const [z, y] = pt(ang(s, i)), [z1, y1] = pt(ang(s, i) - s * 0.02), T: V3 = [0, y1 - y, z1 - z], big = i === N || i === 0; board(k, "oak", [[-hw, y - (i ? 0.03 : -0.05), z], [0, y - (i ? 0.03 : -0.05), z], [hw, y - (i ? 0.03 : -0.05), z]], T, big ? 0.24 : 0.07, big ? 0.16 : 0.06, { tint: mul(OAK, big ? 0.9 : 0.98), lm: 4 }); }
  yield; for (const x of RIBS) { const path: V3[] = [[x, 0.3, HD - 0.2], [x, 2.5, HD - 0.2], [x, E - 0.2, HD - 0.2]]; for (let i = 1; i < 24; i++) { const a = P / 2 - (i / 24) * P; path.push([x, E + (TOP - E - 0.2) * Math.cos(a), Math.sin(a) * (HD - 0.2)]); } path.push([x, E - 0.2, -HD + 0.2], [x, 2.5, -HD + 0.2], [x, 0.3, -HD + 0.2]); board(k, "oak", path, [1, 0, 0], 0.22, 0.38, { tint: mul(OAK, 0.88 + r() * 0.12), lm: 5, rot: true, off: [r() * 4, r() * 4] }); for (const s of [-1, 1]) { k.box("steel", x, 0, s * (HD - 0.2), 0.27, 0.34, 0.43, { tint: BRONZE, lm: 5, bevel: 0.012 }); for (const y of [0.1, 0.24]) k.box("brass", x, y, s * (HD - 0.2) - s * 0.216, 0.03, 0.03, 0.012, { tint: BRASS, lm: 2, bevel: 0.004, skip: "" }); } }
  // the ridge: the sky, bars, and fins that cut the sun into stripes
  yield; k.grid("glow", [-1, 0, 1].map((s) => Array.from({ length: 12 }, (_, i): V3 => [-hw + (w * i) / 11, vault(s * SKY, 0.16), s * SKY])), { tint: [0.15, 0.36, 0.72], lm: 0.3, noCast: true }); for (let i = 0; i <= 44; i++) { const x = -hw + 0.5 + i * 0.98; if (RIBS.some((q) => Math.abs(q - x) < 0.3)) continue; k.box("oak", x, vault(0) - 0.24, 0, 0.05, 0.26, SKY * 2 - 0.1, { tint: OAK, lm: 4, skip: "ns" }); } k.box("steel", 0, vault(0) - 0.02, 0, w, 0.07, 0.06, { tint: BRONZE, lm: 2, skip: "ew" });
  // Steel rails below the roof fins carry the two heavy boards.
  yield; k.box("steel",14,8.225,.9,5.9,.04,.055,{tint:BRONZE,lm:3,skip:""});
  yield; for(const s of [-1,1]) {
    const z=-.65+s*Math.sin(.26)*3.32*.42;
    k.box("steel",11.26+s*Math.cos(.26)*3.32*.42,8.225,z,2.1,.04,.055,{tint:BRONZE,lm:3,skip:""});
  }
  // the two ends: slats of wood in front of the sky
  yield; for (const s of [-1, 1]) { const X = s * (hw + 0.12), hz = (y: number) => HD * Math.sqrt(Math.max(0, 1 - ((y - E) / (TOP - E)) ** 2)); k.grid("glow", Array.from({ length: 7 }, (_, j) => { const y = E + ((TOP - E) * j) / 6, q = hz(y) + 0.02; return (s > 0 ? [[X, y, -q], [X, y, q]] : [[X, y, q], [X, y, -q]]) as V3[]; }), { tint: [0.52, 0.72, 0.9], lm: 0.3, noCast: true }); for (let y = E + 0.16; y < TOP - 0.12; y += 0.215) { const q = hz(y) - 0.04; k.box("oak", s * (hw - 0.06), y, 0, 0.2, 0.032, q * 2, { tint: mul(OAK, 0.95 + r() * 0.1), lm: 3.5, skip: "ns", rot: true }); } for (const z of [-7.8, -2.6, 2.6, 7.8]) k.box("oak", s * (hw + 0.02), E, z, 0.09, vault(z) - E, 0.1, { tint: mul(OAK, 0.8), lm: 3, skip: "tb" }); k.box("oak", s * (hw - 0.09), E - 0.22, 0, 0.26, 0.28, R.d, { tint: mul(OAK, 0.9), lm: 6, skip: "ns", rot: true }); }
}
/** Glass towards the apron: slim bars, no picture behind it: what one sees stands outside (`outside`). */
function apronGlass(R: RoomSet, h: Hole) {
  R.wall("back", (k) => { const { x, y, w, h: H } = h, z = -0.24, q = { tint: HARBOR.cream, lm: 5 }, nx = H > 2 ? 5 : 3, gate = y < 0.1; for (const X of [x + 0.035, x + w - 0.035]) k.box("lacquer", X, y, z, 0.07, H, 0.09, { ...q, skip: "tb" }); for (const Y of [y, y + H - 0.07]) k.box("lacquer", x + w / 2, Y, z, w - 0.14, 0.07, 0.09, { ...q, skip: "ew" }); R.glass.push({ side: "back", p: k.place([x, y, -0.25]).p, u: [w, 0, 0], v: [0, H, 0] }); k.rect("pane", [x, y, z - 0.02], [w, 0, 0], [0, H, 0], { noCast: true, lm: 0.3 });
    if (gate) { const m = 2.5; k.box("lacquer", x + w / 2, m, z, w - 0.14, 0.08, 0.09, { ...q, skip: "ew" }); for (const s of [-1, 1]) { k.box("lacquer", x + w / 2 + s * 0.92, y, z, 0.07, H, 0.09, { ...q, skip: "tb" }); k.at(x + w / 2 + s * 0.88, 0.02, z + 0.01, s > 0 ? P : 0, () => leaf(k, 0.875, m - 0.03, BRONZE, true)); } return; }
    for (let i = 1; i < nx; i++) k.box("lacquer", x + (w * i) / nx, y + 0.07, z, 0.033, H - 0.14, 0.07, { ...q, skip: "tb" }); if (H > 2) for (const f of [.18,.34,.51,.68,.84]) k.box("lacquer", x + w / 2, y + H * f, z, w - 0.14, 0.028, 0.06, { ...q, skip: "ew" });
    if (y > 0.1) k.box("marble", x + w / 2, y - 0.035, -0.1, w + 0.08, 0.04, 0.42, { tint: STONE, lm: 9, bevel: 0.008, skip: "" }); });
}
/** Pale terrazzo with brass joints and a compass rose at the entrance. */
function* ground(R: RoomSet): Generator<void, void> {
  const k = R.k, D = { tint: [0.52, 0.47, 0.42] as RGB, lm: 9, noCast: true }, band = (x: number, z: number, a: number, b: number, y = 0.003) => { k.rect("granito", [x, y, z + b], [a, 0, 0], [0, 0, -b], D); for (const [X, Z, A, B] of a > b ? [[x, z - 0.012, a, 0.012], [x, z + b, a, 0.012]] : [[x - 0.012, z, 0.012, b], [x + a, z, 0.012, b]]) k.rect("brass", [X, y + 0.001, Z + B], [A, 0, 0], [0, 0, -B], { tint: [0.75, 0.56, 0.32], lm: 5, noCast: true }); };
  yield; { const Q = 1.5, A = R.w / 2, B = R.d / 2; k.grid("terracito", [[[-A, 0, B], [A, 0, B]], [[-A, 0, -B], [A, 0, -B]]], { uvs: [0, 0, R.w * Q, 0, 0, R.d * Q, R.w * Q, R.d * Q], lm: 15, noCast: true, tint: [1.12, 1.11, 1.08] }); } years(R); band(-21.2, -5.3, 42.4, 0.34); band(-21.2, 10.35, 19.4, 0.34); band(1.8, 10.35, 19.4, 0.34); for (const x of [-21.2, 20.86]) band(x, -4.96, 0.34, 15.31);
  // (its joints of brass are the floor's own)
  yield; const cx = 0, cz = 10.055, q = { noCast: true, lm: 14 }, U = 1.32; yield; disc(k, "brass", cx, 0.0035, cz, U + 0.02, { ...q, tint: [0.75, 0.56, 0.32], seg: 64 }); yield; disc(k, "granito", cx, 0.0045, cz, U, { ...q, tint: HARBOR.navy, seg: 64 }); yield; disc(k, "brass", cx, 0.0052, cz, U * 0.86 + 0.008, { ...q, tint: [0.75, 0.56, 0.32], seg: 64 }); yield; disc(k, "granito", cx, 0.006, cz, U * 0.86, { ...q, tint: [1.12, 1.04, 0.92], seg: 64 });
  yield; compass(k,cx,cz);
  // where one waits: a yellow line before immigration's desks
  yield; for (const x of [-16, -12]) { k.rect("lacquer", [x - 1.0, 0.0036, -5.02], [2, 0, 0], [0, 0, -0.1], { tint: hex("#e0a92e"), lm: 6, noCast: true }); k.rect("pic", [x - 0.95, 0.0036, -4.68], [1.9, 0, 0], [0, 0, -0.26], { pic: R.pic(1.9, 0.26, (g, W, H) => { g.fillStyle = "#e0a92e"; g.fillRect(0, 0, W, H); g.fillStyle = "#1d2a2a"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "Wait here", W / 2, H * 0.54, W * 0.94, H * 0.66, SANS, "800"); }, 220, "wait"), lm: 8, noCast: true }); }
}
/** A wall of slats, lower than the room, behind a row of counters. */
function* screenWall(R: RoomSet, x0: number, x1: number, h: number, z = -10.8): Generator<void, void> {
  const k = R.k, w = x1 - x0, c = (x0 + x1) / 2, r = rng(9); k.box("lacquer", c, 0, z, w - 0.04, h - 0.05, 0.1, { tint: hex("#d0c4b0"), lm: 7, skip: "b" }); k.box("oak", c, h - 0.05, z + 0.02, w, 0.05, 0.22, { tint: OAK, lm: 8, bevel: 0.008, skip: "" }); k.box("marble", c, 0, z + 0.02, w, 0.14, 0.2, { tint: STONE, lm: 6, bevel: 0.01 }); const n = Math.round(w / 0.135); for (let i = 0; i < n; i++) k.box("oak", x0 + (w * (i + 0.5)) / n, 0.14, z + 0.075, 0.06, h - 0.19, 0.05, { tint: mul(hex("#726557"), 0.93 + r() * 0.14), lm: 5, skip: "tbn", rot: true, off: [r() * 5, r() * 5] });
  yield; k.box("glow", c, h - 0.062, z + 0.112, w - 0.2, 0.01, 0.014, { tint: [.76, .52, .31], lm: 0.4, skip: "", noCast: true }); for (let x = x0 + 0.8; x < x1; x += 1.6) R.lamp([x, h - 0.12, z + 0.17], 5, [1, 0.78, 0.54]); R.solids.push([x0, z - 0.1, x1, z + 0.15]); R.tall.push([x0, z - 0.1, x1, z + 0.15, h]);
}
const PALEWOOD = hex("#ad9782");
/** A counter of the hall: slats of oak or painted boards under a stone top. x, z: its middle; its front looks to +z. */
function counter(k: Kit, x: number, z: number, w: number, d: number, o: { h?: number; panel?: RGB; tint?: RGB; back?: boolean } = {}) {
  const h = o.h ?? 1.08, F = z + d / 2, r = rng(Math.round(x * 10) + 400); k.box("rubber", x, 0, z - 0.02, w - 0.12, 0.1, d - 0.12, { tint: COAL, lm: 3, skip: "tb" }); k.box("lacquer", x, 0.1, z - 0.009, w - 0.03, h - 0.15, d - 0.06, { tint: hex("#393632"), lm: 6, skip: "t" });
  if (o.panel) { k.rect("beadboard", [x - w / 2 + 0.01, 0.1, F - 0.012], [w - 0.02, 0, 0], [0, h - 0.15, 0], { tint: o.panel, lm: 12 }); for (const s of [-1, 1]) k.rect("beadboard", s < 0 ? [x - w / 2 + 0.008, 0.1, z - d / 2 + 0.03] : [x + w / 2 - 0.008, 0.1, F - 0.02], [0, 0, s * -(d - 0.05)], [0, h - 0.15, 0], { tint: o.panel, lm: 9 }); } else { const n = Math.round(w / 0.1); for (let i = 0; i < n; i++) k.box("oak", x - w / 2 + (w * (i + 0.5)) / n, 0.1, F - 0.03, 0.093, h - 0.15, 0.036, { tint: mul(PALEWOOD, 0.9 + r() * 0.18), lm: 7, skip: "tbn", rot: true, off: [r() * 5, r() * 5] }); for (const s of [-1, 1]) for (let i = 0; i < Math.round(d / 0.11); i++) k.box("oak", x + s * (w / 2 - 0.012), 0.1, z - d / 2 + 0.05 + i * 0.105, 0.024, h - 0.15, 0.07, { tint: mul(o.tint ?? OAK, 0.9 + r() * 0.18), lm: 5, skip: s > 0 ? "tbw" : "tbe", rot: true, off: [r(), r()] }); }
  k.box("brass", x, 0.1, F - 0.004, w, 0.016, 0.014, { tint: BRASS, lm: 3, skip: "n" }); k.box("marble", x, h - 0.05, z, w + 0.07, 0.05, d + 0.07, { tint: hex("#bebdb0"), lm: 12, bevel: 0.01, skip: "" });
}

// ---------------------------------------------------------------------------------------------- arrivals
const words = (t: string) => sign(t);
const belts = (k:Kit,p:[number,number][]) => posts(k,p,{belt:DEEP});
const rear = way("Maple Harbor Airport", { icon: "plane" });
function* immigration(R: RoomSet): Generator<void, void> {
  const k = R.k; for (const [i, x] of [-16, -12].entries()) { counter(k, x, -7.5, 2.2, 1.4, { h: 1.02 }); const T = 1.02, F = -6.8;
    // a pane of glass with an opening for the passport, the desk number, a camera and a reader for the fingers
    for (const s of [-1, 1]) k.box("steel", x + s * 1.03, T, F - 0.14, 0.03, 0.92, 0.03, { tint: BRONZE, lm: 3, skip: "b" }); k.box("steel", x, T + 0.89, F - 0.14, 2.09, 0.03, 0.03, { tint: BRONZE, lm: 3, skip: "ew" }); k.rect("pane", [x - 1.02, T + 0.2, F - 0.14], [2.04, 0, 0], [0, 0.69, 0], { noCast: true, lm: 0.4 }); k.box("steel", x, T + 0.18, F - 0.14, 2.03, 0.02, 0.02, { tint: BRONZE, lm: 2, skip: "ew" });
    k.box("lacquer", x, T + 0.96, F - 0.14, 0.42, 0.34, 0.05, { tint: BRONZE, lm: 5, bevel: 0.008, skip: "" }); k.rect("pic", [x - 0.19, T + 0.98, F - 0.114], [0.38, 0, 0], [0, 0.3, 0], { pic: R.pic(0.38, 0.3, (g, w, h) => { g.fillStyle = "#e8a33d"; g.fillRect(0, 0, w, h); g.fillStyle = "#1d2a2a"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 ${h * 0.86}px ${SANS}`; g.fillText(String(i + 1), w / 2, h * 0.54); }, 320), lm: 10 }); k.rect("lacquer", [x + 0.19, T + 0.98, F - 0.166], [-0.38, 0, 0], [0, 0.3, 0], { tint: DEEP, lm: 4 });
    monitor(k, x + (i ? -0.55 : 0.55), T, -7.62, P + (i ? 0.35 : -0.35), { w: 0.46, h: 0.28, pic: R.pic(0.46, 0.28, formScreen(i), 420, "form" + i) }); keyboard(k, x + (i ? -0.5 : 0.5), T, -7.95, P); k.box("lacquer", x + (i ? 0.42 : -0.42), T, F - 0.32, 0.16, 0.07, 0.12, { tint: COAL, lm: 4, bevel: 0.01 }); k.rect("glow", [x + (i ? 0.42 : -0.42) - 0.05, T + 0.071, F - 0.28], [0.1, 0, 0], [0, 0, -0.07], { tint: [0.3, 1.1, 0.6], lm: 0.4, noCast: true }); rod(k, "lacquer", [[x + (i ? 0.75 : -0.75), T, F - 0.3], [x + (i ? 0.75 : -0.75), T + 0.3, F - 0.3], [x + (i ? 0.75 : -0.75), T + 0.46, F - 0.24]], 0.009, { tint: COAL, lm: 2 }); soft(k, "lacquer", x + (i ? 0.75 : -0.75), T + 0.44, F - 0.2, 0.09, 0.07, 0.07, { tint: COAL, lm: 3, e: 0.6, seg: 12, rows: 6 });
    k.box("paper", x + (i ? 0.1 : -0.12), T, -7.7, 0.21, 0.012, 0.29, { tint: WHITE, lm: 5 }); k.lathe("lacquer", x + (i ? 0.32 : -0.34), T, -7.78, [[0.018, 0], [0.02, 0.012], [0.01, 0.03], [0.016, 0.07], [0, 0.078]], 10, { tint: RUSSET, lm: 2 }); k.box("lacquer", x + (i ? 0.44 : -0.46), T, -7.8, 0.1, 0.012, 0.07, { tint: hex("#27324f"), lm: 2 }); if (i) k.box("leather", x - 0.1, T, -7.0, 0.125, 0.006, 0.09, { tint: hex("#2c4a3a"), lm: 3 }); }
  yield; for (const [i,x] of [-16,-12].entries()){
    const s=i?1:-1;
    k.box("brass",x,2.514,-10.694,1,.272,.012,{tint:BRASS,lm:4,skip:"n"});
    k.rect("pic",[x-.495,2.52,-10.687],[.99,0,0],[0,.26,0],{pic:R.pic(.99,.26,way(i?"All Passports":"U.S. Citizens"),440),lm:8,noCast:true});
    k.rect("pic",[x+s*.42-.07,1.043,-7.059],[.14,0,0],[0,.04,0],{pic:R.pic(.14,.04,plaque("Fingerprints","#1a2d42","#ede6d9",{border:null,size:.54}),1200,"prints"),lm:6,noCast:true});
    k.box("gloss",x+s*.75,1.483,-6.963,.03,.021,.009,{tint:hex("#171b26"),lm:2,bevel:.003});
  }
  yield; hang(R, -14, 3.12, -8.3, 0, 5.4, 0.92, way("Passport Control\nU.S. Citizens   |   All Passports", { icon: "passport" }), (_, z) => vault(z) - 0.02, { px: 235, back: rear, cable: true, frame: BRASS });
  yield; R.solids.push(...belts(k, [[-13.4, -4.1], [-13.4, -2.4], [-10.6, -2.4], [-10.6, -4.1]])); yield; suitcase(k, -11.55, 0, -5.75, 0.3, { tint: AMBER, pull: 0.34, h: 0.58 }); yield; suitcase(k, -13.35, 0, -4.62, -0.3, { tint: hex("#5d6b72"), kind: "cloth", pull: 0.32 });
  yield; for (const [x, s] of [[-19.3, 1], [-9.1, 1]]) flag(R, x, -11.6, s);
}
/** The flag hangs in loose folds on each side of the passport desks. */
function flag(R: RoomSet, x: number, z: number, s: number) {
  const k = R.k;
  k.lathe("brass", x, 0, z, [[0.24, 0], [0.24, 0.03], [0.2, 0.05], [0.05, 0.07], [0.03, 0.12]], 24, { tint: BRASS, lm: 5 }); k.tube("oak", [[x, 0.1, z], [x, 2.62, z]], 0.017, 9, { tint: mul(OAK, 0.6), lm: 3 }); k.lathe("brass", x, 2.6, z, [[0.02, 0], [0.034, 0.03], [0.02, 0.07], [0.0, 0.16]], 12, { tint: BRASS, lm: 2 });
  const pic = R.pic(1.14,.6,stars,260,"flag");
  const rows = Array.from({length:7},(_,j)=>Array.from({length:20},(_,m):V3=>{
    const u=m/19, v=j/6;
    return [x+s*(.017+u*(1.04+.08*v)), 1.91+.59*v-u*(.4+.053*Math.sin(10*u)), z+Math.sin(15*u+1.6*v)*(.066-.025*v)*Math.min(1,u*7)];
  }));
  for (const flip of [true,false]) k.grid("pic",rows,{pic,lm:8,flip});
}
/** The belt with the suitcases of the morning flights. */
const TRUNKS: (Bag & { u: number; r: number; o?: number })[] = [{ u: 0.03, r: 0.2, tint: CORAL, tag: true, flat: true }, { u: 0.095, r: 1.4, tint: hex("#2f5a78"), kind: "cloth", tag: true }, { u: 0.17, r: 0.3, tint: hex("#3a3f44"), kind: "duffel" }, { u: 0.235, r: 0.9, tint: hex("#dcd6c8"), tag: true, flat: true }, { u: 0.33, r: 1.9, tint: NAVY, tag: true, h: 0.7, w: 0.48 }, { u: 0.4, r: 1.3, tint: hex("#c9a273"), kind: "box", w: 0.46, h: 0.34, d: 0.34 }, { u: 0.48, r: 0.1, tint: hex("#7a2f3a"), kind: "cloth", flat: true, tag: true }, { u: 0.56, r: 0.4, tint: SAGE, tag: true, flat: true, h: 0.55 }, { u: 0.63, r: 1.2, tint: hex("#2a2d31"), tag: true }, { u: 0.72, r: 0.5, tint: AMBER, kind: "pack" }, { u: 0.79, r: 1.7, tint: hex("#e6b8a6"), tag: true, flat: true }, { u: 0.885, r: 0.25, tint: hex("#33402f"), kind: "duffel", w: 0.8 }, { u: 0.95, r: 1.5, tint: hex("#4a7f8c"), kind: "cloth", tag: true, h: 0.55 }];
function* belt(R: RoomSet): Generator<void, void> {
  const k = R.k, cx = -14, cz = 2.5, A = 2.88, Q = 1.18, L = 4 * A + 2 * P * Q, ring = (u: number, r: number): [number, number, number] => { let s = (((u % 1) + 1) % 1) * L; if (s < 2 * A) return [cx - A + s, cz + r, 0]; s -= 2 * A; if (s < P * Q) { const a = P / 2 - s / Q; return [cx + A + Math.cos(a) * r, cz + Math.sin(a) * r, s / Q]; } s -= P * Q; if (s < 2 * A) return [cx + A - s, cz - r, P]; s -= 2 * A; const a = -P / 2 - s / Q; return [cx - A + Math.cos(a) * r, cz + Math.sin(a) * r, P + s / Q]; }, N = 72, U = Array.from({ length: N + 1 }, (_, i) => i / N), loop = (r: number, y: number): V3[] => U.map((u) => { const [x, z] = ring(u, r); return [x, y, z]; });
  // (its side: a dark foot, a band of steel, a rubber edge)
  yield; const side = (mat: string, r0: number, y0: number, r1: number, y1: number, tint: RGB, lm = 7, inn = false) => k.grid(mat, inn ? [loop(r0, y0).reverse(), loop(r1, y1).reverse()] : [loop(r0, y0), loop(r1, y1)], { tint, lm }); side("rubber", Q - 0.1, 0, Q - 0.1, 0.09, COAL, 3); side("rubber", Q - .1, .09, Q - .015, .09, COAL, 3); side("brushed", Q - 0.015, 0.09, Q - 0.015, 0.37, [0.95, 0.95, 0.94]); side("brass", Q, 0.35, Q, 0.37, BRASS, 3); side("rubber", Q - 0.015, 0.37, Q + 0.02, 0.4, COAL, 4); side("rubber", Q + 0.02, 0.4, Q + 0.02, 0.44, COAL, 4); side("rubber", Q + 0.02, 0.44, Q - 0.05, 0.455, COAL, 5);
  // A continuous backing where the belt turns at the ends.
  yield; side("rubber",Q-.016,.43,.408,.43,COAL,3);
  // the plates of the belt, one over the next
  yield; const n = 58; for (let i = 0; i < n; i++) { const p = (u: number, r: number, y: number): V3 => { const [x, z] = ring(u, r); return [x, y, z]; }, a = i / n, b = (i + 1.12) / n; k.grid("rubber", [[p(a, Q - 0.05, 0.436), p(b, Q - 0.05, 0.447)], [p(a, 0.42, 0.436), p(b, 0.42, 0.447)]], { tint: mul([0.075, 0.077, 0.082], 0.85 + ((i * 7) % 5) * 0.08), lm: 6 }); }
  // the island: stone, slats, plants, and the sign on two posts
  yield; const I = 0.42; side("oak",I,.59,I+.03,.6,OAK,3); side("oak", I, 0.43, I, 0.62, OAK, 7); k.poly("marble", [cx, 0.62, cz], [1, 0, 0], [0, 0, -1], loop(I + 0.03, 0).slice(0, -1).map(([x, , z]): [number, number] => [x - cx, cz - z]), [Array.from({ length: 4 }, (_, i): [number, number] => [[-2.5, -0.24], [2.5, -0.24], [2.5, 0.24], [-2.5, 0.24]][i] as [number, number])], { tint: STONE, lm: 9 }); side("marble", I + 0.03, 0.6, I + 0.03, 0.62, STONE, 3); for (const s of [-1,1]) {
    k.rect("marble",[cx+s*2.5,.585,cz-s*.24],[0,0,s*.48],[0,.035,0],{tint:STONE,lm:6});
    k.rect("marble",[cx+s*2.5,.585,cz+s*.24],[-s*5,0,0],[0,.035,0],{tint:STONE,lm:6});
  }
  yield; k.rect("soil", [cx - 2.5, 0.585, cz + 0.24], [5, 0, 0], [0, 0, -0.48], { lm: 6 });
  yield; for (let i=0;i<9;i++) {
    if (i%2===1) yield;
    const x = cx-2.25+i*.56+(i===1?.09:i===7?-.09:0);
    if (i%3===1) flowers(k,x,.585,cz,.78,i+3);
    else grass(k,x,.585,cz,.5+(i%2)*.12,i+5);
  }
  yield; for (const s of [-1, 1]) k.box("steel", cx + s * 1.55, 0.55, cz, 0.06, 2.0, 0.06, { tint: BRONZE, lm: 4, skip: "b" }); const W = 3.9, H = 0.82, Y = 2.5, sig = R.pic(W, H, way("Baggage Claim\nFlight 482 from New York", { icon: "case" }), 270); k.box("lacquer", cx, Y - 0.02, cz, W + 0.04, H + 0.04, 0.08, { tint: BRONZE, lm: 5, bevel: 0.008, skip: "" }); for (const f of [1, -1]) k.at(cx, Y, cz, f > 0 ? 0 : P, () => k.rect("pic", [-W / 2, 0, 0.0412], [W, 0, 0], [0, H, 0], { pic: sig, lm: 11, noCast: true }));
  yield; for (const t of TRUNKS) { yield; const [x, z, a] = ring(t.u, (Q + 0.4) / 2 + 0.0 + (t.o ?? 0)); suitcase(k, x, 0.45, z, a + t.r, t); }
  // carts, one pushed into the next, by the painted wall
  yield; for (let i = 0; i < 4; i++) trolley(k, -20.7, 7.4 - i * 0.36, 0); R.solids.push([-21.05, 5.5, -20.35, 7.95]); yield; suitcase(k, -11.0, 0, 4.85, 0.5, { tint: hex("#2f5a78"), pull: 0.36 });
}
/** A cart for luggage: a rack on three wheels, its handle to -z. */
function trolley(k: Kit, x: number, z: number, rot: number) { k.at(x, 0, z, rot, () => { const q = { tint: STEEL, lm: 2.5 }; for (const s of [-1, 1]) { k.tube("brushed", curve([[s * 0.33, 0.19, 0.52], [s * 0.33, 0.18, -0.2], [s * 0.32, 0.22, -0.44], [s * 0.32, 0.7, -0.52], [s * 0.32, 0.98, -0.56], [s * 0.3, 1.04, -0.62]], 4), 0.021, 10, q); k.tube("steel", [[s * 0.3, 0.42, -0.45], [s * 0.3, 0.16, -0.32]], 0.01, 5, q); k.with({ pc: true }, () => { for (const y of [0.76, 0.84, 0.92]) k.tube("brushed", [[s * 0.3, y, -0.54], [s * 0.28, y, -0.72], [0, y, -0.74]], 0.006, 5, q); }); for (const z of [-0.40, 0.44]) { k.tube("rubber", [[s * 0.3 - 0.017, 0.075, z], [s * 0.3 + 0.017, 0.075, z]], 0.075, 16, { tint: COAL, lm: 2 }); k.box("brushed", s * 0.3, 0.06, z, 0.075, 0.12, 0.03, { tint: STEEL, lm: 2, bevel: 0.006 }); } } for (const [y, z0] of [[0.18, 0.42], [0.175, 0.2], [0.17, 0], [0.18, -0.24], [0.42, -0.45], [0.72, -0.505]]) k.tube("steel", [[-0.3, y, z0], [0.3, y, z0]], 0.011, 6, q); k.tube("rubber", [[-0.32, 1.0, -0.56], [0.32, 1.0, -0.56]], 0.022, 9, { tint: NAVY, lm: 3 }); k.box("lacquer", 0, 0.74, -0.522, 0.44, 0.17, 0.012, { tint: NAVY, lm: 4, skip: "" }); }); }
/** The heavier cart of the first metres: tubes of steel bent round, a basket under its handle, black wheels in their forks. The handle to -z. */
function oldCart(k: Kit) {
  const q = { tint: [0.80, 0.79, 0.76] as RGB, lm: 4 }, y = 0.21, a = 0.3, m = "brushed";
  k.tube(m, curve([[-a, y, -0.44], [-a, y, 0.1], [-a * 0.97, y, 0.42], [-a * 0.7, y, 0.58], [0, y, 0.62], [a * 0.7, y, 0.58], [a * 0.97, y, 0.42], [a, y, 0.1], [a, y, -0.44]], 5), 0.021, 12, q); for (const z of [-0.44, -0.1, 0.24]) k.tube(m, [[-a, y, z], [a, y, z]], 0.014, 8, q); for (let i = 0; i < 6; i++) { const x = -0.2 + i * 0.08; k.tube("steel", [[x, y + 0.012, -0.44], [x, y + 0.012, 0.59 - Math.abs(x) * 0.12]], 0.0055, 6, q); }
  // the uprights go up, bend back and meet in the handle
  k.tube(m, curve([[-a, y - 0.03, -0.44], [-a, 0.5, -0.47], [-a, 0.9, -0.5], [-a, 1.02, -0.54], [-a * 0.97, 1.08, -0.66], [-a * 0.8, 1.09, -0.78], [0, 1.09, -0.82], [a * 0.8, 1.09, -0.78], [a * 0.97, 1.08, -0.66], [a, 1.02, -0.54], [a, 0.9, -0.5], [a, 0.5, -0.47], [a, y - 0.03, -0.44]], 5), 0.021, 12, q); k.tube("rubber", curve([[-a * 0.985, 1.07, -0.63], [-a * 0.8, 1.09, -0.78], [0, 1.09, -0.82], [a * 0.8, 1.09, -0.78], [a * 0.985, 1.07, -0.63]], 5), 0.0265, 12, { tint: COAL, lm: 4 }); k.tube(m, [[-a, 0.93, -0.505], [a, 0.93, -0.505]], 0.014, 8, q);
  // the lattice at the back, the basket
  for (let i = 0; i < 9; i++) { const x = -a + (i + 0.5) * (a * 2 / 9); k.tube("steel", [[x, y, -0.445], [x, 0.92, -0.503]], 0.0032, 5, q); } for (let i = 0; i < 9; i++) { const v = y + 0.07 + i * 0.075; k.tube("steel", [[-a, v, -0.45 - (v - y) * 0.075], [a, v, -0.45 - (v - y) * 0.075]], 0.0032, 5, q); }
  const rim = (Y: number, s: number): V3[] => [[-0.26 * s, Y, -0.51], [-0.25 * s, Y, -0.51 - 0.25 * s], [0.25 * s, Y, -0.51 - 0.25 * s], [0.26 * s, Y, -0.51]]; for (const [Y, s, r] of [[0.93, 1, 0.006], [0.88, 0.97, 0.003], [0.83, 0.94, 0.003], [0.775, 0.9, 0.005]]) k.tube("steel", rim(Y, s), r, 6, q); for (let i = 0; i < 17; i++) { const t = (i / 16) * 3, j = Math.min(2, Math.floor(t)), f = t - j, P0 = rim(0.93, 1), P1 = rim(0.775, 0.9), at2 = (p: V3[]): V3 => [p[j][0] + (p[j + 1][0] - p[j][0]) * f, p[j][1], p[j][2] + (p[j + 1][2] - p[j][2]) * f]; k.tube("steel", [at2(P0), at2(P1)], 0.003, 5, q); } for (let i = 0; i < 6; i++) k.tube("steel", [[-0.2 + i * 0.08, 0.775, -0.5], [-0.2 + i * 0.08, 0.775, -0.735]], 0.003, 5, q);
  k.box("gloss", 0.03, 0.66, -0.462, 0.17, 0.12, 0.006, { tint: hex("#efeade"), lm: 5, bevel: 0.002, skip: "" }); k.box("lacquer", 0.03, 0.735, -0.4585, 0.15, 0.022, 0.002, { tint: hex("#2f6f68"), lm: 2, skip: "" });
  // wheels: a tyre, a disc of steel, the fork
  for (const [x, z] of [[-a, -0.4], [a, -0.4], [-a * 0.86, 0.42], [a * 0.86, 0.42]]) { k.lathe("steel", x, 0.17, z, [[0.0, 0], [0.034, 0], [0.034, 0.03], [0, 0.03]], 14, { ...q, lm: 2 }); for (const s of [-1, 1]) k.box(m, x + s * 0.026, 0.07, z, 0.006, 0.11, 0.05, { ...q, bevel: 0.002, skip: "" }); k.tube("rubber", [-1, -0.6, 0.6, 1].map((u): V3 => [x + u * 0.018, 0.082, z]), (t) => (t < 0.05 || t > 0.95 ? 0.072 : 0.082), 26, { tint: [0.011, 0.011, 0.012], lm: 3 }); k.tube(m, [[x - 0.0195, 0.082, z], [x + 0.0195, 0.082, z]], 0.032, 18, { ...q, lm: 2 }); k.tube("steel", [[x - 0.034, 0.082, z], [x + 0.034, 0.082, z]], 0.011, 8, { tint: [0.3, 0.3, 0.3], lm: 1 }); }
}
/** An old case of blue leather that has seen much: a lid with its seam, brown corners rubbed pale, a lock, a handle. */
function oldCase(k: Kit, x: number, y: number, z: number, rot: number) { k.at(x, y, z, rot, () => { const w = 0.52, h = 0.56, NAVY: RGB = [0.022, 0.038, 0.085], BROWN: RGB = [0.16, 0.085, 0.04]; for (const [s, d] of [[-1, 0.13], [1, 0.115]]) soft(k, "lacquer", 0, 0, s * d * 0.51, w, h, d, { tint: NAVY, lm: 12, e: 0.16, ev: 0.16, seg: 34, rows: 12 }); k.box("brass", 0, 0.012, 0.002, w - 0.02, h - 0.022, 0.007, { tint: mul(BRASS, 0.6), lm: 4, bevel: 0.003, skip: "" });
  for (const sx of [-1, 1]) for (const sy of [0, 1]) for (const [sz, d] of [[-1, 0.13], [1, 0.115]]) soft(k, "leather", sx * (w / 2 - 0.036), sy ? h - 0.074 : -0.002, sz * (d - 0.036), 0.078, 0.078, 0.078, { tint: BROWN, lm: 4, e: 0.45, ev: 0.45, seg: 14, rows: 8 }); for (const u of [-0.15, 0.15]) k.box("leather", u, 0.004, 0.0, 0.034, h - 0.002, 0.249, { tint: mul(NAVY, 0.6), lm: 5, bevel: 0.006, skip: "b" }); for (const u of [-0.15, 0.15]) k.box("brass", u, h - 0.13, 0.128, 0.042, 0.034, 0.006, { tint: BRASS, lm: 2, bevel: 0.002, skip: "" }); k.tube("leather", curve([[-0.07, h - 0.004, 0], [-0.06, h + 0.032, 0], [0, h + 0.042, 0], [0.06, h + 0.032, 0], [0.07, h - 0.004, 0]], 5), 0.0115, 10, { tint: BROWN, lm: 3 }); for (const u of [-0.07, 0.07]) k.box("brass", u, h - 0.002, 0, 0.03, 0.01, 0.022, { tint: BRASS, lm: 1, bevel: 0.002, skip: "b" }); }); }
/** A travelling bag of brown canvas, sunk in where it isn't full, with straps and ends of leather and its label. */
function oldBag(k: Kit, x: number, y: number, z: number, rot: number) { k.at(x, y, z, rot, () => { const L = 0.58, H = 0.31, D = 0.3, CAN: RGB = [0.50, 0.37, 0.23], BROWN: RGB = [0.17, 0.075, 0.035], sag = (p: V3): V3 => { const u = p[0] / (L / 2), v = p[1] / H; return [p[0] * (1 - 0.05 * v), p[1] - 0.035 * v * v * (1 - u * u) - 0.012 * v * Math.sin(u * 7 + 1), p[2] * (1 + 0.04 * Math.sin(u * 9 + v * 5) - 0.12 * v * v)]; }; soft(k, "wool", 0, 0, 0, L, H, D, { tint: CAN, lm: 15, e: 0.42, ev: 0.62, seg: 44, rows: 14, at: sag });
  for (const u of [-0.13, 0.13]) { const ring = Array.from({ length: 19 }, (_, i): V3 => { const t = (i / 18) * P, c = Math.cos(t), s = Math.sin(t), e = (v: number) => Math.sign(v) * Math.abs(v) ** 0.62; return [u, 0.012 + e(s) * (H - 0.035 * (1 - (u / 0.29) ** 2)), e(c) * (D / 2 + 0.004)]; }); board(k, "leather", ring, [1, 0, 0], 0.03, 0.006, { tint: BROWN, lm: 5 }); } for (const s of [-1, 1]) k.tube("leather", curve([[-0.13, H * 0.72, s * 0.125], [-0.12, H + 0.02, s * 0.1], [-0.07, H + 0.085, s * 0.045], [0, H + 0.1, s * 0.035], [0.07, H + 0.085, s * 0.045], [0.12, H + 0.02, s * 0.1], [0.13, H * 0.72, s * 0.125]], 5), 0.0085, 8, { tint: BROWN, lm: 3 }); k.tube("brass", [[-0.24, H - 0.03, 0], [0, H - 0.036, 0], [0.24, H - 0.03, 0]], 0.005, 6, { tint: BRASS, lm: 2 }); k.at(0.02, H * 0.45, D / 2 + 0.012, 0.0, () => { k.box("paper", 0, 0, 0, 0.055, 0.1, 0.002, { tint: hex("#f4f0e4"), lm: 4, skip: "" }); k.tube("linen", [[0, 0.1, 0], [0.01, 0.16, -0.01]], 0.0016, 4, { tint: WHITE, lm: 1 }); }); }); }
/** Somebody's cart, left for a moment in the first metres: a case, a bag of leather with its label. And what forty years of cases did to the floor. */
function years(R: RoomSet) {
  const k = R.k, X = -2.95, Z = 8.25, A = 1.15; k.at(X, 0, Z, A, () => { oldCart(k); oldCase(k, 0.0, 0.232, -0.14, 0.05); oldBag(k, 0.0, 0.232, 0.29, 0.1); }); shade(k, X, 0, Z, 0.62, 0.9, A, 0.8, 0.12); R.solids.push([X - 0.5, Z - 0.5, X + 0.5, Z + 0.5]);
  onFloor(k, "path", -1.0, 7.6, 6.4, 2.2, P / 2 + 0.25, 1); onFloor(k, "path", -8.6, 0.2, 10, 1.6, 0.5, 0.9); onFloor(k, "path", 6.4, 1.0, 10, 1.6, -0.35, 0.9); onFloor(k, "path", -13.8, -5.6, 7, 1.3, 0, 0.9); onFloor(k, "path", 5.4, -6.4, 8, 1.2, 0, 0.9); for (const [x, z, l, a] of [[-2.2, 6.2, 7, 1.9], [-3.4, 1.6, 6.4, 1.75], [-9.4, 4.8, 8, 0.2], [4.4, 5.2, 7.4, -0.5], [5.6, -4.6, 7, 0.06], [-13, -3.4, 6.4, 0.9], [16, 5.6, 7, 0.1], [12.6, -5.6, 7.2, 0.5]]) onFloor(k, "wheels", x, z, l, 1.3, a, 0.55);
  onFloor(k, "crack", -5.8, 9.4, 1.8, 0.6, 0.3, 0.7); onFloor(k, "crack", 9.6, 3.4, 2.2, 0.7, 1.2, 0.7); onFloor(k, "stain", 11.8, -7.2, 1.0, 0.8, 0.4, 0.8); onFloor(k, "scuffs", -8.6, 8.6, 3.0, 1.0, 0, 0.8); onFloor(k, "scuffs", 6, -7.2, 5.6, 1.0, 0, 0.8); onFloor(k, "scuffs", -14, -6.4, 5.6, 1.0, 0, 0.8);
  R.wall("left", (_, len) => { onWall(k, "scuffs", len / 2, 0.5, 5, 0.9, 0.6, 0.012); onWall(k, "runs", 4, 4.0, 1.4, 1.2, 0.5, 0.012); }); R.wall("front", (_, len) => { for (const s of [-1, 1]) onWall(k, "hands", len / 2 + s * 1.5, 1.15, 0.4, 0.7, 0.7); });
}
/** Priya's desk: lost and late luggage. */
function* lost(R: RoomSet): Generator<void, void> {
  const k = R.k, x = -4, z = -8.2, T = 1.08; yield; counter(k, x, z, 4, 1, { tint: OAK }); yield; hang(R, x, 3.12, -8.5, 0, 3.7, 0.8, way("Baggage Services\nMissing or damaged bags", { icon: "case" }), (_, q) => vault(q) - 0.02, { px: 250, back: rear, cable: true, frame: BRASS });
  yield; monitor(k, -3.2, T, -8.34, P - 0.3, { pic: R.pic(0.5, 0.3, formScreen(3), 400, "form3") }); yield; keyboard(k, -3.3, T, -8.56, P); k.box("lacquer", -4.75, T, -8.05, 0.24, 0.04, 0.32, { tint: OAK, lm: 5, bevel: 0.004 }); for (let i = 0; i < 4; i++) k.box("paper", -4.75 + i * 0.002, T + 0.04 + i * 0.003, -8.05, 0.21, 0.003, 0.29, { tint: WHITE, lm: 3 }); k.tube("lacquer", [[-4.55,T+.005,-7.96],[-4.44,T+.005,-8.08]],.005,8,{tint:DEEP,lm:1});
  yield; k.tube("brass",[[-4.556,T+.005,-7.953],[-4.55,T+.005,-7.96]],t=>.001+.004*t,8,{tint:BRASS,lm:2}); yield; posy(k, -5.55, T, -8.1, STONE, CORAL, 4, 1.5); k.lathe("brass", -5.2, T, -7.95, [[0.045, 0], [0.047, 0.008], [0.04, 0.03], [0.02, 0.045], [0.006, 0.05], [0.006, 0.06], [0, 0.062]], 18, { tint: BRASS, lm: 3 });
  // The form and the cards passengers can take away.
  yield; const form=R.pic(.21,.29,(g,w,h)=>{
    g.fillStyle="#fbf8ee"; g.fillRect(0,0,w,h);
    g.fillStyle="#203953"; g.fillRect(0,0,w,.17*h); g.fillStyle="#fff"; g.textBaseline="middle";
    fit(g,"Delayed baggage",.052*w,.09*h,w*.89,h*.077,SERIF,"700");
    for(const [i,t] of ["Flight  ·  Claim tag","Name","Bag  ·  Color  ·  Size","Contents","Hotel  ·  Room","Phone","File reference"].entries()) {
      g.fillStyle="#203953"; fit(g,t,w*.056,h*(.236+i*.106),w*.88,.04*h,SANS,"800");
      g.fillRect(.054*w,h*(.289+i*.106),w*.89,1);
    }
  },1300);
  yield; k.rect("pic",[-4.849,T+.053,-7.905],[.21,0,0],[0,0,-.29],{pic:form,lm:8,noCast:true});
  yield; for(const [i,no] of ["MHR-47219","MHR-58306"].entries()) k.at(-4.25+.165*i,T,-7.884,-.12+i*.16,()=>{
    k.box("paper",0,0,0,.142,.006,.084,{tint:WHITE,lm:4});
    k.rect("pic",[-.071,.007,.042],[.142,0,0],[0,0,-.084],{pic:R.pic(.142,.084,plaque(no+"\nFile reference","#f9f4e3","#162737",{size:.37}),1250),lm:8,noCast:true});
  });
  yield; handCard(R,-2.61,T,-7.816,"Overnight kits",{w:.255,h:.08});
  // the little bags with a toothbrush for whoever's suitcase is late
  yield; for (let i = 0; i < 4; i++) k.at(-2.5 + (i % 2) * 0.16, T + (i > 1 ? 0.075 : 0), -8.1 - (i > 1 ? 0.02 : 0), 0.2 * i, () => soft(k, "weave", 0, 0, 0, 0.17, 0.075, 0.12, { tint: i % 2 ? NAVY : SAND, lm: 4, e: 0.5, seg: 14, rows: 6 }));
  // behind her: shelves where found things wait, each with its paper
  yield; const X0 = -6.1, X1 = -1.9, Z = -10.72; for (const X of [X0, -4, X1]) k.box("oak", X, 0, Z, 0.045, 2.1, 0.516, { tint: mul(OAK, 0.92), lm: 6, skip: "b", rot: true }); for (const y of [0.1, 0.92, 1.62, 2.1]) k.box("oak", -4, y, Z, X1 - X0 + 0.04, 0.035, 0.52, { tint: OAK, lm: 8, skip: "", bevel: 0.005 }); k.box("lacquer", -4, 0.1, Z - 0.27, X1 - X0, 2.03, 0.024, { tint: hex("#393632"), lm: 7, skip: "tb" });
  yield; const S: [number, number, Bag, number][] = [[-5.6, 0.135, { tint: hex("#3a3f44"), tag: true }, 0.1], [-4.95, 0.135, { tint: RUSSET, kind: "cloth", tag: true, h: 0.56 }, -0.1], [-4.4, 0.135, { tint: SAGE, tag: true, h: 0.5, w: 0.36 }, 0.15], [-3.45, 0.135, { tint: hex("#2f5a78"), tag: true }, 0], [-2.85, 0.135, { tint: AMBER, kind: "pack" }, 0.2], [-2.3, 0.135, { tint: hex("#dcd6c8"), tag: true, h: 0.55 }, -0.1], [-5.5, 0.955, { tint: hex("#33402f"), kind: "duffel" }, 0.1], [-4.5, 0.955, { tint: hex("#c9a273"), kind: "box", w: 0.5, h: 0.36, d: 0.34 }, 0.05], [-3.4, 0.955, { tint: CORAL, kind: "pack" }, -0.2], [-2.6, 0.955, { tint: NAVY, kind: "duffel", w: 0.55 }, 0]]; for (const [x1, y, b, a] of S) suitcase(k, x1, y, Z + 0.02, a, b);
  yield; for (const [i, x1] of [-5.7, -5.3, -4.55].entries()) k.box("linen",x1,1.655,Z,.31,.16+i*.023,.32,{tint:[SAND,NAVY,SAGE][i],lm:5,bevel:.018}); yield; pot(k, -3.3, Z, 0.1, 0.16, STONE, { y: 1.655, saucer: false }); yield; fern(k, -3.3, 1.8, Z, 0.3, 5); yield; soft(k, "woolRug", -2.5, 1.655, Z, 0.4, 0.03, 0.4, { tint: [1, 0.92, 0.75], lm: 6, e: 1, seg: 24, rows: 5 }); yield; soft(k, "woolRug", -2.5, 1.66, Z, 0.2, 0.13, 0.2, { tint: [1, 0.92, 0.75], lm: 5, e: 1, seg: 20, rows: 8 }); k.box("glow", -4, 2.094, Z + 0.2, 4.0, 0.006, 0.014, { tint: [5, 3.8, 2.5], lm: 0.4, skip: "", noCast: true }); for (const x1 of [-5.2, -4, -2.8]) R.lamp([x1, 2.03, Z + 0.3], 5, [1, 0.78, 0.54]); R.solids.push([X0, Z - 0.3, X1, Z + 0.28]); R.tall.push([X0, Z - 0.3, X1, Z + 0.28, 2.15]);
}
/** Customs: the officer's lectern, her dog, two lanes and the board over them. */
function* customs(R: RoomSet): Generator<void, void> {
  const k = R.k, lx = -1.15, lz = -6.45; k.at(lx, 0, lz, -P / 2, () => { k.box("oak", 0, 0.03, 0, 0.7, 0.92, 0.42, { tint: mul(OAK, 0.85), lm: 8, bevel: 0.01 }); k.box("lacquer", 0, 0, 0, 0.62, 0.03, 0.36, { tint: COAL, lm: 2 }); for (let i = 0; i < 6; i++) k.box("oak", -0.28 + i * 0.112, 0.05, 0.216, 0.066, 0.88, 0.02, { tint: mul(OAK, 0.95 + (i % 2) * 0.1), lm: 5, skip: "tbn", rot: true, off: [i, i] }); k.box("brass", 0, 0.8, 0.228, 0.7, 0.02, 0.012, { tint: BRASS, lm: 2, skip: "n" }); k.grid("marble", [[[-0.38, 0.97, 0.26], [0.38, 0.97, 0.26]], [[-0.38, 1.08, -0.24], [0.38, 1.08, -0.24]]], { tint: STONE, lm: 12 }); k.grid("marble", [[[-0.38, 0.945, 0.26], [0.38, 0.945, 0.26]], [[-0.38, 0.97, 0.26], [0.38, 0.97, 0.26]]], { tint: STONE, lm: 4 }); for (const s of [-1, 1]) k.poly("marble", [s * 0.38, 0, 0], [0, 0, 1], [0, 1, 0], [[-0.24, 0.94], [0.26, 0.94], [0.26, 0.97], [-0.24, 1.08]], [], { tint: STONE, lm: 4, flip: s > 0 }); k.box("oak", 0, 0.94, -0.228, 0.7, 0.13, 0.02, { tint: OAK, lm: 4, skip: "" }); k.grid("linen", [[[-0.1, 0.978, 0.24], [0.11, 0.978, 0.24]], [[-0.1, 1.04, -0.05], [0.11, 1.04, -0.05]]], { tint: WHITE, lm: 6 }); });
  yield; yield* beagle(k, -1.15, -5.55, -P / 2); R.solids.push(...[-3.6, -2.0, -0.4].map((x) => { belts(k, [[x, 0.6], [x, 3.2]]); return [x - 0.1, 0.5, x + 0.1, 3.3]; }));
  yield; k.at(lx,0,lz,-P/2,()=>{
    k.box("brass",0,.525,.231,.45,.158,.01,{tint:BRASS,lm:3,skip:"n"});
    k.rect("pic",[-.22,.53,.237],[.44,0,0],[0,.148,0],{pic:R.pic(.44,.148,way("Customs"),580),lm:8,noCast:true});
  });
  yield; hang(R, -1.82, 4.68, 1.9, 0, 3.35, .63, way("Customs", { arrow: "^" }), (_, z) => vault(z) - 0.02, { px: 300, back: rear, cable: true, frame: BRASS });
}
/** A beagle in a green vest, sitting, its nose to +z. */
function* beagle(k: Kit, x: number, z: number, rot: number): Generator<void, void> {
  const TAN = hex("#b5763c"), DARK = hex("#33241a"), W = hex("#f0e9dc"), q = (tint: RGB, lm = 9, seg = 18, rows = 9) => ({ tint, lm, e: 0.95, ev: 0.95, seg, rows }), lean = (cy: number, cz: number, a: number) => (p: V3): V3 => { const c = Math.cos(a), s = Math.sin(a), y = p[1] - cy, Z = p[2] - cz; return [p[0], cy + y * c - Z * s, cz + y * s + Z * c]; }; k.at(x, 0, z, rot, () => {
    soft(k, "wool", 0, 0.08, -0.09, 0.27, 0.5, 0.26, { ...q(DARK), at: lean(0.3, -0.09, 0.42) }); soft(k, "weave", 0, 0.2, -0.045, 0.285, 0.26, 0.275, { ...q(hex("#3f6b4a")), e: 0.85, ev: 0.6, at: lean(0.3, -0.06, 0.42) }); soft(k, "wool", 0, 0.2, 0.09, 0.19, 0.32, 0.14, q(W)); for (const s of [-1, 1]) { soft(k, "wool", s * 0.112, 0.0, -0.1, 0.115, 0.19, 0.27, q(mul(TAN, 0.8))); soft(k, "wool", s * 0.115, 0, 0.03, 0.075, 0.05, 0.13, q(W, 5, 12, 6)); k.tube("wool", curve([[s * 0.068, 0.36, 0.1], [s * 0.07, 0.2, 0.125], [s * 0.066, 0.05, 0.12]], 3), (t) => 0.036 - 0.008 * t, 9, { tint: W, lm: 5 }); soft(k, "wool", s * 0.066, 0, 0.14, 0.062, 0.042, 0.095, q(W, 4, 12, 6)); }
    soft(k, "wool", 0, 0.36, 0.05, 0.16, 0.2, 0.16, q(TAN, 6)); soft(k, "wool", 0, 0.5, 0.1, 0.165, 0.155, 0.19, q(TAN)); soft(k, "wool", 0, 0.505, 0.205, 0.085, 0.075, 0.14, q(W, 8, 14, 8)); soft(k, "wool", 0, 0.58, 0.155, 0.035, 0.07, 0.1, q(W, 4, 10, 6)); soft(k, "gloss", 0, 0.553, 0.262, 0.034, 0.026, 0.026, q([0.02, 0.016, 0.015], 3, 10, 6)); for (const s of [-1, 1]) { soft(k, "gloss", s * 0.046, 0.582, 0.176, 0.02, 0.02, 0.014, q([0.025, 0.014, 0.01], 2, 8, 6)); const ear = curve([[s * 0.066, 0.636, 0.1], [s * 0.096, 0.6, 0.105], [s * 0.104, 0.53, 0.12], [s * 0.094, 0.475, 0.135]], 3); board(k, "wool", ear, [0, 0, 1], (t) => 0.05 + 0.055 * Math.sin(Math.min(1, t * 1.15) * 2.6), 0.012, { tint: mul(TAN, 0.62), lm: 5 }); } k.tube("wool", curve([[0, 0.05, -0.26], [0.03, 0.03, -0.38], [0.1, 0.025, -0.46]], 4), (t) => 0.02 - 0.009 * t, 7, { tint: DARK, lm: 3 }); k.lathe("leather", 0, 0.45, 0.062, [[0.083, 0], [0.085, 0.012], [0.083, 0.024]], 18, { tint: RUSSET, lm: 3 }); }); void P;
}
/** Taxis and tours by the way out. */
function* tours(R: RoomSet): Generator<void, void> {
  const k = R.k, x = -8.6, z = 9.4, T = 1.04; yield; counter(k, x, z, 2.6, 0.8, { h: T, panel: HARBOR.fir });
  yield; for (const s of [-1, 1]) k.box("steel", x + s * 1.18, T, z - 0.3, 0.045, 1.5, 0.045, { tint: BRONZE, lm: 3, skip: "b" }); const W = 3.0, H = 0.66, sig = R.pic(W, H, way("Taxis & Tours", { icon: ["taxi", "bus"] }), 290); k.box("lacquer", x, 2.44, z - 0.3, W + 0.04, H + 0.04, 0.07, { tint: BRONZE, lm: 5, bevel: 0.008, skip: "" }); for (const f of [1, -1]) k.at(x, 2.46, z - 0.3, f > 0 ? 0 : P, () => k.rect("pic", [-W / 2, 0, 0.0362], [W, 0, 0], [0, H, 0], { pic: sig, lm: 12, noCast: true }));
  // leaflets in a wooden rack, a map under glass, a telephone
  yield; const C: [string, string, string][] = [["Lighthouses", "#1f7f86", "#9fd8cf"], ["Old Town", "#b9694a", "#f0d9a8"], ["Whales", "#2f5a78", "#e8a33d"], ["Islands", "#e0a92e", "#fff3d6"], ["Trails", "#4f7a4a", "#dfe8c0"]]; for (const [i, [t, a, b]] of C.entries()) { const X = x - 1.02 + i * 0.17, p = R.pic(0.14, 0.2, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; g.beginPath(); g.arc(w * 0.62, h * 0.36, w * 0.24, 0, 7); g.fill(); for (let j = 0; j < 4; j++) { g.beginPath(); g.moveTo(0, h * (0.62 + j * 0.1)); g.quadraticCurveTo(w * 0.5, h * (0.5 + j * 0.12), w, h * (0.64 + j * 0.1)); g.lineTo(w, h); g.lineTo(0, h); g.globalAlpha = 0.25; g.fill(); } g.globalAlpha = 1; g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, t, w / 2, h * 0.14, w * 0.86, h * 0.14, SANS, "900"); }, 420); for (let j = 0; j < 2; j++) for(const flip of [true,false]) k.grid("pic", [[[X - 0.07, T + 0.05 + j * 0.1, z + 0.28 - j * 0.11], [X + 0.07, T + 0.05 + j * 0.1, z + 0.28 - j * 0.11]], [[X - 0.07, T + 0.245 + j * 0.1, z + 0.235 - j * 0.11], [X + 0.07, T + 0.245 + j * 0.1, z + 0.235 - j * 0.11]]], { pic: p, lm: 6, flip }); } for (let j = 0; j < 2; j++) { k.box("oak", x - 0.68, T + j * 0.1, z + 0.26 - j * 0.11, 0.9, 0.05 + 0 * j, 0.1, { tint: OAK, lm: 5, skip: "b" }); k.box("oak", x - 0.68, T + j * 0.1, z + 0.205 - j * 0.11, 0.9, 0.2, 0.012, { tint: mul(OAK, 0.8), lm: 4, skip: "b" }); } for (const s of [-1, 1]) k.box("oak", x - 0.68 + s * 0.456, T, z + 0.19, 0.014, 0.28, 0.26, { tint: OAK, lm: 4, skip: "b" });
  yield; k.rect("pic", [x + 0.12, T + 0.004, z + 0.3], [0.78, 0, 0], [0, 0, -0.52], { pic: R.pic(0.78, 0.52, townMap, 420), lm: 12, noCast: true }); k.box("lacquer", x + 1.1, T, z + 0.12, 0.17, 0.05, 0.2, { tint: COAL, lm: 4, bevel: 0.012 }); k.tube("lacquer", curve([[x + 1.05, T + 0.07, z + 0.03], [x + 1.05, T + 0.09, z + 0.12], [x + 1.05, T + 0.07, z + 0.21]], 3), 0.017, 8, { tint: COAL, lm: 2 }); yield; posy(k, x + 0.98, T, z - 0.18, RUSSET, hex("#f0c98a"), 8, 1.3);
}

// ---------------------------------------------------------------------------------------------- departures
/** The airline's counter: three places, scales for the suitcases, today's flights on the screens behind. */
function* airline(R: RoomSet): Generator<void, void> {
  const k = R.k, x = 6, z = -8.2, T = 1.08; yield; counter(k, x, z, 6, 1); yield; hang(R, x, 3.12, -8.5, 0, 4.6, 0.92, way("Check-in\nHarbor Air", { icon: "plane" }), (_, q) => vault(q) - 0.02, { px: 250, back: rear, cable: true, frame: BRASS });
  yield; for (const [i, X] of [4, 6, 8].entries()) { monitor(k, X + 0.42, T, -8.3, P - 0.35, { pic: R.pic(0.5, 0.3, formScreen(i + 1), 380, "form" + (i + 1)) }); keyboard(k, X + 0.35, T, -8.55, P); k.box("lacquer", X - 0.4, T, -8.36, 0.26, 0.13, 0.22, { tint: COAL, lm: 5, bevel: 0.014 }); k.rect("linen", [X - 0.44, T + 0.131, -8.27], [0.08, 0, 0], [0, 0, -0.14], { tint: WHITE, lm: 4 }); k.box("oak", X - 0.02, T, -7.86, 0.22, 0.012, 0.06, { tint: OAK, lm: 3 }); k.grid("pic", [[[X - 0.12, T + 0.012, -7.84], [X + 0.08, T + 0.012, -7.84]], [[X - 0.12, T + 0.102, -7.875], [X + 0.08, T + 0.102, -7.875]]], { pic: R.pic(0.2, 0.09, (g, w, h) => { g.fillStyle = "#e8a33d"; g.fillRect(0, 0, w, h); g.fillStyle = "#1d2a2a"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `900 ${h * 0.7}px ${SANS}`; g.fillText(String(i + 1), w / 2, h * 0.55); }, 500), lm: 6 }); k.grid("lacquer", [[[X + 0.08, T + 0.012, -7.842], [X - 0.12, T + 0.012, -7.842]], [[X + 0.08, T + 0.102, -7.877], [X - 0.12, T + 0.102, -7.877]]], { tint: DEEP, lm: 2 }); }
  yield; posy(k, 4.95, T, -8.0, STONE, CORAL, 7, 1.5); yield; napkins(k, 7.1, T, -8.0, 0.2);
  // One pass with its claim tag beside the printer.
  yield; const pass=R.pic(.247,.103,passPrint,1680);
  yield; k.at(6.23,T,-7.881,.09,()=>{
    k.box("paper",0,0,0,.247,.003,.103,{tint:WHITE,lm:5});
    k.rect("pic",[-.1235,.0039,.0515],[.247,0,0],[0,0,-.103],{pic:pass,lm:7,noCast:true});
  });
  // the scale beside the counter: the plate, its rubber, the numbers
  yield; k.box("steel", 8.6, 0, -7.2, 0.98, 0.16, 0.8, { tint: [0.7, 0.71, 0.72], lm: 7, bevel: 0.012 }); k.box("rubber", 8.6, 0.16, -7.2, 0.88, 0.012, 0.7, { tint: [0.06, 0.06, 0.065], lm: 7, bevel: 0.004 }); k.box("steel",8.96,.14,-7.568,.034,.68,.044,{tint:BRONZE,lm:3,skip:"tb"}); k.box("steel",8.96,.79,-7.602,.034,.035,.092,{tint:BRONZE,lm:2}); k.box("lacquer", 9.0, 0.8, -7.655, 0.3, 0.17, 0.05, { tint: COAL, lm: 4, bevel: 0.008, skip: "" }); k.rect("pic-lit", [8.88, 0.83, -7.6285], [0.24, 0, 0], [0, 0.11, 0], { pic: R.pic(0.24, 0.11, (g, w, h) => { g.fillStyle = "#101616"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffb347"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `800 ${h * 0.62}px ${SANS}`; g.fillText("0.0 lb", w / 2, h * 0.55); }, 420), tint: [0.8, 0.8, 0.8], lm: 0.4, noCast: true }); R.solids.push([8.08, -7.65, 9.12, -6.78]);
  // screens on the wall of slats
  yield; const S: [string, string, string][] = [["Flight 223", "Boston", "8:10 a.m.  ·  Gate 8"], ["Checked bags", "50 lb", "$100 overweight fee"], ["Power banks", "Carry-on only", "No spare batteries in checked bags"]]; for (const [i, X] of [4, 6, 8].entries()) { k.box("lacquer", X, 1.87, -10.66, 1.36, 0.78, 0.05, { tint: COAL, lm: 5, bevel: 0.006, skip: "" }); k.rect("pic-lit", [X - 0.66, 1.89, -10.6335], [1.32, 0, 0], [0, 0.74, 0], { pic: R.pic(1.32, 0.74, (g, w, h) => { g.fillStyle = i ? "#e4e6d9" : "#172c46"; g.fillRect(0, 0, w, h); g.fillStyle = "#203346"; g.fillRect(0, 0, w, h * 0.26); g.fillStyle = "#f3d9a0"; g.fillRect(0,h*.259,w,.014*h); g.textBaseline = "middle"; g.textAlign = "left"; fit(g, S[i][0], w * 0.05, h * 0.14, w * 0.7, h * 0.17, SANS, "900"); icon(g, i === 0 ? "plane" : i === 1 ? "case" : "help", w * 0.9, h * 0.13, h * 0.2, "#f3d9a0", "#203346"); g.fillStyle = i ? "#1d2a2a" : "#fbf6ea"; g.textAlign = "center"; fit(g, S[i][1], w / 2, h * 0.53, w * 0.9, h * (i === 1 ? 0.32 : 0.22), SANS, "900"); g.globalAlpha = 0.8; fit(g, S[i][2], w / 2, h * 0.82, w * 0.86, h * 0.14, SANS, "700"); }, 360), tint: [.252,.26,.27], lm: 0.5, noCast: true }); }
  yield; R.solids.push(...belts(k, [[5.1, -6.2], [5.1, -3.9]]), ...belts(k, [[8.2, -5.9], [8.2, -3.9]])); yield; suitcase(k, 6.35, 0, -5.45, 0.2, { tint: NAVY, pull: 0.36 }); yield; suitcase(k, 7.95, 0, -4.35, -0.4, { tint: hex("#2a2d31"), pull: 0.34, kind: "cloth" });
}
/** The hall's café: a marble bar, pastries under glass, two tables. */
function* cafe(R: RoomSet): Generator<void, void> {
  const k = R.k, x = 11.4, z = -11.3, T = 1.06, PANEL = HARBOR.fir; yield; counter(k, x, z, 2.6, 0.75, { h: T, panel: PANEL });
  yield; R.wall("back", () => { const X = 33.4; k.rect("paintedBrick", [X - 1.75, 0.9, 0.012], [3.5, 0, 0], [0, 1.95, 0], { tint: hex("#efe2cd"), lm: 9 }); k.box("brass", X, 2.85, 0.014, 3.5, 0.016, 0.02, { tint: BRASS, lm: 3, skip: "n" }); shelf(k, X, 1.62, 2.6, 0.22, OAK, { iron: BRASS }); k.box("glow", X, 1.572, 0.18, 2.4, 0.008, 0.014, { tint: [5, 3.8, 2.5], lm: 0.4, skip: "", noCast: true }); R.lamp([X - 0.7, 1.54, 0.24], 4); R.lamp([X + 0.7, 1.54, 0.24], 4); for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) cup(k, X - 1.15 + i * 0.11, 1.62 + j * 0.052, 0.12, [STONE, PANEL, WHITE][(i + j) % 3], { saucer: false, turn: i + j }); for (let i = 0; i < 4; i++) jar(k, X - 0.4 + i * 0.15, 1.62, 0.12, 0.055, 0.18, [hex("#3a1d10"), hex("#c98a3a"), hex("#e8d8b0"), hex("#8a3b22")][i]); const B = labels("bottle", 0, 3); for (let i = 0; i < 4; i++) bottle(k, B[i % 3], X + 0.35 + i * 0.1, 1.62, 0.12, 0.034, 0.27, [hex("#5b2a12"), hex("#a5481f"), hex("#6f7a3a")][i % 3], BRASS, 0); pot(k, X + 1.05, 0.12, 0.07, 0.11, RUSSET, { y: 1.62, saucer: false }); fern(k, X + 1.05, 1.72, 0.12, 0.2, 9);
    for (const [i, t] of [["Coffee", ["Drip coffee|$3", "Cappuccino|$4.50", "Cocoa|$4"]], ["Bakery", ["Muffin|$3.50", "Croissant|$4", "Cookie|$2"]]].entries()) framed(k, X - 0.66 + i * 1.32, 2.38, 1.2, 0.84, R.pic(1.2, 0.84, menu(t[0] as string, t[1] as string[], { seed: 5 + i }), 330), BRONZE, { f: 0.02, mat: "lacquer" });
    k.box("oak", X, 0.1, 0.25, 2.62, 0.8, 0.48, { tint: mul(OAK, 0.85), lm: 6, skip: "tbn" }); k.box("rubber", X, 0, 0.23, 2.6, 0.1, 0.4, { tint: COAL, lm: 2, skip: "tbn" }); k.box("marble", X, 0.9, 0.26, 2.68, 0.04, 0.52, { tint: STONE, lm: 10, bevel: 0.006, skip: "" }); });
  yield; espresso(k, x - 0.5, 0.94, -12.72, 0, { side: STONE, cups: [] }); for (let i = 0; i < 5; i++) k.at(x - 0.76 + i * 0.125, 1.39, -12.78 + (i % 2) * 0.09, i, () => k.lathe("gloss", 0, 0, 0, [[0.024, 0], [0.036, 0.024], [0.042, 0.058], [0.038, 0.058], [0.02, 0.008], [0, 0.008]], 14, { tint: [STONE, PANEL, WHITE][i % 3], lm: 4 })); yield; grinder(k, x + 0.18, 0.94, -12.74, 0); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) k.lathe("linen", x + 0.55 + i * 0.1, 0.94 + j * 0.03, -12.75, [[0.03, 0], [0.042, 0.09], [0.043, 0.092]], 12, { tint: WHITE, lm: 2, pc: j > 0 });
  // Pastries under glass, paper cups and the till.
  yield; const Y = T; k.box("oak", x - 0.62, Y, z, 0.9, 0.03, 0.5, { tint: OAK, lm: 7, bevel: 0.006 }); k.box("brass", x - 0.62, Y + 0.33, z, 0.9, 0.014, 0.44, { tint: BRASS, lm: 4, skip: "" }); for (const s of [-1, 1]) for (const e of [-1, 1]) k.box("brass", x - 0.62 + s * 0.442, Y + 0.03, z + e * 0.212, 0.014, 0.3, 0.014, { tint: BRASS, lm: 1, skip: "tb" }); k.rect("pane", [x - 1.07, Y + 0.03, z + 0.22], [0.9, 0, 0], [0, 0.3, 0], { noCast: true, lm: 0.3 }); for (const s of [-1, 1]) k.rect("pane", [x - 0.62 + s * 0.443, Y + 0.03, z + s * 0.22], [0, 0, -s * 0.44], [0, 0.3, 0], { noCast: true, lm: 0.3 }); for (let i = 0; i < 4; i++) muffin(k,x-.96+(i%2)*.15,Y+.03,z+.09-Math.floor(i/2)*.16,i%2?"blueberry":"chocolate",1,i);
  yield; for(let i=0;i<2;i++) croissant(k,x-.61,Y+.03,z+.08-i*.17,1,.28+i*.16);
  yield; for(let i=0;i<3;i++) cookie(k,x-.44+i*.091,Y+.03,z+.07-(i%2)*.12,1,i+5);
  yield; for(let i=0;i<3;i++) paperCup(k,x+.04+i*.124,Y,z+.038,1.2,i===1?NAVY:HARBOR.fir); yield; mapleSyrup(k,x+.53,Y,z-.11,1.22); yield; till(k, x + 0.98, Y, z - 0.05, P); yield; napkins(k, x + 0.8, Y, z + 0.2, 0);
  yield; hang(R, x, 2.52, -10.92, 0, 2.5, 0.62, way("Coffee Shop", { icon: "cup" }), (_, q) => vault(q) - 0.02, { px: 270, back: rear, cable: true, frame: BRASS }); for (const s of [-1, 1]) milkPendant(R,x+s*.8,2.15,z,.86,7,vault(z));
  yield; for (const [i, [tx, tz]] of [[10, -9.1], [12.8, -8.8]].entries()) { cafeTable(k, tx, tz, 0.36, { top: i ? "marble" : "oak", tint: i ? STONE : OAK, edge: i ? "brass" : undefined, edgeTint: BRASS, h: 0.76, iron: BRONZE }); for (const s of [-1, 1]) caneChair(k, tx + s * (0.64 + i * 0.03), tz + s * 0.03, -s * P / 2 + (i ? 0.16 : -0.11) * s, { seat: 0.475, wood: i ? BRONZE : OAK, mat: i ? "lacquer" : "oak", pad: i ? SAND : SAGE }); posy(k, tx, 0.76, tz - 0.14, i ? RUSSET : STONE, i ? hex("#f0c98a") : CORAL, 3 + i, 1); } cup(k, 10.16, 0.76, -8.98, STONE, { fill: [0.62, 0.38, 0.2], turn: 0.4 }); yield; plate(k, 9.86, 0.76, -9.0, 0.09, WHITE); yield; muffin(k, 9.86, 0.768, -9.0); yield; suitcase(k, 10.85, 0, -9.62, 0.5, { tint: hex("#dcd6c8"), pull: 0.3, h: 0.52, w: 0.36 });
}
function* restrooms(R: RoomSet): Generator<void, void> {
  const k = R.k; for (const [i, x] of [15.35, 16.65].entries()) { door(R, "back", x + 22, 0.95, 2.1, OAK, OAK, { mat: "oak" }); R.wall("back", () => k.at(0, 0, 0.034, 0, () => framed(k, x + 22, 1.62, 0.28, 0.28, R.pic(0.28, 0.28, restroom(i ? "Men" : "Women", "#173b3a", "#fbf6ea"), 420), BRASS, { f: 0.01, mat: "brass" }))); }
  yield; R.wall("back", () => { k.box("lacquer", 38, 2.36, 0.045, 2.64, 0.5, 0.05, { tint: BRONZE, lm: 5, bevel: 0.008, skip: "" }); k.rect("pic", [36.7, 2.38, 0.0712], [2.6, 0, 0], [0, 0.46, 0], { pic: R.pic(2.6, 0.46, way("Restrooms", { icon: "wc" }), 270), lm: 10, noCast: true }); });
}
/** Security: trays, rollers, the machine that looks into bags, the arch. */
function* security(R: RoomSet): Generator<void, void> {
  const k = R.k, x = 11.6, T = 0.74, M = hex("#d9d8d2"), z0 = -1.95, z1 = 0.55, tray = (tx:number,y:number,tz:number,a=0) => k.at(tx,y,tz,a,()=>{
    // Sloping sides so the stack nests. The top tray still has a lip on the phone.
    const q={tint:hex("#88959e"),lm:5}, rim=(w:number,d:number,h:number):V3[]=>[
      [-w,h,d],[w,h,d],[w,h,-d],[-w,h,-d],[-w,h,d]
    ];
    k.box("lacquer",0,0,0,.346,.012,.458,q);
    const outer=rim(.208,.266,.085), inner=rim(.201,.259,.085);
    k.grid("lacquer",[rim(.173,.229,0),outer],q);
    k.grid("lacquer",[outer,inner],q);
    k.grid("lacquer",[inner,rim(.172,.228,.012)],q);
  });
  yield; k.at(10.75, 0, 2.05, 0.49, () => { k.lathe("steel", 0, 0, 0, [[0.15, 0], [0.15, 0.014], [0.014, 0.022], [0.012, 1.12]], 16, { tint: BRONZE, lm: 2 }); k.box("lacquer", 0, 1.1, 0.0, 0.36, 0.48, 0.02, { tint: BRONZE, lm: 4, bevel: 0.004, skip: "" }); k.rect("pic", [-0.165, 1.115, 0.0115], [0.33, 0, 0], [0, 0.45, 0], { pic: R.pic(0.33, 0.45, (g, w, h) => { g.fillStyle = "#f6f0e2"; g.fillRect(0, 0, w, h); g.fillStyle = "#c8553d"; g.fillRect(0, 0, w, h * 0.2); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "In the bin", w / 2, h * 0.105, w * 0.88, h * 0.11, SANS, "900"); g.fillStyle = "#1d2a2a"; ["Laptop · tablet", "Keys · coins", "Jacket · belt", "Liquids ≤ 3.4 oz each"].forEach((t, i) => fit(g, t, w / 2, h * (0.33 + i * 0.165), w * 0.84, h * 0.1, SANS, "800")); }, 670), lm: 8, noCast: true }); k.rect("lacquer", [0.165, 1.115, -0.0115], [-0.33, 0, 0], [0, 0.45, 0], { tint: DEEP, lm: 3 }); }); R.solids.push([10.6, 1.9, 10.9, 2.2]);
  yield; k.at(12.5, 0, -0.25, 0, () => { k.lathe("steel", 0, 0, 0, [[0.2, 0], [0.2, 0.02], [0.03, 0.035], [0.026, 0.56]], 16, { tint: [0.3, 0.31, 0.32], lm: 2 }); soft(k, "leather", 0, 0.56, 0, 0.38, 0.075, 0.38, { tint: [0.07, 0.075, 0.08], lm: 5, e: 0.6, seg: 18, rows: 6 }); });
  // rollers before and after
  yield; for (const [a, b] of [[z1, 1.48], [-3.48, z0]]) { for (const s of [-1, 1]) { k.box("steel", x + s * 0.44, T - 0.07, (a + b) / 2, 0.035, 0.1, b - a, { tint: [0.72, 0.73, 0.74], lm: 5, skip: "" }); for (const q of [a + 0.126, b - 0.126]) { k.box("steel", x + s * 0.44, 0, q, 0.04, T - 0.07, 0.04, { tint: [0.72, 0.73, 0.74], lm: 3, skip: "tb" }); } } k.box("steel", x, 0.22, (a + b) / 2, 0.86, 0.025, b - a - 0.2, { tint: [0.6, 0.61, 0.62], lm: 5, skip: "" }); for (let q = a + 0.05; q < b - 0.03; q += 0.085) k.tube("steel", [[x - 0.43, T, q], [x + 0.43, T, q]], 0.026, 8, { tint: STEEL, lm: 3 }); }
  // the machine: a box with a tunnel through it
  yield; const h = 1.42, tw = 0.62, th = 0.5, zc = (z0 + z1) / 2, L = z1 - z0; k.box("lacquer", x, 0.06, zc, 0.98, T - 0.08, L, { tint: M, lm: 7, bevel: 0.015, skip: "b" }); k.box("rubber", x, 0, zc, 0.88, 0.06, L - 0.1, { tint: COAL, lm: 2, skip: "tb" }); for (const s of [-1, 1]) k.box("lacquer", x + s * (tw / 2 + (0.98 - tw) / 4), T - 0.02, zc, (0.98 - tw) / 2, th + 0.04, L, { tint: M, lm: 7, skip: "tb" }); k.box("lacquer", x, T + th, zc, 0.98, h - T - th, L, { tint: M, lm: 8, bevel: 0.02, skip: "" }); k.rect("rubber", [x - tw / 2, T + 0.012, z1], [tw, 0, 0], [0, 0, -L], { tint: COAL, lm: 4 });
  yield; for (const [q, f] of [[z1, 1], [z0, -1]]) { for (let i = 0; i < 7; i++) k.box("rubber", x - tw / 2 + 0.044 + i * 0.0885, T + 0.03, q - f * (0.06 + (i % 2) * 0.012), 0.084, th - 0.03, 0.006, { tint: [0.035, 0.04, 0.045], lm: 4, skip: "t" }); } k.rect("lacquer", [x + 0.492, 0.98, zc + 0.75], [0, 0, -1.5], [0, 0.06, 0], { tint: NAVY, lm: 4 }); k.rect("lacquer", [x - 0.492, 0.98, zc - 0.75], [0, 0, 1.5], [0, 0.06, 0], { tint: NAVY, lm: 4 });
  yield; { const p = R.pic(0.52, 0.32, xray, 420, "xray"); monitor(k, x + 0.12, h, zc + 0.2, P / 2, { w: 0.52, h: 0.32, pic: p, up: 0.07 }); monitor(k, x + 0.12, h, zc - 0.42, P / 2, { w: 0.52, h: 0.32, pic: p, up: 0.07 }); }
  yield; for(let i=0;i<6;i++) tray(x,T+.026+i*.023,1.235,P/2);
  yield; tray(x,T+.026,.78,P/2);
  yield; k.box("brushed",x,T+.038,.78,.31,.02,.22,{tint:STEEL,lm:6,bevel:.005});
  yield; tray(x,T+.026,-2.58);
  yield; suitcase(k,x,T+.038,-2.58,1.57, { tint: CORAL, kind: "duffel", w: 0.42, h: 0.24, d: 0.24 }); yield; suitcase(k, x, T + 0.026, -3.18, 1.55, { tint: hex("#2a2d31"), flat: true, h: 0.5, w: 0.36, d: 0.22 });
  // the arch: two posts, a beam, green lights, soles painted on the mat before it
  yield; for (const X of [13.2, 14.8]) { k.box("lacquer", X, 0.02, -1, 0.26, 2.2, 0.82, { tint: M, lm: 7, bevel: 0.03, skip: "tb" }); k.box("rubber", X, 0, -1, 0.3, 0.03, 0.9, { tint: COAL, lm: 3, bevel: 0.006 }); for (const f of [1, -1]) k.box("glow", X, 0.5, -1 + f * 0.414, 0.03, 1.3, 0.008, { tint: [0.5, 2.6, 1.3], lm: 0.4, skip: "", noCast: true }); } k.box("lacquer", 14, 2.2, -1, 1.86, 0.3, 0.82, { tint: M, lm: 7, bevel: 0.03, skip: "" }); for (const f of [1, -1]) { k.box("glow", 14.62, 2.32, -1 + f * 0.414, 0.12, 0.05, 0.008, { tint: [0.5, 2.8, 1.3], lm: 0.4, skip: "", noCast: true }); k.box("glow", 14.44, 2.32, -1 + f * 0.414, 0.12, 0.05, 0.008, { tint: [0.35, 0.05, 0.04], lm: 0.4, skip: "", noCast: true }); }
  yield; k.box("rubber", 14, 0.001, 0.35, 1.0, 0.012, 1.0, { tint: [0.1, 0.11, 0.115], lm: 7, bevel: 0.004 }); for (const s of [-1, 1]) for (const [q, r, l] of [[0.24, 0.05, 0.2], [0.44, 0.04, 0.09]]) k.at(14 + s * 0.12, 0, q, -s * 0.12, () => soft(k, "lacquer", 0, 0.0115, 0, r * 2, 0.004, l, { tint: AMBER, lm: 3, e: 0.9, seg: 14, rows: 4 }));
  yield; hang(R, 14, 3.02, 0.9, 0, 3.6, 0.86, way(words("Security"), { icon: "scan" }), 8.225, { px: 270, back: rear, cable: true, frame: BRASS }); R.solids.push(...belts(k, [[12.6, 4.6], [12.6, 2.6]]), ...belts(k, [[15.2, 4.6], [15.2, 2.6]]));
  // The camera, clear quart bags and sign face the line for screening.
  yield; const instructions = R.pic(.76,.163,way("ID & Boarding Pass"),580);
  yield; k.rect("pic",[11.22,1.26,.5515],[.76,0,0],[0,.141,0],{pic:instructions,lm:8,noCast:true});
  yield; k.box("lacquer",11.92,h,.41,.13,.16,.108,{tint:DEEP,bevel:.012,lm:6});
  yield; k.at(11.92,h+.09,.463,0,()=>{
    k.grid("gloss",[[.036,0],[.035,.013],[.022,.018],[0,.019]].map(([r,d])=>
      Array.from({length:15},(_,j):V3=>[r*Math.cos(j*P/7),r*Math.sin(j*P/7),d])),{tint:COAL,lm:4});
  });
  yield; k.box("brushed",11.92,h+.115,.48,.02,.012,.008,{tint:STEEL,lm:2,skip:"n"});
  yield; k.box("paper",11.32,h,.31,.248,.111,.16,{tint:STONE,lm:6,bevel:.009});
  yield; k.rect("pic",[11.202,h+.007,.392],[.236,0,0],[0,.098,0],{pic:R.pic(.236,.098,plaque("Quart bags\nPlease take one","#193550","#f6efdb"),800),lm:6,noCast:true});
  yield; for(let i=0;i<4;i++) k.grid("pane",[[[11.23,h+.111,.27+i*.019],[11.41,h+.111,.27+i*.019]],[[11.23,h+.205-i*.017,.24+i*.04],[11.41,h+.201-i*.014,.24+i*.04]]],{lm:.5,noCast:true});
  // a steel table where a bag is opened
  yield; k.box("steel", 17.3, 0.84, -2.1, 0.7, 0.03, 1.4, { tint: [0.75, 0.76, 0.77], lm: 8, bevel: 0.006, skip: "" }); for (const s of [-1, 1]) for (const e of [-1, 1]) k.box("steel", 17.3 + s * 0.31, 0, -2.1 + e * 0.64, 0.035, 0.84, 0.035, { tint: [0.6, 0.61, 0.62], lm: 3, skip: "tb" }); k.box("steel", 17.3, 0.2, -2.1, 0.6, 0.02, 1.26, { tint: [0.6, 0.61, 0.62], lm: 5, skip: "" }); for (let i = 0; i < 5; i++) tray(17.3, .22 + i * .023, -2.35, .038); tray(17.3, 0.87, -1.85, 0.1); for (const [i, c] of ["#e9e4d6", "#9fd0d8", "#f0c98a"].entries()) k.lathe("gloss", 17.22 + i * 0.09, 0.882, -1.9 + (i % 2) * 0.12, [[0.024, 0], [0.026, 0.09], [0.012, 0.1], [0.014, 0.12], [0, .12]], 12, { tint: hex(c), lm: 2 }); R.solids.push([16.95, -2.8, 17.65, -1.4]);
}
/** What the machine shows: a bag seen through, orange, green and blue. */
const xray: Draw = (g, w, h) => { g.fillStyle = "#f4f6f4"; g.fillRect(0, 0, w, h); g.globalAlpha = 0.6; g.fillStyle = "#f0a24a"; g.beginPath(); g.roundRect(w * 0.14, h * 0.16, w * 0.72, h * 0.7, h * 0.1); g.fill(); g.fillStyle = "#6fa85a"; g.beginPath(); g.roundRect(w * 0.24, h * 0.3, w * 0.3, h * 0.42, 6); g.fill(); g.fillStyle = "#2f62a8"; g.fillRect(w * 0.28, h * 0.4, w * 0.2, h * 0.2); g.beginPath(); g.ellipse(w * 0.7, h * 0.5, w * 0.06, h * 0.2, 0, 0, 7); g.fill(); g.fillRect(w * 0.18, h * 0.76, w * 0.64, h * 0.03); g.strokeStyle = "#2f62a8"; g.lineWidth = 3; g.beginPath(); g.arc(w * 0.62, h * 0.32, h * 0.07, 0, 7); g.stroke(); g.globalAlpha = 1; };
/** Gate 8: Nina's counter, the seats, the way out to the plane. */
function* gate(R: RoomSet): Generator<void, void> {
  const k = R.k, x = 18.5, z = -8.4, T = 1.08; yield; counter(k, x, z, 3, 0.9); yield; hang(R, x, 3.12, -8.7, 0, 5.6, 0.92, way("Gate 8\nFlight 223 to Boston", { icon: "plane" }), (_, q) => vault(q) - 0.02, { px: 235, back: rear, cable: true, frame: BRASS });
  yield; monitor(k, 17.7, T, -8.5, P + 0.3, { pic: R.pic(0.5, 0.3, formScreen(2), 380, "form2") }); yield; keyboard(k, 17.75, T, -8.72, P); k.box("lacquer", 19.2, T, -8.25, 0.2, 0.16, 0.24, { tint: COAL, lm: 5, bevel: 0.02 }); k.rect("glow", [19.13, T + 0.161, -8.18], [0.14, 0, 0], [0, 0, -0.1], { tint: [0.4, 1.5, 0.9], lm: 0.4, noCast: true }); yield; rod(k, "lacquer", [[19.62, T, -8.4], [19.62, T + 0.2, -8.4], [19.64, T + 0.34, -8.33]], 0.008, { tint: COAL, lm: 1 }); yield; soft(k, "lacquer", 19.64, T + 0.33, -8.34, 0.035, 0.05, 0.05, { tint: COAL, lm: 2, e: 1, seg: 10, rows: 6 }); yield; asters(k,17.2,T,-8.2,.86,6);
  yield; handCard(R,18.75,T,-8.102,"Flight 223 · Boston\nBoarding 7:30 a.m.",{w:.4,h:.176,rot:-.09,bg:"#142839",ink:"#fff5d5"});
  yield; hang(R,15.79,4.9,-5.42,0,2.65,.53,way("Gates 10 & 12",{arrow:"<"}),(_,q)=>vault(q)-.02,{px:225,frame:BRASS,back:rear});
  // One line for each pair of boarding groups.
  yield; R.solids.push(...belts(k, [[19.95, -7.4], [19.95, -5.2]]), ...belts(k, [[17.0, -7.4], [17.0, -5.2]]).map((b) => b)); for (const [X, t] of [[17.0, "Groups 1–2"], [19.95, "Groups 3–4"]] as [number, string][]) { k.box("steel", X, 0.97, -5.2, 0.02, 0.23, 0.02, { tint: BRONZE, lm: 1, skip: "b" }); k.box("lacquer", X, 1.2, -5.2, 0.42, 0.26, 0.02, { tint: BRONZE, lm: 3, skip: "" }); k.rect("pic", [X - 0.2, 1.21, -5.189], [0.4, 0, 0], [0, 0.24, 0], { pic: R.pic(0.4, 0.24, plaque(t, "#162737", "#fbf6ea", { border: null, size: 0.42, worn: 0 }), 360), lm: 8, noCast: true }); }
  yield; for (const [i, [X, Z]] of [[17, 1], [20, 1], [17, 4], [20, 4]].entries()) rowSeats(k, X, Z, 0, 4, { wood: OAK, pad: [NAVY, NAVY, i % 2 ? RUSSET : NAVY, NAVY] as RGB[], metal: BRONZE, table: i === 2 ? 2 : undefined }); yield; cup(k, 17.32, 0.43, 4.02, STONE, { fill: [0.05, 0.022, 0.01], turn: 1 }); yield; suitcase(k, 18.5, 0, 1.05, 0.1, { tint: hex("#4a7f8c"), pull: 0.3, h: 0.54 }); yield; suitcase(k, 15.55, 0, 1.4, 0.3, { tint: AMBER, kind: "pack" }); yield; suitcase(k, 20.75, 0, 4.7, 0.6, { tint: hex("#7a2f3a"), pull: 0.32, h: 0.55 });
  // a post with sockets for telephones, between the rows
  yield; k.box("oak", 18.5, 0, 2.62, 0.24, 1.0, 0.24, { tint: OAK, lm: 6, bevel: 0.01, rot: true }); k.box("marble", 18.5, 1.0, 2.62, 0.3, 0.03, 0.3, { tint: STONE, lm: 5, bevel: 0.006, skip: "" }); for (let s = 0; s < 4; s++) k.at(18.5, 0, 2.62, (s * P) / 2, () => k.at(0, 0, 0.12, 0, () => { socket(k, 0, 0.7); socket(k, 0, 0.52); })); R.solids.push([18.35, 2.47, 18.65, 2.77]);
  yield; R.wall("right",()=>{for(const t of [14.2,17.1]) k.at(t,0,.0,0,()=>{
    k.box("oak",0,0,.043,.15,.23,.086,{tint:OAK,lm:6,bevel:.007});
    k.at(0,0,.086,0,()=>socket(k,0,.056));
  });});
  // the corner by the window: deep chairs, a lamp, a rug
  yield; k.box("woolRug", 19.6, 0.001, 7.7, 3.5, 0.012, 2.7, { tint: hex("#f0e0c0"), lm: 9, bevel: 0.004 }); yield; sofa(k, 19.5, 6.75, 0, 1.9, hex("#d8cdb8"), { mat: "weave", pillows: [RUSSET, NAVY] }); yield; rattanChair(k, 21.05, 7.85, -P / 2 - 0.1, { linen: LINEN, pillow: NAVY }); yield; rattanChair(k, 18.15, 8.05, P / 2 + 0.15, { linen: LINEN, pillow: RUSSET }); yield; drumTable(k, 19.6, 7.95, 0.42, 0.38, { tint: STONE }); yield; posy(k, 19.52, 0.38, 7.86, RUSSET, hex("#f7ead2"), 9, 1.2); for (let i = 0; i < 3; i++) k.box("paper", 19.76, 0.381 + i * 0.006, 8.1, 0.21, 0.005, 0.28, { tint: [WHITE, SAND, NAVY][i], lm: 3 }); yield; floorLamp(k, 21.3, 6.6, (p, q) => R.lamp(p, q), { power: 9 }); R.solids.push([18.5, 6.3, 20.5, 7.2], [20.6, 7.4, 21.55, 8.35], [17.7, 7.6, 18.6, 8.5], [19.15, 7.5, 20.05, 8.4], [21.1, 6.4, 21.5, 6.8]);
  // the departures' board
  yield; hang(R, 11.26, 3.52, -.65, -.26, 3.32, 2.08, flights(true), 8.225, { px: 275, lit: true, frame: BRASS });
  yield; hang(R, -7.61, 3.22, 2.28, .3, 3.54, 1.73, flights(false), (_,q)=>vault(q)-.02, { px: 275, lit: true, frame: BRASS });
}
/** What the people at the counters work with: the belt for the cases, printers and their paper, labels, forms, stamps, gloves, a drink. */
function staff(R: RoomSet) {
  const k = R.k, T = 1.08;
  // The belt behind the bag scale takes suitcases up to a rubber curtain.
  { const x = 8.62, W = 0.66, z0 = -8.75, z1 = -10.69, y = 0.36, L = z0 - z1, zc = (z0 + z1) / 2; for (const s of [-1, 1]) k.box("steel", x + s * (W / 2 + 0.04), 0.06, zc, 0.07, y + 0.05, L, { tint: [0.72, 0.73, 0.74], lm: 6, bevel: 0.01, skip: "b" }); k.box("rubber", x, 0.06, zc, W, y - 0.08, L, { tint: COAL, lm: 2, skip: "tb" }); k.box("steel", x, y - 0.03, z0 + 0.02, W + 0.14, 0.09, 0.05, { tint: [0.72, 0.73, 0.74], lm: 4, bevel: 0.01, skip: "b" }); k.rect("rubber", [x - W / 2, y, z0], [W, 0, 0], [0, 0, -L], { tint: [0.055, 0.057, 0.06], lm: 8 }); for (let i = 0; i < 8; i++) k.box("rubber", x, y, z0 - 0.2 - i * 0.24, W, 0.003, 0.012, { tint: [0.11, 0.11, 0.115], lm: 1, skip: "b", noCast: true }); k.box("steel", x, 0, zc, W, 0.06, L - 0.1, { tint: COAL, lm: 2, skip: "tb" });
    k.box("steel", x, y + 0.72, z1 + 0.34, W + 0.18, 0.1, 0.1, { tint: BRONZE, lm: 4, bevel: 0.01, skip: "" }); for (const s of [-1, 1]) k.box("steel", x + s * (W / 2 + 0.05), y, z1 + 0.34, 0.08, 0.74, 0.1, { tint: BRONZE, lm: 4, bevel: 0.01, skip: "tb" }); for (let i = 0; i < 9; i++) k.box("rubber", x - W / 2 + 0.037 + i * 0.0735, y + 0.02, z1 + 0.34 + (i % 2) * 0.008, 0.07, 0.7, 0.005, { tint: [0.04, 0.042, 0.045], lm: 3, skip: "t" }); suitcase(k, x + 0.02, y + .003, z0 - .88, 0.12, { tint: hex("#a5432c"), flat: true, h: 0.62, w: 0.42, d: 0.24, tag: true }); R.solids.push([8.2, -10.9, 9.05, -7.6]); }
  // Keep the full set of printing and payment tools at Kevin’s window on phones.
  for (const [i, X] of [4, 6, 8].entries()) k.with({pc:i!==1},()=>{
    k.box("lacquer", X - 0.78, T, -8.3, 0.17, 0.17, 0.22, { tint: [0.09, 0.095, 0.1], lm: 4, bevel: 0.014 }); 
    const paperStart=k.pieces.length;
    board(k, "paper", curve([[X - 0.78, T + 0.12, -8.185], [X - 0.78, T + 0.13, -8.14], [X - 0.78, T + 0.08, -8.08], [X - 0.78, T + 0.006, -8.02], [X - 0.78, T + 0.003, -7.9 - i * 0.03]] as V3[], 3), [1, 0, 0], 0.055, 0.0012, { tint: WHITE, lm: 3 });
    // The top face of the curved roll runs from the printer towards the customer.
    imprint(k.pieces[paperStart+2],R.pic(.055,.312,printerStock,1480,"bag-roll"),false,true);
    k.box("glow", X - 0.72, T + 0.13, -8.189, 0.012, 0.008, 0.003, { tint: [0.4, 1.8, 0.7], lm: 0.2, skip: "n", noCast: true });
    if (i !== 1) papers(R, X + 0.84, T, -8.2, P + 0.15 * (i - 1), 4, { seed: i + 11, clip: i === 2 });
    terminal(R,"READY",()=>cardReader(k, X - 0.22, T, -7.95, 0.2 - i * 0.15));
    for (let j = 0; j < 4 - i; j++) k.box("paper", X - 0.5 + j * 0.002, T + j * 0.0022, -8.02, 0.09, 0.0022, 0.2, { tint: [hex("#e8a33d"), WHITE, hex("#c8553d")][(i + j) % 3], lm: 2, skip: "b" });
    imprint(k.pieces[k.pieces.length-1],R.pic(.09,.2,bagLabel,1580,"bag-label"));
  });
  k.lathe("linen", 5.15, T, -8.32, [[0.02, 0], [0.055, 0], [0.055, 0.056], [0.02, 0.056]], 18, { tint: WHITE, lm: 3 }); k.lathe("lacquer", 7.35, T, -8.36, [[0.036, 0], [0.038, 0.18], [0.034, 0.19], [0.034, 0.2], [0.02, 0.215], [0, 0.216]], 16, { tint: hex("#2f8f8a"), lm: 3 });
  // immigration: a passport open under the lamp, another in the tray, two stamps on their cushion, a box of forms, a bottle of water
  for (const [i, x] of [-16, -12].entries()) { const T2 = 1.02; k.at(x + (i ? 0.2 : -0.22), T2, -7.32, 0.15, () => { for (const s of [-1, 1]) k.rect("linen", [s < 0 ? -0.09 : 0, 0.007, 0.062], [0.09, 0, 0], [0, 0, -0.124], { tint: s < 0 ? hex("#e8dfc6") : hex("#dfe6da"), lm: 5, noCast: true }); k.box("leather", 0, 0, 0, 0.184, 0.006, 0.13, { tint: hex("#2c4a3a"), lm: 3, skip: "b" }); k.box("paper", -0.045, 0.0072, -0.02, 0.03, 0.0008, 0.04, { tint: hex("#8a6a5a"), lm: 1, skip: "b", noCast: true }); }); for (const s of [0, 1]) k.lathe("oak", x + (i ? 0.62 : -0.62) + s * 0.07, T2 + 0.012, -7.66, [[0.02, 0], [0.022, 0.014], [0.009, 0.03], [0.015, 0.065], [0, 0.075]], 12, { tint: OAK, lm: 2 }); k.box("lacquer", x + (i ? 0.655 : -0.585), T2, -7.66, 0.2, 0.012, 0.1, { tint: hex("#7a2438"), lm: 2, bevel: 0.003 }); papers(R, x + (i ? -0.12 : 0.1), T2, -7.62, P + 0.1, 4, { seed: 21 + i }); k.lathe("pane", x + (i ? 0.86 : -0.86), T2, -7.92, [[0, 0], [0.032, 0], [0.034, 0.13], [0.012, 0.17], [0.012, 0.19]], 14, { lm: 1, noCast: true }); k.lathe("lacquer", x + (i ? 0.86 : -0.86), T2 + 0.188, -7.92, [[0.014, 0], [0.014, 0.018], [0, 0.019]], 10, { tint: NAVY, lm: 1 }); }
  // customs: gloves in their box, a lamp to look with, the list on its board
  k.at(-1.15, 0, -6.45, -P / 2, () => { k.at(0.24, 1.02, -0.05, 0.1, () => { k.box("linen", 0, 0, 0, 0.13, 0.06, 0.2, { tint: hex("#bcd6e6"), lm: 3, bevel: 0.004 }); soft(k, "linen", 0, 0.05, 0, 0.06, 0.05, 0.1, { tint: hex("#3f7fb0"), lm: 2, e: 0.8, seg: 10, rows: 5 }); }); k.tube("lacquer", [[-0.26, 1.035, -0.04], [-0.26, 1.0, 0.14]], 0.016, 9, { tint: COAL, lm: 2 }); });
  // Security. The bowl for keys and coins and the stool at the screens.
  k.lathe("lacquer", 17.12, 0.87, -2.45, [[0.06, 0], [0.11, 0.03], [0.12, 0.05], [0.112, 0.05], [0.06, 0.01], [0, 0.01]], 20, { tint: hex("#8d989a"), lm: 3 }); for (let i = 0; i < 7; i++) k.lathe("brass", 17.12 + Math.cos(i * 2.4) * 0.045, 0.881, -2.45 + Math.sin(i * 2.4) * 0.045, [[0.013, 0], [0.013, 0.002], [0, 0.002]], 9, { tint: i % 2 ? BRASS : STEEL, lm: 0.5, noCast: true, pc: true });
  // leaflets about the town where the ways part, and what wheels leave on a floor: thin dark lines round the bends
  leaflets(R, -7.45, 11.2, P + 0.15, [["Free|map", "#1f6f6a", "#f6e7c0"], ["Beaches", "#e8a33d", "#1c3d3b"], ["Taxis", "#f3e9d2", "#a5432c"], ["Museums", "#a5432c", "#f6e7c0"]]);
  const r = rng(55); for (let i = 0; i < 16; i++) { const x = -9 + r() * 20, z = -4 + r() * 11, a = r() * 6.28, l = 0.7 + r() * 1.6, b = (r() - 0.5) * 0.9, n = 7, row = (o: number): V3[] => Array.from({ length: n }, (_, j): V3 => { const t = j / (n - 1), g = a + b * t; return [x + Math.cos(a) * l * t + Math.cos(g + P / 2) * (o + b * t * t * 0.5), 0.0026, z + Math.sin(a) * l * t + Math.sin(g + P / 2) * (o + b * t * t * 0.5)]; }); const q = [row(-0.006), row(0.006)]; k.grid("granito", q, { tint: [0.62, 0.57, 0.5], lm: 1, noCast: true, flip: true }); }
}
function* stand(R: RoomSet): Generator<void, void> {
  const k = R.k, x = 8.6, z = 7.6, T = 0.88; k.box("oak", x, 0.08, z, 2.36, T - 0.13, 0.94, { tint: mul(OAK, 0.72), lm: 7, skip: "t" }); k.box("rubber", x, 0, z, 2.2, 0.08, 0.8, { tint: COAL, lm: 2, skip: "tb" }); for (let i = 0; i < 12; i++) for (const s of [-1, 1]) k.box("oak", x - 1.08 + i * 0.197, 0.1, z + s * 0.478, 0.17, T - 0.17, 0.022, { tint: mul(OAK, 0.88 + ((i * 5) % 4) * 0.06), lm: 6, bevel: 0.004, skip: s > 0 ? "n" : "s", rot: true, off: [i, i * 0.3] }); k.box("oak", x, T - 0.05, z, 2.48, 0.05, 1.08, { tint: OAK, lm: 12, bevel: 0.01, skip: "" });
  // Local gifts. Folded wool blankets, prints and maple syrup.
  yield; for (let i=0;i<5;i++) for (let j=0;j<3;j++)
    k.with({pc:j<2 && i%2===1},()=>mapleSyrup(k,x-.99+i*.152,T,z-.28+j*.21,1.13,.14*Math.sin(i+j)));
  yield; const C = [[CORAL, hex("#e8a33d"), NAVY], [hex("#7a2f4b"), STONE, SAGE], [hex("#2f5a78"), SAND, RUSSET]]; C.forEach((c, i) => c.forEach((t, j) => { k.at(x + 0.05 + i * 0.32, T + j * 0.046, z - 0.24, (j - 1) * 0.04, () => soft(k, j===2?"tartan":"weave", 0, 0, 0, 0.29, 0.046, 0.36, { tint: t, lm: 6, e: 0.2, ev: 0.6, seg: 18, rows: 6 })); }));
  yield; const label=R.pic(.22,.15,poster,880,"gifts");
  yield; for(let i=0;i<4;i++) {
    const X=x-.12+i*.31;
    k.box("paper",X,T,z+.24,.22,.038,.15,{tint:STONE,lm:4});
    k.rect("pic",[X-.11,T+.039,z+.315],[.22,0,0],[0,0,-.15],{pic:label,lm:6,noCast:true});
  }
  yield; asters(k,x+1.03,T,z-.22,1.4);
  yield; k.rect("pic", [x - 0.62, 0.3, z + 0.4905], [1.24, 0, 0], [0, 0.34, 0], { pic: R.pic(1.24, 0.34, plaque("Maine Gifts", "#efe4d0", "#4a3626", { font: SERIF, border: null, size: 0.62 }), 260), lm: 8, noCast: true });
}

// ---------------------------------------------------------------------------------------------- the middle
/** Beach grass and asters at the fork, a screen of slats between the queues. */
function* fork(R: RoomSet): Generator<void, void> {
  const k = R.k, x = 1.75, z = 7.55, r = 1.08, h = 0.5, seg = 40, sx = 1.65; R.solids.push([x - r * 0.8, z - r * 0.8, x + r * 0.8, z + r * 0.8]); const wall2 = (rad: number, y0: number, y1: number, inn = false) => [y0, y1].map((y) => { const p = Array.from({ length: seg + 1 }, (_, i): V3 => { const a = (inn ? 1 : -1) * (i / seg) * P * 2; return [x + Math.cos(a) * rad, y, z + Math.sin(a) * rad]; }); return p; });
  yield; k.grid("rubber", wall2(r - 0.06, 0, 0.06), { tint: COAL, lm: 3 }); k.grid("beadboard", wall2(r, 0.03, h - 0.05), { tint: OAK, lm: 11 }); k.lathe("stone", x, h - 0.05, z, [[r, 0], [r + 0.045, 0.006], [r + 0.062, 0.028], [r + 0.058, 0.055], [r + 0.03, 0.074], [r - 0.12, 0.078], [r - 0.155, 0.066], [r - 0.17, 0.0]], seg, { tint: [1.02, 0.92, 0.79], lm: 9 }); k.lathe("stone", x, 0, z, [[r + 0.022, 0], [r + 0.022, 0.026], [r + 0.004, 0.036]], seg, { tint: [.36,.34,.32], lm: 5 }); yield; disc(k, "soil", x, h - 0.03, z, r - 0.15, { lm: 8, seg: 32, tint: [.52,.46,.39] });
  yield; for (const [i,[dx,dz,size]] of [[-.58,-.19,.82],[-.18,-.56,.96],[.27,-.54,.67],[-.58,.22,.59],[-.16,-.09,.46]].entries()) {
    yield; grass(k,x+dx,h-.03,z+dz,size,i+19,"low");
  }
  yield; for (const [i,[dx,dz,size]] of [[-.36,.41,1.08],[.01,.57,1.09],[.04,.21,1.3],[.42,.34,1.23],[.59,-.13,1.14]].entries()) {
    yield; flowers(k,x+dx,h-.03,z+dz,size,i+32);
  }
  yield; for(let i=0;i<17;i++){
    if(i%4===3) yield;
    const a=2*P*i/17+.088*Math.cos(3*i), radius=.68+.115*Math.sin(2*i+1);
    grass(k,x+radius*Math.cos(a),h-.03,z+radius*Math.sin(a),.35+.117*Math.cos(a+1)+.079*Math.sin(i*1.7),42+i,false);
  }
  yield; const W = 2.98, H = .51, Y = 2.56;
  yield; for (const s of [-1, 1]) k.tube("steel", [[sx + s * W * 0.4, Y + H, z], [sx + s * W * 0.4, vault(z) - 0.02, z]], 0.009, 6, { tint: BRASS, lm: 1 }); k.box("lacquer", sx, Y - 0.02, z, W + 0.04, H + 0.04, 0.08, { tint: BRASS, lm: 6, bevel: 0.008, skip: "" }); k.rect("pic", [sx - W / 2, Y, z + 0.0412], [W, 0, 0], [0, H, 0], { pic: R.pic(W, H, both, 380), tint: [1.15, 1.13, 1.1], lm: 13, noCast: true }); k.at(sx, Y, z, P, () => k.rect("pic", [-W / 2, 0, 0.0412], [W, 0, 0], [0, H, 0], { pic: R.pic(W, H, way("Exit", { arrow: "^", icon: ["taxi", "bus"] }), 200), lm: 9, noCast: true }));
  // The grasses flank the slats, with a clear strip down the middle.
  yield; const X = 1, z0 = 0.02, z1 = 5.98, L = z1 - z0, zc = 3; for (const s of [-1, 1]) k.rect("beadboard", s > 0 ? [X + 0.19, 0.06, z1] : [X - 0.19, 0.06, z0], [0, 0, -s * L], [0, 0.4, 0], { tint: OAK, lm: 8 }); for (const s of [-1, 1]) k.rect("beadboard", s > 0 ? [X - 0.19, 0.06, z1] : [X + 0.19, 0.06, z0], [s * 0.38, 0, 0], [0, 0.4, 0], { tint: OAK, lm: 8 }); k.box("rubber", X, 0, zc, 0.3, 0.06, L - 0.08, { tint: COAL, lm: 2, skip: "tb" }); for (const s of [-1, 1]) { k.box("marble", X + s * 0.17, 0.46, zc, 0.07, 0.045, L + 0.06, { tint: STONE, lm: 5, bevel: 0.006, skip: "" }); k.box("marble", X, 0.46, zc + s * (L / 2 - 0.005), 0.4, 0.045, 0.07, { tint: STONE, lm: 4, skip: "" }); } k.rect("soil", [X - 0.15, 0.455, z1 - 0.03], [0.3, 0, 0], [0, 0, -L + 0.06], { lm: 6 });
  yield; const r2 = rng(12); for (let i = 0; i < 34; i++) k.box("oak", X, 0.44, z0 + 0.12 + (i * (L - 0.24)) / 33, 0.055, 1.14, 0.034, { tint: mul(OAK, 0.88 + r2() * 0.2), lm: 5, skip: "b", rot: true, off: [r2() * 4, r2() * 4] }); k.box("steel", X, 0.9, zc, 0.02, 0.03, L - 0.2, { tint: BRONZE, lm: 2, skip: "" }); k.box("oak", X, 1.57, zc, 0.13, 0.035, L - 0.12, { tint: OAK, lm: 7, bevel: 0.008, skip: "" }); for(let i=0;i<14;i++) { if(i%3===0) yield; grass(k,X+(i%2?.087:-.087),.455,z0+.24+i*.42,.86+(i%4)*.1,i+31,"low",.12); }
}
/** Low planting between the benches. */
function* planter(R: RoomSet, x: number, z: number, seed: number): Generator<void, void> {
  const k = R.k, w = 4.2, d = 1.0, h = 0.55; k.box("rubber", x, 0, z, w - 0.1, 0.06, d - 0.1, { tint: COAL, lm: 2, skip: "tb" }); for (const s of [-1, 1]) { k.rect("beadboard", s > 0 ? [x - w / 2, 0.06, z + d / 2] : [x + w / 2, 0.06, z - d / 2], [s * w, 0, 0], [0, h - 0.1, 0], { tint: OAK, lm: 9 }); k.rect("beadboard", s > 0 ? [x + w / 2, 0.06, z + d / 2] : [x - w / 2, 0.06, z - d / 2], [0, 0, -s * d], [0, h - 0.1, 0], { tint: OAK, lm: 8 }); k.box("marble", x, h - 0.045, z + s * (d / 2 - 0.05), w + 0.1, 0.05, 0.16, { tint: STONE, lm: 7, bevel: 0.01, skip: "" }); k.box("marble", x + s * (w / 2 - 0.05), h - 0.0445, z, 0.16, 0.049, d - 0.1, { tint: STONE, lm: 6, bevel: 0.01, skip: "" }); } k.rect("soil", [x - w / 2 + 0.05, h - 0.03, z + d / 2 - 0.05], [w - 0.1, 0, 0], [0, 0, -d + 0.1], { lm: 7 });
  yield; for(let i=0;i<9;i++) {
    if(i%2===1) yield;
    const X=x-1.74+.435*i;
    if (i%3===0) flowers(k,X,h-.03,z,1.28,seed*33+i);
    else grass(k,X,h-.03,z,.65+.34*Math.sin(i*P/8),seed*24+i,"low");
  }
  yield; for (const s of [-1, 1]) { const Z = z + s * 1.15; for (let i = 0; i < 4; i++) k.box("oak", x, 0.42, Z - 0.2 + i * 0.133, 3.4, 0.035, 0.115, { tint: mul(OAK, 0.92 + ((i * 3) % 4) * 0.05), lm: 9, bevel: 0.007, skip: "", off: [i * 0.7, i * 0.4] }); for (const e of [-1, 0, 1]) { const X = x + e * 1.42; for (const q of [-0.18, 0.18]) k.box("steel", X, 0, Z + q, 0.05, 0.42, 0.014, { tint: BRONZE, lm: 3, skip: "tb" }); k.box("steel", X, 0.4, Z, 0.05, 0.018, 0.46, { tint: BRONZE, lm: 2, skip: "t" }); k.box("steel", X, 0, Z, 0.05, 0.012, 0.42, { tint: BRONZE, lm: 2, skip: "b" }); } }
}
/** The welcome, in letters along a board of oak over the counters. */
function* welcome(R: RoomSet): Generator<void, void> {
  const k=R.k, W=11.94, H=.78, y=5.69, z=-10.6, c=-5.0;
  yield; k.box("beadboard",c,y,z,W,H,.07,{tint:HARBOR.chalk,lm:7,bevel:.01,skip:""});
  yield; k.box("brass",c,y-.004,z+.04,W,.014,.012,{tint:BRASS,lm:2,skip:"n"});
  yield; k.rect("pic",[c-W/2+.1,y+.04,z+.0365],[W-.2,0,0],[0,H-.08,0],{pic:R.pic(W-.2,H-.08,(g,w,h)=>{
    g.fillStyle="#ede8dc"; g.fillRect(0,0,w,h); g.textAlign="center"; g.textBaseline="middle";
    g.letterSpacing=h*.075+"px"; g.fillStyle="#182639";
    fit(g,"MAPLE HARBOR AIRPORT",w*.5,h*.54,w*.96,h*.73,SERIF,"700");
  },160),lm:8,noCast:true});
  yield; for(const X of [-5.64,-1.9,1.9,5.64]) k.tube("steel",[[c+X,y+H,z],[c+X,vault(z),z]],.008,6,{tint:BRONZE,lm:1});
}

// ---------------------------------------------------------------------------------------------- the birds
/** The gulls are fixed under the ridge, clear of the signs and lamps. */
function* flock(R:RoomSet): Generator<void, void> {
  const r=rng(77);
  yield; for(const [x,y,z,a] of [
    [-5.15,5.43,4.08,.64],[-3.63,5.11,3.26,1.26],[-2.09,5.48,4.22,-.65],[-1.28,5.32,3.73,-1.06],
    [.32,5.08,3.12,1],[1.67,5.28,3.63,-1.15],[2.85,5.52,4.44,1],[4.4,5.12,3.28,-1.4],
    [-4.84,6.33,1.6,1.55],[-1.9,6.35,.96,.83],[1.04,5.86,.42,-.8],[3.98,5.42,-.16,-.33],
    [4.96,5.58,-1.54,-1.8],[5.01,5.67,3.94,.76],[7.38,6.25,-2.73,-1.13],[10.7,5.85,-3.18,-1.12],[13,5.54,-5,-.4],
    [-8.76,5.73,-.42,-1],[-10.56,6,-3.17,-.27],[-12.4,5.24,-3.42,-.6]
  ]) gull(R.k,x,y,z,a,r()*.86-.32,.89+r()*.49,Math.abs(z)<SKY ? (x===-1.9?8.12:8.26) : vault(z));
}

// ---------------------------------------------------------------------------------------------- outside
/** The apron behind the glass: concrete with its yellow lines, the plane to Boston, a cart of luggage; behind it the picture of the land. */
function* outside(R: RoomSet): Generator<void, void> {
  const k = R.k, C: RGB = [0.56, 0.55, 0.52]; k.rect("plaster", [-46, -0.06, -13.2], [92, 0, 0], [0, 0, -36], { tint: C, lm: 0.7, noCast: true }); const L = (x: number, z: number, w: number, d: number, t: RGB = hex("#e0a92e")) => k.rect("lacquer", [x, t === WHITE ? -0.046 : -0.05, z + d], [w, 0, 0], [0, 0, -d], { tint: t, lm: 0.5, noCast: true }); L(-46, -20.2, 92, 0.18); L(-46, -20.6, 92, 0.1, WHITE); L(6, -40, 0.18, 19.8); L(-46, -44, 92, 0.25); for (let i = 0; i < 8; i++) L(19.2 + (i % 2) * 0.0, -15 - i * 0.62, 1.7, 0.34, WHITE);
  // the land: the picture taken from here, on a great half dome
  yield; const D = 52; k.grid("view-back", [-0.16, -0.05, 0, 0.12, 0.3, 0.55, 0.85, 1.2].map((e) => Array.from({ length: 25 }, (_, i): V3 => { const a = -P / 2 + ((i / 24) * 1.08 - 0.04) * P; return [Math.sin(a) * D * Math.cos(e), 1.6 + Math.sin(e) * D, -13 - Math.cos(a) * D * Math.cos(e)]; })), { noCast: true, lm: 0.02 });
  // Low grasses leave the maples in the view beyond the runway clear.
  // Thin only the far row on phones to pay for the tools on the check-in desk.
  yield; k.rect("soil", [-22.4, -0.04, -14.1], [18.4, 0, 0], [0, 0, -3.2], { lm: 0.6, noCast: true }); k.rect("soil", [9.6, -0.04, -14.1], [8.6, 0, 0], [0, 0, -3.2], { lm: 0.6, noCast: true });
  yield; for(let i=0;i<31;i++) { if(i%6===5) yield; grass(k,i<21?-21.65+i*.83:9.94+(i-21)*.83,-.04,-15.58+.46*Math.sin(i*3),.68+.46*Math.cos(i*1.7)**2,i+82,false,1,i%6===2?3:4); }
  yield; k.at(6, 0, -29.5, P / 2 + 0.12, () => plane(R)); k.at(-9.5, 0, -19, 0.35, () => cart(k)); for (const [x, z] of [[1.5, -21.4], [11.2, -22.2], [-4.6, -23.6]]) k.at(x, -0.06, z, 0, () => { k.lathe("lacquer", 0, 0, 0, [[0.16, 0], [0.16, 0.02], [0.11, 0.03], [0.02, 0.5], [0, 0.5]], 12, { tint: CORAL, lm: 2 }); k.lathe("lacquer", 0, 0.2, 0, [[0.079, 0], [0.058, 0.11]], 12, { tint: WHITE, lm: 1 }); });
}
/** A small airliner with two propellers, its nose to +z; the line is invented. */
function plane(R: RoomSet) {
  const k = R.k, Y = 2.35, W: RGB = [0.92, 0.91, 0.88], q = { tint: W, lm: 1.4 }, B: [number, number, number][] = [[12.9, 0.05, -0.25], [12.6, 0.42, -0.2], [12.0, 0.78, -0.12], [11.2, 1.08, -0.05], [10.2, 1.28, 0], [8.8, 1.36, 0], [-5, 1.36, 0], [-8, 1.18, 0.16], [-10.5, 0.78, 0.5], [-12.6, 0.34, 0.82], [-13.4, 0.08, 0.94]], ring = (a0: number, a1: number, n: number, o = 0) => B.map(([z, r, y]): V3[] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [Math.sin(a) * (r + o), Y + y + Math.cos(a) * (r + o), z]; }));
  k.grid("gloss", ring(-2.1, 2.1, 18), q); k.grid("gloss", ring(2.1, P * 2 - 2.1, 10), { ...q, tint: hex("#1f6f6a") }); k.grid("gloss", ring(2.02, 2.1, 1, 0.006), { ...q, tint: AMBER }); k.grid("gloss", ring(P * 2 - 2.1, P * 2 - 2.02, 1, 0.006), { ...q, tint: AMBER });
  // windows, doors, the pilots' glass
  for (const s of [-1, 1]) { for (let i = 0; i < 17; i++) { const a = s * 1.32, z = 7.4 - i * 0.78, r = 1.367, c = (u: number, v: number): V3 => { const t = a + u * 0.11; return [Math.sin(t) * r, Y + Math.cos(t) * r, z + v * 0.13]; }; k.grid("gloss", s > 0 ? [[c(1, 1), c(1, -1)], [c(-1, 1), c(-1, -1)]] : [[c(1, -1), c(1, 1)], [c(-1, -1), c(-1, 1)]], { tint: [0.03, 0.04, 0.05], lm: 0.8 }); } const w = (z0: number, z1: number, a0: number, a1: number) => { const P2 = (z: number, a: number): V3 => { let r = 0.8, y = 0; for (let i = 1; i < B.length; i++) if (z <= B[i - 1][0] && z >= B[i][0]) { const t = (B[i - 1][0] - z) / (B[i - 1][0] - B[i][0]); r = B[i - 1][1] + (B[i][1] - B[i - 1][1]) * t; y = B[i - 1][2] + (B[i][2] - B[i - 1][2]) * t; } return [Math.sin(s * a) * (r + 0.012), Y + y + Math.cos(s * a) * (r + 0.012), z]; }, rows = [a1, a0].map((a) => [z0, (z0 + z1) / 2, z1].map((z) => P2(z, a))); k.grid("gloss", s > 0 ? rows : rows.map((e) => e.reverse()), { tint: [0.03, 0.04, 0.05], lm: 1 }); }; w(12.1, 11.45, 0.08, 0.72); w(11.7, 10.95, 0.8, 1.18); }
  // wings on top, engines, propellers, the tail
  const wing = (x0: number, x1: number, y: number, z: number, c0: number, c1: number, t: number, tint: RGB = W) => { for (const s of [-1, 1]) { const S = (x: number, c: number, h: number): V3[] => [[s * x, y + h * 0.3, z + c * 0.45], [s * x, y + h, z + c * 0.15], [s * x, y + h * 0.7, z - c * 0.2], [s * x, y + h * 0.1, z - c * 0.55], [s * x, y - h * 0.35, z - c * 0.1], [s * x, y - h * 0.2, z + c * 0.35], [s * x, y + h * 0.3, z + c * 0.45]], a = S(x0, c0, t), b = S(x1, c1, t * 0.6); k.grid("gloss", s > 0 ? [b, a] : [a, b], { tint, lm: 1 }); } }; wing(0, 13.4, Y + 1.42, 1.2, 2.6, 1.5, 0.3); wing(0, 3.6, Y + 5.05, -12.6, 1.7, 1.1, 0.14);
  for (const s of [-1, 1]) { const X = s * 4.1, y = Y + 1.05; k.grid("gloss", [[3.9, 0.12], [3.6, 0.42], [2.6, 0.55], [0.5, 0.52], [-1.4, 0.36], [-2.4, 0.1]].map(([z, r]) => Array.from({ length: 13 }, (_, i): V3 => { const a = (i / 12) * P * 2; return [X + Math.sin(a) * r, y + Math.cos(a) * r, z]; })), { tint: W, lm: 1.4 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * P * 2 + s * 0.3, c = Math.cos(a), sn = Math.sin(a); for (const f of [1, -1]) { const w = [[0.15, 0.1], [0.9, 0.13], [1.75, 0.08]].map(([r, b]): V3[] => [[X + sn * r - c * b, y + c * r + sn * b, 3.86 + f * 0.01 - b * 0.4], [X + sn * r + c * b, y + c * r - sn * b, 3.86 + f * 0.01 + b * 0.4]]); k.grid("lacquer", f > 0 ? w : w.map((e) => e.reverse()), { tint: COAL, lm: 0.6 }); } } k.tube("steel", [[X, y - 0.4, 0.4], [X, 0.42, 0.4]], 0.09, 8, { tint: STEEL, lm: 0.6 }); for (const e of [-0.2, 0.2]) k.tube("rubber", [[X + e - 0.09, 0.4, 0.4], [X + e + 0.09, 0.4, 0.4]], 0.44, 14, { tint: COAL, lm: 0.8 }); }
  k.tube("steel", [[0, Y - 1.2, 9.9], [0, 0.3, 9.9]], 0.07, 8, { tint: STEEL, lm: 0.5 }); for (const e of [-0.14, 0.14]) k.tube("rubber", [[e - 0.06, 0.26, 9.9], [e + 0.06, 0.26, 9.9]], 0.3, 12, { tint: COAL, lm: 0.6 }); const T: [number, number][] = [[-9.6, Y + 1.05], [-11.6, Y + 5.0], [-13.6, Y + 5.0], [-13.1, Y + 1.0]], mark = R.pic(3.4, 3.4, (g, w, h) => { g.fillStyle = "#162737"; g.fillRect(0, 0, w, h); icon(g,"plane",w*.5,h*.46,w*.64,"#f1cd82","#162737"); }, 90); for (const s of [-1, 1]) { const V = T.map(([z, y]): V3 => [s * 0.09, y, z]); k.grid("pic", s > 0 ? [[V[0], V[3]], [V[1], V[2]]] : [[V[3], V[0]], [V[2], V[1]]], { pic: mark, lm: 1.4 }); } k.grid("gloss", [[[-0.09, T[0][1], T[0][0]], [0.09, T[0][1], T[0][0]]], [[-0.09, T[1][1], T[1][0]], [0.09, T[1][1], T[1][0]]]], { tint: AMBER, lm: 0.6 });
  // the open door with its stairs, on the hall's side
  for (const s of [-1]) { const a = s * 1.62, r = 1.374, c = (t: number, z: number): V3 => [Math.sin(t) * r, Y + Math.cos(t) * r, z]; k.grid("gloss", [[c(a + s * 0.5, -5.2), c(a + s * 0.5, -4.4)], [c(a, -5.2), c(a, -4.4)], [c(a - s * 0.62, -5.2), c(a - s * 0.62, -4.4)]], { tint: [0.05, 0.05, 0.055], lm: 1 }); for (let i = 0; i < 7; i++) k.box("steel", s * (1.45 + i * 0.27), 1.42 - i * 0.22, -4.8, 0.3, 0.04, 0.76, { tint: STEEL, lm: 1, skip: "" }); for (const e of [-0.4, 0.4]) { k.tube("steel", [[s * 1.35, 1.45, -4.8 + e], [s * 3.2, -0.04, -4.8 + e]], 0.03, 6, { tint: STEEL, lm: 0.6 }); k.tube("steel", [[s * 1.4, 2.3, -4.8 + e], [s * 3.2, 0.95, -4.8 + e]], 0.02, 6, { tint: STEEL, lm: 0.6 }); k.tube("steel", [[s * 3.15, -0.04, -4.8 + e], [s * 3.15, 0.98, -4.8 + e]], 0.02, 6, { tint: STEEL, lm: 0.5 }); } }
}
/** A little tractor with a wagon of suitcases, on its way. */
function cart(k: Kit) {
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, tint: RGB, b = 0.03) => k.box("lacquer", x, y, z, w, h, d, { tint, lm: 1.6, bevel: b, skip: "" }), wheel = (x: number, z: number, r = 0.24) => k.tube("rubber", [[x - 0.07, r - 0.06, z], [x + 0.07, r - 0.06, z]], r, 12, { tint: COAL, lm: 0.8 }); box(0, 0.3, 0, 1.1, 0.45, 2.0, AMBER, 0.08); box(0, 0.75, -0.35, 0.9, 0.35, 0.3, COAL); box(0, 0.72, -0.05, 0.8, 0.1, 0.45, COAL); for (const s of [-1, 1]) { for (const z of [-0.65, 0.65]) wheel(s * 0.5, z); k.tube("steel", [[s * 0.5, 0.7, -0.75], [s * 0.5, 1.75, -0.7]], 0.025, 6, { tint: COAL, lm: 0.6 }); k.tube("steel", [[s * 0.5, 0.7, 0.55], [s * 0.5, 1.75, 0.45]], 0.025, 6, { tint: COAL, lm: 0.6 }); } box(0, 1.74, -0.12, 1.15, 0.06, 1.4, AMBER); k.tube("steel", [[0, 0.3, -1], [0, 0.3, -1.7]], 0.03, 6, { tint: COAL, lm: 0.5 });
  for (const n of [0, 1]) { const z = -3.0 - n * 3.0; box(0, 0.32, z, 1.4, 0.1, 2.4, STEEL); for (const s of [-1, 1]) { for (const e of [-0.85, 0.85]) wheel(s * 0.55, z + e, 0.2); for (const e of [-1.15, 1.15]) k.tube("steel", [[s * 0.66, 0.4, z + e], [s * 0.66, 1.6, z + e]], 0.022, 6, { tint: STEEL, lm: 0.6 }); } box(0, 1.58, z, 1.42, 0.05, 2.42, NAVY); const C = [CORAL, hex("#2a2d31"), SAGE, hex("#2f5a78"), SAND, RUSSET]; if (n) for (let i = 0; i < 9; i++) box(-0.4 + (i % 3) * 0.4, 0.42 + Math.floor(i / 6) * 0.42, z - 0.8 + (i % 6 < 3 ? 0 : 0.85), 0.36, 0.42, 0.7, C[(i * 5 + n) % 6], 0.05); k.tube("steel", [[0, 0.36, z - 1.2], [0, 0.3, z - 1.75]], 0.025, 6, { tint: COAL, lm: 0.5 }); }
}
