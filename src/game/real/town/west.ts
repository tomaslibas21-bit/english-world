import { parkBench } from "../maple/street";
// The west's own things: what hangs on the walls of the café street's houses, the pharmacy, the hotel, the museum, the tourist office, the market and the
// cantina, what stands before and behind them. (The houses themselves: buildings.ts; things with a build of their own: things.ts.)
import { Kit, rng, type RGB, type V3 } from "@/game/real/kit";
import { COLORS as C, hex, mul } from "@/game/real/street";
import { BLOOMS, CLIMBERS, planter, washing } from "@/game/real/town/buildings";
import { airs, at, bench, cooler, inShade, pipe } from "@/game/real/town/parts";
import { ground, spot } from "@/game/real/town/patina";
import { lot, type Lot } from "@/game/real/town/plan";
import { TOWN_POTS } from "@/game/real/town/props";
import { aerial, bike, carton, chest, crate, disc, gas, jug, lantern, meter, paper, rods, scooter, spout, stool } from "@/game/real/town/things";

const Y = 0.152, IR = C.iron, WHITE: RGB = hex("#f7f1e4"), GREY: RGB = [0.5, 0.51, 0.5], STEEL: RGB = [0.6, 0.6, 0.6];
/** One of a house's walls: x along it from its left end as one looks at it, z out of it. Seen from the street "right" is on the right. */
const wall = (k: Kit, id: string, w: "front" | "left" | "right" | "back" | "roof", fn: (b: Lot) => void) => { const b = lot(id), W = b.face === "n" || b.face === "s" ? b.w : b.d, D = b.face === "n" || b.face === "s" ? b.d : b.w; at(k, b, () => (w === "front" ? fn(b) : w === "right" ? k.at(W, 0, 0, Math.PI / 2, () => fn(b)) : w === "left" ? k.at(0, 0, -D, -Math.PI / 2, () => fn(b)) : w === "back" ? k.at(W, 0, -D, Math.PI, () => fn(b)) : k.at(0, b.h, 0, 0, () => fn(b)))); };
/** A cable that runs along a wall on small hooks, sagging a little between them. */
const line = (k: Kit, x0: number, x1: number, y: number, n: number) => { const p: V3[] = []; for (let i = 0; i <= n * 3; i++) { const t = i / (n * 3); p.push([x0 + (x1 - x0) * t, y - (i % 3 ? 0.035 : 0), 0.03]); } k.tube("rubber", p, 0.0075, 4, { tint: [0.03, 0.03, 0.03], lm: 0.4, fine: true }); for (let i = 0; i <= n; i++) k.box("steel", x0 + ((x1 - x0) * i) / n, y - 0.012, 0.016, 0.022, 0.024, 0.032, { tint: GREY, lm: 0.4, fine: true, skip: "n" }); };
const climber = (k: Kit, x: number) => { const q = k.place([x, 0, 0.15]); CLIMBERS.push([...q.p, q.rot]); };
/** A slatted vent low in a wall. */
const vent = (k: Kit, x: number, y: number, w = 0.42, h = 0.28) => { k.box("steel", x, y, 0.012, w, h, 0.024, { tint: [0.3, 0.3, 0.29], lm: 2, skip: "n" }); for (let i = 0; i < 5; i++) k.grid("steel", [[[x - w / 2 + 0.03, y + 0.035 + (i * (h - 0.05)) / 5, 0.04], [x + w / 2 - 0.03, y + 0.035 + (i * (h - 0.05)) / 5, 0.04]], [[x - w / 2 + 0.03, y + 0.075 + (i * (h - 0.05)) / 5, 0.025], [x + w / 2 - 0.03, y + 0.075 + (i * (h - 0.05)) / 5, 0.025]]], { tint: [0.45, 0.45, 0.43], lm: 1, fine: true, noCast: true }); };
/** A kitchen's chimney of sheet steel up a wall, with its hood. */
const flue = (k: Kit, x: number, y: number, h: number) => { airs(k, "flue", [x, h + 0.9, 0.18]); k.box("chrome", x, y - 0.18, 0.16, 0.42, 0.36, 0.32, { tint: STEEL, lm: 3, bevel: 0.01, skip: "n" }); k.tube("chrome", [[x, y + 0.1, 0.18], [x, h + 0.75, 0.18]], 0.12, 12, { tint: STEEL, lm: 3 }); for (let i = 1; i < 4; i++) k.lathe("chrome", x, y + ((h - y) * i) / 4, 0.18, [[0.124, 0], [0.13, 0.01], [0.13, 0.05], [0.124, 0.06]], 12, { tint: [0.45, 0.45, 0.45], lm: 0.6, fine: true }); k.lathe("chrome", x, h + 0.72, 0.18, [[0.1, 0], [0.1, 0.08], [0.21, 0.09], [0.03, 0.2], [0, 0.2]], 12, { tint: STEEL, lm: 1 }); };
/** A door of sheet steel for whoever works here: frame, kick plate, handle, step, lamp. */
const service = (k: Kit, x: number, c: RGB, text?: string) => { k.box("steel", x, 0, 0.026, 1.02, 2.12, 0.05, { tint: mul(c, 0.7), lm: 4, skip: "nb" }); k.box("steel", x, 0.02, 0.045, 0.9, 2.02, 0.03, { tint: c, lm: 5, bevel: 0.008, skip: "nb" }); k.box("steel", x, 0.05, 0.063, 0.86, 0.24, 0.006, { tint: [0.45, 0.45, 0.44], lm: 1, skip: "n", fine: true }); k.tube("chrome", [[x + 0.36, 0.95, 0.06], [x + 0.36, 0.95, 0.11], [x + 0.25, 0.95, 0.11]], 0.011, 5, { tint: STEEL, lm: 0.5, fine: true }); k.box("concrete", x, -0.02, 0.2, 1.3, 0.1, 0.42, { lm: 4, bevel: 0.015, skip: "nb" }); wallLamp(k, x, 2.32); if (text) paper(k, x, 1.55, 0.5, 0.16, text, undefined, "#f4efe2", "#7a2f22", 0.0615); };
/** A small lamp of enamel on a bent arm. */
const wallLamp = (k: Kit, x: number, y: number, c: RGB = IR) => k.with({ fine: true }, () => { disc(k, "steel", x, y, 0.012, 0.05, c, { lm: 0.5 }); k.tube("steel", [[x, y, 0.01], [x, y + 0.1, 0.1], [x, y + 0.12, 0.22], [x, y + 0.04, 0.27]], 0.009, 5, { tint: c, lm: 0.6 }); k.lathe("gloss", x, y - 0.06, 0.27, [[0.115, 0], [0.1, 0.03], [0.035, 0.085], [0.02, 0.11], [0, 0.112]], 12, { tint: c, lm: 1 }); k.lathe("gloss", x, y - 0.075, 0.27, [[0, 0], [0.032, 0.02], [0.03, 0.05]], 8, { tint: [1.5, 1.2, 0.75], lm: 1 }); });
/** A board one folds out before the door, with what there is today. */
const aBoard = (k: Kit, x: number, z: number, rot: number, frame: string, bg: string, fg: string, a: string, rows: string[]) => k.at(x, 0, z, rot, () => { const t = hex(frame); for (const s of [0, Math.PI]) k.at(0, 0, 0, s, () => { const up = (y: number, o = 0): number => 0.24 - y * 0.2 + o; for (const q of [-0.29, 0.29]) k.grid("wood", [[[q - 0.025, 0, up(0, 0.012)], [q + 0.025, 0, up(0, 0.012)]], [[q - 0.025, 1.02, up(1.02, 0.012)], [q + 0.025, 1.02, up(1.02, 0.012)]]], { tint: t, lm: 3 }); for (const y of [0.16, 0.97]) k.grid("wood", [[[-0.29, y, up(y, 0.013)], [0.29, y, up(y, 0.013)]], [[-0.29, y + 0.05, up(y + 0.05, 0.013)], [0.29, y + 0.05, up(y + 0.05, 0.013)]]], { tint: t, lm: 3 }); k.grid("wood", [[[-0.29, 0.18, up(0.18)], [0.29, 0.18, up(0.18)]], [[-0.29, 1.0, up(1.0)], [0.29, 1.0, up(1.0)]]], { tint: hex(bg), lm: 4 });
  k.at(0, 0, 0, 0, () => { [a, ...rows].forEach((w, i) => { const y = i ? 0.74 - (i - 1) * 0.15 : 0.88, tilt = up(y, 0.012); paper(k, 0, y, 0.5, i ? 0.11 : 0.15, w, undefined, bg, i ? fg : "#ffd98a", tilt, i ? "sans" : "script"); }); }); }); });
/** A sink of concrete with its washboard, as behind every house. */
const sink = (k: Kit, x: number, z = 0.32) => { k.box("concrete", x, 0, z, 1.15, 0.78, 0.6, { lm: 5, bevel: 0.02 }); k.box("concrete", x - 0.28, 0.78, z, 0.54, 0.06, 0.6, { lm: 4, bevel: 0.01 }); for (let i = 0; i < 8; i++) k.box("concrete", x - 0.28, 0.84, z - 0.2 + i * 0.058, 0.42, 0.012, 0.024, { lm: 0.6, fine: true, noCast: true }); k.box("rubber", x + 0.28, 0.77, z, 0.46, 0.016, 0.44, { tint: [0.05, 0.09, 0.09], lm: 2 }); k.tube("chrome", [[x + 0.28, 1.15, 0.01], [x + 0.28, 1.15, 0.14], [x + 0.28, 1.08, 0.17]], 0.012, 5, { tint: STEEL, lm: 0.5, fine: true }); };
/** Two posts and the washing between them. */
const dry = (k: Kit, x0: number, x1: number, z: number, seed: number) => { for (const x of [x0, x1]) { k.tube("steel", [[x, -0.05, z], [x, 2.15, z]], 0.028, 7, { tint: GREY, lm: 2 }); k.tube("steel", [[x, 2.1, z - 0.4], [x, 2.1, z + 0.4]], 0.016, 5, { tint: GREY, lm: 1 }); } washing(k, [x0, 2.12, z - 0.34], [x1, 2.12, z - 0.34], seed); washing(k, [x0, 2.12, z + 0.34], [x1, 2.12, z + 0.34], seed + 5); };
/** Bars to lean bicycles on. */
const racks = (k: Kit, x: number, z: number, n: number, c: RGB = GREY) => { for (let i = 0; i < n; i++) k.tube("steel", [[x + i * 0.76, 0, z - 0.36], [x + i * 0.76, 0.72, z - 0.36], [x + i * 0.76, 0.8, z - 0.28], [x + i * 0.76, 0.8, z + 0.28], [x + i * 0.76, 0.72, z + 0.36], [x + i * 0.76, 0, z + 0.36]], 0.024, 7, { tint: c, lm: 1.5 }); };
/** A bin on wheels. */
const bin = (k: Kit, x: number, z: number, c: string) => { k.box("gloss", x, 0.1, z, 0.56, 0.86, 0.6, { tint: hex(c), lm: 5, bevel: 0.03 }); k.box("gloss", x, 0.96, z + 0.01, 0.6, 0.06, 0.68, { tint: mul(hex(c), 1.15), lm: 4, bevel: 0.02, skip: "b" }); for (const s of [-1, 1]) k.tube("rubber", [[x + s * 0.24, 0.1, z - 0.24], [x + s * 0.29, 0.1, z - 0.24]], 0.1, 12, { tint: [0.03, 0.03, 0.03], lm: 1 }); };
/** The two narrow strips beside a shop's door: a lamp, a framed sheet. */
const beside = (k: Kit, b: Lot, dw: number, title: string, sub: string, bg: string, fg: string, frame: string) => { const g = b.door - dw / 2 - 0.375, h = b.door + dw / 2 + 0.375; for (const x of [g, h]) wallLamp(k, x, 2.36); k.box("wood", g, 1.22, 0.02, 0.4, 0.54, 0.035, { tint: hex(frame), lm: 2, bevel: 0.006, skip: "n" }); paper(k, g, 1.49, 0.34, 0.47, title, sub, bg, fg, 0.041); k.box("steel", h, 1.3, 0.02, 0.1, 0.16, 0.025, { tint: STEEL, lm: 0.6, fine: true, skip: "n" }); k.box("gloss", h, 1.4, 0.034, 0.03, 0.03, 0.012, { tint: [0.75, 0.72, 0.62], lm: 0.3, fine: true, skip: "n" });
  // its number on a glazed tile, a slot for letters
  const n = String(Math.round((b.x + 114) / 2) * 2 + (b.face === "n" ? 1 : 0)); k.box("gloss", h, 1.76, 0.012, 0.23, 0.17, 0.016, { tint: hex("#f4efe2"), lm: 1, bevel: 0.004, skip: "n" }); paper(k, h, 1.845, 0.21, 0.15, n, undefined, "#f7f2e4", "#1f4f8a", 0.0215, "serif"); k.box("steel", h, 1.02, 0.02, 0.27, 0.085, 0.022, { tint: hex("#8a6a34"), lm: 1, bevel: 0.005, skip: "n" }); k.box("rubber", h, 1.055, 0.032, 0.2, 0.016, 0.004, { tint: [0.02, 0.02, 0.02], lm: 0.3, fine: true, noCast: true, skip: "n" }); };

/** What `buildTown` calls: everything of the west that has no other file. */
export function buildWest(k: Kit) { hotel(k); museum(k); info(k); market(k); cantina(k); kerb(k); }

// Keep the luggage trolley and the seats. People meet here.
function hotel(k: Kit) {
  wall(k,"hotel","front",()=>k.at(7,0,.75,.25,()=>{
    const brass = hex("#c89d50"), leather = hex("#41241c"), dark = hex("#24232a");
    k.box("chrome",0,.16,0,1.1,.017,.62,{tint:brass,lm:3,skip:"t"});
    k.box("cloth",0,.177,0,1.1,.033,.62,{tint:hex("#72202a"),lm:4});
    // The brick apron is 3 mm below the house frame. Seat the forks against the wheel faces.
    for(const x of [-.45,.45]) for(const s of [-1,1]) {
      const z = s*.22;
      k.tube("rubber",[[x,.073,z-.02],[x,.073,z+.02]],.076,8,{tint:dark,lm:1});
      for(const side of [-1,1]) k.poly("rubber",[x,.073,z+side*.02],[side,0,0],[0,1,0],
        Array.from({length:8},(_,i)=>[.076*Math.cos(i*Math.PI/4),.076*Math.sin(i*Math.PI/4)]),[],{tint:dark,lm:1});
      k.box("chrome",x,.056,z+s*.026,.035,.104,.012,{tint:brass,lm:1,skip:"t"});
      k.rect("steel",[x-s*.01,.063,z+s*.033],[s*.02,0,0],[0,.02,0],{tint:GREY,lm:1});
    }
    for(const z of [-.27,.27]) k.tube("chrome",[[-.5,.21,z],[-.5,1.45,z],[-.42,1.68,z],[-.2,1.8,z],
      [.2,1.8,z],[.42,1.68,z],[.5,1.45,z],[.5,.21,z]],.018,5,{tint:brass,lm:1});
    k.tube("chrome",[[0,1.8,-.27],[0,1.8,.27]],.016,5,{tint:brass,lm:1});

    // A leather trunk, its straps clear of the overnight bag.
    k.box("gloss",-.16,.21,0,.62,.42,.26,{tint:hex("#895035"),lm:4,bevel:.025});
    for(const x of [-.382,.062]) {
      k.grid("rubber",[[.21,.133],[.606,.133],[.633,.106],[.633,-.106],[.606,-.133],[.21,-.133]]
        .map(([y,z])=>[[x-.017,y,z],[x+.017,y,z]]),{tint:leather,lm:2});
      k.rect("chrome",[x-.024,.486,.136],[.048,0,0],[0,.044,0],{tint:brass,lm:1});
      k.rect("rubber",[x-.014,.496,.138],[.028,0,0],[0,.024,0],{tint:leather,lm:1});
    }
    k.tube("rubber",[[-.25,.48,.13],[-.225,.48,.165],[-.095,.48,.165],[-.07,.48,.13]],.014,4,{tint:leather,lm:1});
    for(const x of [-.25,-.07]) k.rect("chrome",[x-.021,.46,.133],[.042,0,0],[0,.04,0],{tint:brass,lm:1});

    // Ribbed carry-on with the handle up and a paper tag looped through it.
    const teal = hex("#286474");
    k.box("gloss",.325,.21,.012,.3,.62,.41,{tint:teal,lm:4,bevel:.037});
    for(const x of [.237,.295,.353,.411]) k.grid("gloss",[.277,.753].map(y=>
      [[x-.015,y,.217],[x,y,.228],[x+.015,y,.217]]),{tint:mul(teal,1.24),lm:2});
    for(const x of [.249,.401]) k.tube("chrome",[[x,.83,-.12],[x,1.17,-.12]],.009,4,{lm:1});
    k.box("rubber",.325,1.16,-.12,.182,.032,.031,{tint:dark,lm:1,skip:""});
    k.tube("rubber",[[.389,1.174,-.11],[.393,1.092,-.087]],.003,3,{tint:leather,lm:1});
    for(const flip of [true,false]) k.rect("trim",[.35,.999,-.078],[.057,-.009,0],[.014,.098,-.009],{tint:hex("#e7c999"),lm:1,flip});

    // Mustard canvas pulled in at the zip. Two leather handles lie against the folds.
    k.at(-.16,.63,0,0,()=>{
      const profile: [number,number][] = [[-.096,0],[.096,0],[.116,.034],[.103,.144],[.05,.208],
        [0,.222],[-.05,.208],[-.103,.144],[-.116,.034]];
      const cloth = hex("#ce8832");
      k.grid("cloth",[...profile,profile[0]].map(([z,y])=>[-1,0,1].map((s): V3=>
        [s*(.196-.12*y),y*(s?.93:1),z*(s?.91:1)])),{tint:cloth,lm:3});
      for(const side of [-1,1]) {
        k.grid("cloth",[[.096,0],[.116,.034],[.103,.144],[.05,.208],[0,.222]].map(([z,y])=>
          [-1,1].map((s): V3=>[side*(.196-.12*y),y*.93,s*z*.91])),{tint:mul(cloth,.83),flip:side>0,lm:2});
        k.tube("rubber",[[-.104,.16,side*.08],[-.066,.303,side*.042],[.066,.303,side*.042],[.104,.16,side*.08]],.011,4,{tint:leather,lm:1});
      }
    });
  }));
}
function museum(k: Kit) {
  wall(k,"museum","front",()=>{
    for(const x of [5.4,24.6]) parkBench(k,x,.62,0,0);
  });
}
function info(k: Kit) {
  const T = hex("#2f6b4f"), y = 0.1; // (its porch's floor)
  wall(k, "visitor", "front", () => { // bicycles for hire, a map on a stand, two rocking chairs on the porch
    // Park in the west bay under the porch roof. The sidewalk ends at local z = 3.
    k.at(0, y, 0, 0, () => {
      racks(k, -.12, 1.18, 5, T);
      for (const [i, color] of ["#794936", "#2f8a80", "#953729", "#794936"].entries()) {
        const x = .26 + .76 * i, z = [1.2, 1.15, 1.21, 1.18][i], turn = Math.PI / 2 + [0, .03, -.02, 0][i];
        bike(k, x, 0, z, turn, color, { lean: .03, load: i < 3 ? "basket" : "none" });
        // Contact under both tires, even on the coarser light map.
        for (const hub of [-.53, .55]) ground(k, "soot", x + hub*Math.cos(turn), z - hub*Math.sin(turn), .17, .39, { y: .003, k: .7, seed: i });
      }
      aBoard(k, 4.82, 1.87, .15, "#2f6b4f", "#1c5b45", "#fff8e8", "Bike Rentals", ["Hourly", "or daily", "Helmet included"]);
    });
    k.at(12.32, y, .76, -.16, () => { for (const s of [-0.75, 0.75]) k.tube("wood", [[s, 0, 0], [s, 1.95, 0]], 0.05, 8, { tint: C.wood, lm: 3 }); k.box("wood", 0, 0.85, 0, 1.42, 0.98, 0.05, { tint: hex("#1c5b45"), lm: 5, bevel: 0.01, skip: "" }); paper(k, 0, 1.72, 1.3, 0.14, "You are here", undefined, "#1c5b45", "#fff8e8", 0.028); k.rect("plain", [-0.63, 0.9, 0.027], [1.26, 0, 0], [0, 0.72, 0], { tint: hex("#efe3c4"), lm: 4, noCast: true }); const M = (x: number, h: number, w: number, d: number, c: string) => k.rect("plain", [-0.63 + x, 0.9 + h, 0.0335], [w, 0, 0], [0, d, 0], { tint: hex(c), lm: 1, noCast: true, fine: true }); M(0, 0.6, 1.26, 0.12, "#6fc4cf"); for (const v of [0.13, 0.32, 0.5]) M(0, v, 1.26, 0.025, "#c9a878"); for (const v of [0.2, 0.52, 0.86]) M(v, 0, 0.025, 0.6, "#c9a878"); for (const [x, h, w, d, c] of [[0.27, 0.36, 0.2, 0.1, "#c9714a"], [0.58, 0.36, 0.24, 0.11, "#8fbf6a"], [0.27, 0.18, 0.07, 0.09, "#d98a7a"], [0.36, 0.18, 0.07, 0.09, "#e0b85a"], [0.45, 0.18, 0.05, 0.09, "#8cc2c5"], [0.58, 0.18, 0.08, 0.1, "#e0b85a"], [0.7, 0.18, 0.08, 0.1, "#d98455"], [0.92, 0.18, 0.12, 0.09, "#c9b48a"], [0.04, 0.37, 0.12, 0.09, "#e6d3aa"], [0.06, 0.18, 0.1, 0.08, "#a9c763"], [0.6, 0.02, 0.2, 0.07, "#d9a85a"]] as [number, number, number, number, string][]) M(x, h, w, d, c); disc(k, "gloss", -0.63 + 0.24, 1.28, 0.038, 0.025, hex("#c3223c"), { fine: true });
    // Both sides of the little pitched cap over the map.
    const cap=(y:number):V3[][]=>[.22,0,-.22].map(z=>[-.85,.85].map(x=>[x,y+(z===0?.17:0),z]));
    k.grid("wood",cap(1.95),{tint:T,lm:3});
    k.grid("wood",cap(1.914),{tint:T,lm:2,flip:true});
    for(const a of [-1,1]) {
      k.rect("trim",[-a*.85,1.914,a*.22],[1.7*a,0,0],[0,.036,0],{tint:WHITE,lm:2});
      k.poly("trim",[.85*a,1.914,0],[0,0,-a],[0,1,0],[[-.22,0],[.22,0],[.22,.036],[0,.206],[-.22,.036]],[],{tint:T,lm:2});
    }
    });
    for (const [x, a] of [[3.4, 0.25], [9.6, -0.2]]) k.at(x, y, 0.95, a, () => { const t = WHITE; for (const s of [-0.24, 0.24]) { k.tube("wood", Array.from({ length: 7 }, (_, i): V3 => { const q = -0.42 + i * 0.14; return [s, 0.02 + q * q * 0.22, q]; }), 0.016, 5, { tint: t, lm: 1 }); k.tube("wood", [[s, 0.06, 0.24], [s, 0.6, 0.22]], 0.016, 5, { tint: t, lm: 1 }); k.tube("wood", [[s, 0.05, -0.18], [s, 0.45, -0.2], [s, 1.08, -0.36]], 0.017, 5, { tint: t, lm: 1 }); k.box("wood", s, 0.6, 0.02, 0.06, 0.022, 0.5, { tint: t, lm: 1, skip: "" }); } for (let i = 0; i < 5; i++) k.box("wood", 0, 0.4 - i * 0.006, 0.2 - i * 0.095, 0.5, 0.018, 0.08, { tint: t, lm: 2, skip: "" }); for (let i = 0; i < 6; i++) k.tube("wood", [[-0.19 + i * 0.076, 0.42, -0.2], [-0.19 + i * 0.076, 1.04, -0.35]], 0.009, 4, { tint: t, lm: 0.6, fine: true }); k.box("wood", 0, 1.03, -0.355, 0.52, 0.09, 0.025, { tint: t, lm: 1, skip: "" }); });
    stool(k, 4.25, y, 0.95);
  });
}

function market(k: Kit) {
  const O = hex("#855c48"), T = hex("#354d41");
  wall(k, "market", "front", () => { const r = rng(91);
    // Plate top .042 above the paving. Each box bears on the one below.
    k.at(12.4, -0.003, 0.62, -0.3, () => { k.tube("steel", [[-0.2, 0.12, 0], [-0.24, 1.25, -0.22]], 0.018, 6, { tint: hex("#a3281f"), lm: 1 }); k.tube("steel", [[0.2, 0.12, 0], [0.24, 1.25, -0.22]], 0.018, 6, { tint: hex("#a3281f"), lm: 1 }); for (const h of [0.4, 0.7, 1.0]) k.tube("steel", [[-0.215, h, -0.05 - h * 0.13], [0.215, h, -0.05 - h * 0.13]], 0.012, 5, { tint: hex("#a3281f"), lm: 0.6 }); k.box("steel", 0, 0.03, 0.14, 0.44, 0.012, 0.3, { tint: STEEL, lm: 1, skip: "" }); for (const s of [-0.27, 0.27]) k.tube("rubber", [[s - 0.025, 0.13, -0.04], [s + 0.025, 0.13, -0.04]], 0.13, 14, { tint: [0.03, 0.03, 0.03], lm: 1 }); for (let i = 0; i < 3; i++) { k.box("wood", 0, 0.042 + i * 0.258, 0.15, 0.42, 0.258, 0.3, { tint: hex("#b98a54"), lm: 3, skip: "t" }); k.box("wood", 0, .262 + i * .258, .303, .42, .036, .01, { tint: hex("#8b582e"), lm: 1 }); if (i === 2) for (let q = 0; q < 9; q++) k.lathe("gloss", -0.13 + (q % 3) * 0.13, 0.78, 0.05 + Math.floor(q / 3) * 0.1, [[0, 0], [0.05, 0.03], [0.055, 0.055], [0.03, 0.095], [0, 0.1]], 7, { tint: hex(r() < 0.5 ? "#c8321f" : "#d8502f"), lm: 0.6, fine: true }); } });
  });
  wall(k, "market", "right", () => { pipe(k, 0.4, 6.3, O); pipe(k, 13.6, 6.3, O); cooler(k, 3.5, 4.4); spout(k, 5.2, 6.2); spout(k, 9, 6.2); line(k, 0.8, 13.4, 4.25, 8); vent(k, 12.4, 1.4); });
  wall(k, "market", "left", () => { service(k, 2.0, T); for (let i = 0; i < 5; i++) crate(k, 3.6 + (i % 2) * 0.46, Math.floor(i / 2) * 0.24 - 0.005, 0.28, hex(["#c8321f", "#1f6fb0", "#2f7f4a", "#c8321f", "#794936"][i]), undefined, (i % 3) * 0.06 - 0.05); meter(k, 10.3, 1.6, 4.4, 2); pipe(k, 0.4, 6.3, O); pipe(k, 13.6, 6.3, O); cooler(k, 7.0, 4.3); line(k, 0.8, 13.4, 4.25, 8); bin(k, 6.0, 0.45, "#2f5a3e"); bin(k, 6.75, 0.45, "#2f5a3e"); });
  wall(k, "market", "back", () => { service(k, 9.5, T); const r = rng(17); for (let i = 0; i < 4; i++) { k.at(12.0 + i * 0.07, i * 0.145, 0.65, 0, () => { for (const z of [-0.42, 0, 0.42]) k.box("wood", 0, 0, z, 1.1, 0.09, 0.09, { tint: hex("#b08a5c"), lm: 1, skip: "" }); for (let q = 0; q < 6; q++) k.box("wood", -0.47 + q * 0.188, 0.09, 0, 0.13, 0.02, 1.0, { tint: mul(hex("#c09a68"), 0.85 + r() * 0.3), lm: 1.5, skip: "" }); }); } pipe(k, 0.4, 6.3, O); pipe(k, 18.6, 6.3, O); cooler(k, 4.6, 4.2); cooler(k, 14.6, 4.2); vent(k, 6.4, 1.5, 0.8, 0.5); line(k, 0.8, 18.2, 4.2, 11); });
  wall(k, "market", "roof", () => { for (let i = 0; i < 4; i++) { k.lathe("steel", 7.5 + i * 2.6, 0, -9.2, [[0.24, 0], [0.24, 0.35], [0.36, 0.42], [0.4, 0.62], [0.3, 0.78], [0.1, 0.86], [0, 0.87]], 14, { tint: [0.58, 0.58, 0.56], lm: 2 }); } });
}
function cantina(k: Kit) {
  const T = hex("#364d43"), O = hex("#875b47");
  wall(k, "pool-hall", "front", () => { k.lathe("wood", 0.85, 0, 0.55, [[0.24, 0], [0.29, 0.2], [0.31, 0.45], [0.29, 0.7], [0.24, 0.9], [0.22, 0.9], [0, 0.87]], 18, { tint: hex("#8a5a34"), lm: 5 }); for (const h of [0.12, 0.3, 0.62, 0.78]) k.lathe("steel", 0.85, h, 0.55, [[0.29 + (h > 0.2 && h < 0.7 ? 0.015 : -0.013), 0], [0.292 + (h > 0.2 && h < 0.7 ? 0.018 : -0.01), 0.04]], 18, { tint: [0.25, 0.24, 0.23], lm: 1, fine: true }); stool(k, 1.5, 0, 0.6); line(k, 0.4, 10.6, 4.62, 6); planter(k, 3.0, 0.74, 2.0); });
  wall(k, "pool-hall", "right", () => { pipe(k, 0.35, 4.8, O); cooler(k, 8.15, 3.04); meter(k, 1.5, 1.5, 3.2); crate(k, 8.4, -0.005, 0.28, hex("#794936"), hex("#6a3a1a")); crate(k, 8.42, 0.235, 0.28, hex("#794936"), hex("#6a3a1a"), 0.06); crate(k, 8.9, -0.005, 0.3, hex("#c8321f"), hex("#111"), -0.08); line(k, 0.6, 10.4, 4.0, 6); });
  wall(k, "pool-hall", "left", () => { service(k, 5.5, T); cooler(k, 2.75, 2.95); pipe(k, 10.65, 4.8, O); for (let i = 0; i < 3; i++) k.lathe("chrome", 7.4 + i * 0.44, 0, 0.3, [[0.17, 0], [0.19, 0.03], [0.19, 0.12], [0.2, 0.14], [0.19, 0.16], [0.19, 0.42], [0.2, 0.44], [0.19, 0.46], [0.19, 0.55], [0.12, 0.58], [0.04, 0.58], [0.04, 0.61], [0, 0.61]], 16, { tint: STEEL, lm: 3 }); line(k, 0.6, 10.4, 4.0, 6); });
  wall(k, "pool-hall", "back", () => { service(k, 3.2, T); vent(k, 6.4, 1.5, 0.8, 0.5); gas(k, 4.6, -0.01, 0.3, 2); cooler(k, 9.0, 2.9); bin(k, 7.9, 0.45, "#2f5a3e"); pipe(k, 0.35, 4.8, O); pipe(k, 10.65, 4.8, O); });
  wall(k, "pool-hall", "roof", () => { aerial(k, 3.2, 0, -6, 0.3, true); });
}
// ---------------------------------------------------------------------------------------------- along the kerbs
function kerb(k: Kit) {
  scooter(k, -34.6, Y, -2.25, 0.12, "#2f9a92", "T6M 1K"); scooter(k, -48.2, Y, -2.2, Math.PI - 0.1, "#d8573c", "R2C 9P");
}
