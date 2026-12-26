// Harborview Hotel. Brass keys behind Olivia, a writing table by the windows and two parlors.
import type { Spot } from "@/game/real/folk";
import { leaves } from "@/game/real/rooms/boughs";
import { HARBOR as C, milkPendant, sash, brassSconce } from "../maple/in-parts";
import { wingChair } from "../maple/in-furniture";
import { asters, hydrangeas } from "../maple/in-garden";
import { coastChart, coastMap, shipPainting } from "../maple/in-art";
import { decoratePot, checkIn, hearth, loanFan, throwRug, tides } from "../maple/r-hotel";
import { BRASS, WHITE, cafeTable, caneChair, cup, drumTable, floorLamp, glass, laptop, posy, pot, socket, spots, table } from "@/game/real/rooms/furniture";
import { books } from "@/game/real/rooms/goods";
import { fern, within } from "@/game/real/rooms/greens";
import { bin, camera, evacuation, exitSign, extinguisher, rubberMat } from "@/game/real/rooms/details";
import { cover } from "@/game/real/rooms/mostrador";
import { lectern } from "@/game/real/rooms/halls";
import { HAND, SANS, SERIF, TALL, fit, sign } from "@/game/real/rooms/letters";
import { flutes, leaflets, papers, phone, raised, sheetSign, trays } from "@/game/real/rooms/office";
import { ceiling, entrance, fan, floor, wall } from "@/game/real/rooms/parts";
import type { Kit } from "@/game/real/kit";
import { hex, mul, type Draw, type RGB, type RoomSet, type RoomSpec } from "@/game/real/rooms/set";
import { onFloor, onTop, roundShade } from "@/game/real/rooms/years";
import { backpack, caneSofa, keyRack, lift, luggageCart, rug, suitcase, telescope, vase } from "@/game/real/rooms/stay";
import { board, soft } from "@/game/real/rooms/shapes";
import { kettle } from "@/game/real/rooms/machines";

const LIME = hex("#e8decc"), OAK = hex("#76533e"), BRONZE = hex("#342b21"), STONE = C.cream, LINEN = C.chalk,
  SAND = hex("#d9c4a0"), SEA = hex("#344b58"), DEEP = C.navy, RED = hex("#813531"), SAGE = C.sage, COFFEE: RGB = [.05, .022, .01];
const P = Math.PI, at = (who: string, x: number, z: number, rot: number, move: string, seat: number | undefined, wear: Spot["wear"], more: Partial<Spot> = {}): Spot => ({ who, x, z, rot, move, ...(seat === undefined ? {} : { seat }), t: (x * 7 + z * 3 + 50) % 9, wear, ...more });
const people: Spot[] = [
  // two who arrive, and the colleague who looks after them
  at("mark", 2.25, -3.15, P + 0.05, "wait", undefined, { top: "#e9e0cd", bottom: "#51606b" }, { calm: 0.6 }), at("lucy", 3.0, -2.85, P + 0.35, "talkB", undefined, { top: "#d98b6a", bottom: "#efe6d6" }, { calm: 0.7 }), at("pili", 2.35, -5.65, 0, "talkA", undefined, { top: "#f6efe0", bottom: "#224250", hair: "#2b1d16" }, { calm: 0.8 }),
  // the lounge on the left
  at("maggie", -6.96, 1.58, P / 2, "sitTalk", 0.415, { top: "#7f9aa3", bottom: "#ece2cf" }), at("frank", -6.96, 2.46, P / 2 + 0.1, "sitTalk", 0.415, { top: "#f1e8d6", bottom: "#7a6a56" }), at("ana", -4.6, 4.72, P, "sit", 0.38, { top: "#dcae7c", bottom: "#5a6a78" }),
  // whoever works with a view of the water
  at("luis", -9.12, 4.35, -P / 2, "sit", 0.45, { top: "#3f6f7a", bottom: "#d8cbb2" }),
  // the corner by the lifts
  at("sophie", 7.62, 4.56, P, "sitTalk", 0.415, { top: "#efe4d0", bottom: "#a98a68", hair: "#5e4a3a" }), at("beto", 9.36, 1.95, -P / 2, "sitTalk", 0.415, { top: "#c98263", bottom: "#4f5a4a" }), at("ines", 9.36, 2.86, -P / 2 - 0.15, "sitTalk", 0.415, { top: "#dfe6e2", bottom: "#4a5a68" }), at("gael", 9.7, -1.45, P / 2, "shift", undefined, { top: "#f2ead8", bottom: "#5f6a56", hair: "#3b2618" }, { hold: "phone", calm: 0.5 }),
  // at the windows, and over a game
  at("vinnie", -10.16, -0.5, P / 2, "sit", 0.415, { top: "#e6d3b0" }), at("frank", 3.3, 5.6, P / 2, "sitTalk", 0.45, { top: "#8fa39a", bottom: "#4a4a44", skin: "#8a5a3c" }), at("rene", 4.9, 5.6, -P / 2, "sitTalk", 0.45, { top: "#f0e8d8", bottom: "#6b5a48" }),
  // by the harbor windows
  at("rene", -5.55, -6.55, P, "hip", undefined, { top: "#e8d3a8", bottom: "#3f4f5a" }, { calm: 0.6 }), at("dot", 5.7, -6.35, 0.55, "sit", 0.4, { top: "#8fb0b5", bottom: "#efe6d6" }),
];
// Put the titles above the lip of the wooden rack.
const tour = (t: string, c: string, i: number): Draw => (g,w,h)=>{
  g.fillStyle=c; g.fillRect(0,0,w,h);
  g.fillStyle="#fff4da"; g.textAlign="center"; g.textBaseline="middle";
  const lines = t.split(" ");
  lines.forEach((s,j)=>fit(g,s,w/2,h*(.18+(j-(lines.length-1)/2)*.108),.91*w,h*.103,SERIF,"700"));
  g.save(); g.translate(w*.5,h*.443); g.scale(w,w);
  g.lineWidth=.024; g.strokeStyle=g.fillStyle;
  const line=(x:number,y:number,a:number,b:number)=>{
    g.beginPath(); g.moveTo(x,y); g.lineTo(a,b); g.stroke();
  };
  if(i===0) {
    g.beginPath(); g.moveTo(-.11,-.27); g.lineTo(.18,.065); g.lineTo(-.11,.065); g.fill();
    line(-.29,.115,.29,.115); line(-.19,.168,.19,.168);
  } else if (i===1) {
    g.beginPath(); g.moveTo(-.11,.22); g.lineTo(-.06,-.12); g.lineTo(.06,-.12); g.lineTo(.11,.22); g.fill();
    line(-.13,-.13,.13,-.13); g.fillRect(-.06,-.25,.12,.08);
    for(const s of [-1,1]) line(.11*s,-.215,.35*s,-.19);
  } else if (i===2) {
    for(let n=-1;n<=1;n++) line(-.17+n*.039,-.24,-.17+n*.039,-.064);
    line(-.209,-.064,-.131,-.064); line(-.17,-.064,-.17,.23);
    line(.178,-.24,.178,.23); g.fillRect(.127,-.23,.048,.29);
  } else if (i===3) {
    for (const s of [-1,1]) {
      g.beginPath(); g.moveTo(0,.084); g.quadraticCurveTo(.12*s,-.154,.35*s,-.095); g.stroke();
    }
  } else if(i===4) {
    for (const x of [-.21,.21]) {
      g.beginPath(); g.arc(x,.08,.134,0,Math.PI*2); g.stroke();
      line(x,.08,.089,-.09);
    }
    line(-.21,.08,0,.08); line(0,.08,-.106,-.113); line(.21,.08,.069,-.145);
  } else {
    g.beginPath(); g.ellipse(-.07,0,.232,.114,0,0,Math.PI*2); g.fill();
    g.beginPath(); g.moveTo(.13,0); g.lineTo(.306,-.11); g.lineTo(.306,.11); g.fill();
    g.fillStyle=c; g.beginPath(); g.arc(-.198,-.029,.018,0,Math.PI*2); g.fill();
  }
  g.restore(); g.fillStyle="#fff4da"; g.fillRect(0,.718*h,w,.282*h);
  if(i===2) fit(g,"2 blocks away",w/2,h*.658,.89*w,.118*w,SERIF,"700");
  g.fillStyle=c; fit(g,"MAPLE HARBOR",w/2,h*.811,.87*w,h*.063,SERIF,"700");
};

/** A game of dominoes in the middle of being played. */
function dominoes(R: RoomSet, x: number, y: number, z: number) {
  const k = R.k;
  const face = (a: number, b: number) => R.pic(.02, .044, (g, w, h) => {
    g.fillStyle = "#fffdf2"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#231c1a"; g.fillRect(w * .06, h / 2 - w * .038, w * .88, w * .076);
    for (const [i, n] of [a, b].entries()) {
      const pip = (u: number, v: number) => {
        g.beginPath(); g.arc(w * (.5 + .31 * u), h * (.25 + .5 * i) + .32 * w * v, w * .108, 0, 2 * P); g.fill();
      };
      if (n % 2) pip(0, 0);
      for (const s of [-1, 1]) {
        if (n >= 2) pip(s, s);
        if (n >= 4) pip(s, -s);
        if (n === 6) pip(s, 0);
      }
    }
  }, 1800);
  const tile = (a: number, b: number, r: number, p: number, q: number, side = 0) => {
    const start = k.pieces.length;
    k.at(x + a, y, z + b, r, () => k.box("gloss", 0, 0, 0, .024, side ? .046 : .009, side ? .01 : .048, { tint: [.9, .87, .78], lm: 4, bevel: .002, skip: "b" }));
    // Played tiles face up. Each hand faces its owner.
    const front = k.pieces.slice(start).find(f => (side ? side * f.nor[0] : f.nor[1]) > .99)!;
    cover(front, face(p, q));
  };
  const chain = [2, 5, 5, 1, 4, 4, 3, 6, 0, 2, 4, 6];
  for (let i = 0; i < 7; i++) {
    const double = chain[i] === chain[i+1];
    tile(-.13 + i * .05, double ? .004 : 0, double ? 0 : P / 2, chain[i], chain[i+1]);
  }
  for (let i = 0; i < 4; i++) tile(.19, .036 + i * .05, 0, chain[i+7], chain[i+8]);
  const hands = [[[0,0],[0,3],[1,2],[3,5],[5,6]], [[0,1],[1,1],[2,6],[4,5],[3,3]]];
  for (const s of [-1, 1]) hands[s < 0 ? 0 : 1].forEach(([p,q], i) => tile(s * .3, -.055 + i * .027, P / 2, p, q, s));
}

function* lived(R: RoomSet): Generator<void, void> {
  const k = R.k;
  yield; const x = -2.85, z = 5;
  yield; drumTable(k, x, z, .52, .74, { mat: "boards", tint: OAK, foot: "oak" });
  yield; hydrangeas(k,x-.065,.74,z,1.94,1);
  yield; for (const i of [0,1]) k.at(x+.19,.74+i*.031,z-.245,.12-.23*i,()=>{
    k.box("linen",0,0,0,.203,.031,.265,{tint:i?RED:DEEP,bevel:.003,lm:7});
    k.box("paper",.006,.004,0,.195,.023,.255,{tint:LINEN,lm:6});
  });
  yield; R.solids.push([x-.5,z-.5,x+.5,z+.5]);
  // The day's program by the door.
  yield; k.at(2.75, 0, 6.35, P + 0.35, () => { for (const s of [-1, 1]) k.tube("oak", [[s * 0.33, 0, 0.12], [s * 0.2, 1.62, -0.1]], 0.016, 8, { tint: OAK, lm: 3 }); k.tube("oak", [[0, 0, -0.52], [0, 1.5, -0.1]], 0.014, 8, { tint: OAK, lm: 2 }); k.box("oak", 0, 0.52, 0.075, 0.72, 0.03, 0.06, { tint: OAK, lm: 5, bevel: 0.006, skip: "" }); 
    board(k,"oak",[[0,.551,.073],[0,1.481,-.053]],[1,0,0],.68,.019,{tint:OAK,lm:8});
    k.grid("pic",[[[-.31,.58,.0805],[.31,.58,.0805]],[[-.31,1.45,-.0374],[.31,1.45,-.0374]]],{pic:R.pic(.62,.88, (g, w, h) => { g.fillStyle = "#23302f"; g.fillRect(0, 0, w, h); for (let i = 0; i < 14; i++) { g.fillStyle = "rgba(230,235,230,.03)"; g.beginPath(); g.ellipse(((i * 61) % 100) / 100 * w, ((i * 37) % 100) / 100 * h, w * 0.3, h * 0.05, i, 0, 7); g.fill(); } g.textBaseline = "middle"; g.textAlign = "center"; g.fillStyle = "#f2c97a"; fit(g, "Today", w / 2, h * 0.12, w * 0.6, h * 0.15, SERIF); g.textAlign = "left"; [["6:30 a.m.", "Breakfast", "#f3efe2"], ["10:30 a.m.", "Harbor walk", "#f3efe2"], ["1 p.m.", "Lighthouse tour", "#f3efe2"], ["4 p.m.", "Tea by the fire", "#f0a58a"], ["6 p.m.", "Sunset sail", "#f3efe2"]].forEach(([a, b, c], i) => { const y = h * (0.29 + i * 0.125); g.fillStyle = "#8fc4bb"; fit(g, a, w * 0.07, y, w * 0.24, h * 0.062, HAND); g.fillStyle = c; fit(g, b, w * 0.31, y, w * 0.63, h * 0.066, HAND); }); g.strokeStyle = "rgba(243,239,226,.7)"; g.lineWidth = h * 0.005; g.beginPath(); for (let i = 0; i <= 30; i++) g.lineTo(w * (0.12 + i * 0.0255), h * (0.93 + Math.sin(i * 0.8) * 0.009)); g.stroke(); }, 590), lm: 10, noCast: true }); k.box("paper", 0.2, 0.55, 0.094, 0.06, 0.011, 0.011, { tint: WHITE, lm: 1 }); }); R.solids.push([2.35, 6.0, 3.15, 6.85]);
  yield; asters(k,-10.45,0,-2.75,2.1,14);
  yield; R.solids.push([-10.8,-3.1,-10.1,-2.4]);
  // the maid's cart between two rooms: fresh towels, a bag for the used ones, bottles
  yield; k.at(10.25, 0, -5.45, 0, () => { for (const [a, b] of [[-0.25, -0.42], [0.25, -0.42], [-0.25, 0.42], [0.25, 0.42]]) { k.tube("steel", [[a, 0.08, b], [a, 0.98, b]], 0.012, 7, { tint: [0.7, 0.68, 0.62], lm: 2 }); k.lathe("rubber", a, 0, b, [[0.02, 0], [0.04, 0.02], [0.04, 0.05], [0.015, 0.08]], 10, { tint: [0.05, 0.05, 0.05], lm: 1 }); } for (const y of [0.16, 0.54, 0.92]) k.box("oak", 0, y, 0, 0.52, 0.02, 0.88, { tint: OAK, lm: 6, bevel: 0.004, skip: "" }); for (let i = 0; i < 6; i++) k.box("wool", -0.02 + (i % 2) * 0.01, 0.56 + i * 0.05, -0.2, 0.42, 0.05, 0.32, { tint: i === 3 ? hex("#8fb0b8") : WHITE, lm: 4, bevel: 0.016, skip: "" }); for (let i = 0; i < 4; i++) k.box("wool", 0.0, 0.18 + i * 0.055, -0.16, 0.44, 0.055, 0.4, { tint: i % 2 ? LINEN : WHITE, lm: 4, bevel: 0.016, skip: "" }); for (const [a, b, c, h] of [[-0.14, -0.3, "#3f8a86", 0.22], [-0.03, -0.31, "#e6d9c0", 0.2], [0.09, -0.29, "#d8694a", 0.24]] as [number, number, string, number][]) { k.lathe("gloss", a, 0.94, b, [[0, 0], [0.034, 0], [0.036, h * 0.6], [0.014, h * 0.74], [0.014, h * 0.8]], 12, { tint: hex(c), lm: 2 }); k.box("lacquer", a, 0.94 + h * 0.8, b + 0.012, 0.022, 0.035, 0.06, { tint: WHITE, lm: 1, bevel: 0.004, skip: "" }); } for (let i = 0; i < 6; i++) k.lathe("linen", -0.1 + (i % 3) * 0.1, 0.94, 0.05 + Math.floor(i / 3) * 0.1, [[0.03, 0], [0.034, 0.05], [0.03, 0.07], [0, 0.07]], 9, { tint: WHITE, lm: 1.5 }); soft(k, "linen", 0, 0.24, 0.66, 0.44, 0.66, 0.4, { tint: [0.62, 0.56, 0.44], lm: 7, e: 0.45, ev: 0.35, seg: 20, rows: 9, at: (p, u) => [p[0], p[1], p[2] + Math.sin(u * 40) * 0.008] }); k.tube("steel", [[-0.24, 0.9, 0.46], [-0.24, 0.92, 0.88], [0.24, 0.92, 0.88], [0.24, 0.9, 0.46]], 0.01, 6, { tint: [0.7, 0.68, 0.62], lm: 1 }); }); R.solids.push([9.95, -5.95, 10.6, -4.5]);
  // Someone left a book open by the fire.
  yield; { const x = -8.15, z = -5.15; drumTable(k, x, z, 0.27, 0.42, { mat: "boards", tint: OAK, foot: "oak" }); k.at(x - 0.08, 0.42, z + 0.05, 0.5, () => { for (const s of [-1, 1]) k.grid("linen", s > 0 ? [[[0, 0.045, 0.09], [0.12, 0, 0.09]], [[0, 0.045, -0.09], [0.12, 0, -0.09]]] : [[[-0.12, 0, 0.09], [0, 0.045, 0.09]], [[-0.12, 0, -0.09], [0, 0.045, -0.09]]], { tint: RED, lm: 4 }); }); glass(k, x + 0.14, 0.42, z - 0.08, 0.034, 0.12, hex("#dfe6b0")); R.solids.push([x - 0.25, z - 0.25, x + 0.25, z + 0.25]); }
  yield; rubberMat(k, 0, -5.75, 4.4, 0.65); R.wall("front", () => exitSign(R, 11, 3.12, { w: 0.4 })); R.wall("right", () => { extinguisher(R, 9.85); evacuation(R, 3.1, 1.65); }); R.wall("back", () => k.at(6.9, 0, 0, 0, () => camera(k, 0, 4.1, 0.0, "barrel"))); yield; bin(R, 10.45, -0.05 + 1.55, -P / 2, "pedal");
  yield; lectern(R, 3.95, -2.05 + 6.0, -P / 2 - 0.3, OAK);
 { const x = -9.7, z = 6.75; k.lathe("lacquer", x, 0, z, [[0, 0], [0.1, 0], [0.105, 0.17], [0.06, 0.2], [0.05, 0.2]], 18, { tint: hex("#5f8a7a"), lm: 4 }); k.tube("lacquer", [[x + 0.09, 0.05, z], [x + 0.2, 0.17, z], [x + 0.27, 0.25, z]], 0.014, 8, { tint: hex("#5f8a7a"), lm: 2 }); k.tube("lacquer", [[x - 0.09, 0.05, z], [x - 0.17, 0.14, z], [x - 0.1, 0.24, z], [x + 0.03, 0.2, z]], 0.009, 7, { tint: hex("#5f8a7a"), lm: 1 }); }
}

function* welcome(R: RoomSet): Generator<void, void> {
  const k = R.k;
  yield; hydrangeas(k,-5.015,.38,2.26,1.44,12,hex("#95b3d6"));
  yield; const x = 3.7, z = 3.15;
  yield; k.lathe("oak",x,0,z,[[.27,0],[.32,.42],[.32,.45],[.299,.45],[.248,.021],[0,.021]],32,{tint:OAK,lm:12,rot:true});
  yield; for (const y of [.056,.37]) {
    const r = .27+y*.05/.42;
    k.lathe("steel",x,y,z,[[r,0],[r+.006,0],[r+.009,.028],[r+.003,.028]],32,{tint:BRONZE,lm:5});
  }
  // The florist's jug sits down inside the open tub.
  yield; hydrangeas(k,x,.021,z,3.23,32,hex("#a36167"));
  yield; k.lathe("soil",x,.348,z,[[.28,0],[.159,0]],32,{lm:6});
  yield; for (const i of [-1,1]) fern(k,x+i*.218,.348,z,.38,16+i);
  yield; roundShade(k,x,0,z,.35,.8);
  yield; R.solids.push([x-.36,z-.36,x+.36,z+.36]);
}

/** A few faint marks from the porter's cart and the cups. */
function* years(R: RoomSet): Generator<void, void> {
  const k = R.k;
  yield; onFloor(k,"wheels",5.6,-1.3,6.4,1.3,.12,.7);
  yield; onFloor(k,"path",5.4,-1.2,7.4,1.5,.08,.7);
  yield; for (const [x, z, y] of [[-5, 2.4, 0.38], [7.4, 2.6, 0.38]]) onTop(k, "ring", x + 0.1, y + 0.0004, z + 0.1, 0.36, 0.36, x, 0.7); yield; onTop(k, "hands", 0, 1.0803, -4.2, 6.4, 0.5, 0, 0.5);
}

export const hotel: RoomSpec = {
  id: "hotel", face: "s", h: 5.0, size: 2048, views: { front: 18, back: 14, left: 19 }, sea: { back: 15 }, people, day: 7, exposure: 4.29, deep: .01, outside: 1.3, polish: .68,
  *build(R) {
    const { k, w, d, h } = R, lamp = (p: [number, number, number], q: number) => R.lamp(p, q), IN = [-w / 2, -d / 2, w / 2, d / 2];
    yield; const inn = entrance(R, { frame: LIME, leaf: DEEP, h: 2.8, mat: null });
    yield; const pane = (x:number) => ({x:x-.85,y:.57,w:1.7,h:3.06});
    yield; const sea = [1.7,3.9,6.1,15.9,18.1,20.3].map(pane), street = sea.map(q=>({...q,y:.73,h:2.9}));
    yield; const side = [2.4,5,7.6,10.2].map(pane);
    yield; const L = { mat:"plaster", tint:LIME, skirt:{h:.16,tint:C.putty}, crown:C.cream };
    yield; wall(R,"back",sea,L); yield; wall(R,"front",[inn,...street],L); yield; wall(R,"left",side,L); yield; wall(R,"right",[],L);
    yield; for (const wall of ["front","left","right","back"] as const) R.wall(wall,(_,len)=>{
      for (const [a,b] of wall==="back"?[[0,7.2],[14.8,len]]:[[0,len]]) {
        k.box("lacquer",(a+b)/2,3.8,.021,b-a,.16,.042,{tint:C.cream,lm:8,skip:"n"});
        for (const y of [3.781,3.953]) k.box("lacquer",(a+b)/2,y,.036,b-a,.031,.072,{tint:LIME,lm:8,skip:"n",bevel:.005});
      }
    });
    yield; for(const q of sea) sash(R,"back",q,{pairs:1});
    yield; for(const q of side) sash(R,"left",q,{pairs:1});
    yield; for(const q of street) sash(R,"front",q,{pairs:1});
    // A maple outside each bank of windows. Both shadows leave the middle of the entry open.
    yield; for(const i of [0,3]) yield* leaves(R,"front",{...street[i],w:6.1},{seed:71+i,open:.42,gaps: 1.03,out:1, far: true });
    yield; floor(R,"floorboards",{tint:hex("#644937"),rot:true});
    yield; const wool = (x:number,z:number,a:number,b:number,tint:RGB,y=.004) =>
      k.rect("woolRug",[x,y,z],[a,0,0],[0,0,-b],{tint,lm:19,noCast:true});
    yield; wool(-1.72,7.92,3.44,11.86,hex("#5f2532"));
    yield; for (const s of [-1,1]) for(const [a,b] of [[1.584,.019],[1.535,.039]])
      wool(s*a-b/2,7.92,b,11.86,hex("#b49363"),.0055);
    yield; ceiling(R,{tint:LIME,mat:"boards",lm:8,beams:{gap:1.1,w:.17,h:.26,tint:OAK,uneven:.13}});
    yield; yield* welcome(R); yield; yield* years(R);

    // Dark blue boards under the old gilt letters.
    yield; R.wall("back", () => {
      const X0=7.25, X1=14.75;
      k.rect("beadboard",[X0,0,.02],[X1-X0,0,0],[0,h,0],{tint:hex("#213441"),lm:15});
      for (const x of [X0 - 0.05, X1 + 0.05]) k.box("oak", x, 0, 0.035, 0.1, h, 0.07, { tint: DEEP, lm: 7, bevel: 0.008, skip: "tbn", rot: true });
      const [name, desk] = sign("Harborview Hotel · Reception").split(" · "); raised(R, 11, 3.98, 5.6, 0.56, name.toUpperCase(), [.23,.145,.061], { font: SANS, wt: "900", size: .91, space: .045, deep: 0.03, z: .021, px: 260 }); raised(R, 11, 3.42, 2.4, 0.27, desk.toUpperCase(), [.18,.114,.05], { font: SANS, wt: "900", size: 1.16, space: .08, deep: 0.014, z: .021, px: 420 }); for (const s of [-1, 1]) k.box("brass", 11 + s * 2.05, 3.415, 0.03, 1.2, 0.007, 0.012, { tint: BRASS, lm: 2, skip: "n" });
      const floors = [509,405,301,201].map(start=>Array.from({length:10},(_,i)=>String(start+i)));
      k.at(0,0,.02,0,()=>keyRack(R,11,1.405,floors,{cell:[.31,.325],wood:OAK,tassel:[C.brass,RED,LINEN],back:mul(OAK,.82)}));
      for (const y of [1.39,2.686]) k.box("brass",11,y,.194,3.14,.021,.015,{tint:BRASS,lm:6,bevel:.003});
      k.box("brass",11,2.71,.12,3.16,.037,.24,{tint:BRASS,lm:5,bevel:.004,skip:"n"});
      k.box("glow",11,2.699,.215,3,.01,.02,{tint:[.71,.47,.23],lm:.5,skip:"",noCast:true});
      for (const x of [9.9,11,12.1]) R.lamp([x,2.8,.26],5,[1,.8,.56]);
      for (const x of [8.35, 13.65]) { k.box("oak", x, 1.5, 0.15, 1.1, 0.045, 0.26, { tint: OAK, lm: 12, bevel: 0.006, skip: "" }); k.box("oak", x, 2.12, 0.15, 1.1, 0.045, 0.26, { tint: OAK, lm: 12, bevel: 0.006, skip: "" }); k.box("glow", x, 2.11, 0.06, 0.9, 0.008, 0.014, { tint: [.8, .53, .28], lm: 0.4, skip: "", noCast: true }); R.lamp([x, 2.06, 0.14], 2.4, [1, 0.78, 0.52]); }
      books(k,7.9,8.48,1.545,.15,5,{h:.27,d:.17,calm:true});
      books(k,13.16,13.6,1.545,.15,11,{h:.25,d:.17,calm:true});
      for (const x of [8.52,13.48]) books(k,x-.27,x+.26,2.165,.15,Math.round(x),{h:.22,d:.17,calm:true});
      for (const [x,y] of [[7.99,2.165],[8.7,1.545],[13.93,1.545],[14.01,2.165]]) {
        vase(k,x,y,.15,.28,x<9?C.brass:STONE,1,x<9?"brass":"gloss");
        if(x===8.7||x===14.01)decoratePot(R,x>9);
      }
      // A low cupboard with a bay at one end for luggage left at reception.
      k.box("oak",11,0,.26,6.32,.07,.39,{tint:C.walnut,lm:6,skip:"bn"});
      k.box("oak",11,.07,.27,6.4,.039,.46,{tint:OAK,lm:8,skip:"bn"});
      k.box("oak",11.4,.109,.27,5.6,.711,.46,{tint:mul(OAK,.82),lm:7,skip:"tbn"});
      k.box("oak",7.825,.109,.27,.05,.711,.46,{tint:OAK,lm:7,skip:"tb"});
      suitcase(k,8.231,.278,.09,hex("#78472f"),{w:.527,d:.262,h:.442,y:.111,old:true});
      k.box("marble",11,.82,.28,6.5,.035,.52,{tint:STONE,lm:14,bevel:.006,skip:""});
      for (let i=1;i<8;i++){
        const X=8.2+i*.8;
        k.box("oak",X,.115,.505,.784,.675,.02,{tint:OAK,lm:6,bevel:.004,skip:"n",rot:true,off:[i*.7,i*.3]});
        k.box("brass",X,.716,.531,.117,.017,.032,{tint:BRASS,lm:4,bevel:.005});
      }
      const T = 0.855; k.box("lacquer", 8.5, T, 0.26, 0.44, 0.24, 0.36, { tint: [0.8, 0.8, 0.79], lm: 6, bevel: 0.02 }); k.box("lacquer", 8.5, T + 0.14, 0.445, 0.3, 0.05, 0.02, { tint: [0.05, 0.05, 0.055], lm: 3, skip: "n" }); papers(k, 8.5, T + 0.24, 0.24, 0, 4); trays(k, 9.15, T, 0.27, 0.04, 3, SEA); phone(k, 12.95, T, 0.28, 0.1); books(k, 9.5, 10.0, T, 0.22, 8, { h: 0.27, d: 0.2 }); posy(k, 12.5, T, 0.26, STONE, hex("#f7ead2"), 4, 1.7);
      loanFan(R,10.48,T);
      for (let i=0;i<3;i++) k.box("wool",13.77,T+.063*i,.29,.492,.063,.364,{tint:LINEN,lm:8,bevel:.019,skip:"b"});
      soft(k,"linen",13.77,T+.189,.29,.61,.139,.422,{tint:STONE,e:.38,ev:.6,puff:.008,lm:10});
    });
    yield; spots(k, -3.4, 3.4, 4.45, -6.4, -1, 6, lamp, { power: 11, up: 0.55, tint: BRONZE });
    // The fluted oak desk with its brass foot.
    yield; const Zf = -4.0, Zb = -5.2, top = 1.08; k.box("oak", 0, top - 0.055, (Zf + Zb) / 2 + 0.02, 7.16, 0.055, 1.28, { tint: OAK, lm: 24, bevel: 0.012, skip: "" }); k.box("oak", 0, 0.1, Zb + 0.6, 6.92, top - 0.155, 1.1, { tint: mul(OAK, 0.75), lm: 7, skip: "tb" }); k.box("brass", 0, 0, Zb + 0.6, 6.86, 0.1, 1.08, { tint: mul(BRASS, 0.8), lm: 5, skip: "tb" });
    yield; flutes(k, [-3.5, 0.1, Zf - 0.045], [7, 0, 0], [0, top - 0.155, 0], { mat: "oak", tint: mul(OAK, 1.12), pitch: 0.07, d: 0.035, lm: 13 }); for (const s of [-1, 1]) flutes(k, [s * 3.465, 0.1, s < 0 ? Zb + 0.02 : Zf - 0.02], [0, 0, s < 0 ? 1.16 : -1.16], [0, top - 0.155, 0], { mat: "oak", tint: mul(OAK, 1.12), pitch: 0.07, d: 0.035, lm: 12 });
    yield; for (const y of [.098,.943]) k.box("oak",0,y,-4.002,7.02,.083,.061,{tint:mul(OAK,.84),lm:10,bevel:.006,skip:"n"});
    yield; for (const x of [-3.45,-1.725,0,1.725,3.45]) k.box("oak",x,.181,-4.004,.095,.762,.058,{tint:mul(OAK,.84),lm:10,bevel:.005,skip:"n",rot:true});
    yield; checkIn(R);
    yield; hydrangeas(k,-2.72,top,-4.6,2.35,13,hex("#ce9290"));
    yield; for(const x of [-3.05,3.05]) milkPendant(R,x,2.3,-4.6,1.52,11);
    yield; suitcase(k, 2.75, -2.45, 0.35, SEA, { h: 0.6, pull: true }); yield; backpack(k, 3.42, -2.45, -0.5, hex("#8a6a4a")); R.solids.push([2.5, -2.65, 3.65, -2.25]);
    // The elevators on the east wall.
    yield; R.wall("right", () => {
      const A = 3.55, B = 9.45, T = 3.35; k.box("flatPanel", (A + B) / 2, 0, 0.012, B - A, T, 0.024, { tint: hex("#e4d8c4"), lm: 12, skip: "bn" }); for (const x of [A, B]) k.box("oak", x, 0, 0.03, 0.07, T + 0.06, 0.06, { tint: OAK, lm: 6, bevel: 0.006, skip: "bn", rot: true }); k.box("oak", (A + B) / 2, T, 0.05, B - A + 0.07, 0.07, 0.1, { tint: OAK, lm: 8, bevel: 0.006, skip: "n" }); k.box("glow", (A + B) / 2, T - 0.012, 0.075, B - A - 0.2, 0.01, 0.016, { tint: [5, 3.8, 2.4], lm: 0.4, skip: "", noCast: true }); for (const x of [4.4, 5.6, 7.4, 8.6]) R.lamp([x, T - 0.06, 0.2], 4, [1, 0.8, 0.56]);
      const led = (t: string) => R.pic(0.22, 0.073, (g, a, b) => { g.clearRect(0, 0, a, b); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `${b * 0.86}px 'Colibri Tall', 'Arial Narrow', sans-serif`; g.fillText(t, a / 2, b * 0.55); }, 700, "led" + t); k.at(0, 0, 0.024, 0, () => { lift(R, 5, led("1"), { frame: STONE, tint: [0.60, 0.61, 0.62] }); lift(R, 8, led("3"), { frame: STONE, tint: [0.60, 0.61, 0.62], button: -1 }); sheetSign(R, 6.5, 3.0, 1.5, 0.27, sign("Elevators"), "#f3ead8", "#23394a", { rim: BRASS, px: 460, space: 0.06 }); asters(k,6.5,0,.32,1.95,7); });
      coastMap(R,12.6,2.35,2.65,1.55);
      shipPainting(R,1.8,2.38,1.67,1.27,8);
      brassSconce(R,10.35,2.2); brassSconce(R,14.85,2.2); socket(k,9.95,.35);
    }); R.solids.push([10.55, -1.8, 11, -1.2]);
    // The two parlors. Match the heights of the old seat pads.
    yield; rug(k,-5.5,3,5,4,{mat:"woolRug",ground:hex("#c7ab86"),border:hex("#ad8d66"),line:LINEN});
    yield; caneSofa(k,-7,2,P/2,2,{wood:OAK,linen:C.fir,cane:C.walnut,pillows:[LINEN,RED,SAND]});
    yield; for (const x of [-4.6,-3.4]) k.at(x,0,4.75,P+(x+4)*.12,()=>wingChair(k,0,0),.86);
    yield; drumTable(k,-5,2.4,.62,.38,{mat:"boards",tint:OAK,foot:"oak"});
    yield; cup(k, -5.32, 0.38, 2.2, STONE, { fill: COFFEE, turn: 1 }); yield; cup(k, -5.1, 0.38, 2.72, STONE, { fill: COFFEE, turn: 3 });
    // A long table for anyone with work to do.
    yield; table(k, -10.15, 4.9, P / 2, 2.7, 0.66, OAK, { h: 0.75, legs: OAK }); for (const [z, i] of [[4.35, 0], [5.5, 1]]) caneChair(k, -9.05 - i * 0.12, z, -P / 2 + 0.06 - i * 0.16, { wood: OAK, pad: i ? SAGE : SAND }); yield; laptop(k, -9.98, 0.75, 4.35, P / 2, {}); yield; cup(k, -9.98, 0.75, 4.78, STONE, { fill: COFFEE, turn: 2 }); k.box("linen",-10.2,.75,5.32,.21,.03,.15,{tint:RED,lm:7,bevel:.004}); k.box("paper", -10.05, 0.75, 5.62, 0.2, 0.012, 0.28, { tint: DEEP, lm: 5, skip: "b" }); yield; glass(k, -9.98, 0.75, 5.95, 0.034, 0.12, hex("#c63d4f")); yield; asters(k,-10.3,.75,3.8,.83,5); R.solids.push([-10.6, 3.5, -9.75, 6.3], [-9.4, 4.05, -8.75, 4.65], [-9.5, 5.2, -8.85, 5.8]);
    // A second sofa by the windows and a game of dominoes.
    yield; caneSofa(k, -10.2, -0.9, P / 2, 2.0, { wood: OAK, linen: C.fir, cane: C.walnut, pillows: [SAGE, SEA, RED] }); yield; drumTable(k, -9.0, -0.9, 0.42, 0.4, { tint: STONE }); yield; glass(k, -9.1, 0.4, -0.7, 0.034, 0.12, hex("#e9b64a")); yield; hydrangeas(k,-8.86,.4,-1.05,.86,8); R.solids.push([-10.7, -1.95, -9.7, 0.15], [-9.45, -1.35, -8.55, -0.45]);
    yield; cafeTable(k, 4.1, 5.6, 0.46, { top: "boards", tint: OAK, h: 0.75, iron: BRONZE }); for (const [x, r, c] of [[3.24, P / 2, SAND], [4.96, -P / 2, SAGE]] as [number, number, RGB][]) caneChair(k, x, 5.6, r + 0.05, { wood: OAK, pad: c }); yield; dominoes(R, 4.1, 0.75, 5.6); yield; glass(k, 4.02, 0.75, 5.9, 0.034, 0.12, hex("#c63d4f")); R.solids.push([3.7, 5.2, 4.5, 6.0], [2.98, 5.3, 3.5, 5.9], [4.7, 5.3, 5.22, 5.9]);
    // By the elevators.
    yield; rug(k, 7.8, 3.2, 4.4, 3.6, { mat:"woolRug",ground:SAND,border:C.fir,line:LINEN }); yield; caneSofa(k, 7.2, 4.6, P, 2.2, { wood: OAK, linen: RED, cane:C.walnut, pillows: [SAGE, SEA, SAND] }); yield; caneSofa(k, 9.4, 2.4, -P / 2, 2.2, { wood: OAK, linen: RED, cane:C.walnut, pillows: [RED, STONE, SEA] }); yield; drumTable(k, 7.4, 2.6, 0.6, 0.38, { tint: STONE }); yield; cup(k, 7.62, 0.38, 2.78, SAGE, { fill: COFFEE, turn: 0.4 }); yield; glass(k, 7.7, 0.38, 2.34, 0.034, 0.12, hex("#c63d4f")); yield; hydrangeas(k,7.2,.38,2.5,1.15,7,hex("#eee2b8")); yield; floorLamp(k, 9.55, 4.35, lamp, { power: 9 }); for (const a of [0.4, 2.5, 4.6]) k.tube("brass", [[9.55, 1.42, 4.35], [9.55 + Math.cos(a) * 0.155, 1.57, 4.35 + Math.sin(a) * 0.155]], 0.0025, 4, { tint: BRASS, lm: 1 }); R.solids.push([9.35, 4.15, 9.75, 4.55]);
    // ---- the porter's cart
    yield; luggageCart(k,5.1,-3.1,.28,y=>{
      suitcase(k,-.247,-.132,.033,SEA,{h:.68,w:.397,d:.24,y});
      suitcase(k,-.247,.137,-.047,RED,{h:.52,w:.362,d:.216,y});
      suitcase(k,.224,.016,.095,hex("#875535"),{h:.47,w:.448,d:.264,old:true,y:y+.002});
    },{carpet:RED});
    // The green pair uses the two ends of the old corner seat.
    yield; R.wall("left",()=>hearth(R,14.34));
    yield; wingChair(k,-10.01,-4.73,1.89); yield; wingChair(k,-8.86,-6.79,.58);
    yield; throwRug(k,-8.86,-6.79,.58);
    yield; telescope(k, -6.75, -7.0, P + 0.25); R.solids.push([-7.1, -7.4, -6.4, -6.65]);
    yield; k.at(5.7,0,-6.45,.55,()=>wingChair(k,0,0,0,RED),.91);
    yield; wingChair(k,7.95,-6.45,-.55,RED); yield; throwRug(k,7.95,-6.45,-.55);
    yield; drumTable(k, 6.85, -6.1, 0.34, 0.42, { mat: "boards", tint: OAK, foot: "oak" }); yield; cup(k, 6.76, 0.42, -6.02, STONE, { fill: COFFEE, turn: 2 }); yield; papers(k,6.968,.42,-6.202,.09,4,{w:.158,h:.213,tint:SAND,pic:R.pic(.158,.213,tides,1190)}); R.solids.push([5.25, -6.9, 6.15, -6.0], [7.5, -6.9, 8.4, -6.0], [6.5, -6.45, 7.2, -5.75]);
    // Tea, glasses and leaflets by the street door.
    yield; R.wall("front", () => {
      const T = 0.86; for (const x of [7.8, 14.2]) { k.box("oak", x, T - 0.045, 0.24, 1.5, 0.045, 0.42, { tint: OAK, lm: 14, bevel: 0.006, skip: "" }); k.box("oak", x, 0.22, 0.24, 1.36, 0.03, 0.36, { tint: OAK, lm: 8, bevel: 0.004, skip: "" }); for (const s of [-1, 1]) for (const z of [0.07, 0.41]) k.box("oak", x + s * 0.68, 0, z, 0.045, T - 0.045, 0.045, { tint: OAK, lm: 4, skip: "tb" }); }
      kettle(k,7.47,T,.24,.18,BRASS);
      for (let i=0;i<3;i++) cup(k,7.79+i*.158,T,.26,STONE,{saucer:false,turn:.3});
      for (let i = 0; i < 5; i++) k.box("linen", 7.45, 0.25 + i * 0.045, 0.24, 0.42, 0.045, 0.28, { tint: [WHITE, LINEN, SAND, WHITE, hex("#8fb0b8")][i], lm: 4, bevel: 0.016, skip: "" }); k.lathe("oak", 8.1, 0.25, 0.24, [[0, 0], [0.14, 0], [0.17, 0.1], [0.16, 0.22], [0.15, 0.22], [0.15, 0.03], [0, 0.03]], 22, { tint: OAK, lm: 7, rot: true });
      const D = ["Harbor tours","Lighthouses","Lucia's Trattoria","Bird walks","Bike rentals","Fishing"].map((t, i) => R.pic(0.105, 0.21, tour(t, ["#2f8f94", "#c98a4a", "#2c6e8c", "#3fa0a5", "#7a8f5a", "#1d4f6c"][i], i), 1370)); leaflets(k, 14.2, 1.35, 1.3, 3, 6, [...D, ...D.slice(2), ...D.slice(0, 2), ...D.slice(4), ...D.slice(0, 4)], { wood: OAK }); posy(k, 13.75, T, 0.24, RED, hex("#f7ead2"), 7, 1.6); papers(k, 14.3, T, 0.24, 0.1, 5, { w: .34, h: .24, pic:R.pic(.34,.24,coastChart(),850) }); vase(k, 14.4, 0.25, 0.24, 0.42, STONE, 1, "gloss");
      brassSconce(R,7.8,2.3); sheetSign(R,7.8,1.72,.9,.17,"Afternoon tea","#f3ead8","#23394a",{px:620,rim:BRASS});
    }); R.solids.push([2.4, 7.5, 4.0, 8], [-4.0, 7.5, -2.4, 8]);
    yield; yield* lived(R);
    // ---- lamps, fans, plants
    yield; for (const [x, y, z, r, q] of [[-6.0, 2.6, 2.1, 0.62, 14], [-4.3, 3.05, 3.6, 0.46, 9], [7.0, 2.6, 3.0, 0.62, 14], [8.7, 3.05, 4.0, 0.46, 9]]) milkPendant(R,x,y,z,r*2.7,q,Math.abs(x+6)<.01?4.74:h); yield; fan(R, -5.2, -0.8, { blades: hex("#805537") }); yield; fan(R, 6.6, -0.8, { blades: hex("#805537") }); yield; fan(R, 0, 1.2, { blades: hex("#805537") });
    yield; for(const [x,z,r,seed] of [[10,6.5,.32,2],[3.95,-5.6,.25,4],[10,-6.5,.34,5],[-10.3,7.2,.3,3],[-10.35,1.7,.26,6]]){
      pot(k,x,z,r,r*1.55,seed%2?STONE:DEEP);
      within(k,IN,()=>fern(k,x,r*1.39,z,r*2.65,seed));
    }
    yield; R.solids.push([-10.65,6.85,-9.95,7.55],[-10.7,1.4,-10,2],[3.6,-5.95,4.3,-5.25]);
  },
};
