// Maple Harbor post office. The letters are sorted behind the long oak counter.
// Brass screens and boxes have survived three generations of sorting equipment.

import { imprint, lobbyLetters, machineKeys, terminal } from "../maple/r2-lettering";
import type { Spot } from "@/game/real/folk";
import { rng } from "@/game/real/kit";
import { BRASS, IRON, WHITE, bench, cup, framed, garrafon, minisplit, pot, table } from "@/game/real/rooms/furniture";
import { fern } from "@/game/real/rooms/greens";
import { SANS, SERIF, fit, plaque, sign } from "@/game/real/rooms/letters";
import { cashpoint, chainPen, clock, cubbies, form, leaflets, letterPile, monitor, notice, papers, parcel, pens, sheetSign, trays, trolley } from "@/game/real/rooms/office";
import { leaves } from "@/game/real/rooms/boughs";
import { HARBOR as C, sash, brassSconce, milkPendant } from "../maple/in-parts";
import { grille, rope, mailbox, barrel } from "../maple/r-post-office";
import { sent, shelfful } from "../maple/r-post-office-parcels";
import { card, coast, card2, issues, fishermen, customs, receipt, rates } from "../maple/r-post-office-art";
import { ceiling, entrance, fan, floor, wall } from "@/game/real/rooms/parts";
import { bin, camera, cardReader, cable, deskThings, duct, evacuation, exitSign, extinguisher, fuseBox, handCard, papers as notes, receipts, register, rubberMat, sandMat, wallFan } from "@/game/real/rooms/details";
import { radio } from "@/game/real/rooms/house";
import { bicycle } from "@/game/real/rooms/home";
import { gel } from "@/game/real/rooms/service";
import { hex, mul, type Draw, type RGB, type RoomSpec, type V3 } from "@/game/real/rooms/set";
import { board, soft } from "@/game/real/rooms/shapes";
import { leaflet, lettersIn, noticeBoard, postBoxes, tubeLamp, worn, writingShelf } from "@/game/real/rooms/postal";

const OAK = C.oak, PK = "#a0312e", RED = hex(PK), GR = "#1c3550", NAVY = hex(GR), STONE=C.cream, BRONZE=hex("#3e3530"), CARD: RGB[] = [[0.52, 0.35, 0.2], [0.44, 0.29, 0.16], [0.6, 0.43, 0.26], [0.49, 0.32, 0.18]];
const LINO = hex("#91816a"), SHELF = C.walnut, P = Math.PI, INK: RGB = [.004,.01,.021];
const people: Spot[] = [
  // (the game's two)
  { who: "rene", x: -1.8, z: -1.6, rot: P, move: "wait", t: 3, wear: { top: "#ead9b6", bottom: "#3f5f80" } }, { who: "pili", x: -6.3, z: -1.5, rot: -P / 2, move: "wait", t: 1, wear: { top: "#e8efe6", bottom: "#8a5a44" } },
  // the colleague who hands out parcels, and whoever has come for one
  { who: "mark", x: 2.25, z: -4.45, rot: 0, move: "talkA", t: 2, wear: { top: "#5f7f9c", bottom: "#2f3a44", hair: "#2b1d16", skin: "#b57c52" } }, { who: "maggie", x: 2.3, z: -2.25, rot: P, move: "talkB", t: 5, wear: { top: "#6f93a8", bottom: "#efe8d8", hair: "#b9b4ac" } },
  { who: "luis", x: -4.1, z: -1.42, rot: 0.05, move: "wait", t: 6, wear: { top: "#d7a24a", bottom: "#3c4a5a" } }, { who: "ana", x: 5.66, z: -1.2, rot: P / 2, move: "shift", hold: "phone", t: 2, wear: { top: "#a9c493", bottom: "#a9c493" } },
  // the queue: a parcel by their feet; one packs at the table by the door, one fills in a form at the wall
  { who: "sophie", x: -0.98, z: 1.72, rot: P - 0.35, move: "shift", hold: "phone", t: 4, wear: { top: "#d9604c", bottom: "#f3ece0" } }, { who: "chema", x: -1.95, z: 1.45, rot: P + 0.1, move: "wait", t: 7, busy: { do: "look", thing: "letter" }, wear: { top: "#f1eee6", bottom: "#4b3829" } },
  { who: "ines", x: 6.2, z: 1.9, rot: P / 2, move: "wait", t: 6, busy: { do: "write" }, wear: { top: "#8c4a5a", bottom: "#d9cfba" } },
  { who: "tona", x: -6.32, z: 3.0, rot: P / 2, move: "sitTalk", seat: 0.43, t: 1, wear: {} }, { who: "frank", x: -6.32, z: 3.75, rot: P / 2, move: "sitTalk", seat: 0.43, t: 4, wear: { top: "#eee5d2", bottom: "#6b6455" } },
];

export const post: RoomSpec = {
  id: "post-office", face: "n", h: 4.4, views: { front: 24, back: 30 }, people, day: 7, exposure: 4.32, outside: 1.34, polish: 0.5, deep: 0.1,
  *build(R) {
    const { k, w, d } = R, inn = entrance(R, { frame: C.chalk, leaf: OAK, h: 2.7, mat: hex("#485f71") });
    // White sash windows above blue beadboard.
    yield; const garden = { x: 10.5, y: 1.0, w: 3.0, h: 2.35 }, street = [{ x: 0.85, y: 0.8, w: 3.4, h: 2.3 }, { x: 9.75, y: 0.8, w: 3.4, h: 2.3 }], LINE = 1.3;
    yield; const L = { mat:"plaster", tint:hex("#e3dece"), dado:{ h:LINE, tint:hex("#475f71"), mat:"beadboard", rail:hex("#40566a") }, skirt:{ h:.15, tint:hex("#3c5061") } };
    yield; wall(R, "back", [garden], L); yield; wall(R, "left", [], L); yield; wall(R, "right", [], L); yield; wall(R, "front", [inn, ...street], L);

    yield; sash(R,"back",garden,{pairs:3,sill:.135});
    yield; for(const q of street) sash(R,"front",q,{pairs:3,sill:.135});

    yield; for (const [i, q] of [...street, inn].entries()) yield* leaves(R, "front", q, { seed: 21 + i, open: 0.4, gaps: 1.36, out: 1.1, far: true });

    yield; floor(R,"floorboards",{tint:hex("#795e48")}); yield; sandMat(k,0,4,1.7,.8,[.27,.2,.13]);
    // The whitewashed beams still show the marks of the adze.
    yield; ceiling(R, { mat: "boards", tint: [.86, .827, .77], lm: 10 }); { const q = rng(56), n = 8; for (let i = 0; i < n; i++) { const x = -w / 2 + (w * (i + 0.5 + (q() - 0.5) * 0.12)) / n, a = 0.115 + q() * 0.02, H = 0.29 + q() * 0.03, t = 0.9 + q() * 0.07, N = 24, W: number[] = Array.from({ length: (N + 1) * 4 }, () => (q() - 0.5) * 0.014), Z = (j: number) => -d / 2 + (d * j) / N, e = 0.022, P5 = (j: number): V3[] => { const [u, v, m] = [W[j * 4], W[j * 4 + 1], W[j * 4 + 2]], y = R.h - H + v; return [[x - a + u, R.h, Z(j)], [x - a + u, y + e, Z(j)], [x - a + u + e, y, Z(j)], [x + a + m - e, y, Z(j)], [x + a + m, y + e, Z(j)], [x + a + m, R.h, Z(j)]]; };
      const E = Array.from({ length: N + 1 }, (_, j) => P5(j)); for (let f = 0; f < 5; f++) k.grid("oak", E.map((e) => [e[f], e[f + 1]]), { tint: [t * 1.12, t * 1.08, t * 1.0], lm: f % 2 ? 5 : 11 }); } } // (each face by itself: the edges stay edges)
    // ---- behind the counter: shelves for parcels, pigeonholes for letters, the name over them
    yield; const lab = R.pic(0.15, 0.1, label, 600, "label"), r = rng(31); R.wall("back", () => {
      const shelfStart = k.pieces.length;
      cubbies(k, 0.55, 0.08, 8, 4, 0.66, 0.58, 0.44, { wood: SHELF, back: [0.17, 0.105, 0.062] }, (i, j, x, y, z, a, b) => shelfful(R, i, j, x, y, z, a, b, 0.44, lab));
      const lip = k.pieces.slice(shelfStart).find(p => p.mat==="oak" && p.nor[2]>.99 && p.pos[3]-p.pos[0]>5 && Math.abs(p.pos[1]-2.423)<.001);
      cubbies(k, 5.92, 1.06, 12, 6, 0.32, 0.227, 0.3, { wood: OAK, back: [0.26, 0.165, 0.1], t: 0.016 }, (i, j, x, y, z, a, b) => lettersIn(k, i * 13 + j * 5 + 2, x, y, z, a, b));
      // (whose letters: a card under each hole; and what is on which shelf)
      // Carriers sort down a street column, with six ranges per route.
      const streets = ["Oak Ave", "Elm St", "West St", "Main St", "East St", "Center St", "Station Rd", "Harbor Rd", "Maple St"];
      const other = [
        ["Town Hall","Library","School","Market","Harborview","West Pier"],
        ["Boston","Portland","Rockland","South Point","New York","Overseas"],
        ["Forward","Returns","Airmail","Hold mail","Priority","Registered"]
      ];
      for (let j = 0; j < 6; j++) for (let i = 0; i < 12; i++) {
        const t = i<streets.length ? streets[i]+" "+(j*20+1)+"–"+(j+1)*20 : other[i-streets.length][j], q = (i * 5 + j * 11) % 13; if (q === 4) continue; k.rect("pic", [5.928 + (i + 0.5) * 0.32 - 0.062 + (q % 3) * 0.004, 1.0585 + j * 0.227 - 0.0045, 0.3006], [0.124, 0, 0], [0, 0.0245, 0], { lm: 2, noCast: true, pic: R.pic(0.124, 0.0245, (g, A, B) => { g.fillStyle = q % 4 ? "#f4efe0" : "#e9dcb8"; g.fillRect(0, 0, A, B); g.fillStyle = "#2a2a30"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, t, A / 2, B * 0.55, A * 0.9, B * 0.84, SANS, "700"); }, 1330, "way" + t + (q % 4 ? "" : "o")) }); }
      k.box("oak", 7.84, 0.08, 0.235, 3.86, 0.98, 0.45, { tint: mul(OAK, 0.92), lm: 7, skip: "bn" }); for (let i = 0; i < 6; i++) { k.box("oak", 5.93 + (i + 0.5) * 0.64, 0.14, 0.468, 0.625, 0.86, 0.02, { tint: mul(OAK, 0.92 + (i % 3) * 0.06), lm: 7, bevel: 0.004, skip: "n", rot: true, off: [i * 0.6, i * 0.3] }); k.box("brass", 5.93 + (i + 0.5) * 0.64 + (i % 2 ? -0.26 : 0.26), 0.62, 0.484, 0.012, 0.16, 0.014, { tint: BRASS, lm: 1, skip: "" }); } k.box("rubber", 5.17, 0, 0.2, 9.24, 0.08, 0.36, { tint: [0.04, 0.04, 0.04], lm: 4, skip: "bnt" });
      for (const [i, t] of ["Zone A", "Zone B", "Overseas", "Fragile"].entries()) {
        // The four removable labels sit just in front of the wooden shelf lip.
        const pic=R.pic(.2,.075,(g,w,h)=>{
          g.fillStyle=["#f6efdc","#f2deaa","#d7ddcb","#963328"][i];g.fillRect(0,0,w,h);
          g.fillStyle=i===3?"#fffae7":"#233445";g.textBaseline="middle";g.textAlign="center";
          fit(g,t.toUpperCase(),w*.5,h*.47,w*.926,h*.548,SANS,"800");
          g.fillRect(w*.055,h*.812,w*.89,h*.026);
        },1160);
        k.rect("pic",[1.21+i*1.32-.1,2.43-.075/2,.45+.003],[.2,0,0],[0,.075,0],{pic,lm:12,noCast:true});
        if(lip){
          // Retain the old packing slot. The front rail used to project 1 mm through the print.
          const label=k.pieces[k.pieces.length-1];
          const pos=label.pos.map((v,j)=>j%3===2?lip.pos[2]+.002:v);
          const st=label.st.map((v,j)=>j%2?v:(pos[3*j/2]-lip.pos[0])/(lip.pos[3]-lip.pos[0]));
          k.loose.push({p:{...label,pos,st},on:lip});
          label.o={...label.o,gone:true};
        }
      }
      fuseBox(k,10.13,1.55,{top:R.h,tint:C.putty}); wallFan(k,13.74,3.05,{});
      notes(R,13.75,1.62,3,4,{notes:["Route 3\nleaves early","Call\nCustoms","Pick up\nkey 9"]});
      lobbyLetters(R,6,3.57,4.7,.51,"U.S. POST OFFICE",INK,{font:SERIF,wt:"700",space:.055,deep:.022,px:320});
      lobbyLetters(R,6,3.126,2.85,.306,"MAPLE HARBOR",INK,{font:SERIF,wt:"700",space:.106,px:360});
      for (const x of [4.24,7.76]) k.box("lacquer",x,3.114,.009,.49,.022,.018,{tint:NAVY,lm:3,skip:"n"});
      sheetSign(R,4.27,2.601,1.84,.3,"Stamps · Packages",GR,"#fff4db",{z:.385,rim:BRASS,px:440,size:.62});
      for(const [x,y,a] of [[3.23,2.451,5.1],[7.83,2.465,3.68]]) k.box("glow",x,y,.06,a,.012,.03,{tint:[4.4,3.9,3],lm:.4,skip:"b",noCast:true}); for (let i = 0; i < 8; i++) R.lamp([1.2 + i * 1.14, 2.62, 0.16], 2.6, [1, 0.88, 0.7]); for (const x of [1.4, 3.2, 5.0, 6.8, 8.8]) R.lamp([x, 1.55, 0.86], 3.6, [1, 0.94, 0.84], 0.35); clock(R, 12, 3.86, 0.24, { rim: BRONZE, mat: "lacquer" });
    });
    yield; for(const [x,a,b,c,q] of [[-5.8,.5,.24,.3,.1],[-5.28,.34,.3,.28,-.12],[-4.75,.6,.18,.3,.04],[2.43,.4,.2,.24,-.06]])
      sent(R,a>.55?"wrapped":"box",x,x>0?2.465:2.451,x>0?-5.34:-5.29,a,b,c,q,Math.round(a*50),lab);
    yield; yield* counter(R, lab); yield; parcel(k, -2.9, 0, -5.02 + 0.42, 0.5, 0.36, 0.44, 0.1, { tint: CARD[2], label: lab }); yield; sent(R, "wrapped", -2.86, 0.361, -4.6, 0.38, 0.24, 0.34, -0.15, 9, lab); yield; mailbag(R, 4.2, -4.7, 0.1, "OVERSEAS", GR); yield; mailbag(R, 4.92, -4.75, -0.08, "DOMESTIC", PK); R.solids.push([3.95, -5.1, 5.65, -4.1]); yield; bicycle(k, 6.6, -2.85, -P / 2, hex("#763f32"), { lean: 0.13, basket: false }); yield; saddlebags(k, 6.66, -2.85); R.solids.push([6.2, -3.8, 7, -1.9]); yield; rubberMat(k, 0, -4.5, 2.4, 0.66);
    // ---- the hall: the queue, the table to write at, the cart, the letter box
    yield; rope(k);

    yield; table(k, -4, -0.6, 0, 1.3, 0.74, OAK, { h: 1.02, legs: BRONZE, legMat: "steel" }); k.rect("painted", [-4.58, 1.0212, -0.3], [1.16, 0, 0], [0, 0, -0.6], { tint: LINO, lm: 16, noCast: true }); const env = R.pic(0.22, 0.12, envelope, 520, "env"); for (let i = 0; i < 3; i++) { papers(k, -4.36 + i * 0.27, 1.0218, -0.66, [0.24, -0.1, 0.35][i], 3 + i, { w: 0.22, h: 0.12, pic: env, seed: i + 2 }); } papers(k, -4.05, 1.0218, -0.42, 0.26, 1, { w: 0.15, h: 0.105, pic: R.pic(0.15, 0.105, card, 640) }); yield; pens(k, -3.55, 1.0218, -0.78, RED, 3); yield; chainPen(k, -4.52, 1.0218, -0.51, 0.22); k.lathe("gloss", -3.62, 1.0218, -0.45, [[0, 0], [0.045, 0], [0.05, 0.018], [0.044, 0.02], [0, 0.014]], 18, { tint: NAVY, lm: 4 }); yield; soft(k, "linen", -3.755, 1.0218, -0.46, 0.05, 0.03, 0.045, { tint: [0.9, 0.9, 0.86], lm: 2, e: 0.9, seg: 9, rows: 5 });
    yield; trolley(k, -4.3, 3, 0, { grip: RED }); for (const [t, x, y, z, a, b, c, q, n] of [["box", -4.52, 0.2, 2.9, 0.5, 0.36, 0.5, 0.04, 0], ["box", -3.98, 0.2, 3.08, 0.46, 0.3, 0.42, -0.07, 1], ["wrapped", -4.5, 0.561, 2.93, 0.38, 0.26, 0.36, -0.12, 2], ["shoebox", -3.98, 0.501, 3.04, 0.36, 0.14, 0.24, 0.16, 3], ["mailer", -4.46, 0.823, 2.92, 0.3, 0.05, 0.24, 0.4, 5]] as [Parameters<typeof sent>[1], number, number, number, number, number, number, number, number][]) sent(R, t, x, y, z, a, b, c, q, n, lab); yield; mailbox(R, 3.3, 4.4, -P+.33);
    yield; wireCart(R, 3.12, 1.5, -0.12, () => { sent(R, "box", -0.16, 0.486, 0.06, 0.46, 0.24, 0.3, 0.1, 16, lab); sent(R, "wrapped", 0.24, 0.486, -0.02, 0.34, 0.2, 0.3, -0.16, 21, lab); sent(R, "wrapped", -0.14, 0.727, 0.04, 0.36, 0.13, 0.26, 0.24, 9, lab); sent(R, "mailer", 0.24, 0.688, 0.02, 0.3, 0.05, 0.22, 0.5, 5, lab); }); R.solids.push([2.6, 1.12, 3.64, 1.9]);
    // ---- the east wall (left as one comes in): the boxes for rent, the map over the bench
    yield; R.wall("left", () => {
      postBoxes(R, 5.32, 0.62, 3.6, { tint: hex("#a67f3f"), frame: hex("#4a3b24"), brass: BRASS, newer: hex("#94733c"), open: 57 }); framed(k, 9.95, 2.0, 0.56, 0.42, R.pic(0.56, 0.42, card2, 420), hex("#5a3b26"), { f: 0.024, mount: 0.05 }); notes(R, 9.95, 1.5, 3, 9, { notes: ["Box 118\nRenewal due", "Missing\ngray cat", "English\nclasses"] }); sheetSign(R, 7.1, 3.05, 1.65, 0.24, "P.O. BOXES", GR, "#fff6e2", { font: SANS, px: 420 });
      const m = [3.9, 1.77]; framed(k, 2.55, 2.266, m[0], m[1], R.pic(m[0], m[1], world, 320), OAK, { f: 0.028 }); for (const x of [0.3, 4.8]) brassSconce(R,x,3.15);
    }); yield; bench(k, -6.42, 3.4, P / 2, 1.8, OAK, { back: true }); yield; sent(R, "wrapped", -6.4, 0.457, 4.12, 0.26, 0.16, 0.2, 0.3, 22, lab);
    // ---- the west wall: the stamp machine, the board with notices, a place to write, leaflets
    yield; machineKeys(R,()=> cashpoint(R, 6.66, -1.2, -P / 2, { tint: RED, screen: R.pic(0.46, 0.36, stamps, 560), head: R.pic(0.76, 0.22, plaque(sign("STAMPS"), "#fdf6ea", PK, { border: null, size: 0.72, worn: 0 }), 420) }));
    yield; R.wall("right", () => {
      framed(k,2.53,2.25,2.17,1.39,R.pic(2.17,1.39,fishermen,480),hex("#80562d"),{f:.06});
      for(const s of [-1,1]){
        k.box("brass",2.53,2.25+s*.707-.005,.033,2.205,.01,.007,{tint:BRASS,lm:3,skip:"n"});
        k.box("brass",2.53+s*1.097,1.548,.033,.01,1.404,.007,{tint:BRASS,lm:3,skip:"n"});
      }
      framed(k,4.25,2.87,.74,.96,R.pic(.74,.96,stampSheet,500),BRONZE,{f:.018});
      minisplit(k,1,3.5); notice3(R,5.95,1.92);
      framed(k, 7.6, 2.02, 0.72, 1.06, R.pic(0.72, 1.06, notice("Mailing a parcel",["1 · Full address","2 · Return address","3 · Customs form","4 · Fragile or liquid?","5 · Keep your receipt"],{band:PK,foot:"Domestic and international mail"}), 480), BRONZE, { f: 0.016, mat: "lacquer" }); framed(k, 8.68, 2.05, 0.6, 0.79, R.pic(0.6, 0.79, postcard, 520), BRONZE, { f: 0.014, mat: "lacquer" });
      const F: [string,number,string][]=[["Customs form",6,PK],["Change of address",3,"#3f5f70"],["Pickup notice",9,GR],["Customs form",6,PK]];
      writingShelf(k,7.4,1.04,1.3,OAK,IRON,F.map(([t,s,c])=>s===6?R.pic(.21,.297,customs,1360,"customs"):R.pic(.21,.297,form(t,s,{band:c}),640,"form"+t)));
      const lf = ([["Domestic", PK], ["Overseas", GR], ["Customs", "#2f6f79"], ["Stamps", "#d58a2a"]] as [string, string][]).map(([t, c]) => R.pic(0.105, 0.22, (g, a, b) => { g.fillStyle = "#fbf7ee"; g.fillRect(0, 0, a, b); g.fillStyle = c; g.fillRect(0, 0, a, b * 0.45); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, t, a / 2, b * 0.2, a * 0.84, b * 0.12, SANS, "800"); g.fillStyle = "rgba(40,45,55,.45)"; for (let j = 0; j < 7; j++) g.fillRect(a * 0.12, b * (0.52 + j * 0.06), a * (0.5 + ((j * 3) % 4) * 0.08), b * 0.018); }, 700)); leaflets(k, 9.6, 0.95, 0.72, 3, 4, lf, { wood: OAK }); sheetSign(R, 9.6, 2.24, 0.6, 0.14, "Mailing rates", "#ece6d8", "#3f5f70", { font: SANS, px: 460 }); duct(k, [[4.3, 0.15], [4.3, 1.24], [4.3, 2.25]], { w: 0.026 });
    }); R.solids.push([6.58, 1.22, 7, 2.58]);
    yield; R.wall("front", () => { framed(k, 4.605, 1.64, 0.36, 0.48, R.pic(0.36, 0.48, notice("Hours",["Mon–Fri|8 a.m.–5 p.m.","Saturday|9 a.m.–noon","Sunday|Closed"],{band:GR}), 520), BRONZE, { f: 0.012, mat: "lacquer" }); exitSign(R, 7, 2.96, { w: 0.44 }); extinguisher(R, 9.48); evacuation(R,4.605,2.24); });
    yield; garrafon(k, 6.55, 3.3, -P / 2, { stand: hex("#7c8a93") }); R.solids.push([6.3, 3.05, 6.8, 3.55]); yield; bin(R, 6.5, 0.35, -P / 2, "sorted"); R.solids.push([6.2, -0.2, 6.8, 0.9]); yield; gel(R, -1.75, 1.05, 4.95, { post: true, rot: P }); R.solids.push([-1.95, 4.75, -1.55, 5.15]); yield; camera(k, 0, R.h, 0.2); yield; camera(k, 3.0, R.h, 4.65);
    // Milk glass shades on long stems over the counter.

    // Keep the bottoms of the milk glass shades above both lines of the name on the way in.
    yield; for (const x of [-3.405, -.953, 1.24, 3.42]) milkPendant(R,x,3.65,-3.45,1.045,10); for (const [x, z, q, dead] of [[-3.6, 1.7, 0, 0], [3.6, 1.7, 0, 0], [-5.9, -1.0, P / 2, 0], [5.9, 1.6, P / 2, 0]] as [number, number, number, number][]) tubeLamp(R, x, 3.55, z, 1.5, { rot: q, power: 24, dead: !!dead, tint: hex("#e9e6de") }); for (const x of [-4.4, -1.5, 1.6, 4.4]) R.lamp([x, 3.9, -4.1], 20, [1, 0.94, 0.85], 0.35);
    yield; fan(R, 0, 1.3, { blades: BRONZE, size: 1.15 }); yield; fan(R, 5.5, -1.7, { blades: BRONZE, size: 1.2, drop: 0.6 });
    yield; barrel(k);
    yield; pot(k,6.4,4.85,.26,.45,NAVY,{mat:"gloss"}); yield; fern(k,6.4,.405,4.85,.51,4);
    yield; pot(k,-6.5,1.55,.19,.34,C.cream,{mat:"gloss"}); yield; fern(k,-6.5,.3,1.55,.36,9);
    yield; R.solids.push([6.05,4.5,6.75,5.2],[5.5,-4.9,6.2,-4.2],[-6.75,1.3,-6.25,1.8]);
  },
};

/** The noticeboard beside the stamp machine. */
function notice3(R: Parameters<RoomSpec["build"]>[0], x: number, y: number) {
  const cat: Draw = (g, w, h) => { g.fillStyle = "#cfd3cc"; g.fillRect(0, 0, w, h); g.fillStyle = "#6d6f73"; g.beginPath(); g.ellipse(w * 0.5, h * 0.72, w * 0.24, h * 0.3, 0, 0, 7); g.arc(w * 0.5, h * 0.42, h * 0.22, 0, 7); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w * 0.5 + s * h * 0.21, h * 0.36); g.lineTo(w * 0.5 + s * h * 0.2, h * 0.08); g.lineTo(w * 0.5 + s * h * 0.05, h * 0.24); g.fill(); } g.fillStyle = "#e6c84a"; for (const s of [-1, 1]) { g.beginPath(); g.arc(w * 0.5 + s * h * 0.085, h * 0.42, h * 0.035, 0, 7); g.fill(); } };
  noticeBoard(R, x, y, 1.46, 0.96, OAK, [
    [-.52,.17,.21,.297,leaflet("Hours",["Mon–Fri|8 a.m.–5 p.m.","Saturday|9 a.m.–noon","Sunday|Closed"],{band:GR})],
    [-.49,-.18,.27,.325,leaflet("Sending gifts",["Check the gift box","Sign the form","Keep your receipt"],{band:PK})],
    [-.19,.15,.25,.35,leaflet("Missed delivery?",["Bring your notice","and a photo ID","Sign at the desk"],{band:PK})],
    [-.18,-.21,.215,.29,leaflet("MISSING",["Smokey","Near Town Square"],{pic:cat,bg:"#faf2d0"})],
    [.14,.22,.21,.29,leaflet("No loose batteries",["No perfume","Declare liquids","or perishables"],{band:GR})],
    [.15,-.14,.24,.295,leaflet("Insurance",["Up to $200","Extra cover $4.35"],{bg:"#e5efee",band:"#416455"})],
    [.47,.21,.24,.28,leaflet("English classes",["Public library","Tuesday at 6"],{hand:true,bg:"#dcebf2"})],
    [.51,-.08,.24,.22,leaflet("Room for rent",["Near the pier"],{hand:true,bg:"#f6e2c7"})],
    [.39,-.32,.19,.11,leaflet("Collection",["5 p.m."],{hand:true,bg:"#f7eeb5"})],
  ]);
}
/** Raised panels, rubbed oak curb and a brass rail. */
function* counter(R: Parameters<RoomSpec["build"]>[0], lab: [number, number, number, number]): Generator<void, void> {
  const { k } = R, cz = -3.4, W = 7, D = 1.1, F = cz + D / 2, T = 1.08, B0 = cz - D / 2, wood = mul(OAK, 0.92); k.box("oak", 0, 0.1, cz - .02, W - .04, T - .145, D - .12, { tint: mul(OAK, 0.8), lm: 7, skip: "tb" }); k.box("rubber", 0, 0, cz - 0.04, W - 0.14, 0.1, D - 0.2, { tint: [0.03, 0.028, 0.026], lm: 4, skip: "bt" });
  yield; k.box("oak",0,T-.045,cz,W+.12,.045,D+.12,{tint:OAK,lm:22,bevel:.01,skip:""});
  // (rubbed pale where forearms and parcels lie)
  yield; worn(k, "oak", -W / 2 - 0.04, W / 2 + 0.04, T, F + 0.049, 0.118, OAK, { by: 0.55, seed: 3, lm: 22 }); yield; worn(k, "oak", -W / 2 - 0.04, W / 2 + 0.04, T, B0 + 0.082, 0.12, OAK, { by: 0.35, seed: 8, lm: 16 });
  yield; for(const [h,b] of [[.1,.134],[.88,.15]]) k.box("oak",0,h,cz-.017,W+.01,b,D-.024,{tint:wood,lm:11,bevel:.008,skip:"b"});
  yield; for(const h of [.111,.88]) k.box("oak",0,h,F-.021,W+.006,.025,.026,{tint:SHELF,lm:6,bevel:.005,skip:"n"});
  yield; for(let i=0;i<10;i++){
    const x=(i-4.5)*.696;
    k.box("oak",x,.244,F-.064,.588,.626,.032,{tint:mul(OAK,.71+.046*(i%4)),lm:15,rot:true,off:[i*.81,.24],bevel:.012,skip:"n"});
    for(const s of [-1,1]){
      k.box("oak",x,.557+s*.321,F-.052,.62,.014,.026,{tint:OAK,lm:4,skip:"n"});
      k.box("oak",x+s*.302,.242,F-.052,.015,.629,.026,{tint:OAK,lm:4,skip:"n"});
    }
  }
  yield; for(let i=-5;i<=5;i++) k.box("oak",i*.696,.234,F-.048,.074,.646,.054,{tint:mul(wood,.82),lm:7,rot:true,bevel:.005,skip:"ntb"});
  yield; k.tube("brass",[[-3.29,.155,F-.025],[-3.29,.155,F+.069],[3.29,.155,F+.069],[3.29,.155,F-.025]],.016,10,{tint:BRASS,lm:5});
  yield; for(const x of [-2,0,2]) k.tube("brass",[[x,.155,F-.026],[x,.155,F+.058]],.015,8,{tint:BRASS,lm:4});
  yield; for(const x of [-1.77,1.52]) grille(k,x,T,-2.922);

  yield; register(R, -1.3, T, -3.55, P + 0.08, { lines: ["Maple Harbor", "2 × Stamp|3.50", "Priority|76.40", "Total|79.90"] }); yield; receipts(R, -0.92, T, -3.7, P - 0.15); yield; terminal(R,"$79.90",()=>cardReader(k, -0.98, T, -3.12, 0.2)); 
  yield; handCard(R,.61,T,-3.04,"Cash or card",{w:.185,rot:-.13});
  yield; imprint(k.pieces[k.pieces.length-2],R.pic(.185,.075,plaque("Cash or card",PK,"#fff4dd",{size:.54,border:"#c9b285",worn:.02}),1480));
  yield; handCard(R, -0.657, T, -2.98, "Pickup\nPhoto ID", { w: 0.15, rot: 0.14 });
  yield; imprint(k.pieces[k.pieces.length-2],R.pic(.15,.095,(g,w,h)=>{
    g.fillStyle="#fcf5e1";g.fillRect(0,0,w,h);
    g.fillStyle=PK;g.fillRect(0,0,w,h*.436);
    g.fillStyle="#fff";g.textBaseline="middle";g.textAlign="center";
    fit(g,"PICKUP",w*.5,h*.224,w*.867,h*.246,SANS,"700");
    g.fillStyle=GR;fit(g,"Show photo ID",w*.5,h*.706,w*.887,h*.289,SANS,"700");
  },1710));
  yield; radio(k, -3.25, T, -3.72, P + 0.4, hex("#7a8f86")); yield; tapeGun(k, 1.68, T, -3.62, 0.5); yield; cable(k, [2.62, T + 0.02, -3.43], [2.9, T - 0.3, -3.96], 0.05); yield; monitor(k, 1.3, T, -3.55, P + 0.25, { w: 0.44, up: 0.1 }); yield; letterPile(k, -2.62, T, -3.05, 0.26, 4, 7); yield; sent(R, "wrapped", -1.96, T, -3.22, 0.34, 0.2, 0.26, 0.24, 1, lab); yield; sent(R, "mailer", -1.98, T + 0.202, -3.23, 0.24, 0.035, 0.18, 0.5, 5, lab);
  // rubber stamps on their pads, a tray with forms, the sheet of stamps somebody is choosing from
  yield; for (const [x, z, a, c] of [[0.92, -3.1, 0.1, RED], [1.06, -3.14, -0.25, hex("#7a2f22")]] as [number, number, number, RGB][]) k.at(x, T, z, a, () => { k.box("lacquer", 0, 0, 0, 0.11, 0.022, 0.08, { tint: IRON, lm: 3, bevel: 0.006 }); k.box("oak", 0, 0.022, 0, 0.05, 0.03, 0.05, { tint: OAK, lm: 2, bevel: 0.004 }); k.lathe("lacquer", 0, 0.052, 0, [[0.011, 0], [0.01, 0.03], [0.02, 0.05], [0.021, 0.07], [0, 0.08]], 14, { tint: c, lm: 2 }); });
  yield; const F6=R.pic(.21,.297,customs,1360,"customs");
  yield; papers(k,.4,T,-3.5,P+.18,4,{pic:F6,seed:5});
  yield; papers(k,.065,T,-3.038,.105,1,{pic:F6,seed:8});
  yield; papers(k,-.187,T,-3.04,-.11,1,{w:.124,h:.223,pic:R.pic(.124,.223,receipt,2050),seed:6});
  yield; papers(k,2.24,T,-2.946,-.065,1,{w:.19,h:.124,pic:R.pic(.19,.124,notice("Pickup notice",["Photo ID required","Signature  __________"],{band:PK,bg:"#ffe3db"}),1180),seed:2});
  yield; k.tube("lacquer",[[.221,T+.0045,-2.953],[.306,T+.0045,-3.074]],.0042,7,{tint:NAVY,lm:1});
  yield; k.tube("brass",[[.221,T+.0045,-2.953],[.215,T+.0045,-2.944]],t=>.004-.0034*t,7,{tint:BRASS,lm:1});
  yield; k.tube("brass",[[.294,T+.0045,-3.057],[.296,T+.0045,-3.06]],.0046,7,{tint:BRASS,lm:1});
  yield; trays(k,-2.28,T,-3.62,P+.05,2,BRONZE); yield; papers(k,-2.28,T+.1005,-3.62,P+.05,3,{pic:F6});
  yield; pens(k,.72,T,-3.78,NAVY,7); yield; deskThings(k,.605,T,-3.78,P,["stapler"],NAVY);
  yield; k.at(-.588,T,-3.287,-.045,()=>{
    k.box("oak",0,0,0,.47,.02,.082,{tint:SHELF,lm:6,bevel:.004});
    k.box("brass",0,.02,0,.456,.291,.012,{tint:BRASS,lm:8,skip:"b"});
    k.rect("pic",[-.222,.026,.0068],[.444,0,0],[0,.279,0],{pic:R.pic(.444,.279,rates,1490),lm:8,noCast:true});
  });
  yield; papers(k, -.42, T, -3.02, -.085, 2, { w: 0.2, h: 0.15, seed: 3, pic: R.pic(0.2, 0.15, (g, a, b) => { g.fillStyle = "#fbf8ee"; g.fillRect(0, 0, a, b); const Q = issues; for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { if (j === 0 && i > 2) { g.fillStyle = "#e9e2d0"; g.fillRect(a * (0.045 + i * 0.185), b * (0.06 + j * 0.305), a * 0.16, b * 0.27); continue; } g.save(); g.translate(a * (0.045 + i * 0.185), b * (0.06 + j * 0.305)); g.beginPath(); g.rect(0, 0, a * 0.16, b * 0.27); g.clip(); Q[(i + j) % 3](g, a * 0.16, b * 0.217); g.fillStyle=GR; g.textAlign="center"; g.textBaseline="middle"; fit(g,"USA   $1.75",a*.08,b*.245,a*.16,b*.044,SANS,"800"); g.restore(); } }, 1600, "sheetlet") });
  // the scales, with somebody's box on them
  yield; k.box("lacquer", 2.2, T, -3.3, 0.5, 0.06, 0.42, { tint: [0.78, 0.78, 0.76], lm: 7, bevel: 0.012 }); k.box("brushed", 2.2, T + 0.06, -3.3, 0.46, 0.014, 0.38, { tint: [0.7, 0.7, 0.7], lm: 8, bevel: 0.005 }); yield; sent(R, "box", 2.2, T + 0.074, -3.3, 0.38, 0.25, 0.29, 0.08, 7, lab); yield; board(k, "lacquer", [[2.62, T, -3.42], [2.62, T + 0.24, -3.42]], [1, 0, 0], 0.04, 0.02, { tint: [0.6, 0.6, 0.6], lm: 2 }); k.box("lacquer", 2.62, T + 0.22, -3.41, 0.24, 0.1, 0.03, { tint: IRON, lm: 4, bevel: 0.006, skip: "" }); for (const s of [1, -1]) k.rect("pic-lit", [2.62 - s * 0.1, T + 0.235, -3.41 + s * 0.0156], [s * 0.2, 0, 0], [0, 0.07, 0], { pic: R.pic(0.2, 0.07, (g, a, b) => { g.fillStyle = "#101512"; g.fillRect(0, 0, a, b); g.fillStyle = "#c6f56a"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "3 lb 4 oz", a / 2, b * 0.54, a * 0.86, b * 0.7, "monospace", "700"); }, 700, "weight"), lm: 0.4, noCast: true });
  yield; k.rect("pic", [2.12,T+.011,-3.089], [.16,0,0], [0,.038,0], {
    pic:R.pic(.16,.038,plaque("3 lb 4 oz","#161e1e","#d5e791",{font:"monospace",size:.75,border:null,worn:0}),890),lm:4,noCast:true
  });
  // postcards in a turning stand
  yield; k.lathe("steel", 3.15, T, -3.2, [[0.09, 0], [0.09, 0.01], [0.012, 0.02], [0.009, 0.5], [0.014, 0.51], [0, 0.52]], 18, { tint: IRON, lm: 3 }); const V = [card, coast, card2].map((q, i) => R.pic(0.15, 0.105, q, 640, "pc" + i)); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) k.at(3.15, T + 0.08 + j * 0.145, -3.2, (i * P) / 2 + 0.4, () => { k.grid("pic", [[[-0.06, 0, 0.077], [0.06, 0, 0.077]], [[-0.06, 0.095, 0.064], [0.06, 0.095, 0.064]]], { pic: V[(i + j) % 3], lm: 6 }); k.grid("linen", [[[0.06, 0, 0.076], [-0.06, 0, 0.076]], [[0.06, 0.095, 0.063], [-0.06, 0.095, 0.063]]], { tint: WHITE, lm: 3 }); k.box("steel", 0,-.004,.04,.008,.004,.064,{tint:IRON,lm:1,skip:""}); k.box("steel", 0, -0.004, 0.075, 0.13, 0.004, 0.016, { tint: IRON, lm: 1, skip: "" }); });
  yield; pot(k, -3.2, -3.1, 0.075, 0.12, STONE, { y:T,mat:"gloss" }); yield; fern(k, -3.2, T + 0.11, -3.1, 0.2, 7); yield; cup(k, -0.62, T, -3.62, WHITE, { fill: [0.05, 0.022, 0.01], turn: 2 }); yield; soft(k, "lacquer", -0.3, T, -3.72, 0.14, 0.07, 0.07, { tint: RED, lm: 4, e: 0.5 });
}
/** A bag of canvas for the post on its frame with wheels, letters up to its rim, a word on it. */
function mailbag(R: Parameters<RoomSpec["build"]>[0], x: number, z: number, rot: number, word: string, ink: string) { const { k } = R, S = { tint: [0.55, 0.57, 0.56] as RGB, lm: 3 }, w = 0.62, d = 0.48, h = 0.86, C: RGB = hex("#cfc3a4"); k.at(x, 0, z, rot, () => { for (const a of [-1, 1]) for (const b of [-1, 1]) { k.tube("steel", [[a * w / 2, 0.06, b * d / 2], [a * w / 2, h, b * d / 2]], 0.012, 7, S); soft(k, "rubber", a * w / 2, 0, b * d / 2, 0.035, 0.07, 0.07, { tint: [0.04, 0.04, 0.04], lm: 1, e: 1, seg: 9, rows: 6 }); } for (const y of [0.1, h]) { for (const b of [-1, 1]) k.tube("steel", [[-w / 2, y, b * d / 2], [w / 2, y, b * d / 2]], 0.011, 7, S); for (const a of [-1, 1]) k.tube("steel", [[a * w / 2, y, -d / 2], [a * w / 2, y, d / 2]], 0.011, 7, S); }
  const e = (a: number, n: number) => Math.sign(a) * Math.abs(a) ** n, ring = (s: number, y: number, bump: number): V3[] => Array.from({ length: 29 }, (_, i) => { const t = -(i / 28) * P * 2, q = 1 + bump * Math.sin(i * 1.9) + bump * 0.6 * Math.sin(i * 3.7 + y * 9); return [e(Math.cos(t), 0.4) * (w / 2) * s * q, y, e(Math.sin(t), 0.4) * (d / 2) * s * q]; }); k.grid("weave", [ring(0.6, 0.14, 0.02), ring(0.86, 0.16, 0.03), ring(0.95, 0.32, 0.035), ring(0.92, 0.55, 0.03), ring(0.95, 0.78, 0.015), ring(1.03, h + 0.01, 0)], { tint: C, lm: 9 }); k.grid("weave", [ring(1.1, h - 0.12, 0.014), ring(1.095, h + 0.002, 0.004), ring(1.05, h + 0.016, 0), ring(0.985, h + 0.016, 0)], { tint: mul(C, 1.06), lm: 8 }); k.grid("weave", [ring(0.98, h + 0.008, 0), ring(0.93, h - 0.2, 0.01)], { tint: mul(C, 0.8), lm: 5 });
  const r = rng(word.length * 7), T: RGB[] = [[0.9, 0.88, 0.82], [0.86, 0.78, 0.6], [0.8, 0.86, 0.9], [0.62, 0.44, 0.27], [0.92, 0.86, 0.84]]; k.poly("painted", [0, h - 0.17, 0], [1, 0, 0], [0, 0, -1], ring(0.93, 0, 0).slice(0, 28).map(([a, , b]): [number, number] => [a, -b]).reverse(), [], { tint: [0.5, 0.46, 0.38], lm: 4 }); for (let i = 0; i < 26; i++) { const X = (r() - 0.5) * w * 0.44, Z = (r() - 0.5) * d * 0.3, y = h - 0.16 + i * 0.0052, a = r() * 3, n = r() * 0.5 - 0.25; k.at(X, y, Z, a, () => { const W = 0.07 + r() * 0.035, D = 0.045 + r() * 0.035, c = T[Math.floor(r() * 5)]; k.grid("linen", [[[-W, 0, D], [W, n * W, D]], [[-W, 0.004, -D], [W, n * W + 0.004, -D]]], { tint: c, lm: 5 }); }); }
  k.rect("pic", [-0.17, 0.42, d / 2 + 0.022], [0.34, 0, 0], [0, 0.13, 0], { lm: 9, noCast: true, pic: R.pic(0.34, 0.13, (g, a, b) => { g.clearRect(0, 0, a, b); g.fillStyle = "#cfc3a4"; g.fillRect(0, 0, a, b); g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, word, a / 2, b * 0.55, a * 0.9, b * 0.78, SANS, "900"); }, 420, "bag" + word) }); }); }
/** The postman's bags over the back wheel (the bicycle stands along x at x, z), letters looking out. */
function saddlebags(k: Parameters<typeof table>[0], x: number, z: number) { k.at(x, 0, z, -P / 2, () => { for (const s of [-1, 1]) k.at(-0.5, 0.42, s * 0.13, s > 0 ? 0 : P, () => { soft(k, "leather", 0, 0, 0, 0.36, 0.3, 0.13, { tint: hex("#7a4a2a"), lm: 7, e: 0.3, ev: 0.35, seg: 18, rows: 7 }); k.grid("leather", [[0.31, -0.03], [0.32, 0.05], [0.24, 0.078], [0.12, 0.08]].map(([y, q]) => [-0.18, 0, 0.18].map((X): V3 => [X, y, q])).reverse(), { tint: hex("#8a5632"), lm: 6 }); for (const X of [-0.1, 0.1]) k.box("brass", X, 0.12, 0.081, 0.025, 0.03, 0.006, { tint: BRASS, lm: 1, skip: "n" }); }); }); }

function tapeGun(k: Parameters<typeof table>[0], x: number, y: number, z: number, rot: number) { k.at(x, y, z, rot, () => { k.tube("lacquer", [[-0.025, 0.055, 0], [0.025, 0.055, 0]], 0.052, 18, { tint: [0.7, 0.52, 0.3], lm: 3 }); for (const s of [-1, 1]) { k.box("lacquer", s * 0.03, 0.004, 0.04, 0.005, 0.1, 0.13, { tint: RED, lm: 2, bevel: 0.002, skip: "" }); } board(k, "lacquer", [[0, 0.09, -0.03], [0, 0.07, -0.09], [0, 0.03, -0.13]], [1, 0, 0], 0.03, 0.022, { tint: RED, lm: 3 }); k.box("steel", 0, 0.004, 0.11, 0.055, 0.03, 0.004, { tint: IRON, lm: 1, skip: "" }); }); }

// ---------------------------------------------------------------------------------------------- its pictures
const label: Draw = (g, w, h) => { g.fillStyle = "#fbfaf5"; g.fillRect(0, 0, w, h); g.fillStyle = PK; g.fillRect(0, 0, w, h * 0.2); g.fillStyle = "#26262a"; for (let i = 0; i < 4; i++) g.fillRect(w * 0.06, h * (0.3 + i * 0.1), w * [0.5, 0.62, 0.42, 0.3][i], h * 0.045); const r = rng(8); for (let x = w * 0.08; x < w * 0.9; ) { const a = w * (0.008 + r() * 0.02); g.fillRect(x, h * 0.74, a, h * 0.2); x += a + w * (0.008 + r() * 0.016); } };
const envelope: Draw = (g, w, h) => { g.fillStyle = "#fbf8f0"; g.fillRect(0, 0, w, h); const n = 22; for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? PK : GR; for (const y of [0, h * 0.93]) g.fillRect((w * i) / n, y, (w / n) * 0.6, h * 0.07); } g.strokeStyle = "rgba(60,60,70,.55)"; g.lineWidth = Math.max(1, h * 0.012); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(w * 0.4, h * (0.5 + i * 0.13)); g.lineTo(w * 0.85, h * (0.5 + i * 0.13)); g.stroke(); } g.fillStyle = "#d58a2a"; g.fillRect(w * 0.82, h * 0.14, w * 0.11, h * 0.25); };
const stamps: Draw = (g, w, h) => { g.fillStyle = "#fdf6ea"; g.fillRect(0, 0, w, h); g.fillStyle = PK; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "How many stamps?", w / 2, h * 0.14, w * 0.84, h * 0.12, SANS, "800"); issues.forEach((q, i) => { g.save(); g.translate(w * (0.09 + i * 0.29), h * 0.28); g.fillStyle = "#fff"; g.fillRect(0, 0, w * 0.24, h * 0.32); g.save(); g.translate(w * 0.015, h * 0.02); g.beginPath(); g.rect(0, 0, w * 0.21, h * 0.24); g.clip(); q(g, w * 0.21, h * 0.24); g.restore(); g.fillStyle = "#333"; fit(g, "$1.75", w * 0.12, h * 0.29, w * 0.2, h * 0.05, SANS, "800"); g.restore(); }); for (const [i, t] of ["1", "2", "5", "10"].entries()) { g.fillStyle = i === 1 ? PK : "#e7ddcb"; g.beginPath(); g.roundRect(w * (0.09 + i * 0.212), h * 0.7, w * 0.18, h * 0.2, h * 0.04); g.fill(); g.fillStyle = i === 1 ? "#fff" : "#4a4038"; fit(g, t, w * (0.18 + i * 0.212), h * 0.81, w * 0.14, h * 0.13, SANS, "800"); } };
/** A perforated sheet with three local scenes. */
const stampSheet: Draw = (g, w, h) => { g.fillStyle = PK; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, sign("STAMPS"), w / 2, h * 0.1, w * 0.8, h * 0.1, SANS, "900"); fit(g, sign("sold here"), w / 2, h * 0.18, w * 0.6, h * 0.05, SANS, "700"); const Q = issues; for (let i = 0; i < 6; i++) { const x = w * (0.1 + (i % 3) * 0.275), y = h * (0.25 + Math.floor(i / 3) * 0.31), a = w * 0.25, b = h * 0.27; g.fillStyle = "#fffaf0"; g.fillRect(x, y, a, b); g.fillStyle = PK; for (let j = 0; j < 9; j++) for (const [X, Y] of [[x + (a * (j + 0.5)) / 9, y], [x + (a * (j + 0.5)) / 9, y + b], [x, y + (b * (j + 0.5)) / 9], [x + a, y + (b * (j + 0.5)) / 9]]) { g.beginPath(); g.arc(X, Y, a * 0.03, 0, 7); g.fill(); } g.save(); g.translate(x + a * 0.1, y + b * 0.09); g.beginPath(); g.rect(0, 0, a * 0.8, b * 0.64); g.clip(); Q[i % 3](g, a * 0.8, b * 0.64); g.restore(); g.fillStyle = "#3a3028"; fit(g, sign("USA"), x + a * 0.36, y + b * 0.85, a * 0.5, b * 0.11, SANS, "800"); fit(g, "$1.75", x + a * 0.8, y + b * 0.85, a * 0.24, b * 0.11, SANS, "800"); } g.fillStyle = "#ffeed6"; fit(g, "Postcard stamps   ·   $1.75", w / 2, h * 0.93, w * 0.8, h * 0.06, SANS, "800"); };
const postcard: Draw = (g, w, h) => { g.fillStyle = "#fdf5e4"; g.fillRect(0, 0, w, h); g.save(); g.translate(w * 0.08, h * 0.06); g.beginPath(); g.rect(0, 0, w * 0.84, h * 0.56); g.clip(); card(g, w * 0.84, h * 0.56); g.restore(); g.fillStyle = PK; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, sign("Send a"), w / 2, h * 0.73, w * 0.8, h * 0.11, SERIF, "700"); fit(g, sign("postcard!"), w / 2, h * 0.86, w * 0.8, h * 0.13, SERIF, "700"); };
/** Where the mail goes: the land as dots (from Natural Earth, public domain), lines from here to the countries people send to. */
const LAND = "000ba781ff0000084fff8c00|7f7bda60fe001e02fffffffc|3ffffc39f0407effbfffffff|7ffffa30c000effffffffffe|fbfff0604001ebffffffff30|007ff8780008cffffffff040|003ffefc0014bfffffffe0c0|001ffffe0007fffffffff000|000ffff20007fffffffff000|000ffff80007bdefffffe800|000fffe0001e586fffff8000|000fff80001c17e7fffc8000|0007ff80000380fffffe9000|0003ff00001f81fffffe4000|0003f900001fffeffffe0000|0000e180003ffeeffffe0000|00006000007ffefcfffc0000|00006400007fff7c3de00000|00003c00007fff7830e00000|00000600007fffa030700000|00000200007fffd030300000|000001f8003ffff000010000|0000007e001dffe000440000|000000ff0000ffc0008c0000|000000ff8000ff80004e0000|000000ffe0007f8000263800|000000fff0007f8000000c80|000000fff0007f8000020240|0000007fe0007f8000006800|0000003fe0007fb00000e800|0000001fe0007f200001fc00|0000001fe0003e200007fe00|0000001f80003e200007fe00|0000003f80003e000007ff00|0000003f00001c000007ff00|0000003e0000100000041e00|0000003c0000000000000e04|000000380000000000000000".split("|");
const world: Draw = (g, w, h) => {
  g.fillStyle = "#a3c2c6"; g.fillRect(0, 0, w, h); const mx = w * 0.05, my = h * 0.16, s = Math.min((w * 0.9) / 96, (h * 0.8) / LAND.length), at = (lon: number, lat: number): [number, number] => { const L = lon < -168 ? lon + 360 : lon; return [mx + ((L + 168) / 352) * 96 * s, my + ((74 - lat) / 128) * 42 * s]; };
  LAND.forEach((row, j) => { [...row].forEach((c, q) => { const v = parseInt(c, 16); for (let b = 0; b < 4; b++) if (v & (8 >> b)) { const i = q * 4 + b; g.fillStyle = (i * 7 + j * 3) % 5 ? "#e9ddba" : "#d9c793"; g.beginPath(); g.arc(mx + (i + 0.5) * s, my + (j + 0.5) * s, s * 0.39, 0, 7); g.fill(); } }); });
  const [hx, hy] = at(-69, 44); g.lineCap = "round"; for (const [t, lon, lat, dx, dy, lift] of [["Canada",-115,54,-.015,-.05,.08],["Ireland",-8,53,-.043,-.043,.18],["Lithuania",24,55,.053,-.035,.16],["Spain",-4,40,-.016,.055,.1],["Argentina",-64,-34,.055,.03,-.08],["Australia",134,-25,-.016,.054,.16],["New Zealand",172,-41,-.036,-.018,.1]] as [string, number, number, number, number, number][]) { const [x, y] = at(lon, lat), cx = (x + hx) / 2, cy = Math.min(y, hy) - h * lift; g.strokeStyle = PK; g.lineWidth = h * 0.008; g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo(cx, lift < 0 ? (y + hy) / 2 : cy, x, y); g.stroke(); g.fillStyle = PK; g.beginPath(); g.arc(x, y, h * 0.012, 0, 7); g.fill(); g.textAlign = "center"; g.textBaseline = "middle"; g.font = `800 ${h * 0.034}px ${SANS}`; g.lineWidth = h * 0.012; g.strokeStyle = "#a3c2c6"; g.strokeText(t, x + w * dx, y + h * dy); g.fillStyle = "#4a3a34"; g.fillText(t, x + w * dx, y + h * dy); } g.fillStyle = PK; g.beginPath(); g.arc(hx, hy, h * 0.024, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(hx, hy, h * 0.01, 0, 7); g.fill(); g.textAlign = "right"; g.font = `900 ${h * 0.036}px ${SANS}`; g.strokeStyle = "#a3c2c6"; g.lineWidth = h * 0.012; g.strokeText("Maple Harbor", hx - w * 0.012, hy + h * 0.045); g.fillStyle = PK; g.fillText("Maple Harbor", hx - w * 0.012, hy + h * 0.045);
  g.textAlign = "left"; fit(g, "From Maine to the world", w * 0.05, h * 0.085, w * 0.5, h * 0.085, SERIF, "700");
  // (folded once, hung in the sun since)
  for (const f of [0.25, 0.5, 0.75]) { const q = g.createLinearGradient(w * f - w * 0.006, 0, w * f + w * 0.006, 0); q.addColorStop(0, "rgba(60,50,30,0)"); q.addColorStop(0.45, "rgba(60,50,30,.22)"); q.addColorStop(0.55, "rgba(255,250,235,.4)"); q.addColorStop(1, "rgba(255,250,235,0)"); g.fillStyle = q; g.fillRect(w * f - w * 0.006, 0, w * 0.012, h); } const q = g.createLinearGradient(0, h * 0.496, 0, h * 0.506); q.addColorStop(0, "rgba(60,50,30,0)"); q.addColorStop(0.5, "rgba(60,50,30,.24)"); q.addColorStop(1, "rgba(255,250,235,.3)"); g.fillStyle = q; g.fillRect(0, h * 0.496, w, h * 0.01); const v = g.createLinearGradient(0, 0, w, 0); v.addColorStop(0, "rgba(246,226,176,.26)"); v.addColorStop(1, "rgba(246,226,176,.06)"); g.fillStyle = v; g.fillRect(0, 0, w, h);
};
/** The wire cart the parcels of the day come in on: a basket of thick wire on four wheels, 0.95 by 0.62, a canvas cloth hung over one side; `load` in its own frame, the basket's floor at 0.3. */
function wireCart(R: Parameters<RoomSpec["build"]>[0], x: number, z: number, rot: number, load: () => void) { const { k } = R, W = 0.95, D = 0.62, y0 = 0.28, y1 = 0.86, S = { tint: [0.2, 0.19, 0.175] as RGB, lm: 2 }, r = rng(12); k.at(x, 0, z, rot, () => {
  const wire = (a: V3, b: V3, t = 0.0042) => k.tube("steel", [a, b], t, 5, S), g = (v: number) => 1 + ((v - y0) / (y1 - y0)) * 0.09, U = Array.from({ length: 11 }, (_, i) => -W / 2 + (W * i) / 10), V = Array.from({ length: 8 }, (_, i) => -D / 2 + (D * i) / 7);
  for (const s of [-1, 1]) { for (const u of U) wire([u, y0, (s * D) / 2], [u * g(y1), y1, (s * D * g(y1)) / 2]); for (const v of V) wire([(s * W) / 2, y0, v], [(s * W * g(y1)) / 2, y1, v * g(y1)]); } for (const u of U) wire([u, y0, -D / 2], [u, y0, D / 2]);
  for (const [i, y] of [y0, 0.42, 0.56, 0.7, y1].entries()) { const q = g(y), t = i === 4 ? 0.0095 : i ? 0.0042 : 0.007, a = (W * q) / 2, b = (D * q) / 2; for (const s of [-1, 1]) { wire([-a, y, s * b], [a, y, s * b], t); wire([s * a, y, -b], [s * a, y, b], t); } }
  k.box("steel", 0, 0.17, 0, W - 0.06, 0.03, D - 0.08, { ...S, lm: 3, bevel: 0.004, skip: "" }); for (const a of [-1, 1]) for (const b of [-1, 1]) { const X = a * (W / 2 - 0.09), Z = b * (D / 2 - 0.08); k.tube("steel", [[X, 0.19, Z], [X, y0, Z]], 0.012, 7, S); k.lathe("steel", X, 0.12, Z, [[0.03, 0], [0.032, 0.05]], 12, S); for (const q of [-1, 1]) k.box("steel", X + q * 0.024, 0.05, Z + 0.02, 0.005, 0.09, 0.045, { ...S, lm: 1, skip: "" }); k.grid("rubber", [-0.019, -0.016, 0.016, 0.019].map((e, j) => Array.from({ length: 17 }, (_, i): V3 => { const t = (i / 16) * P * 2, R1 = j % 3 ? 0.066 : 0.055; return [X + e, 0.066 + Math.sin(t) * R1, Z + 0.03 + Math.cos(t) * R1]; })), { tint: [0.035, 0.034, 0.033], lm: 3 }); for (const q of [-1, 1]) k.poly("lacquer", [X + q * 0.0192, 0.066, Z + 0.03], [0, 0, -q], [0, 1, 0], Array.from({ length: 14 }, (_, i): [number, number] => [Math.cos((i / 14) * P * 2) * 0.056, Math.sin((i / 14) * P * 2) * 0.056]), [], { tint: [0.32, 0.31, 0.29], lm: 1 }); }
  // (canvas over the rim, long folds, its hem not straight)
  const b = (D * g(y1)) / 2, cols = 26, X = (i: number) => -0.44 + (0.62 * i) / cols, hem = Array.from({ length: cols + 1 }, () => r() * 0.02), S2: [number, number][] = [[0.52, b - 0.09], [0.72, b - 0.05], [y1 - 0.01, b - 0.022], [y1 + 0.014, b], [y1 - 0.02, b + 0.026], [0.68, b + 0.022], [0.5, b + 0.014], [0.36, b + 0.018]]; for (const f of [false, true]) k.grid("painted", S2.map(([y, zz], j) => Array.from({ length: cols + 1 }, (_, i): V3 => { const n = Math.max(0, (j - 3) / 4), w = (0.011 * Math.sin(i * 1.05 + j * 0.25) + 0.006 * Math.sin(i * 2.3 + 1)) * n; return [X(i) + 0.01 * Math.sin(j + i * 0.3) * n, y + (j === 7 ? hem[i] - 0.03 * Math.sin(i * 0.24) : 0), zz + w + (f ? (j > 3 ? -0.003 : 0.003) : 0)]; })), { tint: hex("#ddd2bb"), lm: 9, flip: !f });
  k.box("plaster", 0, y0 + 0.006, 0, W - 0.03, 0.2, D - 0.03, { tint: CARD[3], lm: 6, skip: "b" }); load(); }); }
