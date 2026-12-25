// Harbor Bank. The vault, the compass rose and the roof are from the old hall.
import { HARBOR, brassSconce, milkPendant, sash, panelDoor } from "../maple/in-parts";
import { imprint, terminal } from "../maple/r2-lettering";
import { paperwork, exchange, charges, wire, frieze } from "../maple/r-bank";
import { coastChart } from "../maple/in-art";
import { harborPainting } from "../maple/in-coast";

import type { Spot } from "@/game/real/folk";
import { SANS, SERIF, fit, plaque, sign } from "@/game/real/rooms/letters";
import { BRASS, WHITE, cup, floorLamp, framed, minisplit, pot, sofa, socket, table } from "@/game/real/rooms/furniture";
import { books } from "@/game/real/rooms/goods";
import { coinBags, drips, flask, leaflet, standing, sweets, worn } from "@/game/real/rooms/postal";
import { fern, fig, snake, within } from "@/game/real/rooms/greens";
import { cashpoint, chainPen, clock, coffers, dish, flutes, keys, leaflets, monitor, notice, papers, pens, phone, program, raised, ropes, sheetSign, slats, swivel, trays, tub } from "@/game/real/rooms/office";
import { ceiling, entrance, floor, wall } from "@/game/real/rooms/parts";
import { hex, mul, type Draw, type RGB, type RoomSpec, type V3 } from "@/game/real/rooms/set";
import { disc, round, soft } from "@/game/real/rooms/shapes";
import { rng } from "@/game/real/kit";
import { bin, camera, cardReader, deskThings, evacuation, exitSign, extinguisher, handCard, papers as stuck, receipts, rubberMat, vent } from "@/game/real/rooms/details";
import { leafShade } from "@/game/real/rooms/boughs";
import { lectern } from "@/game/real/rooms/halls";
import { COOL, COOLGLOW, STEEL, ashlar, coins, dipTray, gel, keypad, noteCounter, notes, screen, sensor, speaker, strip, taskLamp } from "@/game/real/rooms/service";
import { family } from "@/game/real/rooms/house";
import { lockers } from "@/game/real/rooms/office";

// A little old lacquer still clings to the brass along the queue.
const AGED = hex("#bfb095");
const PAINT = hex("#e6dfcd"), ROCK = hex("#788480"), LIME = hex("#dad2bf"), OAK: RGB = HARBOR.walnut, NAVY = hex("#192f49"), INK = "#14263b", STONE = hex("#ece3d3"), SAND = hex("#d8c6a6"), BRONZE = hex("#2a2521"), LINEN = hex("#e4dac6"), GREEN = hex("#2f6f59");
const P = Math.PI;
const people: Spot[] = [
  // (the game's two guests, where it has them)
  { who: "mark", x: -3.0, z: 1.42, rot: P - 0.35, move: "shift", hold: "phone", t: 3, wear: { top: "#e4ded0", bottom: "#46566a" } }, { who: "lucy", x: -6, z: 3.3, rot: P, move: "wait", t: 1, wear: { top: "#c9785a", bottom: "#efe6d6" } },
  // the tellers beside Aaron and whom they serve
  { who: "pili", x: -3.3, z: -4.8, rot: 0, move: "talkA", t: 2, wear: { top: "#f1efe9", bottom: "#1d2f4c", hair: "#2b1d16" } }, { who: "luis", x: 3.3, z: -4.8, rot: 0, move: "talkB", t: 5, wear: { top: "#dfe7f0", bottom: "#1d2f4c" } }, { who: "maggie", x: -3.2, z: -2.72, rot: P, move: "talkB", t: 1, wear: { top: "#7e8f86", bottom: "#e9dfcb" } }, { who: "rene", x: 3.4, z: -2.7, rot: P + 0.1, move: "wait", t: 4, wear: { top: "#e8cfa2", bottom: "#4d4a44" } },
  // whoever opens an account, at the desk
  { who: "sophie", x: -7.22, z: -2.1, rot: P / 2, move: "sitTalk", seat: 0.45, t: 2, wear: { top: "#23406a", bottom: "#23262c", hair: "#231712" } }, { who: "ana", x: -5.66, z: -1.68, rot: -P / 2 - 0.1, move: "sit", seat: 0.43, t: 4, wear: { top: "#e0a987" } }, { who: "luis", x: -5.66, z: -2.52, rot: -P / 2 + 0.1, move: "sitTalk", seat: 0.43, t: 6, wear: { top: "#efe8da", bottom: "#64705c", skin: "#c08a60", hair: "#3b2618" } },
  // those who wait, and the guard
  { who: "frank", x: 7.24, z: 3.32, rot: -P / 2, move: "sit", seat: 0.41, t: 5, wear: { top: "#e9e2d2", bottom: "#6b6455" } }, { who: "ines", x: 4.8, z: 2.19, rot: P / 2 + 0.2, move: "sitTalk", seat: 0.44, t: 3, wear: { top: "#b8553c" } }, { who: "beto", x: 1.95, z: 5.35, rot: P - 0.35, move: "hip", t: 2, wear: { top: "#2b3644", bottom: "#1c232c" } },
];

export const bank: RoomSpec = {
  id: "bank", face: "n", h: 4.8, views: { front: 24, right: 14 }, people, day: 8, exposure: 3.93, outside: 1.27, deep: -.18, polish: .68,
  build(R) {
    const { k, w, d } = R, inn = entrance(R, { frame: BRONZE, leaf: BRONZE, h: 2.8, mat: hex("#2c4568") });
    // Tall sashes facing the square and the side street.
    const opening = (x: number) => ({ x: x - 0.9, y: 0.95, w: 1.8, h: 2.95 }), side = [1.6, 6.4, 8.8].map(opening), front = [2.0, 4.7, 11.3, 14.0].map(opening), bay = { x: 3.36, y: 0.06, w: 1.28, h: 3.1, blind: 0.2 }, L = { mat: "plaster", tint: LIME, skirt: null, crown: null };
    wall(R, "back", [], L); wall(R, "left", [], L); wall(R, "right", [...side, bay], L); wall(R, "front", [inn, ...front], L);
    for (const q of side) sash(R, "right", q, { pairs: 1, casing: OAK });
    for (const q of front) sash(R, "front", q, { pairs: 1, casing: OAK });
    for (const [i, q] of [...front, inn].entries()) leafShade(R, "front", q, { seed: 83 + i, open: .39, gaps: 1.92, out: 1.1 });
    floor(R, "pulido", { tint: [.46, .504, .515] });
    ceiling(R, { mat: "pressedTin", tint: PAINT, lm: 8 });
    coffers(R, 5, 4, { tint: PAINT });
    // Tin below the old beams over the counter. Seven shades in a row.
    const Q = 4.32;
    k.rect("pressedTin", [-8, Q, -6], [16,0,0], [0,0,4.45], { tint: PAINT, lm: 13 });
    k.box("lacquer", 0, Q, -1.555, 16, R.h-Q, .075, { tint: PAINT, lm: 9, bevel: .006, skip: "ewt" });
    for (const y of [Q-.014,Q+.042,Q+.387]) k.box("lacquer", 0, y, -1.51, 16, .025, .042, { tint: PAINT, lm: 6, bevel: .006, skip: "ew" });
    k.box("oak", 0, Q-.131,-5.941, 16,.131,.118,{tint:OAK,lm:8,bevel:.005,skip:"ntew"});
    for (let i = -3; i <= 3; i++) milkPendant(R, i * 2.48, 3.87, -2.31, .89, 15, Q);
    for (const x of [-4.06,4.06]) sensor(k, x, Q, -3.88, "smoke");
    camera(k, -1.86, Q, -2.43); camera(k, 6.6, Q, -1.9);
    const foot = (a: number, b: number) => {
      const x = (a+b)/2, width = b-a;
      k.box("raisedPanel", x, .09, .012, width, .737, .024, { tint: OAK, lm: 10, skip: "ntb" });
      k.box("oak", x, .827, .025, width, .033, .05, { tint: OAK, lm: 8, skip: "n", bevel: .006 });
      k.box("oak", x, 0, .018, width, .09, .036, { tint: mul(OAK, .68), lm: 6, skip: "bn" });
    };
    R.wall("left", (_, len) => foot(0, len)); R.wall("back", () => { foot(0, 1.52); foot(2.58, 2.9); foot(13.1, 16); }); R.wall("right", (_, len) => { foot(0, bay.x - 0.03); foot(bay.x + bay.w + 0.03, len); }); R.wall("front", (_, len) => { foot(0, inn.x - 0.11); foot(inn.x + inn.w + 0.11, len); });
    // a band of blue stone with fine brass lines round the hall, and the rose of the winds by the door
    const inlay = (x: number, z: number, a: number, b: number, c: RGB, m = "marble", y = 0.004) => k.rect(m, [x, y, z], [a, 0, 0], [0, 0, -b], { tint: c, lm: 14, noCast: true }); const X0 = -4.6, X1 = 4.6, Z0 = 5.0, Z1 = -2.3; for (const [x, z, a, b] of [[X0, Z0, X1 - X0, 0.22], [X0, Z1 + 0.22, X1 - X0, 0.22], [X0, Z0 - 0.22, 0.22, Z0 - Z1 - 0.44], [X1 - 0.22, Z0 - 0.22, 0.22, Z0 - Z1 - 0.44]]) { inlay(x, z, a, b, hex("#7f93a6")); if (a > b) for (const q of [0, b]) inlay(x, z - q + 0.006, a, 0.012, [0.75, 0.56, 0.32], "brass", 0.0055); else for (const q of [0, a]) inlay(x + q - 0.006, z, 0.012, b, [0.75, 0.56, 0.32], "brass", 0.0055); } rose(R, 0, 3.42, 1.12);
    // ---- the wall behind the counter: oak slats, a ledge with light, the name in brass, the vault
    R.wall("back", () => {
      const T = 2.98, S0 = 2.9, S1 = 9.95, V0 = 9.95, V1 = 13.05;
      const masonry=k.pieces.length;
      ashlar(k, S0, 13.1, 0, T, { tint: ROCK, mat: "soapstone", w: 1.18, h: 0.5, d: 0.06, gap: [V0, 0, V1, T] });
      const [u,v,r,t]=R.pic(S1-S0,T/6,frieze,355);
      const uAt=(x:number)=>u+(r-u)*(x+w/2-S0)/(S1-S0);
      for(const block of k.pieces.slice(masonry)){
        // The large face of each block, leaving its bevel and the mortar intact.
        if(block.mat==="soapstone"&&block.nor[2]>.999&&Math.abs(block.pos[1]-T*4/6)<.02
          &&block.pos[3]-block.pos[0]>.25){
          imprint(block,[uAt(block.pos[0]),v,uAt(block.pos[3]),t]);
        }
      }
      k.box("brushed", (S0 + 13.1) / 2, T, 0.11, 13.1 - S0 + 0.12, 0.06, 0.22, { tint: STEEL, lm: 10, bevel: 0.004, skip: "n" }); k.box("glow", (S0 + 13.1) / 2, T + 0.064, 0.09, 13.1 - S0 - 0.1, 0.012, 0.03, { tint: COOLGLOW, lm: 0.4, skip: "", noCast: true }); for (let i = 0; i < 9; i++) R.lamp([S0 + 0.6 + i * 1.13, T + 0.16, 0.13], 3.4, COOL);
      raised(R, 8, 3.75, 5.62, .52, sign("Harbor Bank · Since 1912"), [.003, .0075, .018], { font: SERIF, wt: "700", space: .012, deep: .025, px: 359 });
      clock(R, 3.55, 3.72, .325, { rim: AGED, mat: "brass" }); vault(R, 11.5, 1.55, V0, V1, T); keypad(k, 13.24, 1.25);

      // safe-deposit boxes to the right of the vault; the staff's door is on the left
      lockers(k, 13.42, 0.98, 6, 5, 0.31, 0.24, { tint: [0.6, 0.62, 0.64], frame: [0.34, 0.36, 0.38], d: 0.1, knob: STEEL, mat: "brushed", number: (i) => R.pic(0.09, 0.06, (g, a, b) => { g.fillStyle = "#1b3a63"; g.fillRect(0, 0, a, b); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, String(101 + i), a / 2, b * 0.55, a * 0.8, b * 0.74, SANS, "800"); }, 500) }); sheetSign(R, 14.35, 2.42, 1.3, 0.15, "Safe deposit boxes", INK, "#ffffff", { px: 380 });
      // a low cupboard under the stones
      k.box("lacquer", 5.6, 0.06, 0.27, 5.2, 0.7, 0.42, { tint: [0.7, 0.72, 0.73], lm: 7, skip: "tbn" }); k.box("marble", 5.6, 0.76, 0.275, 5.28, 0.03, 0.46, { tint: STONE, lm: 14, bevel: 0.005, skip: "" }); for (let i = 0; i < 7; i++) { k.box("lacquer", 3.0 + 0.743 * (i + 0.5), 0.1, 0.486, 0.732, 0.63, 0.018, { tint: [0.8, 0.82, 0.83], lm: 6, bevel: 0.003, skip: "n" }); k.box("brushed", 3.0 + 0.743 * (i + 0.5), 0.66, 0.5, 0.16, 0.01, 0.018, { tint: STEEL, lm: 1, skip: "n" }); } books(k, 3.15, 4.0, 0.79, 0.24, 9, { h: 0.3, d: 0.24 }); pot(k, 4.62, 0.27, 0.085, 0.14, HARBOR.navy, { y: 0.79, saucer: false }); fern(k, 4.62, 0.91, 0.27, 0.28, 4); k.box("lacquer", 5.35, 0.79, 0.29, 0.46, 0.26, 0.38, { tint: [0.72, 0.73, 0.73], lm: 6, bevel: 0.02 }); k.box("lacquer", 5.35, 0.95, 0.485, 0.32, 0.05, 0.02, { tint: [0.05, 0.05, 0.055], lm: 3, skip: "n" }); papers(k, 5.35, 1.051, 0.27, 0, 4); trays(k, 6.05, 0.79, 0.28, 0.05, 3, NAVY); books(k, 6.5, 7.1, 0.79, 0.24, 21, { h: 0.3, d: 0.24 }); pot(k, 7.75, 0.24, 0.08, 0.13, STONE, { y: 0.79, saucer: false }); fern(k, 7.75, 0.91, 0.24, 0.24, 6);
    });
    panelDoor(R, "back", 2.05, OAK, .9, 2.12, OAK); R.wall("back", () => { keypad(k, 2.72, 1.1); sheetSign(R, 2.05, 1.62, 0.42, 0.11, "Staff only", INK, "#ffffff", { z: 0.055, px: 560, font: SANS }); });
    counter(R);
    // The queue and the writing table.
    const POST: RGB = AGED; ropes(k, [-3.6, -1.8, 0, 1.8, 3.6].map((x, i) => [x, 0.8 + [0, 0.02, -0.02, 0.015, 0][i]]), { rope: NAVY, tint: POST, fat: 1.45 }); ropes(k, [-3.6, -2.0, -0.4, 1.25, 2.85].map((x, i) => [x, 2.0 + [0, 0.03, -0.02, 0.015, 0][i]]), { rope: NAVY, tint: POST, fat: 1.45 }); R.solids.push([-3.7, 1.9, 2.95, 2.1]);

    const [D, A, W] = [0,1,2].map(i=>R.pic(.21,.297,paperwork(i),1470,"hb-"+i));
    k.box("marble", -6, 1.06, 2.5, 2.04, 0.04, 0.84, { tint: STONE, lm: 18, bevel: 0.008, skip: "" }); for (const s of [-1, 1]) { k.box("lacquer", -6 + s * 0.9, 0, 2.5, 0.06, 1.06, 0.74, { tint: NAVY, lm: 9, bevel: 0.008, skip: "bt" }); } k.box("oak", -6, 0.16, 2.5, 1.74, 0.03, 0.66, { tint: OAK, lm: 7, bevel: 0.005, skip: "ew" }); k.box("oak", -6, 0.94, 2.5, 1.74, 0.12, 0.66, { tint: mul(OAK, 0.85), lm: 6, skip: "tew" }); k.box("oak", -6, 1.1, 2.2, 1.0, 0.2, 0.12, { tint: OAK, lm: 7, bevel: 0.006 }); for (const [i, p] of [D, W, A].entries()) { papers(k, -6.33 + i * 0.33, 1.1, 2.44, 0, 6, { pic: p, seed: i + 2 }); } papers(k, -6.02, 1.1, 2.74, 0.12, 1, { pic: A }); for (const x of [-6.86, -5.2]) chainPen(k, x, 1.1, 2.66, x < -6 ? -0.4 : -1.2); taskLamp(R, -6.78, 1.1, 2.24, 0.2); soft(k, "rubber", -5.3, 1.1, 2.3, 0.12, 0.03, 0.08, { tint: [0.05, 0.05, 0.06], lm: 2, e: 0.4 }); R.solids.push([-7.05, 2.05, -4.95, 2.95]);

    // ---- the desk for new accounts, under the old chart of the bay
    k.rect("woolRug", [-7.75, 0.004, -0.72], [2.95, 0, 0], [0, 0, -2.75], { tint: hex("#8194a4"), lm: 14, noCast: true }); k.rect("woolRug", [-7.66, 0.0075, -0.81], [2.77, 0, 0], [0, 0, -2.57], { tint: hex("#aab4ba"), lm: 14, noCast: true }); table(k, -6.45, -2.1, P / 2, 1.7, 0.74, OAK, { h: 0.75, legs: BRONZE, legMat: "steel" }); swivel(k, -7.24, -2.1, P / 2, { tint: NAVY }); for (const z of [-1.68, -2.52]) visitor(k, -5.66, z, -P / 2 + (z < -2 ? 0.1 : -0.1)); monitor(k, -6.62, 0.75, -1.5, -P / 2 + 0.35, { w: 0.46, pic: R.pic(0.46, 0.26, program(4, { title: "Harbor Bank" }), 380, "prog") }); keys(k, -6.72, 0.75, -2.08, -P / 2); papers(k, -6.36, 0.75, -2.32, P / 2 + 0.08, 3, { pic: A }); pens(k, -6.4, 0.75, -2.78, BRASS); cup(k, -6.68, 0.75, -2.66, WHITE, { fill: [0.05, 0.022, 0.01], turn: 1 }); pot(k, -6.3, -1.38, 0.055, 0.09, HARBOR.navy, { y: 0.75 }); fern(k, -6.3, 0.83, -1.38, 0.15, 3); k.box("brass", -6.2, 0.75, -1.8, 0.02, 0.07, 0.24, { tint: BRASS, lm: 4, bevel: 0.004 }); k.rect("pic", [-6.1885, 0.757, -1.69], [0, 0, -0.22], [0, 0.056, 0], { pic: R.pic(0.22, 0.056, plaque("New accounts", "#d7b066", "#2a2116", { border: null, size: 0.6, worn: 0 }), 800), lm: 4, noCast: true }); R.solids.push([-7.6, -3.0, -5.3, -1.2]);
    strip(R, -6.45, 2.72, -2.3, 1.6, { rot: P / 2, power: 13, top: 4.32 });
    R.wall("left", () => {
      framed(k, 8.1, 1.98, 2.9, 1.62, R.pic(2.9, 1.62, chart, 330), OAK, { mount: .12, f: .03 });
      for (const x of [6.32, 10.2]) brassSconce(R, x, 2.25);
      // (leaflets where the game has its stand; two notices over the writing table)
      const lf = [["Savings", "#1b3a63", "$0"], ["Debit", "#2f6f59", "$0"], ["Wires", "#a4522f", "→"], ["Home", "#c08a2e", "⌂"], ["Travel", "#3f7f8f", "✈"]].map(([t, c, m], i) => R.pic(0.105, 0.22, (g, a, b) => { g.fillStyle = "#faf6ec"; g.fillRect(0, 0, a, b); g.fillStyle = c; g.fillRect(0, 0, a, b * 0.42); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, t, a / 2, b * 0.13, a * 0.84, b * 0.12, SERIF, "700"); fit(g, m, a / 2, b * 0.3, a * 0.7, b * 0.14, SANS, "800"); g.fillStyle = "rgba(40,45,55,.5)"; for (let j = 0; j < 7; j++) g.fillRect(a * 0.12, b * (0.5 + j * 0.06), a * (0.5 + ((j * 3 + i) % 4) * 0.08), b * 0.018); }, 700));
      leaflets(k, 5.7, 0.5, 0.86, 3, 5, lf, { wood: OAK }); k.box("oak", 5.7, 0, 0.16, 0.9, 0.5, 0.3, { tint: mul(OAK, 0.85), lm: 7, bevel: 0.008, skip: "bn" }); sheetSign(R, 5.7, 1.72, 0.86, 0.17, "Banking guides", INK, "#f6e9cc", { px: 420 });
      framed(k, 2.95, 2.0, 0.78, 1.04, R.pic(0.78, 1.04, notice("Opening an\naccount", ["Photo ID", "Passport or license", "Proof of address", "Lease or utility bill", "Opening deposit of $25 or more"], { band: INK, dots: true, foot: "Ask a teller" }), 420), BRONZE, { f: 0.016, mat: "lacquer" }); framed(k, 4.02, 2.0, 0.78, 1.04, R.pic(0.78, 1.04, poster, 420), BRONZE, { f: 0.016, mat: "lacquer" }); minisplit(k, 3.5, 3.6); drips(k, 3.72, 3.56, 0.7, 5, PAINT, 6); stuck(R, 10.0, 1.62, 3, 5, { notes: ["Meeting\nMon 8:30", "Order\nnew bulbs", "Harvest fair\nSat 10 am"] }); { const old = R.pic(0.5, 0.36, harborPainting("",61), 420); framed(k, 5.4, 2.42, 0.5, 0.36, old, OAK, { f: 0.022, mount: 0.05 }); }
    });
    // The ATM and the waiting area.
    R.wall("right", () => { const x = 4.0; k.rect("lacquer", [bay.x + 0.02, 0.07, -0.19], [bay.w - 0.04, 0, 0], [0, 2.4, 0], { tint: NAVY, lm: 10 }); k.box("glow", x, 2.52, -0.12, 0.9, 0.01, 0.03, { tint: [4.4, 3.8, 2.8], lm: 0.4, skip: "", noCast: true }); k.box("oak", x, 2.53, -0.1, 1.27, 0.05, 0.19, { tint: OAK, lm: 6, bevel: 0.004, skip: "ew" }); R.lamp([x, 2.44, -0.04], 5, [1, 0.88, 0.7]); for (const X of [2.95, 5.05]) brassSconce(R, X, 2.15); k.at(0,0,.025,0,()=>socket(k, 10.3, .35)); });
    R.wall("right", () => { k.at(5.35, 3.35, 0, 0, () => camera(k, 0, 0, 0.02, "barrel")); vent(k, 5.9, 4.15, 0.6, 0.2); }); bin(R, 7.35, -0.95, -P / 2, "swing"); R.solids.push([7.1, -1.15, 7.7, -0.75]);
    lectern(R, 2.75, 5.45, P, NAVY); R.solids.push([2.45, 5.2, 3.05, 5.8]);
    gel(R, -3.4, 1.05, 5.3, { post: true, rot: P }); R.solids.push([-3.6, 5.1, -3.2, 5.5]);
    cashpoint(R, 7.62, -2.0, -P / 2, { tint: NAVY, screen: R.pic(0.46, 0.36, atmScreen, 560), head: R.pic(0.76, 0.22, plaque("ATM", INK, "#ffffff", { border: null, size: 0.5, worn: 0 }), 420) });
    k.rect("woolRug", [5.0, 0.004, 4.5], [2.7, 0, 0], [0, 0, -3.2], { tint: NAVY, lm: 14, noCast: true }); k.rect("woolRug", [5.09, 0.0065, 4.41], [2.52, 0, 0], [0, 0, -3.02], { tint: hex("#aab4ba"), lm: 14, noCast: true }); sofa(k, 7.35, 2.9, -P / 2, 2.2, hex("#5b7488"), { pillows: [HARBOR.navy, SAND], d: 0.88 }); for (const z of [2.2, 3.6]) tub(k, 4.7, z, P / 2 + (z < 3 ? 0.2 : -0.2), LINEN, { pillow: z < 3 ? undefined : HARBOR.navy }); R.solids.push([4.2, 1.7, 5.15, 2.7], [4.2, 3.1, 5.15, 4.1]);
    round(k, "marble", 6.05, 0.36, 2.9, 0.3, 0.035, { tint: STONE, lm: 18, seg: 36 }); k.lathe("oak", 6.05, 0, 2.9, [[0.2, 0], [0.2, 0.36]], 30, { tint: OAK, lm: 10, rot: true }); round(k, "oak", 6.05, 0.28, 3.42, 0.22, 0.03, { tint: mul(OAK, 0.8), lm: 16, seg: 32 }); k.lathe("steel", 6.05, 0, 3.42, [[0.17, 0], [0.17, 0.01], [0.02, 0.02], [0.02, 0.28]], 24, { tint: BRONZE, lm: 6 }); const mag = R.pic(0.21, 0.28, (g, a, b) => { chart(g, a, b * 0.72); g.fillStyle = "#b5532f"; g.fillRect(0, b * 0.72, a, b * 0.28); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "HARBOR", a / 2, b * 0.86, a * 0.8, b * 0.16, SERIF, "700"); }, 420); papers(k, 6.0, 0.395, 2.8, 1.9, 4, { pic: mag, h: 0.28, seed: 4 }); cup(k, 6.13, 0.395, 3.07, WHITE, { fill: [0.05, 0.022, 0.01] }); pot(k, 6.05, 3.44, 0.06, 0.09, GREEN, { y: 0.31 }); fern(k, 6.05, 0.39, 3.44, 0.2, 7); floorLamp(k, 7.55, 1.35, (p, q) => R.lamp(p, q), { power: 9 }); R.solids.push([7.35, 1.15, 7.75, 1.55]);
    // ---- lamps and plants
    for (const x of [-4.28, 0, 4.28]) milkPendant(R, x, 3.62, 3.42, 1.32, 24);
    const IN = [-w / 2, -d / 2, w / 2, d / 2]; pot(k, 6.35, -4.55, 0.29, 0.46, hex("#22406e")); snake(k, 6.35, 0.41, -4.55, 0.95, 4); R.solids.push([6.05, -4.85, 6.65, -4.25]); pot(k, 7, 5, 0.29, 0.48, STONE); within(k, IN, () => fig(k, 7, 0.42, 5, 2.0, 5, { leaf: 0.28 })); pot(k, -7.2, 5.1, 0.31, 0.52, NAVY); within(k, IN, () => fern(k, -7.2, .46, 5.1, .9, 8)); pot(k, -7.3, -5.2, 0.3, 0.46, STONE); within(k, IN, () => { fig(k, -7.36, 0.4, -5.24, 2.35, 9, { leaf: 0.26 }); fig(k, -7.2, 0.4, -5.12, 1.75, 14, { leaf: 0.24 }); fig(k, -7.4, 0.4, -5.06, 1.35, 23, { leaf: 0.22 }); }); pot(k, -1.75, 5.55, 0.17, 0.3, HARBOR.navy); snake(k, -1.75, 0.26, 5.55, 0.8, 4); R.solids.push([-1.95, 5.35, -1.55, 5.75]);
    R.wall("front", () => { raised(R, 8, 3.42, 3.1, 0.24, "Thank you for visiting", [0.012, 0.028, 0.07], { space: 0.05, deep: 0.018, px: 300 }); exitSign(R, 8, 3.06, { w: 0.5 }); extinguisher(R, 15.45); evacuation(R, 12.65, 1.75); framed(k, 3.35, 1.95, 0.36, 0.48, R.pic(0.36, 0.48, notice("Lobby hours", ["Mon–Fri|9 am–5 pm", "Saturday|Closed", "Sunday|Closed"], { band: INK }), 520), BRONZE, { f: 0.012, mat: "lacquer" }); });
  },
};

/** The long counter with its three windows: marble on blue flutes, screens of glass in steel, over them a housing of white metal with the windows' numbers. */
function counter(R: Parameters<RoomSpec["build"]>[0]) {
  const { k } = R, cz = -3.8, W = 10, D = 1.1, F = cz + D / 2, T = 1.08; k.box("marble", 0, T - 0.05, cz + 0.02, W + 0.12, 0.05, D + 0.1, { tint: hex("#dfe0dd"), lm: 22, bevel: 0.007, skip: "" }); k.box("lacquer", 0, 0.1, cz - 0.03, W - 0.06, T - 0.15, D - 0.14, { tint: [0.6, 0.62, 0.63], lm: 7, skip: "tbs" }); k.box("rubber", 0, 0, cz - 0.02, W - 0.1, 0.1, D - 0.14, { tint: [0.03, 0.028, 0.026], lm: 4, skip: "bt" });
  flutes(k, [-W / 2 + 0.02, 0.1, F - 0.05], [W - 0.04, 0, 0], [0, T - 0.15, 0], { tint: NAVY, pitch: 0.062, d: 0.026, lm: 16 }); for (const s of [-1, 1]) flutes(k, s < 0 ? [-W / 2 + 0.02, 0.1, cz - D / 2 + 0.02] : [W / 2 - 0.02, 0.1, F - 0.05], [0, 0, s < 0 ? D - 0.07 : -(D - 0.07)], [0, T - 0.15, 0], { tint: NAVY, pitch: 0.062, d: 0.022, lm: 12 }); k.box("brass", 0, 0.1, F - 0.03, W - 0.02, 0.022, 0.05, { tint: AGED, lm: 5, skip: "n" }); k.box("brass", 0, T - 0.072, F - 0.028, W - 0.02, 0.02, 0.05, { tint: AGED, lm: 5, skip: "n" });
  // the housing over it, hung from the ceiling, its lamps, and the windows' numbers
  const Y = 2.42, Z = -3.55, UP = 4.32; k.box("brass", 0, Y, Z, W + 0.1, 0.05, 0.07, { tint: AGED, lm: 9, bevel: 0.005, skip: "" }); for (const x of [-4.3, -2.95, 2.95, 4.3]) k.box("brass", x, Y + 0.05, Z, 0.04, UP - Y - 0.05, 0.04, { tint: AGED, lm: 3, skip: "tb" }); for (const [i, x] of [-3.3, 0, 3.3].entries()) { sheetSign(R, x, Y + 0.175, 1.62, 0.25, `${sign("Teller")} ${i + 1}`, INK, "#ffffff", { z: Z + 0.012, px: 400, lit: .19, rim: AGED, font: SERIF, size: .82 }); k.box("lacquer", x, Y + 0.05, Z, 1.62, 0.25, 0.02, { tint: NAVY, lm: 6, skip: "b" }); }
  k.box("glow", 0, Y - 0.006, Z - 0.02, W - 0.3, 0.007, 0.03, { tint: COOLGLOW, lm: 0.4, skip: "", noCast: true }); for (let i = 0; i < 9; i++) R.lamp([-4.4 + i * 1.1, Y - 0.06, Z - 0.05], 3.4, COOL);
  // glass in frames of steel: all the way across at 1 and 3, a place to speak through free at 2; blue walls between the windows
  for (const x of [-3.3, 3.3]) { screen(k, x, T, Y, Z, 3.26, { f: .05, tint: AGED }); speaker(k, x - 0.28, 1.47, Z); for (const s of [-1, 1]) k.box("rubber", x + s * 0.24, T, Z, 0.012, 0.07, 0.03, { tint: [0.05, 0.05, 0.05], lm: 1, skip: "tb" }); } for (const s of [-1, 1]) screen(k, s * 1.075, T, Y, Z, 1.11, { f: .05, tint: AGED }); for (const x of [-1.65, 1.65]) k.box("lacquer", x, T, cz - 0.1, 0.034, 0.46, 0.82, { tint: mul(NAVY, 1.15), lm: 8, bevel: 0.006, skip: "b" });
  // what lies at each window (the middle one leaves the view to the teller open)
  const prog = R.pic(0.46, 0.26, program(4, { title: "Harbor Bank" }), 380, "prog"), VIOLET = hex("#ab996f"), BLUE = hex("#869984"), ROSE = hex("#819991"); for (const [i, x] of [-3.3, 0, 3.3].entries()) { monitor(k, x + 0.62, T, -3.86, P + 0.35, { w: 0.44, pic: prog, up: 0.1 }); keys(k, x + 0.42, T, -4.16, P + 0.2); phone(k, x - 0.66, T, -4.06, P - 0.25); papers(k, x - 0.2, T, -4.1, P + 0.15 * (i - 1), 4 + i, { seed: i + 1 }); 
    imprint(k.pieces[k.pieces.length-1],R.pic(.21,.297,paperwork(i),1470,"hb-"+i),false,true);
    terminal(R,"READY",()=>cardReader(k, x - 0.42, T, -3.3, 0.15 - i * 0.12));
    dipTray(k, x, T, Z);
    if(i===1) imprint(k.pieces[k.pieces.length-1], R.pic(.2,.12,exchange,1710));
     stampSet(k, x - 0.95, T, -3.95, i); chainPen(k, x + 0.5, T, -3.34, 0.3 - i * 0.2); receipts(R, x + 0.98, T, -4.0, P); handCard(R, x + [0.98, 0.94, 1.0][i], T, -3.34, ["How did\nwe do?", "Ask about\nwire transfers", "Coin service\nTue and Thu"][i], { w: 0.12, rot: [0.16, -0.12, 0.08][i], bg: ["#f6efdc", "#f8f5e8", "#f3e2b0"][i] });
    if(i===1) imprint(k.pieces[k.pieces.length-2],R.pic(.12,.095,wire,1780));
    coins(k, x - 1.2, T, -4.05, P + 0.1, 4 + i);
    if (i !== 1) noteCounter(k, x - 1.15, T, -3.86, P - 0.2); for (let n = 0; n < 3; n++) notes(k, x + 1.22, T + n * 0.019, -3.84, 0.1 + n * 0.12, 0.018, [VIOLET, BLUE, ROSE][(n + i) % 3]); }
  // 1: The photographs, her plant, sweets for whoever waits; 2: Aaron's flask, a calendar on its foot, the forms for new cards; 3: Luis and the coins of the market's stalls
  standing(k, -4.12, T, -3.96, P + 0.5, 0.13, 0.17, R.pic(0.106, 0.146, family(5), 700), OAK); standing(k, -4.27, T, -3.8, P + 0.2, 0.1, 0.13, R.pic(0.076, 0.106, family(2), 700), hex("#b5694b")); pot(k, -2.05, -4.05, 0.05, 0.08, HARBOR.navy, { y: T }); fern(k, -2.05, T + 0.075, -4.05, 0.17, 6); sweets(k, -3.62, T, -3.36, hex("#d9d2c0")); flask(k, 1.02, T, -4.12, hex("#7a3b30")); cup(k, 0.86, T, -4.16, WHITE, { fill: [0.05, 0.022, 0.01], turn: 2 }); trays(k, -1.32, T, -4.05, P + 0.12, 2, BRONZE); papers(k, -1.32, T + 0.088, -4.05, P + 0.06, 4, { seed: 3 }); coinBags(R, 4.42, T, -3.98, 5); deskThings(k, 2.2, T, -4.12, P, ["pens", "stapler", "tape"], NAVY); trays(k, 1.98, T, -3.98, P - 0.1, 3, NAVY); papers(k, 1.98, T + 0.163, -3.98, P, 6, { seed: 7 });
  // (notes taped to the glass over the years, seen from outside; the newest is white)
  const seen: [number, number, number, number, Draw][] = [[-4.55, 1.62, 0.15, 0.2, leaflet("Fall hours", ["Mon–Fri", "9 am – 5 pm", "Sat–Sun closed"], { band: INK })], [-4.6, 1.36, 0.13, 0.1, leaflet("Please end calls", ["at the counter"], { bg: "#f3e2b0", age: 0.9 })], [-2.05, 1.5, 0.13, 0.18, leaflet("Euro\nexchange", ["€1 = $1.15", "$5 fee"], { band: "#2f6f59", age: 0.5 })], [2.02, 1.58, 0.15, 0.2, leaflet("Loose change", ["Bring your coins", "in rolls", "Tue and Thu"], { hand: true, bg: "#fbf4da" })], [4.62, 1.5, 0.14, 0.19, leaflet("Check\nyour bills", ["Feel · Look · Tilt"], { band: "#a4522f", age: 0.7 })]]; seen.forEach(([x, y, a, b, d], i) => { const q = [0.03, -0.05, 0.04, -0.03, 0.05][i], c = Math.cos(q), n = Math.sin(q), at = (u: number, v: number, z: number): V3 => [x + u * a * c - v * b * n, y + u * a * n + v * b * c, z]; k.grid("pic", [[at(-0.5, -0.5, Z + 0.012), at(0.5, -0.5, Z + 0.009)], [at(-0.5, 0.5, Z + 0.006), at(0.5, 0.5, Z + 0.006)]], { pic: R.pic(a, b, d, 1230), lm: 8, noCast: true }); k.grid("painted", [[at(0.5, -0.5, Z + 0.0072), at(-0.5, -0.5, Z + 0.0102)], [at(0.5, 0.5, Z + 0.0042), at(-0.5, 0.5, Z + 0.0042)]], { tint: WHITE, lm: 5, noCast: true }); for (const s of [-1, 1]) k.rect("lacquer", [x + s * a * 0.36 - 0.014, y + b * 0.44, Z + 0.0078], [0.028, 0, 0], [0, 0.03, 0], { tint: [0.82, 0.74, 0.55], lm: 1, noCast: true }); });
  handCard(R, -2.05, T, -3.3, "Please have\nyour ID ready", { w: 0.15 }); handCard(R, 2.62, T, -3.3, "Count cash\nbefore leaving", { w: 0.12, rot: 0.2 }); fees(R); rubberMat(k, -3.3, -4.95, 1.5, 0.7); rubberMat(k, 3.3, -4.95, 1.5, 0.7);
  worn(k, "marble", -W / 2 - 0.04, W / 2 + 0.04, T, F + 0.062, 0.1, mul(hex("#dfe0dd"), 0.9), { by: 0.14, seed: 4, lm: 16 }); for (const x of [-3.3, 3.3]) swivel(k, x + 0.7, -5.2, x > 0 ? 0.6 : -0.7, { tint: NAVY, arms: false });
}
/** A stand with the bank's leaflets and the sheet with what it costs, on the free end of the counter. */
function fees(R: Parameters<RoomSpec["build"]>[0]) { const { k } = R, pic = R.pic(0.2, 0.28, charges,1480); k.at(4.6, 1.08, -3.33, -0.15, () => { k.box("lacquer", 0, 0, 0, 0.22, 0.012, 0.09, { tint: [0.75, 0.77, 0.78], lm: 4, bevel: 0.003 }); k.grid("pic", [[[-0.1, 0.012, 0.02], [0.1, 0.012, 0.02]], [[-0.1, 0.285, -0.03], [0.1, 0.285, -0.03]]], { pic, lm: 9 }); k.grid("lacquer", [[[0.1, 0.012, 0.017], [-0.1, 0.012, 0.017]], [[0.1, 0.285, -0.033], [-0.1, 0.285, -0.033]]], { tint: WHITE, lm: 3 }); }); }
/** Rubber stamps on their little stand, with a pad. */
function stampSet(k: Parameters<typeof slats>[0], x: number, y: number, z: number, n: number) { k.box("lacquer", x, y, z + 0.09, 0.1, 0.014, 0.07, { tint: [0.05, 0.05, 0.06], lm: 2, bevel: 0.004 }); for (let i = 0; i < 2 + (n % 2); i++) { const X = x - 0.04 + i * 0.045; k.box("oak", X, y, z, 0.034, 0.018, 0.045, { tint: OAK, lm: 2, bevel: 0.003 }); k.lathe("lacquer", X, y + 0.018, z, [[0.008, 0], [0.007, 0.03], [0.013, 0.045], [0.014, 0.058], [0, 0.066]], 10, { tint: i % 2 ? hex("#7a2f22") : [0.06, 0.06, 0.06], lm: 2 }); } }
/** A visitor's chair: an oak frame with a padded seat and back. */
function visitor(k: Parameters<typeof slats>[0], x: number, z: number, rot: number) { k.at(x, 0, z, rot, () => { const q = { tint: OAK, lm: 6 }; for (const s of [-1, 1]) { k.tube("oak", [[s * 0.24, 0, 0.21], [s * 0.235, 0.62, 0.17]], 0.016, 9, q); k.tube("oak", [[s * 0.24, 0, -0.25], [s * 0.23, 0.44, -0.2], [s * 0.225, 0.84, -0.27]], 0.016, 9, q); k.box("oak", s * 0.236, 0.612, -0.03, 0.045, 0.024, 0.46, { ...q, bevel: 0.009, skip: "" }); k.box("oak", s * 0.232, 0.36, -0.015, 0.024, 0.045, 0.38, { ...q, skip: "" }); } for (const Z of [0.175, -0.2]) k.box("oak", 0, 0.36, Z, 0.46, 0.045, 0.024, { ...q, skip: "" }); soft(k, "weave", 0, 0.395, -0.01, 0.45, 0.08, 0.43, { tint: hex("#5b7488"), lm: 12, e: 0.25, ev: 0.55, puff: 0.012, seg: 26, rows: 8 }); soft(k, "weave", 0, 0.56, -0.235, 0.42, 0.29, 0.055, { tint: hex("#5b7488"), lm: 11, e: 0.35, ev: 0.35, seg: 26, rows: 8, at: (p) => [p[0], p[1], p[2] - (p[1] - 0.56) * 0.16] }); }); }
/** The vault: a round door of steel with its wheel, bolts and hinge, in a frame of dark stone. */
function vault(R: Parameters<RoomSpec["build"]>[0], x: number, y: number, x0: number, x1: number, top: number) {
  const { k } = R, S: RGB = [0.56, 0.565, 0.57], q = { tint: S, lm: 12 }; k.box("brushed", (x0 + x1) / 2, 0, 0.035, x1 - x0, top, 0.07, { tint: [0.2, 0.21, 0.23], lm: 11, bevel: 0.006, skip: "bnt" }); for (let i = 0; i < 15; i++) for (const s of [-1, 1]) { const Y0 = 0.1 + i * 0.2; dish(k, "brushed", (x0 + x1) / 2 + s * ((x1 - x0) / 2 - 0.07), Y0, 0.07, [[0.022, 0], [0.018, 0.01], [0, 0.014]], 10, { tint: [0.42, 0.43, 0.45], lm: 1, pc: i % 2 > 0 }); if (i < 14) dish(k, "brushed", x0 + 0.18 + i * 0.212, s > 0 ? top - 0.07 : 0.1, 0.07, [[0.022, 0], [0.018, 0.01], [0, 0.014]], 10, { tint: [0.42, 0.43, 0.45], lm: 1, pc: i % 2 > 0 }); }
  dish(k, "brushed", x, y, 0.06, [[1.2, 0], [1.2, 0.05], [1.16, 0.07], [1.06, 0.07], [1.04, 0.05]], 64, { ...q, tint: [0.42, 0.43, 0.45] }); dish(k, "brushed", x, y, 0.06, [[1.03, 0], [1.03, 0.12], [1.0, 0.15], [0.86, 0.155], [0.84, 0.14], [0.8, 0.14], [0.78, 0.155], [0.5, 0.165], [0.48, 0.15], [0, 0.15]], 64, q); dish(k, "brass", x, y, 0.21, [[0.45, 0], [0.45, 0.012], [0.42, 0.018], [0.4, 0.004]], 48, { tint: BRASS, lm: 6 });
  for (let i = 0; i < 24; i++) { const a = (i / 24) * P * 2 + 0.13, c = Math.cos(a), s = Math.sin(a); dish(k, "brushed", x + c * 0.93, y + s * 0.93, 0.212, [[0.028, 0], [0.028, 0.012], [0.02, 0.02], [0, 0.022]], 12, { tint: [0.5, 0.5, 0.5], lm: 2 }); if (i % 2 === 0) dish(k, "brass", x + c * 0.64, y + s * 0.64, 0.218, [[0.02, 0], [0.02, 0.008], [0, 0.012]], 10, { tint: BRASS, lm: 1, pc: true }); }
  // the wheel, with its spokes and grips
  const Z = 0.36, W: V3[] = Array.from({ length: 41 }, (_, i) => [x + Math.cos((i / 40) * P * 2) * 0.27, y + Math.sin((i / 40) * P * 2) * 0.27, Z]); k.tube("brass", W, 0.018, 10, { tint: BRASS, lm: 6 }); for (let i = 0; i < 5; i++) { const a = (i / 5) * P * 2 + 0.3, c = Math.cos(a), s = Math.sin(a); k.tube("brass", [[x, y, Z], [x + c * 0.27, y + s * 0.27, Z]], (t) => 0.02 - 0.006 * t, 8, { tint: BRASS, lm: 3 }); k.tube("brass", [[x + c * 0.27, y + s * 0.27, Z], [x + c * 0.4, y + s * 0.4, Z + 0.01]], (t) => 0.014 + 0.008 * Math.sin(t * P), 8, { tint: BRASS, lm: 3 }); soft(k, "brass", x + c * 0.4, y + s * 0.4 - 0.02, Z + 0.01, 0.04, 0.04, 0.04, { tint: BRASS, lm: 1, e: 1, seg: 10, rows: 6 }); } dish(k, "brass", x, y, 0.2, [[0.075, 0], [0.06, 0.03], [0.045, 0.14], [0.06, 0.16], [0.055, 0.19], [0, 0.2]], 22, { tint: BRASS, lm: 5 }); for (const [dx, dy] of [[-0.3, 0.34], [0.3, 0.34]]) dish(k, "brass", x + dx * 0, y + dy + 0.0 * dx, 0.215, [[0.055, 0], [0.055, 0.03], [0.03, 0.045], [0, 0.045]], 20, { tint: BRASS, lm: 2 });
  // the hinge on its left, the bolts
  for (const s of [-1, 1]) { k.box("brushed", x - 1.12, y + s * 0.52 - 0.14, 0.17, 0.3, 0.28, 0.14, { tint: [0.4, 0.41, 0.43], lm: 6, bevel: 0.015, skip: "n" }); } k.tube("brushed", [[x - 1.24, y - 0.82, 0.17], [x - 1.24, y + 0.82, 0.17]], 0.055, 16, { tint: S, lm: 6 }); for (const s of [-1, 1]) soft(k, "brass", x - 1.24, y + s * 0.84 - 0.045, 0.17, 0.09, 0.09, 0.09, { tint: BRASS, lm: 2, e: 1, seg: 14, rows: 8 }); const pl = R.pic(0.5, 0.13, (g, a, b) => { g.fillStyle = "#c9a25a"; g.fillRect(0, 0, a, b); g.strokeStyle = g.fillStyle = "#3a2a14"; g.lineWidth = b * 0.03; g.strokeRect(b * 0.08, b * 0.08, a - b * 0.16, b * 0.84); g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "VAULT · 1912", a / 2, b * 0.54, a * 0.84, b * 0.52, SERIF, "700"); }, 420); k.box("brass", x, y - 0.735, 0.222, 0.52, 0.15, 0.01, { tint: BRASS, lm: 3, skip: "n" }); k.rect("pic", [x - 0.25, y - 0.725, 0.2325], [0.5, 0, 0], [0, 0.13, 0], { pic: pl, lm: 6, noCast: true });
  for (const s of [-1, 1]) R.lamp([x + s * 0.9, top - 0.3, 0.85], 11, [1, 0.86, 0.66]);
}
/** The compass rose in the floor: stone in thin lines of brass. */
function rose(R: Parameters<RoomSpec["build"]>[0], x: number, z: number, r: number) {
  const { k } = R, y = 0.007, ring = (a: number, b: number, m: string, t: RGB, h: number) => k.grid(m, [b, a].map((q) => Array.from({ length: 65 }, (_, i): V3 => { const c = -(i / 64) * P * 2; return [x + Math.cos(c) * q, h, z + Math.sin(c) * q]; })), { tint: t, lm: 14, noCast: true, flip: false }), G: RGB = [0.75, 0.56, 0.32]; disc(k, "marble", x, y, z, r - 0.02, { tint: hex("#f0e8d9"), lm: 16, seg: 64, noCast: true }); ring(r - 0.03, r, "brass", G, y + 0.0012); ring(r * 0.8, r - 0.03, "marble", hex("#7f93a6"), y + 0.001); ring(r * 0.785, r * 0.8, "brass", G, y + 0.0016);
  const tri = (a: number, l: number, wd: number, s: number, t: RGB, h: number) => k.poly("marble", [x, h, z], [Math.cos(a), 0, Math.sin(a)], [Math.sin(a), 0, -Math.cos(a)], s > 0 ? [[0, 0], [l, 0], [wd * 0.75, wd]] : [[0, 0], [wd * 0.75, -wd], [l, 0]], [], { tint: t, lm: 14, noCast: true }); for (let i = 0; i < 8; i++) tri((i * P) / 4 + P / 8, r * 0.5, r * 0.06, 1, hex("#c9a86a"), y + 0.002), tri((i * P) / 4 + P / 8, r * 0.5, r * 0.06, -1, hex("#a98a52"), y + 0.002); for (let i = 0; i < 4; i++) for (const s of [1, -1]) tri((i * P) / 2 + P / 4, r * 0.62, r * 0.12, s, s > 0 ? hex("#c97a55") : hex("#9c4f33"), y + 0.0028); for (let i = 0; i < 4; i++) for (const s of [1, -1]) tri((i * P) / 2, r * 0.96, r * 0.155, s, s > 0 ? hex("#3f8468") : hex("#1f5241"), y + 0.0036); disc(k, "brass", x, y + 0.0044, z, r * 0.075, { tint: G, lm: 10, seg: 24, noCast: true });
}
// ---------------------------------------------------------------------------------------------- its pictures

const atmScreen: Draw = (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#1e4a80"); q.addColorStop(1, "#122c50"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "Harbor Bank", w / 2, h * 0.2, w * 0.7, h * 0.13, SERIF, "700"); fit(g, "Welcome", w / 2, h * 0.48, w * 0.7, h * 0.17, SANS, "800"); g.fillStyle = "#ffd98a"; fit(g, "Insert your card", w / 2, h * 0.74, w * 0.8, h * 0.11, SANS, "700"); };
/** Savings: a small tree that grows out of a jar. */
const poster: Draw = (g, w, h) => { g.fillStyle = "#efe4cf"; g.fillRect(0, 0, w, h); g.fillStyle = "#d9a15c"; g.beginPath(); g.arc(w * 0.5, h * 0.42, w * 0.3, 0, 7); g.fill(); g.strokeStyle = "#5b3b22"; g.lineWidth = w * 0.022; g.lineCap = "round"; g.beginPath(); g.moveTo(w * 0.5, h * 0.62); g.quadraticCurveTo(w * 0.52, h * 0.5, w * 0.5, h * 0.33); g.stroke(); g.lineWidth = w * 0.012; for (const [a, b, c, e] of [[0.5, 0.5, 0.35, 0.4], [0.51, 0.46, 0.66, 0.36], [0.5, 0.4, 0.4, 0.3], [0.5, 0.38, 0.6, 0.28]]) { g.beginPath(); g.moveTo(w * a, h * b); g.quadraticCurveTo(w * (a + c) / 2, h * e, w * c, h * e); g.stroke(); } const r = rng(12); for (let i = 0; i < 46; i++) { const a = r() * 7, q = Math.sqrt(r()) * w * 0.26, x = w * 0.5 + Math.cos(a) * q, y = h * 0.33 + Math.sin(a) * q * 0.72; g.fillStyle = ["#2f6f59", "#4d8a68", "#1f5241", "#7ba06b"][i % 4]; g.beginPath(); g.ellipse(x, y, w * 0.045, w * 0.022, r() * 3, 0, 7); g.fill(); } g.fillStyle = "rgba(255,255,255,.75)"; g.strokeStyle = INK; g.lineWidth = w * 0.01; g.beginPath(); g.roundRect(w * 0.36, h * 0.6, w * 0.28, h * 0.15, w * 0.03); g.fill(); g.stroke(); g.fillStyle = "#c39a45"; for (let i = 0; i < 12; i++) { g.beginPath(); g.ellipse(w * (0.41 + (i % 4) * 0.06), h * (0.735 - Math.floor(i / 4) * 0.022), w * 0.034, w * 0.013, 0, 0, 7); g.fill(); } g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "Savings account", w / 2, h * 0.09, w * 0.84, h * 0.075, SERIF, "700"); fit(g, "No monthly fee", w / 2, h * 0.835, w * 0.84, h * 0.06, SANS, "800"); fit(g, "Save a little each week", w / 2, h * 0.91, w * 0.76, h * 0.042, SANS, "700"); };
const chart = coastChart("Maple Harbor");
