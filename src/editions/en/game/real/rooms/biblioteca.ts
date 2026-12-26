// Maple Harbor Public Library. The game places the reader in the two chairs by the atlas case.
import { HARBOR as C, sash, milkPendant } from "../maple/in-parts";
import { braidedRug } from "../maple/in-furniture";
import { coastMap } from "../maple/in-art";
import { schooner } from "../maple/r-museum-models";
import { oil } from "../maple/r-museum-art";
import { deskFinishes, printFace } from "../maple/r3-surfaces";
import { bay, bindings, bookSpine, cataloguePage, studySheet, circulation, greenLamp, jacket, posters, specimen, townSeal, whale } from "../maple/r3-library";
import type { Spot } from "@/game/real/folk";
import { caneChair, drumTable, floorLamp, framed, cup, laptop, pot, sofa, stool, table } from "@/game/real/rooms/furniture";
import { book, books, labels } from "@/game/real/rooms/goods";
import { snake, trailing } from "@/game/real/rooms/greens";
import { bookcase } from "@/game/real/rooms/home";
import { SERIF, fit } from "@/game/real/rooms/letters";
import { notice, papers, pens } from "@/game/real/rooms/office";
import { rng } from "@/game/real/kit";
import { ceiling, entrance, floor, wall } from "@/game/real/rooms/parts";
import { hex, mul, type Draw, type RGB, type RoomSet, type RoomSpec, type V3 } from "@/game/real/rooms/set";
import { rod, round, soft } from "@/game/real/rooms/shapes";
import { onFloor, onTop, onWall, overhead, roundShade, shade } from "@/game/real/rooms/years";

const DEEP=hex("#263f38"), FRAME=hex("#593d23"), OAK=hex("#906c42"), RUST=hex("#883d30");
const CREAM=C.cream, VELVET=hex("#254439"), CLAY=hex("#93623c"), BRASS=C.brass, IRON=C.iron;
const DAY:RGB=[1,.89,.73];
const P = Math.PI, at = (who: string, x: number, z: number, rot: number, move: string, seat: number | undefined, wear: Spot["wear"], more: Partial<Spot> = {}): Spot => ({ who, x, z, rot, move, ...(seat === undefined ? {} : { seat }), t: (x * 7 + z * 3 + 50) % 9, wear, ...more });
/** Where the reading table, the armchairs and the desk stand; games/library.ts goes by the armchairs. */
const TABLE = { x: -2.55, z: 1.15, w: 2.5, d: 1.0 }, DESK = { x: 3.75, z: 3.95 };
const people: Spot[] = [
  // two at the table with their homework, the one who looks after it all, one before the shelves
  at("sophie", TABLE.x - 0.55, TABLE.z + 0.78, P, "sit", 0.45, { top: "#cf7a5c", bottom: "#33454f", hair: "#2b1d16" }, { calm: 0.6 }), at("luis", TABLE.x + 0.6, TABLE.z - 0.78, 0.05, "sit", 0.45, { top: "#eeece6", bottom: "#4a4a48", skin: "#b07c56", hair: "#17100c" }, { calm: 0.6 }),
  at("pili", DESK.x + 0.1, DESK.z + 0.55, P, "sit", 0.45, { top: "#efe6d4", bottom: "#23363c", hair: "#54402f" }, { calm: 0.7 }), at("rene", -4.62, -1.55, -P / 2 + 0.25, "wait", undefined, { top: "#3f5f86", bottom: "#c9b48c" }, { calm: 0.6 }),
];
const label = (text:string):Draw => (g,w,h) => {
  g.fillStyle="#233d34";g.fillRect(0,0,w,h);
  g.lineWidth=h*.035;g.strokeStyle="#dcb477";g.strokeRect(h*.09,h*.09,w-h*.18,h*.82);
  g.fillStyle="#ffedc8";g.textAlign="center";g.textBaseline="middle";
  fit(g,text,w/2,h*.54,w*.875,h*.62,SERIF,"bold");
};
// Only the first face of the unchamfered binding looks out to local +z.
// Put the title straight on that strip, including in the tilted stacks.
function flat(R: RoomSet, i: number, x: number, y: number, z: number, rot: number, w: number, d: number, h: number) {
  const k = R.k, issue = (i + 2) % bindings.length, tint = hex(bindings[issue][2]);
  k.at(x, y, z, rot, () => {
    for (const Y of [0, h - .0035]) {
      const first = k.pieces.length;
      k.box("lacquer", 0, Y, 0, w, .0035, d, { tint, lm: 8, skip: Y ? "" : "b" });
      if (!Y || d <= w) continue;
      for (const face of k.pieces.slice(first)) if (face.nor[1] > .99)
        printFace(face, R.pic(.21, .3, jacket(issue), 1110, "cloth"+issue));
    }
    const spine = k.pieces.length;
    k.box("lacquer", 0, 0, d/2 - .002, w, h, .004, { tint, lm: 5, skip: "tb" });
    printFace(k.pieces[spine], R.pic(.2, .03, bookSpine(issue), 1360, "spine"+issue));
    k.box("plaster", 0, .0035, -.003, w - .012, h - .007, d - .012, { tint: [.86,.81,.69], lm: 5, skip: "tb" });
  });
}

export const library: RoomSpec = {
  id: "library", face: "n", h: 4.2, views: { front: 32, back: 18 }, people, day: 13, exposure: 4.4, deep: -0.05, outside: 1.52, polish: 0.86,
  *build(R) {
    const { k } = R, lamp = (p: V3, q: number) => R.lamp(p, q, DAY);
    yield; const inn=entrance(R,{frame:FRAME,leaf:DEEP,h:2.55,mat:hex("#725540")});
    yield; const L={tint:hex("#c9bea3"),mat:"plaster",dado:{h:.96,tint:DEEP,mat:"raisedPanel",rail:FRAME},
      skirt:{h:.135,tint:FRAME,mat:"oak"},crown:FRAME};
    yield; const rear={x:.95,y:1.18,w:4.95,h:2.35};
    yield; const front=[1,8.6].map(x=>({x,y:.98,w:2.4,h:2.04}));
    yield; wall(R,"back",[rear],L);wall(R,"left",[],L);wall(R,"right",[],L);wall(R,"front",[inn,...front],L);
    yield; bay(R,rear);
    yield; for(const q of front)sash(R,"front",q,{pairs:2,casing:FRAME,tint:C.cream,sill:.15});
    yield; floor(R,"floorboards",{lm:22,tint:hex("#70563b")});
    yield; panels(R);
    yield; yield* shelves(R); yield; yield* newBooks(R); yield; yield* reading(R, lamp); yield; yield* homework(R); yield; yield* desk(R);
    // The local history collection under the chart.
    yield; R.wall("back",()=>{
      coastMap(R,9.78,2.966,2.63,1.375,"Maple Harbor");
      // The pendant falls right across the chart. Use a matte print here.
      const chart = k.pieces[k.pieces.length-1];
      if (chart.mat === "pic-gloss") {
        chart.mat = "pic";
        chart.o = { ...chart.o, tint: [.54,.61,.6] };
      }
    });
    yield; bookcase(k, 4.05, -4.79, 0, 3.5, 0.98, 0.36, 4, 2, { wood: FRAME, back: DEEP }, (i, j, y, x0, x1, hi) => { if ((i + j) % 4 === 3) { for (let q = 0; q < 5; q++) flat(R, i * 5 + q * 3 + j, (x0 + x1) / 2 - 0.1, y + q * 0.034, 0, 0.04 * Math.sin(q * 9), 0.36, 0.26, 0.032); } else books(k, x0 + 0.02, x0 + (x1 - x0) * (0.75 + ((i * 3 + j) % 3) * 0.11), y, 0.02, i * 7 + j + 60, { h: hi * 0.84, d: 0.24, calm: true }); }); R.solids.push([2.2, -5, 5.9, -4.6]); yield; globe(k, 2.75, 0.98, -4.78);
    yield; k.at(4.09,.98,-4.79,0,()=>schooner(k),.82);
    yield; for(const [i,x] of [5.08,5.114,5.148,5.182,5.216,5.25].entries())
      book(k,labels("book")[i],x,.98,-4.75,.033,.243+.013*(i%3),.19);
    yield; R.wall("right",()=>{
      framed(k,5.31,2.47,2.36,1.55,R.pic(2.36,1.55,oil(5),352),FRAME,{mount:.072,f:.048});
      for(const i of [0,1])framed(k,1.42,2.68-i*.68,.42,.525,R.pic(.42,.525,specimen(i),615),FRAME,{mount:.032,f:.021});
    });
    yield; k.at(5.72, 0, 0.0, -P / 2, () => catalogue(R)); R.solids.push([5.45, -0.62, 6, 0.62]);
    // Small pots in the original corner footprints keep high leaves clear of both windows.
    yield; for(const [x,z,r,t] of [[5.45,4.5,.27,CLAY],[-5.45,4.45,.27,DEEP],[1.62,-4.55,.25,CLAY],[-1.62,4.62,.19,CREAM]] as [number,number,number,RGB][]) {
      pot(k,x,z,r,r*1.5,t);
      snake(k,x,r*1.44,z,r*3.2,Math.round((x+10)*11),{tint:hex("#536b3d")});
    }
    yield; R.solids.push([5.15, 4.2, 5.8, 4.85], [-5.8, 4.1, -5.1, 4.85], [1.35, -4.85, 1.9, -4.25], [-1.85, 4.4, -1.4, 4.85]);
    yield; for(const [x,z,y] of [[-3.1,1.25,2.86],[-3.1,-2.55,2.88],[3.05,-2.3,2.87],[3.1,2.3,2.86]])
      milkPendant(R,x,y,z,1.1,16);
    yield; yield* returned(R);children(R);board(R);years(R);
    yield; R.wall("left",()=>framed(k,1.49,2.426,1.445,.765,R.pic(1.445,.765,whale,550),FRAME,{mount:.041,f:.028}));
    yield; R.wall("front",(_,len)=>framed(k,len/2,3.21,3.68,.434,
      R.pic(3.68,.434,label("Maple Harbor Public Library"),350),FRAME,{f:.041}));
    yield; deskFinishes(R);
  },
};
/** The ceiling: panels of painted boards between flat battens, as in a school of the thirties. */
function panels(R: RoomSet) { const { k, w, d, h } = R, G = hex("#e4d6ba"), C = hex("#735333"), nx = 8, nz = 7; ceiling(R, { tint: G, mat: "plaster", lm: 8 }); for (let i = 0; i <= nx; i++) k.box("oak", Math.max(-w / 2 + 0.06, Math.min(w / 2 - 0.06, -w / 2 + (w * i) / nx)), h - 0.085, 0, 0.13, 0.085, d, { tint: C, lm: 6, skip: "tns", rot: true }); for (let j = 0; j <= nz; j++) k.box("oak", 0, h - 0.06, Math.max(-d / 2 + 0.06, Math.min(d / 2 - 0.06, -d / 2 + (d * j) / nz)), w, 0.06, 0.12, { tint: C, lm: 6, skip: "tew" }); }
/** What came back this morning, on a trolley: three slanting boards, castors, a card with what is to be done. */
function* returned(R: RoomSet): Generator<void, void> {
  const k = R.k, X = 1.95, Z = 2.5, A = -0.38, T = hex("#455e54"), W = 0.92; k.at(X, 0, Z, A, () => {
    for (const s of [-1, 1]) { k.box("lacquer", s * (W / 2), 0.16, 0, 0.026, 0.92, 0.42, { tint: T, lm: 9, bevel: 0.006, skip: "", rot: true }); for (const q of [-1, 1]) { round(k, "rubber", s * (W / 2 - 0.05), 0.0, q * 0.15, 0.048, 0.03, { tint: [0.03, 0.03, 0.03], lm: 1, seg: 16 }); k.box("steel", s * (W / 2 - 0.05), 0.03, q * 0.15, 0.03, 0.13, 0.03, { tint: IRON, lm: 1, skip: "tb" }); } rod(k, "steel", [[s * (W / 2 + 0.02), 0.98, -0.13], [s * (W / 2 + 0.075), 1.0, -0.13], [s * (W / 2 + 0.075), 1.0, 0.13], [s * (W / 2 + 0.02), 0.98, 0.13]], 0.011, { tint: IRON, lm: 2, seg: 8 }); }
    k.box("lacquer", 0, 0.2, -0.185, W - 0.026, 0.66, 0.014, { tint: mul(T, 0.95), lm: 9, skip: "" });
    for (const [j, y] of [0.2, 0.52, 0.86].entries()) { k.box("lacquer", 0, y, 0, W - 0.026, 0.022, 0.4, { tint: mul(T, 0.92), lm: 12, bevel: 0.004, skip: "" }); if (j < 2) { books(k, -W / 2 + 0.03, j ? 0.18 : 0.36, y + 0.022, 0.06, 211 + j * 9, { h: 0.25, d: 0.2, calm: true }); const e = j ? 0.2 : 0.38; book(k, labels("book")[(j * 3 + 2) % labels("book").length], e + 0.05, y + 0.022, 0.06, 0.03, 0.23, 0.18, -0.24); } }
    for (let q = 0; q < 6; q++) flat(R, q * 5 + 3, -0.24, 0.882 + q * 0.033, 0.0, 0.16 * Math.sin(q * 2.7), 0.2 + (q % 3) * 0.014, 0.28, 0.032); for (let q = 0; q < 2; q++) flat(R, q * 4 + 6, 0.17, 0.882 + q * 0.028, 0.03, -0.4 + q * 0.5, 0.17, 0.24, 0.027); shade(k, -0.24, 0.8825, 0, 0.22, 0.28, 0, 0.7, 0.03); shade(k, 0.17, 0.8825, 0.03, 0.19, 0.25, -0.2, 0.6, 0.03);
    k.rect("pic", [-0.2, 0.6, 0.2125], [0.4, 0, 0], [0, 0.12, 0], { pic: R.pic(0.4, 0.12, (g, w, h) => { g.fillStyle = "#f6f0df"; g.fillRect(0, 0, w, h); g.fillStyle = "#2a3a44"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "Returns", w / 2, h * 0.54, w * 0.86, h * 0.7, "'Colibri Hand', cursive", "400"); }, 420), lm: 5, noCast: true }); k.box("lacquer", 0, 0.595, 0.206, 0.42, 0.13, 0.008, { tint: mul(T, 0.8), lm: 3, skip: "n" }); });
  yield; shade(k, X, 0, Z, W, 0.42, A, 0.75, 0.1); R.solids.push([X - 0.5, Z - 0.4, X + 0.5, Z + 0.4]);
}
/** A child's drawing: sun, sea, a house, a bird over the bay. */
const drawing = (n: number): Draw => (g, w, h) => { const r = rng(n * 53 + 1), c = ["#d8503a", "#2f7fa8", "#e6a92f", "#3f8f56", "#8a4f9c"]; g.fillStyle = "#fbf8ee"; g.fillRect(0, 0, w, h); g.lineCap = "round"; g.lineWidth = w * 0.022; const line = (p: number[][], col: string) => { g.strokeStyle = col; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h))); g.stroke(); }; for (let i = 0; i < 26; i++) line([[i / 25, 0.8 + r() * 0.05], [i / 25 + 0.03, 0.92 + r() * 0.06]], n % 2 ? c[1] : c[3]); g.strokeStyle = c[2]; g.beginPath(); g.arc(w * 0.82, h * 0.18, w * 0.09, 0, 7); g.stroke(); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; line([[0.82 + Math.cos(a) * 0.12, 0.18 + Math.sin(a) * 0.13], [0.82 + Math.cos(a) * 0.17, 0.18 + Math.sin(a) * 0.19]], c[2]); } if (n % 2) { line([[0.2, 0.8], [0.2, 0.52], [0.5, 0.52], [0.5, 0.8]], c[0]); line([[0.16, 0.53], [0.35, 0.34], [0.54, 0.53]], c[4]); line([[0.31, 0.8], [0.31, 0.65], [0.39, 0.65], [0.39, 0.8]], c[1]); } else { line([[0.3, 0.45], [0.42, 0.38], [0.54, 0.46], [0.42, 0.55], [0.3, 0.45], [0.06, 0.4]], c[3]); line([[0.42, 0.42], [0.5, 0.2], [0.58, 0.24], [0.48, 0.44]], c[1]); line([[0.54, 0.47], [0.68, 0.58]], c[0]); } };
/** By the front window, low: a round table, three stools, a cushion, crayons, what was drawn today. */
function children(R: RoomSet) {
  const k = R.k, X = -3.55, Z = 3.72, T = 0.5; drumTable(k, X, Z, 0.44, T, { mat: "oak", tint: hex("#d9b27c"), foot: "oak" }); roundShade(k, X, 0, Z, 0.4, 0.55); for (const [x, z, c] of [[X - 0.66, Z - 0.12, "#cf6b52"], [X + 0.32, Z - 0.6, "#d9a63a"], [X + 0.62, Z + 0.34, "#2f7f7a"]] as [number, number, string][]) { stool(k, x, z, 0.3, hex(c), { r: 0.135 }); roundShade(k, x, 0, z, 0.15, 0.5); }
  soft(k, "linen", X - 1.12, 0, Z + 0.42, 0.72, 0.24, 0.66, { tint: hex("#3f7f8c"), lm: 10, e: 0.62, ev: 0.7, seg: 26, rows: 9 }); roundShade(k, X - 1.12, 0, Z + 0.42, 0.34, 0.6); flat(R, 4, X - 1.1, 0.232, Z + 0.4, 0.5, 0.24, 0.24, 0.012);
  for (const [i, [x, z, a]] of ([[-0.17, 0.08, 0.35], [0.14, -0.14, -0.6], [0.12, 0.2, 1.3]] as [number, number, number][]).entries()) k.at(X + x, T + 0.001 * (i + 1), Z + z, a, () => k.rect("pic", [-0.105, 0, 0.148], [0.21, 0, 0], [0, 0, -0.297], { pic: R.pic(0.297, 0.21, drawing(i + 1), 330), lm: 8, noCast: true, rot: true })); k.at(X - 0.05, T, Z - 0.26, 0.4, () => k.lathe("clay", 0, 0, 0, [[0.03, 0], [0.034, 0.004], [0.032, 0.07], [0.028, 0.07], [0.026, 0.01], [0, 0.01]], 16, { tint: CREAM, lm: 3 })); const C = ["#d8503a", "#2f7fa8", "#e6a92f", "#3f8f56", "#8a4f9c", "#d9772f"]; C.forEach((c, i) => { const a = i * 1.05, s = i < 4; if (s) rod(k, "lacquer", [[X - 0.05 + Math.cos(a) * 0.012, T + 0.012, Z - 0.26 + Math.sin(a) * 0.012], [X - 0.05 + Math.cos(a) * 0.028, T + 0.115 + i * 0.004, Z - 0.26 + Math.sin(a) * 0.028]], 0.0042, { tint: hex(c), lm: 1, seg: 6 }); else rod(k, "lacquer", [[X + 0.24, T + 0.005, Z + 0.06 + i * 0.03], [X + 0.33, T + 0.005, Z + 0.13 + i * 0.05]], 0.0042, { tint: hex(c), lm: 1, seg: 6 }); });
  R.wall("left", () => { const g = (i: number, x: number, y: number, a: number) => k.at(x, y, 0.003 + i * 0.0006, 0, () => { const w = 0.297, h = 0.21, c = Math.cos(a), s = Math.sin(a); k.rect("pic", [-(w / 2) * c + (h / 2) * s, -(w / 2) * s - (h / 2) * c, 0], [w * c, w * s, 0], [-h * s, h * c, 0], { pic: R.pic(w, h, drawing(i + 4), 330), lm: 6, noCast: true }); }); g(0, 1.75, 1.32, 0.05); g(1, 2.02, 1.56, -0.07); g(2, 1.66, 1.6, -0.03); });
  R.solids.push([X - 1.5, Z - 0.8, X + 0.85, Z + 0.85]);
}
/** A board of cork beside the desk: notices of several years, over each other, held by pins. */
function board(R: RoomSet) {
  const k = R.k; R.wall("right", () => { const X = 8.3, Y = 1.32, W = 1.5, H = 1.0; k.box("carton", X, Y, 0.012, W, H, 0.024, { tint: hex("#b98a58"), lm: 12, skip: "n" }); for (const [a, b, c, e] of [[X, Y - 0.045, W + 0.09, 0.045], [X, Y + H, W + 0.09, 0.045]]) k.box("oak", a, b, 0.018, c, e, 0.036, { tint: FRAME, lm: 5, bevel: 0.005, skip: "n" }); for (const s of [-1, 1]) k.box("oak", X + s * (W / 2 + 0.022), Y, 0.018, 0.045, H, 0.036, { tint: FRAME, lm: 5, bevel: 0.005, skip: "tbn", rot: true });
    const N: [number, number, number, number, number, Draw][] = [
      [.24,.66,.34,.44,.03,posters("story")],
      [.62,.7,.3,.38,-.05,notice("Book club",["Thursday, 6 p.m.","Sea stories","New readers welcome"],{band:"#304f46",bg:"#f3ead5"})],
      [1.02,.62,.32,.42,.04,notice("Hours",["Mon–Fri 9 a.m. to 7 p.m.","Sat 10 a.m. to 2 p.m.","Closed Sunday"],{band:"#2a3a44"})],
      [1.3,.72,.22,.3,-.09,posters("cat")],
      [.2,.24,.27,.19,-.04,notice("Fiddle lessons",["Tuesdays at 5"],{band:"#625967"})],
      [.52,.27,.26,.34,.08,posters("sale")],
      [.86,.22,.3,.22,-.02,notice("Harbor walk",["Meet at the pier","Sunday at 10 a.m."],{band:"#3f6f8c",bg:"#e6f0f4"})],
      [1.24,.28,.3,.4,.05,notice("Local history",["Bring old photos","of the shipyard","to the desk"],{band:"#305445"})]
    ];
    N.forEach(([x, y, w, h, a, dr], i) => { const c = Math.cos(a), s = Math.sin(a), z = 0.0265 + i * 0.0007; k.rect("pic", [X - W / 2 + x - (w / 2) * c + (h / 2) * s, Y + y - (w / 2) * s - (h / 2) * c, z], [w * c, w * s, 0], [-h * s, h * c, 0], { pic: R.pic(w, h, dr, 790), lm: 8, noCast: true }); soft(k, "gloss", X - W / 2 + x - (h / 2 - 0.02) * s, Y + y + (h / 2 - 0.02) * c - 0.006, z + 0.005, 0.013, 0.013, 0.012, { tint: hex(["#d8402f", "#e6b02f", "#2f6fa8", "#f2efe6"][i % 4]), lm: 1, e: 1, seg: 8, rows: 5 }); }); });
}
/** What the years did: the hurricane's stain on the ceiling, a crack above the window, hands by the door and the switch, a mended place, runs under the sills. */
function years(R: RoomSet) {
  const { k, h } = R; overhead(k, "stain", 1.25, h, -3.6, 1.5, 1.2, 0.35); overhead(k, "cracks", -4.6, h, 3.5, 1.1, 1.1, 0.4);
  R.wall("back", () => { onWall(k, "crack", 6.45, 3.3, 1.0, 0.42, 0.35); onWall(k, "runs", 0.52, 3.3, 0.5, 1.4, 0.3); }); R.wall("right", () => { onWall(k, "hands", 7.2, 1.15, 0.6, 0.6, 0.5); onWall(k, "crack", 2.6, 3.4, 1.3, 0.5, 0.25); onWall(k, "scuffs", 5.2, 0.5, 1.6, 0.5, 0.5); });
  R.wall("front", (_, len) => { for (const s of [-1, 1]) onWall(k, "hands", len / 2 + s * 1.36, 1.12, 0.34, 0.7, 0.7); onWall(k, "runs", 2.2, 0.72, 2.1, 0.4, 0.45); });
  onFloor(k, "scuffs", TABLE.x - 0.5, TABLE.z + 0.85, 1.2, 0.9, 0.3, 0.6); onFloor(k, "scuffs", TABLE.x + 0.6, TABLE.z - 0.85, 1.2, 0.9, 1.3, 0.6); onFloor(k, "scuffs", DESK.x, DESK.z + 0.55, 1.1, 0.8, 0.8, 0.6); onFloor(k, "path", 0, 3.9, 3.0, 1.7, P / 2, 0.8); onFloor(k, "path", -4.75, -1.0, 6.4, 0.9, P / 2, 0.7); onFloor(k, "wheels", -4.55, -0.6, 5.6, 0.8, P / 2, 0.8);
  onTop(k, "ring", TABLE.x - 0.2, 0.7605, TABLE.z - 0.3, 0.34, 0.34, 0.8, 0.8); onTop(k, "hands", TABLE.x, 0.7603, TABLE.z, 2.3, 0.9, 0, 0.5); onTop(k, "ring", DESK.x - 0.35, 0.8003, DESK.z + 0.02, 0.26, 0.26, 2, 0.7); shade(k, TABLE.x + 0.12, 0.7604, TABLE.z + 0.16, 0.18, 0.25, 0.5, 0.7, 0.03); shade(k, TABLE.x - 0.95, 0.7604, TABLE.z - 0.2, 0.17, 0.24, -0.3, 0.6, 0.03);
}
/** The wall of books, seven boards high, its signs, and the ladder on its rail. */
function* shelves(R: RoomSet): Generator<void, void> {
  const k = R.k, H = 3.3, Z0 = -4.9, Z1 = 2.62, W = Z1 - Z0, names = ["Fiction", "Poetry", "History", "Travel", "Nature", "Children"], cw = (W - 0.03) / 6;
  yield; bookcase(k, -5.8, (Z0 + Z1) / 2, P / 2, W, H, 0.38, 6, 8, { wood: FRAME, back: DEEP, foot: 0.12, t: 0.03 }, (i, j, y, x0, x1, hi) => {
    const n = i * 8 + j, m = (x0 + x1) / 2; if (n % 11 === 7) { for (let q = 0; q < 4; q++) flat(R, n + q, x0 + 0.24, y + q * 0.036, 0.02, 0.05 * Math.sin(q * 5 + n), 0.27, 0.2, 0.034); if (n % 2) globe(k, x1 - 0.25, y, 0.02, 0.6); else { pot(k, x1 - 0.22, 0.02, 0.07, 0.11, [CLAY, CREAM][j % 2], { y, saucer: false }); trailing(k, x1 - 0.22, y + 0.1, 0.06, 0.35, n, { out: P / 2, vines: 2 }); } books(k, m - 0.16, x1 - 0.42, y, 0.03, n + 3, { h: hi * 0.8, d: 0.2, calm: true }); }
    else { const e = n % 4 === 1 ? x0 + (x1 - x0) * 0.8 : x1 - 0.02; books(k, x0 + 0.015, e, y, 0.03, n + 100, { h: hi * 0.86, d: 0.21, calm: true }); if (e < x1 - 0.1) book(k, labels("book")[n % labels("book").length], e + 0.055, y, 0.03, 0.026, hi * 0.72, 0.19, -0.2); }
  });
  yield; k.at(-5.8, 0, (Z0 + Z1) / 2, P / 2, () => { k.box("oak", 0, H, 0.01, W + 0.06, 0.09, 0.42, { tint: FRAME, lm: 8, bevel: 0.012, skip: "n" }); names.forEach((t, i) => { const x = -W / 2 + 0.015 + (i + 0.5) * cw; k.box("lacquer", x, H + 0.089, 0.16, 0.74, 0.17, 0.018, { tint: DEEP, lm: 5, bevel: 0.003, skip: "" }); k.rect("pic", [x - 0.36, H + 0.105, 0.1705], [0.72, 0, 0], [0, 0.16, 0], { pic: R.pic(0.72, 0.16, label(t), 420), lm: 6, noCast: true }); });
    // (the ladder: two rails of oak, steps with a brass edge, wheels at its feet, hooks over the bar above)
    k.tube("brass", [[-W / 2 + 0.05, 2.62, 0.262], [W / 2 - 0.05, 2.62, 0.262]], 0.014, 10, { tint: BRASS, lm: 3 }); for (let i = 0; i <= 6; i++) k.box("brass", -W / 2 + 0.06 + i * ((W - 0.12) / 6), 2.605, 0.225, 0.02, 0.03, 0.07, { tint: BRASS, lm: 1, skip: "n" });
    const X = 2.55, A: V3 = [0, 0.05, 0.80], B: V3 = [0, 2.86, 0.27]; for (const s of [-1, 1]) { rod(k, "oak", [[X + s * 0.23, A[1], A[2]], [X + s * 0.21, B[1], B[2]]], 0.021, { tint: OAK, lm: 5, seg: 8 }); k.at(X + s * 0.23, 0.05, 0.80, 0, () => round(k, "rubber", 0, -0.05, 0, 0.045, 0.03, { tint: [0.04, 0.04, 0.04], lm: 1, seg: 14 })); k.tube("brass", [[X + s * 0.212, 2.62, 0.33], [X + s * 0.212, 2.645, 0.27], [X + s * 0.212, 2.62, 0.243]], 0.008, 6, { tint: BRASS, lm: 1 }); } for (let i = 1; i <= 9; i++) { const t = i / 10, y = A[1] + (B[1] - A[1]) * t, z = A[2] + (B[2] - A[2]) * t; k.box("oak", X, y, z, 0.43, 0.022, 0.1, { tint: OAK, lm: 5, bevel: 0.004, skip: "" }); k.box("brass", X, y + 0.0225, z + 0.045, 0.42, 0.002, 0.008, { tint: BRASS, lm: 1, skip: "b" }); } });
  yield; R.solids.push([-6, -5, -5.18, 2.7]);
}
/** A globe on its brass foot. */
function globe(k: RoomSet["k"], x: number, y: number, z: number, s = 1) { k.at(x, y, z, 0.5, () => { k.lathe("oak", 0, 0, 0, [[0.075 * s, 0], [0.075 * s, 0.012 * s], [0.03 * s, 0.022 * s], [0.011 * s, 0.05 * s], [0, 0.05 * s]], 20, { tint: FRAME, lm: 3 }); k.tube("brass", Array.from({ length: 13 }, (_, i): V3 => { const a = -P / 2 + (i / 12) * P; return [Math.cos(a) * 0.14 * s, 0.185 * s + Math.sin(a) * 0.14 * s, 0]; }), 0.005 * s, 5, { tint: BRASS, lm: 2 }); soft(k, "gloss", 0, 0.06 * s, 0, 0.25 * s, 0.25 * s, 0.25 * s, { tint: hex("#4f8f8f"), lm: 9, e: 1, ev: 1, seg: 26, rows: 15 }); for (const [a, b, u, v] of [[0.6, 0.25, 0.07, 0.05], [1.15, -0.2, 0.05, 0.07], [2.6, 0.35, 0.08, 0.05], [3.4, -0.15, 0.06, 0.06], [4.9, 0.2, 0.09, 0.06]]) k.grid("lacquer", [-1, -0.4, 0.4, 1].map((q) => Array.from({ length: 6 }, (_, i): V3 => { const t = (i / 5) * 2 - 1, A = a + (t * u * Math.sqrt(1 - q * q * 0.8)) / 0.125, B = b + (q * v) / 0.125 * 0.8, r = 0.1262 * s; return [Math.cos(A) * Math.cos(B) * r, 0.185 * s + Math.sin(B) * r, -Math.sin(A) * Math.cos(B) * r]; })), { tint: hex("#d9b878"), lm: 3, noCast: true }); }); }
/** Under the windows: the table where the new books lie, in piles and on little easels; more of them on the board below. */
function* newBooks(R: RoomSet): Generator<void, void> {
  const k = R.k, X = -2.58, Z = -4.15, W = 5.3, D = 1.0, T = 0.98; k.box("oak", X, T - 0.05, Z, W, 0.05, D, { tint: OAK, lm: 24, bevel: 0.01, skip: "" }); k.box("oak", X, 0.2, Z, W - 0.16, 0.035, D - 0.14, { tint: mul(FRAME, 1.1), lm: 14, bevel: 0.005, skip: "" }); for (const s of [-1, 0, 1]) for (const q of [-1, 1]) k.box("oak", X + s * (W / 2 - 0.11), 0, Z + q * (D / 2 - 0.1), 0.09, T - 0.05, 0.09, { tint: FRAME, lm: 6, bevel: 0.006, skip: "tb", rot: true }); k.box("oak", X, T - 0.15, Z + D / 2 - 0.06, W - 0.2, 0.1, 0.024, { tint: FRAME, lm: 8, skip: "" });
  yield; k.rect("pic", [X - 0.7, T - 0.148, Z + D / 2 - 0.0475], [1.4, 0, 0], [0, 0.092, 0], { pic: R.pic(1.4, 0.092, label("New books"), 420), lm: 8, noCast: true });
  yield; for (let i = 0; i < 11; i++) { const x = X - 2.38 + i * 0.475, z = Z + (i % 2 ? 0.16 : -0.14), n = 2 + ((i * 5) % 4); if (i % 3 === 1) { // (a book on its stand, its cover to whoever comes)
      const issue = (i-1)/3, a = 0.3; k.at(x, T, z - 0.06, 0.06 * Math.sin(i), () => { const q = (u: number, v: number, o: number): V3 => [u, 0.03 + v * Math.cos(a) + o * Math.sin(a), -v * Math.sin(a) + o * Math.cos(a)]; k.grid("pic", [[q(-0.105, 0, 0.016), q(0.105, 0, 0.016)], [q(-0.105, 0.3, 0.016), q(0.105, 0.3, 0.016)]], { pic: R.pic(.21,.30,jacket(issue),1110,"cloth"+issue), lm: 12 }); for (const [p0, p1] of [[-0.105, -0.105], [0.105, 0.105]]) k.grid("lacquer", p0 < 0 ? [[q(p0, 0, -0.012), q(p1, 0, 0.016)], [q(p0, 0.3, -0.012), q(p1, 0.3, 0.016)]] : [[q(p0, 0, 0.016), q(p1, 0, -0.012)], [q(p0, 0.3, 0.016), q(p1, 0.3, -0.012)]], { tint: hex(bindings[issue][2]), lm: 4 }); k.grid("plaster", [[q(-0.103, 0.3, 0.015), q(0.103, 0.3, 0.015)], [q(-0.103, 0.3, -0.011), q(0.103, 0.3, -0.011)]], { tint: [0.86, 0.81, 0.69], lm: 4 }); k.grid("lacquer", [[q(0.105, 0, -0.012), q(-0.105, 0, -0.012)], [q(0.105, 0.3, -0.012), q(-0.105, 0.3, -0.012)]], { tint: hex(bindings[issue][2]), lm: 5 }); k.box("oak", 0, 0, 0.02, 0.16, 0.03, 0.06, { tint: FRAME, lm: 4, bevel: 0.004, skip: "b" }); rod(k, "oak", [[0, 0.24, -0.09], [0, 0.0, -0.17]], 0.008, { tint: FRAME, lm: 2, seg: 6 }); }); }
    else for (let q = 0; q < n; q++) flat(R, i * 7 + q * 3, x, T + q * 0.031, z, 0.09 * Math.sin(i * 3 + q * 2.3), 0.2 + (q % 2) * 0.012, 0.28, 0.03); }
  yield; for (let i = 0; i < 3; i++) k.at(X - 1.75 + i * 1.75, 0, Z, 0, () => books(k, -0.75, 0.72, 0.235, 0.22, i + 40, { h: 0.3, d: 0.2, calm: true }));
}
/** Two armchairs with their lamps and little tables, on a rug. */
function* reading(R: RoomSet, lamp: (p: V3, q: number) => void): Generator<void, void> {
  const k = R.k; yield; braidedRug(k,3.21,-.37,4.72,5.35,[.7,.67,.58]);
  yield; for (const [i, [x, z, rot, tx, tz]] of ([[2.7, -1.6, -0.82, 3.98, -2.25], [4.1, 1.1, -1.95, 4.72, 2.33]] as [number, number, number, number, number][]).entries()) {
    sofa(k, x, z, rot, 1.06, i ? RUST : VELVET, { mat: "woolRug", feet: FRAME, d: 0.92 }); drumTable(k, tx - 0.1, tz + (i ? -0.16 : 0.16), 0.24, 0.5, { mat: "oak", tint: OAK, foot: "oak" }); floorLamp(k, tx + 0.16, tz + (i ? 0.16 : -0.16), lamp, { power: 13, h: 1.72, shade: [1, 0.92, 0.78] }); cup(k,tx-.242,.5,tz+(i?-.213:.16),CREAM,{turn:2.7,saucer:false}); flat(R, i * 3 + 1, tx - 0.03, 0.5, tz + (i ? -0.12 : 0.1), 0.5 + i, 0.15, 0.21, 0.026); flat(R, i * 3 + 2, tx - 0.03, 0.526, tz + (i ? -0.12 : 0.1), 0.2 + i, 0.14, 0.2, 0.022);
  }
}
/** The long table with its green lamps, four chairs, what lies about when one learns. */
function* homework(R: RoomSet): Generator<void, void> {
  const k = R.k, { x: X, z: Z, w: W, d: D } = TABLE, T = 0.76; yield; table(k, X, Z, 0, W, D, OAK, { h: T, legs: FRAME }); for (const s of [-1, 1]) greenLamp(R,X+s*.62,T,Z,s>0?P/2:-P/2);
  yield; for (const [x, z, r] of [[X - 0.55, Z + 0.78, P], [X + 0.6, Z + 0.8, P - 0.25], [X - 0.6, Z - 0.8, 0.2], [X + 0.6, Z - 0.78, 0]] as [number, number, number][]) caneChair(k, x, z, r, { wood: FRAME, pad: VELVET }); yield; laptop(k,X+.6,T,Z-.282,P,{tint:IRON,screen:[.15,.22,.19]});
  yield; const display=k.pieces[k.pieces.length-2];
  yield; printFace(display,R.pic(.287,.188,cataloguePage,1260,"library-screen"));
  yield; display.mat="pic-lit"; display.o.tint=[.45,.49,.43];
  yield; printFace(k.pieces[k.pieces.length-1],R.pic(.3,.199,townSeal,1210,"library-lid"));
  yield; const before = k.pieces.length;
  yield; papers(k, X - 0.55, T, Z + 0.28, 0.12, 4);
  yield; const sheet = k.pieces.slice(before).reverse().find(p => p.nor[1] > .99);
  yield; if (sheet) printFace(sheet, R.pic(.21,.297,studySheet,1560));
  yield; pens(k, X - 0.12, T, Z + 0.05); for (let q = 0; q < 4; q++) flat(R, q * 2 + 1, X + 0.12, T + q * 0.034, Z + 0.16, 0.5 + 0.12 * Math.sin(q * 4), 0.17, 0.24, 0.032); for (let q = 0; q < 2; q++) flat(R, q * 3, X - 0.95, T + q * 0.03, Z - 0.2, -0.3 + 0.2 * q, 0.16, 0.23, 0.028);
  yield; R.solids.push([X - W / 2 - 0.05, Z - D / 2 - 0.4, X + W / 2 + 0.05, Z + D / 2 + 0.45]);
}
/** Who looks after it: a desk of oak and green paint by the door, a screen, a stamp, what came back today. */
function* desk(R: RoomSet): Generator<void, void> {
  const k = R.k, { x: X, z: Z } = DESK, W = 1.9, D = 0.72, T = 0.8; k.at(X, 0, Z - 0.1, P, () => { k.box("oak", 0, T - 0.045, 0, W, 0.045, D, { tint: OAK, lm: 20, bevel: 0.01, skip: "" }); k.box("lacquer", 0, 0.1, D / 2 - 0.05, W - 0.1, T - 0.145, 0.03, { tint: DEEP, lm: 10, skip: "t" }); for (let i = 0; i < 4; i++) k.box("lacquer", -W / 2 + 0.05 + 0.23 + i * 0.45, 0.17, D / 2 - 0.0325, 0.38, T - 0.29, 0.008, { tint: mul(DEEP, 1.25), lm: 6, bevel: 0.003, skip: "n" }); k.box("rubber", 0, 0, 0.02, W - 0.16, 0.1, D - 0.18, { tint: IRON, lm: 3, skip: "tb" }); for (const s of [-1, 1]) k.box("oak", s * (W / 2 - 0.03), 0, 0, 0.045, T - 0.045, D - 0.06, { tint: FRAME, lm: 7, skip: "tb", rot: true }); k.rect("pic", [-.55,.532,D/2-.026], [1.1,0,0],[0,.176,0], { pic: R.pic(1.1, .176, label("Check out  •  Returns"), 420), lm: 8, noCast: true }); });
  yield; caneChair(k, X + 0.1, Z + 0.55, P, { wood: FRAME, pad: RUST }); yield; laptop(k,X+.1,T,Z-.018,0,{tint:IRON,screen:[.14,.18,.16]}); printFace(k.pieces[k.pieces.length-1],R.pic(.3,.199,townSeal,1210,"library-lid"));
  yield; const screen=k.pieces[k.pieces.length-2];
  yield; printFace(screen,R.pic(.287,.188,cataloguePage,1260,"library-screen"));
  yield; screen.mat="pic-lit"; screen.o.tint=[.45,.49,.43];
  yield; circulation(R,X-.146,T,Z-.287);
  yield; greenLamp(R,X-.72,T,Z-.1,0); for (let q = 0; q < 5; q++) flat(R, q * 5 + 2, X + 0.66, T + q * 0.034, Z - 0.12, P + 0.1 * Math.sin(q * 3), 0.17, 0.24, 0.032); yield; pens(k, X - 0.42, T, Z - 0.12); R.solids.push([X - W / 2 - 0.03, Z - 0.5, X + W / 2 + 0.03, Z + 0.95]);
}
/** The old catalogue: thirty little drawers with brass pulls, their cards still in them. */
function catalogue(R: RoomSet) { const k = R.k, W = 1.2, H = 1.18, D = 0.44; k.box("oak", 0, 0.1, 0, W, H - 0.1, D, { tint: FRAME, lm: 9, bevel: 0.008, skip: "b" }); k.box("oak", 0, H, 0, W + 0.06, 0.03, D + 0.05, { tint: mul(FRAME, 1.15), lm: 10, bevel: 0.006, skip: "" }); for (const s of [-1, 1]) for (const q of [-1, 1]) k.box("oak", s * (W / 2 - 0.05), 0, q * (D / 2 - 0.05), 0.06, 0.1, 0.06, { tint: FRAME, lm: 2, skip: "tb" }); for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) { const x = -W / 2 + 0.04 + (i + 0.5) * ((W - 0.08) / 5), y = 0.15 + j * 0.166; k.box("oak", x, y, D / 2 + 0.004, 0.205, 0.148, 0.014, { tint: mul(OAK, 0.92 + ((i * 3 + j) % 4) * 0.05), lm: 5, bevel: 0.003, skip: "n" }); 
    const n=(5-j)*5+i;
    k.box("brass",x,y+.07,D/2+.014,.119,.052,.006,{tint:BRASS,lm:3,skip:"n"});
    const group=["A – B","C – D","E – G","H – K","L – M","N – P","Q – S","T – U","V – W","X – Z"][n%10];
    const section=["AUTHORS","TITLES","SUBJECTS"][Math.floor(n/10)];
    k.rect("pic",[x-.052,y+.076,D/2+.0176],[.104,0,0],[0,.04,0],{lm:4,pic:R.pic(.104,.04,(g,w,h)=>{
      g.fillStyle="#eadaba";g.fillRect(0,0,w,h);g.fillStyle="#231c16";g.textAlign="center";
      fit(g,section,w*.5,h*.34,w*.86,h*.28,SERIF);
      fit(g,group,w*.5,h*.85,w*.86,h*.43,SERIF,"bold");
    },1200)});
    k.tube("brass",[[x-.037,y+.043,.231],[x-.03,y+.033,.259],[x+.03,y+.033,.259],[x+.037,y+.043,.231]],.006,5,{tint:BRASS,lm:2});
  } pot(k, -0.38, 0, 0.09, 0.14, CREAM, { y: H + 0.03, saucer: false }); trailing(k, -0.38, H + 0.15, 0.03, 0.5, 9, { out: P / 2, vines: 2 }); for (let q = 0; q < 3; q++) flat(R, q * 4 + 1, 0.25, H + 0.03 + q * 0.034, 0, 0.1 * q, 0.2, 0.27, 0.032); }
