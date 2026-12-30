// Maple Harbor Museum of Art. The harbor collection sits under the round skylights.
import { CINEMA_TITLE } from "../../cinema/program";
import { terminal } from "../maple/r2-lettering";
/** Where the sign for the cinema stands on the counter. */
const CINEMA_TICKETS = { x: -5.55, signZ: 3.92 };
import type { Spot } from "@/game/real/folk";
import { type Kit, type V3, rng } from "@/game/real/kit";
import { restroom } from "@/game/real/rooms/art";
import { slice } from "@/game/real/rooms/food";
import { BRASS, WHITE, cafeTable, caneChair, cup, framed, jar, napkins, plate, posy, spots, till } from "@/game/real/rooms/furniture";
import { books } from "@/game/real/rooms/goods";
import { bin, camera, evacuation, exitSign, extinguisher, fuseBox, rubberMat } from "@/game/real/rooms/details";
import { cardReader, donation, ladder, leaflets, lectern, papers, screenWall, shipping } from "@/game/real/rooms/halls";
import { lay, topOf } from "@/game/real/rooms/mostrador";
import { SANS, SCRIPT, SERIF, fit, menu, plaque } from "@/game/real/rooms/letters";
import { espresso, grinder } from "@/game/real/rooms/machines";
import { door, entrance, floor, wall, windowIn } from "@/game/real/rooms/parts";
import { onFloor, onWall, shade } from "@/game/real/rooms/years";
import { hex, mul, type Draw, type Hole, type RGB, type RoomSet, type RoomSpec } from "@/game/real/rooms/set";
import { board, disc, soft } from "@/game/real/rooms/shapes";
import { bench } from "@/game/real/rooms/station";
import { COAL, STEEL, hang, icon, monitor, suitcase, way } from "@/game/real/rooms/travel";
import { milkPendant } from "../maple/in-parts";
import { muffin, cookie } from "../maple/in-food";
import { asters, hydrangeas } from "../maple/in-garden";
import { caption, collection, exhibit, print } from "../maple/r-museum-art";
import { keeper } from "../maple/r-museum-bronze";
import { schooner, lamp, wheel, sextant, rope, port } from "../maple/r-museum-models";

const LIME=hex("#e0e1df"), ASH=hex("#aaaead"), OAK=hex("#916746"), WALNUT=hex("#765036"), BRONZE=hex("#382d27"), STONE=hex("#e3ded2"), INDIGO=hex("#233445"), NIGHT="#1f2d3e", GOLD="#dabe81", CORAL=hex("#984031"), SAND=hex("#d9c4a0"), DEEP=hex("#48494d"), CINE=hex("#363c43"), DARK=hex("#3a322b"), P=Math.PI;
const H = 6.3, SLOT = -9.15;
/** The moons in the ceiling: middle and size. */
const MOONS: [number, number, number][] = [[-2, -2, 1.35], [-7.1, 1.9, 0.85], [3.4, 1.2, 0.95], [0.6, 5.6, 0.6], [-5.2, 6.4, 0.75], [7.6, 5.4, 0.8], [-9.6, -4.6, 0.65], [8.4, -1.8, 0.7]];


const at = (who: string, x: number, z: number, rot: number, move: string, seat: number | undefined, wear: Spot["wear"], more: Partial<Spot> = {}): Spot => ({ who, x, z, rot, move, ...(seat ? { seat } : {}), t: (x * 7 + z * 3 + 90) % 9, wear, ...more });
const people: Spot[] = [
  at("sophie", -4.9, -7.35, P, "wait", undefined, { top: "#efe4d0", bottom: "#4a5560" }), at("luis", -0.55, -7.3, P + 0.15, "hip", undefined, { top: "#c98263", bottom: "#efe4d2", skin: "#a8734b" }), at("ana", 0.3, -7.2, P - 0.2, "talkA", undefined, { top: "#7f93a0", bottom: "#2f4656" }), at("maggie", -11.2, -1.0, -P / 2, "wait", undefined, { top: "#d9c4a0", bottom: "#6f4731" }), at("rene", -9.6, -1.25, P, "shift", undefined, { top: "#6f7a56", bottom: "#d8cbb2", skin: "#8a5a3c" }),
  // the cinema, the bench, the desk
  at("pili", 3.2, -3.56, P / 2, "sit", 0.42, { top: "#e6b04a", bottom: "#35506e" }), at("gael", 3.2, -2.44, P / 2, "sit", 0.476, { top: "#efe4d2", bottom: "#4a4a44", hair: "#1f1a17" }, { busy: { do: "rest", chair: "low" } }), at("lucy", -2.35, 1.73, P + 0.05, "sit", 0.425, { top: "#8fa39a", bottom: "#efe4d2" }), at("mark", -8.6, 5.1, P - 0.1, "wait", undefined, { top: "#dfe3e0", bottom: "#35506e" }), at("ines", -8.0, 5.9, P + 0.1, "shift", undefined, { top: "#d8694a", bottom: "#e6dcc8", skin: "#a8734b" }, { hold: "phone" }),
  // the shop, the café, the new exhibition
  at("beto", 9.55, 5.3, P / 2, "wait", undefined, { top: "#4a6d94", bottom: "#d8cbb2" }), at("frank", 8.76, 8.6, P / 2, "sitTalk", 0.455, { top: "#f0e8d8", bottom: "#4a4a44" }), at("sophie", 10.04, 8.6, -P / 2, "sitTalk", 0.455, { top: "#c8553d", bottom: "#efe4d2", hair: "#2b1d16", skin: "#c08a60" }), at("lucy", 7.7, -2.2, -P / 2 + 0.2, "hip", undefined, { top: "#f2ead8", bottom: "#8a5a44", hair: "#3b2618" }), at("luis", 11.75, 9.05, P / 2, "wait", undefined, { top: "#5f6a56", bottom: "#d8cbb2" }),
];

/** What the film's first card shows (cinema/film.ts): the lighthouse on its rock, and a gull that makes off with the keeper's sandwich. */
function lunch(g: CanvasRenderingContext2D, W: number, H: number) {
  const u = H / 100, at = (x: number, y: number, a: number, k: number, f: () => void) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(u * k, u * k); f(); g.restore(); }, shape = (c: string, p: number[][]) => { g.fillStyle = c; g.beginPath(); p.forEach((q, i) => (i === 0 ? g.moveTo(q[0], q[1]) : q.length === 2 ? g.lineTo(q[0], q[1]) : g.quadraticCurveTo(q[0], q[1], q[2], q[3]))); g.closePath(); g.fill(); };
  at(W * 0.15, H * 0.72, 0, 1, () => { shape("#4c5560", [[-15, 8], [-12, 0, -4, -1], [6, -3, 15, 8]]); shape("#fbf6ea", [[-4.6, 0], [-3, -31], [3, -31], [4.6, 0]]); shape("#b5432f", [[-4, -8], [-3.6, -16], [3.6, -16], [4, -8]]); shape("#26405e", [[-3.8, -31], [-3.8, -33], [3.8, -33], [3.8, -31]]); shape("#ffd879", [[-2.3, -33], [-2.3, -38], [2.3, -38], [2.3, -33]]); shape("#b5432f", [[-3.1, -38], [0, -43], [3.1, -38]]); });
  at(W * 0.79, H * 0.41, -0.14, 0.86, () => { shape("#8b98a3", [[-1, -1], [-14, -21, -33, -19], [-20, -13, -9, 3]]); shape("#26303a", [[-33, -19], [-27, -20, -23, -17], [-27, -14, -33, -19]]); shape("#fffdf6", [[-17, 6], [-6, -5, 8, -3], [15, -4, 15, 1], [13, 7, 3, 9], [-7, 10, -17, 6]]); shape("#fffdf6", [[-15, 5], [-25, 7], [-15, 9]]); shape("#a4b0ba", [[2, -2], [6, -24, 26, -29], [20, -13, 11, 2]]); shape("#26303a", [[26, -29], [20, -27, 17, -22], [22, -20, 26, -29]]); shape("#e8a23a", [[14, 0], [22, 1.6], [14, 3]]); g.fillStyle = "#26303a"; g.beginPath(); g.arc(11.6, 0.2, 0.9, 0, 7); g.fill();
    shape("#d9a45c", [[18, 1], [30, -1, 31, 5], [24, 6, 19, 5]]); shape("#7fa04e", [[18.5, 5], [25, 6, 31, 5], [31, 6.8], [18.5, 6.8]]); shape("#c8512f", [[19, 6.8], [30.5, 6.8], [30, 8.2], [19.4, 8.2]]); shape("#c98f49", [[19, 8.2], [30.4, 8.2], [30, 12, 24, 11.6], [19.6, 11, 19, 8.2]]); });
}
export const museum: RoomSpec = {
  id: "museum", face: "s", h: H, size: 2048, views: { front: 18, right: 14 }, people, day: 7, exposure: 4.6, outside: 1.37, polish: 0.69,
  *build(R) {
    collection(R);
    yield; const { k } = R, inn = entrance(R, { w: 2.4, h: 2.8, frame: BRONZE, leaf: BRONZE, mat: hex("#3a3634") }), front: Hole[] = [{ x: 11.3, y: 3.05, w: 3.4, h: 2.3 }, { x: 13 - 8.2, y: 0.5, w: 4.2, h: 4.85 }, { x: 13 + 3.6, y: 0.5, w: 4.2, h: 4.85 }], right: Hole[] = [{ x: 3.2, y: 4.3, w: 5.2, h: 1.35 }], up: Hole = { x: 24.05, y: 3.92, w: 1.7, h: 2.1, blind: 1.3 };
    yield; const L = { mat:"plaster", tint:LIME, dado:{mat:"beadboard",h:.89,tint:ASH,rail:ASH}, skirt:{h:.16,tint:ASH,mat:"lacquer"}, crown:ASH,lm:9 }; yield; wall(R, "front", [inn, ...front], L); yield; wall(R, "right", right, L); yield; wall(R, "left", [], L); yield; wall(R, "back", [up], { ...L, tint: LIME, lm: 10 }); for (const [i, q] of front.entries()) windowIn(R, "front", q, { frame: BRONZE, panes: i ? [3, 3] : [3, 1], sill: i ? 0.06 : undefined, sillMat: "marble", sillTint: STONE }); for (const q of right) windowIn(R, "right", q, { frame: BRONZE, panes: [4, 1] });
    yield; floor(R, "floorboards", { tint: hex("#876b53"), rot:true, lm:16 }); yield; yield* sky(R); yield; yield* instruments(R); yield; yield* years(R);
    yield; k.with({ off: [2.2, 1.1] }, () => permanent(R)); yield; between(R); yield; ship(R); yield; harbor(R); yield; cinema(R); yield; stairs(R); yield; desk(R); yield; west(R); yield; shop(R); yield; cafe(R);
    // ---- what every public house has: the sign over the way out, extinguishers, the plan, cameras, bins, a mat
    yield; R.wall("front", () => { exitSign(R, 13, 2.925, { w: 0.4 }); extinguisher(R, 10.3); evacuation(R, 15.75, 1.6); }); R.wall("left", () => { extinguisher(R, 19.1); fuseBox(k, 0.9, 1.4, { top: H }); }); for (const [x, z] of [[4.9, 7.4], [-5.2, -7.9], [9.0, 1.9], [-10.8, 2.6]]) camera(k, x, H, z); yield; bin(R, 5.7, 9.45, P, "sorted"); R.solids.push([5.25, 9.3, 6.15, 9.6]); yield; rubberMat(k, -7, 2.5, 2.6, 0.7);
    // ---- benches, a rug before the door, plants
    yield; bench(k, -2.0, 1.75, P + 0.05, 2.4, { iron: BRONZE, wood: OAK }); R.solids.push([-3.25, 1.35, -0.75, 2.15]); yield; bench(k, -5.4, -5.6, P, 2.6, { iron: BRONZE, wood: OAK }); R.solids.push([-6.7, -5.95, -4.1, -5.2]);
    yield; for(const [x,z,r,size,seed] of [[-3.4,9.2,.34,2.4,13],[3.2,9.25,.32,2.15,3],[12.5,4,.3,1.9,17],[-11.6,9.35,.26,1.74,7]]){
      const h=r*1.63;
      k.lathe("oak",x,0,z,[[r*.92,0],[r*.92,.035],[r*.87,.045],[r*.85,h],[r*.93,h],[r*.93,h+.032],[0,h+.032]],20,{tint:WALNUT,lm:6});
      hydrangeas(k,x,h+.032,z,size,seed,seed===3?hex("#858ba1"):hex("#b58f84"));
      R.solids.push([x-r,z-r,x+r,z+r]);
    }
  },
};

/** Opal panes diffuse the sunlight over the collection. One print for all eight wells. */
const skylight: Draw = (g, w, h) => {
  g.translate(w / 2, h / 2); g.scale(w / 2, h / 2);
  const glass = g.createRadialGradient(-.23, -.28, .04, 0, 0, 1);
  glass.addColorStop(0, "#fffcf0"); glass.addColorStop(.7, "#dce9ef");
  glass.addColorStop(.89, "#bccfdc"); glass.addColorStop(1, "#708696");
  g.fillStyle = glass; g.fillRect(-1, -1, 2, 2);
  // Bronze glazing bars, a central boss and a stepped retaining ring.
  g.strokeStyle = "#445157"; g.lineWidth = .028;
  for (let i = 0; i < 4; i++) {
    g.beginPath(); g.moveTo(0, .15); g.lineTo(0, .965); g.stroke();
    g.rotate(P / 2);
  }
  for (const [r, width, color] of [[.155, .026, "#46535a"], [.948, .026, "#52626a"], [.972, .015, "#b7b09d"], [1, .045, "#283437"]] as const) {
    g.strokeStyle = color; g.lineWidth = width;
    g.beginPath(); g.arc(0, 0, r, 0, 2 * P); g.stroke();
  }
};

/** A flat ceiling with round openings to the sky, and a slot along the far wall. */
function* sky(R: RoomSet): Generator<void, void> {
  const { k, w, d } = R, hw = w / 2, hd = d / 2, N = 40, ring = (x: number, z: number, r: number, n = N): [number, number][] => Array.from({ length: n }, (_, i) => { const a = (i / n) * P * 2; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; }), S = 0.55;
  yield; k.poly("pressedTin", [0, H, 0], [1, 0, 0], [0, 0, 1], [[-hw, SLOT], [hw, SLOT], [hw, hd], [-hw, hd]], MOONS.map(([x, z, r]) => ring(x, z, r)), { tint: LIME, lm: 6 }); k.poly("hood", [0, H + S, 0], [1, 0, 0], [0, 0, 1], [[-hw - 0.5, SLOT], [hw + 0.5, SLOT], [hw + 0.5, hd + 0.5], [-hw - 0.5, hd + 0.5]], MOONS.map(([x, z, r]) => ring(x, z, r, 20)), { tint: [0.3, 0.3, 0.3], lm: 0.05 });
  const pane = R.pic(1, 1, skylight, 272);
  for (const [x, z, r] of MOONS) {
    yield;
    const profile = (rows: number[][]) => rows.map(([q, y]) => Array.from({ length: N + 1 }, (_, i): V3 => {
      const a = i / N * P * 2;
      return [x + Math.cos(a) * q, H + y, z + Math.sin(a) * q];
    }));
    k.grid("plaster", profile([[r, 0], [r, S]]), { tint: hex("#c4bcb0"), lm: 9 });
    // The luminous pane stops the live direct beam. The well still receives diffuse skylight.
    k.poly("pic-lit", [0, H + S - .01, 0], [1, 0, 0], [0, 0, 1], ring(x, z, r), [], { pic: pane, tint: [.25, .34, .43], lm: .3 });
    k.grid("lacquer", profile([[r, -.001], [r - .038, -.035], [r - .088, 0]]), { tint: hex("#70604a"), lm: 2 });
  }
  yield; for (const s of [-1, 1]) k.rect("plaster", s > 0 ? [hw, H, -hd] : [-hw, H, SLOT], [0, 0, s * (SLOT + hd)], [0, S, 0], { tint: LIME, lm: 6 });
  // the slot: its side, the sky, fins across it
  yield; k.rect("plaster", [hw, H, SLOT], [-w, 0, 0], [0, S, 0], { tint: LIME, lm: 8 }); k.rect("plaster", [-hw, H, -hd], [w, 0, 0], [0, S, 0], { tint: LIME, lm: 8 }); k.rect("glow", [-hw, H + S - 0.01, -hd], [w, 0, 0], [0, 0, SLOT + hd], { tint: [0.52, 0.74, 0.92], lm: 0.3, noCast: true }); for (let i = 1; i < 20; i++) k.box("plaster", -hw + i * 1.3, H + 0.12, (SLOT - hd) / 2, 0.05, S - 0.14, SLOT + hd, { tint: LIME, lm: 4, skip: "ns" });
  // rails of small lamps towards the pieces; the two big ones have lamps of their own, from the side
  yield; for(const [x,z,q] of [[-4.1,-.6,62],[.2,-.2,26],[1.7,4.7,52],[5.6,4.4,16]])milkPendant(R,x,4.74,z,1,q,H);
  yield; spots(k, -9.6, -3.0, H - 0.5, -6.7, -1, 5, (p, q) => R.lamp(p, q), { power: 9, up: 0.5, tint: BRONZE }); yield; spots(k, -2.0, 4.8, H - 0.5, -6.7, -1, 5, (p, q) => R.lamp(p, q), { power: 9, up: 0.5, tint: BRONZE }); yield; spots(k, 7.0, 10.2, H - 0.5, -2.0, -1, 3, (p, q) => R.lamp(p, q), { power: 8, up: 0.5, tint: BRONZE }); yield; spots(k, 6.6, 11.8, H - 0.5, 6.2, 1, 4, (p, q) => R.lamp(p, q), { power: 10, up: 0.5, tint: BRONZE }); yield; spots(k, -11.8, -5.0, H - 0.5, 4.9, -1, 5, (p, q) => R.lamp(p, q), { power: 10, up: 0.5, tint: BRONZE });
}

function permanent(R: RoomSet) {
  const k=R.k,back=-10;
  const vitrine = (x: number, h: number, fn: (y: number) => void) => { const z = back + 0.7; k.box("plaster", x, 0, z, 0.62, h, 0.62, { tint: DEEP, lm: 11, bevel: 0.008 }); k.box("brass", x, h, z, 0.6, 0.012, 0.6, { tint: BRASS, lm: 4, skip: "b" });  k.box("linen", x, h + 0.012, z, 0.56, 0.01, 0.56, { tint: DARK, lm: 9, skip: "b" }); const y = h + 0.022, G = 0.62, e = 0.285; rims(k, x, y, z, e, e, G); for (let i = 0; i < 4; i++) k.at(x, y, z, (i * P) / 2, () => k.rect("pane-clean", [-e, 0, e], [e * 2, 0, 0], [0, G, 0], { noCast: true, lm: 0.4 })); k.rect("pane-clean", [x - e, y + G, z + e], [e * 2, 0, 0], [0, 0, -e * 2], { noCast: true, lm: 0.4 }); fn(y); R.lamp([x, y + G - 0.06, z + 0.16], 1.5, [1, 0.86, 0.66], 0.03); };
  vitrine(-5.9,1,y=>k.at(-5.9,y,-9.3,0,()=>lamp(k)));
  vitrine(-3.6,.85,y=>k.at(-3.6,y,-9.3,.14,()=>sextant(k)));
  vitrine(1.5,1.05,y=>k.at(1.5,y,-9.3,-.08,()=>wheel(k)));
  vitrine(3.9,.9,y=>k.at(3.9,y,-9.3,0,()=>lamp(k)));
  for(const [i,[x,h]] of [[-5.9,1],[-3.6,.85],[1.5,1.05],[3.9,.9]].entries())
    caption(R,x,h-.231,-8.99,["The Channel Light","Brass Sextant","Wheel of the Dart","The Cabin Lamp"][i],"Maritime collection",21+i,.38);
  R.wall("back",()=>{
    k.rect("pic", [3.65, 4.096, .004], [10.55,0,0],[0,.84,0],{pic:R.pic(10.55,.84,(g,w,h)=>{
      // The backing blocks the patch of unlit plaster behind the lettering.
      g.fillStyle=NIGHT; g.fillRect(-2,-2,w+4,h+4);
      g.fillStyle=GOLD;
      for(const y of [.055,.927]) g.fillRect(.007*w,y*h,.986*w,.014*h);
      for(const x of [.046,.954]){
        g.save(); g.translate(w*x,h*.5); g.rotate(P/4);
        g.fillRect(-h*.077,-h*.077,h*.154,h*.154); g.restore();
      }
      g.textAlign="center"; g.textBaseline="middle"; g.fillStyle="#faecc9";
      fit(g,"Maple Harbor Museum of Art",w/2,h*.525,w*.83,h*.735,SERIF,"500");
    },172),lm:11,noCast:true});
    exhibit(R,3,4.63,2.26,1.38,1.81);exhibit(R,8,8.35,2.57,2.64,1.49);
    exhibit(R,2,12.6,2.34,2.87,1.77);exhibit(R,5,15.67,2.47,2.36,1.41);
    exhibit(R,12,19.05,2.33,2.97,1.88);
  });
  // the rail: low posts of bronze and a cord of leather
  for (let i = 0; i < 7; i++) { const x = -8.9 + i * 2.07; k.lathe("steel", x, 0, -8.4, [[0.13, 0], [0.13, 0.01], [0.03, 0.024], [0.014, 0.05], [0.014, 0.78], [0.026, 0.79], [0.026, 0.83], [0, 0.835]], 16, { tint: BRONZE, lm: 3 }); if (i < 6) k.tube("leather", Array.from({ length: 9 }, (_, j): V3 => { const t = j / 8; return [x + 2.07 * t, 0.77 - Math.sin(t * P) * 0.13, -8.4]; }), 0.013, 7, { tint: hex("#6a3420"), lm: 3 }); }
}

/** The green reverse, big enough to read through the glass. */
const dollar: Draw = (g, w, h) => {
  g.scale(w / 156, h / 66);
  const paper = "#e0e0c3", ink = "#214c36";
  g.fillStyle = paper; g.fillRect(0, 0, 156, 66);
  g.strokeStyle = ink; g.lineWidth = 2; g.strokeRect(4, 4, 148, 58);
  g.lineWidth = .7; g.strokeRect(7, 7, 142, 52);
  g.textAlign = "center"; g.textBaseline = "middle";
  for (const x of [37, 119]) {
    g.lineWidth = .55;
    for (let i = 0; i < 12; i++) {
      g.beginPath(); g.ellipse(x, 33, 14, 9, i * P / 12, 0, 2 * P); g.stroke();
    }
    g.fillStyle = ink; fit(g, "$", x, 34, 14, 16, SERIF, "700");
  }
  for (const x of [14, 142]) for (const y of [15, 51]) {
    g.fillStyle = ink; g.beginPath(); g.arc(x, y, 9, 0, 2 * P); g.fill();
    g.fillStyle = paper; fit(g, "1", x, y + 1, 13, 16, SERIF, "700");
  }
  g.fillStyle = ink;
  fit(g, "UNITED STATES OF AMERICA", 78, 13, 93, 7, SERIF, "700");
  fit(g, "ONE", 78, 34, 51, 26, SERIF, "900");
  fit(g, "ONE DOLLAR", 78, 54, 72, 10, SERIF, "700");
};

function giftBox(R: RoomSet) {
  const k = R.k, x = 1.95, z = 7.7, turn = -.25, base = .894, first = k.pieces.length;
  donation(R, x, z, turn, ASH, "Thank you for your gift");
  // Keep the shared box, coins and light rectangles. Lay folded singles on its brass floor.
  for (const p of k.pieces.slice(first)) if (p.mat === "linen") p.o.gone = true;
  const pic = R.pic(.156, .066, dollar, 1450);
  k.at(x, base, z, turn, () => lay(k, topOf(k, 0, 0, 0), () => {
    const bill = (a: number, b: number, angle: number, heights: number[]) => {
      k.at(a, 0, b, angle, () => {
        k.grid("pic", [.033, -.033].map(v => heights.map((y, i): V3 => [i * .052 - .078, y, v])),
          { pic, tint: [.64, .69, .62], noCast: true });
        shade(k, 0, 0, 0, .15, .066, 0, .73, .012);
      });
    };
    bill(-.037, .068, .14, [.003, .005, .003, .008]);
    bill(.034, -.066, .31, [.007, .003, .006, .003]);
    bill(-.058, -.012, -1.24, [.003, .026, .019, .006]);
    bill(.052, .004, 1.18, [.009, .029, .034, .007]);
    bill(-.006, .004, -.12, [.027, .04, .037, .035]);
  }));
}

function between(R: RoomSet) {
  const k=R.k,x=-2.4,z=-3.95,h=2.95,T=.32;
  screenWall(R,x,z,5.2,h,DEEP,{t:T,cap:BRONZE,back:LIME});
  k.at(x,0,z+T/2,0,()=>{exhibit(R,7,-1.69,1.964,1.052,.82);exhibit(R,1,1.628,1.972,1.38,1.012);});
  k.at(x,0,z-T/2-.004,P,()=>{
    exhibit(R,14,.268,1.698,3.18,1.55);
    label(R,-1.978,1.21,.004,.822,1.012,"On the Banks",["The crew set sail on","a clear morning.","Only the gulls saw","the storm coming.","","Listen to track 15."]);
    R.lamp([-1.1, 2.75, 0.85], 6, [1, 0.8, 0.6], 0.03); R.lamp([1.4, 2.75, 0.85], 6, [1, 0.8, 0.6], 0.03); k.box("steel", 0.2, h - 0.03, 0.85, 3.4, 0.03, 0.03, { tint: BRONZE, lm: 1, skip: "" }); for (const s of [-1.3, 1.7]) k.tube("steel", [[s, h - 0.015, 0], [s, h - 0.015, 0.85]], 0.008, 5, { tint: BRONZE, lm: 0.6 }); for (const s of [-1.1, 0.15, 1.4]) k.lathe("lacquer", s, h - 0.16, 0.85, [[0.03, 0], [0.035, 0.02], [0.035, 0.12], [0, 0.13]], 12, { tint: BRONZE, lm: 1 }); });
  const X=3.75,Z=1.75,sx=X-.62;
  screenWall(R,X,Z,3.4,h,DEEP,{t:T,cap:BRONZE});
  k.box("marble",sx,0,Z+.95,1.7,.26,1.15,{tint:hex("#45403f"),lm:8,bevel:.012});
  R.solids.push([sx-.88,Z+.35,sx+.88,Z+1.55]);
  k.at(sx,.26,Z+.95,-.22,()=>keeper(k));
  caption(R,sx,.045,Z+1.525,"The Lobsterman","Bronze · 1928",17,.387);
  k.at(X,0,Z+T/2,0,()=>exhibit(R,9,1.012,1.905,.715,.94));
  k.at(X,0,Z-T/2,P,()=>{exhibit(R,4,0,1.725,2.532,1.656);R.lamp([0,2.9,1.1],7,[1,.82,.62],.03);});
  // the new exhibition isn't quite hung yet: crates from the lorry, one open, a ladder, tape and a roll of padding by the way to the stairs
  shipping(R, 9.75, -7.6, 0.06, 1.35, 0.95, 0.8, { open: true, text:"FINE ART", seed: 3 }); shipping(R, 8.35, -8.9, 0.02, 1.15, 0.72, 0.62, { seed: 5, text: "THIS SIDE UP" }); shipping(R, 10.35, -5.75, P / 2 - 0.05, 0.9, 1.3, 0.24, { seed: 6, text:"FRAGILE" }); ladder(k, 7.05, -7.6, -P / 2 + 0.1, 6); R.solids.push([6.5, -7.95, 7.6, -7.25]); k.lathe("linen", 9.0, 0, -6.2, [[0.03, 0], [0.17, 0.002], [0.17, 0.9], [0.03, 0.902]], 18, { tint: [0.62, 0.72, 0.74], lm: 4 }); R.solids.push([8.8, -6.4, 9.2, -6.0]);
  // by the door: the box for donations, the visitors' book, leaflets
  giftBox(R);
  lectern(R,-3.1,7.1,.35,OAK);
  leaflets(R,-4.55,3.55,.25,[["Floor|Plan","#735740","#f6e5c4"],["The Colors|of the Night",NIGHT,GOLD],["Paintings|of the Sea","#476359","#f3dfb2"],["Family|Guide","#914c33","#fff3da"],["Museum|Cinema","#763646","#f6dfa8"]],{cols:3,rows:3});
}

/** The rims of a case's glass, x and z its half widths, `y` where they end: ground edges, green as thick glass is seen from its side, and a bright line on top. */
function rims(k: Kit, x: number, y: number, z: number, a: number, b: number, G: number) { const t: RGB = [0.16, 0.42, 0.35]; for (const s of [-1, 1]) { k.box("gloss", x, y + G - 0.004, z + s * b, a * 2 + 0.008, 0.009, 0.009, { tint: t, lm: 1, skip: "", noCast: true }); k.box("gloss", x + s * a, y + G - 0.004, z, 0.009, 0.0088, b * 2, { tint: t, lm: 1, skip: "", noCast: true }); for (const e of [-1, 1]) k.box("gloss", x + s * a, y, z + e * b, 0.0075, G - 0.004, 0.0075, { tint: t, lm: 1, skip: "tb", noCast: true }); } }
function* instruments(R: RoomSet): Generator<void, void> {
  const k = R.k, X = -3.3, Z = 5.5, W = 1.5, D = 0.74, H0 = 0.34, G = 0.58, A = 0.1; k.at(X, 0, Z, A, () => { k.box("rubber", 0, 0, 0, W - 0.1, 0.06, D - 0.1, { tint: [0.03, 0.03, 0.03], lm: 2, skip: "tb" }); k.box("oak", 0, 0.06, 0, W, H0 - 0.06, D, { tint: mul(OAK, 0.32), lm: 11, bevel: 0.006, skip: "b" }); k.box("linen", 0, H0, 0, W - 0.05, 0.012, D - 0.05, { tint: hex("#5c5349"), lm: 16, skip: "b" }); const a = W / 2 - 0.008, b = D / 2 - 0.008; for (const [x, z, w, r] of [[0, b, W - 0.016, 0], [0, -b, W - 0.016, P], [a, 0, D - 0.016, P / 2], [-a, 0, D - 0.016, -P / 2]] as [number, number, number, number][]) k.at(x, H0, z, r, () => k.rect("pane-clean", [-w / 2, 0, 0], [w, 0, 0], [0, G, 0], { noCast: true, lm: 0.4 })); k.rect("pane-clean", [-a, H0 + G, b], [a * 2, 0, 0], [0, 0, -b * 2], { noCast: true, lm: 0.4 }); rims(k, 0, H0, 0, a, b, G);
    const y=H0+.012;
    k.at(-.427,y,-.035,.037,()=>sextant(k));
    rope(k,.08,y,.105,.118);
    k.at(.474,y,-.137,-.09,()=>lamp(k),.82);
    // A long brass telescope laid on its side.
    k.tube("brass",[[-.633,y+.043,.209],[-.072,y+.043,.253]],.036,14,{tint:BRASS,lm:6});
    for(const [x,z] of [[-.633,.209],[-.072,.253]])
      soft(k,"gloss",x,y+.01,z,.007,.066,.066,{tint:INDIGO,seg:12,rows:6,lm:4,e:.72});
    for(const x of [-.608,-.432,-.237,-.113]){
      const z=.209+(x+.633)*.078;
      k.tube("leather",[[x,y+.043,z],[x+.038,y+.043,z+.003]],.043,14,{tint:WALNUT,lm:5});
    }
    k.box("lacquer", 0.45, y, 0.18, 0.34, 0.02, 0.2, { tint: STONE, lm: 4, bevel: 0.004, skip: "b" }); k.rect("pic", [0.29, y + 0.0205, 0.27], [0.32, 0, 0], [0, 0, -0.18], { pic: R.pic(0.32, 0.18, (g, w, h) => { g.fillStyle = "#f6f0e2"; g.fillRect(0, 0, w, h); g.fillStyle = "#3a2f22"; g.textAlign = "left"; g.textBaseline = "middle"; fit(g, "Finding Latitude", w * 0.06, h * 0.26, w * 0.88, h * 0.2, SERIF, "700"); g.fillStyle = "#8a4a2c"; fit(g, "Brass and glass · 1862", w * 0.06, h * 0.52, w * 0.8, h * 0.13, SANS, "700"); g.fillStyle = "#3a2f22"; fit(g, "A sextant measures the height of the sun.", w * 0.06, h * 0.75, w * 0.88, h * 0.12, SANS, "600"); }, 640), lm: 6, noCast: true }); });
  yield; R.lamp([X - 0.1, 3.3, Z + 0.7], 9, [1, 0.86, 0.68], 0.03); k.tube("steel", [[X - 0.1, 3.45, Z + 0.7], [X - 0.1, 6.3, Z + 0.7]], 0.007, 6, { tint: BRONZE, lm: 0.6 }); k.lathe("lacquer", X - 0.1, 3.32, Z + 0.7, [[0.036, 0], [0.042, 0.02], [0.042, 0.17], [0, 0.18]], 14, { tint: BRONZE, lm: 2 }); yield; shade(k, X, 0, Z, W, D, A, 0.8, 0.1); R.solids.push([X - 0.85, Z - 0.5, X + 0.85, Z + 0.5]);
}
/** What visitors and years do to a busy hall. */
function* years(R: RoomSet): Generator<void, void> {
  const k = R.k; yield; onFloor(k, "path", -0.4, 5.2, 7.0, 2.2, P / 2 + 0.1, 0.9); yield; onFloor(k, "path", -4.0, 7.2, 5.4, 1.4, 0.35, 0.8); yield; onFloor(k, "path", -2.0, -0.5, 5.6, 1.1, 0, 0.8); yield; onFloor(k, "path", -2.6, -7.7, 9.6, 1.0, 0, 0.9); yield; onFloor(k, "wheels", 6.6, -5.4, 6.4, 1.4, 1.2, 0.7); yield; onFloor(k, "scuffs", -2.0, 1.2, 2.6, 0.8, 0, 0.8);
  yield; R.wall("left", (_, len) => onWall(k,"hands",len-8.2,1.2,1.3,.5,.5));
}

function ship(R: RoomSet) {
  const k = R.k, x = -2, z = -2; k.box("plaster", x, 0, z, 1.3, 1.0, 1.3, { tint: DEEP, lm: 14, bevel: 0.012 }); k.box("brass", x, 0.985, z, 1.302, 0.006, 1.302, { tint: BRASS, lm: 2, skip: "tb" });
  k.box("oak",x,1,z,1.34,.04,1.34,{tint:WALNUT,lm:8,bevel:.006});
  k.at(x+.052,1.04,z,-.11,()=>schooner(k),.94);
  caption(R,x,.676,z+.65,"Schooner Rose","Scale model · 1896",16,.45);
}

function harbor(R: RoomSet) {
  const k = R.k, x = -9.6, z = -2.8, W = 2.3, D = 1.6, T = 0.8; k.box("plaster", x, 0.08, z, W - 0.1, T - 0.14, D - 0.1, { tint: STONE, lm: 8, skip: "" }); k.box("rubber", x, 0, z, W - 0.24, 0.08, D - 0.24, { tint: COAL, lm: 2, skip: "b" }); k.box("oak", x, T - 0.06, z, W, 0.06, D, { tint: OAK, lm: 9, bevel: 0.008, skip: "" }); const y = T; k.at(x, y, z, 0, () => {
    port(k);
    const G = 0.52, a = 1.12, b = 0.77; for (const [i, e] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box("brass", i * a, 0, e * b, 0.012, G, 0.012, { tint: BRASS, lm: 1, skip: "tb" }); for (const s of [-1, 1]) { k.box("brass", 0, G, s * b, a * 2 + 0.012, 0.012, 0.012, { tint: BRASS, lm: 1, skip: "" }); k.box("brass", s * a, G, 0, 0.012, 0.0118, b * 2, { tint: BRASS, lm: 1, skip: "" }); k.rect("pane-clean", s > 0 ? [-a, 0, b] : [a, 0, -b], [s * a * 2, 0, 0], [0, G, 0], { noCast: true, lm: 0.4 }); k.rect("pane-clean", s > 0 ? [a, 0, b] : [-a, 0, -b], [0, 0, -s * b * 2], [0, G, 0], { noCast: true, lm: 0.4 }); } k.rect("pane-clean",[-a,G,b],[2*a,0,0],[0,0,-2*b],{noCast:true,lm:.4}); });
  k.rect("pic", [x - 0.6, 0.36, z + D / 2 - 0.0485], [1.2, 0, 0], [0, 0.2, 0], { pic: R.pic(1.2, 0.2, plaque("Maple Harbor · 1887", "#ece3d2", "#3a2f22", { font: SERIF, border: null, size: 0.72, worn: 0 }), 300), lm: 7, noCast: true });
}
function label(R:RoomSet,x:number,y:number,z:number,w:number,h:number,title:string,details:string[]) {
  R.k.box("oak",x,y,z+.014,w,h,.028,{tint:WALNUT,lm:6,bevel:.005,skip:"n"});
  R.k.rect("pic",[x-w/2+.009,y+.009,z+.029],[w-.018,0,0],[0,h-.018,0],{pic:R.pic(w,h,(g,W,H)=>{
    g.fillStyle="#ebe2cf";g.fillRect(0,0,W,H);g.fillStyle=NIGHT;g.textAlign="left";g.textBaseline="middle";
    fit(g,title,W*.075,H*.14,W*.86,H*.114,SERIF,"700");
    g.fillStyle="#a77845";g.fillRect(W*.08,H*.241,W*.836,H*.005);
    details.forEach((s,i)=>{
      g.fillStyle=i===details.length-1?"#75391f":"#3f433f";
      fit(g,s,W*.08,H*(.341+i*.57/(details.length-1)),W*.843,H*.065,SANS,"700");
    });
  },470),lm:8,noCast:true});
}

/** The wall between: on this side the little cinema, on the other the pictures that lead to the stairs. */
function cinema(R: RoomSet) {
  const k = R.k, x = 6, z = -3, w = 0.3, L = 7, h = 3.4; k.box("plaster", x, 0, z, w, h, L, { tint: CINE, lm: 12, bevel: 0.01 }); k.box("oak", x, h, z, w + 0.04, 0.04, L + 0.04, { tint: OAK, lm: 5, bevel: 0.006, skip: "" }); R.tall.push([5.8, -6.5, 6.2, 0.5, h]);
  // The sill runs across the front of the screen and past both curtain rails.
  R.solids.push([5.28,-6.07,5.85,.07]);
  k.at(x - w / 2, 0, z, -P / 2, () => { // the screen (its front to -x), set back in a deep frame
    for (const s of [-1, 1]) k.box("plaster", s * 2.86, 0, 0.27, 0.42, 3.36, 0.54, { tint: CINE, lm: 9, bevel: 0.01, skip: "nb" }); k.box("plaster", 0, 3.1, 0.27, 5.3, 0.26, 0.54, { tint: CINE, lm: 9, bevel: 0.01, skip: "new" }); k.box("plaster", 0, 0, 0.27, 5.3, 0.3, 0.54, { tint: CINE, lm: 9, bevel: 0.01, skip: "bnew" }); k.box("oak", 0, 0.3, 0.29, 5.3, 0.03, 0.56, { tint: mul(OAK, 0.6), lm: 6, bevel: 0.005, skip: "n" });
    k.box("lacquer", 0, 0.78, 0.03, 3.62, 2.12, 0.05, { tint: [0.02, 0.02, 0.026], lm: 6, bevel: 0.008, skip: "n" }); k.rect("pic-lit", [-1.7, 0.88, 0.0565], [3.4, 0, 0], [0, 1.91, 0], { pic: R.pic(3.4, 1.91, (g, W, H2) => { g.fillStyle = "#f6edd4"; g.fillRect(0, 0, W, H2); g.fillStyle = "#e09a63"; g.beginPath(); g.arc(W * 0.5, H2 * 0.62, H2 * 0.24, P, 0); g.fill(); for (const [c, y] of [["#7f9aa0", 0.62], ["#4a6b80", 0.72], ["#26405e", 0.84]] as [string, number][]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, H2); g.lineTo(0, H2 * y); for (let i = 0; i <= 8; i++) g.quadraticCurveTo(W * ((i + 0.5) / 8), H2 * (y - 0.05), W * ((i + 1) / 8), H2 * y); g.lineTo(W, H2); g.fill(); } lunch(g, W, H2); g.fillStyle = NIGHT; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, CINEMA_TITLE.en, W * 0.4, H2 * 0.2, W * 0.62, H2 * 0.165, SCRIPT); }, 240), tint: [0.4, 0.4, 0.4], lm: 0.5, noCast: true }); k.box("brass", 0, 0.74, 0.06, 3.62, 0.03, 0.1, { tint: BRASS, lm: 4, skip: "n" });
    // curtains drawn to its sides, a sign that stands out
    for (const s of [-1, 1]) { const x0 = s < 0 ? -2.42 : 1.94, n = 6, F = Array.from({ length: n * 4 + 1 }, (_, i): [number, number] => [x0 + (0.48 * i) / (n * 4), 0.1 + Math.sin((i / 4) * P * 2) * 0.035]); k.grid("linen", [0.343, 1.2, 2.3, 3.032].map((y) => F.map(([a, b]): V3 => [a, y, b])), { tint: hex("#7f3634"), lm: 6 }); } k.tube("brass", [[-2.6, 3.04, 0.1], [2.6, 3.04, 0.1]], 0.014, 8, { tint: BRASS, lm: 2 }); for (const s of [-1, 1]) k.tube("brass", [[s * 2.5, 3.04, 0], [s * 2.5, 3.04, 0.1]], 0.01, 6, { tint: BRASS, lm: 1 }); R.lamp([0, 2.4, 1.0], 7, [0.95, 0.92, 0.85], 0.3); for (const s of [-1, 1]) R.lamp([s * 1.95, 2.95, 0.42], 6, [1, 0.72, 0.5], 0.03); });
  const sg = R.pic(1.28, 0.34, plaque("Cinema", "#49362c", "#fff3da", { border: null, size: 0.6, worn: 0 }), 300); k.at(5.38, 2.44, 0.515, 0, () => { k.box("lacquer", 0, 0, 0, 1.3, 0.36, 0.06, { tint: hex("#49362c"), lm: 5, bevel: 0.008, skip: "" }); for (const f of [0, 1]) k.at(0, 0, 0, f * P, () => k.rect("pic", [-0.64, 0.01, 0.0312], [1.28, 0, 0], [0, 0.34, 0], { pic: sg, lm: 9, noCast: true })); }); k.box("steel", 5.95, 2.5, 0.5, 0.3, 0.24, 0.03, { tint: BRONZE, lm: 2, skip: "" });
  // three seats of the old cinema, on one rail
  k.at(3.25, 0, -3, P / 2, () => { const V = hex("#8a2f40"); for (const s of [-0.62, 0.62]) { k.box("steel", s, 0, 0, 0.05, 0.36, 0.05, { tint: BRONZE, lm: 2, skip: "tb" }); k.box("steel", s, 0, 0, 0.07, 0.015, 0.46, { tint: BRONZE, lm: 2, skip: "", bevel: 0.004 }); } k.box("steel", 0, 0.32, 0, 1.6, 0.05, 0.05, { tint: BRONZE, lm: 2, skip: "" }); for (let i = 0; i < 3; i++) { const X = (i - 1) * 0.56; soft(k, "weave", X, 0.36, 0.05, 0.47, 0.11, 0.44, { tint: V, lm: 10, e: 0.25, ev: 0.6, seg: 20, rows: 7, puff: 0.01 }); soft(k, "weave", X, 0.46, -0.2, 0.47, 0.5, 0.1, { tint: V, lm: 10, e: 0.3, ev: 0.35, seg: 20, rows: 8, at: (p) => [p[0], p[1], p[2] - (p[1] - 0.46) * 0.18] }); k.box("oak", X, 0.44, -0.27, 0.44, 0.48, 0.018, { tint: OAK, lm: 5, skip: "", bevel: 0.006 }); } for (let i = 0; i < 4; i++) { const X = (i - 1.5) * 0.56; k.box("steel", X, 0.32, -0.02, 0.022, 0.3, 0.06, { tint: BRONZE, lm: 2, skip: "tb" }); k.box("oak", X, 0.61, 0.0, 0.05, 0.025, 0.36, { tint: OAK, lm: 4, bevel: 0.008, skip: "" }); } });
  // the other side: two pictures and the name of the exhibition
  k.at(x+w/2,0,z,P/2,()=>{
    exhibit(R,10,1.935,1.9,1.97,1.325); exhibit(R,11,-1.55,1.9,1.97,1.325);
    for(const u of [2,-1.5])R.lamp([u,2.95,.6],4,[1,.88,.7]);
    k.rect("pic",[-2.48,2.794,.004],[4.96,0,0],[0,.49,0],{pic:R.pic(4.96,.49,(g,W,H)=>{
      g.clearRect(0,0,W,H);g.fillStyle="#ffe5ab";g.textAlign="center";g.textBaseline="middle";
      fit(g,"The Colors of the Night",W/2,H*.54,W*.94,H*.83,SERIF);
    },220),lm:9,noCast:true});
    label(R,.173,1.277,0,.76,1.053,"New Exhibition",["The sea at night","in shades of blue.","Upstairs on the right","by stairs or elevator.","","Included with admission"]);
  });
}
/** Stairs up along the right wall: pale steps with oak on their edges, glass, a rail of oak; at the top a doorway full of stars. */
function stairs(R: RoomSet) {
  const k = R.k, x0 = 11.0, x1 = 12.98, N = 14, rise = 0.28, run = 0.66, foot = 1.4, W = x1 - x0, cx = (x0 + x1) / 2; for (let i = 0; i < N; i++) { const y = (i + 1) * rise, z = foot - i * run; k.rect("plaster", [x0, y - rise, z], [W, 0, 0], [0, rise - 0.03, 0], { tint: STONE, lm: 8 }); k.box("oak", cx, y - 0.032, z - run / 2 + 0.02, W, 0.032, run + 0.04, { tint: mul(OAK, 0.95 + (i % 3) * 0.05), lm: 9, bevel: 0.006, skip: "nb", off: [i * 0.7, i * 0.3] }); } const top = N * rise, zt = foot - N * run; k.rect("oak", [x0, top, zt + 0.02], [W, 0, 0], [0, 0, zt + 10 - 0.0 > 0 ? -(zt + 10) : 0], { tint: OAK, lm: 9 });
  /* (two lamps on it from the ceiling: this wall sees none of the round openings) */ for (const z of [3.4, -2.2]) R.lamp([8.6, 5.9, z], 17, [1, 0.88, 0.72], 0.05);
  // its side towards the room, one piece, with a line of light along the steps
  const S: [number, number][] = [[10, 0], [-foot, 0]]; for (let i = 0; i < N; i++) S.push([-(foot - i * run), (i + 1) * rise - 0.032], [-(foot - (i + 1) * run), (i + 1) * rise - 0.032]); S.push([10, top - 0.002]); k.poly("plaster", [x0, 0, 0], [0, 0, 1], [0, 1, 0], S.map(([a, b]): [number, number] => [-a, b]).reverse(), [], { tint: LIME, lm: 10, flip: false }); for (let i = 0; i < N; i++) k.box("glow", x0 - 0.004, i * rise + 0.12, foot - i * run - 0.33, 0.008, 0.03, 0.12, { tint: [3.4, 2.5, 1.5], lm: 0.3, skip: "", noCast: true });
  // glass between slim posts, the rail
  const G = 0.92, a: V3 = [x0 + 0.04, rise + 0.02, foot - 0.1], b: V3 = [x0 + 0.04, top + 0.02, zt + 0.1]; for (let i = 0; i < 7; i++) { const t0 = i / 7 + 0.006, t1 = (i + 1) / 7 - 0.006, q = (t: number, h: number): V3 => [a[0], a[1] + (b[1] - a[1]) * t + h, a[2] + (b[2] - a[2]) * t]; k.grid("pane", [[q(t0, 0.02), q(t1, 0.02)], [q(t0, G), q(t1, G)]], { noCast: true, lm: 0.4 }); k.tube("steel", [q(i / 7, -0.04), q(i / 7, G)], 0.012, 6, { tint: BRONZE, lm: 1 }); } k.tube("oak", [[a[0], a[1] + G, a[2] + 0.12], [b[0], b[1] + G, b[2]]], 0.028, 10, { tint: OAK, lm: 4 }); k.tube("oak", [[b[0], b[1] + G, b[2]], [b[0], b[1] + G, -9.96]], 0.028, 10, { tint: OAK, lm: 4 }); k.rect("pane", [b[0], top + 0.02, b[2]], [0, 0, -(b[2] + 9.98)], [0, G - 0.03, 0], { noCast: true, lm: 0.4 }); k.tube("steel", [[b[0], top, b[2]], [b[0], top + G, b[2]]], 0.012, 6, { tint: BRONZE, lm: 1 });
  // the doorway at the top, and what one guesses behind it
  R.wall("back", () => { k.rect("pic-lit", [24.06, 3.93, -1.285], [1.68, 0, 0], [0, 2.08, 0], { pic: R.pic(1.68, 2.08, plaque("Gallery 2","#444958","#e5dabe",{font:SERIF,border:null,size:.108}), 220), tint: [0.34, 0.34, 0.34], lm: 0.5, noCast: true }); for (const X of [24.05, 25.75]) k.box("lacquer", X, 3.92, 0.0, 0.07, 2.12, 0.09, { tint: INDIGO, lm: 4, skip: "b" }); k.box("lacquer", 24.9, 6.0, 0.0, 1.77, 0.07, 0.09, { tint: INDIGO, lm: 4, skip: "" }); }); R.lamp([11.9, 5.7, -10.6], 5, [0.75, 0.75, 1]);
  hang(R, 11.75, 2.72, foot + 0.25, 0, 2.3, 0.66, (g, w, h) => { g.fillStyle = NIGHT; g.fillRect(0, 0, w, h); const r = rng(9); for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(255,235,200,${0.2 + r() * 0.5})`; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 2, 0, 7); g.fill(); } icon(g, "stairs", h * 0.52, h / 2, h * 0.66, GOLD, NIGHT); g.fillStyle = GOLD; g.textBaseline = "middle"; g.textAlign = "left"; fit(g, "The Colors of the Night ↑", h * 1.02, h * 0.36, w - h * 1.2, h * 0.38, SANS, "900"); g.fillStyle = "#f6f0e2"; fit(g, "New exhibition · Upstairs on the right", h * 1.02, h * 0.74, w - h * 1.2, h * 0.24, SANS, "700"); }, H - 0.01, { px: 320, frame: BRONZE });
}

// Each docked player shows the language of its introduction, in shelf order.
function guideScreen(index:number):Draw {
  return (g,w,h)=>{
    g.fillStyle="#122736"; g.fillRect(0,0,w,h);
    g.fillStyle="#86b9ad"; g.fillRect(.08*w,.09*h,.18*w,.047*h);
    g.fillStyle="#c6d9bb"; g.fillRect(.59*w,.09*h,.29*w,.047*h);
    g.fillStyle="#ffedc5"; g.textBaseline="middle"; g.textAlign="center";
    fit(g,["EN","ES","FR","DE","ZH","RU","PL"][index],.5*w,.47*h,w*.83,h*.38,SANS,"700");
    g.fillStyle="#9fccc9";
    for(let i=0;i<11;i++){
      const bar=(.035+.13*Math.abs(Math.sin(i*1.72+index)))*h;
      g.fillRect(w*(.1+.076*i),h*.82-bar/2,w*.038,bar);
    }
  };
}

const plan:Draw=(g,w,h)=>{
  const ink="#304956",clay="#9b412c";
  g.fillStyle="#faf2df";g.fillRect(0,0,w,h);
  g.fillStyle=NIGHT;g.textAlign="left";g.textBaseline="middle";
  fit(g,"Floor Plan",.05*w,.097*h,.54*w,.108*h,SERIF,"bold");
  g.textAlign="right";g.fillStyle=clay;fit(g,"★  You are here",.94*w,.107*h,.397*w,.054*h,SANS,"700");
  g.fillStyle="#dfd5ba";g.fillRect(.048*w,h*.172,w*.9,h*.622);
  const zone=(x:number,y:number,a:number,b:number,color:string,s:string)=>{
    g.fillStyle=color;g.fillRect(w*x,h*y,w*a,h*b);
    g.textAlign="center";g.fillStyle="#fff6de";fit(g,s,(x+a/2)*w,(y+b/2+.004)*h,w*(a-.023),h*.052,SANS,"700");
  };
  zone(.062,.19,.228,.088,ink,"Elevator");
  zone(.063,.305,.486,.157,"#43695f","Galleries");
  zone(.602,.305,.226,.237,ink,"Cinema");
  zone(.748,.19,.187,.088,ink,"Stairs");
  zone(.061,.48,.276,.091,clay,"★ Tickets");
  zone(.061,.586,.261,.083,ink,"Restrooms");
  zone(.061,.688,.261,.084,ink,"Coat Check");
  zone(.707,.56,.227,.098,ink,"Gift Shop");
  zone(.707,.673,.227,.098,ink,"Café");
  zone(.421,.696,.145,.092,ink,"Exit");
  // A dotted walk from the desk into the open space in front of the collection.
  g.fillStyle=clay;
  for(let i=0;i<8;i++){g.beginPath();g.arc(w*(.358+i*.027),h*.531,h*.009,0,Math.PI*2);g.fill()}
  for(let i=0;i<5;i++)g.fillRect(.553*w,h*(.293+i*.047),w*.012,h*.023);
  g.beginPath();g.moveTo(w*.559,h*.218);g.lineTo(w*.528,h*.288);g.lineTo(w*.59,h*.288);g.fill();
  g.fillStyle=NIGHT;g.fillRect(0,h*.822,w,h*.178);
  g.fillStyle=GOLD;fit(g,"UPSTAIRS ON THE RIGHT",w*.5,h*.866,w*.9,h*.043,SANS,"700");
  g.fillStyle="#fff3db";fit(g,"The Colors of the Night",w*.5,h*.942,w*.906,h*.077,SERIF,"700");
};

// The ticket carries the moon motif from the exhibition upstairs.
const admit:Draw=(g,w,h)=>{
  g.fillStyle=NIGHT;g.fillRect(0,0,w,h);
  const gold="#ebca86",ivory="#fbf4df";
  g.fillStyle=gold;g.fillRect(.796*w,0,w*.204,h);
  g.fillStyle=NIGHT;
  for(let i=0;i<16;i++)g.fillRect(.803*w,h*i/16,w*.005,h*.035);
  g.textAlign="center";g.textBaseline="middle";
  fit(g,"No.",w*.903,h*.36,w*.15,h*.101,SERIF,"bold");
  fit(g,"0518",w*.903,h*.53,w*.157,h*.127,"monospace","bold");
  g.fillStyle=ivory;
  fit(g,"Maple Harbor Museum of Art",w*.4,h*.123,w*.718,h*.114,SERIF,"700");
  fit(g,"Admit One",w*.273,h*.47,w*.47,h*.203,SERIF,"bold");
  g.fillStyle=gold;g.fillRect(.04*w,.23*h,w*.716,h*.011);
  fit(g,"VALID TODAY",w*.27,h*.67,w*.415,h*.086,SANS,"700");
  g.beginPath();g.arc(w*.63,h*.468,h*.163,0,Math.PI*2);g.fill();
  g.fillStyle=NIGHT;g.beginPath();g.arc(w*.68,h*.415,h*.152,0,Math.PI*2);g.fill();
  g.fillStyle=gold;
  for(let i=0;i<5;i++)g.fillRect(w*(.56+.023*Math.sin(i)),h*(.643+.026*i),w*(.125+.034*Math.cos(i)),h*.01);
  g.fillStyle=ivory;fit(g,"The Colors of the Night",w*.401,h*.889,w*.7,h*.115,SERIF,"italic");
};
const rates:Draw=(g,w,h)=>{
  g.fillStyle="#f5ecda";g.fillRect(0,0,w,h);g.fillStyle=NIGHT;g.textBaseline="middle";
  [["Adult","$18"],["Student with ID","$10"],["Senior 65+","$15"],["Under 12","Free"],["Audio guide","$5"]].forEach(([a,b],i)=>{
    const y=h*(.12+i*.19);
    if(i===4){g.fillStyle=NIGHT;g.fillRect(0,h*.785,w,h*.215);g.fillStyle="#f8edd3";}
    else {g.fillStyle="#b49e78";g.fillRect(w*.05,y+.09*h,w*.90,h*.004);g.fillStyle=NIGHT;}
    g.textAlign="left";fit(g,a,w*.053,y,w*.64,h*.13,SERIF,"bold");
    g.textAlign="right";fit(g,b,w*.944,y,w*.24,h*.126,SANS,"700");
  });
};

function desk(R:RoomSet) {
  const k = R.k, x = -7, z = 3.5, w = 4, d = 1, T = 1.05, F = z + d / 2; k.box("rubber", x, 0, z, w - 0.14, 0.08, d - 0.14, { tint: COAL, lm: 2, skip: "tb" }); k.box("flatPanel", x, 0.08, z, w - 0.02, T - 0.13, d - 0.02, { tint: WALNUT, lm: 12, bevel: 0.02, skip: "b" }); k.box("oak", x, T - 0.05, z, w + 0.06, 0.05, d + 0.06, { tint: OAK, lm: 13, bevel: 0.01, skip: "" }); k.box("glow", x, T - 0.058, F + 0.01, w - 0.2, 0.008, 0.012, { tint: [4.4, 3.3, 2.1], lm: 0.3, skip: "", noCast: true });
  k.box("lacquer", -8.15, 0.13, F + 0.005, 1.6, 0.8, 0.03, { tint: INDIGO, lm: 7, bevel: 0.008, skip: "n" }); k.rect("pic", [-8.92, 0.155, F + 0.0212], [1.54, 0, 0], [0, 0.75, 0], { pic: R.pic(1.54, 0.75, (g, W, H2) => { g.fillStyle = NIGHT; g.fillRect(0, 0, W, H2); const t = "Tickets · Audio Guides".split("·").map((q) => q.trim()); icon(g, "ticket", W * 0.14, H2 * 0.3, H2 * 0.36, GOLD, NIGHT); icon(g, "audio", W * 0.14, H2 * 0.71, H2 * 0.36, GOLD, NIGHT); g.fillStyle = "#fbf6ea"; g.textAlign = "left"; g.textBaseline = "middle"; fit(g, t[0], W * 0.3, H2 * 0.31, W * 0.64, H2 * 0.28, SANS, "900"); fit(g, t[1] ?? "", W * 0.3, H2 * 0.72, W * 0.64, H2 * 0.28, SANS, "900"); }, 340), lm: 11, noCast: true });
  // on top: a screen, the till, prices, the guides on their charger, the cinema's little sign
  monitor(k, -7.6, T, z - 0.1, P - 0.3, { pic: R.pic(0.5, 0.3, rates, 510, "till"), w: 0.46, h: 0.28 }); till(k, -6.4, T, z - 0.05, P); k.box("oak", -8.5, T, z - 0.02, 0.62, 0.05, 0.3, { tint: mul(OAK, 0.8), lm: 5, bevel: 0.008 }); for (let i = 0; i < 7; i++) { const X = -8.74 + i * 0.08; k.box("lacquer", X, T + 0.05, z + 0.02, 0.05, 0.13, 0.022, { tint: INDIGO, lm: 2, bevel: 0.005 }); k.rect("pic-lit", [X - 0.016, T + 0.115, z + 0.0315], [0.032, 0, 0], [0, 0.04, 0], {
    pic: R.pic(.032,.04,guideScreen(i),2450), tint:[.32,.37,.38], lm:0.2, noCast:true
  }); } for (let i = 0; i < 2; i++) { const X = -8.95 + i * 0.0, Z = z + 0.28 - i * 0.02; if (i) continue; k.grid("lacquer", [0, 1, 2, 3, 4].map((j) => { const b = (j / 4) * P * 2; return Array.from({ length: 13 }, (_, q): V3 => { const a = (q / 12) * P, r = 0.075 + Math.cos(b) * 0.007; return [X + 0.4 + Math.cos(a) * r, T + 0.05 + Math.sin(a) * r, Z + Math.sin(b) * 0.007]; }); }), { tint: COAL, lm: 2 }); for (const s of [-1, 1]) soft(k, "leather", X + 0.4 + s * 0.072, T, Z, 0.034, 0.075, 0.065, { tint: COAL, lm: 2, e: 0.7, seg: 12, rows: 6 }); }
  board(k,"oak",[[-7.09,T+.012,z+.374],[-7.09,T+.239,z+.27942]],[1,0,0],.334,.012,{tint:OAK,lm:6});
  k.grid("pic",[[[-7.25,T+.019,z+.379],[-6.93,T+.019,z+.379]],[[-7.25,T+.235,z+.289],[-6.93,T+.235,z+.289]]],{pic:R.pic(.32,.23,rates,1150),lm:8});
  k.box("oak",-7.09,T,z+.334,.346,.016,.121,{tint:WALNUT,lm:5,bevel:.003});
  terminal(R,"READY",()=>cardReader(k, -6.103, T, z + 0.24, 0.2)); papers(R, -7.958, T, z - 0.282, P + 0.043, 4, { seed: 3, w:.17,h:.235 }); papers(R, -5.7, T, z - 0.25, P - 0.1, 2, { clip: true, seed: 4 }); cup(k, -8.0, T, z + 0.18, hex("#8a4a2c"), { fill: [0.05, 0.022, 0.01], turn: 2 }); k.lathe("oak", -6.65, T, z + 0.33, [[0.035, 0], [0.04, 0.1], [0.036, 0.1], [0.032, 0.01], [0, 0.01]], 12, { tint: OAK, lm: 2 }); for (let i = 0; i < 6; i++) k.tube("lacquer", [[-6.65 + Math.cos(i) * 0.012, T + 0.02, z + 0.33 + Math.sin(i) * 0.012], [-6.65 + Math.cos(i * 1.7) * 0.05, T + 0.17, z + 0.33 + Math.sin(i * 1.7) * 0.05]], 0.0035, 5, { tint: [INDIGO, CORAL, COAL, WHITE][i % 4], lm: 0.6 });
  k.box("oak", CINEMA_TICKETS.x, T, CINEMA_TICKETS.signZ - 0.02, 1.08, 0.27, 0.05, { tint: hex("#49362c"), lm: 5, bevel: 0.008 }); k.rect("pic", [CINEMA_TICKETS.x - 0.52, T + 0.02, CINEMA_TICKETS.signZ + 0.0062], [1.04, 0, 0], [0, 0.23, 0], { pic: R.pic(1.04, 0.23, (g, W, H2) => { g.fillStyle = "#49362c"; g.fillRect(0, 0, W, H2); icon(g, "ticket", H2 * 0.62, H2 / 2, H2 * 0.72, GOLD, "#49362c"); g.fillStyle = "#fff3da"; g.textAlign = "left"; g.textBaseline = "middle"; fit(g, "Cinema", H2 * 1.24, H2 * 0.55, W - H2 * 1.45, H2 * 0.56, SANS, "900"); }, 380), lm: 9, noCast: true }); posy(k, -6.72, T, z - 0.2, ASH, hex("#f0c98a"), 4, 1.3); for (let i = 0; i < 3; i++) k.box("linen", -5.421 + i * 0.015, T + i * 0.004, z - 0.1, 0.11, 0.004, 0.21, { tint: [WHITE, INDIGO, SAND][i], lm: 2 });
  // A shaded reading lamp behind the sign, turned towards the ticket rack.
  k.at(-5.385,T,3.708,0,()=>{
    k.lathe("brass",0,0,0,[[.119,0],[.117,.021],[.075,.046],[.04,.057],[.02,.089],[.018,.397],[.043,.42],[.045,.466]],22,{tint:BRASS,lm:6});
    k.lathe("glow",0,.419,0,[[0,0],[.155,0],[.171,.016],[.158,.058],[.12,.113],[.059,.14],[0,.152]],24,{tint:[2.15,1.81,1.36],lm:1});
    k.lathe("brass",0,.562,0,[[.063,0],[.043,.014],[.017,.023],[.016,.046],[0,.048]],16,{tint:BRASS,lm:4});
    R.lamp([0,.374,0],1.7,[1,.81,.62],.071);
  });
  for(let i=0;i<7;i++){
    const X=-8.74+.08*i;
    k.rect("pic",[X-.019,T+.059,z+.0316],[.038,0,0],[0,.054,0],{pic:R.pic(.038,.054,(g,W,H)=>{
      g.fillStyle=NIGHT;g.fillRect(0,0,W,H);g.fillStyle="#ffffeb";g.textAlign="center";g.textBaseline="middle";
      ["1","2","3","4","5","6","7","8","9","‹","0","›"].forEach((key,j)=>{
        fit(g,key,W*((j%3+.5)/3),H*((Math.floor(j/3)+.5)/4),W*.29,H*.196,SANS,"800");
      });
    },1500,"audio-keypad"),lm:5,noCast:true});
  }
  k.at(-8.546,T,3.218,0,()=>label(R,0,0,0,.853,.511,"Audio Guides · $5",["English   ·   Spanish   ·   French   ·   German","Chinese   ·   Russian   ·   Polish","Press the number beside a painting.","",""]));
  k.at(-7.523,T,3.818,-.08,()=>{
    k.box("oak",0,0,0,.324,.032,.24,{tint:WALNUT,lm:6});
    k.box("paper",0,.032,0,.285,.017,.217,{tint:STONE,lm:6});
    k.rect("pic",[-.139,.0496,.107],[.278,0,0],[0,0,-.214],{pic:R.pic(.278,.214,plan,1530,"floor-plan"),lm:6,noCast:true});
  });
  for(let i=0;i<3;i++){
    k.box("paper",-6.405,T+.004*i,z+.253,.208,.004,.119,{tint:STONE,lm:5});
  }
  k.rect("pic",[-6.508,T+.0125,z+.311],[.206,0,0],[0,0,-.117],{pic:R.pic(.206,.117,admit,1650),lm:6,noCast:true});
  k.at(-5.17,T,3.493,P/2-.104,()=>{
    k.box("oak",0,0,0,.574,.258,.085,{tint:WALNUT,lm:6,bevel:.008});
    k.rect("pic",[-.278,.012,.043],[.556,0,0],[0,.234,0],{pic:R.pic(.556,.234,plaque("Tickets","#382b24","#ead5a9",{font:SERIF,size:.63,border:"#c99a58"}),520),lm:9,noCast:true});
  });
  label(R,-5.931,.188,F-.01,1.307,.691,"Visitor Information",["Open 10 a.m. – 5 p.m.   ·   Closed Mondays","Free guided tour at 2 p.m.   ·   Allow 2 hours","Groups of 10 or more must book ahead.","Cash, card or phone   ·   Tickets valid today"]);
  R.wall("left",()=>label(R,8.52,1.064,0,1.121,1.196,"In the Galleries",["Photos welcome","No flash, please","Please do not touch the art.","","Large bags and coats","Free coat check by the door"]));
}
/** Along the left wall: two large pictures, the restrooms, the bag check; the lift at the back. */
function west(R: RoomSet) {
  const k = R.k; R.wall("left", (_, len) => { const X = (z: number) => len / 2 - z; for (const [i, z] of [-5, -1].entries()) { exhibit(R,i?6:0,X(z),2.264,2.705,1.855); R.lamp([X(z), 3.4, 1.0], 5, [1, 0.88, 0.7]); }
    for (const [i, z] of [3.1, 4.3].entries()) k.at(0, 0, 0.034, 0, () => framed(k, X(z), 1.62, 0.28, 0.28, R.pic(0.28, 0.28, restroom(i ? "Women" : "Men", NIGHT, "#fbf6ea"), 420), BRASS, { f: 0.01, mat: "brass" })); k.box("lacquer", X(3.7), 2.36, 0.045, 2.3, 0.46, 0.05, { tint: BRONZE, lm: 5, bevel: 0.008, skip: "" }); k.rect("pic", [X(3.7) - 1.13, 2.38, 0.0712], [2.26, 0, 0], [0, 0.42, 0], { pic: R.pic(2.26, 0.42, way("Restrooms", { icon: "wc", bg: NIGHT, sq: GOLD }), 270), lm: 9, noCast: true });
    // cubbyholes with the visitors' bags
    const c = X(7), W = 2.6; k.box("oak", c, 0, 0.012, W, 1.86, 0.02, { tint: mul(OAK, 0.6), lm: 7, skip: "tbn" }); for (let i = 0; i <= 4; i++) k.box("oak", c - W / 2 + (W * i) / 4, 0, 0.24, 0.03, 1.86, 0.46, { tint: OAK, lm: 5, skip: "bn", rot: true }); for (let j = 0; j <= 3; j++) k.box("oak", c, 0.1 + j * 0.576, 0.24, W + 0.03, 0.03, 0.47, { tint: OAK, lm: 7, skip: "n" }); k.box("oak", c, 0, 0.24, W, 0.1, 0.42, { tint: mul(OAK, 0.7), lm: 4, skip: "tbn" }); const B: Bag2[] = [["pack", CORAL], ["duffel", INDIGO], ["pack", SAND], ["pack", hex("#3f6b52")], ["duffel", hex("#3a3d42")], ["pack", hex("#e8a33d")], ["pack", hex("#49362c")], ["duffel", hex("#4a7f8c")], ["pack", COAL]]; let n = 0; for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { if ((j * 5 + i * 3) % 4 === 1) continue; const b = B[n++ % 9]; suitcase(k, c - W / 2 + (W * (i + 0.5)) / 4, 0.13 + j * 0.576, 0.24, (n % 3) * 0.15 - 0.15, { kind: b[0], tint: b[1], w: b[0] === "duffel" ? 0.5 : 0.3, h: b[0] === "duffel" ? 0.26 : 0.4 }); k.rect("brass", [c - W / 2 + (W * (i + 0.5)) / 4 - 0.03, 0.632 + j * 0.576, 0.4765], [0.06, 0, 0], [0, 0.026, 0], { tint: BRASS, lm: 2 }); }
    k.box("lacquer", c, 2.28, 0.03, 2.46, 0.62, 0.05, { tint: BRONZE, lm: 5, bevel: 0.008, skip: "n" }); k.rect("pic", [c - 1.2, 2.3, 0.0562], [2.4, 0, 0], [0, 0.58, 0], { pic: R.pic(2.4, 0.58, way("Coat Check\nFree · Please leave large bags here", { icon: "case", bg: NIGHT, sq: GOLD }), 270), lm: 10, noCast: true }); }); for (const z of [3.1, 4.3]) door(R, "left", 10 - z, 0.95, 2.1, INDIGO, BRONZE);
  { const x = -11.85, z = 7, T = 1.03; k.box("rubber", x, 0, z, 0.46, 0.08, 2.08, { tint: COAL, lm: 2, skip: "tb" }); k.box("plaster", x, 0.08, z, 0.56, T - 0.13, 2.18, { tint: ASH, lm: 9, bevel: 0.014, skip: "b" }); k.box("oak", x, T - 0.05, z, 0.64, 0.05, 2.26, { tint: OAK, lm: 9, bevel: 0.01, skip: "" }); for (let i = 0; i < 6; i++) { const X = x - 0.05 + (i % 2) * 0.12, Z = z - 0.75 + Math.floor(i / 2) * 0.12; disc(k, "brass", X, T + 0.005, Z, 0.034, { tint: BRASS, lm: 2, seg: 14 }); k.lathe("brass", X, T, Z, [[0.036, 0], [0.034, 0.005]], 14, { tint: BRASS, lm: 1 }); } suitcase(k, x, T, z + 0.5, P / 2 + 0.2, { kind: "pack", tint: hex("#4a7f8c") }); }
  // the lift
  R.wall("back", () => { const X = 1.6; k.box("steel", X, 0, 0.05, 1.56, 2.46, 0.1, { tint: BRONZE, lm: 6, bevel: 0.01, skip: "bn" }); for (const s of [-1, 1]) k.rect("brushed", [X + (s < 0 ? -0.66 : 0.004), 0.01, 0.1035], [0.656, 0, 0], [0, 2.28, 0], { tint: [0.92, 0.91, 0.88], lm: 9 }); k.box("lacquer", X + 0.98, 1.02, 0.012, 0.12, 0.3, 0.02, { tint: STEEL, lm: 3, bevel: 0.004, skip: "n" }); for (const y of [1.1, 1.22]) k.box("glow", X + 0.98, y, 0.023, 0.03, 0.03, 0.006, { tint: [1.6, 1.1, 0.5], lm: 0.2, skip: "", noCast: true }); k.box("lacquer", X, 2.56, 0.025, 1.6, 0.4, 0.04, { tint: BRONZE, lm: 4, bevel: 0.006, skip: "n" }); k.rect("pic", [X - 0.78, 2.58, 0.0462], [1.56, 0, 0], [0, 0.36, 0], { pic: R.pic(1.56, 0.36, (g, w, h) => { g.fillStyle = NIGHT; g.fillRect(0, 0, w, h); g.fillStyle = "#fbf6ea"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "Elevator · Floors 1 & 2", w / 2, h * 0.54, w * 0.88, h * 0.52, SANS, "800"); }, 280), lm: 7, noCast: true }); });
}
type Bag2 = ["pack" | "duffel", RGB];
// Gallery prints, books, tea towels and enamel cups on both sides of the shelf.
function shop(R: RoomSet) {
  const k = R.k, x = 10.5, z = 6, L = 3, h = 1.95, d = 0.5; k.at(x, 0, z, P / 2, () => { for (let i = 0; i <= 3; i++) k.box("oak", -L / 2 + (L * i) / 3, 0, 0, 0.035, h, d, { tint: OAK, lm: 6, skip: "b", rot: true }); for (const y of [0.1, 0.56, 1.02, 1.48, h]) k.box("oak", 0, y - 0.03, 0, L + 0.035, 0.03, d + (y === h ? 0.02 : 0), { tint: OAK, lm: 8, bevel: 0.004, skip: "" }); k.box("lacquer", 0, 0.1, 0, L - 0.04, h - 0.13, 0.016, { tint: INDIGO, lm: 6, skip: "tb" });
    for(const f of [0,1])k.at(0,0,0,f*P,()=>{
      const Z=.134;
      books(k,-1.45,-.62,.56,Z,3+f,{h:.27,d:.178});
      books(k,.1,.438,1.48,Z,5+f,{h:.25,d:.18});
      for(let i=0;i<3;i++)for(let j=0;j<3;j++){
        k.box("weave",.711+i*.293,.1+j*.05,Z,.26,.05,.22,{tint:[SAND,INDIGO,CORAL,STONE][(i+j+f)%4],lm:4,bevel:.01});
        k.box("linen",-1.217+i*.34,.1+j*.037,Z,.261,.037,.196,{tint:[OAK,ASH,INDIGO][(i+j)%3],lm:4});
      }
      for(let i=0;i<4;i++){
        const X=-1.342+i*.23;
        k.box("oak",X,1.02,Z,.17,.266,.046,{tint:WALNUT,lm:4});
        print(R,(i+2*f+5)%10,X,1.105,Z+.024,.154,.101);
        k.rect("pic",[X-.076,1.037,Z+.024],[.152,0,0],[0,.06,0],{pic:R.pic(.152,.06,plaque("Maple Harbor",NIGHT,"#eee2cb",{font:SERIF,border:null}),770,"postcard"),lm:5});
      }
      for(const [a,b,y] of [[-.345,4,.56],[.632,5,.56],[.632,5,1.02]]){
        for(let i=0;i<b;i++)cup(k,a+i*.185,y,Z,[INDIGO,WHITE,CORAL][(i+f)%3],{saucer:false,turn:.8});
      }
      k.at(.983,1.48,Z,-.04,()=>schooner(k),.284);
      for(let i=0;i<2;i++)k.at(-.34+.236*i,1.48,Z,0,()=>lamp(k),.616);
      for(let i=0;i<3;i++)jar(k,-.289+i*.238,1.02,Z,.052,.161,[hex("#ae8136"),hex("#6d2932"),STONE][i]);
      for(let i=0;i<3;i++){
        const X=-1.303+i*.315;
        k.box("oak",X,1.48,Z,.281,.314,.048,{tint:OAK,lm:5,bevel:.006});
        k.box("linen",X,1.497,Z+.025,.253,.28,.002,{tint:STONE,lm:4});
        print(R,[0,8,2,7,1,6][i+f*3],X,1.55,Z+.027,.224,.16);
      }
    });
  });
  hang(R,10.5,2.5,7.65,0,1.9,.52,plaque("Gift Shop","#382c26","#fbe7ba",{font:SERIF,border:"#c99a58",size:.69}),H-.01,{px:300,frame:BRONZE});
  asters(k,10.5,1.95,4.86,1.5,5);
}
/** The café by the way out: a bar along the wall, two small tables. */
function cafe(R: RoomSet) {
  const k = R.k; R.wall("right", (_, len) => { const c = 10 + 8.4, W = 1.92, T = 1.03; void len; k.box("rubber", c, 0, 0.34, W - 0.1, 0.08, 0.5, { tint: COAL, lm: 2, skip: "tbn" }); k.box("lacquer", c, 0.08, 0.37, W - 0.02, T - 0.13, 0.64, { tint: INDIGO, lm: 7, skip: "tbn" }); k.rect("beadboard", [c - W / 2, 0.08, 0.692], [W, 0, 0], [0, T - 0.13, 0], { tint: hex("#465553"), lm: 11 }); k.box("marble", c, T - 0.05, 0.365, W + 0.05, 0.05, 0.72, { tint: STONE, lm: 11, bevel: 0.01, skip: "" }); k.rect("beadboard", [c - W / 2, T, 0.012], [W, 0, 0], [0, 0.95, 0], { tint: hex("#efe2cd"), lm: 9 }); k.box("oak", c, T + 0.95, 0.12, W + 0.02, 0.03, 0.24, { tint: OAK, lm: 6, bevel: 0.005, skip: "n" }); k.box("glow", c, T + 0.942, 0.18, W - 0.2, 0.008, 0.012, { tint: [5, 3.8, 2.5], lm: 0.3, skip: "", noCast: true }); R.lamp([c - 0.5, T + 0.9, 0.26], 4); R.lamp([c + 0.5, T + 0.9, 0.26], 4); espresso(k, c - 0.42, T, 0.34, 0, { side: hex("#465553"), cups: [] }); grinder(k, c + 0.14, T, 0.3, 0); k.lathe("oak", c + 0.6, T, 0.42, [[0.05, 0], [0.05, 0.01], [0.012, 0.02], [0.012, 0.09], [0.16, 0.1], [0.16, 0.112], [0, 0.112]], 26, { tint: OAK, lm: 5 }); muffin(k,c+.543,T+.112,.394,"blueberry",.89); muffin(k,c+.668,T+.112,.378,"chocolate",.87); cookie(k,c+.618,T+.112,.492,.84); k.lathe("pane", c + 0.6, T + 0.112, 0.42, [[0.152, 0], [0.152, 0.1], [0.12, 0.17], [0.05, 0.205], [0, 0.21]], 22, { noCast: true, lm: 0.4 }); for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) cup(k, c - 0.8 + i * 0.1, T + 0.98 + j * 0.052, 0.12, [WHITE, hex("#465553")][(i + j) % 2], { saucer: false, turn: i }); for (let i = 0; i < 4; i++) jar(k, c - 0.12 + i * 0.15, T + 0.98, 0.12, 0.05, 0.16, [hex("#3a1d10"), hex("#c98a3a"), hex("#e8d8b0"), hex("#8a3b22")][i]); asters(k,c+.68,T+.98,.124,1,9);
    k.box("lacquer", c, 2.5, 0.03, 1.84, 0.5, 0.05, { tint: BRONZE, lm: 4, bevel: 0.008, skip: "n" }); k.rect("pic", [c - 0.9, 2.52, 0.0562], [1.8, 0, 0], [0, 0.46, 0], { pic: R.pic(1.8, 0.46, way("Café", { icon: "cup", bg: "#5a2f1f", sq: GOLD }), 280), lm: 8, noCast: true }); framed(k, 10 + 6.55, 1.75, 0.6, 0.86, R.pic(0.6, 0.86, menu("Café", ["Coffee|$3", "Latte|$4", "Muffin|$3", "Cookie|$2", "Cake|$5"], { seed: 8 }), 330), OAK, { f: 0.02 }); });
  for (const [i, [x, z, t]] of ([[9.4, 8.6, 1], [7.5, 8.4, 0]] as [number, number, number][]).entries()) { cafeTable(k, x, z, 0.36, { top: i ? "oak" : "marble", tint: i ? OAK : STONE, edge: i ? undefined : "brass", edgeTint: BRASS, h: 0.76, iron: BRONZE }); for (const s of [-1, 1]) caneChair(k, x + (t ? s * 0.64 : 0), z + (t ? 0 : s * 0.64), t ? -s * P / 2 : s > 0 ? P : 0, { seat: 0.475, wood: i ? OAK : BRONZE, mat: i ? "oak" : "lacquer", pad: i ? INDIGO : SAND }); posy(k, x + (t ? 0 : 0.15), 0.76, z - (t ? 0.15 : 0), [ASH, STONE][i], [hex("#f0c98a"), CORAL][i], i + 5, 1); } cup(k, 9.24, 0.76, 8.66, WHITE, { fill: [0.62, 0.38, 0.2], turn: 1 }); cup(k, 9.58, 0.76, 8.56, WHITE, { fill: [0.05, 0.022, 0.01], turn: 3 }); plate(k, 7.42, 0.76, 8.5, 0.09, WHITE); slice(k, 7.42, 0.768, 8.5, hex("#5a2a16"), WHITE, 0.95, 0.4); napkins(k, 7.6, 0.76, 8.3, 0.4);
}
