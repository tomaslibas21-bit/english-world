// Harbor Family Clinic. The line in the floor leads past the waiting area to Dr. Carter.
import { HARBOR as C, milkPendant, sash } from "../maple/in-parts";
import { hydrangeas } from "../maple/in-garden";
import { coastMap, shipPainting } from "../maple/in-art";
import { deskFinishes, printFace } from "../maple/r3-surfaces";
import { suppliesBehindGlass, clinicScreen, headland, painChart, intake, visit, workNote, prescription, supplies, border, thermometer } from "../maple/r-clinic";
import type { Spot } from "@/game/real/folk";
import { bloom, leafShape } from "@/game/real/rooms/art";
import { leaves } from "@/game/real/rooms/boughs";
import { BRASS, WHITE, cup, framed, garrafon, minisplit, pot, socket } from "@/game/real/rooms/furniture";
import { fern } from "@/game/real/rooms/greens";
import { SANS, SERIF, fit, plaque, sign } from "@/game/real/rooms/letters";
import { sink } from "@/game/real/rooms/machines";
import { beamSeats, clock, drapeRail, keys, monitor, notice, papers, pens, phone, sheetSign, swivel, trays, wallScreen } from "@/game/real/rooms/office";
import { door, entrance, floor, wall } from "@/game/real/rooms/parts";
import { bin, camera, cardReader, clipboard, deskThings, evacuation, exitSign, extinguisher, handCard, papers as notes, receipts, spray, vent } from "@/game/real/rooms/details";
import { medFridge } from "../maple/r-pharmacy";
import { gel, sensor, taskLamp } from "@/game/real/rooms/service";
import { domeCeiling, dressings, instruments, midBench, pinboard, pushchair, restShade, wardCurtain, wayLine } from "@/game/real/rooms/clinic-things";
import { hex, mul, type Draw, type RGB, type RoomSpec, type V3 } from "@/game/real/rooms/set";
import { board, rod, round, soft, turned } from "@/game/real/rooms/shapes";
import { type Kit, rng } from "@/game/real/kit";

const LIME=C.chalk, OAK=hex("#bc956e"), SAGE=hex("#728f9b"), DEEP=hex("#385667"), DP="#24425e", MINT=hex("#e6ebe9");
const LINEN=hex("#ede4d9"), STONE=hex("#ebe8df"), CORAL=hex("#b6786d"), STEEL:RGB=[.66,.67,.68], DARK=hex("#283338");
const P=Math.PI;
const people: Spot[] = [
  { who: "sophie", x: -2.3, z: 1.92, rot: 0, move: "talkA", t: 2, wear: { top: "#7fa394", bottom: "#eef0ea", hair: "#231712" } }, { who: "rene", x: -2.05, z: 3.62, rot: P, move: "wait", t: 5, wear: { top: "#eadfc6", bottom: "#56503f" } },
  { who: "ana", x: -7.28, z: -0.45, rot: P / 2, move: "sitTalk", seat: 0.43, t: 3, wear: { top: "#d99a7d" } }, { who: "rosa", x: -7.28, z: 0.62, rot: P / 2, move: "sitTalk", seat: 0.43, t: 6 },
  { who: "luis", x: 5.2, z: 5.38, rot: P, move: "sit", seat: 0.43, t: 2, wear: { top: "#5f7f93", bottom: "#d9cdb4" } }, { who: "maggie", x: 3.4, z: 2.5, rot: P, move: "sit", seat: 0.43, t: 7, wear: { top: "#d6c3a0", bottom: "#6b7a72" } }, { who: "mark", x: -2.65, z: 0.69, rot: -P / 2 - 0.12, move: "sit", seat: 0.45, t: 4, wear: { top: "#efe9db", bottom: "#4a5a66", hair: "#3b2618" } }, { who: "lucy", x: 2.75, z: -0.3, rot: -P / 2, move: "sitTalk", seat: 0.43, t: 8, wear: { top: "#c8a24a", bottom: "#4b5563" } }, { who: "frank", x: 2.75, z: 0.3, rot: -P / 2, move: "sit", seat: 0.43, t: 1, wear: { top: "#8fa3ad", bottom: "#5b5146" } },
  { who: "pili", x: -4.35, z: -4.75, rot: P - 0.1, move: "wait", t: 1, wear: { top: "#7fa394", bottom: "#7fa394" } },
];

export const clinic: RoomSpec = {
  id: "clinic", face: "s", h: 4.1, views: { front: 22, left: 36 }, people, day: 10, exposure: 6.8, polish: 0.53, deep: 0.05, outside: 1.6,  stands: { carter: [1.5, -3.2] },
  *build(R) {
    const { k, w, d }=R, ZX=-1.7, inn=entrance(R,{frame:C.chalk,leaf:DEEP,h:2.6,mat:SAGE});
    // The old roof light over the planter and the windows on the west wall.
    yield; const street=[{x:.9,y:.62,w:4.4,h:2.6},{x:10.7,y:.62,w:4.4,h:2.6}];
    yield; const west=[1.43,5.04,9.86].map(x=>({x,y:1.04,w:1.48,h:2.18}));
    yield; const blue=hex("#a7bdcb"), trim=hex("#8ca5b5");
    yield; const L={mat:"plaster",tint:hex("#f7f5ee"),skirt:{h:.12,tint:trim,mat:"lacquer"},crown:C.chalk,
      dado:{h:1.72,tint:blue,mat:"beadboard",rail:trim}};
    yield; wall(R,"back",[],{...L,dado:{...L.dado,rail:undefined}});
    yield; wall(R,"left",west,L); yield; wall(R,"right",[],L); yield; wall(R,"front",[inn,...street],L);
    yield; for(const [i,q] of [...street,inn].entries()) yield* leaves(R,"front",q,{seed:41+i,open:.34,gaps: 1.2,out:1.1, far: true });
    yield; for(const q of street) sash(R,"front",q,{pairs:3,sill:.2});
    yield; for(const q of west) sash(R,"left",q,{pairs:1,sill:.15});
    yield; floor(R,"linoleum",{tint:hex("#b2b7ba")});
    // Two worn strips lead to the exam rooms.
    yield; const TZ: RGB = [.45,.48,.5]; yield; wayLine(k, [[0.28, 4.9], [0.28, 1.9], [1.5, 0.4], [1.5, -3.2]], 0.066, hex("#668ba4"), TZ, 0.0032, 3); yield; wayLine(k, [[0.42, 4.9], [0.42, 4.2], [1.3, 3.72], [6.1, 3.72], [6.6, 2.9], [6.6, 1.95], [7.4, 1.65]], 0.066, hex("#95a7b3"), TZ, 0.0032, 8); for (const [x, z, r, t, c] of [[1.5, -2.85, 0, "1", "#587f95"], [6.6, 2.35, -0.5, "2", "#778d9e"]] as [number, number, number, string, string][]) k.at(x, 0.0042, z, r, () => k.poly("pic", [0, 0, 0], [1, 0, 0], [0, 0, -1], Array.from({ length: 28 }, (_, i): [number, number] => [Math.cos((i / 28) * P * 2) * 0.17, Math.sin((i / 28) * P * 2) * 0.17]), [], { lm: 12, noCast: true, pic: R.pic(0.34, 0.34, (g, a, b) => { g.fillStyle = c; g.fillRect(0, 0, a, b); g.fillStyle = "#f4f1e6"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, t, a / 2, b * 0.54, a * 0.6, b * 0.62, SANS, "900"); const q = rng(t.charCodeAt(0)); for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(214,206,186,${0.1 + q() * 0.4})`; g.lineWidth = a * (0.004 + q() * 0.014); const X = q() * a, Y = q() * b; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + (q() - 0.5) * a * 0.5, Y + (q() - 0.5) * b * 0.22); g.stroke(); } }, 260) }));
    // West to east above the end of the hall.
    yield; const Q=R.h;
    yield; domeCeiling(R,4.55,.3,1.15,2.6,{tint:C.chalk,power:120,mat:"pressedTin"});
    yield; k.box("lacquer",0,Q-.288,ZX,w,.256,.28,{tint:C.chalk,lm:8,skip:"tbwe"});
    yield; for(const y of [Q-.32,Q-.032]) k.box("lacquer",0,y,ZX,w,.032,.32,{tint:STONE,lm:6,bevel:.005,skip:"we"});
    yield; for (const [x, z, y, c] of [[-1.5, -4.0, Q, "smoke"], [3.4, -3.5, Q, "water"], [-3.2, 1.6, R.h, "smoke"], [2.4, 3.4, R.h, "smoke"]] as [number, number, number, "smoke" | "water"][]) sensor(k, x, y, z, c); yield; camera(k, 0, R.h, 5.2); yield; camera(k, 6.4, Q, -3.2);
    // The exam room. Leave the space over the couch for the three harbor views.
    yield; R.wall("back", () => {
      const X=(x:number)=>x+8;
      for(const [x,w] of [[-5.06,5.88],[1.65,6.84],[6.92,2.16]]){
        k.box("lacquer",X(x),1.69,.011,w,.057,.022,{tint:trim,lm:7,bevel:.003,skip:"n"});
      }
      clock(R,X(-6.55),3.2,.25,{rim:DARK,mat:"lacquer"});
      const fr=(x:number,y:number,a:number,b:number,q:Draw,px=460)=>framed(k,X(x),y,a,b,R.pic(a,b,q,px),C.walnut,{f:.032,mount:.045});
      shipPainting(R,X(-1.74),2.29,1.23,.81,33);
      fr(.075,2.302,1.82,.873,headland(7),568);
      fr(1.9,2.29,1.27,.81,headland(9,false));
      framed(k,X(6.39),2.35,.76,1.12,R.pic(.76,1.12,eyes,500),C.walnut,{f:.027});
      framed(k,X(.09),1.409,1.04,.35,R.pic(1.04,.35,painChart,550),C.walnut,{f:.018});
      k.box("brass",X(4.4),2.14,.012,1.12,.36,.02,{tint:BRASS,lm:5,bevel:.004,skip:"n"});
      k.rect("pic",[X(4.4)-.54,2.155,.0229],[1.08,0,0],[0,.33,0],{pic:R.pic(1.08,.33,plaque("Dr. Carter\nFamily Medicine","#eddebf","#342a1e",{font:SERIF,size:.52,sub:.22,border:"#8a6a2a",worn:.12}),520),lm:9,noCast:true});
      // the blood pressure meter and the sanitizer on the wall
      k.box("lacquer", X(-1.95), 1.52, 0.045, 0.32, 0.2, 0.08, { tint: STONE, lm: 6, bevel: 0.015, skip: "n" }); k.rect("pic-lit", [X(-1.95) - 0.13, 1.57, 0.0862], [0.17, 0, 0], [0, 0.13, 0], { pic: R.pic(0.17, 0.13, pulse, 700), lm: 0.4, noCast: true }); rod(k, "rubber", [[X(-1.83), 1.53, 0.06], [X(-1.8), 1.3, 0.1], [X(-1.7), 1.22, 0.1], [X(-1.6), 1.35, 0.08], [X(-1.62), 1.5, 0.05]], 0.006, { tint: DARK, lm: 1 }); soft(k, "weave", X(-1.62), 1.47, 0.045, 0.16, 0.13, 0.05, { tint: hex("#3f5f73"), lm: 5, e: 0.4 }); k.box("lacquer", X(3.6), 1.18, 0.05, 0.12, 0.24, 0.1, { tint: WHITE, lm: 6, bevel: 0.02, skip: "n" }); k.box("lacquer", X(3.6), 1.14, 0.06, 0.09, 0.04, 0.08, { tint: DEEP, lm: 3, bevel: 0.01, skip: "n" });  supplies(R, X(1.22), 1.02); instruments(k, X(-1.2), 1.33);
      thermometer(R,X(-.668),1.33,.115);
      xray(R,X(5.46),1.66); vent(k,X(-7.2),3.35,.5,.2);
      fr(-7.21,2.31,.45,.56,hands);
      notes(R,X(-6.98),1.4,4,6,{notes:["Flu shots\nTuesday","Order\ngauze","Lab pickup","Office\nhours"]});
      for (const [i,t] of ["Medical School","Family Medicine"].entries())
        framed(k,X(3.21),2.54-i*.5,.48,.34,R.pic(.48,.34,diploma(t),500),C.walnut,{f:.016});
      // the washbasin's cupboards
      k.box("lacquer", X(-4.6), 0.1, 0.4, 3.36, 0.84, 0.62, { tint: C.putty, lm: 7, skip: "tbn" }); k.box("rubber", X(-4.6), 0, 0.38, 3.3, 0.1, 0.52, { tint: [0.05, 0.05, 0.05], lm: 3, skip: "btn" }); for (let i = 0; i < 5; i++) { const x = X(-6.28) + 0.672 * (i + 0.5); k.box("oak", x, 0.13, 0.72, 0.655, 0.79, 0.02, { tint: hex("#a7bcbd"), lm: 7, bevel: 0.004, skip: "n", rot: true, off: [i * 0.7, i * 0.3] }); k.box("brass", x, 0.85, 0.737, 0.18, 0.012, 0.016, { tint: BRASS, lm: 1, skip: "" }); } k.box("marble", X(-4.6), 0.94, 0.4, 3.44, 0.04, 0.72, { tint: STONE, lm: 16, bevel: 0.006, skip: "" }); k.box("marble", X(-4.6), 0.98, 0.03, 3.44, 0.1, 0.03, { tint: STONE, lm: 7, skip: "bn" }); sink(k, X(-5.5), 0.98, 0.4, 0, 0.56);
      k.box("oak", X(-4.6), 1.86, 0.18, 3.4, 0.74, 0.34, { tint: C.putty, lm: 7, bevel: 0.006, skip: "n" });
      for (let i=0; i<5; i++) {
        const first = k.pieces.length;
        k.box("oak",X(-6.28)+.672*(i+.5),1.88,.36,.655,.7,.02,{tint:hex("#a7bcbd"),lm:8,bevel:.004,skip:"n"});
        const panel = k.pieces.slice(first).find(p => p.nor[2]>.99 && p.h>.6);
        if (panel) printFace(panel, R.pic(panel.w,panel.h,suppliesBehindGlass(i),498));
      }
      k.box("glow", X(-4.6), 1.852, 0.26, 3.2, 0.008, 0.02, { tint: [4.8, 4.2, 3.3], lm: 0.4, skip: "", noCast: true }); for (let i = 0; i < 4; i++) R.lamp([X(-5.9) + i * 0.87, 1.8, 0.3], 3, [1, 0.9, 0.76]);
      for(let i=0;i<5;i++){
        const u=X(-6.28)+.672*(i+.5);
        for(const [Y,Z,H] of [[.16,.731,.73],[1.91,.371,.64]]){
          for(const a of [-1,1]){
            k.box("oak",u+a*.293,Y,Z,.043,H,.014,{tint:hex("#a1b5b6"),lm:6,skip:"n"});
            k.box("oak",u,Y+(a===1?H-.043:0),Z,.543,.043,.014,{tint:hex("#a1b5b6"),lm:6,skip:"n"});
          }
        }
        k.tube("brass",[[u+(i%2?-.236:.236),1.988,.37],[u+(i%2?-.236:.236),1.988,.409]],.012,8,{tint:BRASS,lm:2});
        soft(k,"brass",u+(i%2?-.236:.236),1.97,.412,.035,.035,.031,{e:1,tint:BRASS,lm:3,seg:8,rows:4});
      }
      for (const [i, c] of [hex("#6f9f86"), hex("#5b83a6"), hex("#d9b25a")].entries()) { k.box("lacquer", X(-3.72) + i * 0.27, 0.98, 0.32, 0.24, 0.12, 0.13, { tint: c, lm: 4, bevel: 0.004 }); k.box("linen", X(-3.72) + i * 0.27, 1.095, 0.32, 0.1, 0.03, 0.05, { tint: [0.62, 0.72, 0.8], lm: 2, bevel: 0.01 }); } for (let i = 0; i < 4; i++) { k.lathe("pane", X(-4.75) + i * 0.15, 0.98, 0.26, [[0.05, 0], [0.052, 0.13]], 14, { lm: 0.4, noCast: true }); k.lathe("linen", X(-4.75) + i * 0.15, 0.985, 0.26, [[0, 0], [0.046, 0], [0.046, 0.05 + (i % 3) * 0.025], [0, 0.055 + (i % 3) * 0.025]], 12, { tint: [WHITE, [0.86, 0.72, 0.5], WHITE, [0.7, 0.8, 0.85]][i] as RGB, lm: 3 }); k.lathe("steel", X(-4.75) + i * 0.15, 1.11, 0.26, [[0.055, 0], [0.055, 0.016], [0.012, 0.02], [0.012, 0.035], [0, 0.037]], 14, { tint: STEEL, lm: 2 }); } k.lathe("gloss", X(-5.05), 0.98, 0.24, [[0.035, 0], [0.036, 0.12], [0.012, 0.145], [0.012, 0.165], [0, 0.168]], 14, { tint: hex("#e6eee4"), lm: 3 }); rod(k, "lacquer", [[X(-5.05), 1.145, 0.24], [X(-5.05), 1.17, 0.24], [X(-5.05), 1.17, 0.3]], 0.006, { tint: WHITE, lm: 1 }); spray(k, X(-5.98), 0.98, 0.5, 0.4, hex("#4f8fa8")); k.box("lacquer", X(-5.5), 1.38, 0.065, 0.28, 0.36, 0.13, { tint: WHITE, lm: 7, bevel: 0.012, skip: "n" }); k.grid("linen", [[1.392, 0.075], [1.35, 0.08], [1.29, 0.1]].map(([y, z]) => [-0.1, 0, 0.1].map((x): V3 => [X(-5.5) + x, y, z])).reverse(), { tint: [0.92, 0.92, 0.9], lm: 5 }); clipboard(R, X(-3.05), 1.0, 0.45, 0.2, { title: "Cleaning log" }); hydrangeas(k,X(-6.1),.98,.25,.92,14,SAGE);
      minisplit(k, X(-3.3), 3.3);
    });
    yield; medFridge(R, 7.42, -5.66, 0); R.solids.push([7.05, -6, 7.8, -5.3]); { const S = { tint: STEEL, lm: 4 }; for (const [x, z, t, w] of [[3.35, -5.7, hex("#b3322c"), "Biohazard\nWaste"], [-2.95, -5.0, [0.75, 0.76, 0.77] as RGB, ""]] as [number, number, RGB, string][]) { if (!w) { bin(R, x, z, 0, "pedal"); continue; } bin(R, x, z, 0, "pedal", t); k.rect("pic", [x - 0.08, 0.22, z + 0.152], [0.16, 0, 0], [0, 0.13, 0], { lm: 6, noCast: true, pic: R.pic(0.16, 0.13, plaque(w, "#f7d64a", "#1d1a14", { font: SANS, size: 0.34, border: null, worn: 0 }), 500) }); }
      // the stand for a drip, its bag half empty
      k.at(-0.9, 0, -5.42, 0.3, () => { for (let i = 0; i < 5; i++) { const a = (i / 5) * P * 2; k.tube("steel", [[0, 0.09, 0], [Math.cos(a) * 0.26, 0.055, Math.sin(a) * 0.26]], 0.011, 7, S); soft(k, "rubber", Math.cos(a) * 0.26, 0, Math.sin(a) * 0.26, 0.03, 0.05, 0.05, { tint: DARK, lm: 1, e: 1, seg: 9, rows: 6 }); } k.tube("steel", [[0, 0.08, 0], [0, 1.95, 0]], 0.0125, 9, S); rod(k, "steel", [[-0.13, 1.99, 0], [-0.1, 1.94, 0], [0, 1.95, 0], [0.1, 1.94, 0], [0.13, 1.99, 0]], 0.005, { ...S, seg: 6 }); k.grid("pane", [0, 0.3, 1].map((v) => [-1, -0.5, 0.5, 1].map((u): V3 => [0.11 + u * 0.05, 1.66 + v * 0.23, 0.018 * (1 - u * u) * (1.2 - v)])), { lm: 0.4, noCast: true }); k.grid("gloss", [0, 0.5].map((v) => [-1, -0.5, 0.5, 1].map((u): V3 => [0.11 + u * 0.045, 1.664 + v * 0.23, 0.012 * (1 - u * u)])), { tint: [0.72, 0.84, 0.86], lm: 3 }); k.box("paper", 0.11, 1.74, 0.017, 0.06, 0.06, 0.001, { tint: WHITE, lm: 3, skip: "nb" }); k.tube("rubber", [[0.11, 1.66, 0], [0.1, 1.35, 0.03], [0.04, 1.0, 0.04], [0.02, 1.25, 0.03]], 0.0025, 5, { tint: [0.8, 0.85, 0.86], lm: 1 }); }); }
    yield; yield* couch(k, R); yield; yield* desk(k, R); yield; taskLamp(R, 5.503, 0.755, -5.399, -0.7, WHITE); yield; deskThings(k, 4.36, 0.755, -5.42, 0, ["stamp"]); k.at(5.05, 0.755, -5.38, 0.2, () => { round(k, "oak", 0, 0, 0, 0.07, 0.014, { tint: OAK, lm: 5, seg: 18 }); k.tube("brass", [[0, 0.014, 0], [0, .167, 0]], .004, 6, {tint:BRASS,lm:1});
      // The arms on this little stand also hold the two halves of the lung model.
      for(const side of [-1,1]){
        k.tube("brass",[[0,.087,0],[side*.031,.087,0],[side*.031,.109,0]],.0033,7,{tint:BRASS,lm:2});
        rod(k,"gloss",[[0,.177,.015],[side*.017,.16,.022],[side*.038,.149,.024]],.005,{tint:C.cream,lm:2,seg:7});
      }
      k.lathe("gloss",0,.164,.015,[[.008,0],[.008,.078],[.006,.082],[0,.082]],10,{tint:C.cream,lm:3});
      k.tube("brass",[[0,.164,0],[0,.172,.016]],.004,6,{tint:BRASS,lm:2});
      soft(k, "gloss", -0.032, 0.09, 0, 0.055, 0.13, 0.05, { tint: hex("#c9605a"), lm: 4, e: 0.9, seg: 14, rows: 8 }); soft(k, "gloss", 0.032, 0.09, 0, 0.055, 0.12, 0.05, { tint: hex("#b9524e"), lm: 4, e: 0.9, seg: 14, rows: 8 }); }); yield; stoolLow(k, 2.75, -5.05); yield; wheelchair(k, -2.3, -2.36, P - 0.28); yield; dressings(R, 3.02, -3.95, -0.42, { tint: MINT });
    // The short return screens the couch from the basin. Hang the front clear of Carter's approach.
    yield; {
      const top = 2.61, rail = top + 0.41, z = -3.13, cloth: RGB = [0.83, 1.54, 1.84];
      drapeRail(R, rail, [[-2.6, -5.97], [-2.6, z], [3.66, z]]);
      wardCurtain(k, -2.6, -5.95, -P / 2, 2.82, top, cloth, 2, 9);
      wardCurtain(k, -2.6, z, 0, 1.55, top, cloth, 9, 5);
      wardCurtain(k, 2.5, z, 0, 1.14, top, cloth, 8, 4);
      R.solids.push([-2.66, -5.95, -2.54, z], [-2.6, z - 0.06, -1.05, z + 0.06], [2.5, z - 0.06, 3.64, z + 0.06]);
      // Face the rail itself so it can never cross the name on the way in.
      k.box("lacquer", 0.5, rail - 0.12, z + 0.04, 3.86, 0.65, 0.06, { tint: DEEP, lm: 8, skip: "" });
      k.rect("pic", [-1.41, rail - 0.1, z + 0.071], [3.82, 0, 0], [0, 0.61, 0], {
        pic: R.pic(3.82, 0.61, plaque("Harbor Family Clinic\nExam Room 1", DP, "#fff8e8", { font: SERIF, size: 0.6, sub: 0.235, worn: 0.09 }), 420), lm: 10, noCast: true });
    }
    // Waiting room.
    yield; R.wall("left",()=>{
      coastMap(R,4,2.46,1.29,.87,"Maple Harbor");
      framed(k,8.15,2.48,1.62,1,R.pic(1.62,1,headland(5,true),422),C.walnut,{f:.038,mount:.076});
    });
    yield; longBench(k, -7.36, 0.3, P / 2, 2.8); yield; round(k, "oak", -6.3, 0.36, 0.08, 0.36, 0.035, { tint: OAK, lm: 18, seg: 36 }); k.lathe("oak", -6.3, 0, 0.08, [[0.22, 0], [0.2, 0.36]], 30, { tint: mul(OAK, 0.9), lm: 9, rot: true }); yield; round(k, "marble", -6.32, 0.27, 0.62, 0.24, 0.03, { tint: STONE, lm: 16, seg: 32 }); k.lathe("lacquer", -6.32, 0, 0.62, [[0.16, 0], [0.16, 0.01], [0.018, 0.02], [0.018, 0.27]], 20, { tint: DARK, lm: 5 }); const mag = R.pic(0.21, 0.28, (g, a, b) => { headland(37)(g,a,b*.7); g.fillStyle = DP; g.fillRect(0, b * 0.7, a, b * 0.3); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "COAST", a / 2, b * 0.85, a * 0.8, b * 0.17, SERIF, "700"); }, 420); yield; papers(k, -6.36, 0.395, 0.0, 1.9, 4, { pic: mag, h: 0.28, seed: 4 }); yield; pot(k, -6.3, 0.66, 0.05, 0.08, CORAL, { y: 0.3, mat:"gloss" }); yield; fern(k, -6.3, 0.375, 0.66, 0.17, 7); yield; waterCooler(k,-7.4,-3.2,P/2);
    // ---- the reception, the children's corner
    yield; yield* reception(k, R); yield; gel(R, 1.62, 1.05, 5.25, { post: true, rot: P }); R.solids.push([1.45, 5.05, 1.8, 5.45]); yield; bin(R, -4.55, 5.45, P, "sorted"); R.solids.push([-5.1, 5.2, -4.0, 5.7]); yield; folders(R, -3.5, 1.84, P / 2); yield; waterCooler(k,-3.85,2.75,0); yield; yield* kids(k, R);
    // ---- the planted island and the seats round it
    yield; yield* island(k, R); yield; waitingSeats(k, 4.3, 2.5, P, 4, { wood: OAK, pad: SAGE, w: 0.6 }); yield; waitingSeats(k, 4.9, 5.32, P + 0.02, 3, { wood: OAK, pad: hex("#7d9ca6"), w: 0.6 }); R.solids.push([3.95, 5.02, 5.85, 5.75]); yield; midBench(R, -2.6, 0.3, P / 2, 1.5, { wood: OAK, pad: SAGE }); yield; pushchair(R, -5.75, 2.25, 2.3, hex("#46606b"), hex("#d9cfb8")); yield; yield* bags(k); yield; waitingSeats(k, 2.75, 0.3, -P / 2, 4, { wood: OAK, pad: hex("#72919b"), w: 0.6 });
    // ---- the wall with the second consulting room
    yield; door(R, "right", 7.6, 1.15, 2.2, blue, C.chalk); R.wall("right", () => {
      sheetSign(R,7.6,2.53,1.05,.2,"Exam Room 2",DP,"#f7f4ea",{font:SANS,px:420});
      framed(k,3.69,2.42,.79,1.12,R.pic(.79,1.12,notice("How do you feel?",[
        "Sore throat","Cough or fever","Headache","Earache","Runny or stuffy nose","Stomachache","Back pain","Body aches","Dizzy or tired"
      ],{band:DP,dots:true,foot:"Tell Dr. Carter"}),495),C.walnut,{f:.022});
      framed(k,5.56,2.35,.68,.94,R.pic(.68,.94,lungs,440),C.walnut,{f:.018}); socket(k,5.6,.35);
      shipPainting(R,1.52,2.51,1.88,1.14,16);
      minisplit(k,11.2,2.86);
      wallScreen(k, 9.72, 3.0, 1.2, 0.4, R.pic(1.2, 0.4, (g, a, b) => { g.fillStyle = "#234258"; g.fillRect(0, 0, a, b); g.fillStyle = "#eaf3e6"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "Exam Room 1", a / 2, b * 0.36, a * 0.88, b * 0.26, SANS, "800"); g.fillStyle = "#b9d6b0"; fit(g, "Now serving 14", a / 2, b * 0.72, a * 0.6, b * 0.3, SANS, "800"); }, 380), { glow: [0.8, 0.8, 0.8] });
      const N = (t: string, l: string[], o: object = {}) => notice(t, l, { band: DP, ...o }); pinboard(R, 9.85, 2.266, 1.2, 0.84, OAK, [[-0.4, 0.17, 0.28, 0.4, 0.05, N("Office hours", ["Mon–Fri|8 a.m. – 5 p.m.", "Sat|9 a.m. – noon"], { bg: "#efe2bf", band: "#9a8a62" })], [-0.36, -0.14, 0.3, 0.38, -0.04, N("Vaccines", ["Flu", "Tetanus", "Measles"], { bg: "#f1ead2" })], [-0.05, 0.12, 0.32, 0.44, -0.03, N("Where does it hurt?", ["Head or ears", "Throat or back", "Stomach"], { bg: "#f6efd9", band: "#b8573a", dots: true })], [0.02, -0.2, 0.3, 0.32, 0.07, sprig(2)], [0.34, 0.16, 0.3, 0.4, 0.04, N("Classes", ["First aid", "Tuesday|6 p.m."], { bg: "#fbf6e6", band: "#4a7f9a" })], [0.4, -0.2, 0.21, 0.26, -0.09, N("Lost", ["Gray kitten", "555-0134"], { bg: "#fdf8ea", band: "#c8566a" })], [0.18, -0.02, 0.2, 0.13, 0.12, N("Lab", ["Pick up"], { bg: "#f7e07a", band: "#d9b83a" })]]);
    }); yield; scale(R, 6.9, -1.25, -P / 2);
    yield; R.wall("front", () => { socket(k, 9.35, 1.25, "switch"); exitSign(R, 8, 2.86, { w: 0.44 }); extinguisher(R, 10.38); evacuation(R, 5.78, 2.19); sheetSign(R, 8, 3.34, 2.08, .34, "Feel better!", DP, "#fff8e8", { px: 340 }); });
    // ---- lamps and plants
    yield; for(const [x,z] of [[-5.2,-4.2],[0,-4.2],[5.2,-4.2],[-4.8,.32],[.55,.32],[6.55,.32],[-4.8,3.6],[.55,3.6],[5.2,3.6]])
      milkPendant(R,x,3.48,z,.97,26);
    yield; for(const [i,x] of [-7.2,7.2,-4.4].entries()){
      const z=[5.1,5,4.3][i];
      pot(k,x,z,.27,.45,i===1?SAGE:STONE,{mat:"gloss"});
      fern(k,x,.412,z,i===2?.62:.5,i+4);
    }
    yield; for(const [i,x] of [-6.4,4.1,6.25].entries()) k.with({pc:true},()=>{
      pot(k,x,5.865,.069,.112,i%2?SAGE:STONE,{mat:"gloss",y:.62});
      fern(k,x,.721,5.865,.2,i+4);
    });
    // The full-size key rows leave the phone's exposed key bed in deep shade.
    yield; deskFinishes(R,{keyLift:[2.8,3.1,4.2]});
  },
};
function waterCooler(k:Kit,x:number,z:number,rot:number) {
  garrafon(k,x,z,rot,{stand:OAK,clear:true});
  k.at(x,0,z,rot,()=>{
    k.lathe("gloss",0,.91,0,[[.14,0],[.139,.004],[.052,.004],[.049,0]],20,{tint:WHITE,lm:6});
    k.box("brass",-.202,.47,0,.044,.036,.058,{tint:BRASS,lm:3,bevel:.004});
    k.lathe("gloss",-.226,.463,0,[[0,0],[.043,0],[.044,.008],[.044,.086],[.041,.09],[0,.09]],14,{tint:C.chalk,lm:4});
    k.lathe("paper",-.226,.553,0,[[.029,0],[.033,.135],[.038,.154],[.036,.156],[.031,.15],[.026,.061],[0,.061]],14,{tint:WHITE,lm:4});
    for(let i=0;i<5;i++)k.lathe("paper",-.226,.665+i*.008,0,[[.033,0],[.037,.001],[.037,.003],[.033,.004]],14,{tint:C.cream,lm:2});
  });
}
// The exam couch has a raised head and a blue pad.
function* couch(k: Kit, R: Parameters<RoomSpec["build"]>[0]): Generator<void, void> {
  k.at(-0.1, 0, -5.2, 0, () => { k.box("lacquer", 0, 0.08, 0, 1.86, 0.5, 0.6, { tint: C.putty, lm: 8, skip: "tb" }); k.box("rubber", 0, 0, 0, 1.78, 0.08, 0.5, { tint: [0.05, 0.05, 0.05], lm: 3, skip: "tb" }); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { k.box("lacquer", -0.62 + i * 0.62, 0.11 + j * 0.235, 0.308, 0.6, 0.22, 0.016, { tint: C.chalk, lm: 7, bevel: 0.004, skip: "n" }); k.box("brass", -0.62 + i * 0.62, 0.27 + j * 0.235, 0.322, 0.14, 0.01, 0.014, { tint: BRASS, lm: 1, skip: "" }); } k.box("steel", 0, 0.58, 0, 1.96, 0.03, 0.7, { tint: STEEL, lm: 5, skip: "" });
    soft(k, "leather", 0.3, 0.61, 0, 1.46, 0.11, 0.74, { tint: DEEP, lm: 13, e: 0.16, ev: 0.4, seg: 32, rows: 7 }); k.at(-0.43, 0.63, 0, 0, () => soft(k, "leather", -0.3, 0.0, 0, 0.64, 0.11, 0.74, { tint: DEEP, lm: 13, e: 0.18, ev: 0.4, seg: 32, rows: 7, at: (p) => { const c = Math.cos(0.62), s = Math.sin(0.62); return [p[0] * c + p[1] * s, -p[0] * s + p[1] * c, p[2]]; } }));
    // (paper over the pad, up the raised end)
    const y = 0.73; k.grid("linen", [[1.046, y - 0.36], [1.05, y - 0.2], [1.043, y - 0.03], [1.02, y - 0.002], [0.98, y + 0.004], [0.5, y + 0.005], [-0.36, y + 0.005], [-0.5, y + 0.062], [-0.95, y + 0.385]].map(([X, Y]) => [-0.27, -0.09, 0.09, 0.27].map((Z): V3 => [X, Y + 0.012, Z])), { tint: [0.95, 0.95, 0.93], lm: 10, flip: true }); k.at(-1.03, 1.12, 0, 0, () => { k.tube("linen", [[0, 0, -0.29], [0, 0, 0.29]], 0.05, 16, { tint: [0.95, 0.95, 0.93], lm: 6 }); for (const s of [-1, 1]) k.box("steel", 0.03, -0.09, s * 0.31, 0.1, 0.11, 0.012, { tint: STEEL, lm: 2, skip: "" }); });
    // The bolster rests on the same incline as the last panel of paper.
    const a = Math.atan2(0.323, 0.45), c = Math.cos(a), s = Math.sin(a);
    soft(k, "linen", -0.25, 0, 0, 0.3, 0.1, 0.46, { tint: WHITE, lm: 9, e: 0.5, ev: 0.6, seg: 24, rows: 7,
      at: ([u, v, z]) => [-0.5 + u * c + v * s, y + 0.074 - u * s + v * c, z] }); });
  // The step at the side of the couch.
  yield; k.at(0.18, 0, -4.62, 0.04, () => { k.box("oak", 0, 0.2, 0, 0.52, 0.03, 0.34, { tint: OAK, lm: 8, bevel: 0.006, skip: "" }); k.box("rubber", 0, 0.2305, 0, 0.46, 0.004, 0.28, { tint: [0.1, 0.11, 0.11], lm: 5 }); for (const s of [-1, 1]) k.box("oak", s * 0.23, 0, 0, 0.03, 0.2, 0.32, { tint: mul(OAK, 0.9), lm: 4, skip: "tb" }); }); R.solids.push([-0.12, -4.84, 0.48, -4.42]);
  // the lamp on its bent arm, and the little cart with instruments
  yield; k.lathe("steel", 1.12, 0, -5.55, [[0.17, 0], [0.17, 0.02], [0.03, 0.035], [0.014, 0.05], [0.014, 1.1]], 20, { tint: STEEL, lm: 6 }); yield; rod(k, "steel", [[1.12, 1.1, -5.55], [1.12, 1.55, -5.55], [1.0, 1.86, -5.42], [0.78, 1.9, -5.3], [0.66, 1.78, -5.24]], 0.012, { tint: STEEL, lm: 4, seg: 8 }); yield; turned(k, "lacquer", [0.7, 1.84, -5.26], [0.6, 1.66, -5.2], [[0,0],[0.02, 0], [0.05, 0.25], [0.085, 1],[.08,1],[.045,.25],[0,.25]], 20, { tint: WHITE, lm: 6 }); yield; soft(k, "glow", 0.612, 1.655, -5.207, 0.1, 0.04, 0.1, { tint: [4.5, 4.2, 3.7], lm: 0.4, e: 1, noCast: true }); R.lamp([0.59, 1.6, -5.19], 5, [1, 0.93, 0.82]);
  yield; k.at(-1.62, 0, -5.45, 0, () => { for (const y of [0.3, 0.78]) { k.box("steel", 0, y, 0, 0.46, 0.015, 0.36, { tint: STEEL, lm: 7, skip: "" }); for (const s of [-1, 1]) k.box("steel", 0, y + 0.015, s * 0.175, 0.46, 0.03, 0.006, { tint: STEEL, lm: 2, skip: "b" }); } for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { k.tube("steel", [[a * 0.22, 0.05, b * 0.17], [a * 0.22, 0.86, b * 0.17]], 0.009, 7, { tint: STEEL, lm: 2 }); soft(k, "rubber", a * 0.22, 0, b * 0.17, 0.03, 0.055, 0.055, { tint: DARK, lm: 1, e: 1, seg: 10, rows: 6 }); } k.box("lacquer", -0.09, 0.795, 0, 0.18, 0.05, 0.22, { tint: hex("#4f7f90"), lm: 4, bevel: 0.01 }); k.lathe("steel", 0.12, 0.795, 0.03, [[0.06, 0], [0.08, 0.03], [0.082, 0.035], [0.06, 0.008], [0, 0.004]], 18, { tint: STEEL, lm: 4 }); k.box("lacquer", 0.1, 0.315, 0, 0.18, 0.2, 0.18, { tint: hex("#d9b02f"), lm: 4, bevel: 0.012 }); k.box("lacquer", -0.12, 0.315, 0, 0.16, 0.1, 0.24, { tint: MINT, lm: 3, bevel: 0.006 }); });
}
// Bags and a folded jacket left beside the seats.
function* bags(k: Kit): Generator<void, void> {
  k.at(5.93, 0, 2.62, 0.3, () => { soft(k, "weave", 0, 0, 0, 0.32, 0.27, 0.17, { tint: hex("#cdb78c"), lm: 7, e: 0.45, ev: 0.5, seg: 22, rows: 8 }); for (const s of [-1, 1]) rod(k, "weave", [[-0.08, 0.24, s * 0.05], [-0.06, 0.4, s * 0.03], [0.06, 0.4, s * 0.03], [0.08, 0.24, s * 0.05]], 0.007, { tint: hex("#a98f66"), lm: 1 }); soft(k, "gloss", -0.06, 0.17, 0, 0.15, 0.15, 0.14, { tint: hex("#c9b45f"), lm: 3, e: 1, seg: 14, rows: 8 }); for (let i = 0; i < 4; i++) k.tube("leafy", [[0.06 + i * 0.015, 0.2, 0.02 - i * 0.012], [0.1 + i * 0.03, 0.44 + (i % 2) * 0.05, 0.01 - i * 0.02]], 0.009, 6, { tint: [0.3, 0.45, 0.16], lm: 1 }); });
  yield; k.at(-2.57, 0.468, -0.05, 1.9, () => { soft(k, "weave", 0, 0, 0, 0.28, 0.13, 0.36, { tint: hex("#6b4a3a"), lm: 7, e: 0.45, ev: 0.5, seg: 22, rows: 8 }); soft(k, "weave", 0, 0.1, 0.05, 0.19, 0.05, 0.17, { tint: hex("#7d5946"), lm: 5, e: 0.4, seg: 16, rows: 6 }); rod(k, "weave", [[-0.09, 0.1, -0.15], [-0.17, 0.06, -0.05], [-0.18, 0.015, 0.12]], 0.012, { tint: hex("#4a3228"), lm: 1 }); });
  yield; for (const [i, y] of [0.0, 0.018, 0.034].entries()) k.at(-2.6, 0.42 + y, -0.32, 0.06 - i * 0.05, () => soft(k, "weave", 0, 0, 0, 0.34 - i * 0.012, 0.026, 0.23 - i * 0.01, { tint: mul(hex("#8d9aa6"), 1 - i * 0.03), lm: 6, e: 0.3, ev: 0.8, seg: 20, rows: 5 }));
}
// Dr. Carter's desk.
function* desk(k: Kit, R: Parameters<RoomSpec["build"]>[0]): Generator<void, void> {
  k.box("oak", 4.8, 0.72, -5.1, 1.6, 0.035, 0.78, { tint: OAK, lm: 18, bevel: 0.008, skip: "" }); for (const x of [4.06, 5.54]) for (const z of [-5.43, -4.77]) turned(k, "oak", [x, 0, z], [x + (x < 5 ? 0.04 : -0.04), 0.72, z + (z < -5 ? 0.03 : -0.03)], [[0.014, 0], [0.026, 1]], 10, { tint: OAK, lm: 4 }); k.box("oak", 5.28, 0.44, -5.1, 0.42, 0.28, 0.62, { tint: mul(OAK, 0.92), lm: 6, bevel: 0.006, skip: "t" }); for (const y of [0.46, 0.59]) k.box("lacquer", 5.28, y, -4.785, 0.4, 0.12, 0.014, { tint: MINT, lm: 5, bevel: 0.003, skip: "n" });
  yield; restShade(k, "oak", { x: 4.8, z: -5.1, w: 1.6, d: 0.78, y: 0.755, b: 0.008, tint: OAK, lm: 18 }, [[4.62, -5.24, 0.22, 0.16], [4.574, -4.95, 0.42, 0.14], [5.285, -4.926, 0.21, 0.3], [5.502, -5.2, 0.07, 0.07], [4.098, -4.96, 0.12, 0.12], [4.14, -5.3, 0.1, 0.1], [5.279, -5.294, 0.26, 0.32], [5.05, -5.38, 0.13, 0.13]]);
  yield; monitor(k, 4.62, 0.755, -5.24, 0, { w: 0.52, glow: [.37,.4,.42], pic: R.pic(0.52, 0.3, clinicScreen(), 1240) }); yield; keys(k, 4.574, 0.755, -4.95, 0, [0.72, 0.72, 0.7]); yield; papers(k, 5.285, 0.755, -4.926, -0.036, 4, { pic: R.pic(0.21, 0.297, prescription, 1600), seed: 3 }); yield; pens(k, 5.502, 0.753, -5.2, DEEP, 4); yield; cup(k, 4.098, 0.755, -4.96, SAGE, { fill: [0.35, 0.2, 0.05], turn: 2 }); yield; pot(k, 4.14, -5.3, 0.06, 0.1, STONE, { y: 0.755, mat:"gloss" }); yield; fern(k,4.14,.85,-5.3,.16,5); yield; trays(k, 5.279, 0.751, -5.294, 0, 2, DEEP); yield; swivel(k, 4.8, -4.36, P - 0.35, { tint: DEEP, frame: [0.7, 0.7, 0.7] });
  yield; papers(k,5.03,.755,-4.931,.018,3,{pic:R.pic(.196,.29,visit,1550),w:.196,h:.29,seed:8});
  yield; papers(k,4.272,.755,-4.961,.024,2,{pic:R.pic(.164,.236,workNote,1580),w:.164,h:.236,seed:4});
}
const stoolLow = (k: Kit, x: number, z: number) => { round(k, "leather", x, 0.52, z, 0.2, 0.075, { tint: DEEP, lm: 12, seg: 28 }); k.lathe("steel", x, 0, z, [[0.2, 0], [0.2, 0.02], [0.03, 0.045], [0.022, 0.06], [0.022, 0.52]], 20, { tint: STEEL, lm: 5 }); };
/** The wheelchair, waiting for whoever needs it. */
function wheelchair(k: Kit, x: number, z: number, rot: number) { const S = { tint: STEEL, lm: 3 }, hoop = (X: number, y: number, Z: number, r: number, t: number, m: string, c: RGB, n = 32) => k.tube(m, Array.from({ length: n + 1 }, (_, i): V3 => [X, y + Math.sin((i / n) * P * 2) * r, Z + Math.cos((i / n) * P * 2) * r]), t, 7, { tint: c, lm: 3 }); k.at(x, 0, z, rot, () => { for (const s of [-1, 1]) { hoop(s * 0.3, 0.3, -0.06, 0.285, 0.015, "rubber", [0.05, 0.05, 0.055]); hoop(s * 0.335, 0.3, -0.06, 0.25, 0.007, "steel", STEEL); 
    // The spokes, hub and bracket stay on the chair on phones too.
    for(let i=0;i<9;i++){
      const a=i/9*P*2,dy=Math.sin(a),dz=Math.cos(a);
      k.tube("steel",[[s*.305,.3,-.06],[s*.3,.3+dy*.275,-.06+dz*.275]],.0022,4,{...S,lm:1});
      if(i%3===0)k.tube("steel",[[s*.3,.3+dy*.25,-.06+dz*.25],[s*.335,.3+dy*.25,-.06+dz*.25]],.004,5,S);
    }
    turned(k,"steel",[s*.23,.3,-.06],[s*.345,.3,-.06],[[.018,0],[.018,.97],[.015,1],[0,1]],8,S);
    k.tube("steel",[[s*.23,.3,-.21],[s*.23,.3,-.06],[s*.23,.49,.09]],.012,7,S);
    // Each front caster turns on a pin below the fork.
    hoop(s*.22,.071,.36,.055,.016,"rubber",[.05,.05,.055],18);
    turned(k,"lacquer",[s*.208,.071,.36],[s*.232,.071,.36],[[0,0],[.043,0],[.043,1],[0,1]],16,{tint:SAGE,lm:3});
    turned(k,"steel",[s*.2,.071,.36],[s*.255,.071,.36],[[0,0],[.011,.03],[.011,.97],[0,1]],10,S);
    k.tube("steel",[[s*.225,.157,.34],[s*.246,.151,.34],[s*.246,.123,.344],[s*.246,.071,.36]],.007,6,S);
    rod(k, "steel", [[s * 0.23, 0.95, -0.36], [s * 0.23, 0.9, -0.28], [s * 0.23, 0.5, -0.22], [s * 0.23, 0.12, -0.2]], 0.012, { ...S, seg: 8 }); k.tube("rubber", [[s * 0.23, 0.95, -0.45], [s * 0.23, 0.95, -0.34]], 0.017, 8, { tint: DARK, lm: 1 }); rod(k, "steel", [[s * 0.23, 0.5, -0.22], [s * 0.23, 0.48, 0.2], [s * 0.225, 0.4, 0.3], [s * 0.21, 0.13, 0.42]], 0.012, { ...S, seg: 8 }); k.tube("steel", [[s * 0.23, 0.46, 0.22], [s * .225, .157, .34]], 0.01, 7, S); rod(k, "steel", [[s * 0.235, 0.68, -0.25], [s * 0.24, 0.69, 0.1], [s * 0.24, 0.62, 0.18], [s * 0.23, 0.48, 0.18]], 0.01, { ...S, seg: 8 }); soft(k, "rubber", s * 0.24, 0.685, -0.07, 0.055, 0.035, 0.27, { tint: DARK, lm: 3, e: 0.5 }); k.box("lacquer", s * 0.12, 0.09, 0.45, 0.17, 0.015, 0.14, { tint: DARK, lm: 3, bevel: 0.004, skip: "" }); k.tube("steel", [[s * 0.21, 0.13, 0.42], [s * 0.16, 0.1, 0.44]], 0.008, 6, S); } soft(k, "leather", 0, 0.47, 0, 0.44, 0.055, 0.42, { tint: DEEP, lm: 10, e: 0.2, ev: 0.6, seg: 24, rows: 6 }); board(k, "leather", [[0, 0.52, -0.215], [0, 0.7, -0.245], [0, 0.9, -0.28]], [1, 0, 0], 0.44, 0.02, { tint: DEEP, lm: 9 }); for (const y of [0.2, 0.42]) k.tube("steel", [[-0.23, y, -0.2], [0.23, y, -0.2]], 0.009, 7, S); }); }
// A scale with a measuring rod and a display in pounds.
function scale(R: Parameters<RoomSpec["build"]>[0], x: number, z: number, rot: number) { const k=R.k; k.at(x, 0, z, rot, () => { k.box("lacquer", 0, 0.012, 0.03, 0.38, 0.055, 0.5, { tint: WHITE, lm: 7, bevel: 0.015 }); k.box("rubber", 0, 0.067, 0.07, 0.33, 0.005, 0.36, { tint: [0.13, 0.15, 0.15], lm: 6 }); k.box("lacquer", 0, 0.06, -0.19, 0.075, 1.32, 0.06, { tint: WHITE, lm: 6, bevel: 0.008 }); k.box("lacquer", 0, 1.38, -0.16, 0.3, 0.14, 0.07, { tint: DEEP, lm: 5, bevel: 0.012, skip: "" }); k.box("rubber",0,0,.03,.35,.012,.47,{tint:DARK,lm:5});
    k.rect("pic-lit", [-0.09, 1.415, -0.1242], [0.18, 0, 0], [0, 0.065, 0], {pic:R.pic(.18,.065,plaque("0.0 lb","#c2e9dc","#132926",{font:SANS,size:.75,border:null,worn:0}),680),lm:.4,noCast:true}); k.box("steel", 0.02, 1.5, -0.19, 0.022, 0.5, 0.014, { tint: STEEL, lm: 2, skip: "b" }); k.box("steel", 0.02, 1.86, -0.09, 0.022, 0.01, 0.2, { tint: STEEL, lm: 2, skip: "" }); }); }
// The bench below the windows has loose cushions.
function longBench(k: Kit, x: number, z: number, rot: number, w: number) { k.at(x, 0, z, rot, () => { k.box("oak", 0, 0.3, 0.02, w, 0.04, 0.62, { tint: OAK, lm: 10, bevel: 0.008, skip: "" }); for (const s of [-1, 1]) k.box("oak", s * (w / 2 - 0.2), 0, 0.02, 0.05, 0.3, 0.56, { tint: OAK, lm: 5, bevel: 0.006, skip: "t" }); k.box("oak", 0, 0.34, -0.27, w, 0.44, 0.035, { tint: OAK, lm: 9, bevel: 0.008, skip: "b" }); for (let i = 0; i < 4; i++) { const X = -w / 2 + (w / 4) * (i + 0.5); soft(k, "weave", X, 0.34, 0.05, w / 4 - 0.015, 0.12, 0.56, { tint: SAGE, lm: 12, e: 0.16, ev: 0.5, puff: 0.012, seg: 30, rows: 7, off: [i * 0.3, 0] }); soft(k, "weave", X, 0.45, -0.17, w / 4 - 0.03, 0.38, 0.13, { tint: SAGE, lm: 11, e: 0.22, ev: 0.5, seg: 28, rows: 8, off: [i * 0.2, 0.3], at: (p) => [p[0], p[1], p[2] - (p[1] - 0.45) * 0.12] }); } for (const [X, c] of [[-1.05, LINEN], [1.12, CORAL]] as [number, RGB][]) k.at(X, 0.47, -0.02, X > 0 ? -0.2 : 0.25, () => soft(k, "linen", 0, 0, 0, 0.4, 0.36, 0.13, { tint: c, lm: 10, e: 0.55, ev: 0.55, seg: 22, rows: 9, at: (p) => [p[0], p[1], p[2] - p[1] * 0.36] })); }); }
// Check-in. The little brass bell is at the left.
function* reception(k: Kit, R: Parameters<RoomSpec["build"]>[0]): Generator<void, void> {
  const x=-2.3,z=2.75,W=2.2,D=.7;
  yield; k.box("beadboard",x,.08,z,W-.06,.96,D-.06,{tint:DEEP,lm:14,skip:"tb"});
  yield; k.box("lacquer",x,.074,z,W-.032,.058,D-.032,{tint:C.cream,lm:7,bevel:.005});
  yield; k.box("lacquer",x,.993,z,W-.032,.047,D-.032,{tint:C.cream,lm:7,bevel:.005});
  yield; k.box("rubber", x, 0, z, W - 0.12, 0.08, D - 0.14, { tint: [0.05, 0.05, 0.05], lm: 3, skip: "tb" }); k.box("marble", x, 1.04, z, W + 0.1, 0.05, D + 0.1, { tint: STONE, lm: 20, bevel: 0.012, skip: "" });
  yield; k.box("brass",x+.646,.594,z+.331,.767,.318,.022,{tint:C.brass,lm:7,bevel:.005,skip:"n"});
  yield; k.rect("pic",[x+.271,.6,z+.343],[.75,0,0],[0,.306,0],{pic:R.pic(.75,.306,plaque("Check-in","#faf5e8","#182e47",{font:SERIF,border:"#26394d",size:.62,worn:.07}),608),lm:11,noCast:true});
  // (the edge people lean on, rubbed; shade where things stand)
  yield; restShade(k, "marble", { x, z, w: W + 0.1, d: D + 0.1, y: 1.09, b: 0.012, tint: STONE, lm: 20 }, [[x + .55, z - .103, .2, 0.16], [x + 0.2, z + 0.2, 0.09, 0.15], [x + .859, z - .303, .14, 0.17], [x - 0.78, z - 0.17, 0.24, 0.32], [x - .404, z + .142, .25, .35], [x + .953, z + .202, 0.1, 0.1], [x - 0.92, z + 0.17, 0.08, 0.08], [x + .026, z + 0.2, 0.09, 0.09], [x - 0.3, z - 0.2, 0.2, 0.2], [x + .4, z - .296, .42, 0.14]]);
  // Clipboards, forms and leaflets by the register.
  yield; clipboard(R, x + 0.653, 1.09, z + 0.19, 0.062, { title: "Check-in" }); k.at(x + 0.36, 1.09, z + 0.3, 0.3, () => { k.lathe("pane", 0, 0, 0, [[0, 0.002], [0.034, 0.002], [0.036, 0.01], [0.036, 0.12], [0.026, 0.145], [0.014, 0.152]], 18, { lm: 0.4, noCast: true }); k.lathe("gloss", 0, 0.004, 0, [[0, 0], [0.031, 0], [0.032, 0.085], [0, 0.086]], 16, { tint: [0.62, 0.8, 0.84], lm: 2 }); k.lathe("lacquer", 0, 0.15, 0, [[0.016, 0], [0.016, 0.02], [0.006, 0.022], [0.006, 0.045], [0.015, 0.047], [0.015, 0.056], [0, 0.057]], 14, { tint: WHITE, lm: 2 }); k.box("lacquer", 0, 0.199, 0.022, 0.012, 0.008, 0.045, { tint: WHITE, lm: 1, bevel: 0.002 }); k.rect("pic", [-0.022, 0.03, 0.0372], [0.044, 0, 0], [0, 0.065, 0], { pic: R.pic(0.044, 0.065, (g, a, b) => { g.fillStyle = "#fbfaf4"; g.fillRect(0, 0, a, b); g.fillStyle = DP; g.fillRect(0, b * 0.68, a, b * 0.32); g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "Hand gel", a / 2, b * 0.34, a * 0.8, b * 0.36, SANS, "800"); }, 1100), lm: 1, noCast: true }); });
  yield; k.at(x + .955, 1.09, z - 0.112, -0.12, () => { k.box("oak", 0, 0, 0, 0.27, 0.012, 0.13, { tint: OAK, lm: 5, bevel: 0.003 }); for (const [X, Z, a, b, H] of [[0, 0.06, 0.27, 0.01, 0.05], [0, -0.06, 0.27, 0.01, 0.1], [-0.13, 0, 0.01, 0.11, 0.075], [0.13, 0, 0.01, 0.11, 0.075]]) k.box("oak", X, 0.01, Z, a, H, b, { tint: OAK, lm: 4, bevel: 0.002 }); const C = ["#d98468", "#3f7fa6", "#6f9f86", "#e2b75a", "#8a6fa6"]; for (let i = 0; i < 10; i++) { const X = -0.059 + (i % 2) * 0.118 + ((i * 7) % 3) * 0.003, Z = 0.042 - (i >> 1) * 0.018, t = 0.13 + ((i * 5) % 4) * 0.012, l = -0.16 - (i % 3) * 0.03; k.at(X, 0.012, Z, ((i * 3) % 5 - 2) * 0.02, () => {
      k.rect("paper",[.055,0,-.0009],[-.11,0,0],[0,t+.06,l*.25],{tint:LIME,lm:4,noCast:true});
      k.rect("pic", [-0.055, 0, 0], [0.11, 0, 0], [0, t + 0.06, l * 0.25], { pic: R.pic(0.11, 0.2, (g, a, b) => { g.fillStyle = "#faf7ee"; g.fillRect(0, 0, a, b); g.fillStyle = C[i % 5]; g.fillRect(0, 0, a, b * 0.3); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, ["Flu shots", "Colds", "Earaches", "Back pain", "Allergies"][i % 5], a / 2, b * 0.16, a * 0.86, b * 0.13, SANS, "800"); g.fillStyle = "rgba(60,70,66,.5)"; for (let j = 0; j < 7; j++) g.fillRect(a * 0.12, b * (0.42 + j * 0.07), a * (0.76 - ((j * 3) % 4) * 0.08), b * 0.018); }, 520, "clinic-leaflet" + (i % 5)), lm: 5, noCast: i > 1 });
    }); } });
  yield; const T0=1.09;
  yield; cardReader(k,x+.20,T0,z+.175,.1);
  yield; receipts(R,x+.859,T0,z-.303,P);
  yield; handCard(R,x-.72,T0,z+.2,"Have your ID\nready",{w:.14,rot:.15});
  yield; for (let i = 0; i < 7; i++) k.box("paper", x - 0.78, T0 + i * 0.01, z - 0.17, 0.24, 0.01, 0.32, { tint: [hex("#c9b27a"), hex("#a9c0a4"), hex("#d9c79a")][i % 3], lm: 4, off: [i, 0], rot: true });
  yield; const T = 1.09; yield; monitor(k, x + 0.55, T, z - 0.103, P + 0.2, { w: 0.44, up: 0.08, glow: [.37,.4,.42], pic: R.pic(0.44, 0.255, clinicScreen(true), 1020) }); yield; keys(k, x + 0.4, T, z - 0.296, P); yield; phone(k,x-.3,T,z-.2,P,WHITE);
  yield; for(const a of [-1,1])k.poly("lacquer",[x-.3-a*.101,T,z-.2],[0,0,-1],[0,1,0],
    [[-.09,0],[.09,0],[.09,.02],[-.09,.075]],[],{tint:WHITE,lm:3,flip:a>0});
  yield; k.box("lacquer",x-.404,T,z+.142,.252,.011,.352,{tint:DEEP,lm:4,bevel:.003});
  yield; papers(k,x-.404,T+.011,z+.14,0,4,{pic:R.pic(.21,.297,intake,1400),seed:2});
  yield; k.tube("lacquer",[[x-.242,T+.005,z+.103],[x-.192,T+.005,z+.235]],.005,7,{tint:DARK,lm:1});
  yield; k.lathe("brass", x - 0.92, T, z + 0.17, [[0.045, 0], [0.046, 0.008], [0.04, 0.02], [0.022, 0.038], [0.006, 0.045], [0.006, 0.055], [0, 0.056]], 18, { tint: BRASS, lm: 4 });
  yield; hydrangeas(k,x+.953,T,z+.219,1.12,3,hex("#8095be"));
  yield; k.lathe("pane", x + 0.026, T, z + 0.2, [[0,0],[0.05, 0], [0.055, 0.1]], 14, { lm: 0.4, noCast: true }); for (let i = 0; i < 9; i++) soft(k, "gloss", x + 0.026 + Math.cos(i * 2.4) * 0.025, T + 0.001 + (i > 5 ? 0.023 : 0), z + 0.2 + Math.sin(i * 2.4) * 0.025, 0.028, 0.024, 0.028, { tint: [CORAL, hex("#e8c860"), hex("#a9c47f")][i % 3], lm: 1, e: 1, seg: 9, rows: 5, pc: i > 5 });
}
// A low play table, a round mat, drawings and a wooden bus.
function* kids(k: Kit, R: Parameters<RoomSpec["build"]>[0]): Generator<void, void> {
  round(k, "wool", -2.95, 0.002, 0.45, 1.05, 0.014, { tint: hex("#e3d3ae"), lm: 14, seg: 48, edge: "wool", edgeTint: CORAL });
  // Fit the play top between the two cushions at its original centre, on the bench itself.
  yield; k.box("oak", -2.6, 0.42, 0.3, 0.52, 0.025, 0.234, { tint: OAK, lm: 12, bevel: 0.006, skip: "" });
  for (const [x, z, c] of [[-2.6, -0.2, SAGE], [-2.45, 0.82, CORAL], [-3.3, 0.1, hex("#e2b75a")]] as [number, number, RGB][]) { round(k, "lacquer", x, 0.24, z, 0.14, 0.03, { tint: c, lm: 9, seg: 22 }); for (let i = 0; i < 3; i++) { const a = i * 2.094; turned(k, "oak", [x + Math.cos(a) * 0.12, 0.014, z + Math.sin(a) * 0.12], [x + Math.cos(a) * 0.08, 0.245, z + Math.sin(a) * 0.08], [[0.01, 0], [0.015, 1]], 8, { tint: OAK, lm: 2 }); } }
  yield; papers(k, -2.65, 0.445, 0.3, 0, 2, { pic: R.pic(0.297, 0.21, drawing, 380), w: 0.297, h: 0.21, seed: 2 }); for (let i = 0; i < 4; i++) k.tube("lacquer", [[-2.46 + i * 0.023, 0.4492, 0.358], [-2.45 + i * 0.018, 0.4492, 0.253]], 0.0042, 6, { tint: [CORAL, DEEP, hex("#e2b75a"), hex("#5b83a6")][i], lm: 1 }); const C = [CORAL, SAGE, hex("#e2b75a"), hex("#7f9fb5"), OAK]; for (const [i, [x, y, z, r]] of ([[-3.45, 0, 0.72, 0.2], [-3.34, 0, 0.8, 0.9], [-3.4, 0.09, 0.755, 0.5], [-3.6, 0, 0.55, 1.2], [-3.54, 0, 0.92, 0.1]] as number[][]).entries()) k.at(x, 0.016 + y, z, r, () => k.box("lacquer", 0, 0, 0, 0.088, 0.088, 0.088, { tint: C[i], lm: 5, bevel: 0.006 }));
  yield; k.at(-3.0, 0.016, 1.12, 0.35, () => { k.box("oak", 0, 0.025, 0, 0.26, 0.11, 0.1, { tint: OAK, lm: 8, bevel: 0.02, skip: "" }); for (const X of [-0.08, 0.08]) for (const s of [-1, 1]) k.grid("lacquer", [[0.004, 0.012], [0.03, 0.01], [0.032, 0], [0.004, -0.002]].reverse().map(([q, e]) => Array.from({ length: 15 }, (_, i): V3 => { const a = -(i / 14) * P * 2; return [X + Math.cos(a) * q, 0.032 + Math.sin(a) * q, s * 0.05 + e * s]; })), { tint: DEEP, lm: 2, flip: s > 0 }); });
}
/** The trolley with the patients' folders, each with its coloured tab. */
function folders(R: Parameters<RoomSpec["build"]>[0], x: number, z: number, rot: number) { const { k } = R, S = { tint: [0.8, 0.82, 0.82] as RGB, lm: 5 }, r = rng(31); k.at(x, 0, z, rot, () => { for (const [a, b] of [[-0.36, -0.14], [0.36, -0.14], [-0.36, 0.14], [0.36, 0.14]]) { soft(k, "rubber", a, 0, b, 0.03, 0.06, 0.06, { tint: DARK, lm: 1, e: 1, seg: 9, rows: 6 }); } for (const s of [-1, 1]) k.box("lacquer", s * 0.38, 0.06, 0, 0.02, 0.88, 0.34, { ...S, bevel: 0.006, skip: "" }); for (const y of [0.08, 0.5]) { k.box("lacquer", 0, y, 0, 0.74, 0.018, 0.33, { ...S, skip: "" }); for (let q = -0.355; q < 0.34; ) { const t = 0.012 + r() * 0.02, h = 0.29 + r() * 0.02; k.box("painted", q + t / 2, y + 0.018, 0.0, t, h, 0.23, { tint: [hex("#d3bd86"), hex("#c9a86a"), hex("#a9c0a4"), hex("#b9c7d3")][Math.floor(r() * 4)], lm: 4, skip: "b" }); k.box("lacquer", q + t / 2, y + 0.06 + r() * 0.18, 0.116, t * 0.94, 0.04, 0.004, { tint: [hex("#c23a34"), hex("#2a6fa8"), hex("#e2a33c"), hex("#3f8f5a")][Math.floor(r() * 4)], lm: 1, skip: "n", pc: true }); q += t + 0.002; if (r() < 0.05) q += 0.05; } } k.box("lacquer", 0, 0.92, 0, 0.74, 0.018, 0.33, { ...S, skip: "" }); papers(k, 0.1, 0.938, 0, 1.4, 5, { seed: 9 }); }); R.solids.push([x - 0.2, z - 0.42, x + 0.2, z + 0.42]); }
// Hydrangeas and ferns below the roof light.
function* island(k: Kit, R: Parameters<RoomSpec["build"]>[0]): Generator<void, void> {
  const x = 4.55, z = 0.3, a = 1.0, b = 2.8, h = 0.46; for (const [cx, cz, w, d] of [[x, z - b / 2 + 0.05, a, 0.1], [x, z + b / 2 - 0.05, a, 0.1], [x - a / 2 + 0.05, z, 0.1, b - 0.2], [x + a / 2 - 0.05, z, 0.1, b - 0.2]]) { k.box("beadboard", cx, 0, cz, w, h - 0.03, d, { tint: hex("#a7bdcb"), lm: 11, bevel: 0.01 }); k.box("oak", cx, h - 0.03, cz, w + (w > d ? 0.04 : 0.03), 0.035, d + (w > d ? 0.03 : -0.03), { tint: C.chalk, lm: 9, bevel: 0.007, skip: "" }); } k.rect("soil", [x - a / 2 + 0.1, h - 0.09, z + b / 2 - 0.1], [a - 0.2, 0, 0], [0, 0, -(b - 0.2)], { lm: 10 }); void R;
  yield; for(const [i,dz] of [-.84,-.03,.82].entries())
    border(k,x,h-.09,z+dz,34+i,hex(["#9a82a2","#7c92b6","#ae8697"][i]));
  yield; for(const [i,dz] of [-1.12,-.49,.4,1.11].entries()){
    const s=i%2?1:-1;
    k.with({pc:i===3},()=>fern(k,x+.18*s,h-.09,z+dz,.37,9+i));
  }
}
// ---------------------------------------------------------------------------------------------- its pictures
// X-rays in a light box.
function xray(R: Parameters<RoomSpec["build"]>[0], x: number, y: number) { const { k } = R, w = 0.74, h = 0.62; k.box("lacquer", x, y, 0.05, w, h, 0.1, { tint: [0.82, 0.83, 0.83], lm: 7, bevel: 0.008, skip: "n" }); k.rect("pic-lit", [x - w / 2 + 0.03, y + 0.07, 0.1005], [w - 0.06, 0, 0], [0, h - 0.1, 0], { tint: [1.3, 1.36, 1.42], lm: 0.4, noCast: true, pic: R.pic(w - 0.06, h - 0.1, (g, a, b) => { g.fillStyle = "#dfe9ee"; g.fillRect(0, 0, a, b); for (const s of [0, 1]) { const X = a * (0.03 + s * 0.485), W = a * 0.455, C = X + W / 2; g.fillStyle = "#0d1418"; g.fillRect(X, b * 0.02, W, b * 0.96); g.save(); g.beginPath(); g.rect(X, b * 0.02, W, b * 0.96); g.clip(); if (!s) { const q = g.createRadialGradient(C, b * 0.5, W * 0.1, C, b * 0.5, W * 0.7); q.addColorStop(0, "rgba(150,175,185,.75)"); q.addColorStop(1, "rgba(60,80,90,.1)"); g.fillStyle = q; g.fillRect(X, 0, W, b); g.fillStyle = "rgba(8,12,15,.85)"; for (const e of [-1, 1]) { g.beginPath(); g.ellipse(C + e * W * 0.2, b * 0.48, W * 0.145, b * 0.27, e * 0.12, 0, 7); g.fill(); } g.fillStyle = "rgba(205,222,228,.9)"; g.beginPath(); g.ellipse(C + W * 0.06, b * 0.6, W * 0.13, b * 0.13, 0.5, 0, 7); g.fill(); g.fillStyle = "rgba(215,230,236,.8)"; for (let i = 0; i < 12; i++) g.fillRect(C - W * 0.032, b * (0.08 + i * 0.072), W * 0.064, b * 0.055); g.strokeStyle = "rgba(200,220,228,.55)"; g.lineWidth = b * 0.012; for (let i = 0; i < 8; i++) for (const e of [-1, 1]) { g.beginPath(); g.moveTo(C + e * W * 0.04, b * (0.2 + i * 0.07)); g.quadraticCurveTo(C + e * W * 0.3, b * (0.14 + i * 0.075), C + e * W * 0.37, b * (0.32 + i * 0.075)); g.stroke(); } } else { g.strokeStyle = "rgba(205,224,232,.92)"; g.lineCap = "round"; for (let i = 0; i < 5; i++) { const t = -0.62 + i * 0.27, L = [0.3, 0.44, 0.48, 0.44, 0.34][i], x0 = C + (i - 2) * W * 0.07, y0 = b * (0.66 - (i ? 0.04 : -0.06)); let p = 0; for (const [m, n] of [[0, 0.42], [0.46, 0.7], [0.74, 0.88], [0.91, 1]]) { g.lineWidth = W * (0.052 - p++ * 0.007); g.beginPath(); g.moveTo(x0 + Math.sin(t) * L * b * m, y0 - Math.cos(t) * L * b * m); g.lineTo(x0 + Math.sin(t) * L * b * n, y0 - Math.cos(t) * L * b * n); g.stroke(); } } g.fillStyle = "rgba(205,224,232,.85)"; for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(C + ((i % 4) - 1.5) * W * 0.075, b * (0.735 + Math.floor(i / 4) * 0.05), W * 0.034, b * 0.022, i, 0, 7); g.fill(); } g.lineWidth = W * 0.085; for (const e of [-1, 1]) { g.beginPath(); g.moveTo(C + e * W * 0.075, b * 0.87); g.lineTo(C + e * W * 0.085, b * 1.05); g.stroke(); } } g.restore(); } }, 460) }); k.box("lacquer", x, y + h - 0.03, 0.105, w - 0.05, 0.02, 0.012, { tint: STEEL, lm: 2, skip: "n" }); k.rect("glow", [x + w / 2 - 0.09, y + 0.025, 0.1008], [0.03, 0, 0], [0, 0.015, 0], { tint: [0.3, 1.2, 0.5], lm: 0.3, noCast: true }); R.lamp([x, y + 0.3, 0.25], 2.2, [0.9, 0.97, 1], 0.2); }
/** A diploma behind glass. */
const diploma = (t: string): Draw => (g, w, h) => { g.fillStyle = "#f4ecd6"; g.fillRect(0, 0, w, h); g.strokeStyle = "#8a6a2a"; g.lineWidth = h * 0.012; g.strokeRect(w * 0.05, h * 0.06, w * 0.9, h * 0.88); g.fillStyle = "#3a2c1a"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "Maple Harbor College", w / 2, h * 0.2, w * 0.72, h * 0.1, SERIF, "700"); fit(g, t, w / 2, h * 0.36, w * 0.5, h * 0.11, SERIF, "700"); fit(g, "Dr. Carter", w / 2, h * 0.52, w * 0.66, h * 0.13, SERIF, "700"); fit(g, "Doctor of Medicine", w / 2, h * 0.66, w * 0.5, h * 0.08, SERIF, "700"); g.fillStyle = "#a8322a"; g.beginPath(); g.arc(w * 0.8, h * 0.79, h * 0.075, 0, 7); g.fill(); g.strokeStyle = "#26324e"; g.lineWidth = h * 0.012; g.beginPath(); g.moveTo(w * 0.18, h * 0.82); g.bezierCurveTo(w * 0.28, h * 0.7, w * 0.3, h * 0.92, w * 0.46, h * 0.79); g.stroke(); };
const sprig = (n: number): Draw => (g, w, h) => { g.fillStyle = "#f6f1e4"; g.fillRect(0, 0, w, h); g.fillStyle = n % 2 ? "#e8d3b4" : "#d5dfca"; g.beginPath(); g.arc(w * 0.5, h * 0.46, w * 0.34, 0, 7); g.fill(); g.strokeStyle = "#5b7a55"; g.lineWidth = w * 0.012; g.beginPath(); g.moveTo(w * 0.5, h * 0.88); g.quadraticCurveTo(w * (n % 2 ? 0.42 : 0.58), h * 0.5, w * 0.5, h * 0.16); g.stroke(); for (let i = 0; i < 9; i++) { const y = h * (0.78 - i * 0.07), s = i % 2 ? 1 : -1; leafShape(g, w * (0.5 + (n % 2 ? -0.03 : 0.03) * Math.sin(i * 0.4)), y, w * (0.3 - i * 0.017), s > 0 ? -0.55 : -P + 0.55, 0.24, ["#4f7a5e", "#6b9470", "#86a988"][i % 3], "rgba(255,255,255,.4)"); } if (n % 2) bloom(g, w * 0.5, h * 0.15, w * 0.09, "#d98468", "#a8502f", 6); };
// A house, the sun and the sea.
const drawing: Draw = (g, w, h) => { g.fillStyle = "#fffdf6"; g.fillRect(0, 0, w, h); g.lineCap = "round"; g.lineWidth = w * 0.014; g.strokeStyle = "#5b83a6"; for (let j = 0; j < 3; j++) { g.beginPath(); for (let i = 0; i <= 30; i++) g.lineTo((w * i) / 30, h * (0.82 + j * 0.06) + Math.sin(i * 1.3 + j) * h * 0.015); g.stroke(); } g.strokeStyle = "#c8566a"; g.strokeRect(w * 0.18, h * 0.42, w * 0.26, h * 0.34); g.beginPath(); g.moveTo(w * 0.14, h * 0.43); g.lineTo(w * 0.31, h * 0.2); g.lineTo(w * 0.48, h * 0.43); g.stroke(); g.strokeStyle = "#e2a92f"; g.beginPath(); g.arc(w * 0.78, h * 0.25, h * 0.1, 0, 7); g.stroke(); for (let i = 0; i < 9; i++) { const a = i * 0.7; g.beginPath(); g.moveTo(w * 0.78 + Math.cos(a) * h * 0.13, h * 0.25 + Math.sin(a) * h * 0.13); g.lineTo(w * 0.78 + Math.cos(a) * h * 0.18, h * 0.25 + Math.sin(a) * h * 0.18); g.stroke(); } g.strokeStyle = "#4f7a5e"; g.beginPath(); g.moveTo(w * 0.62, h * 0.76); g.lineTo(w * 0.62, h * 0.5); g.stroke(); g.beginPath(); g.arc(w * 0.62, h * 0.43, h * 0.09, 0, 7); g.stroke(); };
const pulse: Draw = (g, w, h) => { g.fillStyle = "#0f2a24"; g.fillRect(0, 0, w, h); g.fillStyle = "#a9f0cf"; g.textAlign = "right"; g.textBaseline = "middle"; fit(g, "120", w * 0.9, h * 0.25, w * 0.6, h * 0.34, SANS, "800"); fit(g, "80", w * 0.9, h * 0.58, w * 0.5, h * 0.3, SANS, "800"); g.fillStyle = "#f2c96a"; fit(g, "68", w * 0.9, h * 0.86, w * 0.4, h * 0.2, SANS, "800"); };
// The eye chart and two small prints.
const eyes: Draw = (g, w, h) => { g.fillStyle = "#fdfcf6"; g.fillRect(0, 0, w, h); g.fillStyle = "#22282a"; g.textAlign = "center"; g.textBaseline = "middle"; const L = ["E", "F P", "T O Z", "L P E D", "P E C F D", "E D F C Z P", "F E L O P Z D"]; let y = h * 0.13; L.forEach((l, i) => { const px = h * [0.19, 0.125, 0.09, 0.066, 0.05, 0.038, 0.029][i]; g.font = `800 ${px}px ${SANS}`; g.fillText(l, w / 2, y); y += px * 0.72 + h * [0.085, 0.07, 0.06, 0.052, 0.045, 0.04, 0][i]; }); g.fillStyle = "#4f7a5e"; g.fillRect(w * 0.12, h * 0.94, w * 0.76, h * 0.008); };
const lungs: Draw = (g, w, h) => { g.fillStyle = "#f2ead8"; g.fillRect(0, 0, w, h); g.fillStyle = "#d9e4d2"; g.beginPath(); g.arc(w * 0.5, h * 0.62, w * 0.4, 0, 7); g.fill(); for (const s of [-1, 1]) { g.save(); g.translate(w * 0.5, h * 0.6); g.scale(s, 1); g.fillStyle = "#d98468"; g.beginPath(); g.moveTo(w * 0.05, -h * 0.09); g.bezierCurveTo(w * 0.12, -h * 0.24, w * 0.29, -h * 0.1, w * 0.31, h * 0.1); g.bezierCurveTo(w * 0.32, h * 0.22, w * 0.16, h * 0.18, w * 0.06, h * 0.13); g.closePath(); g.fill(); g.strokeStyle = "rgba(255,244,230,.8)"; g.lineWidth = w * 0.012; g.lineCap = "round"; for (const [a, b, c, e] of [[0.03, -0.06, 0.16, -0.05], [0.09, -0.055, 0.22, 0.03], [0.07, 0.0, 0.17, 0.1], [0.12, 0.045, 0.24, 0.1]]) { g.beginPath(); g.moveTo(w * a, h * b); g.quadraticCurveTo(w * (a + c) / 2, h * b, w * c, h * e); g.stroke(); } g.restore(); } g.strokeStyle = "#264960"; g.lineWidth = w * 0.045; g.beginPath(); g.moveTo(w * 0.5, h * 0.36); g.lineTo(w * 0.5, h * 0.5); g.stroke(); g.lineWidth = w * 0.028; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w * 0.5, h * 0.5); g.quadraticCurveTo(w * 0.5, h * 0.55, w * (0.5 + s * 0.09), h * 0.56); g.stroke(); } g.fillStyle = "#264960"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, sign("Take a deep"), w / 2, h * 0.11, w * 0.8, h * 0.115, SERIF, "700"); fit(g, sign("breath!"), w / 2, h * 0.235, w * 0.8, h * 0.115, SERIF, "700"); };
const hands: Draw = (g, w, h) => { g.fillStyle = "#dfe9e4"; g.fillRect(0, 0, w, h); g.fillStyle = "#3f6d5f"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "Wash your hands", w / 2, h * 0.1, w * 0.84, h * 0.1, SERIF, "700"); g.fillStyle = "#ffffff"; g.beginPath(); g.arc(w * 0.5, h * 0.49, w * 0.35, 0, 7); g.fill(); g.strokeStyle = "#5b83a6"; g.lineWidth = w * 0.03; g.lineCap = "round"; g.beginPath(); g.moveTo(w * 0.24, h * 0.27); g.lineTo(w * 0.46, h * 0.27); g.quadraticCurveTo(w * 0.54, h * 0.27, w * 0.54, h * 0.33); g.stroke(); g.fillStyle = "#8fbcd0"; for (const [x, y] of [[0.54, 0.38], [0.52, 0.42], [0.56, 0.43]]) { g.beginPath(); g.ellipse(w * x, h * y, w * 0.014, h * 0.02, 0, 0, 7); g.fill(); } for (const s of [-1, 1]) { g.save(); g.translate(w * 0.5, h * 0.55); g.scale(s, 1); g.fillStyle = s > 0 ? "#c98a62" : "#b5764f"; g.beginPath(); g.moveTo(w * 0.32, h * 0.12); g.quadraticCurveTo(w * 0.12, h * 0.12, -w * 0.05, h * 0.0); g.quadraticCurveTo(-w * 0.09, -h * 0.04, -w * 0.03, -h * 0.05); g.quadraticCurveTo(w * 0.12, -h * 0.03, w * 0.32, h * 0.02); g.closePath(); g.fill(); g.restore(); } g.fillStyle = "rgba(255,255,255,.95)"; g.strokeStyle = "#a9c9d6"; g.lineWidth = w * 0.006; for (const [x, y, q] of [[0.42, 0.5, 0.04], [0.5, 0.485, 0.05], [0.58, 0.51, 0.038], [0.47, 0.55, 0.03], [0.55, 0.56, 0.034], [0.64, 0.46, 0.02], [0.36, 0.45, 0.022]]) { g.beginPath(); g.arc(w * x, h * y, w * q, 0, 7); g.fill(); g.stroke(); } g.fillStyle = "#3f6d5f"; fit(g, "With soap and water", w / 2, h * 0.83, w * 0.8, h * 0.062, SANS, "800"); fit(g, "for 20 seconds", w / 2, h * 0.91, w * 0.8, h * 0.055, SANS, "700"); };

/** Narrow plywood edges join the two faces of each curved seat. */
function waitingSeats(k:Kit,x:number,z:number,turn:number,count:number,o:Parameters<typeof beamSeats>[5]){
  const from=k.pieces.length;
  beamSeats(k,x,z,turn,count,o);
  const sheets=k.pieces.slice(from).filter(p=>p.mat==="oak" && p.wide);
  for(let i=0;i+1<sheets.length;i+=2){
    const upper=sheets[i], underside=sheets[i+1],columns=upper.wide!, rows=upper.pos.length/(3*columns);
    const point=(p:typeof upper,j:number):V3=>[p.pos[j*3],p.pos[j*3+1],p.pos[j*3+2]];
    const edge=(start:number,n:number,stride:number,flip:boolean)=>{
      const rail=(p:typeof upper)=>Array.from({length:n},(_,j)=>point(p,start+j*stride));
      k.grid("oak",[rail(upper),rail(underside)],{tint:OAK,lm:5,flip});
    };
    edge(0,rows,columns,false);
    edge(columns-1,rows,columns,true);
    edge(0,columns,1,true);
    edge((rows-1)*columns,columns,1,false);
  }
}
