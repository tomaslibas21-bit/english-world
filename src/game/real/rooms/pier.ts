// The Pier, Maple Harbor. Dinner on the wharf.
import type { Spot } from "@/game/real/folk";
import { rng, type Kit, type V3 } from "@/game/real/kit";
import { caneChair, rattanChair, drumTable, basket, cafeTable, glass, IRON, BRASS, plate, posy, shelf, stool, WHITE } from "@/game/real/rooms/furniture";
import { heap } from "@/game/real/rooms/food";
import { SERIF, inner, painted, plaque, slate } from "@/game/real/rooms/letters";
import { payment } from "../maple/r1-payment";
import { cutlery, wineglass } from "../maple/r1-table";
import { candle, eaten, grill, hanging, hood, ice, jug, longneck, pan, stack, stockpot } from "@/game/real/rooms/eat";
import { label as cell, labels } from "@/game/real/rooms/goods";
import { oyster, prawns, rawFish } from "@/game/real/rooms/marisco";
import { entrance, floor, wall } from "@/game/real/rooms/parts";
import { hex, mul, type Hole, type RGB, type RoomSet, type RoomSpec, type Side } from "@/game/real/rooms/set";
import { cardReader, clipboard, codeStand, cloth, crates as sodas, extinguisher, receipts, register, rubberMat, sandMat } from "@/game/real/rooms/details";
import { hooks, radio } from "@/game/real/rooms/house";
import { board, soft, turned } from "@/game/real/rooms/shapes";
import { HARBOR as C, milkPendant, sash } from "../maple/in-parts";
import { asters, hydrangeas } from "../maple/in-garden";
import { lobster, cod, haddock, oystersOnIce } from "../maple/in-fish";
import { barTools, spices, afterDinner, dateCards, dockLight, float, hawser, mountFish, prep, soup, trap } from "../maple/r-the-pier";

const LIME = C.chalk, NAVY = hex("#254562"), OAK = C.walnut, ROPE = hex("#cdb283"), RED = C.madder, LINEN = hex("#e9e1d0"), BLUE = hex("#8fa4a7");
const EAVE = 3.3, RIDGE = 6.0, RX = 4.2;
const catchOfDay = slate("Tonight’s specials", ["Cold beet soup|$8", "Hot potatoes|$5", "Clam chowder|$11", "Grilled haddock|$24", "Lobster roll|$29"],{bg:"#182327",accent:"#ecc48a"});

// The west view includes a cormorant on a near piling. Keep the whole neck at the same depth.
export const pier: RoomSpec = {
  id: "the-pier", face: "s", stands: { sam: [0.66, -2.3], emma: [0.66, -2.3] }, chairs: { sam: [0, -2.53, Math.PI + 0.05, 0.485], emma: [0, -2.53, Math.PI + 0.05, 0.485] }, h: 6.15, day: 3.2, exposure: 4.0, outside: 1.15, polish: .85, deep: 0.15, views: { front: 16, back: 25, left: 6.6, right: 30 }, sea: { back: 0.5, left: 0.5, right: 0.5 },
  *build(R) {
    const { k } = R;
    // Wide windows on three sides. Keep the west counter just above its sill.
    yield; const windows = (starts:number[],w:number,y=.95) => starts.map(x=>({x,y,w,h:2.84-y}));
    yield; const back = windows([.9,6.55,12.2],4.9,.86), left = windows([.7,5.05,9.4],3.9);
    yield; const right = [...windows([.7],2.5),...windows([10],3.3)], front = windows([.9,11.405],5.695);
    yield; const inn = entrance(R, {frame:OAK,leaf:NAVY,h:2.6,mat:null});
    yield; const L = { mat:"beadboard", tint:hex("#e2e2d7"), top:EAVE, skirt:{h:.14,tint:C.putty}, crown:null, lm:13 };
    yield; for(const [side,bays] of [["back",back],["left",left],["right",right],["front",front]] as [Side,Hole[]][]) {
      wall(R,side,side==="front"?[inn,...bays]:bays,L);
      for(const q of bays) sash(R,side,q,{lights:2,pairs:side==="front"?3:q.w<3?1:2,sill:side==="left"?.06:.11});
    }
    yield; floor(R,"floorboards",{tint:hex("#818b93"),rot:true});
    yield; yield* roof(R);
    yield; yield* kitchen(R); yield; yield* bar(R);
    // ---- the tables the game knows, round, and their chairs
    yield; const T: [number, number][] = [[-5, -3.5], [0, -3.5], [5, -3.5], [-5, 1], [5, 1]], Y = 0.77;
    yield; for (const [i, [x, z]] of T.entries()) { const m = i % 2 === 0; cafeTable(k, x, z, 0.74, { top: "oak", tint: m ? hex("#805339") : C.oak, h: Y, edge: m ? undefined : "brass", edgeTint: BRASS, iron: C.iron }); const c = [BLUE, NAVY, LINEN, RED, BLUE][i]; caneChair(k, x, z - 0.97, 0.04, { seat: 0.485, pad: c, wood: OAK }); k.with(i === 1 ? { part: "seat-0" } : {}, () => caneChair(k, x, z + 0.97, Math.PI + 0.05, { seat: 0.485, pad: c, wood: OAK })); milkPendant(R, x, 2.08, z, i === 1 ? 1.05 : 0.95, 9, roofAt(x, z)-.036); }
    // ---- what it has more: a ledge with stools along the water, a long table, two deep chairs, a small table by the window
    yield; k.box("oak", -8.64, 1.0, -0.1, 0.52, 0.05, 11.3, { tint: OAK, lm: 14, bevel: 0.012, skip: "w" }); for (let i = 0; i < 6; i++) { const z = -5.5 + i * 2.16; turned(k,"oak",[-9,.62,z],[-8.46,1.005,z],[[.02,0],[.02,1],[0,1]],8,{tint:OAK,lm:3}); } for (const [i, z] of [-4.75, -3.95, -1.0, 0.0, 3.2, 4.0].entries()) stool(k, -8.12, z, 0.7, OAK, { seat: "linen", seatTint: i % 2 ? NAVY : LINEN, r: 0.175 }); R.solids.push([-9, -5.8, -8.35, 5.6], ...[-4.75, -3.95, -1.0, 0.0, 3.2, 4.0].map((z) => [-8.32, z - 0.2, -7.92, z + 0.2]));
    yield; { cafeTable(k, 0, 0.55, 0.5, { top: "oak", tint: hex("#805339"), h: Y, iron: C.iron }); for (const s of [-1, 1]) caneChair(k, s * 0.8, 0.55, -s * Math.PI / 2 + 0.05, { seat: 0.485, pad: LINEN, wood: OAK }); R.solids.push([-1.02, 0.1, 1.02, 1.0]); }
    yield; longTable(R); { const [x, z] = [6.45, 4.35]; cafeTable(k, x, z, 0.45, { top: "oak", tint: C.oak, h: Y, edge: "brass", edgeTint: BRASS, iron: C.iron }); for (const s of [-1, 1]) { caneChair(k, x + s * 0.88, z, -s * Math.PI / 2, { seat: 0.485, pad: NAVY, wood: OAK }); } R.solids.push([5.3, 4.05, 7.6, 4.68]); milkPendant(R, x, 2.12, z, 0.8, 9, roofAt(x, z)-.036); }
    yield; rattanChair(k, 7.95, -5.15, -0.85, { linen: LINEN, pillow: NAVY, rods: OAK }); yield; rattanChair(k, 6.75, -6.1, 0.35, { linen: LINEN, pillow: RED, rods: OAK }); yield; drumTable(k, 7.55, -6.05, 0.3, 0.42, { mat: "oak", tint: hex("#805339") }); R.solids.push([6.3, -6.95, 8.95, -4.75]); yield; posy(k, 7.6, 0.42, -6.12, BLUE, RED, 5, 1.2); yield; longneck(k, 7.42, 0.42, -5.95, hex("#2c5a3a"), LINEN);
    yield; laid(k, Y, R);
    // ---- the gear at the door
    yield; sandMat(k, 0, 6.35, 1.9, 0.75, hex("#8f7448")); yield; rubberMat(k, 7.5, -0.9, 0.62, 3.0); yield; rubberMat(k, 0, 3.05, 4.4, 0.5); yield; sodas(k, 8.72, 1.95, 0.05, hex("#1f5f86"), 2, { full: true, glass: [0.3, 0.16, 0.03] }); R.solids.push([8.4, 1.7, 9, 2.3]); yield; esky(k, 8.55, 3.7, -Math.PI / 2 + 0.06); R.solids.push([8.25, 3.3, 8.9, 4.1]); yield; coil(k, -3.45, 2.95, 3); yield; coil(k, 8.45, -3.05, 5); R.solids.push([8.2, -3.3, 8.75, -2.8]);
    yield; for (const [x, z, a] of [[-5.29, 1.295, 0.4], [5.32, -3.22, -0.6], [-4.55, -3.35, 0.9], [-5.884, 4.66, 0.2], [6.3, 4.22, 1.2]]) sauces(k, x, Y, z, a); yield; codeStand(R, -5.36, Y, -3.62, 0.4, "Menu", { bg: "#eef4f0" }); yield; codeStand(R, 5.34, Y, 1.24, 0.5, "Menu", { bg: "#eef4f0" }); 
    yield; R.wall("back", () => {
      float(k,6.17,2.52,RED); extinguisher(R,11.82,{y:.5});
      float(k,17.55,2.46,C.fir,C.cream,.65); float(k,.45,2.32,C.navy,RED);
    });
    yield; R.wall("right", () => { hooks(k,3.54,1.58,2,{apron:NAVY}); });
    yield; R.wall("front",()=>{ buoy(k,.432,1.86); mountFish(k,9,2.937); });
    yield; k.at(3.1,0,2.49,Math.PI,()=>hawser(k,0,2.49,0));
    yield; for(const [x,z] of [[-2.75,-1.2],[2.75,-1.2],[-3.1,2.6],[3.1,2.6]]) {
      const h=roofAt(x,z);
      k.box("oak",x,0,z,.221,h,.221,{tint:hex("#e3e7e6"),lm:11,rot:true,off:[x,z],bevel:.008,skip:"tb"});
      k.box("oak",x,0,z,.242,.34,.242,{tint:hex("#877d6d"),lm:6,bevel:.009,rot:true});
      k.box("oak",x,.34,z,.26,.081,.26,{tint:C.putty,lm:7,bevel:.006,skip:""});
      const s=Math.sign(x);
      board(k,"oak",[[x,3.31,z],[x+s*.78,roofAt(x+s*.78,z)-.06,z]],[0,0,1],.136,.16,{tint:C.chalk,lm:7,rot:true});
      R.solids.push([x-.13,z-.13,x+.13,z+.13]);
    }
    yield; hawser(k,-2.75,2.39,-1.09);
    // The tops of the old timber pilings are just visible above the sills.
    yield; for(const [x,z,h] of [[-6.57,-8.4,1.28],[-5.98,-8.4,1.19],[-3.79,-8.55,1.34],[-3.4,-8.55,1.29],[3.58,-8.53,1.24],[6.71,-8.65,1.21]]) {
      k.lathe("oak",x,0,z,[[.146,0],[.143,h-.04],[.14,h],[0,h]],13,{tint:hex("#857c68"),lm:6,rot:true,off:[x,h]});
      k.lathe("steel",x,h-.166,z,[[.144,0],[.148,.003],[.148,.064],[.143,.067]],13,{tint:IRON,lm:5});
    }
    yield; trap(k,8,0,5.5,.04); yield; trap(k,8,.305,5.5,.04);
    yield; hydrangeas(k,-8.35,0,6.3,2.18);
    yield; R.solids.push([-8.7,5.95,-8,6.7]);
    yield; for(const s of [-1,1]) asters(k,s*1.95,0,6.55,1.63,s+8);
    yield; R.solids.push([1.7,6.3,2.2,6.8],[-2.2,6.3,-1.7,6.8]);
    // The slate has a timber back on either side of the hinge.
    yield; const slatePic=R.pic(.72,1.04,catchOfDay,590);
    yield; for(const s of [-1,1]) k.at(3.55,0,4.75,s>0?0:Math.PI,()=>{
      const P=(u:number,v:number,o=0):V3=>[u,.09+v*.985,.215-v*.17+o];
      for(const e of [-1,1]) board(k,"oak",[[e*.397,0,.231],P(e*.397,1.17)],[1,0,0],.048,.038,{tint:OAK,lm:8});
      for(const v of [.02,1.1]) board(k,"oak",[P(-.375,v),P(.375,v)],[0,.985,-.17],.055,.035,{tint:OAK,lm:8});
      board(k,"oak",[P(0,.041,-.005),P(0,1.079,-.005)],[1,0,0],.756,.02,{tint:OAK,lm:6});
      k.grid("pic",[[P(-.375,.046,.006),P(.375,.046,.006)],[P(-.375,1.073,.006),P(.375,1.073,.006)]],{pic:slatePic,lm:12});
    });
  },
  people: folk(),
};

/** Malt vinegar, salt and a napkin holder, as on every table here. */
function sauces(k: Kit, x: number, y: number, z: number, rot: number) { k.at(x, y, z, rot, () => { k.lathe("gloss", 0, 0, 0, [[0.018, 0], [0.021, 0.01], [0.021, 0.085], [0.0085, 0.115], [0.0085, 0.135]], 11, { tint: hex("#7b3920"), lm: 2 }); k.lathe("lacquer", 0, 0.135, 0, [[0.011, 0], [0.01, 0.02], [0, 0.021]], 9, { tint: C.iron, lm: 1 }); k.lathe("gloss", 0.055, 0, 0.012, [[0.014, 0], [0.018, 0.05], [0.012, 0.062]], 10, { tint: [0.9, 0.9, 0.88], lm: 1 }); k.lathe("chrome", 0.055, 0.06, 0.012, [[0.013, 0], [0.011, 0.012], [0, 0.015]], 10, { lm: 0.6 }); k.box("oak", -0.075, 0, 0, 0.012, 0.1, 0.11, { tint: OAK, lm: 2, bevel: 0.003 }); k.box("oak", -0.045, 0, 0, 0.012, 0.1, 0.11, { tint: OAK, lm: 2, bevel: 0.003 }); k.box("paper", -0.06, 0.004, 0, 0.018, 0.125, 0.1, { tint: WHITE, lm: 2 }); }); }
/** A coil of mooring rope on the floor. */
function coil(k: Kit, x: number, z: number, seed: number) { const q = rng(seed), P: V3[] = []; for (let i = 0; i <= 96; i++) { const a = (i / 16) * Math.PI * 2, l = Math.floor(i / 32), r = 0.19 - (i % 32) * 0.0022 + q() * 0.006; P.push([x + Math.cos(a) * r, 0.02 + l * 0.032 + ((i % 32) / 32) * 0.006, z + Math.sin(a) * r]); } P.push([x + 0.3, 0.022, z + 0.16], [x + 0.42, 0.018, z + 0.1]); k.tube("weave", P, 0.0165, 6, { tint: mul(ROPE, 0.9), lm: 3, rot: true }); }
/** A lifebuoy on its hook. */
function buoy(k: Kit, x: number, y: number) { const c = (a: number, r: number): V3 => [x + Math.cos(a) * r, y + Math.sin(a) * r, 0.075]; for (let q = 0; q < 4; q++) for (const [a, b, t] of [[0, 0.6, hex("#efe9da")], [0.6, 1, hex("#c4422a")]] as [number, number, RGB][]) k.tube("lacquer", Array.from({ length: 6 }, (_, i) => c((q + a + ((b - a) * i) / 5) * (Math.PI / 2), 0.26)), 0.057, 12, { tint: t, lm: 5 }); k.tube("weave", Array.from({ length: 33 }, (_, i): V3 => { const a = (i / 32) * Math.PI * 2; return c(a, 0.325 + 0.022 * Math.abs(Math.sin(a * 2))); }), 0.007, 5, { tint: ROPE, lm: 1 }); k.box("oak", x, y + 0.23, 0.02, 0.05, 0.05, 0.12, { tint: OAK, lm: 1, skip: "n" }); }
/** A bottle one looks into: clear glass, what is left in it up to its own line, a label, its stopper. `kind`: 0 high shoulders, 1 low and broad, 2 sloping, 3 slim; `full`: 0 to 1. */
const SPIRITS: { r: number; h: number; p: [number, number][]; neck: number; tag: [number, number] }[] = [
  { r: 0.037, h: 0.3, p: [[0, 0.006], [0.9, 0], [1, 0.02], [1, 0.6], [0.93, 0.66], [0.6, 0.715], [0.4, 0.75], [0.37, 0.95], [0.44, 0.955], [0.44, 0.985]], neck: 0.985, tag: [0.16, 0.5] },
  { r: 0.047, h: 0.215, p: [[0, 0.01], [0.92, 0], [1, 0.03], [1, 0.56], [0.9, 0.64], [0.42, 0.7], [0.3, 0.74], [0.29, 0.93], [0.36, 0.935], [0.36, 0.98]], neck: 0.98, tag: [0.14, 0.46] },
  { r: 0.041, h: 0.265, p: [[0, 0.008], [0.92, 0], [1, 0.025], [1, 0.45], [0.94, 0.53], [0.74, 0.64], [0.5, 0.75], [0.36, 0.84], [0.33, 0.95], [0.4, 0.955], [0.4, 0.985]], neck: 0.985, tag: [0.1, 0.4] },
  { r: 0.031, h: 0.325, p: [[0, 0.006], [0.9, 0], [1, 0.018], [1, 0.64], [0.82, 0.71], [0.47, 0.76], [0.42, 0.8], [0.4, 0.95], [0.5, 0.955], [0.5, 0.985]], neck: 0.985, tag: [0.24, 0.52] },
];
function spirit(k: Kit, kind: number, i: number, x: number, y: number, z: number, full: number, inside: RGB, cap: RGB, turn = 0) {
  const S = SPIRITS[kind], { r, h, p } = S, top = Math.max(0.12, full * 0.74), at = (v: number) => { for (let j = 1; j < p.length; j++) if (v <= p[j][1] && p[j][1] > p[j - 1][1]) return p[j - 1][0] + ((p[j][0] - p[j - 1][0]) * (v - p[j - 1][1])) / (p[j][1] - p[j - 1][1]); return 0.3; }, R1 = (v: number) => Math.max(0.2, at(v) - 0.07) * r;
  const wet = p.slice(2).filter(([, v]) => v < top - 0.01).map(([, v]): [number, number] => [R1(v), v * h]); k.lathe("gloss", x, y, z, [[0, 0.02 * h], [R1(0.03), 0.02 * h], ...wet, [R1(top), top * h], [R1(top) * 0.86, top * h + 0.0008], [0, top * h + 0.001]], 16, { tint: inside, lm: 5 });
  k.lathe("pane-vessel", x, y, z, p.map(([a, v]): [number, number] => [a * r, v * h]), 18, { tint: kind === 0 ? [0.05, 0.13, 0.06] : kind === 2 ? [0.20, 0.08, 0.025] : [0.42, 0.50, 0.48], lm: 2, noCast: true }); const c = p[p.length - 1][0] * r; k.lathe(cap === OAK ? "oak" : "lacquer", x, y + S.neck * h, z, kind === 1 ? [[c * 0.8, 0], [c * 1.25, 0.004], [c * 1.25, 0.02], [c * 1.05, 0.024], [0, 0.025]] : [[c, -0.018], [c * 1.04, 0], [c * 1.02, 0.01], [0, 0.0112]], 12, { tint: cap, lm: 4 });
  k.grid("goods-gloss", S.tag.map((v) => Array.from({ length: 15 }, (_, j): V3 => { const a = turn - (j / 14) * Math.PI * 1.25; return [x + Math.cos(a) * r * 1.014, y + h * v, z + Math.sin(a) * r * 1.014]; })), { pic: cell(i, 0, 0.05, 1, 0.95), lm: 6 });
}
/** An ice chest, its lid ajar, bottle necks in the ice. */
function esky(k: Kit, x: number, z: number, rot: number) { k.at(x, 0, z, rot, () => { k.box("lacquer", 0, 0, 0, 0.72, 0.38, 0.42, { tint: hex("#d8dfdc"), lm: 9, bevel: 0.03 }); k.box("lacquer", 0, 0, 0, 0.73, 0.2, 0.43, { tint: NAVY, lm: 8, bevel: 0.03 }); k.box("lacquer", 0, 0.372, 0, 0.66, 0.012, 0.36, { tint: [0.8, 0.83, 0.84], lm: 5 }); ice(k, 0, 0.385, 0, 0.6, 0.3, 0, 9); for (const [a, b] of [[-0.2, 0.05], [-0.08, -0.06], [0.07, 0.07], [0.2, -0.03]]) k.lathe("gloss", a, 0.37, b, [[0.026, 0], [0.026, 0.03], [0.012, 0.09], [0.013, 0.12], [0, 0.121]], 10, { tint: a > 0 ? hex("#2c5a3a") : hex("#4a240c"), lm: 1 }); board(k,"lacquer",[[0,.377,-.214],[0,.78,-.31]],[1,0,0],.72,.035,{tint:hex("#d8dfdc"),lm:6}); }); }
/** Grey boards on the old hip roof, with white rafters and collar ties. */
const roofAt = (x: number, z: number) => RIDGE - (RIDGE-EAVE)*Math.max(Math.abs(z)/7,(Math.abs(x)-RX)/(9-RX));
function* roof(R: RoomSet): Generator<void, void> {
  const {k,w,d}=R,hw=w/2,hd=d/2;
  yield; k.rect("hood",[-hw-.5,R.h+.1,-hd-.5],[w+1,0,0],[0,0,d+1],{tint:[.3,.3,.3],lm:.05});
  yield; const plank = {tint:hex("#778997"),lm:8};
  yield; const paint = {tint:hex("#e3e7e6"),lm:8};
  yield; const rafter = (x:number,z:number,X:number,Z:number,b=.122) => {
    board(k,"oak",[[x,roofAt(x,z)-.069,z],[X,roofAt(X,Z)-.069,Z]],[z-Z,0,X-x],b,.15,{...paint,rot:true,off:[x,z]});
  };
  yield; for (const s of [-1,1]) {
    const bottom:V3=[-hw*s,EAVE,hd*s],top:V3=[-RX*s,RIDGE,0];
    k.grid("boards",[[bottom,[hw*s,EAVE,hd*s]],[top,[RX*s,RIDGE,0]]],{...plank,flip:true});
    k.grid("boards",[[[hw*s,EAVE,hd*s],[hw*s,EAVE,-hd*s]],[[RX*s,RIDGE,0],[RX*s,RIDGE,0]]],{...plank,flip:true});
    for(let i=-9;i<=9;i++){
      const x=i*.89,X=Math.max(-RX,Math.min(x,RX));
      rafter(x,s*hd,x,s*hd*Math.abs((x-X)/(hw-RX)));
    }
    for(let j=-6;j<=6;j++) rafter(hw*s,j,s*(RX+Math.abs(j)*(hw-RX)/hd),j);
    for(const a of [-1,1]) rafter(hw*s,hd*a,RX*s,0,.196);
    k.box("oak",0,3.124,s*(hd-.09),w,.19,.18,{...paint,bevel:.007,skip:""});
    k.box("oak",s*(hw-.09),3.124,0,.18,.19,d-.36,{...paint,bevel:.007,skip:"",rot:true});
  }
  yield; k.box("oak",0,RIDGE-.206,0,2*RX+.15,.205,.168,{...paint,bevel:.008,skip:""});
  yield; for(const z of [-1.2,2.6]) k.box("oak",0,3.101,z,w-.3,.208,.204,{...paint,bevel:.007,skip:""});
  // strings of small bulbs from beam to beam
  yield; for (const [x, s] of [[-6.6, 1], [-1.6, 2], [1.6, 3], [6.6, 4]]) { const P = [[-hd + 0.12, EAVE - 0.17], [-1.2, EAVE - 0.19], [2.6, EAVE - 0.19], [hd - 0.12, EAVE - 0.14]]; for (let i = 0; i < 3; i++) { const [z0, y0] = P[i], [z1, y1] = P[i + 1], n = Math.round((z1 - z0) / 0.55), at = (t: number): V3 => [x + Math.sin(t * 3 + s) * 0.02, y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * 0.22, z0 + (z1 - z0) * t]; k.tube("rubber", Array.from({ length: 11 }, (_, j) => at(j / 10)), 0.004, 4, { tint: [0.05, 0.05, 0.05], lm: 0.6 }); for (let j = 1; j < n; j++) { const c = at(j / n); k.lathe("rubber", c[0], c[1] - 0.035, c[2], [[.011,0],[.011,.035],[0,.035]], 7, { tint: [0.05, 0.05, 0.05], lm: 0.5 }); soft(k, "glow", c[0], c[1] - 0.085, c[2], 0.034, 0.045, 0.034, { tint: [0.95, 0.52, 0.20], lm: 0.3, e: 1, seg: 9, rows: 6, noCast: true }); } R.lamp([x, (y0 + y1) / 2 - 0.34, (z0 + z1) / 2], 2); } }
}
/** The kitchen along the right wall. */
function* kitchen(R: RoomSet): Generator<void, void> {
  R.wall("right", (k) => { // (x here = z + 7)
    const a = 3.84, b = 9.6, T = 1.0; k.rect("paintedBrick", [a, 0.9, 0.012], [b - a, 0, 0], [0, EAVE - 1.0, 0], { tint: C.putty, lm: 16 }); for (const x of [a, b]) k.box("oak", x, 0, 0.03, 0.12, EAVE - 0.08, 0.1, { tint: OAK, lm: 6, bevel: 0.008, skip: "bn", rot: true }); k.rect("plaster", [a, 0, 0.008], [b - a, 0, 0], [0, 0.9, 0], { tint: LIME, lm: 6 });
    // the counter (4.4 to 8), a long one of steel and wood
    k.box("brushed", 6.2, 0.1, 0.49, 3.56, T - 0.15, 0.74, { tint: [0.8, 0.81, 0.82], lm: 7, skip: "bn", bevel: 0.006 }); k.box("rubber", 6.2, 0, 0.47, 3.4, 0.1, 0.62, { tint: [0.03, 0.03, 0.03], lm: 3 }); k.box("brushed", 6.2, T - 0.05, 0.49, 3.62, 0.05, 0.82, { tint: [0.86, 0.87, 0.88], lm: 14, bevel: 0.006, skip: "" }); for (let i = 0; i < 4; i++) { const x = 4.87 + i * 0.89; k.box("brushed", x, 0.16, 0.863, 0.83, T - 0.27, 0.014, { tint: [0.74, 0.75, 0.76], lm: 6, bevel: 0.004, skip: "n" }); k.tube("chrome", [[x-.29,T-.17,.863],[x-.29,T-.17,.9],[x+.29,T-.17,.9],[x+.29,T-.17,.863]],.009,7, { tint: [0.9, 0.9, 0.9], lm: 1 });
    }
    // the charcoal and the pots, under the hood
    grill(k, 5.85, T, 0.47, 0.82, 0.56, (p, q, c) => R.lamp(p, q, c)); fish2(k, 5.72, T + 0.122, 0.42, 0.25); fish2(k, 5.98, T + 0.122, 0.5, 0.15); prawns(k, 6.14, T + 0.12, 0.62, 0.05, 5, 3, hex("#d9704a"), 0.004); k.box("lacquer", 4.93, T, 0.47, 0.78, 0.018, 0.56, { tint: [0.035, 0.035, 0.038], lm: 7, bevel: 0.004 }); for (const [x, z] of [[4.75, 0.35], [5.12, 0.35], [4.75, 0.62], [5.12, 0.62]]) { k.lathe("steel", x, T + 0.018, z, [[0.05, 0], [0.05, 0.01], [0, 0.012]], 12, { tint: IRON, lm: 1 }); k.lathe("glow", x, T + 0.026, z, [[0.052, 0], [0.062, 0.008]], 14, { tint: [0.25, 0.7, 2.6], lm: 0.3, noCast: true }); } stockpot(k, 4.76, T + 0.036, 0.36, 0.13, 0.2, { mat: "brushed", tint: [0.82, 0.83, 0.84], fill: hex("#efe0c0"), rot: 0.4 }); stockpot(k, 5.12, T + 0.036, 0.36, 0.11, 0.14, { tint: [0.86, 0.42, 0.22], lid: true, rot: 1 }); pan(k, 4.93, T + 0.036, 0.64, 0.13, 2.0, { tint: [0.1, 0.1, 0.1], fill: hex("#d9a35a") }); hood(k, 5.42, 1.98, 2.1, 0.86, EAVE + .18, { mat: "brushed", tint: hex("#a6afb4"), rim: C.walnut });
    prep(R,T);
    // shelves, a rail with ladles, the sign
    for (const [y, s] of [[1.62, 1], [2.05, 2]]) { shelf(k, 7.95, y, 2.7, 0.24, OAK, { iron: BRASS }); if (s === 1) { stack(k, 6.85, y, 0.13, 0.1, 8, WHITE); stack(k, 7.12, y, 0.13, 0.11, 6, BLUE); for (let i = 0; i < 5; i++) glass(k, 7.36 + i * 0.085, y, 0.12, 0.034, 0.12); const B = labels("bottle", 0, 3); for (let i = 0; i < 6; i++) spirit(k, [1, 0, 3, 2, 1, 3][i], B[(i * 2 + 1) % 3], 7.93 + i * 0.098, y, 0.12, [0.85, 0.62, 0.4, 0.93, 0.5, 0.74][i], [hex("#c98a1f"), hex("#5b1420"), hex("#e8dfb8"), hex("#a5481f"), hex("#dfe7e2"), hex("#c9a13b")][i], [BRASS, RED, WHITE, OAK, NAVY, BRASS][i], i * 1.3); basket(k, 8.75, y, 0.13, 0.1, 0.1); heap(k, 8.75, y + 0.03, 0.13, 0.05, "onion", { seed: 2, layers: 1 }); } else { for (let i = 0; i < 3; i++) stack(k, 6.9 + i * 0.34, y, 0.13, 0.13 - i * 0.015, 3 + i, [hex("#9a6a42"), WHITE, NAVY][i]); spices(R,7.88,y); } }
    hanging(k, 4.55, 6.35, 1.86, 0.834, 6, { up: 0.14 });
    k.box("oak", 7.95, 2.55, 0.03, 1.5, 0.38, 0.035, { tint: hex("#bc956e"), lm: 10, bevel: 0.008, skip: "n" }); k.rect("pic-lit", [7.3, 2.58, 0.0485], [1.3, 0, 0], [0, 0.32, 0], { pic: inner(R.pic(1.3, 0.32, painted("Kitchen", "#142437", SERIF, "700"), 380)), lm: 0.5, noCast: true, tint: [0.10, 0.12, 0.12] }); for (const x of [7.0, 8.9]) { k.tube("brass", [[x, 2.85, 0.02], [x, 2.92, 0.14], [x, 2.86, 0.3]], 0.008, 7, { tint: BRASS, lm: 1 }); k.lathe("brass", x, 2.76, 0.3, [[.035,.059],[.092,.005],[0.1, 0], [0.103, 0.01], [0.04, 0.09], [0, 0.1]], 18, { tint: BRASS, lm: 3 }); k.lathe("glow", x, 2.772, 0.3, [[0.065, 0], [0.001, 0.004]], 12, { tint: [6, 4.4, 2.5], lm: 0.4, flip: true, noCast: true }); R.lamp([x, 2.72, 0.32], 12); } R.lamp([5.42, 1.9, 0.5], 9);
  });
}
/** A small fish on the charcoal. */
function fish2(k: Kit, x: number, y: number, z: number, rot: number) { rawFish(k, x, y, z, rot + Math.PI / 2, 0.3, hex("#a8532a"), hex("#d99a5a")); }
/** The counter by the way in: the catch on ice towards the door, glasses and bottles towards the room. (x -2.5 to 2.5, z 3.35 to 4.25) */
function* bar(R: RoomSet): Generator<void, void> {
  const k = R.k, z = 3.8, T = 1.02, W = 5, D = 0.9, F = z + D / 2; k.box("beadboard", 0, 0.1, z, W - 0.06, T - 0.16, D - 0.08, { tint: NAVY, lm: 14 }); k.box("rubber", 0, 0, z, W - 0.16, 0.1, D - 0.18, { tint: [0.03, 0.03, 0.03], lm: 3 }); for (const s of [-1, 1]) k.box("oak", s * (W / 2 - 0.04), 0, z, 0.1, T - 0.05, D, { tint: OAK, lm: 7, bevel: 0.01, rot: true });
  yield; k.box("oak", 0, T - 0.06, z, W + 0.06, 0.06, D + 0.06, { tint: hex("#7e5b40"), lm: 18, bevel: 0.012, skip: "" });
  yield; for(const s of [-1,1]) for(const y of [.098,.882]) k.box("oak",0,y,z+s*.425,4.817,.077,.034,{tint:NAVY,lm:9,bevel:.005,skip:""});
  // The inside of the tray rises away from the door.
  yield; const x0 = -2.25, x1 = 0.95, c = (x0 + x1) / 2, w = x1 - x0; for (const [X, Z, a, b] of [[c, F - 0.03, w, 0.04], [c, z - 0.06, w, 0.04], [x0 + .02,z + .18,.04,.446], [x1 - .02,z + .18,.04,.446]]) k.box("brushed", X, T, Z, a, 0.09, b, { tint: [0.72, 0.735, 0.74], lm: 7, bevel: 0.006 });
  yield; k.box("brushed",c,T,z+.18,w-.078,.073,.444,{tint:WHITE,lm:5});
  yield; ice(k, c, T + 0.108, z + 0.18, w - 0.08, 0.44, 0.022, 4);
  yield; const Y = (Z:number) => T+.121 - (Z-z+.04)*.05;
  // Three rows with the heads turned towards the lobster.
  yield; for(const i of [0,1,2]) {
    const Z=3.832+i*.141;
    haddock(k,-1.796+i*.036,Y(Z)+.013,Z,Math.PI-.09+i*.049,.59+i*.015);
    cod(k,-1.122+i*.034,Y(Z)+.016,Z,Math.PI-.12+i*.048,.633-i*.017);
  }
  yield; k.with({lift:[.46,.63,.52]},()=>lobster(k,-.246,Y(3.87)+.008,3.869,-.056,.964,true));
  yield; k.with({lift:[.69,.9,.71]},()=>lobster(k,-.327,Y(4.077)+.007,4.077,3.18,.961,true));
  yield; for(let i=0;i<20;i++) {
    const Z=3.823+Math.floor(i/5)*.11;
    oyster(k,.208+(i%5)*.146+(Math.floor(i/5)%2)*.028,Y(Z)+.003,Z,i*.7,1.31,i+1);
  }
  yield; for(const [i,t] of ["Haddock","Cod","Lobster","Oysters"].entries()) {
    const X=[-1.669,-1.008,-.281,.492][i];
    k.box("lacquer",X,T+.09,F-.03,.251,.094,.014,{tint:C.putty,lm:5,bevel:.003,skip:"b"});
    k.rect("pic",[X-.123,T+.092,F-.022],[.246,0,0],[0,.09,0],{pic:R.pic(.246,.09,plaque(t,"#f1e7d2","#182030",{font:SERIF,border:"#74533e",size:.65}),1120),lm:8,noCast:true});
  }
  yield; for(const X of [-1.75,-.6,.55,1.7]) dockLight(R,X,1.98,z+.2,roofAt(X,z+.2));
  // (crushed ice heaped between and against the fish, wet, melting at the edge)
  yield; { const q = rng(77); for (let i = 0; i < 420; i++) { const X = x0 + 0.07 + q() * (w - 0.14), Z = z - 0.025 + q() * 0.42, g = 0.009 + q() * q() * 0.02, e = Math.floor(q() * 3); k.at(X, Y(Z) - 0.012 + q() * 0.012, Z, q() * 6.28, () => k.box("gloss", 0, 0, 0, g * 1.4, g, g * (0.8 + q() * 0.6), { tint: [[0.86, 0.92, 0.95], [0.94, 0.97, 0.98], [0.74, 0.84, 0.89]][e] as RGB, lm: 1.2, bevel: g * 0.22, skip: "b", pc: i % 2 === 1 || g<.0098, noCast: true })); } }
  // Behind the ice, ready to pour. The register faces the server.
  yield; const B=labels("bottle",0,3);
  yield; for(const [i,X] of [1.207,1.369,1.496].entries()) spirit(k,[0,3,2][i],B[i],X,T,3.67+(i%2)*.072,[.83,.56,.64][i],[hex("#25100c"),hex("#c98f2c"),hex("#a55a24")][i],[OAK,BRASS,NAVY][i],i*1.1);
  yield; for(let i=0;i<8;i++) wineglass(k,-2.14+(i%4)*.1,T,3.46+Math.floor(i/4)*.1);
  yield; for(let i=0;i<4;i++) glass(k,-1.62+i*.1,T,3.5,.036,.13);
  yield; jug(k,-.75,T,3.52,hex("#d9c26a"),.6);
  yield; jug(k,.62,T,3.52,hex("#8f1029"),2.2);
  yield; const till=k.pieces.length;
  yield; k.at(2.12,T,3.6,Math.PI,()=>register(R,0,0,0,0,{tint:C.iron,lines:["Table 2","2 × Haddock|48","White wine|9"]}));
  yield; barTools(k,T);
  yield; cardReader(k,1.86,T,3.98,.2);
  yield; payment(R,till,"$57.00");
  yield; receipts(R,2.3,T,4.1,.1);
  yield; cloth(k,1.135,T,4.03,.15,LINEN,{stripe:NAVY});
  yield; clipboard(R,1.478,T,4.057,.18,{title:"Dock deliveries"});
  yield; radio(k,-2.34,T,3.78,Math.PI/2+.2,NAVY);
  // A double-sided board hanging on the tie.
  yield; k.box("oak",0,2.62,-1.2,2.5,.5,.05,{tint:hex("#976f56"),lm:13,bevel:.01,skip:""});
  yield; for(const x of [-1.05,1.05]) k.tube("steel",[[x,3.1,-1.2],[x,3.26,-1.2]],.012,7,{tint:IRON,lm:2});
  yield; for(const s of [-1,1]) k.at(0,0,-1.2,s>0?0:Math.PI,()=>{
    for(const X of [-1.17,1.17]) for(const y of [2.695,3.045]) k.tube("brass",[[X,y,.024],[X,y,.037],[X,y,.039]],t=>.019*(1-.35*t),8,{tint:BRASS,lm:2});
    k.rect("pic-lit",[-1.15,2.64,.0262],[2.3,0,0],[0,.46,0],{pic:inner(R.pic(2.3,.46,painted(s>0?"The Pier":"Maple Harbor","#19212a",SERIF,"italic 700"),410,s>0?"name":"homePort")),lm:.5,noCast:true,tint:[.1,.12,.12]});
  });
}
/** The long table for a family or friends, with benches. */
function longTable(R: RoomSet) { const k = R.k, x = -5.35, z = 4.75, W = 2.5, D = 0.86, Y = 0.77; for (let i = 0; i < 5; i++) k.box("oak", x, Y - 0.045, z - D / 2 + (D / 5) * (i + 0.5), W, 0.045, D / 5 - 0.004, { tint: mul(hex("#805339"), 0.92 + ((i * 3) % 4) * 0.05), lm: 17, bevel: 0.006, skip: "", off: [i * 0.9, i * 0.53] }); for (const s of [-1, 1]) { for (const e of [-1, 1]) turned(k, "oak", [x + s * (W / 2 - 0.2) + s * 0.05, 0, z + e * 0.32], [x + s * (W / 2 - 0.26), Y - 0.045, z + e * 0.1], [[0.032, 0], [0.038, 1]], 9, { tint: OAK, lm: 5 }); k.box("oak", x + s * (W / 2 - 0.26), Y - 0.12, z, 0.08, 0.075, 0.7, { tint: OAK, lm: 5, bevel: 0.006 }); } k.box("oak", x, 0.3, z, W - 0.5, 0.07, 0.05, { tint: OAK, lm: 4, bevel: 0.006, skip: "" }); for (const s of [-1, 1]) k.box("oak", x + s * (W / 2 - 0.23), 0.3, z, 0.05, 0.07, 0.46, { tint: OAK, lm: 3, bevel: 0.006, skip: "" });
  for (const s of [-1, 1]) { const Z = z + s * 0.78; k.box("oak", x, 0.42, Z, W - 0.1, 0.045, 0.34, { tint: hex("#805339"), lm: 13, bevel: 0.01, skip: "" }); for (const e of [-1, 1]) for (const f of [-1, 1]) turned(k, "oak", [x + e * (W / 2 - 0.22), 0, Z + f * 0.14], [x + e * (W / 2 - 0.3), 0.42, Z + f * 0.09], [[0.017, 0], [0.024, 1]], 8, { tint: OAK, lm: 3 }); soft(k, "linen", x, 0.462, Z, W - 0.16, 0.045, 0.32, { tint: s > 0 ? BLUE : LINEN, lm: 10, e: 0.14, ev: 0.5, seg: 28, rows: 5 }); } R.solids.push([x - W / 2, z - 0.98, x + W / 2, z + 0.98]); milkPendant(R, x - 0.62, 2.1, z, 0.85, 9, roofAt(x - 0.62, z)-.036); milkPendant(R, x + 0.62, 2.18, z, 0.85, 9, roofAt(x + 0.62, z)-.036); }
/** What stands on the tables. */
function laid(k: Kit, Y: number, R: RoomSet) { dateCards(R,Y);
  const setting = (x: number, z: number, a: number, r = 0.46, tint: RGB = WHITE) => { const c = Math.sin(a), s = Math.cos(a), start=k.pieces.length;
    plate(k, x + c * r, Y, z + s * r, 0.12, tint, { rim: NAVY });
    if(x===0 && z===-3.5) afterDinner(R,start,z+s*r,a);
    cutlery(R, x + c * r + s * 0.2, Y, z + s * r - c * 0.2, a, LINEN); wineglass(k, x + c * (r - 0.13) + s * 0.17, Y, z + s * (r - 0.13) - c * 0.17); };
  // the date: laid for two, wine, a candle in a glass, flowers low enough to look over
  setting(0, -3.5, 0, 0.46, BLUE); setting(0, -3.5, Math.PI, 0.46, BLUE); candle(k, 0.1, Y, -3.5, hex("#e0b46f"), 1.25); posy(k, -0.13, Y, -3.52, hex("#e6dcc8"), RED, 8, 1.15); wineglass(k, 0.32, Y, -3.62, hex("#e2c36a")); 
  oystersOnIce(k,-5,Y,1,.25);
  eaten(k,-5.02,Y,1.5,WHITE,3); eaten(k,-4.98,Y,.5,WHITE,5);
  longneck(k,-4.62,Y,1.28); longneck(k,-5.4,Y,.74,hex("#2c5a3a")); candle(k,-4.55,Y,1.05);
  soup(k,5.02,Y,-3.06); glass(k,4.72,Y,-3.1,.036,.15,hex("#d9c26a"));
  posy(k,4.85,Y,-3.56,NAVY,hex("#f3ead6"),10,1.3); setting(5,-3.5,Math.PI); candle(k,5.3,Y,-3.72);
  for (const [x, z] of [[-5, -3.5], [5, 1]] as [number, number][]) { const c = x < 0 ? WHITE : BLUE; setting(x, z, 0, 0.46, c); setting(x, z, Math.PI, 0.46, c); posy(k, x + 0.05, Y, z + 0.04, x < 0 ? hex("#e6dcc8") : NAVY, x < 0 ? RED : hex("#f3ead6"), x < 0 ? 12 : 14, 1.35); candle(k, x - 0.16, Y, z - 0.05); }
  posy(k,.072,Y,.356,WHITE,hex("#b5793c"),83,1.21);
  const x=-5.35,z=4.75;
  oystersOnIce(k,x,Y,z);
  soup(k,x+.604,Y,z+.02); soup(k,x-.75,Y,z+.063);
  jug(k,x+.33,Y,z-.113,hex("#8f1029"),.8); jug(k,x-.36,Y,z+.14,hex("#d9c26a"),2.5);
  for(const X of [-.85,0,.85]) for(const e of [-1,1]) {
    plate(k,x+X,Y,z+e*.3,.1,X>0?LINEN:WHITE);
    glass(k,x+X+.17,Y,z+e*.24,.036,.13,e>0?hex("#8f1029"):hex("#d9c26a"));
  }
  soup(k,.24,Y,.55); soup(k,-.24,Y,.55,true); longneck(k,.08,Y,.86);
  glass(k,-.14,Y,.27,.036,.14,hex("#8f1029")); candle(k,0,Y,.5);
  setting(6.45,4.35,Math.PI/2,.26); setting(6.45,4.35,-Math.PI/2,.26);
  candle(k,6.45,Y,4.48); posy(k,6.45,Y,4.2,LINEN,RED,16,1.15);
  for(const [i,Z] of [-4.75,-3.95,3.2,4.0].entries()) {
    soup(k,-8.545,1.05,Z,i===3);
    longneck(k,-8.7,1.05,Z+.22,i%2?hex("#2c5a3a"):hex("#4a240c"));
  }
  for(const Z of [-2.4,1.6]) asters(k,-8.72,1.05,Z,.73,8);
}
/** Who is here: the game's three, and the evening's others. */
function folk(): Spot[] {
  const S = 0.45, g = (who: string, x: number, z: number, rot: number, o: Partial<Spot> = {}): Spot => ({ who, x, z, rot, move: "sit", t: Math.abs(x * 3.1 + z * 1.7), ...o }), P = Math.PI;
  return [
    g("sophie", -5, 1.95, P, { seat: S, busy: { do: "menu" }, wear: { top: "#e9e1d0", bottom: "#5f8f96" } }), g("mark", -5, 0.05, 0, { seat: S, busy: { do: "talk" }, wear: { top: "#2f6f7a", bottom: "#d8c8a8" } }), g("maggie", 5, -2.55, P, { seat: S, busy: { do: "phone" }, wear: { top: "#d98a72", bottom: "#ece0cc" } }),
    g("gael", -8.12, -4.75, -P / 2, { seat: 0.67, busy: { do: "drink", thing: "glass" }, wear: { top: "#e9e1d0", bottom: "#3f6f73" } }), g("lucy", -8.12, -3.95, -P / 2, { seat: 0.67, busy: { do: "eat", at: [-8.545, 1.176, -3.95] }, wear: { top: "#d8694a", bottom: "#efe4d2" } }), g("rene", -8.12, 3.2, -P / 2, { seat: 0.67, busy: { do: "paper" }, wear: { top: "#f3e2b8" } }),
    g("vinnie", -6.2, 3.97, 0, { seat: 0.46, busy: { do: "eat" }, wear: { top: "#d9b45a" } }), g("dot", -5.35, 3.97, 0, { seat: 0.46, busy: { do: "talk" }, wear: { top: "#e9e1d0", bottom: "#2f4656" } }), g("ana", -4.5, 3.97, 0, { seat: 0.46, busy: { do: "round" }, wear: { top: "#a9cfc9" } }), g("luis", -5.75, 5.53, P, { seat: 0.46, busy: { do: "talk" }, wear: { top: "#d8694a", bottom: "#35506e" } }), g("pili", -4.8, 5.53, P, { seat: 0.46, busy: { do: "eat" }, wear: { top: "#f3ead6", bottom: "#2f7f7c" } }),
    g("rosa", 0.8, 0.55, -P / 2, { seat: S, busy: { do: "drink", thing: "glass" }, wear: { top: "#f6f1e8" } }), g("frank", -0.8, 0.55, P / 2, { seat: S, busy: { do: "talk" }, wear: { top: "#a9cfc9" } }),
    g("ines", 6.75, -6.05, 0.35, { seat: 0.4, busy: { do: "read" }, wear: { top: "#e6a08a" } }), g("beto", 1.15, 2.95, 0.15, { move: "shift", busy: { do: "order" }, wear: { top: "#f4f1e8", bottom: "#2b2724" } }), g("surf", 3.2, 5.75, P + 0.5, { move: "shift", busy: { do: "drink", thing: "coconut" }, wear: { top: "#f0a45a", bottom: "#17708a" } }),
  ];
}
