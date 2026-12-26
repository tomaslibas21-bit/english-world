// Harbor Market. The old hall has a long roof light and a lunch counter in the back corner.
import type { Spot } from "@/game/real/folk";
import { rng, type V3 } from "@/game/real/kit";
import { entrance, floor, wall } from "@/game/real/rooms/parts";
import { hex, mul, type RGB, type RoomSet, type RoomSpec } from "@/game/real/rooms/set";
import { exitSign, extinguisher } from "@/game/real/rooms/details";
import { shelf, stool, plate, glass, napkins } from "@/game/real/rooms/furniture";
import { pouch, labels } from "@/game/real/rooms/goods";
import { kettle, oven } from "@/game/real/rooms/machines";
import { HARBOR as C, milkPendant, sash } from "../maple/in-parts";
import { shipPainting, chalkboard } from "../maple/in-art";
import { paperCup, sandwich, bagel, muffin } from "../maple/in-food";
import { label, roofHeight } from "../maple/r-market";
import { curves } from "@/game/real/rooms/curves";
import { lanes, entranceServices } from "../maple/r-market-checkout";
import { aisles } from "../maple/r-market-shelves";
import { farm } from "../maple/r-market-produce";

const EAVE=4.7, RIDGE=6.3, SKY={x0:-7.4,x1:9.2,z0:-5.4,z1:-1.7};
const LIME=C.chalk, STEEL=hex("#e6e5dc");

export const market: RoomSpec = {
  id:"market", face:"n", h:6.45, day:4, deep:.42, polish:.94, size:1536, views:{front:24,back:16,right:14,left:14},
  people:folk(),
  *build(R) {
    const k=R.k;
    yield; const inn=entrance(R,{w:3.2,h:2.95,frame:C.fir,leaf:C.fir,mat:null});
    yield; const front=[2,15.6].map(x=>({x,y:.95,w:4.4,h:2.75}));
    yield; const back=[1.4,5.1,18.16].map(x=>({x,y:2.692,w:2.66,h:1.55}));
    yield; const side=[.9,4.6,8.3,12].map(x=>({x,y:2.655,w:2.5,h:1.515}));
    yield; const finish={mat:"paintedBrick",tint:hex("#dbd3bc"),top:EAVE,dado:{h:1.42,mat:"beadboard",tint:C.fir,rail:mul(C.fir,.82)},skirt:{h:.16,tint:C.fir},crown:null};
    yield; wall(R,"back",back,finish); yield; wall(R,"front",[inn,...front],finish);
    yield; for(const s of ["left","right"] as const) {
      wall(R,s,side,finish);
      for(const q of side) sash(R,s,q,{pairs:2});
    }
    yield; for(const q of front) sash(R,"front",q,{pairs:3});
    yield; for(const q of back) sash(R,"back",q,{pairs:2});
    yield; floor(R,"ceramic",{tint:hex("#bebbb1")});
    yield; yield* roof(R);
    yield; lanes(R); yield; aisles(R); yield; farm(R); yield; entranceServices(R); yield; yield* lunch(R);
    // Keep every shelf facing on phones. Drop the zero-area triangles at the ends of closed curves instead.
    yield; R.detail = function* (phone) { if (phone) yield* curves(k,true); };
    yield; R.wall("front",()=>{exitSign(R,11,3.32,{w:.63});extinguisher(R,7.35,{y:.57});});
    // The pair of posts at the far end of the right aisle.
    yield; for(const x of [5,8.2]) k.box("oak",x,0,-3.4,.125,3.24,.125,{tint:C.oak,lm:8,rot:true,bevel:.007});
    yield; k.box("oak",6.6,3.24,-3.4,3.7,.117,.127,{tint:C.oak,lm:7,bevel:.007,skip:""});
    // Leave room on the tabletop for the shopper reaching in from behind.
    yield; for(const x of [5.48,7.72]) for(const z of [-4.6,-4]) k.box("oak",x,0,z,.05,.765,.05,{tint:C.oak,lm:5,rot:true});
    yield; k.box("beadboard",6.6,.192,-3.993,2.19,.573,.035,{tint:C.fir,lm:9,skip:"t"});
    yield; k.box("oak",6.6,.765,-4.3,2.4,.035,.76,{tint:C.pine,bevel:.006,skip:"",lm:9});
    yield; const snacks=labels("bag");
    yield; for(let i=0;i<14;i++) for(let j=0;j<4;j++) {
      if(i>=3&&i<=8&&j<3) continue;
      pouch(k,snacks[4+Math.floor(i*4/14)],5.506+i*.168,.8,-4.57+j*.18,.157,.259+.011*((i+j)%3),.119);
    }
    yield; R.solids.push([5.35,-4.72,7.85,-3.88]);
    yield; k.box("oak",6.6,.8,-3.938,2.4,.05,.024,{tint:C.oak,lm:5,bevel:.003});
    yield; label(R,6.6,.493,-3.974,1.224,.3,"Chips   2 for $5\nOne bag  $4.49","#9c3525");
    yield; for(const [x,z,y] of [[-5.64,1.045,3.236],[-1.37,-.01,3.29],[4.095,-.217,3.102],[7.35,.27,3.09],[6.58,-3.4,2.737],
      [-9,-6,2.75],[-9,-4.4,2.75],[-8.37,2.97,2.96],[-7.42,5.72,2.89],[7.6,5.7,2.97],
      [1.73,-5.985,3.18],[-5.28,-6.11,3.17],[9.03,-6.5,3.19],[1.49,5.295,3.31]]) {
      milkPendant(R,x,y,z,1.035,15,z===-3.4?3.24:roofHeight(z));
    }
  }
};

function* lunch(R:RoomSet): Generator<void, void> {
  const k=R.k, z=-5.175, T=.978;
  yield; k.box("beadboard",-9,.1,z,.5,.83,3.45,{tint:C.fir,lm:10,skip:"bt"});
  yield; k.box("rubber",-9.03,0,z,.4,.1,3.37,{tint:C.iron,lm:4});
  yield; k.box("oak",-8.95,.93,z,.72,.048,3.51,{tint:C.pine,lm:16,bevel:.01,skip:""});
  yield; R.solids.push([-9.4,-6.9,-8.55,-3.45]);
  yield; for(const [i,Z] of [-6.35,-5.55,-4.75,-3.95].entries()) {
    stool(k,-8.28,Z,.68,C.pine,{seat:"leather",seatTint:C.fir});
    R.solids.push([-8.48,Z-.2,-8.08,Z+.2]);
    if(i===2) continue;
    plate(k,-8.8,T,Z,.138,C.chalk);
    if(i===0) bagel(k,-8.8,T+.008,Z);
    if(i===1) sandwich(k,-8.8,T+.008,Z);
    if(i===3) muffin(k,-8.8,T+.008,Z);
    glass(k,-8.95,T,Z+.2,.036,.14,hex("#dfac54"));
  }
  yield; napkins(k,-9.084,T,-4.763,Math.PI/2);
  yield; paperCup(k,-9.165,T,-5.988,.97);
  yield; paperCup(k,-9.106,T,-4.394,.96);
  yield; R.wall("left",()=>{
    k.box("beadboard",13.2,0,.306,3.6,.86,.557,{tint:C.fir,lm:7});
    k.box("marble",13.2,.86,.316,3.64,.04,.62,{tint:C.chalk,lm:10,bevel:.005,skip:""});
    oven(k,11.948,.9,.297,0,{tint:C.iron});
    kettle(k,12.618,.9,.308,.1);
    for(let i=0;i<5;i++)paperCup(k,13.553+i*.17,.9,.31);
    shelf(k,13.2,1.72,3.5,.24,C.pine);
    for(let i=0;i<18;i++)pouch(k,labels("bag")[Math.floor(i/5)],11.597+i*.19,1.72,.13,.149,.22,.102);
    chalkboard(R,13.2,2.31,1.879,.462,["Lunch Counter","Sandwich  |$6.50","Bagel  |$2.25","Coffee  |$2.00"]);
    shipPainting(R,5.183,1.936,1.409,.787,12);
  });
}

/** The iron roof: two slopes of white boards on trusses, a band of glass in the southern one. */
function* roof(R: RoomSet): Generator<void, void> {
  const { k, w, d } = R, hw = w / 2, hd = d / 2, y = (z: number) => RIDGE - (Math.abs(z) / hd) * (RIDGE - EAVE), S = SKY, B = { tint: C.chalk, lm: 8, rot: true } as const; const slab = (x0: number, x1: number, za: number, zb: number) => { k.grid("boards", [[[x0, y(za), za], [x1, y(za), za]], [[x0, y(zb), zb], [x1, y(zb), zb]]].map((r) => r as V3[]), B); k.grid("hood", [[[x0 - 0.0, y(za) + 0.12, za], [x1, y(za) + 0.12, za]], [[x0, y(zb) + 0.12, zb], [x1, y(zb) + 0.12, zb]]].map((r) => r as V3[]), { tint: [0.3, 0.3, 0.3], lm: 0.05 }); };
  yield; slab(-hw - 0.3, hw + 0.3, 0, hd + 0.3); slab(-hw - 0.3, hw + 0.3, -hd - 0.3, S.z0); slab(-hw - 0.3, hw + 0.3, S.z1, 0); slab(-hw - 0.3, S.x0, S.z0, S.z1); slab(S.x1, hw + 0.3, S.z0, S.z1);
  // the glass: the sky seen from below, bars that throw their shade on the floor
  // Vary the tint of the roof panels.
  yield; const NP = 42, rp = rng(41), sheetC = Array.from({ length: NP / 3 }, () => [0.80 + rp() * 0.30, rp()]), pane = Array.from({ length: NP * 6 }, (_, i): RGB => { const [b, y2] = sheetC[Math.min(sheetC.length - 1, Math.floor(i / 18))], q = b * (0.78 + rp() * 0.32) * (rp() < 0.12 ? 0.72 : 1); return [q, q * (1 - 0.02 * y2), q * (1 - 0.045 * y2)]; });
  yield; k.grid("glow", [[S.x0, S.z0], [S.x0, S.z1]].map(([, z]) => Array.from({ length: NP * 6 }, (_, i): V3 => [S.x0 + ((S.x1 - S.x0) * i) / (NP * 6 - 1), y(z) + 0.1, z])), { tint: [0.49, 0.67, 0.91], lm: 0.5, noCast: true, cols: [0, 1].flatMap(() => pane).flat() }); for (let i = 0; i <= 14; i++) { const x = S.x0 + ((S.x1 - S.x0) * i) / 14; k.tube("steel", [[x, y(S.z0) + 0.03, S.z0], [x, y(S.z1) + 0.03, S.z1]], 0.022, 6, { tint: STEEL, lm: 3 }); } for (const u of [0, 0.5, 1]) { const z = S.z0 + (S.z1 - S.z0) * u; k.tube("steel", [[S.x0, y(z) + 0.02, z], [S.x1, y(z) + 0.02, z]], u === 0.5 ? 0.02 : 0.04, 6, { tint: STEEL, lm: 3 }); }
  // Line the cut edges of the roof up to the glass.
  yield; for(const z of [S.z0,S.z1]) k.rect("steel",[S.x0,y(z),z],[S.x1-S.x0,0,0],[0,.102,0],{tint:STEEL,lm:6,flip:z===S.z1});
  yield; for(const x of [S.x0,S.x1]) k.rect("steel",[x,y(S.z0),S.z0],[0,y(S.z1)-y(S.z0),S.z1-S.z0],[0,.102,0],{tint:STEEL,lm:6,flip:x===S.x0});
  // (gables over the side walls)
  yield; for (const s of [-1, 1]) { k.poly("plaster", [s * hw, 0, 0], [0, 0, 1], [0, 1, 0], [[-hd, EAVE], [hd, EAVE], [0, RIDGE]], [], { tint: LIME, lm: 9, flip: s < 0 }); }
  // trusses: a tie, two rafters, posts and braces of thin iron
  yield; const bar = (a: V3, b: V3, r = 0.035) => k.tube("steel", [a, b], r, 6, { tint: STEEL, lm: 3 }); for (const x of [-7.6, -3.3, 1.0, 4.2 + 0.4, 8.2]) { bar([x, EAVE + 0.02, -hd + 0.05], [x, EAVE + 0.02, hd - 0.05], 0.074); for (const s of [-1, 1]) { bar([x, EAVE + 0.02, s * (hd - 0.05)], [x, RIDGE - 0.07, 0], 0.045); bar([x, EAVE + 0.02, s * 4], [x, y(4) - 0.06, s * 4], 0.022); bar([x, EAVE + 0.02, s * 4], [x, RIDGE - 0.08, 0], 0.022); bar([x, EAVE + 0.02, s * 4], [x, y(6) - 0.06, s * 6], 0.022); } bar([x, EAVE + 0.02, 0], [x, RIDGE - 0.07, 0], 0.025); } bar([-hw + 0.02, RIDGE - 0.05, 0], [hw - 0.02, RIDGE - 0.05, 0], 0.05); for (const z of [-3.55, 0, 3.55]) bar([-hw + 0.02, EAVE + 0.36, z], [hw - 0.02, EAVE + 0.36, z], 0.016);
  // columns of cast iron
  yield; for (const [x, z] of [[-7.6, -2.75], [-7.6, 3.35], [4.6, 3.35], [4.6, -5.4]] as [number, number][]) { k.lathe("steel", x, 0, z, [[0.17, 0], [0.17, 0.06], [0.13, 0.1], [0.12, 0.34], [0.09, 0.4], [0.075, 0.5], [0.066, 4.1], [0.085, 4.14], [0.075, 4.2], [0.13, 4.42], [0.16, 4.46], [0.16, 4.52]], 18, { tint: STEEL, lm: 7 }); k.tube("steel", [[x, 4.5, z], [x, Math.abs(z) > 0 ? EAVE + 0.02 : RIDGE, z]], 0.05, 8, { tint: STEEL, lm: 2 }); k.lathe("lacquer", x, 0, z, [[.174,0],[.174,.065],[.136,.108],[.128,.357],[.096,.42],[.082,.514],[.082,1.08],[.09,1.09],[.09,1.124],[.073,1.13]],18,{tint:C.fir,lm:8}); R.solids.push([x - 0.16, z - 0.16, x + 0.16, z + 0.16]); }
}

/** The shoppers and the people behind the counters. */
function folk(): Spot[] {
  const P = Math.PI, g = (who: string, x: number, z: number, rot: number, move: string, o: Partial<Spot> = {}): Spot => ({ who, x, z, rot, move, t: Math.abs(x * 3.1 + z * 1.7), ...o });
  return [
    g("lucy", 2, -3.2, P, "wait", { busy: { do: "look", thing: "fruit", also: "bag", alsoTint: "#efe9da" }, wear: { top: "#e9e2cf", bottom: "#b5643f" } }), g("mark", 5.9, 1.95, P, "hip", { busy: { do: "look", thing: "pack", also: "basket" }, wear: { top: "#3f7f83", bottom: "#d8c8a8" } }), g("maggie", -7.75, 0.2, -P / 2, "wait", { busy: { do: "look", thing: "jar", also: "bag", alsoTint: "#a8452e" }, wear: { top: "#d98a72", bottom: "#ece0cc" } }),
    g("vinnie", -10.0, 1.75, P / 2 + 0.2, "shift", { busy: { do: "look", thing: "jar", tint: "#c8862a" }, wear: { top: "#b8443a", bottom: "#3a2a24" } }), g("pili", 6.0, -0.35, 0, "wait", { busy: { do: "pay", also: "bag", alsoTint: "#d8c6a0" }, wear: { top: "#f3e2b8", bottom: "#2f7f6c" } }), g("rosa", 9.95, 4.6, -P / 2 - 0.2, "wait", { busy: { do: "flowers" } }), g("mrs_lee", -9.95, 4.75, P / 2, "drink", { busy: { do: "drink" }, hold: undefined }), g("dot", -10.15, -5.0, P / 2, "hip", { busy: { do: "order" }, wear: { top: "#e9e2cf" } }),
    g("luis", -8.28, -6.35, -P / 2, "sit", { busy: { do: "eat" }, seat: 0.645, wear: { top: "#4a6d94", bottom: "#4a3a30" } }), g("ana", -8.28, -5.55, -P / 2, "sitTalk", { busy: { do: "talk" }, seat: 0.645, wear: { top: "#d9a24e" } }), g("beto", -8.28, -3.95, -P / 2, "sit", { busy: { do: "eat" }, seat: 0.645 }),
    g("mrs_lee", 6.3, -5.05, 0.05, "wait", { busy: { do: "look", thing: "pack", tint: "#7ba23a" }, wear: { top: "#f3ead6", bottom: "#d2356f" } }), g("st_polo", -4.65, 7.2, P, "hip", { busy: { do: "order" }, wear: { top: "#f4f1e8", bottom: "#3a3f4a" } }),
    g("sophie", 8.6, -1.6, P / 2, "hip", { busy: { do: "photo" }, wear: { top: "#f0e4d0", bottom: "#4a5a48" } }), g("tona", -4.9, 3.9, 0.9, "talkA", { busy: { do: "basket" } }), g("frank", -3.9, 4.55, -2.2, "talkB", { busy: { do: "bag", tint: "#7a4a2c" } }), g("ines", 7.6, 6.1, P, "wait", { busy: { do: "look", thing: "fruit", also: "basket" }, wear: { top: "#e6b04a" } }), g("surf", -8.1, 3.75, 0.15, "wait", { busy: { do: "drink", thing: "coconut" }, wear: { top: "#e9e2cf", bottom: "#2f6d94" } }), g("rene", -1.6, -6.2, P - 0.3, "shift", { busy: { do: "call" }, hold: "phone", wear: { top: "#7d9a6a" } }),
  ];
}
