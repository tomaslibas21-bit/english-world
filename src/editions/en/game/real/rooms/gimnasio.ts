// Harbor Fitness in the old net mill. The boxers still have the best light in the building.
// The schoolhouse lamps and the iron rafters share the ceiling with four strips of glass.
import type { Spot } from "@/game/real/folk";
import { rng } from "@/game/real/kit";
import { bin, bolts, camera, clipboard, evacuation, exitSign, extinguisher, handCard, wallFan } from "@/game/real/rooms/details";
import { bench, cup, framed, garrafon as cooler, minisplit, pot, shelf, socket, till } from "@/game/real/rooms/furniture";
import { fig, snake, within } from "@/game/real/rooms/greens";
import { TALL, fit, plaque } from "@/game/real/rooms/letters";
import { coldcase } from "@/game/real/rooms/machines";
import { lockers, monitor, papers, pens } from "@/game/real/rooms/office";
import { door, entrance, fan, floor, line, wall, windowIn } from "@/game/real/rooms/parts";
import { hex, mul, type Draw, type RGB, type RoomSet, type RoomSpec, type V3 } from "@/game/real/rooms/set";
import { rod, soft } from "@/game/real/rooms/shapes";
import { ball, barbell, bagFrame, benchPress, dumbbell, dumbbellRack, gloves, gymMat, kettlebell, plateTree, ring, steps, towelRolls, treadmill, wallBars } from "@/game/real/rooms/sport";
import { milkPendant } from "../maple/in-parts";
import { application, apron, benchTags, deskScreen, drinks, rules, seal, signs, stations, trainingTire, week, welcome } from "../maple/r-gym";

const OAK: RGB = [0.52, 0.33, 0.18], BLUE = hex("#355273"), DARK = hex("#18293f"), RED = hex("#ad332a"), BLACK = hex("#2c2d31"), STONE = hex("#eee7da"), SAND = hex("#d9c4a0");
const P = Math.PI, at = (who: string, x: number, z: number, rot: number, move: string, seat: number | undefined, wear: Spot["wear"], more: Partial<Spot> = {}): Spot => ({ who, x, z, rot, move, ...(seat === undefined ? {} : { seat }), t: (x * 7 + z * 3 + 50) % 9, wear, ...more });
const people: Spot[] = [
  // two on the treadmills, looking out at the trees
  at("luis", -1.55, -4.75, P, "walkA", undefined, { top: "#e6e2d6", bottom: "#2b2f34" }, { mill: 1.35, y: 0.2, quiet: true }), at("sophie", -7.6, -4.75, P, "walkB", undefined, { top: "#c6503c", bottom: "#23363c", hair: "#2b1d16" }, { mill: 1.2, y: 0.2, quiet: true }),
  // two who catch their breath on the edge of the ring, one before the mirror, one at the water, one at the bags
  at("luis", -3.02, 2.72, 0.08, "sitTalk", 0.4, { top: "#1f6f7a", bottom: "#2b2f34", hair: "#3b2618" }), at("lucy", -2.1, 2.73, -0.06, "sitTalk", 0.4, { top: "#d2503a", bottom: "#23282c", hair: "#1f1a17" }), at("mark", 7.75, -1.4, P / 2, "hip", undefined, { top: "#8f9a96", bottom: "#23282c" }, { calm: 0.5 }), at("rene", 5.55, -5.95, P - 0.2, "drink", undefined, { top: "#e2d2a8", bottom: "#3a4048" }, { hold: "cup", calm: 0.6 }), at("mark", 1.85, -1.25, P + 0.15, "talkB", undefined, { top: "#e4e0d4", bottom: "#1f6f7a", hair: "#1f1a17", skin: "#8a5a3c" }, { calm: 0.4 }),
  // the front desk
  at("pili", 6.35, 3.3, 0, "wait", undefined, { top: "#1f6f7a", bottom: "#23282c", hair: "#2b1d16" }, { calm: 0.7 }),
];

export const gym: RoomSpec = {
  id: "gym", face: "n", h: 4.6, views: { front: 32, back: 45 }, people, day: 11, exposure: 5.38, outside: 1.7,
  *build(R) {
    const { k, w, d } = R, IN = [-w / 2, -d / 2, w / 2, d / 2];
    // The original openings, with factory sashes and low painted boards.
    yield; const inn = entrance(R, { frame: BLACK, leaf: BLACK, h: 2.7, mat: DARK });
    yield; const back = [{ x: 0.7, y: 0.85, w: 4.1, h: 2.5 }, { x: 5.2, y: 0.85, w: 4.1, h: 2.5 }], front = [{ x: 1.3, y: 0.85, w: 3.0, h: 2.5 }, { x: 5.1, y: 0.85, w: 3.0, h: 2.5 }, { x: 11.9, y: 0.85, w: 3.0, h: 2.5 }, { x: 15.7, y: 0.85, w: 3.0, h: 2.5 }];
    yield; const O = { mat: "oldBrick", tint: [1,1,1] as RGB, skirt: { h: .12, tint: DARK }, dado: { h: 1.72, tint: hex("#263e57"), mat: "beadboard", lm: 12 } };
    yield; wall(R,"back",back,O); yield; wall(R,"left",[],O); yield; wall(R,"right",[],O); yield; wall(R,"front",[inn,...front],O);
    yield; const win = { frame: BLACK, sillTint: hex("#897361"), sillMat: "oak", sill: .08 };
    yield; for (const q of back) windowIn(R, "back", q, { ...win, panes: [5, 3] });
    yield; for (const q of front) windowIn(R, "front", q, { ...win, panes: [4, 3] });
    // The narrow oak cap stops at the casings, the mirror and the safety notices.
    yield; for(const [side,spans] of [
      ["back",[[0,.7],[4.8,5.2],[9.3,16.98],[18.22,18.55],[19.17,20]]],
      ["front",[[0,1.3],[4.3,4.4],[4.96,5.1],[8.1,8.8],[11.2,11.9],[14.9,15.182],[15.418,15.7],[18.7,20]]],
      ["left",[[0,14]]],["right",[[0,3.15],[8.85,9.34],[11.56,14]]]
    ] as const) R.wall(side,()=>{ for(const [a,b] of spans) k.at(a,0,0,0,()=>line(k,b-a,1.72,[],[[0,-.035],[.018,-.028],[.022,.022],[0,.036]],"oak",hex("#745139"))); });
    // Wood where people move, rubber where weights fall.
    yield; floor(R, "floorboards", { tint: hex("#a17853"), lm: 20 }); yield; yield* squares(R); for (const [x, z, a, b] of [[-9.97, -3.43, 10.44, 0.04], [0.43, 2.97, 0.04, 6.44], [0.43, 2.99, 9.54, 0.04]]) k.rect("brass", [x, 0.0055, z], [a, 0, 0], [0, 0, -b], { lm: 6, noCast: true, tint: [0.6, 0.6, 0.58] });
    yield; yield* worn(R);
    yield; yield* roof(R);
    // The locker room door and a shelf for clean towels by the drinking fountain.
    yield; door(R,"back",17.6,1.05,2.2,DARK,BLACK);
    yield; signs(R);
    yield; R.wall("back",()=>{
      k.box("steel", 15.4, 0.0, 0.17, 0.26, 0.78, 0.24, { tint: [0.6, 0.62, 0.63], lm: 6, bevel: 0.01, skip: "bn" }); k.box("brushed", 15.4, 0.78, 0.2, 0.52, 0.2, 0.38, { tint: [0.8, 0.81, 0.82], lm: 8, bevel: 0.02, skip: "n" }); k.lathe("steel", 15.4, 0.981, 0.21, [[.16,0],[.15,.008],[.139,.004],[.02,.0001],[.018,0]], 24, { tint: [.29,.31,.34], lm: 6 }); k.tube("chrome", [[15.55, 0.98, 0.12], [15.55, 1.16, 0.12], [15.55, 1.2, 0.17], [15.55, 1.17, 0.23]], 0.011, 8, { tint: [0.9, 0.9, 0.9], lm: 2 }); k.lathe("rubber",15.4,.98,.21,[[.02,0],[.019,.0016],[0,.0016]],12,{tint:BLACK,lm:3}); k.box("brushed", 15.4, 0.98, 0.012, 0.52, 0.42, 0.022, { tint: [0.8, 0.81, 0.82], lm: 7, skip: "bn" }); socket(k, 16.6, 1.25, "switch"); });
    yield; cooler(k, 4.55, -6.6, 0, { stand: OAK, clear: true }); for (let i = 0; i < 4; i++) k.lathe("linen", 4.95, 0.895 + i * 0.012, -6.85, [[0.026, 0], [0.036, 0.08], [0.037, 0.082]], 12, { tint: STONE, lm: 1, pc: i > 0 && i < 3 }); k.box("oak", 4.95, 0.87, -6.86, 0.2, 0.025, 0.24, { tint: OAK, lm: 4, skip: "n" }); k.box("steel", 4.95, 0.7, -6.965, 0.02, 0.17, 0.07, { tint: BLACK, lm: 1, skip: "n" });
    // ---- machines and weights
    yield; const run = R.pic(0.4, 0.18, (g, a, b) => { g.fillStyle = "#0f1a1c"; g.fillRect(0, 0, a, b); g.fillStyle = "#5fd0c4"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "3.0", a * 0.27, b * 0.42, a * 0.4, b * 0.6, TALL); fit(g, "05:00", a * 0.74, b * 0.42, a * 0.4, b * 0.5, TALL); g.fillStyle = "#8fa9a8"; fit(g, "mph", a * 0.27, b * 0.83, a * 0.3, b * 0.2, "Nunito, Arial", "700"); fit(g, "Time", a * 0.74, b * 0.83, a * 0.3, b * 0.2, "Nunito, Arial", "700"); }, 420, "run"); for (const x of [-7.6, -5.5, -1.55]) treadmill(k, x, -4.9, 0, { screen: run, accent: BLUE }); k.box("wool", -5.17, 1.03, -5.42, 0.11, 0.09, 0.26, { tint: STONE, lm: 4, bevel: 0.02, skip: "" });
    yield; stations(R);
    yield; benchPress(k, 3.2, -3.6, 0, { pad: hex("#8a2a22"), discs: [] }); const plates = k.pieces.length;
    yield; plateTree(k, 4.65, -4.55, 0.25);
    yield; for(const p of k.pieces.slice(plates)) if(p.mat==="rubber" && p.o.tint && p.o.tint[2]>.14) p.o.tint = BLUE;
    yield; R.solids.push([4.3, -4.9, 5.0, -4.2]); yield; barbell(k, 7.0, 0.25, -4.9, [[0.225, DARK], [0.17, BLACK]], { rot: 0.06 }); k.box("rubber", 7.0, 0.0045, -4.9, 2.6, 0.02, 1.5, { tint: [0.05, 0.05, 0.055], lm: 8, bevel: 0.006 }); k.rect("boards", [6.35, 0.025, -4.2], [1.3, 0, 0], [0, 0, -1.4], { tint: OAK, lm: 12, noCast: true }); R.solids.push([5.85, -5.2, 8.15, -4.6]);
    yield; benchTags(R);
    yield; for (let i = 0; i < 4; i++) kettlebell(k, 1.4 + i * 0.6, -6.5, 0.1 + i * 0.0165, [RED, BLUE, BLACK, BLACK][i], i * 0.5); yield; dumbbellRack(k, 8.95, -1.0, -P / 2, 3.6, { rows: 3 }); R.wall("right", () => { const x = 6.0; k.box("lacquer", x, 0.45, 0.008, 5.7, 2.5, 0.016, { tint: BLACK, lm: 5, skip: "n" }); for (let i = 0; i < 4; i++) k.rect("mirror", [x - 2.8 + i * 1.4 + 0.006, 0.5, 0.0175], [1.388, 0, 0], [0, 2.4, 0], { lm: 2 }); minisplit(k, 2.0, 3.4); });
    yield; bench(k, 7.1, 1.6, P / 2, 1.3, OAK, {}); k.at(7.1, 0.458, 1.35, 0.3, () => k.box("wool", 0, 0, 0, 0.3, 0.05, 0.36, { tint: BLUE, lm: 6, bevel: 0.02 })); R.solids.push([6.85, 0.95, 7.35, 2.25]);
    // ---- the ring and the bags
    yield; const start = k.pieces.length;
    yield; ring(k, -1.85, .9, 3.6, { apron: DARK, mat: hex("#babcbf"), ropes: [STONE, RED, STONE, BLUE], corners: [RED, STONE, BLUE, STONE] });
    yield; apron(R,start);
    yield; k.rect("pic", [-1.85 - 1.77, 0.4256, 0.9 + 1.77], [3.54, 0, 0], [0, 0, -3.54], { pic: R.pic(3.54, 3.54, canvas(seal), 210), lm: 12, noCast: true, tint: [.83, .84, .83] }); yield; steps(k, -0.45, 2.98, 0, OAK); R.solids.push([-0.8, 2.7, -0.1, 3.2]);
    yield; bagFrame(k, 0, 2.6, -2.2, 2.65, [[0.32, RED], [0.68, hex("#2a2320")]]);
    // ---- the mat to stretch on, bars of wood on the wall, balls
    yield; gymMat(k, -6.4, 2.4, 3.6, 2.6, hex("#425c79"), { edge: DARK, seams: 3 }); yield; ball(k, -8.6, 0.7, 0.34, hex("#b25838")); yield; ball(k, -8.9, 1.6, 0.28, hex("#90a1b3")); k.at(0, 0, 0, 0, () => { R.wall("left", () => wallBars(k, 2.6, 3, OAK, { h: 2.3 })); }); R.solids.push([-9.98, 1.6, -9.75, 4.5]); for (let i = 0; i < 3; i++) { const z = 4.72 + i * 0.17; k.tube("leather", [[-9.6, 0.075, z], [-8.95, 0.075, z]], 0.075, 16, { tint: [BLUE, RED, SAND][i], lm: 7 }); for (const e of [-9.6, -8.95]) k.poly("leather", [e, 0.075, z], [0, 0, e < -9.3 ? 1 : -1], [0, 1, 0], Array.from({ length: 16 }, (_, j): [number, number] => [Math.cos((j / 16) * 2 * P) * 0.074, Math.sin((j / 16) * 2 * P) * 0.074]), [], { tint: mul([BLUE, RED, SAND][i], 0.6), lm: 5 }); } R.solids.push([-9.7, 4.6, -8.85, 5.2]);
    // The front desk still has its marble top and slats of oak.
    yield; const cx = 6.4, cz = 4.3, T = 1.08; k.box("marble", cx, T - 0.04, cz, 3.26, 0.04, 0.88, { tint: STONE, lm: 20, bevel: 0.008, skip: "" }); k.box("lacquer", cx, 0.1, cz - 0.01, 3.12, T - 0.14, 0.72, { tint: DARK, lm: 9, skip: "tb" }); k.box("rubber", cx, 0, cz, 3.0, 0.1, 0.62, { tint: BLACK, lm: 2, skip: "tb" }); for (let i = 0; i < 24; i++) k.box("oak", cx - 1.56 + 0.13 * (i + 0.5), 0.1, cz + 0.365, 0.1, T - 0.14, 0.03, { tint: mul(OAK, 0.92 + ((i * 7) % 5) * 0.04), lm: 6, bevel: 0.005, skip: "nb", rot: true, off: [i * 0.7, 0] }); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.box("oak", cx + s * 1.572, 0.1, cz - 0.29 + i * 0.145, 0.03, T - 0.14, 0.11, { tint: OAK, lm: 5, bevel: 0.005, skip: (s < 0 ? "e" : "w") + "b", rot: true, off: [i, 0.3] });
    yield; monitor(k,5.55,T,4.32,P+.15,{pic:R.pic(.504,.282,deskScreen,1024),glow:[.76,.81,.85]});
    yield; till(k,6.75,T,4.2,P); yield; papers(k,6.165,T,4.42,.05,5,{pic:R.pic(.21,.297,application,1550)});
    yield; pens(k,6.38,T,4.48,RED);
    yield; const startOfTowels=k.pieces.length;
    yield; towelRolls(k,7.6,T,4.3,4,STONE);
    // Two batches from the laundry, one with the club's blue edging.
    yield; for(const p of k.pieces.slice(startOfTowels)){
      let y=0;
      for(let j=1;j<p.pos.length;j+=3)y+=p.pos[j];
      const row=Math.round((y*3/p.pos.length-T-.045)/.07875);
      if(row%2) p.o={...p.o,tint:p.o.pc ? hex("#7291a0") : hex("#425b71")};
    }
    yield; cup(k,5.12,T,4.15,BLUE,{saucer:false,fill:[.05,.022,.01],turn:1});
    yield; welcome(R,T);
    yield; R.wall("right", () => {
      // The boxing gloves need a shallow section of the cap behind them.
      k.box("oak",10.45,1.69,.003,2.22,.06,.006,{tint:hex("#745139"),lm:6,skip:"new"});
      for (let i=0;i<6;i++) {
        const x=9.55+i*.36, y=2.05-(i%2)*.07;
        gloves(k,x,y,[RED,hex("#8a2a22"),BLUE,RED,BLACK,hex("#8a2a22")][i]);
        // The knot catches the back of each cuff.
        for(const s of [-1,1]) k.tube("linen",[[x+s*.066,y-.16,.06],[x+s*.075,y-.18,.051],[x+s*.076,y-.22,.026]],.0038,6,{tint:STONE,lm:1});
      }
      k.box("oak", 10.45, 1.94, 0.012, 2.3, 0.15, 0.022, { tint: OAK, lm: 6, bevel: 0.004, skip: "n" }); shelf(k, 10.45, 2.42, 2.2, 0.34, OAK, { iron: BLACK }); towelRolls(k, 9.75, 2.42, 0.175, 3, STONE); towelRolls(k, 10.3, 2.42, 0.175, 3, BLUE); for (let i = 0; i < 4; i++) k.lathe("gloss", 10.75 + i * 0.17, 2.42, 0.13, [[0, 0], [0.06, 0], [0.062, 0.01], [0.062, 0.17], [0.05, 0.19], [0.055, 0.2], [0.055, 0.225], [0, 0.226]], 18, { tint: [RED, BLACK, STONE, BLUE][i], lm: 3 });
      const doors = k.pieces.length;
      lockers(k, 9.3, 0.12, 6, 3, 0.38, 0.4, { tint: BLUE, frame: DARK, d: 0.36, number: i => R.pic(.07,.04,plaque(String(i + 1),"#eaddc7","#16253a",{ border:null,worn:0,size:.77 }),1140) });
      // Brass locks and numbers are part of the lesson on both tiers.
      for(const p of k.pieces.slice(doors)) if (p.mat==="pic" || p.mat==="brass") p.o.pc=false;
    }); R.solids.push([9.55, 2.25, 10, 4.7]);
    yield; const coolerStart = k.pieces.length;
    yield; coldcase(k, 9.55, 5.75, -P / 2, 0.75, 1.9, { tint: BLACK, light: true, head: R.pic(0.69, 0.17, plaque("Cold drinks", "#192b42", "#f3ead8", { font: TALL, border: null, size: 0.66, worn: 0 }), 400) });
    yield; drinks(R,coolerStart); R.lamp([9.3, 1.5, 5.75], 1.6, [0.95, 0.97, 1]); R.lamp([9.3, 0.85, 5.75], 1.6, [0.95, 0.97, 1]); R.solids.push([9.2, 5.3, 10, 6.2]);
    yield; R.wall("front", () => { framed(k, 4.68, 2.16, 0.5, 0.9, R.pic(0.5, 0.9, week, 920), BLACK, { f: 0.02, mat: "lacquer" }); socket(k, 12.4 - 0.62, 1.25, "switch"); }); yield; bench(k, 3.0, 6.55, P, 1.7, OAK, {}); yield; bench(k, -3.4, 6.55, P, 1.9, OAK, {}); k.at(-3.9, 0.458, 6.55, 0.4, () => { k.box("linen", 0, 0, 0, 0.46, 0.24, 0.24, { tint: DARK, lm: 6, bevel: 0.06 }); }); R.solids.push([2.1, 6.3, 3.9, 6.95], [-4.4, 6.3, -2.4, 6.95]);
    yield; yield* corner(R); yield; yield* used(R); yield; yield* today(R);
    // Enamel tubs in the four original spots.
    yield; for (const [x,z,r] of [[-9.1,6.1,.32],[9.4,-6.35,.26],[-9.45,-6.3,.27],[-.1,-6.45,.24]]) pot(k,x,z,r,r*1.5,STONE,{mat:"lacquer"});
    yield; const plants = k.pieces.length;
    yield; within(k,IN,()=>{
      snake(k,-.1,.32,-6.45,.824,6,{tint:[.113,.202,.081]});
      snake(k,-9.45,.36,-6.3,.92,9,{tint:[.107,.194,.083]});
      fig(k,-9.1,.43,6.1,1.52,8,{leaf:.196,kind:"rubber"});
      fig(k,9.4,.35,-6.35,1.97,4,{leaf:.236,kind:"rubber",tint:[.1,.2,.068],bare:.215});
    });
    yield; for(const p of k.pieces.slice(plants)) if(p.mat==="leafy2" && p.o.pc) p.o.pc=false;
    yield; R.solids.push([9.05, -6.75, 9.8, -6.0], [-9.8, -6.7, -9.1, -5.95], [-0.4, -6.75, 0.2, -6.15]);
    yield; fan(R, 0.6, 4.4, { drop: 0.9, blades: BLACK }); yield; fan(R, 5.6, 0.6, { drop: 0.9, blades: BLACK });
    // Narrow steel straps for the three stems under clear glass.
    yield; for(const [x,z] of [[-1.5,-4],[6.5,4.1],[-7.5,5.3]]) k.box("steel",x,4.6,z,1,.029,.13,{tint:BLACK,lm:3,skip:"t"});
    yield; for (const [x, z, q, big] of [[-6.62, -4.0, 20, 1.6], [-1.5, -4.0, 20, 1.6], [-2.9, 0.15, 34], [-0.8, 1.6, 34], [-6.5, 2.2, 24], [1.3, -2.4, 30], [4.0, -3.6, 24], [7.2, -2.2, 26], [4.1, 1.5, 24], [6.4, 4.1, 22], [-7.4, 5.3, 16]])
      milkPendant(R,x,big ? 3.56 : 3.34+((x*7)%.13),z,big ? 1.2 : 1.055,q*1.35);
  },
};
/** Pressed tin between steel beams. The old glass lets the shadows of leaves through. */
function* roof(R: RoomSet): Generator<void, void> {
  const { k, w, d, h } = R, n = Math.round(w), q = rng(29), pale = [2, 8, 12, 16], beams = [-8.6, -5.15, -1.95, 1.55, 4.9, 8.45], rails = [-5.7, -2.75, -0.05, 2.9, 5.6], H = { tint: [0.3, 0.3, 0.3] as RGB, lm: 0.05 };
  yield; [-0.5, ...pale, w + 0.5].slice(0, -1).forEach((_, i, A) => { const a = i ? pale[i - 1] + 1 : -0.5, b = i < A.length - 1 ? pale[i] : w + 0.5; k.rect("hood", [a - w / 2, h + 0.12, -d / 2 - 0.5], [b - a, 0, 0], [0, 0, d + 1], H); });
  // Frames, then the patches of shade on the glass.
  yield; for (const [n, i] of pale.entries()) { const x0 = i - w / 2, tree: [number, number] = [[-7.4, 3.4], [-7.4, 0.6], [2.4, 7.5], [-2.4, 1.4]][n] as [number, number], long = tree[1] - tree[0], holes: [number, number][][] = [], put: [number, number, number][] = [];
    for (let z = -d / 2; z < d / 2; z += 0.7) k.rect("hood", [x0, h + 0.14, z + 0.06], [1, 0, 0], [0, 0, -0.06], H); for (const u of [0.31, 0.64]) k.rect("hood", [x0 + u, h + 0.141, d / 2], [0.05, 0, 0], [0, 0, -d], H);
    for (let m = 0; m < 700 * Math.max(1, long / 5.1); m++) { const e = m < 60 ? 0.12 + q() * 0.2 : m < 200 ? 0.05 + q() * 0.08 : 0.02 + q() * 0.035, cx = e * 0.8 + q() * (1 - e * 1.6), cz = e + 0.02 + q() * (long - 2 * e - 0.04); if (put.some(([a, b, c]) => Math.hypot(a - cx, b - cz) < c + e + 0.008) || (m >= 200 && put.length > 60 * Math.max(1, long / 4.6))) continue; put.push([cx, cz, e]);
      const c = e > 0.1 ? 16 : e > 0.05 ? 9 : 6, t0 = q() * 6, sx = 0.75 + q() * 0.25; holes.push(Array.from({ length: c }, (_, j): [number, number] => { const a = -(j / c) * 6.283 + t0, l = e * (j % 2 ? 0.5 + 0.35 * q() : 0.8 + 0.2 * q()); return [Math.max(0.002, Math.min(0.998, cx + Math.cos(a) * l * sx)), cz + Math.sin(a) * l]; })); }
    k.poly("hood", [x0, h + 0.16, tree[1]], [1, 0, 0], [0, 0, -1], [[-0.06, 0], [1.06, 0], [1.06, long], [-0.06, long]], holes, H); }
  yield; const skin = (e: number): Draw => (g, a, b) => { const r = rng(61 + e), G = g.createLinearGradient(0, 0, a, 0); for (let i = 0; i <= 16; i++) G.addColorStop(i / 16, i % 2 ? "#f4f7f5" : "#d3dad8"); g.fillStyle = G; g.fillRect(0, 0, a, b); const Z = (z: number) => ((d / 2 - z) / d) * b;
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${84 + r() * 40},${78 + r() * 26},${40 + r() * 20},${0.01 + r() * 0.045})`; g.beginPath(); g.ellipse(r() * a, r() * b, a * (0.02 + r() * 0.12), b * (0.004 + r() * 0.05), 0, 0, 7); g.fill(); }
    for (const z of rails) { const y = Z(z), q2 = g.createLinearGradient(0, y - a * 0.5, 0, y + a * 0.35); q2.addColorStop(0, "rgba(70,60,34,0)"); q2.addColorStop(0.55, "rgba(74,70,56,.42)"); q2.addColorStop(1, "rgba(70,60,34,0)"); g.fillStyle = q2; g.fillRect(0, y - a * 0.5, a, a * 0.85); }
    for (let i = 0; i < 42; i++) { const y = Z(rails[i % 5]) + (r() - 0.4) * a * (i % 3 ? 0.5 : 3), s = a * (0.03 + r() * 0.055); g.save(); g.translate(r() * a, y); g.rotate(r() * 6.3); g.fillStyle = `rgba(${40 + r() * 40},${34 + r() * 26},14,${0.45 + r() * 0.45})`; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * 0.75, s, 0); g.quadraticCurveTo(0, s * 0.75, -s, 0); g.fill(); g.restore(); } g.fillStyle = "rgba(60,58,52,.55)"; for (const u of [0, 0.975]) g.fillRect(a * u, 0, a * 0.025, b); g.fillStyle = "rgba(90,96,98,.34)"; for (let z = -d / 2; z < d / 2; z += 2.1) g.fillRect(0, Z(z + 0.06), a, a * 0.05); };
  yield; const sky = [0, 1].map((e) => R.pic(1, d, skin(e), 110));
  yield; for (let i = 0; i < n; i++) { const x = -w / 2 + i; if (pale.includes(i)) { const m = pale.indexOf(i), t = [0.44, 0.52, 0.42, 0.5][m]; k.rect("pic-lit", m % 2 ? [x + 1, h + 0.03, d / 2] : [x, h + 0.03, -d / 2], [m % 2 ? -1 : 1, 0, 0], [0, 0, m % 2 ? -d : d], { pic: sky[m % 2], tint: [t * 0.96, t, t * 1.02], lm: 0.5, noCast: true }); continue; }
    k.rect("pressedTin",[x,h,-d/2],[1,0,0],[0,0,d],{ tint:hex("#dbccba"), lm:6, off:[i,0], noCast:true });
  }
  // Close the shallow reveals between tin and glass.
  yield; for(const i of pale) {
    const x=i-w/2;
    for(const s of [-1,1]) {
      k.rect("steel",[x+(s>0?0:1),h,s*d/2],[0,0,-s*d],[0,.03,0],{tint:BLACK,lm:3,noCast:true});
      k.rect("steel",[x+(s>0?0:1),h,-s*d/2],[s,0,0],[0,.03,0],{tint:BLACK,lm:3,noCast:true});
    }
  }
  yield; for (const i of pale) for (const z of [-5.2, -3.4, -1.5, 0.4, 2.3, 4.2, 5.9]) R.lamp([-w / 2 + i + 0.5, h - 0.05, z], 6, [0.95, 0.97, 1], 0.4);
  yield; for (const x of beams) { for (const [y, a, b] of [[h - 0.02, 0.15, 0.02], [h - 0.28, 0.15, 0.02], [h - 0.26, 0.02, 0.24]]) k.box("steel", x, y, 0, a, b, d - 0.01, { tint: BLACK, lm: 5, skip: y===h-.02?"tns":"ns" }); for (const z of rails) k.box("steel", x, h - 0.1, z, 0.2, 0.012, 0.16, { tint: BLACK, lm: 1, skip: "", pc: true }); } for (const z of rails) k.box("steel", 0, h - 0.085, z, w - 0.01, 0.085, 0.06, { tint: hex("#39383a"), lm: 4, skip: "tew", rot: true });
}
/** Squares of rubber laid by hand, dust in the joints. */
function* squares(R: RoomSet): Generator<void, void> {
  const k = R.k, q = rng(41), D: RGB = [.056, .064, .074]; for (const [x0, z0, x1, z1] of [[-9.97, -6.97, 9.97, -3.45], [0.45, -3.45, 9.97, 2.95]]) k.rect("rubber", [x0, 0.0022, z1], [x1 - x0, 0, 0], [0, 0, -(z1 - z0)], { lm: 7, noCast: true, tint: D });
  yield; for (const [left, right, back, front, rows] of [[-9.97,.45,-6.97,-3.45,4],[.45,9.97,-6.97,2.95,10]]) {
    const wide = (right-left)/10, deep = (front-back)/rows;
    for (let j=0;j<rows;j++) for(let i=0;i<10;i++) {
      const t = q()<.11 ? .77 : .917 + q()*.236;
      k.rect("caucho",[left+i*wide+.005,.0045,back+(j+1)*deep-.005],[wide-.01,0,0],[0,0,.01-deep],
        { lm:15, noCast:true, off:[Math.floor(q()*9)*.37,q()], tint:[.83*t,.955*t,1.116*t] });
    }
  }
}
/** Marks on the canvas from corner to corner and tape over the tear. */
const canvas = (seal: Draw): Draw => (g, w, h) => {
  const q = rng(23); g.fillStyle = "#b5b6b5"; g.fillRect(0, 0, w, h); const c = document.createElement("canvas"); c.width = c.height = Math.round(w * 0.46); seal(c.getContext("2d")!, c.width, c.height); g.globalAlpha = 0.23; g.drawImage(c, w * 0.27, h * 0.27); g.globalAlpha = 1;
  for (let i = 0; i < 240; i++) { const a = q() * 6.28, r = Math.sqrt(q()) * w * 0.42, x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r, s = w * (0.02 + q() * 0.09), G = g.createRadialGradient(x, y, 0, x, y, s); G.addColorStop(0, `rgba(96,92,80,${0.03 + q() * 0.07})`); G.addColorStop(1, "rgba(96,92,80,0)"); g.fillStyle = G; g.fillRect(x - s, y - s, 2 * s, 2 * s); }
  for (let i = 0; i < 150; i++) { g.strokeStyle = `rgba(40,42,44,${0.10 + q() * 0.22})`; g.lineWidth = w * (0.001 + q() * 0.004); const x = w * (0.08 + q() * 0.84), y = h * (0.08 + q() * 0.84), a = q() * 6.28, l = w * (0.01 + q() * 0.05); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.4, x + Math.cos(a + 0.5) * l, y + Math.sin(a + 0.5) * l); g.stroke(); }
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(120,52,40,${0.12 + q() * 0.2})`; g.beginPath(); g.ellipse(w * (0.15 + q() * 0.7), h * (0.15 + q() * 0.7), w * (0.002 + q() * 0.005), w * (0.002 + q() * 0.004), q() * 3, 0, 7); g.fill(); }
  g.save(); g.translate(w * 0.73, h * 0.79); g.rotate(0.5); g.fillStyle = "#aeb0aa"; g.fillRect(-w * 0.07, -w * 0.011, w * 0.14, w * 0.022); g.fillRect(-w * 0.05, w * 0.010, w * 0.11, w * 0.02); g.restore(); g.strokeStyle = "rgba(60,60,56,.25)"; g.lineWidth = w * 0.004; g.strokeRect(w * 0.004, h * 0.004, w * 0.992, h * 0.992);
};
/** Chalk by the bar, scuffs on the boards, tape on the wood. */
function* worn(R: RoomSet): Generator<void, void> {
  const k = R.k, q = rng(17), D = { tint: [0.03, 0.03, 0.032] as RGB, lm: 1, noCast: true }; for (let i = 0; i < 16; i++) { const x = Math.floor(q() * 18) - 9, z = Math.floor(q() * 3) - 6, s = 0.02 + q() * 0.05; k.poly("rubber", [x + 0.46, 0.0074, z + 0.02], [1, 0, 0], [0, 0, -1], [[-s, 0], [0, -s * 0.8], [s * 0.7, 0], [0.2 * s, s]], [], { ...D, tint: [0.12, 0.12, 0.12] }); }
  yield; for (let i = 0; i < 10; i++) { const a = q() * 6.28, d = q() * 0.55, s = 0.05 + q() * 0.1; k.poly("plaster", [6.2 + Math.cos(a) * d, 0.0258 + i * .00012, -4.95 + Math.sin(a) * d * 0.8], [1, 0, 0], [0, 0, -1], Array.from({ length: 9 }, (_, j): [number, number] => { const t = (j / 9) * 6.28, r = s * (0.6 + 0.4 * Math.sin(j * 2.3 + i)); return [Math.cos(t) * r, Math.sin(t) * r * 0.6]; }), [], { tint: [0.55, 0.56, 0.56], lm: 2, noCast: true }); }
  yield; const scuff = (kk: RoomSet["k"], a: number, b: number, n: number, holes: [number, number][]) => { for (let i = 0; i < n; i++) { const x = a + q() * (b - a), y = 0.2 + q() * q() * 0.9, l = 0.05 + q() * 0.28, g = (q() - 0.5) * 0.7; if (holes.some(([u, v]) => x > u - 0.3 && x < v + 0.3 && (y > 0.75 || u === 8.8 || u === 17))) continue; kk.poly("painted", [x, y, 0.0014 + (i % 4) * 0.004], [Math.cos(g), Math.sin(g), 0], [-Math.sin(g), Math.cos(g), 0], [[0, 0], [l * 0.6, -0.004 - q() * 0.006], [l, 0.001], [l * 0.5, 0.006]], [], { tint: q() > 0.4 ? hex("#142841") : hex("#566a7b"), lm: 1, noCast: true }); } };
  yield; R.wall("back", () => scuff(k, 0.3, 19.7, 46, [[0.7, 4.8], [5.2, 9.3], [17, 18.2]])); R.wall("right", () => scuff(k, 0.3, 9, 14, [])); R.wall("front", () => scuff(k, 0.3, 19.7, 40, [[1.3, 4.3], [5.1, 8.1], [8.8, 11.2], [11.9, 14.9], [15.7, 18.7]]));
  yield; for (const [x, z, a, l] of [[-4.6, 4.9, 0.0, 1.6], [-7.0, 5.1, 0.03, 1.2], [1.6, 5.0, 1.55, 0.9]]) k.at(x, 0.003, z, a, () => k.rect("lacquer", [-l / 2, 0, 0.024], [l, 0, 0], [0, 0, -0.048], { tint: hex("#c9402f"), lm: 2, noCast: true }));
}
/** Stool, bucket and sponge in the blue corner. A bell and the clock for the rounds. */
function* corner(R: RoomSet): Generator<void, void> {
  const k = R.k; k.at(0.42, 0, 2.62, 0.4, () => { for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; rod(k, "steel", [[Math.cos(a) * 0.13, 0.46, Math.sin(a) * 0.13], [Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2]], 0.011, { tint: [0.55, 0.55, 0.54], lm: 1 }); } k.lathe("leather", 0, 0.45, 0, [[0.15, 0], [0.165, 0.02], [0.15, 0.05], [0, 0.055]], 24, { tint: RED, lm: 5 }); for (const a of [0.3, 1.2]) k.box("lacquer", Math.cos(a) * 0.05, 0.505, Math.sin(a) * 0.05, 0.12, 0.002, 0.021, { tint: [0.6, 0.6, 0.58], lm: 1, skip: "b", noCast: true, rot: true }); });
  yield; k.at(0.38, 0, 2.12, 0, () => { k.lathe("lacquer", 0, 0, 0, [[0, 0.004], [0.1, 0], [0.105, 0.01], [0.13, 0.24], [0.138, 0.245], [0.134, 0.25], [0.125, 0.24], [0.1, 0.03], [0, 0.03]], 24, { tint: hex("#e6e2d6"), lm: 5 }); k.lathe("gloss", 0, 0.16, 0, [[0.115, 0], [0, 0.001]], 20, { tint: [0.35, 0.42, 0.44], lm: 2 }); soft(k, "wool", 0.03, 0.15, 0.02, 0.11, 0.05, 0.08, { tint: hex("#d9b64a"), lm: 2, e: 0.5, seg: 12, rows: 5 }); rod(k, "steel", [[-0.134, 0.23, 0], [-0.12, 0.1, 0.09], [0, 0.06, 0.14], [0.12, 0.1, 0.09], [0.134, 0.23, 0]], 0.004, { tint: [0.6, 0.6, 0.6], lm: 1 }); }); R.solids.push([0.2, 1.9, 0.68, 2.85]);
  // The clock and bell sit clear of the bag frame.
  yield; R.wall("back", () => { k.box("lacquer", 14.84, 2.7, 0.03, 0.92, 0.42, 0.06, { tint: BLACK, lm: 5, bevel: 0.01, skip: "n" }); k.rect("pic-lit", [14.42, 2.74, 0.0608], [0.84, 0, 0], [0, 0.34, 0], { pic: R.pic(0.84, 0.34, (g, w, h) => { g.fillStyle = "#0b0a0a"; g.fillRect(0, 0, w, h); g.fillStyle = "#ff4a2e"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `${h * 0.86}px ${TALL}`; g.fillText("3 · 2:47", w / 2, h * 0.54, w * 0.92); }, 420), tint: [1.3, 1.3, 1.3], lm: 0.4, noCast: true }); k.box("oak", 14.84, 2.18, 0.012, 0.34, 0.34, 0.024, { tint: hex("#6f4a30"), lm: 3, bevel: 0.006, skip: "n" }); k.at(14.84, 2.36, 0.03, 0, () => { k.grid("brass", [[0.115, 0.0], [0.112, 0.02], [0.085, 0.042], [0.03, 0.052], [0.002, 0.053]].map(([a, z]) => Array.from({ length: 25 }, (_, i): V3 => [Math.cos((i / 24) * 6.2832) * a, Math.sin((i / 24) * 6.2832) * a, z])), { tint: [0.75, 0.56, 0.3], lm: 4 }); k.lathe("steel", 0, -0.008, 0.055, [[0, 0], [0.014, 0.0], [0.014, 0.016], [0, 0.016]], 10, { tint: BLACK, lm: 1 }); }); k.tube("linen", [[14.84, 2.26, 0.053], [14.84, 1.95, 0.05]], 0.004, 5, { tint: SAND, lm: 1 }); });
}
/** Jump ropes, a truck tire, medicine balls and the little speed bag. */
function* used(R: RoomSet): Generator<void, void> {
  const k = R.k, U: RGB = [0.045, 0.045, 0.047];
  yield; trainingTire(R);
  yield; R.wall("right", () => { for (const [i, x] of [1.0, 1.28, 1.56, 1.84].entries()) { k.tube("steel", [[x, 2.0, 0.002], [x, 1.99, 0.05], [x, 2.02, 0.06]], 0.005, 6, { tint: U, lm: 1 }); const t = [RED, U, hex("#d9b64a"), BLUE][i], y = 1.98; for (let j = 0; j < 3; j++) rod(k, "rubber", [[x - 0.004, y, 0.03 + j * 0.01], [x - 0.075 - j * 0.014, y - 0.32, 0.03 + j * 0.008], [x, y - 0.68 - j * 0.03 - (i % 2) * 0.06, 0.03 + j * 0.008], [x + 0.075 + j * 0.014, y - 0.32, 0.03 + j * 0.008], [x + 0.004, y, 0.03 + j * 0.01]], 0.0042, { tint: t, lm: 1, pc: j === 1, steps: 6, seg: 5 }); for (const q of [-1, 1]) k.tube("lacquer", [[x + q * 0.03, y - 0.05, 0.062], [x + q * 0.035, y - 0.19, 0.064]], 0.013, 8, { tint: i % 2 ? hex("#c79a6a") : U, lm: 1 }); } });
  // Medicine balls, then the speed bag under its board.
  yield; R.wall("front", () => { extinguisher(R, 15.3); exitSign(R, 10, 3.0); evacuation(R, 15.3, 2.102); wallFan(k, 4.68, 3.1, { tint: U, r: 0.26 }); }); R.wall("back", () => { wallFan(k, 10.0, 2.945, { tint: U, r: 0.26 }); }); yield; camera(k, 9.3, R.h - 0.02, 6.4);
  yield; k.at(9.62, 0, 1.45, -P / 2, () => { for (const s of [-1, 1]) for (const z of [-0.14, 0.14]) k.box("steel", s * 0.5, 0, z, 0.035, 0.95, 0.035, { tint: U, lm: 2 }); for (const y of [0.16, 0.52, 0.88]) for (const z of [-0.14, 0.14]) k.box("steel", 0, y, z, 1.0, 0.03, 0.03, { tint: U, lm: 2, skip: "ew" }); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { if (j === 2 && i === 1) continue; const r = 0.135 - j * 0.008; soft(k, "leather", -0.32 + i * 0.32, 0.165 + j * 0.36, 0, r * 2, r * 2, r * 2, { tint: [hex("#7a4326"), hex("#8f5a34"), U, hex("#6b3a22"), RED, hex("#8f5a34"), hex("#7a4326"), U, BLUE][j * 3 + i], lm: 5, e: 1, seg: 14, rows: 9 }); } }); R.solids.push([9.38, 0.9, 9.95, 2.0]);
  yield; k.at(2.35, 0, 3.35, 0, () => { k.tube("steel", [[0, 0.03, 0], [0, 2.05, 0]], 0.035, 14, { tint: U, lm: 3 }); k.box("steel", 0, 0, 0, 0.7, 0.03, 0.7, { tint: U, lm: 4, bevel: 0.004 }); bolts(k, [[-0.28, 0.03, -0.28], [0.28, 0.03, -0.28], [-0.28, 0.03, 0.28], [0.28, 0.03, 0.28]], 0.012); k.tube("steel", [[0, 1.90, 0], [0, 1.90, 0.42]], 0.028, 12, { tint: U, lm: 2 }); k.tube("steel", [[0, 1.55, 0.03], [0, 1.88, 0.34]], 0.016, 8, { tint: U, lm: 1 }); k.lathe("oak", 0, 1.80, 0.46, [[0, 0], [0.3, 0], [0.305, 0.02], [0.3, 0.045], [0, 0.045]], 40, { tint: hex("#b98a55"), lm: 5 }); k.tube("steel", [[0, 1.76, 0.46], [0, 1.80, 0.46]], 0.014, 12, { tint: [0.6, 0.6, 0.6], lm: 1 });
    // A teardrop of leather at eye level.
    k.lathe("leather", 0, 1.425, 0.46, [[0.001, 0], [0.022, 0.003], [0.044, 0.014], [0.062, 0.034], [0.074, 0.062], [0.08, 0.095], [0.078, 0.128], [0.068, 0.165], [0.05, 0.205], [0.032, 0.243], [0.02, 0.275], [0.013, 0.305], [0.011, 0.335]], 32, { tint: RED, lm: 6 }); }); R.solids.push([2.0, 3.0, 2.7, 4.05]); R.tall.push([2.0, 3.0, 2.7, 4.12, 2.1]);
  // Locker notice, sign-in sheet, gym bags and chalk.
  yield; R.wall("back", () => { k.rect("pic", [18.55, 1.5, 0.006], [0.62, 0, 0], [0, 0.86, 0], { pic: R.pic(0.62, 0.86, rules, 720), lm: 7, noCast: true }); for (const [x, y] of [[18.6, 2.31], [19.12, 2.3], [18.6, 1.55], [19.12, 1.54]]) k.box("lacquer", x, y, 0.007, 0.07, 0.03, 0.001, { tint: hex("#d9d3c0"), lm: 1, skip: "n", noCast: true }); }); yield; clipboard(R, 5.894, 1.08, 4.405, P - 0.115, { title: "Check-ins" }); yield; handCard(R, 7.264, 1.08, 4.495, "Locks $5", { w: 0.15, h: 0.09, rot:.08 });
  yield; k.at(3.45, 0.458, 6.55, 0.2, () => { k.box("linen", 0, 0, 0, 0.5, 0.22, 0.25, { tint: U, lm: 5, bevel: 0.06 }); for (const s of [-1, 1]) k.tube("linen", [[-0.12, 0.2, s * 0.08], [-0.1, 0.3, s * 0.05], [0.1, 0.3, s * 0.05], [0.12, 0.2, s * 0.08]], 0.009, 6, { tint: RED, lm: 1 }); }); for (const [x, z, t] of [[2.6, 6.5, BLUE], [-2.75, 6.5, RED], [-0.5, 3.35, [0.75, 0.76, 0.78]]] as [number, number, RGB][]) k.lathe("gloss", x, x > -0.6 && x < 0 ? 0 : 0.458, z, [[0, 0], [0.034, 0], [0.036, 0.01], [0.036, 0.17], [0.022, 0.2], [0.022, 0.225], [0, 0.226]], 16, { tint: t, lm: 2 }); yield; soft(k, "wool", -3.05, 0.458, 6.5, 0.36, 0.03, 0.3, { tint: STONE, lm: 4, e: 0.5, seg: 14, rows: 4 }); yield; bin(R, 4.35, 6.62, P, "swing");
  yield; k.at(5.55, 0, -5.55, 0, () => { k.lathe("lacquer", 0, 0, 0, [[0, 0], [0.13, 0], [0.15, 0.32], [0.155, 0.33], [0.145, 0.32], [0.125, 0.05], [0, 0.05]], 22, { tint: hex("#d9d4c6"), lm: 5 }); soft(k, "plaster", 0, 0.24, 0, 0.27, 0.07, 0.27, { tint: [1, 1, 1], lm: 3, e: 1, seg: 14, rows: 5 }); }); R.solids.push([5.38, -5.72, 5.72, -5.38]);
}
/** Birch plywood. The layers show at the edges of the jump boxes. */
const plywood = (a: number, b: number, grip: boolean): Draw => (g, w, h) => {
  const q = rng(Math.round(a * 100 + b * 7)), s = w / a; g.fillStyle = "#cda671"; g.fillRect(0, 0, w, h); const cy = h * (0.35 + q() * 0.3); for (let i = 0; i < 46; i++) { const d = (i / 46) ** 1.15 * h * 0.8, o = (q() - 0.5) * 8; for (const e of [-1, 1]) { g.strokeStyle = `rgba(${116 + q() * 30},${74 + q() * 20},${34 + q() * 14},${0.12 + q() * 0.24})`; g.lineWidth = s * (0.001 + q() * 0.0035); g.beginPath(); for (let x = -10; x <= w + 10; x += w / 24) { const u = x / w - 0.46; g.lineTo(x, cy + e * (d + h * 0.16 * u * u * (1 + i * 0.05)) + o + Math.sin(u * 9 + i * 0.13) * h * 0.012); } g.stroke(); } }
  for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(80,48,22,${0.05 + q() * 0.12})`; g.fillRect(q() * w, q() * h, s * (0.004 + q() * 0.02), Math.max(1, s * 0.0008)); } for (let i = 0; i < 34; i++) { g.strokeStyle = i % 3 ? `rgba(24,22,22,${0.06 + q() * 0.22})` : "rgba(255,252,244,.3)"; g.lineWidth = s * (0.002 + q() * 0.008); const x = q() * w, y = h * (1 - q() * q()), t = q() * 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t) * s * 0.06, y + Math.sin(t) * s * 0.02); g.stroke(); }
  const e = s * 0.018; for (const [x, y, ww, hh] of [[0, 0, e, h], [w - e, 0, e, h]]) { for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? "#8a6238" : "#d8b684"; g.fillRect(x + (i * ww) / 7, y, ww / 7 + 0.5, hh); } } for (const x of [e * 0.5, w - e * 0.5]) for (let i = 0; i < 4; i++) { g.fillStyle = "#4a443c"; g.beginPath(); g.arc(x, h * (0.12 + i * 0.253), s * 0.0042, 0, 7); g.fill(); }
  if (!grip) return; g.fillStyle = "#1a120b"; g.beginPath(); g.roundRect(w / 2 - s * 0.065, h * 0.3 - s * 0.02, s * 0.13, s * 0.04, s * 0.02); g.fill(); g.strokeStyle = "#e3c596"; g.lineWidth = s * 0.004; g.beginPath(); g.arc(w / 2, h * 0.3 + s * 0.012, s * 0.052, 0.5, 2.64); g.stroke(); g.fillStyle = "rgba(24,26,28,.78)"; g.font = `${s * 0.12}px ${TALL}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(Math.round(b / .0254) + " in", w * 0.5, h * 0.68);
};
/** Hand wraps and spare gloves, boxes, a phone and the weights still to put away. */
function* today(R: RoomSet): Generator<void, void> {
  const k = R.k, q = rng(77), T = 0.42, zf = 0.9 + 1.68, W = [RED, [0.05, 0.05, 0.055] as RGB, hex("#e8e0cc"), hex("#d9b64a"), RED];
  // The wraps are drying over the ropes.
  yield; W.forEach((t, i) => { const x = -3.05 + i * 0.27 + q() * 0.08, y = T + 0.4 + 0.84 - 0.02, a = 0.28 + q() * 0.42, b = 0.2 + q() * 0.4, e = (q() - 0.5) * 0.06; k.grid("linen", [[y - a, 0.03], [y - a * 0.5, 0.026], [y - 0.01, 0.022], [y + 0.02, 0.004], [y - 0.01, -0.022], [y - b * 0.6, -0.026], [y - b, -0.022]].map(([u, v], j) => [-0.026, 0.026].map((c): V3 => [x + c + e * Math.abs(j - 3) * 0.3, u, zf + v])), { tint: t, lm: 5 }); k.grid("linen", [[y - b, -0.0225], [y - b * 0.6, -0.0265], [y - 0.01, -0.0225], [y + 0.0195, 0.0035], [y - 0.01, 0.0215], [y - a * 0.5, 0.0255], [y - a, 0.0295]].map(([u, v], j) => [-0.026, 0.026].map((c): V3 => [x + c + e * Math.abs(3 - j) * 0.3, u, zf + v])), { tint: mul(t, 0.85), lm: 3, noCast: true }); });
  // Keep space for the two boxers on the apron.
  yield; R.solids.push([-3.4, 2.7, -1.75, 3.4]);
  yield; for (const [x, z, a] of [[-1.62, 3.02, 0.5], [-1.47, 3.1, 0.15]] as [number, number, number][]) k.at(x, 0, z, a, () => { soft(k, "leather", 0, 0.016, 0.035, 0.092, 0.085, 0.25, { tint: [0.055, 0.055, 0.06], lm: 7, e: 0.8, ev: 0.7, seg: 18, rows: 8 }); soft(k, "leather", 0, 0.03, -0.045, 0.082, 0.19, 0.115, { tint: [0.055, 0.055, 0.06], lm: 7, e: 0.7, ev: 0.3, seg: 16, rows: 7 }); k.box("rubber", 0, 0.0, 0.03, 0.08, 0.018, 0.235, { tint: [0.4, 0.38, 0.34], lm: 3, bevel: 0.008, skip: "b" });
    // Tongue and laces, caught at the edges of the leather.
    k.box("leather",0,.079,.014,.038,.119,.012,{tint:DARK,lm:3,bevel:.003});
    for (let i=0;i<5;i++){
      const y=.094+i*.02, s=i%2?-1:1;
      k.tube("linen",[[-.025*s,y,.005],[0,y+.004,.023],[.025*s,y+.008,.005]],.0029,5,{tint:STONE,lm:2,noCast:true});
    }
    soft(k,"rubber",0,.215,-.045,.056,.006,.071,{tint:BLACK,lm:3,e:.8,seg:10,rows:4}); });
  // Gloves tied to the red corner post.
  yield; for (const [s, dy] of [[-1, 0], [1, -0.07]]) { soft(k, "leather", -1.85 - 1.68 + s * 0.1, T + 1.0 + dy, zf + 0.09, 0.15, 0.26, 0.15, { tint: hex("#8f2a20"), lm: 5, e: 0.7, seg: 16, rows: 9 }); soft(k, "leather", -1.85 - 1.68 + s * 0.1 + s * 0.055, T + 1.13 + dy, zf + 0.12, 0.06, 0.12, 0.07, { tint: hex("#7a241b"), lm: 3, e: 0.8, seg: 10, rows: 6 }); k.lathe("leather", -1.85 - 1.68 + s * 0.1, T + 1.24 + dy, zf + 0.09, [[0.052, 0], [0.05, 0.075], [0.044, 0.078]], 14, { tint: hex("#e6dcc6"), lm: 2 }); k.tube("linen", [[-1.85 - 1.68 + s * 0.1, T + 1.3 + dy, zf + 0.09], [-1.85 - 1.68 + s * 0.05, T + 1.42, zf + 0.05], [-1.85 - 1.68, T + 1.44, zf]], 0.004, 5, { tint: hex("#e6dcc6"), lm: 1 }); }
  // A towel, a bottle and a phone on the step box.
  yield; const ply = hex("#b98f5a"), plyPic = new Map<string, ReturnType<RoomSet["pic"]>>(), sheet = (a: number, b: number, grip: boolean) => { const id = [a, b, grip].join(); let p = plyPic.get(id); if (!p) { p = R.pic(a, b, plywood(a, b, grip), 330); plyPic.set(id, p); } return p; }, box3 = (x: number, y: number, z: number, r: number, a: number, h: number, b: number) => k.at(x, y, z, r, () => { const w = { lm: 9, bevel: 0 }; k.box("oak", 0, 0.001, 0, a - 0.002, h - 0.002, b - 0.002, { tint: mul(ply, 0.5), lm: 2, skip: "nsewtb".replace("b", y ? "b" : "") }); for (const s of [1, -1]) { k.rect("pic", [-s * a / 2, 0, s * b / 2], [s * a, 0, 0], [0, h, 0], { ...w, pic: sheet(a, h, true) }); k.rect("pic", [s * a / 2, 0, s * b / 2], [0, 0, -s * b], [0, h, 0], { ...w, pic: sheet(b, h, false) }); } k.rect("pic", [-a / 2, h, b / 2], [a, 0, 0], [0, 0, -b], { ...w, pic: sheet(a, b, false) }); });
  yield; box3(3.95, 0, 1.55, 0.32, 0.76, 0.51, 0.61); box3(4.62, 0, 0.72, -0.5, 0.61, 0.38, 0.5); R.solids.push([3.45, 1.1, 4.45, 2.0], [4.25, 0.38, 5.0, 1.08]);
  yield; k.at(3.95, 0.511, 1.55, 0.6, () => { soft(k, "wool", -0.1, 0, 0.05, 0.34, 0.05, 0.26, { tint: hex("#d8cfba"), lm: 4, e: 0.4, seg: 16, rows: 5 }); k.box("wool", 0.02, 0.03, 0.14, 0.2, 0.022, 0.16, { tint: hex("#cfc5ae"), lm: 3, bevel: 0.01 }); k.lathe("gloss", 0.24, 0, -0.08, [[0, 0], [0.036, 0], [0.038, 0.01], [0.038, 0.15], [0.03, 0.18], [0.016, 0.2], [0.016, 0.225], [0, 0.226]], 16, { tint: hex("#344e63"), lm: 3 }); k.box("gloss", 0.12, 0, -0.16, 0.074, 0.009, 0.15, { tint: [0.03, 0.03, 0.035], lm: 2, bevel: 0.003 }); });
  // Weights, cones and a jump rope by the bench.
  yield; k.at(5.55, 0, -0.55, 0.9, () => dumbbell(k, 0, 0.0045, 0, 0.062)); k.at(5.95, 0, -0.42, 1.35, () => dumbbell(k, 0, 0.0045, 0, 0.062)); yield; kettlebell(k, 3.35, -0.35, 0.115, hex("#8f2a20"), 0.7); k.lathe("rubber", 5.35, 0.0045, -4.2, [[0, 0], [0.222, 0], [0.225, 0.008], [0.225, 0.045], [0.21, 0.052], [0.12, 0.04], [0.06, 0.05], [0.026, 0.05], [0.026, 0.02]], 34, { tint: BLACK, lm: 7 });
  yield; for (const [x, z, t] of [[2.35, 0.9, 1], [2.75, -0.7, 0.7]] as [number, number, number][]) k.lathe("lacquer", x, 0.0045, z, [[0.13, 0], [0.13, 0.006], [0.085, 0.012], [0.02, 0.21], [0.012, 0.212], [0.06, 0.012]], 18, { tint: mul(hex("#d9662f"), t), lm: 4 });
  // Lay the cord in a loose loop, with both ends tucked into the handles.
  yield; const cord = Array.from({length:34},(_,i):V3=>{
    const a=.43+i/33*(2*P-1.01), r=.365+.024*Math.cos(3*a+.76);
    return [5.82+Math.cos(a)*r,i===0||i===33?.018:.0095,2.364+.736*Math.sin(a)*r];
  });
  yield; k.tube("rubber",cord,.005,6,{tint:DARK,lm:1});
  yield; for (const [i,a] of [[0,.21],[33,-.57]]) {
    const [x,y,z]=cord[i];
    k.tube("lacquer",[[x,y,z],[x+.15*Math.cos(a),y,z+.15*Math.sin(a)]],.0135,8,{tint:hex("#bb874b"),lm:2});
    for(const t of [0,.14]) k.tube("brass",[t,t+.01].map((u):V3=>[x+u*Math.cos(a),y,z+u*Math.sin(a)]),.0139,8,{tint:SAND,lm:1});
  }
  // White footprints leading away from the bar.
  yield; const dust = (x: number, y: number, z: number, s: number, a: number) => k.poly("plaster", [x, y, z], [Math.cos(a), 0, Math.sin(a)], [Math.sin(a), 0, -Math.cos(a)], Array.from({ length: 10 }, (_, j): [number, number] => { const t = (j / 10) * 6.28, r = s * (0.55 + 0.45 * Math.sin(j * 2.1 + x * 9)); return [Math.cos(t) * r, Math.sin(t) * r * 0.55]; }), [], { tint: [0.46, 0.46, 0.45], lm: 2, noCast: true });
  yield; for (let i = 0; i < 9; i++) dust(5.75 - i * 0.24 + (i % 2) * 0.1, 0.0082 + i * 0.00012, -5.0 + i * 0.27 + (i % 2) * 0.17, 0.075 - i * 0.0055, 2.4); for (let i = 0; i < 5; i++) dust(5.3 + q() * 0.6, 0.0084 + i * 0.0002, -5.5 + q() * 0.6, 0.06 + q() * 0.07, q() * 6);
}
