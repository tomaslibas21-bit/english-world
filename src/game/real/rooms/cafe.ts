// Sunny Cup Café, Maple Harbor. The counter, seats and tables are the ones on the shared plan.
import { sash, HARBOR, milkPendant, brassSconce, panelDoor } from "../maple/in-parts";
import type { Spot } from "@/game/real/folk";
import { restroom } from "@/game/real/rooms/art";
import { harborPainting } from "../maple/in-coast";
import { shipPainting, coastMap, priceCard } from "../maple/in-art";
import { hydrangeas, asters } from "../maple/in-garden";
import { cablePort, payment } from "../maple/r1-payment";
import { onTop as onSurface, printFace } from "../maple/r1-surfaces";
import { cafeBoard, cafePrice } from "../maple/in-menu";
import { broom, camera, cardReader, codeStand, crates, deskThings, easel, exitSign, extinguisher, floorDrain, handCard, papers, powerStrip, receipts, register, rubberMat, spray, tipJar } from "@/game/real/rooms/details";
import { leaves } from "@/game/real/rooms/boughs";
import { sandwich, paperCup, mapleSyrup, croissant, cookie, pie } from "../maple/in-food";
import { bagel, muffin, roll } from "../maple/r1-bakery";
import { BRASS, WHITE, WOODS, banquette, basket, cafeTable, caneChair, cup, drumTable, floorLamp, framed, glass, jar, laptop, minisplit, napkins, plate, pot, rattanChair, sack, shelf, socket, spots, stool, table } from "@/game/real/rooms/furniture";
import { bag, bottle, book, labels } from "@/game/real/rooms/goods";
import { fern, fig, trailing, within } from "@/game/real/rooms/greens";
import { karaokeCorner } from "@/game/real/rooms/karaoke";
import { SERIF, HAND, SANS, fit, plaque, stamp } from "@/game/real/rooms/letters";
import { blender, coldcase, espresso, gooseneck, grinder, kettle, oven, sink } from "@/game/real/rooms/machines";
import { ceiling, entrance, floor, wall } from "@/game/real/rooms/parts";

import { rng, type V3 } from "@/game/real/kit";
import { hex, mul, type RGB, type RoomSet, type RoomSpec } from "@/game/real/rooms/set";
import { soft } from "@/game/real/rooms/shapes";
import { onTop } from "@/game/real/rooms/years";
const LIME = hex("#f3e9d8"), OAK: RGB = hex("#825c43"), BRONZE = hex("#2b2622"), SAGE = HARBOR.sage, BLUE = HARBOR.navy, STONE = hex("#efe4d2"), LINEN = hex("#e9dfcc"), OLIVE = hex("#6f7a56"), SAND = hex("#d9c4a0"), ROSE = hex("#d98b7c"), COFFEE: RGB = [0.05, 0.022, 0.01], LATTE: RGB = [0.62, 0.38, 0.2];
/** The tables besides the game's five: x, z, which way the chairs stand (0: north and south, 1: east and west). */
const MORE: [number, number, number][] = [[3.1, 3.25, 1]], LONG = { x: -2.75, z: 2.25, w: 0.82, l: 2.7 }, STOOLS = [3.2, 4.3, 5.4, -3.2, -4.3, -5.4];
const P = Math.PI, at = (who: string, x: number, z: number, rot: number, move: string, seat: number, wear: Spot["wear"], more: Partial<Spot> = {}): Spot => ({ who, x, z, rot, move, seat, t: (x * 7 + z * 3 + 50) % 9, wear, ...more });
const people: Spot[] = [
  // by the counter and before the door: two who talk over coffee, somebody who reads, one who pays
  at("ana", 3, 1.40, P, "sit", 0.537, { top: "#8a9a6e" }, { busy: { do: "round" }, print: [2, 2, "#dfe3cf"] }), at("luis", 3, -0.41, 0, "sit", 0.537, { top: "#efe6d4", bottom: "#5a6a78" }, { busy: { do: "talk" } }), at("rene", 0.4, 2.09, 0.16, "sit", 0.537, { top: "#d3897c", bottom: "#d8cbb2" }, { busy: { do: "read" } }), at("sophie", -5.6, 2.42, P, "sit", 0.5, { top: "#efe4d0", bottom: "#a98a68" }, { busy: { do: "phone" } }), { who: "mark", x: 1.6, z: -2.16, rot: P, move: "shift", t: 3, calm: 0.5, wear: { top: "#dfe3e0", bottom: "#4a5560" }, busy: { do: "pay" } },
  at("ines", 2.2, 3.25, P / 2, "sit", 0.5, { top: "#c9654a" }, { busy: { do: "talk" }, print: [5, 5, "#e9a27c"] }), at("gael", 4.0, 3.25, -P / 2, "sit", 0.5, { top: "#f2ead8", bottom: "#5f6a56", hair: "#3b2618" }, { busy: { do: "taco" } }), at("pili", LONG.x - 0.72, 1.35, P / 2, "sit", 0.49, { top: "#dcd2bd", bottom: "#8a5a44" }, { busy: { do: "type" } }), at("maggie", LONG.x - 0.72, 3.15, P / 2, "sit", 0.49, { top: "#7f93a0", bottom: "#e6dcc8" }, { busy: { do: "round" } }), at("frank", LONG.x + 0.72, 3.15, -P / 2, "sit", 0.49, { top: "#efe7d6", bottom: "#7a6a56" }, { busy: { do: "talk" } }),
  // at the bar along the windows
  at("lucy", 4.3, 5.24, 0, "sit", 0.799, { top: "#3f5a5c", bottom: "#d8cbb2" }, { busy: { do: "type" } }), at("teo", -3.2, 5.24, 0, "sit", 0.799, { top: "#6f7a56", bottom: "#3a4048" }, { busy: { do: "paper" } }), at("itzel", -5.4, 5.24, 0, "sit", 0.799, { top: "#e8c9a0", bottom: "#6b5a4a" }, { busy: { do: "round", with: [-6.2, 12, 1.4] } }),
  // in the lounge, and on the bench under the chart
  at("vera", 4.46, -4.81, 0.62, "sit", 0.421, { top: "#c98263", bottom: "#efe4d2" }, { busy: { do: "drink" } }), at("beto", 6.82, -4.61, -0.72, "sit", 0.421, { top: "#e6dcc8", bottom: "#4f5a4a" }, { busy: { do: "talk" } }), at("dot", -7.42, 3.95, P / 2, "sit", 0.459, { top: "#8fa39a", bottom: "#3f4a52" }, { busy: { do: "talk" } }), at("vinnie", -5.92, 3.95, -P / 2, "sit", 0.537, { top: "#f0e8d8", bottom: "#4a4a44" }, { busy: { do: "listen" } }),
];
export const cafe: RoomSpec = {
  id: "sunny-cup", face: "n", h: 4.6, views: { front: 15, right: 13, back: 9 }, people, day: 8, exposure: 4.2, outside: 1.6, deep: 0.3, polish: .78,
  *build(R) {
    const { k, w, d } = R;
    // ---- the shell
    yield; const inn = entrance(R, { frame: OAK, leaf: OAK, h: 2.7, mat: hex("#b08a5c") }), street = [{ x: 1.9, y: 0.72, w: 3.7, h: 2.45 }, { x: 10.4, y: 0.72, w: 3.7, h: 2.45 }], west = [{ x: 3.0, y: 0.62, w: 2.4, h: 3.0 }, { x: 7.4, y: 0.62, w: 2.4, h: 3.0 }], yard = { x: 11.3, y: 1.0, w: 3.8, h: 2.3 }, niche = { x: 6.02, y: 0.95, w: 0.76, h: 1.95, blind: 0.24 }, L = { mat: "beadboard", tint: hex("#e4d5ba"), skirt: { h: 0.1, tint: mul(LIME, 0.72), mat: "plaster" } };
    yield; wall(R, "back", [yard], L); yield; wall(R, "left", [], L); yield; wall(R, "right", [...west, niche], L); yield; wall(R, "front", [inn, ...street], L);
    yield; for (const q of west) sash(R, "right", q, { pairs: 2, sill: .14 }); yield; sash(R, "back", yard, { pairs: 2, sill: .12 }); for (const q of street) sash(R, "front", q, { pairs: 2 });
    yield; for (const [i, q] of west.entries()) yield* leaves(R, "right", q, { seed: 41 + i, open: 0.5, gaps: 1.20, out: 1.1, far: true }); yield; yield* leaves(R, "back", yard, { seed: 47, open: 0.5, gaps: 1.31, out: 1.1, far: true });
    yield; floor(R, "floorboards", { tint: hex("#805a41") });
    yield; k.rect("woolRug", [-4.1, .004, 4.5], [8.2,0,0], [0,0,-4.91], { lm: 24, noCast:true, tint: hex("#9d795c") });
    // Woven binding around the existing wool carpet.
    yield; const rug=k.pieces[k.pieces.length-1];
    yield; const edge=R.pic(.8,.135,(g,w,h)=>{
      const fiber=rng(685);
      g.fillStyle="#523c32"; g.fillRect(0,0,w,h);
      for(const s of [.1,.79]) {
        g.fillStyle="#b58a54";g.fillRect(0,h*s,w,.108*h);
        g.fillStyle="#dcc999";g.fillRect(0,h*(s+.036),w,.035*h);
      }
      for(let j=0;j<7;j++) {
        const x=(j+.5)*w/7;
        g.fillStyle=j%2?"#8b5041":"#747862";
        g.beginPath();g.moveTo(x-w/15,h/2); g.lineTo(x,h*.245);
        g.lineTo(x+w/15,h/2);g.lineTo(x,h*.755);g.closePath();g.fill();
        g.fillStyle="#bea575";g.fillRect(x-w*.012,h*.45,w*.024,h*.1);
      }
      for(let j=0;j<w;j++) {
        g.fillStyle=j%2?"rgba(28,16,5,.23)":"rgba(240,232,206,.13)";
        g.fillRect(j,0,1,h*fiber());
      }
    },512);
    yield; onSurface(k,rug,()=>{
      for(const s of [-1,1]) {
        for(let i=0;i<10;i++) k.rect("pic",[s*(-4.1+.82*i),.0056,2.045+s*2.455],
          [.82*s,0,0],[0,0,-.135*s],{pic:edge});
        for(let i=0;i<6;i++) k.rect("pic",[s*4.1,.0056,2.045+s*(2.32-i*4.64/6)],
          [0,0,-s*4.64/6],[-s*.135,0,0],{pic:edge});
      }
    });
    yield; ceiling(R, { tint: HARBOR.cream, mat: "boards", lm: 8, beams: { gap: 1.32, w: 0.2, h: 0.24, tint: hex("#765d4b") } });
    // The menu and the light over the back bar.
    yield; R.wall("back", () => {
      k.rect("paintedBrick", [2.35, 0.9, 0.008], [8.0, 0, 0], [0, 1.1, 0], { tint: hex("#ece6d8"), lm: 18 }); k.box("brass", 6.35, 2.0, 0.012, 8.04, 0.014, 0.02, { tint: BRASS, lm: 6, skip: "n" });
      cafeBoard(R, 5.55, 3.15, 3.8, 1.98, "SUNNY CUP · DRINKS");
      cafeBoard(R, 9.3, 3.15, 2.62, 1.98, "FOOD");
      for (const x of [4.85, 6.46, 9.3]) R.lamp(gooseneck(k, x, 4.33, BRASS, { out: .6 }), 8);
      framed(k, 13.2, 3.86, 3.1, 0.37, R.pic(3.1, 0.37, (g, w, h) => {
        // The pendant falls on the signal, clear of the last digits on the way in.
        g.fillStyle = "#efe4d0"; g.fillRect(0, 0, w, h);
        g.fillStyle = "#412c20"; g.textAlign = "center"; g.textBaseline = "middle";
        fit(g, "Wi-Fi: SunnyCup", w * .162, h * .31, w * .282, h * .38, SANS, "800");
        fit(g, "password:", w * .162, h * .72, w * .29, h * .36, SERIF, "600");
        fit(g, "sunnycup22", w * .528, h * .5, w * .4, h * .66, SANS, "900");
        g.fillStyle = g.strokeStyle = "#596745"; g.lineWidth = h * .064; g.lineCap = "round";
        g.beginPath(); g.arc(w * .858, h * .77, h * .064, 0, 2 * P); g.fill();
        for (const r of [.22, .39, .56]) {
          g.beginPath(); g.arc(w * .858, h * .77, h * r, -P * .73, -P * .27); g.stroke();
        }
      }, 360), OAK, { f: 0.018 });
      shelf(k, 6.35, 1.52, 7.7, 0.25, OAK, { iron: BRASS }); k.box("glow", 6.35, 1.474, 0.2, 7.4, 0.01, 0.016, { tint: [5.6, 4.3, 2.8], lm: 0.6, skip: "", noCast: true }); for (const x of [3.4, 5.4, 7.4, 9.4]) R.lamp([x, 1.45, 0.24], 5, [1, 0.76, 0.5]);
      // (as in a café that has been here for years: hardly a hand's breadth free; jars in two rows, bottles, cups in piles)
      const bags = labels("bag", 0, 4), S = 1.52; for (let i = 0; i < 6; i++) bag(k, bags[(i * 3) % 4], 2.72 + i * 0.158, S, 0.13, 0.135, 0.235, 0.08); for (let i = 0; i < 6; i++) for (let j = 0; j < 3 + (i % 3 === 1 ? 1 : 0); j++) k.with({ pc: j > 1 }, () => cup(k, 3.74 + i * 0.1, S + j * 0.052, 0.13, [WHITE, STONE, WHITE][(i + (j >> 1)) % 3], { saucer: false, turn: i * 2 + j })); mapleSyrup(k, 4.44, S, .13);
      jars(R, 4.62, 5.86, S, 1); const syr = labels("bottle", 0, 3); for (let i = 0; i < 6; i++) bottle(k, syr[(i * 2 + (i >> 2)) % 3], 5.96 + i * .135, S, i % 2 ? 0.09 : 0.165, 0.034, 0.25 + (i % 3) * 0.02, [hex("#5b2a12"), hex("#a5481f"), hex("#6f7a3a"), hex("#c98a2c")][(i * 3) % 4], BRASS, 0.2 - i * 0.05); jars(R, 6.84, 7.42, S, 4);
      for (let i = 0; i < 6; i++) paperCup(k, 7.52 + i * 0.112, S, 0.13, 1 + .15 * (i % 3), i % 2 ? SAGE : BLUE); for (let i = 0; i < 3; i++) for (let j = 0; j < 6 + i; j++) k.with({ pc: j > 2 }, () => plate(k, 8.34 + i * 0.2, S + j * 0.011, 0.13, 0.088, [STONE, SAGE, WHITE][i])); jars(R, 8.92, 9.62, S, 7); asters(k, 9.9, S, .13, 1.1);
      for (const x of [3.3, 5.2, 7.1, 9.0]) R.lamp([x, 2.12, 0.5], 2.4, [1, 0.8, 0.56]); // (what the arms over the boards throw down on it)
      k.box("oak", 6.12, 0.1, 0.29, 7.5, 0.78, 0.56, { tint: mul(OAK, 0.8), lm: 8, skip: "tbn" }); k.box("rubber", 6.12, 0, 0.27, 7.5, 0.1, 0.46, { tint: [0.03, 0.03, 0.03], lm: 3, skip: "tbn" }); k.box("marble", 6.12, 0.88, 0.31, 7.56, 0.04, 0.63, { tint: STONE, lm: 20, bevel: 0.006, skip: "" }); for (let i = 0; i < 10; i++) { const x = 2.37 + 0.75 * (i + 0.5); k.box("oak", x, 0.14, 0.575, 0.73, 0.7, 0.022, { tint: OAK, lm: 8, bevel: 0.004, skip: "n", rot: true, off: [i * 0.7, i * 0.31] }); k.box("brass", x + (i % 2 ? -0.31 : 0.31), 0.5, 0.596, 0.012, 0.3, 0.016, { tint: BRASS, lm: 2, bevel: 0.003, skip: "" }); }
      const T = 0.92; kettle(k, 2.85, T, 0.33, 1.1); oven(k, 3.62, T, 0.28, 0, { w: 0.56, tint: BRONZE }); sink(k, 4.62, T, 0.32, 0, 0.62); for (let i = 0; i < 3; i++) k.box("linen", 5.28, T + i * 0.022, 0.3, 0.26, 0.022, 0.19, { tint: [WHITE, SAND, LINEN][i], lm: 5, bevel: 0.008, skip: "b" }); kettle(k, 5.66, T, 0.33, 0.6, BRASS); for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) k.lathe("gloss", 6.05 + i * 0.13 + (j % 2) * 0.004, T + j * 0.03, 0.3 + (i % 2) * 0.05, [[0.03, 0], [0.042, 0.026], [0.044, 0.028]], 14, { tint: [STONE, WHITE][i % 2], lm: 2, pc: j > 1 }); blender(k, 6.8, T, 0.3, 0.3, BRONZE, hex("#f0b43c")); blender(k, 7.08, T, 0.27, -0.2, STONE, hex("#b5313f")); for (let i = 0; i < 3; i++) jar(k, 7.44 + i * 0.17, T, 0.24, 0.07, 0.22, [hex("#f4ead0"), hex("#5a2b14"), hex("#d9a458")][i]); k.box("butcherBlock", 8.3, T, 0.32, 0.46, 0.025, 0.32, { tint: OAK, lm: 12, bevel: 0.008 }); sandwich(k, 8.22, T + 0.025, 0.3, .96, 0.12); sandwich(k, 8.4, T + 0.025, 0.36, .96, -0.14); plate(k, 8.86, T, .3, .15, STONE);
      for (let i = 0; i < 4; i++) muffin(k, 8.86 + .063 * (i % 2 ? 1 : -1), T + .008, .24 + (i >> 1) * .12, i < 2 ? "chocolate" : "blueberry", 1, i + 2);
      mapleSyrup(k, 9.4, T, .3, 1.1); paperCup(k, 9.16, T, .32, 1.15); for (let i = 0; i < 4; i++) glass(k, 9.62 + (i % 2) * 0.08, T, 0.26 + (i > 1 ? 0.09 : 0), 0.034, 0.125);
      coldcase(k, 10.62, 0.33, 0, 0.72, 1.86, { tint: BRONZE, head: R.pic(0.66, 0.17, plaque("Cold drinks", "#2b2622", "#e6cfa0", { font: SERIF, size: 0.7, border: null }), 400) }); R.lamp([10.62, 1.52, 0.57], 1.6, [0.95, 0.97, 1]); R.lamp([10.62, 0.85, 0.57], 1.6, [0.95, 0.97, 1]); spray(k, 5.44, T, 0.2, 0.4, hex("#c9a24a")); papers(R, 0.34, 1.62, 3, 3, { w: 0.17, notes: ["Milk run\nMonday", "Call the\nbakery", "Shifts\nThu Fri Sat"] }); broom(k, 0.3, { pan: false, tint: BLUE }); shipPainting(R, 2.08, 2.73, .67, .46, 18); socket(k, 1.92, 1.25, "switch");
    });
    yield; spots(k, -5.3, -0.1, 4.2, -2.55, -1, 5, (p, q) => R.lamp(p, q), { power: 11, up: 0.405 }); yield; spots(k, 0.5, 3.4, 4.2, -2.55, -1, 3, (p, q) => R.lamp(p, q), { power: 10, up: 0.405 });
    yield; panelDoor(R, "back", 1.1, HARBOR.walnut, .95, 2.12, OAK);
    yield; R.wall("back", () => k.at(0, 0, .027, 0, () => framed(k, 1.1, 1.62, .26, .26, R.pic(.26, .26, restroom("Restroom", "#efe4d0", "#3a332c"), 700), BRASS, { f: .01, mat: "brass" })));
    // Stone on sage beadboard, a brass rail for the feet.
    yield; const cx = -2, cz = -3.2, W = 7, D = 1.1, F = cz + D / 2, top = 1.08; k.box("marble", cx, top - 0.06, cz + 0.02, W + 0.14, 0.06, D + 0.14, { tint: STONE, lm: 24, bevel: 0.012, skip: "" }); k.box("oak", cx, 0.1, cz - 0.02, W - 0.02, top - 0.16, D - 0.08, { tint: mul(OAK, 0.7), lm: 8, skip: "tb" }); k.box("rubber", cx, 0, cz - 0.02, W - 0.16, 0.1, D - 0.2, { tint: [0.03, 0.025, 0.02], lm: 4 });
    yield; k.rect("beadboard", [cx - W / 2 + 0.02, 0.1, F - 0.04], [W - 0.04, 0, 0], [0, 0.92, 0], { lm: 20, tint: SAGE }); k.box("brass", cx, 0.1, F - 0.034, W, 0.02, 0.016, { tint: BRASS, lm: 6, skip: "n" }); for (const s of [-1, 1]) { k.rect("beadboard", s < 0 ? [cx - W / 2 - 0.002, 0.1, cz - D / 2 + 0.03] : [cx + W / 2 + 0.002, 0.1, F - 0.04], [0, 0, s < 0 ? D - 0.07 : -(D - 0.07)], [0, 0.92, 0], { lm: 16, tint: SAGE }); k.box("brass", cx + s * (W / 2 - 0.004), 0.1, F - 0.044, 0.022, 0.92, 0.022, { tint: BRASS, lm: 4, skip: "tb" }); }
    yield; for (const y of [.122, .936]) {
      const rail = { tint: mul(SAGE,.93), lm: 12, bevel: .004 };
      k.box("lacquer", cx, y, F - .026, W - .03, .082, .029, rail);
      for (const s of [-1, 1]) k.box("lacquer", cx + s * (W / 2 + .016), y, cz - .006, .029, .082, D - .074, rail);
    }
    yield; k.tube("brass", [[cx - W / 2 + 0.1, 0.17, F + 0.13], [cx + W / 2 - 0.1, 0.17, F + 0.13]], 0.02, 10, { tint: BRASS, lm: 5 }); for (let i = 0; i < 5; i++) k.tube("brass", [[cx - W / 2 + 0.3 + i * 1.6, 0.17, F - 0.04], [cx - W / 2 + 0.3 + i * 1.6, 0.17, F + 0.13]], 0.011, 7, { tint: BRASS, lm: 2 }); for (let i = 0; i < 6; i++) k.box("oak", cx - W / 2 + 0.62 + i * 1.15, 0.16, cz - D / 2 + 0.03, 1.02, 0.78, 0.024, { tint: mul(OAK, 0.85 + (i % 2) * 0.12), lm: 7, bevel: 0.006, skip: "s", off: [i, i] });
    yield; espresso(k, -4.2, top, -3.36, P, { side: STONE, cups: [STONE, SAGE, WHITE, BLUE], badge: R.pic(0.34, 0.12, plaque("Sunny Cup", "#efe4d2", "#2b2622", { font: "'Colibri Script', cursive", border: null, size: 0.72, worn: 0 }), 420) }); yield; grinder(k, -4.98, top, -3.42, P, STONE); yield; grinder(k, -5.24, top, -3.42, P);
    yield; paperCup(k, -3.48, top, -3.1, 1.22); yield; paperCup(k, -3.31, top, -3.04, 1.06, SAGE);
    yield; mapleSyrup(k, -3.1, top, -3.12, 1.12, .18); yield; mapleSyrup(k, -2.94, top, -3.16, 1, -.21);
    yield; k.with({ part: "case" }, () => pastries(R, -1.6, top, -3.1, 1.84, 0.68));
    yield; const till=k.pieces.length;
    yield; register(R, 0.62, top, -3.2, P, { tint: BRONZE, lines: ["Table 4", "2 × Latte|" + (2 * cafePrice("latte", "medium") / 100).toFixed(2), "1 × Cookie|" + (cafePrice("cookie") / 100).toFixed(2)] }); yield; cardReader(k, 0.26, top, -2.94, -0.25);
    yield; const cents=2*cafePrice("latte","medium")+cafePrice("cookie");
    yield; payment(R,till,"$"+(cents/100).toFixed(2));
    yield; const marble=k.pieces.find(p=>p.mat==="marble" && p.nor[1]>.99 && Math.abs(p.pos[1]-top)<.00001 && p.w>6)!;
    yield; cablePort(R,marble,.42,-2.9);
    yield; const chit=R.pic(.111,.162,(g,w,h)=>{
      g.fillStyle="#fcf5e1";g.fillRect(0,0,w,h);
      g.fillStyle="#8c4231";g.font="bold "+h*.123+"px "+SERIF;g.textAlign="center";
      g.fillText("Sunny Cup",w*.5,h*.165,w*.85);
      g.fillStyle="#41372d"; g.textAlign="left";
      g.font="bold "+h*.085+"px monospace";g.fillText("TABLE 4",w*.087,h*.302);
      g.font=h*.094+"px "+HAND;
      ["2   Latte   M","1   Cookie"].forEach((t,i)=>{
        const y=h*(.52+i*.153);
        g.fillText(t,w*.09,y,w*.84);
        g.fillRect(w*.08,y+h*.032,w*.84,h*.004);
      });
      g.font="bold "+h*.095+"px monospace";g.textAlign="right";
      g.fillText("$"+(cents/100).toFixed(2),w*.92,h*.898);
    },1960);
    yield; onSurface(k,marble,()=>k.at(-.15,top,-3.104,-.185,()=>{
      k.rect("paper",[-.056,.0007,.082],[.113,0,0],[0,0,-.164],{tint:hex("#967f61")});
      k.rect("pic",[-.0555,.0012,.081],[.111,0,0],[0,0,-.162],{pic:chit});
    }));
    yield; receipts(R, 0.98, top, -3.3, P + 0.15, { tint: BRONZE }); yield; codeStand(R, 0.92, top, -2.84, 0.2, "Menu"); yield; tipJar(R, 1.16, top, -2.78, "Thank you!"); yield; hydrangeas(k, 1.31, top, -3.06, .86, 7, hex("#ba8a7f")); yield; jar(k, 1.32, top, -3.42, 0.065, 0.19, hex("#c9a13b"), { level: 0.35 }); yield; napkins(k, -0.42, top, -2.84, 0); yield; basket(k, 0.06, top, -2.86, 0.09, 0.07); for (let i = 0; i < 7; i++) k.box("paper", 0.03 + (i % 4) * 0.022, top + 0.03, -2.87 + (i % 2) * 0.03 + (i >= 4 ? 0.008 : 0), 0.018, 0.075, 0.008, { tint: [WHITE, SAND, LINEN][i % 3], lm: 2, skip: "b", pc: true }); yield; latte(R, -0.56, top, -3.52, STONE, 2);
    yield; for (const [i, x] of [-3.74, -3.62].entries()) k.lathe("steel", x, top, -3.5 + i * 0.07, [[0.036, 0], [0.04, 0.01], [0.04 - i * 0.004, 0.05], [0.03, 0.085 - i * 0.01], [0.036, 0.105 - i * 0.012], [0.033, 0.104 - i * 0.012], [0.027, 0.08 - i * 0.01], [0.034, 0.02]], 14, { tint: [0.8, 0.81, 0.82], lm: 5 }); yield; yield* towel(R, -2.92, top, cz + 0.02 + D / 2 + 0.07); k.lathe("rubber", -5.0, top, -2.98, [[0.055, 0], [0.06, 0.01], [0.06, 0.1], [0.052, 0.1], [0.05, 0.03]], 16, { tint: [0.03, 0.03, 0.03], lm: 4 }); yield; handCard(R, -0.52, top, -2.68, "Freshly\nbaked", { w: 0.12, h: 0.08, rot: 0.15 }); yield; deskThings(k, 0.3, top, -3.55, 0.2, ["pens"], SAGE);
    yield; rubberMat(k, -3.4, -4.92, 3.4, 0.74); yield; rubberMat(k, 0.5, -4.98, 1.5, 0.62); yield; crates(k, 1.72, -4.62, 0.06, hex("#8f3b2c"), 2, { full: true }); R.solids.push([1.46, -4.84, 1.98, -4.4]); yield; floorDrain(k, -3.38, -4.42); yield; powerStrip(k, -4.7, -3.98, 0, [[-0.1, 0.24], [0.42, 0.26]]);
    yield; for (const [i, [x, z, a, q]] of [[1.86, -3.35, 0.5, 1], [2.04, -2.78, 0.15, 0.84]].entries()) sack(k, x, z, a, 0.46 * q, 0.62 * q, hex("#cdb083"), hex("#5a2f18"), { seed: i + 2, print: R.pic(0.36, 0.3, stamp(i ? ["NORTH JETTY", "house blend"] : ["NIGHT WATCH", "dark roast", "132 lb"], i ? "#7a2f22" : "#33402f", { ring: true }), 500) }); R.solids.push([1.55, -3.65, 2.32, -2.5]);
    yield; R.solids.push([-5.7, -6, 1.9, -5.38], [2.24, -6, 3.0, -5.34]);
    // ---- tables: the game's five, three more, and what is on them
    yield; const Y = 0.77, set = (x: number, z: number, i: number, turn: number) => { cafeTable(k, x, z, .6, { top: "boards", tint: OAK, h: Y, iron: BRONZE }); const a = turn ? [[0.91, 0, -P / 2], [-0.91, 0, P / 2]] : [[0, 0.91, P], [0, -0.91, 0]]; for (const [j, [dx, dz, r]] of a.entries()) caneChair(k, x + dx, z + dz, r + (((i * 5 + j * 3) % 5) - 2) * 0.05, { seat: 0.49, wood: i % 4 === 3 ? BRONZE : mul(OAK, 0.92 + (i % 3) * 0.07), mat: i % 4 === 3 ? "lacquer" : "oak", pad: i % 2 ? undefined : [LINEN, SAGE, SAND][(i >> 1) % 3] }); };
    yield; const T: [number, number, number][] = [[3, 0.5, 0], [5.8, -1.8, 0], [5.8, 2.6, 0], [-5.6, 1.5, 0], [0.4, 3, 0], ...MORE]; T.forEach(([x, z, t], i) => { if (i === 2) return; /* (there one sings: karaoke.ts) */ set(x, z, i, t); if (i === 4) { boardTop(R, x, z, 0.6, Y); hydrangeas(k, x - .02, Y + .0016, z - .09, .64, 5, hex("#c49087")); onTop(k, "ring", x + 0.2, Y + 0.0032, z - 0.02, 0.24, 0.24, 0.6, 0.45); return; } hydrangeas(k, x + .08 * (i % 2 ? 1 : -1), Y, z - .096, i === 1 ? 1.89 : .69, i + 3, i % 2 ? hex("#b88076") : hex("#b3a399")); }); for (const [x, z, t] of MORE) R.solids.push([x - 0.5, z - 0.5, x + 0.5, z + 0.5], ...(t ? [[x + 0.68, z - 0.24, x + 1.14, z + 0.24], [x - 1.14, z - 0.24, x - 0.68, z + 0.24]] : [[x - 0.24, z + 0.68, x + 0.24, z + 1.14], [x - 0.24, z - 1.14, x + 0.24, z - 0.68]]));
    yield; { const { x, z, w: a, l } = LONG; table(k, x, z, P / 2, l, a, mul(OAK, 0.94), { h: Y, turned: true }); R.solids.push([x - a / 2, z - l / 2, x + a / 2, z + l / 2]); for (const [i, dz] of [-0.9, 0, 0.9].entries()) for (const e of [-1, 1]) { const off = (i * 2 + (e > 0 ? 1 : 0)) * 7 % 5; caneChair(k, x + e * (0.72 + (dz && e < 0 ? 0 : off * 0.012)), z + dz, -e * (P / 2) + (off - 2) * 0.06, { seat: 0.49, wood: (i + (e > 0 ? 1 : 0)) % 3 === 1 ? BRONZE : OAK, mat: (i + (e > 0 ? 1 : 0)) % 3 === 1 ? "lacquer" : "oak", pad: (i + (e > 0 ? 0 : 1)) % 2 ? [LINEN, SAGE, SAND][i] : undefined }); R.solids.push([x + e * 0.74 - 0.24, z + dz - 0.24, x + e * 0.74 + 0.24, z + dz + 0.24]); }
      hydrangeas(k, x + .02, Y, z + .06, 1.34, 3, hex("#c59087"));
      laptop(k, x - 0.13, Y, 1.36, -P / 2, {}); latte(R, x - 0.26, Y, 1.04, STONE, 1.8); book(k, labels("book")[2], x + 0.24, Y, 1.5, 0.025, 0.2, 0.14); k.lathe("pane", x + 0.2, Y, 1.84, [[0.05, 0], [0.056, 0.01], [0.052, 0.16], [0.04, 0.21], [0.044, 0.24]], 16, { lm: 0.3, noCast: true }); k.lathe("gloss", x + 0.2, Y + 0.004, 1.84, [[0.048, 0], [0.052, 0.01], [0.049, 0.12], [0.001, 0.12]], 14, { tint: [0.72, 0.78, 0.74], lm: 4 }); for (const [a1, b1] of [[0.06, 1.95], [0.13, 2.02]]) glass(k, x + a1, Y, b1, 0.032, 0.11);
      glass(k, x - 0.24, Y, 2.94, 0.036, 0.14, hex("#e9b64a")); glass(k, x + 0.25, Y, 3.36, 0.036, 0.14, hex("#f0e8d6")); plate(k, x + 0.02, Y, 3.16, 0.1, SAGE); roll(R, x + .02, Y + .008, 3.16); codeStand(R, x - 0.02, Y, 2.62, P / 2 + 0.3, "Menu"); napkins(k, x + 0.2, Y, 2.5, 1.4); handCard(R, x - 0.2, Y, 2.24, "Shared\ntable", { rot: -P / 2 + 0.2, w: 0.12, h: 0.08 }); }
    yield; for (const [x, z, a] of [[2.62, 0.34, 0.5], [-5.3, 1.2, 2]]) codeStand(R, x, Y, z, a, "Menu");
    yield; latte(R, 2.82, Y, 0.86, STONE, 0.4); yield; cup(k, 3.2, Y, 0.14, SAGE, { fill: COFFEE, turn: 3.4 }); yield; plate(k, 3.2, Y, 0.7, 0.095, STONE); yield; muffin(k, 3.2, Y + .008, .7, "chocolate"); yield; plate(k, 5.62, Y, -1.5, 0.095, SAGE); yield; croissant(k, 5.62, Y + 0.008, -1.5, 1.1, 0.7); yield; cup(k, 5.98, Y, -1.42, WHITE, { fill: COFFEE, turn: 1 }); yield; cup(k, -5.72, Y, 1.9, WHITE, { fill: COFFEE, turn: .6 }); yield; plate(k, -5.4, Y, 1.8, 0.095, WHITE); yield; cookie(k, -5.4, Y + .008, 1.8); yield; latte(R, 0.66, Y + .0016, 2.62, SAGE, 0.2); yield; plate(k, 0.14, Y + .0016, 2.66, 0.09, STONE); yield; muffin(k, .14, Y + .0096, 2.66, "blueberry", .94);
    yield; latte(R, 2.72, Y, 3.4, STONE, 2.6); yield; cup(k, 3.46, Y, 3.06, BLUE, { fill: COFFEE, turn: 0.4 }); yield; plate(k, 3.1, Y, 3.5, 0.11, WHITE); yield; sandwich(k, 3.1, Y + 0.008, 3.5, 1, 0.4); 
    yield; karaokeCorner(R);
    // ---- along the front windows: a wooden bar with stools
    yield; for (const s of [-1, 1]) { const x = s * 4.3; k.box("boards", x, 1.0, 5.76, 3.62, 0.05, 0.42, { tint: OAK, lm: 18, bevel: 0.012, skip: "" }); for (const q of [-1.62, 0, 1.62]) { k.box("steel", x + q, 0, 5.92, 0.03, 1.0, 0.03, { tint: BRONZE, lm: 3, skip: "tb" }); k.tube("steel", [[x + q, 0.72, 5.93], [x + q, 0.985, 5.62]], 0.009, 6, { tint: BRONZE, lm: 2 }); } R.solids.push([x - 1.82, 5.5, x + 1.82, 6]); } for (const [i, x] of STOOLS.entries()) { stool(k, x, 5.2, 0.77, i % 2 ? OAK : BRONZE, { seat: "linen", seatTint: [LINEN, SAGE, SAND][i % 3], r: 0.175 }); R.solids.push([x - 0.2, 5.0, x + 0.2, 5.4]); }
    yield; laptop(k, 4.3, 1.05, 5.76, P, {}); yield; latte(R, 4.62, 1.05, 5.68, STONE, 1); yield; cup(k, -3.42, 1.05, 5.7, SAGE, { fill: COFFEE, turn: 2 }); yield; book(k, labels("book")[1], -3.1, 1.05, 5.72, 0.03, 0.21, 0.15); yield; plate(k, -5.2, 1.05, 5.72, 0.095, STONE); yield; muffin(k, -5.2, 1.058, 5.72, "chocolate"); yield; glass(k, -5.52, 1.05, 5.7, 0.036, 0.14, hex("#a3122c")); for (const [i, x] of [3.0, 5.6, -2.8, -4.6].entries()) asters(k, x, 1.05, 5.8, .83, i + 7);
    yield; easel(R, 1.98, 4.82, -0.42, "Sunny Cup", ["Hot coffee", "Blueberry muffins", "Cinnamon rolls", "Come on in!"], { wood: OAK, wiped: 1, old: "Fresh bagels" }); R.solids.push([1.7, 4.56, 2.26, 5.08]); yield; camera(k, 7.6, R.h, -5.6);
    // ---- the lounge under the back window
    yield; k.rect("woolRug", [4.1, 0.004, -3.62], [3.2, 0, 0], [0, 0, -2.1], { lm: 18, tint: [0.95, 0.84, 0.66], noCast: true }); yield; rattanChair(k, 4.42, -4.9, 0.62, { linen: LINEN, pillow: BLUE }); yield; rattanChair(k, 6.86, -4.7, -0.72, { linen: LINEN, pillow: OLIVE }); yield; drumTable(k, 5.66, -4.42, 0.42, 0.38, { tint: STONE }); yield; latte(R, 5.52, 0.38, -4.3, STONE, 1); yield; cup(k, 5.86, 0.38, -4.5, SAGE, { fill: COFFEE, turn: 3 }); yield; asters(k, 5.66, .38, -4.62, .64); for (const [i, l] of labels("cover").slice(0, 3).entries()) k.at(5.42, 0.381 + i * 0.006, -4.56, 0.3 + i * 0.12, () => { k.box("paper", 0, 0, 0, 0.21, 0.005, 0.28, { tint: WHITE, lm: 3 }); void l; }); yield; floorLamp(k, 7.5, -5.5, (p, q) => R.lamp(p, q), { power: 10 }); R.solids.push([4.0, -5.35, 4.86, -4.45], [6.42, -5.15, 7.3, -4.25], [5.26, -4.82, 6.06, -4.02], [7.3, -5.7, 7.7, -5.3]);
    yield; hydrangeas(k, 3.38, 0, -5.6, 2.14, 24); R.solids.push([3.16, -5.82, 3.6, -5.38]);
    // The harbour at dusk over the sideboard.
    yield; R.wall("left", (_, len) => {
      const width = len - 6.94;
      k.rect("pic", [6.935, .866, .006], [width, 0, 0], [0, 3.6, 0], { pic: R.pic(width, 3.6, harborPainting("Sunny Cup"), 278), lm: 14 });
      k.box("oak", 9.46, .825, .02, 5.07, .043, .048, { tint: OAK, bevel: .005, lm: 12 });
      coastMap(R, 3.48, 2.42, 2.67, 1.56);
      banquette(k, 0.95, 5.95, { base: mul(LIME, 0.92), linen: LINEN, pillows: [BLUE, SAND, OLIVE, STONE, ROSE, SAGE] });
      spots(k, 1.2, 5.9, 4.22, 1.15, -1, 4, (p, q) => R.lamp(p, q), { power: 9, up: 0.385 }); spots(k, 7.0, 10.6, 4.22, 1.15, -1, 3, (p, q) => R.lamp(p, q), { power: 9, up: 0.385 });
      const X0 = 7.5;
      k.box("oak", X0 + 1.05, 0.08, 0.2, 2.2, 0.72, 0.36, { tint: mul(OAK, 0.85), lm: 10, skip: "bn", bevel: 0.008 }); k.box("marble", X0 + 1.05, 0.8, 0.205, 2.28, 0.035, 0.4, { tint: STONE, lm: 16, skip: "", bevel: 0.006 }); for (let i = 0; i < 3; i++) { k.box("oak", X0 + 0.34 + i * 0.71, 0.14, 0.385, 0.68, 0.6, 0.02, { tint: OAK, lm: 8, bevel: 0.004, skip: "n", rot: true, off: [i, i] }); soft(k, "brass", X0 + 0.6 + i * 0.71 - (i === 1 ? 0.5 : 0), 0.45, 0.405, 0.026, 0.026, 0.03, { tint: BRASS, lm: 2, e: 1, seg: 10, rows: 6 }); }
      const B = labels("bag", 0, 4); for (let i = 0; i < 11; i++) bag(k, B[(i * 5 + (i > 5 ? 1 : 0)) % 4], X0 + 0.16 + i * 0.155, 0.835, 0.16 + (i % 2) * 0.012, 0.135, 0.235, 0.08); for (let i = 0; i < 7; i++) bag(k, B[(i * 3 + 2) % 4], X0 + 0.24 + i * 0.158, 0.835, 0.28, 0.13, 0.22, 0.075); mapleSyrup(k, X0 + 1.94, .835, .22); R.solids.push([-8, -3.8, -7.55, -1.45]); extinguisher(R, 6.45);
    }); R.solids.push([-8, 0.05, -7.32, 5.05]);
    // its table: square, on one foot
    yield; k.box("boards", -6.72, Y - 0.036, 3.95, 0.7, 0.036, 0.7, { tint: OAK, lm: 18, bevel: 0.008, skip: "" }); k.lathe("steel", -6.72, 0.002, 3.95, [[0.22, 0], [0.22, 0.01], [0.12, 0.02], [0.03, 0.03], [0.025, 0.1]], 28, { tint: BRONZE, lm: 20 }); k.lathe("steel", -6.72, 0, 3.95, [[0.025, 0.1], [0.025, Y - 0.06], [0.12, Y - 0.04]], 14, { tint: BRONZE, lm: 14 }); yield; caneChair(k, -5.84, 3.95, -P / 2 + 0.06, { seat: 0.49, wood: OAK, pad: SAND }); R.solids.push([-7.08, 3.6, -6.36, 4.3], [-6.1, 3.7, -5.6, 4.2]); yield; latte(R, -6.9, Y, 4.12, STONE, 2); yield; cup(k, -6.52, Y, 3.8, SAGE, { fill: COFFEE, turn: 0 }); yield; asters(k, -6.74, Y, 3.74, .7); yield; plate(k, -6.66, Y, 4.14, 0.09, WHITE); yield; croissant(k, -6.66, Y + 0.008, 4.14, 1, 0.3);
    // An alcove for books and pottery, asters along the sills.
    yield; R.wall("right", () => {
      for (const [i, y] of [.95, 1.56, 2.12].entries()) { if (i) k.box("oak", 6.4, y - 0.028, -0.115, 0.75, 0.028, 0.2, { tint: OAK, lm: 12, bevel: 0.004, skip: "ew" }); if (i) k.box("glow", 6.4, y - 0.034, -0.03, 0.62, 0.006, 0.01, { tint: [5, 3.8, 2.4], lm: 0.4, skip: "", noCast: true }); } R.lamp([6.4, 1.5, -0.05], 1.8, [1, 0.76, 0.5]); R.lamp([6.4, 2.07, -0.05], 1.8, [1, 0.76, 0.5]); k.lathe("gloss", 6.24, .95, -0.12, [[0.05, 0], [0.09, 0.06], [0.1, 0.16], [0.07, 0.25], [0.045, 0.3], [0.055, 0.33]], 20, { tint: BLUE, lm: 11 }); k.lathe("gloss", 6.55, .95, -0.11, [[0.06, 0], [0.085, 0.05], [0.07, 0.12], [0.03, 0.17], [0.035, 0.2]], 18, { tint: STONE, lm: 10 }); for (let i = 0; i < 4; i++) book(k, labels("book")[i], 6.14 + i * 0.036, 1.56, -0.11, 0.03, 0.22 - (i % 2) * 0.02, 0.15); pot(k, 6.56, -0.11, 0.06, 0.1, SAGE, { y: 1.56, saucer: false }); trailing(k, 6.56, 1.655, -0.1, 0.32, 21, { out: 1.6, vines: 5 }); k.lathe("gloss", 6.28, 2.12, -0.11, [[0.05, 0], [0.075, 0.05], [0.06, 0.13], [0.05, 0.18], [0.065, 0.2]], 18, { tint: hex("#8a7a5c"), lm: 10 }); k.lathe("gloss", 6.52, 2.12, -0.11, [[0.07, 0], [0.09, 0.03], [0.085, 0.09], [0.06, 0.11]], 18, { tint: BLUE, lm: 10 });
      minisplit(k, 1.5, 3.7); shipPainting(R, 1.42, 1.99, 1.1, .84, 64); coastMap(R, 11, 1.95, 1.42, .94); socket(k, 6.4, .35);
      for (const x of [3.36, 5.03, 7.86, 9.42]) asters(k, x, .625, .055, .92, Math.floor(7*x));
    });
    yield; R.wall("front", () => { exitSign(R, 8, 2.96, { w: .4 }); brassSconce(R, 6.28, 3.24); brassSconce(R, 9.72, 3.24); socket(k, 10.26, 1.25, "switch"); });
    // Milk glass over each table.
    yield; const IN = [-w / 2, -d / 2, w / 2, d / 2];
    yield; milkPendant(R, .4, 2.54, 2.72, 1.06, 7);
    yield; milkPendant(R, -1.1, 3.42, .3, 1.29, 9);
    yield; for (const [x, z, y] of [[3,.5,2.44],[5.8,-1.8,2.4],[5.8,2.6,2.71],[-5.6,1.5,2.55],[3.1,3.25,2.5],[LONG.x,1.55,2.32],[LONG.x,2.95,2.32]]) milkPendant(R, x, y, z, x < -5 ? .82 : 1, 7);
    yield; pot(k, 7.2, 5, 0.3, 0.5, STONE); yield; within(k, IN, () => fig(k, 7.2, .45, 5, 1.84, 2)); yield; pot(k, -7.25, -0.9, 0.26, 0.42, BLUE); yield; within(k, IN, () => fig(k, -7.25, 0.37, -0.9, 1.9, 3, { leaf: 0.27 })); yield; pot(k, -7.45, 5.5, 0.27, 0.46, STONE); yield; within(k, IN, () => fern(k, -7.45, .4, 5.5, .76, 5)); R.solids.push([-7.75, 5.2, -7.15, 5.8]);
  },
};
/** Jars in two rows on a shelf from `x0` to `x1`: tall ones behind, low ones before them, each with something else in it, filled as it comes, some with a paper label. */
function jars(R: RoomSet, x0: number, x1: number, y: number, seed: number) {
  const k = R.k, q = rng(seed * 53), C = ["#3a1d10", "#c98a3a", "#6e3a1c", "#e8d8b0", "#8a3b22", "#efe6d2", "#4a2a16", "#b5722e", "#d9b36a", "#7d2f1c"].map(hex), lids: RGB[] = [WOODS.honey, WOODS.honey, [0.55, 0.42, 0.24], [0.62, 0.62, 0.6]];
  for (const [z, r, h] of [[0.075, 0.05, 0.215], [0.185, 0.04, 0.125]]) for (let x = x0 + r + q() * 0.03; x < x1 - r; x += r * 2.12 + q() * 0.018) { const H = h * (0.86 + q() * 0.24), R0 = r * (0.92 + q() * 0.1), L = 0.62 + q() * 0.33, Z = z + (q() - 0.5) * 0.012, c = C[Math.floor(q() * C.length)], lid = lids[Math.floor(q() * 4)]; k.with({ pc: z < 0.1 && Math.floor(x * 10) % 2 === 0 }, () => jar(k, x, y, Z, R0, H, c, { level: L, lid })); if (z > 0.1 && q() < 0.6) k.grid("paper", [0.32, 0.66].map((t): V3[] => [-0.5, -0.25, 0, 0.25, 0.5].map((a): V3 => [x + Math.sin(a * 1.1) * (R0 + 0.0012), y + H * t, z + Math.cos(a * 1.1) * (R0 + 0.0012)])), { tint: [0.86, 0.79, 0.64], lm: 5, noCast: true }); }
}
/** A round table's top of six boards from one tree each, the grain along them, a hair's breadth between. */
function boardTop(R: RoomSet, x: number, z: number, r: number, y: number) {
  const k = R.k, n = 6, e = r - 0.016, W = (2 * e) / n; for (let i = 0; i < n; i++) { const a = -e + W * i + 0.0009, b = a + W - 0.0018, at = (v: number) => Math.sqrt(Math.max(0, e * e - v * v)), N = 9, P: [number, number][] = [...Array.from({ length: N }, (_, j): [number, number] => { const v = a + ((b - a) * j) / (N - 1); return [at(v), v]; }), ...Array.from({ length: N }, (_, j): [number, number] => { const v = b - ((b - a) * j) / (N - 1); return [-at(v), v]; })].filter((p, j, A) => j === 0 || Math.hypot(p[0] - A[j - 1][0], p[1] - A[j - 1][1]) > 1e-4);
    k.poly("oak", [x, y + 0.0016, z], [1, 0, 0], [0, 0, -1], P, [], { tint: mul(OAK, [0.98, 1.1, 0.92, 1.05, 0.88, 1.02][i]), lm: 22, off: [i * 0.83, i * 0.47], noCast: true }); }
}
/** A striped kitchen towel over the counter's front edge (`F`), one end longer than the other. */
function* towel(R: RoomSet, x: number, top: number, F: number): Generator<void, void> {
  const k = R.k, w = 0.36, n = 15, red = hex("#b5402f"), white = hex("#efe8da"), prof: [number, number][] = [[-0.21, 0.006], [-0.1, 0.007], [-0.012, 0.007], [0.009, -0.004], [0.013, -0.03], [0.02, -0.12], [0.026, -0.22], [0.024, -0.3]];
  yield; const at = (u: number, [z, y]: [number, number], i: number): V3 => { const f = Math.max(0, i - 3) / 4; return [x + (u - 0.5) * w * (1 - 0.10 * f) + 0.006 * Math.sin(i * 1.3), top + y + (y < -0.25 ? 0.012 * Math.sin(u * 5 + 1) : 0) + (i < 3 ? 0.003 * Math.max(0, Math.sin(u * 11 + i)) : 0), F + z + f * (0.012 * Math.sin(u * 15) + 0.008)]; };
  yield; for (let s = 0; s < n; s++) { const a = s / n, b = (s + 1) / n; k.grid("weave", prof.map((p, i) => [a, (a + b) / 2, b].map((u) => at(u, p, i))).reverse(), { tint: s % 2 ? red : white, lm: 10 }); }
}
/** The glass case is open towards the barista. */
// Two free pours, turned with the cups. Only the coffee's existing flat cap takes ink.
function latte(R:RoomSet,x:number,y:number,z:number,tint:RGB,turn:number) {
  const k=R.k, first=k.pieces.length;
  cup(k,x,y,z,tint,{fill:LATTE,turn});
  const milk=k.pieces.slice(first).find(p=>p.o.tint===LATTE);
  if(!milk) return;
  const count=turn>1.5?5:7;
  const pic=R.pic(.082,.082,(g,w,h)=>{
    const random=rng(43*count);
    g.save();g.scale(w/200,h/200);
    const crema=g.createRadialGradient(91,94,30,100,100,100);
    crema.addColorStop(0,"#c1864d");crema.addColorStop(.71,"#b57136");
    crema.addColorStop(.92,"#d79e60");crema.addColorStop(1,"#613319");
    g.fillStyle=crema;g.fillRect(0,0,200,200);
    // Fine bubbles around the rim, then arcs from the pitcher.
    for(let i=0;i<420;i++){
      const a=random()*Math.PI*2, r=92-random()**3*29;
      g.fillStyle=i%4?"rgba(255,230,174,.42)":"rgba(95,43,9,.43)";
      g.beginPath();g.arc(100+Math.cos(a)*r,100+Math.sin(a)*r,random()*1.7+.3,0,Math.PI*2);g.fill();
    }
    g.translate(99,101);g.rotate(count===5?-.31:.21);
    g.fillStyle="#fff1d2";
    for(let i=0;i<count;i++) for(const side of [-1,1]) {
      const t=i/count,y=57-107*t,span=(60-36*t+random()*5)*side;
      g.beginPath();g.moveTo(-y*.045,y);
      g.bezierCurveTo(span*.72,y-1,span*1.24,y-25,span*.95,y-43+14*t);
      g.bezierCurveTo(span*.93,y-29,span*.52,y-13,0,y-5-18/count);
      g.fill();
    }
    g.beginPath(); g.moveTo(-5,-52);g.bezierCurveTo(-31,-83,-2,-80,1,-70);
    g.bezierCurveTo(13,-84,34,-74,5,-51);g.lineTo(-4,76);g.closePath();g.fill();
    g.restore();
  },2700,"rosetta-"+count);
  printFace(milk,pic,"pic-gloss");
}

function pastries(R: Parameters<RoomSpec["build"]>[0], x: number, y: number, z: number, w: number, d: number) {
  const k = R.k, h = 0.4, q = { tint: OAK, lm: 8 }; k.box("oak", x, y, z, w, 0.03, d, { ...q, bevel: 0.006 }); k.box("oak", x, y + h, z - 0.1, w, 0.022, d - 0.22, { ...q, skip: "", bevel: 0.006 }); for (const s of [-1, 1]) for (const e of [-1, 0.42]) k.box("brass", x + s * (w / 2 - 0.012), y + 0.03, z + e * (d / 2 - 0.012), 0.016, h - 0.03, 0.016, { tint: BRASS, lm: 2, skip: "tb" }); k.box("glow", x, y + h - 0.012, z + 0.02, w - 0.1, 0.008, 0.014, { tint: [5.4, 4.2, 2.8], lm: 0.5, skip: "", noCast: true }); for (const j of [-.59,0,.59]) R.lamp([x + j, y + .379, z + .055], 2.15, [1,.85,.67], .09);
  k.box("glow", x, y + .201, z + .156, w - .072, .004, .008, { lm: .5, tint: [2.4,1.95,1.55], noCast: true, skip: "t" });
  for (const j of [-.65,-.22,.22,.65]) R.lamp([x + j, y + .184, z + .172], .42, [1,.82,.59], .078);
  const G = [[z + d / 2 - 0.012, 0.03], [z + d / 2 - 0.02, 0.2], [z + d / 2 - 0.09, 0.33], [z + d / 2 - 0.2, h + 0.01]]; k.grid("pane-clean", G.map(([a, b]) => [[x - w / 2 + 0.01, y + b, a], [x + w / 2 - 0.01, y + b, a]]), { noCast: true, lm: 0.5 }); for (const s of [-1, 1]) k.poly("pane-clean", [x + s * (w / 2 - 0.008), y, z], [0, 0, 1], [0, 1, 0], [[-d / 2 + 0.01, 0.03], [d / 2 - 0.012, 0.03], [d / 2 - 0.02, 0.2], [d / 2 - 0.09, 0.33], [d / 2 - 0.2, h], [-d / 2 + 0.01, h]], [], { noCast: true, lm: 0.5, flip: s > 0 }); k.rect("pane-clean", [x - w / 2 + 0.02, y + 0.215, z + 0.16], [w - 0.04, 0, 0], [0, 0, -0.42], { noCast: true, lm: 0.5 }); k.box("brass", x, y + 0.208, z + 0.16, w - 0.03, 0.01, 0.008, { tint: BRASS, lm: 2, skip: "" }); for (const Z of [z + 0.155, z - 0.262]) k.box("gloss", x, y + 0.2075, Z, w - 0.045, 0.0065, 0.004, { tint: [0.62, 0.86, 0.78], lm: 4, skip: "", noCast: true });
  const y1 = y + .034, y2 = y + .215;
  k.box("linen", x, y1 - .004, z + .02, w - .08, .004, d - .14, { tint: STONE, lm: 10 });
  // Crumbs on the paper between the pastries. Stay off the shelf rim.
  const liner=k.pieces[k.pieces.length-1],seed=rng(317);
  liner.uv=liner.uv.map(t=>t*3);
  onSurface(k,liner,()=>{
    for(let i=0;i<76;i++) {
      const u=x-.814+seed()*1.34,v=z+.213+seed()*.046-.205*(i%2),r=.0012+.0029*seed();
      k.grid("gloss",[[[u-r,y1+.0004,v],[u+r,y1+.0003,v+r]],
        [[u,y1+r*.75,v-r*.5],[u+.78*r,y1+.0004,v-r]]],
        {tint:hex(i%4?"#af6f33":"#77401d"),pc:i>=24});
    }
  });
  // The lamps under the display hood warm the crusts.
  k.with({ lift: [1.36, 1.26, 1.15] }, () => {
    for (let j = 0; j < 2; j++) {
      const back = z + .064 - j * .188;
      for (let i = 0; i < 4; i++) muffin(k, x - .787 + .15 * i, y2, back, i < 2 ? "blueberry" : "chocolate", 1.17, 8 + i + j * 4);
      for (let i = 0; i < 3; i++) bagel(R, x - .13 + .16 * i, y2, back, 1.15, 5 + i + j * 7);
      for (let i = 0; i < 2; i++) sandwich(k, x + .466 + .2 * i, y2, back, 1.08, .08 - .12 * i);
    }
    for (let j = 0; j < 2; j++) {
      const front = z + .17 - j * .205;
      for (let i = 0; i < 3; i++) croissant(k, x - .76 + .188 * i + .012 * j, y1, front + .013 * (i % 2), 1.06, j * .27 - .22 + i * .08);
      for (let i = 0; i < 3; i++) roll(R, x - .156 + .16 * i, y1, front + .009 * i, 1.08, 3 + j * 3 + i);
      for (let i = 0; i < 2; i++) cookie(k, x + .34 + .122 * i + j * .006, y1, front - .016 * i, 1.12, 1 + j * 2 + i);
    }
  });
  // Tickets clipped to the brass lip of the glass shelf.
  for (const [i, id] of ["blueberry_muffin", "chocolate_muffin", "bagel", "sandwich"].entries()) {
    const X = x + [-.712, -.412, .03, .566][i], W = i === 2 ? .166 : .25;
    const label = ["Blueberry muffin", "Chocolate muffin", "Bagel", "Turkey sandwich"][i];
    k.box("brass", X, y + .17, z + .167, W + .006, .045, .007, { tint: BRASS, lm: 5, skip: "" });
    k.rect("pic", [X - W/2, y + .172, z + .1715], [W,0,0], [0,.041,0], {
      pic: R.pic(W, .041, plaque(label + "  $" + (cafePrice(id)/100).toFixed(2), "#f2e7d2", "#2f261c", { font: HAND, size: .73, border: null, worn: 0 }), 1270), lm: 14
    });
  }
  pie(k, x + .696, y1, z + .056, "blueberry");
  for (const [i, id] of ["croissant", "cinnamon_roll", "cookie"].entries())
    priceCard(R, x + [-.58, .01, .4][i], y, z + .405, ["Croissant", "Cinnamon roll", "Cookie"][i], cafePrice(id));

}
