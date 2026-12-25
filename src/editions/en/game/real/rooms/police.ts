// Maple Harbor Police. The report goes under the open middle of the glass.
import { HARBOR as C, milkPendant, sash, brassSconce } from "../maple/in-parts";
import { coastChart } from "../maple/in-art";
import { flag, seal, report } from "../maple/r-police";
import type { Spot } from "@/game/real/folk";
import { BRASS, IRON, WHITE, WOODS, cup, floorLamp, framed, garrafon, minisplit, pot, table } from "@/game/real/rooms/furniture";
import { books } from "@/game/real/rooms/goods";
import { fern, fig, within } from "@/game/real/rooms/greens";
import { SANS, SERIF, fit, plaque, sign } from "@/game/real/rooms/letters";
import { beamSeats, chainPen, clock, deskLamp, coatStand, cubbies, files, form, glazing, keys, monitor, papers, pens, phone, program, raised, sheetSign, standFan, swivel, trays, wallScreen } from "@/game/real/rooms/office";
import { ceiling, entrance, fan, floor, wall } from "@/game/real/rooms/parts";
import { hex, mul, type Draw, type RGB, type RoomSpec, type V3 } from "@/game/real/rooms/set";
import { rod, soft } from "@/game/real/rooms/shapes";
import { type Kit, rng } from "@/game/real/kit";
import { bin, camera, clipboard, duct, evacuation, exitSign, extinguisher, fuseBox, handCard, papers as notes, receipts, rubberMat, wallFan } from "@/game/real/rooms/details";
import { bicycle } from "@/game/real/rooms/home";
import { gel } from "@/game/real/rooms/service";
import { grime, grimeOn, stands } from "@/game/real/rooms/grime";
import { archive, drawer, label, punch, vigas } from "@/game/real/rooms/oficina";
import { leaflet, noticeBoard } from "@/game/real/rooms/postal";
import { leafShade } from "@/game/real/rooms/boughs";

const WOOD = C.oak, DESK = hex("#966640"), STONE = C.chalk, NAVY = C.navy, NV = "#22344f", SAND = C.putty;
const P = Math.PI, INK: RGB = [.004,.01,.021];
const people: Spot[] = [
  { who: "luis", x: -4.3, z: -3.36, rot: P, move: "sit", seat: 0.45, t: 2, wear: { top: "#1a2538", bottom: "#121926" } }, { who: "pili", x: 1.85, z: -3.72, rot: 0, move: "talkA", t: 4, wear: { top: "#1a2538", bottom: "#121926", hair: "#1f1a17", skin: "#a8734b" } }, { who: "ana", x: 1.95, z: -1.5, rot: P - 0.05, move: "talkB", t: 1, wear: { top: "#d8a65c" } },
  { who: "mark", x: -4.45, z: 2.82, rot: P, move: "sitTalk", seat: 0.43, t: 3, wear: { top: "#dfe3dc", bottom: "#5a6a62" } }, { who: "sophie", x: -3.87, z: 2.82, rot: P, move: "sitTalk", seat: 0.43, t: 6, wear: { top: "#c98263", bottom: "#efe6d6" } }, { who: "tona", x: 5.4, z: 1.22, rot: -P / 2, move: "sit", seat: 0.43, t: 5 }, { who: "lucy", x: 3.06, z: 1.0, rot: -P / 2, move: "wait", t: 6, busy: { do: "look", thing: "letter" }, wear: { top: "#2f9a92", bottom: "#e4dccb", hair: "#1d1512", skin: "#ab764e" } }, { who: "beto", x: 4.62, z: -0.35, rot: P / 2 - 0.35, move: "wait", t: 8, wear: { top: "#eee4cd", bottom: "#4e4638" } }, { who: "rene", x: -4.92, z: 1.05, rot: -P / 2, move: "wait", t: 1, busy: { do: "drink" }, wear: { top: "#8a9a7a", bottom: "#3f4650" } },
];

export const police: RoomSpec = {
  id: "police", face: "s", h: 4.3, views: { front: 24, left: 30, right: 26 }, sea: { right: 26 }, people, day: 8, exposure: 4.5, outside: 1.5, deep: -0.4, polish: 0.6,

  build(R) {
    const { k, w, d } = R, inn = entrance(R, { frame: WOOD, leaf: WOOD, h: 2.8, mat: NAVY });
    // White sash windows above the navy boards.
    const win = (x: number, w=2.2) => ({x, y:1, w, h:2.35});
    const W = { front: [win(.65, 2.6), win(8.75, 2.6)], left: [win(1.05), win(4.6)], right: [win(1.6), win(7.35, 2.1)] };
    const L = { mat:"plaster", tint:C.chalk, dado:{ h:.865, mat:"beadboard", tint:NAVY, rail:NAVY }, skirt:{ h:.12, tint:mul(NAVY,.78) } };
    wall(R,"back",[],L); wall(R,"left",W.left,L); wall(R,"right",W.right,L); wall(R,"front",[inn,...W.front],L);
    for(const s of ["front","left","right"] as const) for(const q of W[s]) sash(R,s,q,{pairs:2, sill:.135});

    floor(R, "floorboards", { lm:24, tint:hex("#85624b") });
    for (const [i, q] of W.front.entries()) leafShade(R, "front", q, { seed: 51 + i, open: 0.42, gaps: 1.95, out: 1.1 });
    ceiling(R, { mat: "boards", tint: hex("#f1ece0"), lm: 8 }); vigas(R, 9, -d / 2, d / 2, { tint: C.walnut, w: 0.19, h: 0.25, seed: 3 }); name(k, R);
    // ---- behind the counter: the name, the plan of the town, the cabinets, what was lost
    R.wall("back", () => {
      const X = (x: number) => x + 6;
      corkboard(R, X(.25), 2.05);
      clock(R, X(-5.18), 2.86, .252, {rim:IRON});
      wallScreen(k, X(-2.171), 2.28, 0.98, 0.58, R.pic(0.98, 0.58, eyes, 420), { glow: [0.42, 0.45, 0.47] }); duct(k, [[X(-2.554), 2.566], [X(-2.554), 3.72], [X(-5.44), 3.72], [X(-5.44), 1.95]], { w: 0.02, tint: [0.5, 0.51, 0.5] }); duct(k, [[X(-5.62), 1.95], [X(-5.62), 3.98]], { w: 0.02, tint: [0.5, 0.51, 0.5] }); fuseBox(k, X(-5.55), 1.55, { tint: [0.52, 0.55, 0.5] }); 
      notes(R, X(-3.05), 2.41, 3, 12, { notes:["Dock patrol\n10 PM","Car 2\nspare key","Found dog\nPier 4"], w:.145 });
      k.box("oak",X(4.08),0,.19,2.214,.1,.35,{tint:C.walnut,lm:6,skip:"nbt"});
      cubbies(k, X(2.95), 0.98, 4, 2, 0.56, 0.46, 0.34, { wood: WOOD, back: [0.46, 0.36, 0.26] }, lost(R)); sheetSign(R, X(4.08), 2.076, 1.5, .25, sign("Lost & Found"), "#593923", "#ffefd2", {z:.275,rim:BRASS,px:530,size:.65}); k.box("oak",X(4.08),1.951,.267,1.495,.25,.016,{tint:C.walnut,lm:8,skip:"bs"});
      k.box("oak", X(4.08), 0.1, 0.2, 2.26, 0.88, 0.38, { tint: [0.24, 0.135, 0.072], lm: 7, skip: "bn" }); for (let i = 0; i < 4; i++) { k.box("oak", X(2.95) + 0.565 * (i + 0.5), 0.14, 0.395, 0.545, 0.78, 0.02, { tint: [0.27, 0.155, 0.085], lm: 7, bevel: 0.005, skip: "n", rot: true, off: [i * 0.6, i * 0.3] }); k.box("brass", X(2.95) + 0.565 * (i + 0.5) + (i % 2 ? -0.2 : 0.2), 0.55, 0.412, 0.014, 0.12, 0.016, { tint: BRASS, lm: 1, skip: "" }); } minisplit(k, X(4.6), 2.98); grime(k, "hands", X(-3.4), 1.1, 1.2, 0.8, { seed: 5, k: 0.6 }); grime(k, "pale", X(-3.36), 1.62, 0.3, 0.42, { seed: 2 });
    });
    flag(R, 5.57, -4.5, -.57);
    files(k, -2.45, -4.7, 3, hex("#536063")); drawer(k, -1.67, -4.7, 3, hex("#536063"), { out: 0.3 }); for (const [i, t] of ["A – F", "G – M", "N – Z"].entries()) label(R, -2.19 + i * 0.52, 1.221, i === 1 ? -4.1105 : -4.4125, t, 0.085, 0.034); chargers(k, -2.2, 1.466, -4.68); coffee(k, -1.12, 1.34, -4.72); for (let i = 0; i < 3; i++) k.box("linen", -2.2, 1.34 + i * 0.042, -4.72, 0.33, 0.042, 0.25, { tint: [SAND, hex("#7f93a6"), hex("#c9a56a")][i], lm: 5, bevel: 0.003 }); k.box("lacquer", -1.68, 1.34, -4.74, 0.3, 0.12, 0.24, { tint: IRON, lm: 4, bevel: 0.01 }); rod(k, "steel", [[-1.79, 1.46, -4.82], [-1.8, 1.9, -4.84]], 0.003, { tint: IRON, lm: 1 }); k.rect("glow", [-1.77, 1.4, -4.619], [0.1, 0, 0], [0, 0.03, 0], { tint: [2.4, 0.9, 0.3], lm: 0.3, noCast: true });
    { // (where one fills in one's report, standing)
      const x = 2.45, z = .75;
      table(k, x, z, P / 2, 1.5, .62, DESK, { h: 1.04 });
      k.box("oak", x, .3, z, .424, .03, 1.41, { tint: mul(DESK,.95), lm:7, bevel:.005, skip:"" });
      for(const end of [-1,1]) k.box("oak",x,.263,z+.68*end,.426,.037,.052,{tint:DESK,lm:6,skip:"ewt"});
      const blank = R.pic(.21,.297,form("Lost property",12,{band:NV}),840,"lost-form");
      papers(k,x-.04,1.04,z-.4,P/2,9,{pic:blank,seed:4});
      papers(k,x-.012,1.04,z-.04,P/2+.06,7,{pic:blank,seed:7});
      chainPen(k,x-.164,1.04,z+.151,.52);
      pens(k,x-.20,1.04,z+.238,NAVY,8);
      handCard(R,x-.18,1.04,z-.62,"Report forms",{w:.17,rot:-1.38});
      k.box("paper",x,.33,z-.35,.38,.216,.44,{tint:hex("#af875c"),lm:7,bevel:.005});
      k.box("paper",x,.546,z-.35,.397,.053,.46,{tint:hex("#bb956d"),lm:7,bevel:.005});
      clipboard(R,x-.02,1.04,z+.537,P/2+.12,{title:"Lost property"});
      grimeOn(k,"rub",x-.27,1.0405,z-.1,.1,1.2,{seed:5});
      grimeOn(k,"ring",x-.02,1.0405,z-.22,.08,.08,{seed:5,k:.6});
      R.solids.push([x-.36,z-.8,x+.36,z+.8]);
    }
    counter(k, R); office(k, R); rubberMat(k, 0.6, -3.65, 3.0, 0.66); cones(k, -4.55, 4.62); R.solids.push([-4.85, 4.35, -4.25, 4.9]); bin(R, 5.62, -0.72, -P / 2, "swing"); R.solids.push([5.4, -0.95, 5.85, -0.5]); gel(R, -1.72, 1.05, 4.45, { post: true, rot: P }); R.solids.push([-1.92, 4.25, -1.52, 4.65]);
    // ---- where one waits
    beamSeats(k, -3.57, 2.8, P, 4, { wood: WOOD, pad: NAVY, w: 0.6 }); beamSeats(k, 5.45, 0.62, -P / 2, 3, { wood: WOOD, pad: NAVY, w: 0.6 }); garrafon(k, -5.55, 1.0, P / 2, { stand: WOOD, clear: true }); standFan(k, -4.9, -1.5, 0.9, {}); coatStand(k, -5.4, 4.3, { wood: WOOD, coat: NAVY, cap: NAVY }); floorLamp(k, -5.5, 2.55, (p, q) => R.lamp(p, q), { power: 7 }); R.solids.push([-5.7, 2.35, -5.3, 2.75]);
    R.wall("right", () => { framed(k, 5.75, 1.98, 2.2, 1.3, R.pic(2.2, 1.3, board, 400), WOOD, { f: 0.045 }); R.lamp([5.75, 2.95, 0.4], 4.5, [1, 0.86, 0.66]); extinguisher(R,7.127); wallFan(k, 4.15, 2.75, { tint: [0.2, 0.22, 0.22] }); duct(k, [[4.15, 2.6], [4.15, 1.0]], { w: 0.024 }); });
    R.wall("left", () => {
      framed(k,8.48,2.06,1.24,1.29,R.pic(1.24,1.29,seal,560),C.walnut,{f:.041});
      hooks4(k,.55,1.75);
      sheetSign(R,3.925,2.08,1.024,.19,sign("EMERGENCY? CALL 911"),"#913b36","#fff8ea",{font:SANS,px:600});
      evacuation(R,3.925,1.72);
    });
    R.wall("front", () => {
      brassSconce(R,3.61,2.99); brassSconce(R,8.39,2.99);
      exitSign(R,6,3.08,{w:.44});
      raised(R,6,3.52,2.65,.21,"Here to serve you",INK,{deep:.014,px:340});
    });
    camera(k, 0, 4.049, 3.22); camera(k, -5.0, R.h, -1.0);
    // ---- the floor as it is used: paler where everybody walks, dull along the edges, damp at the door
    for (const [x, z, w2, d2, rot, n, t] of [[0.1, 1.4, 1.9, 6.2, 0.02, 3, 1.13], [1.9, -0.9, 3.4, 1.2, 0.35, 7, 1.12], [-1.6, -0.9, 3.2, 1.1, -0.3, 9, 1.1], [3.9, 2.9, 3.2, 3.0, 0.2, 12, 0.84], [-4.3, 1.6, 2.6, 2.4, 0.1, 15, 0.85], [0, 4.4, 2.8, 1.1, 0, 18, 0.78], [4.6, -3.4, 2.4, 2.6, 0, 21, 0.84]]) grimeOn(k, "dust", x, 0.002, z, w2, d2, { seed: n, rot, k: 1.15, tint: [t, t * (t < 1 ? 0.97 : 0.995), t * (t < 1 ? 0.92 : 0.98)] }); for (const [x, z, n] of [[0.2, -1.6, 3], [2.2, 0.0, 6], [-3.4, 2.1, 9], [0.5, 3.6, 12]]) grimeOn(k, "scuff", x, 0.002, z, 1.3, 0.9, { seed: n, k: 0.8 });
    // ---- lamps, plants
    for (const [x, z] of [[-3, 0.8], [3, 0.8]]) milkPendant(R,x,3,z,1.05,22); fan(R, 0, 2.9, { drop: 0.95, blades: WOOD });
    // ---- a bicycle somebody found, a suitcase from the bus, the dog that waits
    bicycle(k,-5.52,-.42,P/2+.03,hex("#4f7f86"),{basket:false});
    R.solids.push([-5.9,-1.32,-5.12,.5]);
    suitcase(k, -1.95, 2.92, 0.35, hex("#8a3a34")); R.solids.push([-2.2, 2.7, -1.7, 3.15]); kennel(k, R, 4.75, -3.98, -0.12); R.solids.push([4.4, -4.3, 5.4, -3.6]);
    const IN = [-w/2,-d/2,w/2,d/2];
    pot(k,5,3.6,.29,.5,NAVY,{mat:"gloss"});
    within(k,IN,()=>fig(k,5,.44,3.6,1.56,6,{leaf:.23}));
    pot(k,1.95,4.6,.17,.3,STONE,{mat:"gloss"}); fern(k,1.95,.26,4.6,.38,3);
    R.solids.push([1.75,4.4,2.15,4.8]);
  },
};
/** Oak above five recessed panels. The middle of the screen stays open. */
function counter(k: Kit, R: Parameters<RoomSpec["build"]>[0]) {
  const cz = -2.6, W = 5, D = 1.1, F = cz + D / 2, T = 1.08; k.box("oak", 0, T - 0.05, cz + 0.02, W + 0.12, 0.05, D + 0.1, { tint: C.pine, lm: 22, bevel: 0.01, skip: "" }); k.box("oak", 0, 0.1, cz - 0.03, W - 0.04, T - 0.15, D - 0.1, { tint: mul(NAVY, .86), lm: 7, skip: "tb" }); k.box("rubber", 0, 0, cz - 0.02, W - 0.12, 0.1, D - 0.14, { tint: [0.03, 0.028, 0.026], lm: 4, skip: "bt" });
  // (a frame of rails and posts, the panels set back between them, each with its bead: nothing lies over anything, so no dark edges in the light)
  { const N = 5, g = W / N, st = 0.1, y0 = 0.1, y1 = T - 0.05, rows: [number, number][] = [[0.2, 0.74], [0.8, 0.97]], q = { tint: NAVY, lm: 16, bevel: 0.004 }; for (const [a, b] of [[y0, 0.2], [0.74, 0.8], [0.97, y1]]) k.box("lacquer", 0, a, F - 0.03, W - 0.02, b - a, 0.03, { ...q, skip: "n" }); for (let i = 0; i <= N; i++) { const x = Math.max(-W / 2 + 0.01 + st / 2, Math.min(W / 2 - 0.01 - st / 2, -W / 2 + i * g)); for (const [a, b] of rows) k.box("lacquer", x, a, F - 0.03, st, b - a, 0.03, { ...q, skip: "ntb", rot: true }); }
    for (let i = 0; i < N; i++) for (const [a, b] of rows) { const x0 = -W / 2 + i * g + (i ? st / 2 : 0.01 + st), x1 = -W / 2 + (i + 1) * g - (i < N - 1 ? st / 2 : 0.01 + st), z = F - 0.032, e = 0.022, h = b - a, w = x1 - x0; k.rect("lacquer", [x0 + e, a + e, z], [w - 2 * e, 0, 0], [0, h - 2 * e, 0], { tint: mul(NAVY, 1.06), lm: 16 }); for (const [A, B, C, D] of [[[x0, a, z + 0.022], [x1, a, z + 0.022], [x0 + e, a + e, z], [x1 - e, a + e, z]], [[x0 + e, b - e, z], [x1 - e, b - e, z], [x0, b, z + 0.022], [x1, b, z + 0.022]], [[x0, a, z + 0.022], [x0 + e, a + e, z], [x0, b, z + 0.022], [x0 + e, b - e, z]], [[x1 - e, a + e, z], [x1, a, z + 0.022], [x1 - e, b - e, z], [x1, b, z + 0.022]]] as [V3, V3, V3, V3][]) k.grid("lacquer", [[A, B], [C, D]], { tint: mul(NAVY, 0.94), lm: 14 }); } }
  for (const s of [-1, 1]) k.box("lacquer", s * (W / 2 - 0.02), 0.1, cz - 0.02, 0.03, T - 0.15, D - 0.1, { tint: NAVY, lm: 9, skip: "bt" }); k.box("lacquer", 0, 0, F - 0.012, W + 0.02, 0.1, 0.03, { tint: mul(NAVY, 0.62), lm: 8, bevel: 0.006, skip: "n" });
  const Z = -2.1;
  for (const s of [-1, 1]) { glazing(k, s * 1.7, T + 0.03, Z, 1.46, .722, { clean: true }); for (const x of [0.955, 2.445]) { k.box("brass", s * x, T+.01, Z, 0.03, .761, 0.03, { tint: mul(BRASS,.77), lm: 6, bevel: 0.005, skip: "b", rot: true }); k.box("brass", s*x,T,Z,.07,.01,.07,{tint:BRASS,lm:4,skip:"b"}); k.box("brass",s*x,T+.771,Z,.039,.012,.039,{tint:BRASS,lm:3,bevel:.003,skip:"b"}); } grime(k, "hands", s * 1.7 - 0.5, T + 0.12, 1.0, 0.45, { z: Z + 0.004, seed: 4 + s, k: 0.1 }); }
  // (what thirty years of elbows, shoes and bags have done to it)
  for (const [x, w, n] of [[-1.45, 1.6, 3], [0.1, 1.9, 5], [1.75, 1.2, 8]]) { grimeOn(k, "rub", x, T, F + 0.035, w, 0.1, { seed: n, tint: [0.84, 0.8, 0.73] }); grime(k, "rub", x - w / 2, T - 0.15, w, 0.1, { z: F - 0.0025, seed: n + 1, tint: [1.9, 1.7, 1.6] }); } grime(k, "scuff", -2.4, 0.11, 2.4, 0.26, { z: F - 0.0025, seed: 3 }); grime(k, "scuff", 0, 0.11, 2.4, 0.26, { z: F - 0.0025, seed: 6 }); grime(k, "chips", -2.45, 0.1, 4.9, 0.9, { z: F - 0.0025, seed: 9, tint: [2.0, 1.75, 1.6], n: 0.14 }); grime(k, "hands", -2.4, 0.1, 4.8, 0.35, { z: F - 0.002, seed: 12, k: 0.8 });
  // A folded wallet and the carbon copy of the report.
  k.at(-.69,T,-2.36,-.24,()=>{
    k.box("leather",0,0,0,.129,.012,.097,{tint:hex("#60361e"),bevel:.005,lm:8});
    k.box("paper",.008,.012,0,.11,.004,.076,{tint:C.cream,lm:4});
    k.box("lacquer",.024,.016,.009,.093,.002,.059,{tint:hex("#728d9b"),lm:4});
    k.box("leather",0,.018,0,.129,.009,.097,{tint:hex("#79462d"),bevel:.004,lm:8});
    k.box("leather",-.061,.009,0,.009,.01,.095,{tint:hex("#6b3b22"),lm:4});
  });
  const slip = R.pic(.199,.091,plaque("Case number: 4471\nMaple Harbor Police","#f1d9bf",NV,{size:.45,sub:.2,worn:0}),1350);
  papers(k,.168,T,-2.13,-.08,1,{w:.199,h:.091,pic:slip});
  receipts(R,1.3,T,-2.85,P);
  k.box("oak",-1.38,T,-2.216,.412,.016,.068,{tint:C.walnut,bevel:.003,lm:5});
  sheetSign(R,-1.38,T+.075,.39,.118,"Front Desk", NV, "#ffe8b7",{z:-2.224,rim:BRASS,px:850,size:.61});
  clipboard(R, -2, T, -2.38, 0.2, { title: "Visitors" }); // (the pad for fingerprints and its card)
  k.box("oak", 1.95, T, -2.35, 0.16, 0.014, 0.1, { tint: WOOD, lm: 5, bevel: 0.003 }); k.rect("rubber", [1.885, T + 0.0146, -2.31], [0.13, 0, 0], [0, 0, -0.08], { tint: [0.015, 0.015, 0.02], lm: 4, noCast: true }); k.at(2.16, T + 0.001, -2.36, -0.1, () => k.rect("pic", [-0.1, 0.001, 0.07], [0.2, 0, 0], [0, 0, -0.14], { lm: 9, noCast: true, pic: R.pic(0.2, 0.14, (g, a, b) => { g.fillStyle = "#f7f1e0"; g.fillRect(0, 0, a, b); g.fillStyle = NV; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "Fingerprints", a / 2, b * 0.12, a * 0.6, b * 0.13, SANS, "800"); g.lineWidth = 1; g.strokeStyle = "#22344f"; for (let i = 0; i < 10; i++) { const x = a * (0.04 + (i % 5) * 0.186), y = b * (0.24 + Math.floor(i / 5) * 0.37); g.strokeRect(x, y, a * 0.17, b * 0.33); if (i < 4) for (let q = 1; q < 6; q++) { g.beginPath(); g.ellipse(x + a * 0.085, y + b * 0.17, a * 0.009 * q, b * 0.021 * q, 0.2, 0, 7); g.stroke(); } } }, 700) }));
  const rep = R.pic(.21,.297,report,1470,"police-report");
  monitor(k, 0.62, T, -2.72, P + 0.35, { w: 0.44, up: 0.09, pic: R.pic(0.44, 0.255, program(6, { bar: NV, title: "Police reports" }), 380, "rep") }); keys(k, 0.46, T, -2.98, P + 0.2);
  papers(k, -.12, T, -2.227, .05, 3, { pic: rep, seed: 3 });
  k.at(.047,T,-2.235,-.25,()=>{
    k.tube("lacquer",[[0,.005,-.132],[0,.005,-.01]],.005,9,{tint:NAVY,lm:3});
    k.tube("brass",[[0,.005,-.01],[0,.005,0]],t=>.005-.004*t,9,{tint:BRASS,lm:2});
    k.tube("brass",[[0,.005,-.138],[0,.005,-.132]],.005,9,{tint:BRASS,lm:2});
    k.box("brass",0,.009,-.116,.003,.0015,.031,{tint:BRASS,lm:1});
  });
  phone(k, -0.72, T, -2.9, P - 0.2); pens(k, -1.0, T, -2.6, BRASS, 5); chainPen(k, 0.42, T, -2.18, 0.4);
  monitor(k, 2.2, T, -2.76, P - 0.3, { w: 0.44, up: 0.09, pic: R.pic(0.44, 0.255, program(6, { bar: NV, title: "Police reports" }), 380, "rep") });
  papers(k, 1.6, T, -2.66, -0.1, 4, { pic: R.pic(.21,.297,form("Lost property",12,{band:NV}),840,"lost-form"), seed: 6 });
  k.at(-1.6,T,-2.62,.05,()=>{
    k.box("rubber",0,0,0,.238,.004,.31,{tint:IRON,lm:3,skip:"bt"});
    trays(k,0,0,0,0,3,IRON);
    for(const [i,t] of ["In","To sign","Out"].entries()) {
      k.box("lacquer",0,.004+i*.075,.164,.144,.034,.004,{tint:IRON,lm:3,skip:"b"});
      label(R,0,.021+i*.075,.167,t,.11,.026);
    }
  });
  handset(k, -0.32, T, -3.0, 0.7); punch(k, 1.66, T, -3.0, P + 0.4);
  stands(k, -1.6, T, -2.62, 0.25, 0.33, 0.05, 0.04);
  stands(k, 0.62, T, -2.72, 0.2, 0.16, 0.35, 0.05);
  stands(k, 2.2, T, -2.76, 0.2, 0.16, -0.3, 0.05);
  stands(k, -0.45, T, -2.2, 0.3, 0.05, 0, 0.03);
  grimeOn(k, "ring", -1.12, T, -2.32, 0.08, 0.08, { seed: 4, k: 0.6 });
  grimeOn(k, "ring", 0.24, T, -2.95, 0.08, 0.08, { seed: 8, k: 0.6 });
  cup(k, -1.28, T, -3.0, WHITE, { fill: [0.05, 0.022, 0.01], turn: 2 });
  pot(k, -2.25, -2.45, 0.075, 0.12, STONE, { y:T, mat:'gloss' }); fern(k, -2.25, T+.108, -2.45, .2, 7);
  k.lathe("brass", 1.12, T, -2.32, [[0.045, 0], [0.046, 0.008], [0.04, 0.02], [0.022, 0.038], [0.006, 0.045], [0.006, 0.055], [0, 0.056]], 18, { tint: BRASS, lm: 4 }); // (the officer's name)
  k.box("oak", -0.45, T, -2.2, 0.3, 0.012, 0.05, { tint: WOOD, lm: 3 }); k.box("brass", -0.45, T + 0.012, -2.205, 0.28, 0.06, 0.012, { tint: BRASS, lm: 4, bevel: 0.002 }); k.rect("pic", [-0.585, T + 0.015, -2.1985], [0.27, 0, 0], [0, 0.054, 0], { pic: R.pic(0.27, 0.054, plaque("Officer Reyes", "#d9b468", "#2a2013", { border: null, size: 0.72, worn: 0 }), 1160), lm: 5, noCast: true });
}
/** Radios in their charger, a small light at each, the base with its microphone. */
function chargers(k: Kit, x: number, y: number, z: number) { k.box("lacquer", x, y - 0.0, z, 0.3, 0.04, 0.13, { tint: IRON, lm: 4, bevel: 0.006 }); for (let i = 0; i < 4; i++) { const X = x - 0.108 + i * 0.072; if (i === 2) continue; k.box("lacquer", X, y + 0.03, z - 0.01, 0.052, 0.12, 0.034, { tint: [0.05, 0.055, 0.06], lm: 3, bevel: 0.006 }); k.tube("rubber", [[X - 0.014, y + 0.15, z - 0.01], [X - 0.014, y + 0.27, z - 0.01]], 0.005, 6, { tint: [0.03, 0.03, 0.03], lm: 1 }); k.tube("lacquer", [[X + 0.012, y + 0.15, z - 0.01], [X + 0.012, y + 0.165, z - 0.01]], 0.006, 7, { tint: [0.1, 0.1, 0.1], lm: 1 }); k.rect("glow", [X - 0.006, y + 0.022, z + 0.0655], [0.012, 0, 0], [0, 0.006, 0], { tint: i ? [0.2, 1.4, 0.4] : [1.8, 0.3, 0.1], lm: 0.3, noCast: true }); } }
/** Traffic cones, one in the other, and a sign to stop cars. */
function cones(k: Kit, x: number, z: number) { for (let i = 0; i < 3; i++) { const y = i * 0.1, q = i === 2 ? 0.05 : 0; k.at(x + q * 0.3, y, z, i * 0.4, () => { k.box("rubber", 0, 0, 0, 0.36, 0.028, 0.36, { tint: [0.05, 0.05, 0.05], lm: 4, bevel: 0.006 }); k.lathe("lacquer", 0, 0.028, 0, [[0.14, 0], [0.105, 0.2]], 20, { tint: hex("#e2571e"), lm: 7 }); k.lathe("lacquer", 0, 0.228, 0, [[0.105, 0], [0.078, 0.16]], 20, { tint: [0.9, 0.9, 0.88], lm: 7 }); k.lathe("lacquer", 0, 0.388, 0, [[0.078, 0], [0.03, 0.29], [0.022, 0.3], [0.018, 0.25]], 20, { tint: hex("#e2571e"), lm: 7 }); }); } }
/** Four hooks by the door behind the counter: keys on tags. (in a wall's frame) */
function hooks4(k: Kit, x: number, y: number) { k.box("oak", x, y, 0.011, 0.5, 0.09, 0.022, { tint: WOOD, lm: 7, bevel: 0.005, skip: "n" }); for (let i = 0; i < 5; i++) { const X = x - 0.2 + i * 0.1; rod(k, "brass", [[X, y + 0.05, 0.02], [X, y + 0.04, 0.045], [X, y + 0.055, 0.055]], 0.004, { tint: BRASS, lm: 1, seg: 5, steps: 3 }); if (i === 3) continue; k.tube("steel", Array.from({ length: 11 }, (_, q): V3 => [X + Math.sin((q / 10) * P * 2) * 0.018, y + 0.022 + Math.cos((q / 10) * P * 2) * 0.018, 0.047]), 0.0015, 4, { tint: [0.7, 0.7, 0.7], lm: 1 }); k.box("brushed", X - 0.008, y - 0.06, 0.044, 0.014, 0.065, 0.003, { tint: [0.72, 0.7, 0.62], lm: 1, skip: "" }); k.box("lacquer", X + 0.012, y - 0.045, 0.049, 0.024, 0.045, 0.004, { tint: [NAVY, NAVY, hex("#d9a53a"), NAVY, hex("#2f6f59")][i], lm: 2, skip: "" }); } }
/** The town's cameras on one screen: four streets by day, seen from above, grey. */
const eyes: Draw = (g, w, h) => { const N = ["CAM 1 · Town Pier", "CAM 2 · Town Square", "CAM 3 · Main Street", "CAM 4 · Waterfront"], r = rng(21); g.fillStyle = "#0b0d0e"; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { const W = w / 2 - 3, H = h / 2 - 3, X = (i % 2) * (W + 6), Y = Math.floor(i / 2) * (H + 6); g.save(); g.translate(X, Y); g.beginPath(); g.rect(0, 0, W, H); g.clip(); const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, "#c9d1d2"); q.addColorStop(0.36, "#a9b2b2"); q.addColorStop(0.37, i === 3 || i === 0 ? "#6f8488" : "#8c8f8a"); q.addColorStop(1, "#7b7d79"); g.fillStyle = q; g.fillRect(0, 0, W, H); const vx = W * [0.7, 0.5, 0.42, 0.2][i]; g.fillStyle = "#5f625f"; g.beginPath(); g.moveTo(vx - W * 0.03, H * 0.37); g.lineTo(vx + W * 0.03, H * 0.37); g.lineTo(vx + W * 0.6, H); g.lineTo(vx - W * 0.5, H); g.fill(); g.strokeStyle = "#b9bcb6"; g.lineWidth = Math.max(1, W * 0.008); g.setLineDash([H * 0.07, H * 0.05]); g.beginPath(); g.moveTo(vx, H * 0.38); g.lineTo(vx + W * 0.06, H); g.stroke(); g.setLineDash([]); for (let b = 0; b < 7; b++) { const s = b % 2 ? 1 : -1, d = 0.12 + b * 0.055, x = vx + s * W * (0.06 + d * 1.1), hh = H * (0.14 + d * 0.55), ww = W * (0.07 + d * 0.3); g.fillStyle = ["#9da19b", "#b4b3aa", "#868a86", "#a7aaa6"][(b + i) % 4]; if (i === 3 && s < 0) continue; g.fillRect(s > 0 ? x : x - ww, H * (0.37 + d * 0.35) - hh, ww, hh); g.fillStyle = "#5c605e"; for (let e = 0; e < 3; e++) g.fillRect((s > 0 ? x : x - ww) + ww * (0.12 + e * 0.29), H * (0.37 + d * 0.35) - hh * 0.72, ww * 0.16, hh * 0.3); } for (let p = 0; p < 7; p++) { const x = r() * W, y = H * (0.55 + r() * 0.38), s = H * 0.05 * (y / H); g.fillStyle = r() < 0.5 ? "#2f3231" : "#e4e4de"; g.fillRect(x, y - s * 2.2, s * 0.8, s * 1.4); g.fillStyle = "#3a3c3b"; g.fillRect(x + s * 0.1, y - s * 0.9, s * 0.6, s); g.beginPath(); g.arc(x + s * 0.4, y - s * 2.6, s * 0.36, 0, 7); g.fill(); g.fillStyle = "rgba(20,22,22,.35)"; g.fillRect(x, y, s * 2.2, s * 0.25); } g.fillStyle = "rgba(0,0,0,.5)"; g.fillRect(0, 0, W, H * 0.12); g.fillStyle = "#eef2f0"; g.textAlign = "left"; g.textBaseline = "middle"; g.font = `700 ${H * 0.075}px ${SANS}`; g.fillText(N[i], W * 0.03, H * 0.065); g.textAlign = "right"; g.fillText("16:42", W * 0.97, H * 0.065); g.restore(); } };
/** The painted name above the cork board and the lights below the beams. */
function name(k: Kit, R: Parameters<RoomSpec["build"]>[0]) {
  const [title] = sign("Maple Harbor Police · Front Desk").split(" · ");
  R.wall("back",()=>raised(R,6,3.54,4.84,.438,title.toUpperCase(),INK,{px:390,space:.053}));
  // The two middle fixtures hang from the beam at 4.059 m.
  // (six tubes, the last of them flickers no more: it is out)
  for (const [i, [x, z, w]] of ([[-4.3, -3.5, 1.24], [-1.25, -3.35, 1.5], [1.2, -3.35, 1.5], [4.15, -3.5, 1.24], [-2.6, 0.2, 1.5], [2.6, 0.2, 1.5]] as V3[]).entries()) { const y = i < 4 ? 3.66 : 3.86, out = i === 5, q = { tint: [0.84, 0.85, 0.83] as RGB, lm: 6 }; k.box("lacquer", x, y, z, w, 0.045, 0.075, { ...q, bevel: 0.008, skip: "" }); for (const s of [-1, 1]) { k.box("lacquer", x + s * (w / 2 - 0.012), y - 0.036, z, 0.024, 0.036, 0.04, { ...q, lm: 2, bevel: 0.004, skip: "t" }); k.tube("brass", [[x + s * w * 0.36, y + 0.045, z], [x + s * w * 0.36, z===-3.35 ? 4.059 : R.h, z]], .006, 7, { tint: BRASS, lm: 0.6 }); } k.tube(out ? "gloss" : "glow", [[x - w / 2 + 0.024, y - 0.019, z], [x + w / 2 - 0.024, y - 0.019, z]], 0.0145, 10, { tint: out ? [0.8, 0.8, 0.76] : [1.5, 1.56, 1.6], lm: 0.6, noCast: true }); if (!out) for (const s of [-0.25, 0.25]) R.lamp([x + s * w, y - 0.06, z], 9, [0.95, 0.97, 1], 0.1); }
}
/** The notices pinned above the coffee pot and the chart of the harbor. */
function corkboard(R: Parameters<RoomSpec["build"]>[0], x: number, y: number) {
  const a=.238,b=.302;
  noticeBoard(R,x,y,3.38,1.14,C.walnut,[
    [-1.46,.21,a,.39,form("Shift schedule",9,{band:NV})],
    [-1.13,.19,.32,.49,leaflet("Found dog",["On the town pier","Small, brown","Ask at the desk"],{band:"#8f4834"})],
    [-.79,.27,a,b,form("Harbor patrol",7,{band:NV})],
    [-.78,-.125,a,b,leaflet("Car 2",["Friday at 9","Oil change"],{hand:true,bg:"#f6edce"})],
    [-1.405,-.29,.34,.29,leaflet("Town Hall",["Public meeting","Sept. 23 · 7 PM"],{band:"#455e62"})],
    [-1.09,-.30,a,b,form("Call sheet",5,{band:NV})],
    [0,.072,1.19,.755,coastChart("Maple Harbor")],
    [-.377,-.407,.33,.15,leaflet("Pier 4",["Night watch"],{hand:true})],
    [.09,-.39,.42,.152,leaflet("Farmers’ market",["Saturdays · Town Square"],{band:"#59664b"})],
    [.827,.214,.34,.50,leaflet("Lost a wallet?",["Call your bank","Check your cards","File a report"],{band:NV})],
    [1.209,.271,.32,.43,form("September",12,{band:"#4e6d70"})],
    [1.517,.321,.206,.32,form("Permits",7,{band:NV})],
    [.84,-.299,.32,.35,form("Dock repairs",9,{band:"#545956"})],
    [1.218,-.244,.29,.43,leaflet("Found",["Blue backpack","Town Square"],{hand:true,bg:"#e7e7d8"})],
    [1.506,-.118,.2,.39,form("Patrol",11,{band:NV})],
  ]);
  sheetSign(R,x,y+.747,3.46,.314,"Community Notices","#593822","#fff1d2",{px:410,size:.73,space:.015});

}

/** A radio somebody has put down: it lies on its back. */
function handset(k: Kit, x: number, y: number, z: number, rot: number) { k.at(x, y, z, rot, () => { k.box("lacquer", 0, 0, 0, 0.056, 0.034, 0.125, { tint: [0.05, 0.055, 0.06], lm: 4, bevel: 0.007 }); k.tube("rubber", [[-0.016, 0.018, -0.06], [-0.016, 0.018, -0.18]], 0.0055, 7, { tint: [0.03, 0.03, 0.03], lm: 1 }); k.tube("lacquer", [[0.014, 0.018, -0.06], [0.014, 0.018, -0.077]], 0.007, 8, { tint: [0.1, 0.1, 0.1], lm: 1 }); for (let i = 0; i < 5; i++) k.box("rubber", 0, 0.0342, -0.045 + i * 0.008, 0.034, 0.0012, 0.003, { tint: [0.015, 0.015, 0.015], lm: 1, pc: true }); k.box("gloss", 0, 0.0342, 0.012, 0.036, 0.0015, 0.026, { tint: [0.2, 0.26, 0.2], lm: 2 }); for (let i = 0; i < 9; i++) k.box("rubber", -0.013 + (i % 3) * 0.013, 0.0342, 0.032 + Math.floor(i / 3) * 0.01, 0.009, 0.002, 0.006, { tint: [0.3, 0.3, 0.3], lm: 1, pc: true }); }); }
/** A suitcase of a traveller who came straight from the bus. */
function suitcase(k: Kit, x: number, z: number, rot: number, tint: RGB) { k.at(x, 0, z, rot, () => { for (const [a, b] of [[-0.15, -0.09], [0.15, -0.09], [-0.15, 0.09], [0.15, 0.09]]) soft(k, "rubber", a, 0, b, 0.03, 0.045, 0.045, { tint: [0.04, 0.04, 0.04], lm: 1, e: 1, seg: 9, rows: 5 }); soft(k, "lacquer", 0, 0.035, 0, 0.42, 0.6, 0.25, { tint, lm: 9, e: 0.22, ev: 0.28, seg: 28, rows: 10 }); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.box("lacquer", -0.14 + i * 0.07, 0.1, s * 0.1245, 0.022, 0.47, 0.006, { tint: mul(tint, 0.86), lm: 3, bevel: 0.002, skip: "" }); k.box("rubber", 0, 0.333, 0, 0.424, 0.012, 0.254, { tint: [0.05, 0.05, 0.05], lm: 2, bevel: 0.004, skip: "" }); for (const s of [-1, 1]) k.tube("brushed", [[s * 0.09, 0.6, -0.1], [s * 0.09, 0.98, -0.1]], 0.007, 7, { tint: [0.6, 0.6, 0.62], lm: 1 }); k.box("rubber", 0, 0.975, -0.1, 0.22, 0.03, 0.028, { tint: [0.05, 0.05, 0.05], lm: 2, bevel: 0.008, skip: "" }); }); stands(k, x, 0, z, 0.4, 0.24, rot, 0.1); }
/** A box for a small dog, its door of wire shut: he sleeps on a blanket, water before it, a card on top. */
function kennel(k: Kit, R: Parameters<RoomSpec["build"]>[0], x: number, z: number, rot: number) { k.at(x, 0, z, rot, () => { const W = 0.42, D = 0.56, H = 0.4, low = hex("#5d6a70"), up = hex("#c9bfa8"), t = 0.012; for (const [y, h, c] of [[0.015, 0.17, low], [0.185, 0.19, up]] as [number, number, RGB][]) { for (const s of [-1, 1]) k.box("lacquer", s * (W / 2 - t / 2), y, 0, t, h, D, { tint: c, lm: 7, bevel: 0.004, skip: "" }); k.box("lacquer", 0, y, -D / 2 + t / 2, W - 2 * t, h, t, { tint: c, lm: 6, skip: "" }); k.box("lacquer", 0, y + (c === low ? h - 0.02 : 0), 0, W + 0.018, 0.02, D + 0.018, { tint: mul(c, 0.9), lm: 5, bevel: 0.005, skip: "tb" }); } k.box("lacquer", 0, 0.015, 0, W - 0.004, 0.014, D - 0.004, { tint: low, lm: 5, skip: "" }); k.box("lacquer", 0, H - 0.027, -0.005, W + 0.006, 0.027, D - 0.01, { tint: up, lm: 9, bevel: 0.011, skip: "" }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.box("rubber", s * (W / 2 + 0.0004), 0.24, -0.16 + i * 0.1, 0.002, 0.09, 0.04, { tint: [0.02, 0.02, 0.02], lm: 1, skip: "" });
  rod(k, "rubber", [[0, H, -0.1], [0, H + 0.05, -0.08], [0, H + 0.05, 0.06], [0, H, 0.08]], 0.011, { tint: [0.06, 0.06, 0.065], lm: 2 }); const I = { tint: [0.7, 0.7, 0.68] as RGB, lm: 1 }, F = D / 2 - 0.012; for (let i = 0; i < 9; i++) k.tube("steel", [[-0.17 + i * 0.0425, 0.045, F], [-0.17 + i * 0.0425, 0.35, F]], 0.0022, 5, I); for (const y of [0.045, 0.15, 0.25, 0.35]) k.tube("steel", [[-0.18, y, F + 0.004], [0.18, y, F + 0.004]], 0.0026, 5, I); k.box("lacquer", 0.12, 0.19, F + 0.012, 0.05, 0.03, 0.014, { tint: low, lm: 1, skip: "" });
  // (his blanket and he)
  soft(k, "wool", 0, 0.028, 0.02, 0.38, 0.05, 0.5, { tint: mul(hex("#8a4a3c"), 2.2), lm: 8, e: 0.5, seg: 18, rows: 6 }); const C = hex("#b98a55"), E = hex("#7a5230"), q = (a: number, b: number, c: number, w: number, h: number, d: number, c2: RGB) => soft(k, "wool", a, b, c, w, h, d, { tint: mul(c2, 2.4), lm: 9, e: 1, seg: 16, rows: 9 }); q(0.02, 0.06, 0.02, 0.3, 0.15, 0.24, C); q(-0.08, 0.06, 0.1, 0.13, 0.11, 0.14, C); q(-0.075, 0.062, 0.18, 0.066, 0.06, 0.09, mul(C, 1.2)); q(-0.075, 0.09, 0.222, 0.022, 0.018, 0.016, [0.02, 0.018, 0.016]); for (const s of [-1, 1]) { q(-0.08 + s * 0.062, 0.085, 0.1, 0.035, 0.085, 0.06, E); q(-0.08 + s * 0.028, 0.118, 0.158, 0.016, 0.006, 0.012, [0.03, 0.02, 0.015]); } q(0.08, 0.055, 0.15, 0.17, 0.045, 0.06, C); }); k.at(x + 0.36, 0, z + 0.2, 0, () => { k.lathe("brushed", 0, 0, 0, [[0.085, 0], [0.09, 0.004], [0.075, 0.05], [0.07, 0.05], [0.064, 0.012], [0.0005, 0.011]], 20, { tint: [0.7, 0.7, 0.7], lm: 7 }); k.lathe("gloss", 0, 0.034, 0, [[0.068, 0], [0.0005, 0.0004]], 16, { tint: [0.12, 0.17, 0.18], lm: 5, noCast: true }); }); handCard(R, x + 0.02, 0.4, z + 0.14, "Found on\nthe pier", { w: 0.17, rot: rot, bg: "#f7f1e0" }); stands(k, x, 0, z, 0.42, 0.56, rot, 0.12); stands(k, x + 0.36, 0, z + 0.2, 0.15, 0.15, 0, 0.05); }
/** The desk where reports get typed. */
function office(k: Kit, R: Parameters<RoomSpec["build"]>[0]) {
  table(k, -4.3, -4.15, 0, 1.55, 0.76, DESK, { h: 0.75 }); monitor(k, -4.42, 0.75, -4.36, 0, { w: 0.5, pic: R.pic(0.5, 0.29, program(11, { bar: NV, title: "Records" }), 380) }); keys(k, -4.36, 0.75, -4.02, 0); for (let i = 0; i < 4; i++) k.box("linen", -4.88, 0.75 + i * 0.022, -4.22, 0.32, 0.022, 0.24, { tint: [SAND, hex("#c9a56a"), SAND, hex("#a5484a")][i], lm: 5, bevel: 0.003 }); cup(k, -3.7, 0.75, -3.98, WHITE, { fill: [0.05, 0.022, 0.01], saucer: false }); phone(k, -3.983, 0.75, -4.365, -0.09); papers(k, -4.72, 0.75, -3.92, 0.25, 3); swivel(k, -4.3, -3.37, P, { tint: NAVY }); archive(R, -5.62, 0, -4.55, P / 2 - 0.1, "Records\n2019 – 21"); archive(R, -5.6, 0.26, -4.53, P / 2 + 0.08, "Records\n2022 – 24"); archive(R, -5.6, 0, -3.95, P / 2 + 0.2, "Unclaimed\nproperty", { open: true }); stands(k, -5.62, 0, -4.55, 0.31, 0.41, -0.1, 0.1); grimeOn(k, "rub", -4.3, 0.75, -3.81, 1.0, 0.08, { seed: 4 }); books(k, -4.95, -4.5, 0.75, -4.46, 12, { h: 0.27, d: 0.2 });
  deskLamp(R,-3.689,.75,-4.43,-.75,{shade:C.brass});
}
/** A filter coffee machine and its pot. */
function coffee(k: Kit, x: number, y: number, z: number) { k.box("lacquer", x, y, z, 0.24, 0.035, 0.28, { tint: IRON, lm: 4, bevel: 0.008 }); k.box("lacquer", x, y + 0.035, z - 0.09, 0.22, 0.24, 0.09, { tint: IRON, lm: 4, bevel: 0.008 }); k.box("lacquer", x, y + 0.26, z, 0.24, 0.1, 0.27, { tint: IRON, lm: 5, bevel: 0.015, skip: "" }); k.lathe("gloss", x, y + 0.037, z + 0.045, [[0.062, 0], [0.074, 0.03], [0.07, 0.09], [0.045, 0.125]], 18, { tint: [0.05, 0.024, 0.012], lm: 4 }); k.lathe("pane", x, y + 0.036, z + 0.045, [[0.066, 0], [0.078, 0.03], [0.074, 0.095], [0.05, 0.14]], 18, { lm: 0.4, noCast: true }); rod(k, "lacquer", [[x + 0.06, y + 0.15, z + 0.08], [x + 0.13, y + 0.14, z + 0.1], [x + 0.13, y + 0.07, z + 0.1], [x + 0.075, y + 0.06, z + 0.08]], 0.007, { tint: IRON, lm: 1 }); k.rect("glow", [x + 0.07, y + 0.29, z + 0.1355], [0.02, 0, 0], [0, 0.02, 0], { tint: [3, 0.6, 0.3], lm: 0.3, noCast: true }); }
/** The public can see the items waiting to be claimed from across the lobby. */
const lost = (R: Parameters<RoomSpec["build"]>[0]) => (i: number, j: number, x: number, y: number, z: number, w: number) => {
  const k=R.k, n=j*4+i;
  const tag = (X:number,Y:number,Z:number) => {
    k.box("paper",X,Y,Z,.05,.066,.003,{tint:C.cream,lm:3,skip:"b"});
    k.box("oak",X,Y,Z-.009,.048,.016,.016,{tint:C.walnut,lm:2,skip:"b"});
    label(R,X,Y+.041,Z+.002,String(4262+n),.046,.02);
  };
  if (n === 0) { soft(k, "leather", x - 0.02, y, z, 0.32, 0.38, 0.2, { tint: hex("#3f6b7a"), lm: 9, e: 0.35, ev: 0.4, seg: 24, rows: 8 }); soft(k, "leather", x - 0.02, y + 0.04, z + 0.09, 0.23, 0.17, 0.08, { tint: hex("#2f5562"), lm: 6, e: 0.35, seg: 18, rows: 6 }); rod(k, "leather", [[x - 0.07, y + 0.37, z], [x - 0.02, y + 0.42, z], [x + 0.03, y + 0.37, z]], 0.008, { tint: hex("#2f5562"), lm: 1 }); tag(x + .183,y,z + .124); }
  if (n === 1) { k.lathe("lacquer", x - 0.12, y, z, [[0, 0], [0.045, 0], [0.05, 0.01], [0.055, 0.26], [0.045, 0.27]], 16, { tint: hex("#c9b083"), lm: 4 }); rod(k, "lacquer", [[x - 0.12, y + 0.02, z], [x - 0.1, y + 0.3, z], [x - 0.08, y + 0.38, z], [x - 0.04, y + 0.39, z], [x - 0.03, y + 0.35, z]], 0.008, { tint: WOODS.honey, lm: 1 }); k.tube("linen", [[x - 0.118, y + 0.04, z + 0.01], [x - 0.103, y + 0.28, z + 0.01]], (t) => 0.026 - 0.014 * t, 9, { tint: hex("#b3303a"), lm: 3 }); k.box("lacquer", x + 0.12, y, z, 0.15, 0.09, 0.07, { tint: [0.06, 0.06, 0.065], lm: 4, bevel: 0.012 }); k.at(x + 0.12, y + 0.045, z + 0.035, 0, () => k.tube("lacquer", [[0, 0, 0], [0, 0, 0.055]], 0.03, 14, { tint: [0.04, 0.04, 0.045], lm: 2 })); tag(x + 0.21, y, z + 0.09); }
  if (n === 2) { for (const s of [-1, 1]) { soft(k, "leather", x + s * 0.08, y, z + s * 0.02, 0.09, 0.025, 0.25, { tint: WOODS.cedar, lm: 4, e: 0.8, ev: 0.4, seg: 18, rows: 4 }); rod(k, "leather", [[x + s * 0.08 - 0.04, y + 0.02, z + 0.02], [x + s * 0.08, y + 0.055, z + 0.05], [x + s * 0.08 + 0.04, y + 0.02, z + 0.02]], 0.008, { tint: WOODS.dark, lm: 1 }); } tag(x + 0.2, y, z + 0.1); }
  if (n === 3) { soft(k, "leather", x, y, z, 0.34, 0.22, 0.12, { tint: hex("#b5653f"), lm: 7, e: 0.3, ev: 0.35, seg: 24, rows: 7 }); rod(k, "leather", [[x - 0.13, y + 0.2, z], [x - 0.08, y + 0.34, z], [x + 0.08, y + 0.34, z], [x + 0.13, y + 0.2, z]], 0.007, { tint: hex("#8a4a2c"), lm: 1 }); k.box("brass", x, y + 0.14, z + 0.062, 0.03, 0.03, 0.008, { tint: BRASS, lm: 1, skip: "n" }); }
  if (n===4) {
    for(const [i,t] of [NAVY,C.sage,C.madder].entries()) k.box("wool",x,y+.065*i,z,.328,.065,.222,{tint:t,lm:6,bevel:.016});
  }
  if (n === 5) { books(k, x - w / 2 + 0.03, x + 0.02, y, z - 0.04, 33, { h: 0.24, d: 0.16 }); for (let q = 0; q < 3; q++) k.box("lacquer", x + 0.13 + (q % 2) * 0.009, y + q * 0.01, z + 0.02, 0.075, 0.01, 0.15, { tint: [[0.05, 0.05, 0.055], [0.7, 0.71, 0.72], [0.4, 0.16, 0.2]][q] as RGB, lm: 3, bevel: 0.003 }); }
  if (n === 6) { soft(k, "wool", x, y, z, 0.15, 0.16, 0.13, { tint: hex("#a8763f"), lm: 5, e: 0.9, seg: 16, rows: 8 }); soft(k, "wool", x, y + 0.14, z + 0.01, 0.13, 0.12, 0.12, { tint: hex("#a8763f"), lm: 5, e: 1, seg: 16, rows: 8 }); for (const s of [-1, 1]) { soft(k, "wool", x + s * 0.05, y + 0.235, z, 0.045, 0.045, 0.025, { tint: hex("#8f6232"), lm: 1, e: 1, seg: 10, rows: 5 }); soft(k, "wool", x + s * 0.06, y, z + 0.07, 0.055, 0.05, 0.1, { tint: hex("#a8763f"), lm: 2, e: 0.9, seg: 10, rows: 5 }); soft(k, "gloss", x + s * 0.025, y + 0.205, z + 0.064, 0.012, 0.012, 0.01, { tint: [0.02, 0.02, 0.02], lm: 1, e: 1, seg: 8, rows: 4 }); } soft(k, "wool", x, y + 0.17, z + 0.062, 0.05, 0.04, 0.03, { tint: hex("#d9b98a"), lm: 1, e: 1, seg: 10, rows: 5 }); }
  if (n === 7) { k.lathe("brass", x - 0.05, y, z, [[0.09, 0], [0.11, 0.02], [0.1, 0.022], [0, 0.012]], 20, { tint: hex("#c9b083"), lm: 4 }); for (let q = 0; q < 6; q++) { const a = q * 1.05; k.box("brushed", x - 0.05 + Math.cos(a) * 0.04, y + 0.016 + (q % 3) * 0.005, z + Math.sin(a) * 0.035, 0.05, 0.004, 0.016, { tint: q % 2 ? BRASS : [0.7, 0.7, 0.7], lm: 1, skip: "" }); } for (const s of [-1, 1]) { k.tube("lacquer", Array.from({ length: 15 }, (_, q): V3 => [x + 0.14 + s * 0.032 + Math.cos((q / 14) * P * 2) * 0.027, y + 0.028 + Math.sin((q / 14) * P * 2) * 0.022, z + 0.06]), 0.0035, 5, { tint: IRON, lm: 1 }); } }
};
// ---------------------------------------------------------------------------------------------- its pictures

/** The cork board with the game's notices. */
const board: Draw = (g, w, h) => {
  const r = rng(9); g.fillStyle = "#b98a58"; g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { g.fillStyle = ["rgba(90,55,25,.3)", "rgba(240,205,150,.28)", "rgba(60,35,15,.25)"][i % 3]; g.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 3); } const u = h / 1.3, paper = (x: number, y: number, a: number, b: number, bg: string, rot: number, q: (a: number, b: number) => void, pin = "#b3262c") => { g.save(); g.translate(w * x, h * y); g.rotate(rot); a *= u; b *= u; g.fillStyle = "rgba(40,20,5,.32)"; g.fillRect(-a / 2 + u * 0.008, -b / 2 + u * 0.012, a, b); g.fillStyle = bg; g.fillRect(-a / 2, -b / 2, a, b); g.save(); g.translate(-a / 2, -b / 2); g.textAlign = "center"; g.textBaseline = "middle"; q(a, b); g.restore(); g.fillStyle = "rgba(0,0,0,.3)"; g.beginPath(); g.arc(u * 0.004, -b / 2 + u * 0.034, u * 0.016, 0, 7); g.fill(); g.fillStyle = pin; g.beginPath(); g.arc(0, -b / 2 + u * 0.03, u * 0.016, 0, 7); g.fill(); g.restore(); };
  paper(0.14, 0.36, 0.5, 0.66, "#fffdf6", -0.03, (a, b) => { g.fillStyle = "#b3262c"; fit(g, sign("MISSING"), a / 2, b * 0.15, a * 0.8, b * 0.14, SANS, "900"); g.fillStyle = "#dfe6e2"; g.fillRect(a * 0.1, b * 0.25, a * 0.8, b * 0.47); g.fillStyle = "#8b8d92"; g.beginPath(); g.ellipse(a * 0.46, b * 0.54, a * 0.2, b * 0.085, 0, 0, 7); g.fill(); for (const x of [0.32, 0.4, 0.54, 0.6]) g.fillRect(a * x, b * 0.56, a * 0.045, b * 0.13); g.beginPath(); g.ellipse(a * 0.68, b * 0.42, a * 0.1, b * 0.07, -0.3, 0, 7); g.fill(); g.fillStyle = "#6b6d72"; g.beginPath(); g.ellipse(a * 0.62, b * 0.4, a * 0.035, b * 0.06, 0.4, 0, 7); g.fill(); g.lineWidth = a * 0.035; g.strokeStyle = "#8b8d92"; g.lineCap = "round"; g.beginPath(); g.moveTo(a * 0.27, b * 0.5); g.quadraticCurveTo(a * 0.18, b * 0.44, a * 0.2, b * 0.36); g.stroke(); g.fillStyle = "#1d1d1d"; g.beginPath(); g.arc(a * 0.71, b * 0.405, a * 0.012, 0, 7); g.arc(a * 0.775, b * 0.425, a * 0.017, 0, 7); g.fill(); g.fillStyle = "#2a2a2a"; fit(g, sign("Call 555-0134"), a / 2, b * 0.84, a * 0.8, b * 0.1, SANS, "800"); });
  paper(0.42, 0.29, 0.54, 0.42, "#f7e3a4", 0.025, (a, b) => { g.fillStyle = "#22344f"; fit(g, sign("BIKE SAFETY"), a / 2, b * 0.2, a * 0.84, b * 0.2, SANS, "900"); g.strokeStyle = "#22344f"; g.lineWidth = a * 0.018; for (const x of [0.32, 0.68]) { g.beginPath(); g.arc(a * x, b * 0.68, b * 0.17, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(a * 0.32, b * 0.68); g.lineTo(a * 0.44, b * 0.46); g.lineTo(a * 0.62, b * 0.46); g.lineTo(a * 0.5, b * 0.68); g.lineTo(a * 0.32, b * 0.68); g.moveTo(a * 0.5, b * 0.68); g.lineTo(a * 0.42, b * 0.4); g.moveTo(a * 0.37, b * 0.4); g.lineTo(a * 0.47, b * 0.4); g.moveTo(a * 0.68, b * 0.68); g.lineTo(a * 0.6, b * 0.37); g.lineTo(a * 0.66, b * 0.35); g.stroke(); }, "#22344f");
  paper(0.8, 0.36, 0.5, 0.66, "#efe2c2", 0.04, (a, b) => { g.fillStyle = "#2a1d14"; fit(g, sign("WANTED"), a / 2, b * 0.13, a * 0.8, b * 0.13, SERIF, "700"); g.fillStyle = "#d9c79c"; g.fillRect(a * 0.14, b * 0.23, a * 0.72, b * 0.46); g.fillStyle = "#3a2a20"; g.beginPath(); g.ellipse(a * 0.5, b * 0.6, a * 0.17, b * 0.1, 0, P, 0); g.fill(); g.beginPath(); g.arc(a * 0.5, b * 0.42, a * 0.13, 0, 7); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(a * (0.5 + s * 0.125), b * 0.41); g.lineTo(a * (0.5 + s * 0.12), b * 0.29); g.lineTo(a * (0.5 + s * 0.03), b * 0.35); g.fill(); } g.fillStyle = "#e9c34a"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(a * (0.5 + s * 0.05), b * 0.41, a * 0.024, b * 0.014, 0, 0, 7); g.fill(); } g.strokeStyle = "#3a2a20"; g.lineWidth = a * 0.006; for (const s of [-1, 1]) for (const q of [-0.012, 0.004, 0.02]) { g.beginPath(); g.moveTo(a * (0.5 + s * 0.05), b * (0.45 + q * 0.5)); g.lineTo(a * (0.5 + s * 0.2), b * (0.445 + q)); g.stroke(); } g.fillStyle = "#7f9fb0"; g.beginPath(); g.ellipse(a * 0.5, b * 0.49, a * 0.15, b * 0.024, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(a * 0.36, b * 0.49); g.lineTo(a * 0.3, b * 0.465); g.lineTo(a * 0.3, b * 0.515); g.fill(); g.fillStyle = "#2a1d14"; fit(g, "for stealing fish", a / 2, b * 0.76, a * 0.7, b * 0.06, SERIF, "700"); fit(g, sign("$500 REWARD"), a / 2, b * 0.88, a * 0.8, b * 0.1, SANS, "900"); });
  paper(0.45, 0.74, 0.58, 0.42, "#d5e4ee", -0.02, (a, b) => { g.fillStyle = "#22344f"; fit(g, sign("NEIGHBORHOOD WATCH"), a / 2, b * 0.2, a * 0.84, b * 0.16, SANS, "900"); g.beginPath(); g.moveTo(a * 0.24, b * 0.6); g.quadraticCurveTo(a * 0.5, b * 0.28, a * 0.76, b * 0.6); g.quadraticCurveTo(a * 0.5, b * 0.92, a * 0.24, b * 0.6); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(a * 0.5, b * 0.6, b * 0.13, 0, 7); g.fill(); g.fillStyle = "#7a2530"; g.beginPath(); g.arc(a * 0.5, b * 0.6, b * 0.07, 0, 7); g.fill(); }, "#d9a53a");
  paper(0.15, 0.84, 0.5, 0.26, "#eec9bb", 0.035, (a, b) => { g.fillStyle = "#7a2530"; fit(g, sign("Lost & Found"), a / 2, b * 0.42, a * 0.84, b * 0.26, SERIF, "700"); fit(g, "Ask at the front desk", a / 2, b * 0.72, a * 0.8, b * 0.16, SANS, "700"); }, "#22344f"); paper(0.8, 0.83, 0.46, 0.26, "#fffdf6", -0.045, (a, b) => { g.fillStyle = "#22344f"; fit(g, sign("Open 24/7"), a / 2, b * 0.54, a * 0.84, b * 0.36, SANS, "900"); });
};
