import { prices, dispenser, red } from "../maple/s3-gas";
import { PAINT, front, gable, door as entry, sash } from "../maple/house";
import { litterBasket } from "../maple/street";
import { pumpkin } from "../maple/garden";
// The east of the town: the airport's forecourt, the taxi stand, the filling station, the car hire, the clinic, Sproutly.
import { Kit, rng, type RGB, type V3 } from "@/game/real/kit";
import { COLORS as C, hex, mul } from "@/game/real/street";
import { SIGNS, STRINGS, leeOf, bench, board } from "@/game/real/town/parts";
import { BLACK, CEM, IRON, PLASTIC, ZINC, cable, cone, drum, fruit, gas as bottles, guard, jug, mono, paper, scooter, suitcase, tinTable, turned, wheel, yardWall } from "@/game/real/town/lived";
import { ground } from "@/game/real/town/patina";
import type { Kits } from "@/game/real/town/ground";

const WHITE=hex(PAINT.white);
export { rental } from "../maple/s3-rental";
export { clinic } from "../maple/s3-clinic";
export { sproutly } from "../maple/s3-sproutly";
export { gas } from "../maple/s3-gas";

export const PUMPS = [106.2, 110, 116];
/** The filling station's canopy of metal panels with its pumps, its prices on a mast, air and water (x 102–124, z 1–12). */
export function pumps(k: Kit) {
  const G = hex(red), YE = hex("#e8b62c"), X0 = 104.7, X1 = 118.1, Z0 = 2.9, Z1 = 11.1, W = X1 - X0, D = Z1 - Z0, xc = (X0 + X1) / 2, zc = (Z0 + Z1) / 2; k.with({ lm: 6 }, () => {
    // the ceiling in long panels with narrow joints, square lamps set into it; the band all round with its light; the roof above with gutters
    const n = 27; for (let i = 0; i < n; i++) { const x = X0 + 0.06 + (i * (W - 0.12)) / n, w = (W - 0.12) / n; k.rect("steel", [x + 0.008, 4.72, Z0 + 0.06], [w - 0.016, 0, 0], [0, 0, D - 0.12], { tint: mul(WHITE, i % 7 === 3 ? 0.88 : 0.95 + 0.02 * (i % 3)), lm: 4, noCast: true }); } k.rect("steel", [X0, 4.735, Z0], [W, 0, 0], [0, 0, D], { tint: [0.2, 0.2, 0.2], lm: 1, noCast: true }); k.box("steel", xc, 4.735, zc, W - 0.1, .465, D - 0.1, { tint: WHITE, lm: 2, skip: "bt" });
    for(const z of [Z0,Z1]) {
      k.box("steel",xc,4.66,z,W+.17,.72,.132,{tint:WHITE,lm:5,skip:""});
      k.box("steel",xc,4.863,z,W+.19,.251,.151,{tint:G,lm:4,skip:""});
    }
    for(const x of [X0,X1]) {
      k.box("steel",x,4.66,zc,.16,.72,D-.132,{tint:WHITE,lm:5,skip:"ns"});
      k.box("steel",x,4.863,zc,.18,.251,D-.151,{tint:G,lm:4,skip:"ns"});
    }
    k.rect("steel", [X0 + .05, 5.2, Z1 - .05], [W - .1, 0, 0], [0, 0, -D + .1], { tint: [0.62, 0.62, 0.6], lm: 2 }); for (let x = X0 + 0.7; x < X1 - 0.3; x += 0.6) k.box("steel", x, 5.2, zc, 0.03, 0.04, D - 0.2, { tint: [0.6, 0.6, 0.58], lm: 0.6, fine: true });
    for (const x of PUMPS) for (const z of [4.6, 9.4]) { k.box("steel", x, 4.69, z, 0.86, 0.035, 0.66, { tint: [0.35, 0.36, 0.36], lm: 2, skip: "t" }); k.rect("glow", [x - 0.38, 4.686, z - 0.28], [0.76, 0, 0], [0, 0, 0.56], { tint: [1.9, 1.75, 1.5], lm: 2, noCast: true }); /* (they burn all day) */ }
    for (const x of PUMPS) { k.box("concrete", x, 0.14, 7, 1.3, 0.17, 4.4, { tint: CEM, bevel: 0.05, lm: 9 }); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) k.box("concrete", x + s * 0.652, 0.15, 5.1 + i * 0.55, 0.012, 0.11, 0.27, { tint: YE, lm: 2, noCast: true, skip: "tb" }); for (const z of [5.4, 8.6]) { k.box("steel", x, 0.31, z, 0.26, 4.41, 0.26, { tint: WHITE, bevel: 0.02, lm: 6 }); k.box("steel", x, 0.31, z, 0.29, .45, 0.29, { tint: hex("#606468"), bevel: 0.015, lm: 4 }); k.box("steel", x, .76, z, 0.295, 0.05, 0.295, { tint: WHITE, lm: 2, skip: "" }); } for (const z of [4.95, 9.05]) k.at(x,.31,z,0,()=>guard(k,0,0));
      k.at(x,0,7,0,()=>dispenser(k,1+2*PUMPS.indexOf(x)));
      if(x===116) {
        k.at(x,0,7.996,0,()=>dispenser(k,7));
        continue;
      }
      k.at(x, 0.31, 7.95, 0, () => { k.box("steel", 0, 0, 0, 0.34, 0.62, 0.3, { tint: hex("#343c41"), lm: 4, bevel: 0.02 }); k.lathe("gloss", 0, 0.62, 0, [[0.09, 0], [0.11, 0.18], [0.1, 0.18], [0, 0.12]], 10, { tint: hex("#2a62a5"), lm: 2, fine: true }); k.tube("wood", [[0.02, 0.7, 0], [0.12, 1.15, 0.04]], 0.009, 5, { tint: YE, lm: 1, fine: true }); }); }
  });
  prices(k);
  k.at(115.84,4.671,Z0-.075,Math.PI,()=>{
    k.box("steel",0,0,.027,3.83,.682,.065,{tint:WHITE,lm:5,skip:"n"});
    paper(k,0,.017,3.76,.647,{text:"Gas & Go",bg:PAINT.white,fg:red,edge:PAINT.white},.069);
  });
  // air and water, a lane's arrows, cones, oil that has dripped for years
  k.at(119.4, 0.143, 10.4, -Math.PI / 2, () => { k.box("steel", 0, 0, 0, 0.36, 1.25, 0.28, { tint: hex("#2a62a5"), lm: 5, bevel: 0.03 }); paper(k, 0, 0.82, 0.28, 0.3, { text: "AIR", sub: "Water", bg: "#ffffff", fg: "#2a62a5" }, 0.146); k.tube("rubber", [[0.16, 0.7, 0.14], [0.3, 0.5, 0.26], [0.3, 0.12, 0.3], [0.05, 0.05, 0.42], [-0.25, 0.12, 0.32], [-0.22, 0.5, 0.2]], 0.014, 5, { tint: BLACK, lm: 1, fine: true }); }); k.at(0, 0.143, 0, 0, () => { cone(k, 118.9, 2.0); cone(k, 105.4, 11.4, 0.4); for (const [x, z] of [[105.5, 7.4], [108.1, 6.6], [113, 7.2], [117.3, 6.8]]) ground(k, "spots", x, z, 1.9, 3.4, { y: 0.004, seed: x, tint: [0.5, 0.49, 0.47] }); });
  for (const x of [108.1, 113]) k.poly("mark", [x, 0.148, 1.6], [1, 0, 0], [0, 0, -1], [[-0.09, 0], [0.09, 0], [0.09, 0.9], [0.3, 0.9], [0, 1.4], [-0.3, 0.9], [-0.09, 0.9]], [], { tint: [0.8, 0.79, 0.75], lm: 1, noCast: true });
}
// ---------------------------------------------------------------------------------------------- the airport's forecourt and what lies along the avenue
/** Two carts fit between the flower tubs. The rigid decks cannot nest. Front to +x. */
function trolley(k: Kit) {
  const metal={tint:ZINC,lm:2}, grip={tint:hex("#1f5257"),lm:2};
  // Casters with a fork on either side of the tyre, hung from the deck.
  for(const [x,z] of [[-.35,-.223],[-.35,.223],[.36,0]]) {
    turned(k,"rubber",[x,.068,z-.016],[x,.068,z+1],[[0,0],[0,.068],[.032,.068],[.032,0]],12,{tint:BLACK,lm:1});
    for(const s of [-1,1]) k.box("steel",x,.055,z+s*.021,.035,.109,.009,metal);
  }
  k.box("steel",0,.164,0,.852,.018,.49,{...metal,skip:""});
  for(const z of [-.18,-.09,0,.09,.18]) k.box("rubber",0,.182,z,.79,.006,.02,{tint:BLACK,lm:1});
  for(const s of [-1,1]) {
    const z=s*.256;
    k.tube("chrome",[[.42,.235,z],[.42,.171,z],[-.42,.171,z],[-.48,1.025,z]],.017,8,metal);
    k.tube("chrome",[[-.437,.42,z],[-.17,.172,z]],.012,6,metal);
  }
  k.tube("rubber",[[-.48,1.025,-.275],[-.48,1.025,.275]],.023,8,grip);
  k.tube("chrome",[[.42,.235,-.256],[.42,.235,.256]],.015,6,metal);
  // A shallow rack for a handbag, with a solid back between the uprights.
  k.box("gloss",-.46,.635,0,.024,.248,.505,{...grip,skip:""});
  k.box("steel",-.31,.65,0,.281,.014,.478,{...metal,skip:""});
  for(const z of [-.232,.232]) k.tube("chrome",[[-.18,.66,z],[-.18,.847,z]],.01,6,metal);
  for(const y of [.745,.847]) k.tube("chrome",[[-.46,y,-.232],[-.18,y,-.232],[-.18,y,.232],[-.46,y,.232]],.01,6,metal);
}
// The dispatch window, facing the stand. The desk stays just below its ledge.
function booth(k:Kit) {
  const w=1.7,d=1.5,h=2.35,wall={paint:"#788776",base:0,eaves:false as const};
  k.box("hammered",0,0,0,w+.24,.12,d+.24,{lm:5,bevel:.015});
  k.at(-w/2,.12,d/2,0,()=>{
    front(k,w,h,[sash(w/2,.98,1.23,.89)],wall);
    k.box("trim",w/2,.891,.128,1.4,.046,.289,{tint:hex(PAINT.white),lm:4,skip:"n"});
    k.box("wood",w/2,.72,-.39,1.5,.035,.5,{tint:C.wood,lm:4,skip:""});
    k.at(w,0,0,Math.PI/2,()=>front(k,d,h,[sash(.75,.97,.86,.92)],wall));
    k.at(0,0,-d,-Math.PI/2,()=>front(k,d,h,[],wall));
    k.at(w,0,-d,Math.PI,()=>front(k,w,h,[entry(.95,.78,2.04,PAINT.pine)],wall));
    gable(k,w,d,h,.29,{...wall,over:.188});
  });
  mono(k,1.35,.95,.5);
}

function fares(k:Kit) {
  // Hang the board a little to the right, clear of the shelter post.
  for(const y of [1.046,1.819]) k.box("steel",.073,y,-.088,.969,.082,.065,{tint:ZINC,lm:2,skip:""});
  k.box("trim",.227,.89,0,.952,1.16,.116,{tint:hex(PAINT.pine),lm:4,skip:""});
  const card=(text:string,y:number,h:number,bg=PAINT.white,fg=PAINT.ink)=>
    SIGNS.push({...k.place([.227,y,.068]),w:.877,h,text,bg,fg,edge:bg,font:"serif"});
  card("Harbor Cab",1.866,.269,PAINT.pine,PAINT.gilt);
  ["Harborview   $24.50","Union Station   $18.50","Museum   $21.75","Town Square   $20.50"].forEach((line,i)=>card(line,1.62-.182*i,.177));
}

/** The juice trailer with its flap open. Serves to +z, 3.4 m long. */
function trailer(k: Kit) {
  const P1 = hex("#4c6972"), CR = hex("#fff3dc"), L = 3.4, D = 1.9, y0 = 0.5, h = 2.05; for (const s of [-1, 1]) k.at(-0.2, 0.32, s * (D / 2 - 0.12), 0, () => wheel(k, 0.32, { tyre: 0.09, disc: [0.7, 0.7, 0.7] })); k.box("steel", 0, y0 - 0.12, 0, L - 0.1, 0.12, D - 0.1, { tint: [0.12, 0.12, 0.12], lm: 2, skip: "" }); k.tube("steel", [[L / 2, y0 - 0.06, 0.5], [L / 2 + 1.1, y0 - 0.06, 0], [L / 2, y0 - 0.06, -0.5]], 0.035, 6, { tint: [0.15, 0.15, 0.15], lm: 1 }); k.tube("steel", [[L / 2 + 1.0, 0, 0], [L / 2 + 1.0, y0, 0]], 0.03, 6, { tint: ZINC, lm: 1 }); k.at(0, y0, 0, 0, () => {
    k.poly("gloss", [-L / 2, 0, D / 2], [1, 0, 0], [0, 1, 0], [[0, 0], [L, 0], [L, h], [0, h]], [[[0.35, 0.72], [L - 0.35, 0.72], [L - 0.35, 1.78], [0.35, 1.78]]], { tint: P1, lm: 9 }); k.rect("gloss", [L / 2, 0, -D / 2], [-L, 0, 0], [0, h, 0], { tint: P1, lm: 6 }); for (const s of [-1, 1]) k.rect("gloss", [s * L / 2, 0, s * D / 2], [0, 0, -s * D], [0, h, 0], { tint: P1, lm: 6 }); k.box("gloss", 0, 0.02, 0, L + 0.03, 0.42, D + 0.03, { tint: CR, lm: 6, skip: "tb" }); k.box("chrome", 0, 0.44, 0, L + 0.04, 0.03, D + 0.04, { tint: ZINC, lm: 2, skip: "" }); k.grid("gloss", [[-D / 2 - 0.04, h - 0.02], [-D / 2 + 0.1, h + 0.12], [0, h + 0.2], [D / 2 - 0.1, h + 0.12], [D / 2 + 0.04, h - 0.02]].reverse().map(([z, y]): V3[] => [[-L / 2 - 0.04, y, z], [L / 2 + 0.04, y, z]]), { tint: CR, lm: 5 }); for (const s of [-1, 1]) k.poly("gloss", [s * (L / 2 + 0.04), 0, 0], [0, 0, -s], [0, 1, 0], [[-D / 2 - 0.04, h - 0.02], [D / 2 + 0.04, h - 0.02], [D / 2 - 0.1, h + 0.12], [0, h + 0.2], [-D / 2 + 0.1, h + 0.12]], [], { tint: CR, lm: 3 });
    // inside: white walls, shelves, a juicer, fruit; a lamp
    const I: RGB = [0.8, 0.82, 0.78]; k.rect("gloss", [-L / 2 + 0.03, 0.03, -D / 2 + 0.03], [L - 0.06, 0, 0], [0, h, 0], { tint: I, lm: 4, noCast: true }); for (const s of [-1, 1]) k.rect("gloss", [s * (L / 2 - 0.03), 0.03, -s * D / 2], [0, 0, s * D], [0, h, 0], { tint: I, lm: 3, noCast: true }); k.rect("gloss", [-L / 2, h - 0.01, -D / 2], [L, 0, 0], [0, 0, D], { tint: I, lm: 2, noCast: true }); k.box("gloss", 0, h - 0.07, -0.1, 1.4, 0.05, 0.1, { tint: [1.5, 1.4, 1.2], lm: 2, skip: "t" }); k.box("chrome", 0, 0.68, D / 2 + 0.12, L - 0.6, 0.035, 0.36, { tint: ZINC, lm: 4, skip: "" }); k.box("chrome", 0, 0.66, D / 2 - 0.36, L - 0.3, 0.035, 0.56, { tint: ZINC, lm: 4, skip: "" }); const r = rng(6); for (const y of [1.1, 1.5]) { k.box("wood", 0, y, -D / 2 + 0.17, L - 0.4, 0.025, 0.26, { tint: C.wood, lm: 2, skip: "" }); for (let i = 0; i < 16; i++) k.lathe("gloss", -1.35 + i * 0.18, y + 0.025, -D / 2 + 0.17, [[0.04, 0], [0.045, 0.14], [0.025, 0.2], [0.025, 0.23], [0, 0.23]], 8, { tint: hex(["#e8902a", "#d8405a", "#f0c02c", "#5f9e34", "#7a2f6a", "#f3efe6"][Math.floor(r() * 6)]), lm: 0.6, fine: true, noCast: true }); } for (const [x, n] of [[-1.1, "orange"], [-0.5, "mango"]] as [number, string][]) fruit(k, x, D / 2 - 0.26, 0.695, n, { w: 0.5, d: 0.34, seed: 4 }); k.box("chrome", 0.75, 0.695, D / 2 - 0.3, 0.3, 0.42, 0.3, { tint: [0.7, 0.7, 0.7], lm: 3, bevel: 0.03, fine: true }); k.lathe("gloss", 0.75, 1.115, D / 2 - 0.3, [[0.12, 0], [0.14, 0.05], [0.05, 0.16], [0, 0.17]], 12, { tint: hex("#e8902a"), lm: 2, fine: true });
    // the flap held up by two rods, bulbs along it, the name; what it costs
    const A: V3 = [0, 1.8, D / 2], fl = (x: number, t: number, o = 0): V3 => [x, A[1] + 0.34 * t + o, A[2] + 1.0 * t]; k.grid("gloss", [[fl(-L / 2 + 0.33, 1), fl(L / 2 - 0.33, 1)], [fl(-L / 2 + 0.33, 0), fl(L / 2 - 0.33, 0)]], { tint: P1, lm: 5 }); k.grid("gloss", [[fl(-L / 2 + 0.33, 0, -0.02), fl(L / 2 - 0.33, 0, -0.02)], [fl(-L / 2 + 0.33, 1, -0.02), fl(L / 2 - 0.33, 1, -0.02)]], { tint: CR, lm: 5, noCast: true }); for (const s of [-1, 1]) k.tube("steel", [[s * (L / 2 - 0.36), 1.1, D / 2 + 0.01], fl(s * (L / 2 - 0.36), 0.85)], 0.012, 5, { tint: ZINC, lm: 1 }); for (let i = 0; i < 9; i++) { const p = fl(-1.25 + i * 0.3125, 1); k.lathe("glow", p[0], p[1] - 0.09, p[2], [[0, 0], [0.028, 0.02], [0.03, 0.045], [0.013, 0.08]], 8, { tint: [2.4, 1.65, 0.8], lm: 0.5, fine: true, noCast: true }); } });
  k.at(0, 0, 0, 0, () => { paper(k, 0, y0 + 0.06, 2.9, 0.34, { text: "Harbor Press", bg: "#fff3dc", fg: "#333e43", edge: "#fff3dc", font: "serif" }, D / 2 + 0.02); board(k, 2.35, 0.35, 0.6, 0.95, { text: " ", bg: "#20302c", fg: "#fff3d0", edge: "#8a5a30" }, 1.5); ["Juice  $4", "Cider  $3", "Lemonade  $3", "Donut  $2"].forEach((s, i) => paper(k, 2.35, 1.12 - i * 0.2, 0.52, 0.16, { text: s, bg: "#20302c", fg: ["#ffb347", "#ffe08a", "#bfe8c8", "#ff9eb8"][i], edge: "#20302c" }, 1.526)); for (const s of [-0.24, 0.24]) k.tube("wood", [[2.35 + s, 0, 1.456], [2.35 + s, 1.3, 1.414]], 0.018, 5, { tint: C.wood, lm: 1 }); bottles(k, -2.0, -0.4, 1); jug(k, -2.1, 0.3); jug(k, -2.1, 0.62, 0, false); });
}

export function along(K: Kits) {
  const k = K.east, Y = 0.152, TE = hex(PAINT.pine);
  litterBasket(k,133.3,-10.1);
  pumpkin(k,91.084,-.307,1.138);
  pumpkin(k,91.33,-.591,.769);
  k.at(0, Y, 0, 0, () => {
    for(const s of [-1,1]) k.at(125.95,0,.95,s*Math.PI/2,()=>{
      SIGNS.push({...k.place([0,2.488,.073]),w:1.297,h:.463,text:"Taxi",font:"serif",bg:PAINT.pine,fg:PAINT.white,edge:PAINT.gilt});
    });
    for(const z of [-12.17,-13.32]) k.at(133.25,0,z,Math.PI/2,()=>trolley(k));
    bench(k, 133.35, -3.4, -Math.PI / 2, 0, TE); for (const [x, z, a, c, s] of [[132.75, -2.75, 0.4, "#24406b", 1], [132.6, -3.4, -0.2, "#e8a02c", 0.8]] as [number, number, number, string, number][]) suitcase(k, x, z, a, hex(c), s);
    k.at(133.4, 0, -5.55, -Math.PI / 2, () => {
      k.box("steel", 0, 0, 0, 0.72, 1.62, 0.42, { tint: hex("#1f5f9b"), lm: 6, bevel: 0.03 });
      paper(k, 0, 1.44, 0.6, 0.14, { text: "ATM", bg: "#1f5f9b", fg: "#ffffff" }, 0.224);
      k.box("rubber", 0, 1.09, 0.221, 0.47, 0.32, 0.024, { tint: BLACK, lm: 2, skip: "n" });
      paper(k, 0, 1.12, 0.41, 0.26, { text: "Harbor Bank|Welcome", bg: "#10385a", fg: "#ffffff", edge: "#85c4cd" }, 0.237);
      // A keypad on the shelf, card reader on the right, cash slot below.
      k.box("steel", -0.08, 0.925, 0.29, 0.28, 0.046, 0.17, { tint: ZINC, lm: 2, skip: "n" });
      k.box("rubber", -0.08, 0.971, 0.295, 0.234, 0.008, 0.144, { tint: BLACK, lm: 1, skip: "b" });
      for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
        const tint = col < 3 ? PLASTIC : hex(["#d94c37", "#f7b733", "#568f89", "#46b177"][row]);
        k.rect("gloss", [-0.181 + col * 0.054, 0.981, 0.35 - row * 0.031], [0.04, 0, 0], [0, 0, -0.021], { tint, lm: 1, fine: true, noCast: true });
      }
      k.box("rubber", 0.16, 0.954, 0.23, 0.15, 0.071, 0.042, { tint: BLACK, lm: 1, skip: "n" });
      k.rect("gloss", [0.103, 1, 0.253], [0.114, 0, 0], [0, 0.009, 0], { tint: hex("#63e9a1"), lm: 1, noCast: true });
      k.box("steel", 0, 0.705, 0.22, 0.42, 0.1, 0.028, { tint: ZINC, lm: 2, skip: "n" });
      k.rect("rubber", [-0.182, 0.731, 0.236], [0.364, 0, 0], [0, 0.043, 0], { tint: BLACK, lm: 1, noCast: true });
    });
    k.box("rubber", 132.9, 0, -8, 1.5, 0.014, 4.4, { tint: [0.06, 0.06, 0.065], lm: 4 });
    // The stone bands follow the crown of the road.
    const left=123.9,right=131.24;
    const profile=[[-3.16,.026],[-5.5,.051],[-8,.061],[-10.5,.051],[-12.84,.026]];
    const strip=(a:number,b:number,rows:number[][],mat:string,up:number,tint?:RGB)=>
      k.grid(mat,rows.map(([z,y]):V3[]=>[[a,y-Y+up,z],[b,y-Y+up,z]]),{lm:14,off:[a,3],noCast:true,tint});
    strip(left,right,profile,"paving",0,[.72,.74,.77]);
    strip(left-.36,left,profile,"stone",.001);
    for(const s of [-1,1]) {
      const row=(t:number)=>[-8+s*(4.84-t),.026+.025*t/2.34];
      strip(left,right,s>0?[row(0),row(.36)]:[row(.36),row(0)],"stone",.003);
    }
    // ---- the gas station's yard is concrete cast in fields, black where cars have stood and dripped, brushed grey where they drive
    ground(k, "joints", 114.3, 6.4, 22.5, 12.3, { y: -0.004, seed: 4.2, n: 3.1, k: 1.1, tint: [0.36, 0.34, 0.31] }); for (const [x, z, w, d, a, q] of [[113, 2.1, 21, 0.36, 0.01, 0.75], [113.5, 3.5, 20, 0.34, 0.01, 0.7], [121.5, 7.2, 9, 0.32, 1.35, 0.6], [123.0, 7.4, 9, 0.32, 1.35, 0.55], [116, 9.9, 15, 0.34, -0.03, 0.5]] as number[][]) ground(k, "tyre", x, z, w, d, { y: -0.0025, seed: x + z, rot: a, k: q, tint: [0.5, 0.49, 0.48] }); for (const [x, z, w, d] of [[119.6, 3.2, 2.6, 1.7], [123.4, 9.6, 2.2, 2.8], [121.2, 11.2, 3.0, 1.6], [106.2, 2.6, 2.4, 1.6], [124.4, 2.6, 1.6, 2.2]]) ground(k, "spots", x, z, w, d, { y: -0.003, seed: x * 1.7, k: 1.1, tint: [0.42, 0.41, 0.39] });
    // ---- the taxi stand: the dispatcher's booth, the fares on a post, an ashtray, a radio's aerial
    k.at(127.35, 0, 7.4, -Math.PI / 2, () => booth(k)); k.at(127.0, 0, 4.92, -Math.PI / 2, () => { for (const x of [-0.36, 0.36]) k.tube("steel", [[x, 0, -.076], [x, 2.045, -.076]], 0.022, 6, { tint: ZINC, lm: 2 }); fares(k); }); suitcase(k, 128.0, 2.75, 1.2, hex("#7a3b22"), 0.95); mono(k, 130.6, 2.55, 0.5, PLASTIC); mono(k, 129.9, 2.35, 0.1, hex(PAINT.pine));
    // ---- the car hire's yard: gravel instead of lawn, bays, stones where the wheels stop, a low wall, a hose
    k.rect("concrete", [77.2, -0.001, 25.4], [13.9, 0, 0], [0, 0, -12.6], { tint: [0.92, 0.9, 0.86], lm: 6, off: [77.2, -25.4], noCast: true }); for (const x of [76.75 + 0.55, 80.25, 84, 88, 91.0]) k.box("mark", x, 0.0, 19.8, 0.1, 0.004, 5.0, { tint: [0.8, 0.79, 0.75], lm: 0.8, noCast: true, skip: "bnsew" }); for (const x of [78.6, 82, 86, 89.8]) { k.box("concrete", x, 0, 22.9, 1.7, 0.12, 0.16, { tint: hex("#e8c65a"), lm: 4, bevel: 0.03 }); ground(k, "spots", x, 19.6, 1.8, 3.6, { y: 0.003, seed: x }); } yardWall(k, [77.3, 25.5], [91.2, 25.5], 0.8, hex("#7b837c"), { cope: hex("#cfc9bd"), pillars: 3.4, seed: 5 }); k.at(84.2, 0, 13.1, 0, () => { k.tube("steel", [[0, 0, 0], [0, 0.8, 0], [0, 0.82, 0.1]], 0.016, 6, { tint: hex("#a8702c"), lm: 1 }); for (let i = 0; i < 3; i++) k.tube("rubber", Array.from({ length: 21 }, (_, j): V3 => [0.5 + Math.cos((j / 20) * 6.2832) * (0.28 - i * 0.03), 0.015 + i * 0.028, 0.3 + Math.sin((j / 20) * 6.2832) * (0.28 - i * 0.03)]), 0.012, 5, { tint: hex("#2f8f4a"), lm: 1, fine: true }); k.lathe("gloss", 1.1, 0, 0.35, [[0.11, 0], [0.145, 0.26], [0.135, 0.26], [0, 0.18]], 12, { tint: hex("#2a62a5"), lm: 2, fine: true }); });
    // ---- the open ground next to the car hire: the juice trailer, tables under a parasol, a string of bulbs
    k.rect("concrete", [92.3, -0.001, 9.6], [9.3, 0, 0], [0, 0, -9.2], { tint: [0.93, 0.9, 0.84], lm: 7, off: [92.3, -9.6], noCast: true }); k.at(98.0, 0, 7.6, Math.PI, () => trailer(k)); for (const [x, z, a, c] of [[95.2, 3.4, 0.2, "#475e50"], [99.4, 3.0, -0.15, "#914535"]] as [number, number, number, string][]) { tinTable(k, x, z, a, hex(c)); for (const [dx, dz, q] of [[-0.8, 0.05, 1.5], [0.82, -0.03, -1.7], [0.04, 0.84, 3.1]]) mono(k, x + dx, z + dz, q, hex(c === "#475e50" ? "#f3efe6" : "#4c6972")); k.lathe("concrete", x, 0, z, [[0.24, 0], [0.24, 0.07], [0.05, 0.09]], 14, { tint: CEM, lm: 3 }); k.tube("steel", [[x, 0.05, z], [x, 2.5, z]], 0.02, 7, { tint: WHITE, lm: 2 }); for (let i = 0; i < 8; i++) { const g = (i / 8) * 6.2832 + a, g2 = ((i + 1) / 8) * 6.2832 + a, R = 1.35, p = (e: number, q: number, y: number): V3 => [x + Math.cos(e) * q, y, z - Math.sin(e) * q], t = i % 2 ? hex("#fff3dc") : hex(c); k.grid("cloth", [[p(g, R, 2.12), p(g2, R, 2.12)], [p(g, R * 0.55, 2.36), p(g2, R * 0.55, 2.36)], [[x, 2.52, z], [x, 2.52, z]]], { tint: t, lm: 5, sway: { amp: 0.05, how: "lift", seed: a } }); k.grid("cloth", [[[x, 2.51, z], [x, 2.51, z]], [p(g, R * 0.55, 2.35), p(g2, R * 0.55, 2.35)], [p(g, R, 2.11), p(g2, R, 2.11)]], { tint: mul(t, 1.05), lm: 3, noCast: true, sway: { amp: 0.05, how: "lift", seed: a } }); for (const s of [0, 1]) k.grid("cloth", [[p(g, R, 1.98), p(g2, R, 1.98)], [p(g, R, 2.12), p(g2, R, 2.12)]], { tint: mul(t, s ? 0.85 : 1), lm: 2, noCast: true, flip: !!s, sway: { amp: 0.055, seed: a, dir: leeOf(k) } }); k.tube("steel", [[x, 2.0, z], p(g, R, 2.1)], 0.006, 4, { tint: ZINC, lm: 0.6, fine: true }); } }
    const L: V3[] = [[92.6, 3.6, 1.0], [101.3, 3.5, 1.0], [101.3, 3.5, 9.2], [92.6, 3.6, 9.2]]; for (const [x, , z] of L) k.tube("drift", [[x, -0.1, z], [x + 0.02, 1.7, z - 0.015], [x, 3.75, z]], (t) => 0.062 - t * 0.014, 9, { tint: hex("#a99a80"), lm: 2, rot: true, off: [x, z] }); for (const [x, , z] of L) { k.lathe("concrete", x, 0, z, [[0.2, 0], [0.195, 0.05], [0.165, 0.085], [0.07, 0.1]], 14, { tint: CEM, lm: 3 }); k.lathe("steel", x, 0.3, z, [[0.066, 0], [0.066, 0.05]], 10, { tint: IRON, lm: 1, fine: true }); } for (let e = 0; e < 4; e++) { const a = L[e], b2 = L[(e + 1) % 4], at = (t: number): V3 => [a[0] + (b2[0] - a[0]) * t, a[1] + (b2[1] - a[1]) * t - Math.sin(t * Math.PI) * 0.45, a[2] + (b2[2] - a[2]) * t]; STRINGS.push({ a: k.place(a).p, b: k.place(b2).p, sag: 0.45, n: 11, s: 1.12 }); k.with({ gone: true }, () => cable(k, Array.from({ length: 13 }, (_, i) => at(i / 12)), 0.008)); for (let i = 1; i < 12; i++) { const p = at(i / 12); k.lathe("glow", p[0], p[1] - 0.1, p[2], [[0, 0], [0.03, 0.022], [0.032, 0.05], [0.014, 0.085], [0.014, 0.1]], 8, { tint: [2.4, 1.65, 0.8], lm: 0.5, fine: true, noCast: true, gone: true }); } } drum(k, 101.0, 6.2, hex("#2f5f46")); scooter(k, 93.4, 1.6, 1.4, hex("#e8b62c"));
  });
}
