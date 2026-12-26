// Lucia’s Trattoria. The family turned a warehouse into a restaurant.
// The window counter, the cooks, the long family table and the seats are the game's.
import type { Spot } from "@/game/real/folk";
import { restroom } from "@/game/real/rooms/art";
import { caneChair, banquette, basket, cafeTable, framed, IRON, BRASS, shelf, socket, table, WHITE, WOODS } from "@/game/real/rooms/furniture";
import { HAND, SERIF, inner, painted, plaque } from "@/game/real/rooms/letters";
import { heap } from "@/game/real/rooms/food";
import { chopping, domeOven, hanging, hood, pan, range, stack, stockpot } from "@/game/real/rooms/eat";
import { ceiling, door, entrance, fan, floor, wall } from "@/game/real/rooms/parts";
import { dish } from "@/game/real/rooms/shapes2";
import type { Kit } from "@/game/real/kit";
import { hex, mul, type Draw, type RGB, type RoomSet, type RoomSpec } from "@/game/real/rooms/set";
import { beam, hooks, pillar, radio } from "@/game/real/rooms/house";
import { cardReader, clipboard, codeStand, cloth, crates as sodas, extinguisher, papers, receipts, register, rubberMat, sandMat, wallFan } from "@/game/real/rooms/details";
import { rod, round, soft, turned } from "@/game/real/rooms/shapes";
import { HARBOR as C, sash, milkPendant, brassSconce } from "../maple/in-parts";
import { coastMap, shipPainting } from "../maple/in-art";
import { asters, hydrangeas } from "../maple/in-garden";
import { houseWine, drinks, laid, menus, paint, pantry, service, slate, specials, tipScreen } from "../maple/r-trattoria";

const SAND=C.cream, CREAM=C.chalk, OX=hex("#74352b"), RED=C.madder, LINEN=C.cream, SAGE=C.fir, OCHRE=hex("#cf9440"), TOP=C.oak, CANE=C.walnut;

export const trattoria: RoomSpec = {
  id: "trattoria", face: "n", h: 4.5, views: { front: 15, back: 9 }, day: 8, polish: 0.5, deep: 0.12, steam: [[-3.32, 1.16, -7.86, 0.7, 1.3, 0.28], [-1.5, 1.2, -9.95, 0.5, 0.9, 0.2]],
  *build(R) {
    const { k, w, d, h } = R;
    // ---- the shell. The pass to the kitchen: x 3.3 to 10.4 on the back wall
    yield; const inn=entrance(R,{frame:C.walnut,leaf:OX,h:2.6,mat:null}), PX=3.3,PW=7.1,P={x:PX,y:1.02,w:PW,h:1.62};
    yield; const yardWindow={x:14.55,y:1.25,w:2.9,h:2.5}, street=[1.35,4.1,11.75,14.5].map(x=>({x,y:.62,w:2.15,h:2.75})), niche={x:2.45,y:.95,w:2.7,h:2.35,blind:.3};
    yield; const L={mat:"oldBrick",tint:[.91,.945,.93] as RGB,skirt:{h:.12,tint:C.walnut,mat:"oak"},crown:null,dado:{h:1.1,tint:SAGE,mat:"beadboard",rail:SAGE}};
    yield; wall(R,"back",[P,yardWindow],L); yield; wall(R,"left",[niche],L); yield; wall(R,"right",[],L); yield; wall(R,"front",[inn,...street],L);
    yield; sash(R,"back",yardWindow,{pairs:2,sill:.075});
    yield; for(const q of street) sash(R,"front",q,{pairs:2,sill:.12});
    yield; floor(R,"floorboards",{tint:hex("#805f49"),rot:true});
    yield; ceiling(R, { tint: mul(CREAM, 1.75), mat: "plaster" }); for (let i = 0; i < 15; i++) { const z = -d / 2 + 0.5 + (i * (d - 1)) / 14; k.box("oak", 0, h - 0.185, z + Math.sin(i * 1.3) * 0.02, w - 0.004, 0.18, 0.135 + (i % 3) * 0.012, { tint: mul(C.walnut, 0.85 + (i % 4) * 0.12), lm: 8, off: [i * 1.7, i * 0.3], bevel: 0.012, skip: "tew" }); }
    yield; yield* kitchen(R, PX, PW, P.y, P.h);
    // ---- four posts of old wood carry two beams under the joists: the house was a warehouse once
    yield; for (const x of [-5.62, 5.66]) { for (const [a, b] of [[-7, -2.4], [-2.4, 1.2], [1.2, 7]]) beam(k, [x, h - 0.39, a], [x, h - 0.39, b], 0.24, C.walnut, "oak"); for (const z of x < 0 ? [-2.0, 1.05] : [-2.55, 1.25]) { pillar(k, x, z, h - 0.39, { along: "z", wood: C.walnut, mat: "oak" }); R.solids.push([x - 0.18, z - 0.18, x + 0.18, z + 0.18]); } }
    // The oak front of the pass.
    yield; R.wall("back", () => {
      k.box("beadboard",PX+PW/2,.12,.021,PW+.7,P.y-.14,.042,{tint:hex("#642c24"),lm:17,skip:"bn"});
      for(const x of [PX-.175,PX+PW+.175]) k.box("oak",x,P.y,.041,.35,P.h,.084,{tint:C.cream,lm:10,bevel:.01,skip:"nbt"});
      k.box("oak", PX + PW / 2, P.y + P.h - 0.008, 0.02, PW + 1.0, 0.27, 0.3, { tint: C.cream, lm: 11, bevel: 0.02, skip: "" }); k.box("boards", PX + PW / 2, P.y - 0.02, 0.06, PW + 0.02, 0.055, 0.8, { tint: C.walnut, lm: 22, bevel: 0.014, skip: "" }); for (let i = 0; i < 6; i++) k.at(PX + 0.3 + (i * (PW - 0.6)) / 5, 0, 0, 0, () => { k.box("steel", 0, P.y - 0.32, 0.046, 0.03, 0.3, 0.008, { tint: BRASS, lm: 2, skip: "n" }); k.tube("steel", [[0, P.y - 0.3, 0.048], [0, P.y - 0.03, 0.36]], 0.009, 6, { tint: BRASS, lm: 2 }); });
      k.rect("pic",[PX+PW/2-2.37,2.973,.006],[4.36,0,0],[0,1.105,0],{pic:R.pic(4.54,1.105,paint,310),lm:11,noCast:true});
      framed(k,12.35,2.19,2.16,1.83,R.pic(2.16,1.83,slate,360),C.walnut,{f:.063});
      for (const x of [11.7, 13.0]) { k.tube("brass", [[x, 3.42, 0.01], [x, 3.46, 0.12], [x, 3.42, 0.26]], 0.008, 7, { tint: BRASS, lm: 1 }); k.lathe("brass", x, 3.34, 0.26, [[0.075, 0], [0.078, 0.01], [0.03, 0.09], [0, 0.1]], 16, { tint: BRASS, lm: 3 }); k.lathe("glow", x, 3.352, 0.26, [[0.05, 0], [0.001, 0.004]], 12, { tint: [6, 4.6, 2.8], lm: 0.4, flip: true, noCast: true }); R.lamp([x, 3.32, 0.27], 7); }
      socket(k, 10.98, 1.25, "switch");
    });
    yield; door(R, "back", 1.9, 1.12, 2.25, OX, C.walnut); R.wall("back", () => { const y = 1.62; dish(k, "brass", 1.9, y, 0.044, [[0.155, 0.004], [0.155, 0.014], [0.19, 0.012], [0.19, 0]], 26, { tint: BRASS, lm: 4 }); dish(k, "glow", 1.9, y, 0.046, [[0.001, 0.0045], [0.155, 0.004]], 22, { tint: [0.30, 0.19, 0.085], lm: 0.5, noCast: true }); k.box("brass", 2.33, 0.95, 0.046, 0.07, 0.34, 0.006, { tint: BRASS, lm: 4, skip: "n" }); });
    yield; door(R, "right", 2.0, 0.95, 2.15, OX, C.walnut);
    // ---- stools along the pass
    yield; for (const [i, x] of [-5.05, -3.85, -2.65, -1.45, -0.25, 0.85].entries()) { barStool(k, x, -6.18, i * 0.6 + 0.2); R.solids.push([x - 0.2, -6.4, x + 0.2, -5.98]); } R.solids.push([-6.1, -7, 1.8, -6.5]);
    yield; yield* windowBar(R);
    // ---- the tables the game knows
    yield; const T: [number, number, string, RGB][] = [[-4, -3, "marble", TOP], [0, -3, "marble", TOP], [4, -3, "marble", TOP], [-4, 1, "marble", TOP], [4, 1, "marble", TOP], [0, 1.5, "marble", TOP], [6.5, -0.8, "marble", TOP]], Y = 0.77;
    yield; for (const [i, [x, z, m, t]] of T.entries()) { cafeTable(k, x, z, 0.55, { top: m, tint: t, h: Y,  iron: hex("#2c2622") }); const c = [RED, SAGE, SAGE, RED, SAGE, RED, SAGE][i]; caneChair(k, x, z + 0.86, Math.PI + 0.05 - i * 0.03, { seat: 0.485, pad: mul(c, 0.8), wood: CANE, cane: [.55,.39,.27], open: true }); caneChair(k, x + 0.01, z - 0.86, -0.06 + i * 0.04, { seat: 0.485, pad: c, wood: CANE, cane: [.55,.39,.27], open: true }); }
    // (two more for two, between them)
    yield; for (const [i, [x, z]] of [[-2, -1.0], [2, -1.0]].entries()) { cafeTable(k, x, z, 0.42, { top: "marble", tint: TOP, h: Y, edge: i ? "brass" : undefined, edgeTint: BRASS, iron: hex("#2c2622") }); for (const s of [-1, 1]) caneChair(k, x, z + s * 0.72, s > 0 ? Math.PI + 0.08 : -0.05, { seat: 0.485, wood: CANE, cane: [.55,.39,.27], open: true, pad: i ? SAGE : LINEN }); R.solids.push([x - 0.4, z - 1.08, x + 0.4, z + 1.08]); }
    yield; laid(R, Y);
    // ---- what this room has more: a bench along the left wall with small tables, one on the right, a big table by the window
    yield; R.wall("left", () => banquette(k, 6.1, 12.7, { d: 0.62, base: C.walnut, linen: hex("#35563b"), pillows: [C.walnut, SAGE, C.sage, hex("#b9aa8c"), OX, SAGE, C.sage] })); R.solids.push([-9, -5.7, -8.36, 0.9]);
    yield; for (const [i, z] of [-0.35, -2.4, -4.45].entries()) { cafeTable(k, -7.72, z, 0.41, { top: "marble", tint: TOP, h: Y, edge: i === 1 ? "brass" : undefined, edgeTint: BRASS, iron: hex("#2c2622") }); caneChair(k, -7.02, z + 0.02, -Math.PI / 2 + (i - 1) * 0.06, { pad: [SAGE, RED, LINEN][i], wood: CANE, cane: [.55,.39,.27], open: true }); R.solids.push([-8.13, z - 0.41, -7.31, z + 0.41], [-7.22, z - 0.22, -6.78, z + 0.24]); }
    yield; R.wall("right", () => banquette(k, 8.35, 11.75, { d: 0.62, base: C.walnut, linen: hex("#35563b"), pillows: [C.sage, hex("#b9aa8c"), SAGE] })); R.solids.push([8.36, 1.35, 9, 4.75]);
    yield; for (const [i, z] of [2.2, 3.95].entries()) { cafeTable(k, 7.72, z, 0.41, { top: "marble", tint: TOP, h: Y, edge: i ? "brass" : undefined, edgeTint: BRASS, iron: hex("#2c2622") }); caneChair(k, 7.02, z, Math.PI / 2 + 0.05, { pad: [RED, SAGE][i], wood: CANE, cane: [.55,.39,.27], open: true }); R.solids.push([7.31, z - 0.41, 8.13, z + 0.41], [6.8, z - 0.22, 7.24, z + 0.22]); }
    // (the big table by the window, for a family: old boards, a bench on one side, chairs that don't match on the other)
    yield; { const [x, z] = [4.1, 5.0]; table(k, x, z, 0, 2.5, 0.92, mul(C.walnut, 0.9), { h: Y }); k.box("oak", x, 0.42, z + 0.74, 2.2, 0.045, 0.3, { tint: mul(WOODS.dark, 1.2), lm: 12, bevel: 0.008, skip: "" }); for (const s of [-1, 1]) { k.box("oak", x + s * 0.85, 0, z + 0.74, 0.05, 0.42, 0.27, { tint: WOODS.dark, lm: 4, bevel: 0.006 }); } k.box("oak", x, 0.16, z + 0.74, 1.66, 0.05, 0.03, { tint: WOODS.dark, lm: 3 }); for (const [i, X] of [-0.82, 0.0, 0.82].entries()) caneChair(k, x + X, z - 0.8, [0.06, -0.04, 0.1][i], { pad: [RED, SAGE, LINEN][i], wood: [WOODS.honey, mul(WOODS.dark, 1.3), WOODS.honey][i] }); caneChair(k, x + 1.62, z + 0.02, -Math.PI / 2 + 0.05, { pad: OCHRE, wood: CANE, cane: [.55,.39,.27], open: true }); R.solids.push([x - 1.25, z - 1.06, x + 1.25, z + 0.95], [x + 1.25, z - 0.25, x + 1.86, z + 0.27]); }
    // Milk glass over the tables, brass at the wall.
    yield; const hang=(x:number,y:number,z:number,size:number,power:number)=>{
      let top=h;
      for(let i=0;i<15;i++) if(Math.abs(z+d/2-.5-i*(d-1)/14-Math.sin(i*1.3)*.02)<.09) top=h-.185;
      milkPendant(R,x,y,z,size,power,top);
    };
    yield; for(const [x,z] of T) hang(x,1.766,z,1.065,16);
    yield; for(const s of [-1,1]) hang(4.1+s*.62,1.74,5,1.01,14);
    yield; for(const z of [-.35,-2.4,-4.45]) hang(-7.75,1.8,z,.78,9);
    yield; for(const z of [2.2,3.95]) hang(7.75,1.8,z,.78,9);
    yield; fan(R, -2, -0.6, { drop: 0.7, blades: [0.09, 0.05, 0.03] }); yield; fan(R, 2, 3.4, { drop: 0.7, blades: [0.09, 0.05, 0.03] });
    // ---- by the door: Lucia's desk, a bench to wait on, plants
    yield; yield* desk(R); R.wall("front", () => { banquette(k, 13.35, 15.85, { d: 0.5, base: C.walnut, linen: hex("#35563b"), pillows: [SAGE, OCHRE], back: false }); }); R.solids.push([-6.85, 6.45, -4.35, 7]);
    yield; hydrangeas(k,-8.35,0,-6.4,3.1,32);
    yield; for(const x of [-8,8]) hydrangeas(k,x,0,5.5,2.5,x+15);
    yield; R.lamp([6.9,2.5,-6.2],34,[1,.95,.86],.5);
    yield; for(const x of [-4.3,-1.6,1.4]) R.lamp([x,2.3,-5.1],13,[1,.9,.76],.4);
    yield; R.solids.push([-8.75,-6.75,-8.15,-6.15]);
    yield; specials(R);
    yield; R.solids.push([-3.12,3.7,-2.38,4.4]); yield; sandMat(k,0,6.35,1.9,.75); yield; rubberMat(k,-3.4,-8.35,1.4,.6);
    yield; R.wall("back",()=>papers(R,.72,1.62,3,4,{notes:["Order\n10 lb flour","Firewood\nThursday","Shifts\nM Tu W Th F"]}));
    yield; R.wall("front",()=>extinguisher(R,3.8));
    yield; R.wall("left",()=>{
      // Bottles and a pair of views from the town.
      // Pale boards behind the bottles keep their necks visible deep in the recess.
      k.rect("oak",[2.45,.95,-.294],[2.7,0,0],[0,2.35,0],{tint:C.pine,lift:[2.6,2.4,2.15],lm:9});
      for(const X of [2.4,5.2]) k.box("oak",X,.91,.023,.1,2.44,.05,{tint:C.walnut,lm:6,bevel:.005});
      for(const x of [2.468,5.132]) k.box("oak",x,.95,-.145,.04,2.35,.298,{tint:C.oak,lm:7});
      for(let j=0;j<=5;j++) {
        const Y=.997+j*.462;
        k.box("oak",3.8,Y-.048,-.122,2.7,.048,.347,{tint:C.oak,lm:8,bevel:.006,skip:"n"});
        if(j<5) k.with({lift:[2.6,2.5,2.35]},()=>{
          for(let i=0;i<14;i++) if((i*3+j)%7!==0) houseWine(R,2.62+.182*i,Y,-.121,(i+j*7)%6);
        });
      }
      shipPainting(R,8.05,2.25,1.9,1.2,15); coastMap(R,11.15,2.2,1.35,.93);
      for(const x of [6.45,9.65,12.55]) brassSconce(R,x,2.1,.94);
    });
    yield; R.wall("right", () => {
      k.at(0, 0, 0.034, 0, () => framed(k, 2.0, 1.62, 0.26, 0.26, R.pic(0.26, 0.26, restroom("Restroom", "#f3e6cd", "#7a2a22"), 560), C.walnut, { f: 0.016 })); k.box("oak", 2.0, 2.38, 0.03, 0.74, 0.2, 0.03, { tint: C.walnut, lm: 8, bevel: 0.005, skip: "n" }); k.rect("pic-lit", [1.66, 2.4, 0.0462], [0.68, 0, 0], [0, 0.16, 0], { pic: inner(R.pic(0.68, 0.16, painted("Restroom", "#f5e6c8", SERIF, "700"), 460)), lm: 0.5, noCast: true, tint: [0.3, 0.3, 0.3] });
      menus(R); brassSconce(R,3.2,2.15,.88); brassSconce(R,12,2.1,.92);
      wallFan(k,6.3,3.05,{tint:hex("#d9d2bd")}); hooks(k,.62,1.72,4); sideboard(R,7.15);
    });
    yield; R.wall("front",()=>{for(const [i,q] of street.entries()) asters(k,q.x+(i%2?.28:1.8),.625,.05,1,11+i);});
  },
  people: folk(),
};

/** A stool at the pass: a round seat of leather on a slim wooden frame, 0.68 high. */
function barStool(k: Kit, x: number, z: number, a: number) { const h = 0.68; k.at(x, 0, z, a, () => { for (let i = 0; i < 4; i++) { const b = (i * Math.PI) / 2 + 0.785, c = Math.cos(b), s = Math.sin(b); turned(k, "oak", [c * 0.2, 0, s * 0.2], [c * 0.13, h - 0.05, s * 0.13], [[0.012, 0], [0.018, 1]], 8, { tint: C.walnut, lm: 5 }); } k.grid("brass", [0, 1, 2, 3, 4, 5, 6].map((j) => { const b = (j / 6) * Math.PI * 2; return Array.from({ length: 21 }, (_, i): [number, number, number] => { const c = (i / 20) * Math.PI * 2, r = 0.178 + Math.cos(b) * 0.008; return [Math.cos(c) * r, 0.22 + Math.sin(b) * 0.008, Math.sin(c) * r]; }); }), { tint: BRASS, lm: 3, flip: true }); round(k, "oak", 0, h - 0.055, 0, 0.175, 0.025, { tint: C.walnut, lm: 6, seg: 24 }); soft(k, "leather", 0, h - 0.032, 0, 0.37, 0.065, 0.37, { tint: hex("#9c5730"), lm: 11, e: 1, ev: 0.5, seg: 24, rows: 7 }); }); }

/** The open kitchen with the wood oven and copper pots. */
function* kitchen(R: RoomSet, PX: number, PW: number, y0: number, ph: number): Generator<void, void> {
  const k = R.k, x0 = PX - 0.5, x1 = PX + PW + 0.5, z0 = -0.32, z1 = -3.15, H = 3.05, W = x1 - x0, D = z0 - z1, cx = (x0 + x1) / 2;
  yield; R.wall("back", () => {
    k.rect("stone", [x0, 0, z0], [W, 0, 0], [0, 0, -D], { lm: 9, noCast: true }); k.rect("plaster", [x0, H, z1], [W, 0, 0], [0, 0, D], { tint: CREAM, lm: 9 }); k.rect("paintedBrick", [x0, 0, z1], [W, 0, 0], [0, H, 0], { tint: C.cream, lm: 14 }); k.rect("plaster", [x0, 0, z0], [0, 0, -D], [0, H, 0], { tint: mul(SAND, 0.72), lm: 9 }); k.rect("plaster", [x1, 0, z1], [0, 0, D], [0, H, 0], { tint: mul(SAND, 0.72), lm: 9 });
    // (the wall's own back, seen from in there, and what keeps the light in)
    for (const [a, b, c, e] of [[x0, 0, W, y0], [x0, y0 + ph, W, H - y0 - ph], [x0, y0, 0.5, ph], [x1 - 0.5, y0, 0.5, ph]]) k.rect("plaster", [a + c, b, z0 - 0.002], [-c, 0, 0], [0, e, 0], { tint: SAND, lm: 4 }); const q = { tint: [0.3, 0.3, 0.3] as RGB, lm: 0.05 }; k.box("hood", cx, -0.3, (z0 + z1) / 2 - 0.1, W + 0.4, H + 0.6, D + 0.2, { ...q, skip: "s" });
    // the cooker and the counters along the back
    range(k, cx + 0.45, z1 + 0.38, 0, 1.7); k.at(0, 0, z1, 0, () => hood(k, cx + 0.45, 2.05, 1.9, 0.8, H, { tint: CREAM, rim: C.walnut })); for (const [a, b] of [[cx - 1.75, cx - 0.42], [cx + 1.32, x1 - 0.02]]) { const m = (a + b) / 2, l = b - a; k.box("oak", m, 0.1, z1 + 0.32, l, 0.76, 0.6, { tint: C.walnut, lm: 6, skip: "bn", bevel: 0.006 }); k.box("marble", m, 0.86, z1 + 0.33, l, 0.04, 0.66, { tint: hex("#efe7d8"), lm: 12, bevel: 0.006, skip: "" }); }
    pantry(R,cx+1.695,.9,z1+.171);
    const oven=k.pieces.length;
    domeOven(k, x0 + 1.05, z1 + 1.05, 0.62, (p, q2, c) => R.lamp(p, q2 * 1.4, c), { base: [1,1,1] });
    for(const p of k.pieces.slice(oven)) if(p.mat==="zellige") p.mat="oldBrick";
    stockpot(k, cx + 0.05, 0.92, z1 + 0.2, 0.15, 0.24, { tint: [0.86, 0.42, 0.22], fill: hex("#a8571f") }); stockpot(k, cx + 0.45, 0.92, z1 + 0.22, 0.12, 0.16, { mat: "lacquer", tint: hex("#d8602f"), lid: true, rot: 0.4 }); pan(k, cx + 0.44, 0.92, z1 + 0.54, 0.14, 1.1, { tint: [0.1, 0.1, 0.1], fill: hex("#8c3a16") }); round(k, "steel", cx + 0.92, 0.92, z1 + 0.52, 0.19, 0.012, { tint: [0.06, 0.06, 0.062], lm: 6, seg: 26 }); stockpot(k, cx + 0.9, 0.92, z1 + 0.2, 0.11, 0.2, { lid: true, rot: 1.2, tint: [0.8, 0.81, 0.82] });
    hanging(k,cx-.35,cx+1.25,1.93,z1+.76,3,{up:.14});
    k.at(0,0,z1,0,()=>{
      for(const [a,b] of [[cx+1.6,x1-.12],[cx-1.75,cx-.72]]) {
        for(const y of [1.5,1.95]) shelf(k,(a+b)/2,y,b-a,.24,C.walnut,{iron:BRASS});
        for(let i=0;i<Math.floor((b-a)/.28);i++) stack(k,a+.166+i*.28,1.5,.126,.112,8+i%6,i%3?C.putty:C.fir);
        for(let i=0;i<Math.floor((b-a)/.185);i++) houseWine(R,a+.112+i*.185,1.95,.127,(i*i)%5);
      }
    });
    // the long table behind the pass: what is being got ready
    k.box("rubber", cx + 0.6, 0, z0 - 0.52, W - 2.5, 0.06, 0.46, { tint: [0.03, 0.03, 0.03], lm: 3 }); k.box("brushed", cx + 0.6, 0.06, z0 - 0.52, W - 2.4, 0.82, 0.56, { tint: [0.82, 0.83, 0.84], lm: 5, bevel: 0.006 }); k.box("marble", cx + 0.6, 0.88, z0 - 0.52, W - 2.3, 0.045, 0.64, { tint: hex("#efe7d8"), lm: 16, bevel: 0.008, skip: "" }); const zt = z0 - 0.52, Y = 0.925;
    chopping(k,cx-.72,Y,zt-.02,.2,hex("#cb3923"),2); chopping(k,cx+1.35,Y,zt,-.15,hex("#66813a"),7);
    // The ladle follows a small circle at the centre of this pot.
    stockpot(k,cx+.43,Y,zt-.05,.171,.171,{tint:[.68,.7,.72],fill:hex("#ab4220")});
    for(const X of [cx-.195,cx+2.3]) {
      basket(k,X,Y,zt-.024,.18,.063);
      heap(k,X,Y+.02,zt-.024,.119,"tomato",{seed:5,layers:2});
    }
    stockpot(k, cx - 1.12 - 0.05, 0.925, z0 - 0.54, 0.2, 0.26, { tint: [0.62, 0.63, 0.64], fill: hex("#a8571f") });
    // The orders hung from the rail, and dishes ready to go out.
    const yp=y0+.035,zp=-.02;
    service(R,PX,yp);
    for (let i = 0; i < 5; i++) { const x = PX + 0.8 + i * 1.375, y = y0 + 1.08; k.tube("rubber", [[x, y + 0.12, zp], [x, y0 + ph, zp]], 0.0035, 5, { tint: IRON, lm: 0.6 }); k.lathe("brass", x, y, zp, [[0.115, 0], [0.118, 0.008], [0.085, 0.07], [0.03, 0.115], [0.022, 0.15]], 22, { tint: [0.86, 0.45, 0.24], lm: 6 }); k.lathe("glow", x, y + 0.012, zp, [[0.075, 0], [0.001, 0.02]], 14, { tint: [6.5, 4.4, 2.2], lm: 0.4, flip: true, noCast: true }); R.lamp([x, y - 0.02, zp], 6); }
    for (const [x, z] of [[cx - 1.6, -1.6], [cx + 1.9, -1.7], [cx + 0.2, -1.5]]) { k.lathe("glow", x, H - 0.03, z, [[0.14, 0], [0.001, 0.001]], 20, { tint: [3.8, 3.2, 2.5], lm: 0.5, flip: true, noCast: true }); k.lathe("brass", x, H - 0.032, z, [[0.14, 0], [0.16, 0], [0.16, 0.032]], 22, { tint: BRASS, lm: 2, flip: true }); R.lamp([x, H - 0.1, z], 10, [1, 0.84, 0.66], 0.12); }
  });
}
// The counter beneath the window.
function* windowBar(R:RoomSet): Generator<void, void> {
  const k = R.k, x = 7.4, z = -6.55, W = 3.0, D = 0.7, F = z + D / 2, T = 1.02; k.box("raisedPanel", x, 0.08, z - 0.02, W - 0.02, T - 0.14, D - 0.04, { tint: C.walnut, lm: 14, skip: "tbn" }); k.box("rubber", x, 0, z - 0.03, W - 0.12, 0.08, D - 0.14, { tint: [0.03, 0.02, 0.02], lm: 3 }); k.box("boards", x, T - 0.055, z, W + 0.1, 0.055, D + 0.08, { tint: C.walnut, lm: 22, bevel: 0.012, skip: "" }); for (const s of [-1, 1]) k.box("brass", x + s * (W / 2 - 0.004), 0.08, F - 0.022, 0.014, T - 0.135, 0.014, { tint: BRASS, lm: 2 });
  yield; drinks(R,x,T,z);
}

function* desk(R: RoomSet): Generator<void, void> {
  const k = R.k, x = -5.5, z = 4.2, T = 1.12; k.box("oak", x, 0.08, z, 0.8, T - 0.12, 0.5, { tint: WOODS.dark, lm: 5 }); for (let i = 0; i < 19; i++) { const X = x - 0.42 + i * 0.0467; for (const s of [-1, 1]) k.box("oak", X, 0.05, z + s * 0.268, 0.03, T - 0.09, 0.03, { tint: mul(C.walnut, 0.85 + (i % 3) * 0.1), lm: 6, bevel: 0.005, skip: "bt" + (s > 0 ? "n" : "s"), rot: true, off: [i, i * 0.7] }); } for (let i = 0; i < 11; i++) for (const s of [-1, 1]) k.box("oak", x + s * 0.418, 0.05, z - 0.235 + i * 0.047, 0.03, T - 0.09, 0.03, { tint: mul(C.walnut, 0.85 + (i % 3) * 0.1), lm: 6, bevel: 0.005, skip: "bt" + (s > 0 ? "w" : "e"), rot: true, off: [i, i] }); k.box("rubber", x, 0, z, 0.78, 0.06, 0.48, { tint: [0.03, 0.03, 0.03], lm: 3 }); k.box("marble", x, T - 0.04, z, 0.94, 0.04, 0.64, { tint: hex("#efe7d8"), lm: 20, bevel: 0.008, skip: "" });
  // the book, open
  yield; k.at(x + 0.04, T, z - 0.02, -0.12, () => { k.box("leather", 0, 0, 0, 0.44, 0.008, 0.3, { tint: OX, lm: 7, bevel: 0.002 }); for (const s of [-1, 1]) k.grid("pic", [0.14, -0.14].map((v) => [0, 0.25, 0.6, 1].map((u): [number, number, number] => { const e = s < 0 ? 1 - u : u; return [s * e * 0.205, 0.009 + Math.sin(Math.min(1, e * 1.4 + 0.12) * 2.6) * 0.014, v]; })), { pic: R.pic(0.2, 0.28, page(s), 1260, "page" + s), lm: 9 }); rod(k, "lacquer", [[0.1, 0.03, 0.02], [0.17, 0.032, 0.09]], 0.0035, { tint: hex("#1f3a5a"), lm: 1, steps: 1 }); });
  yield; k.lathe("brass", x - 0.36, T, z + 0.2, [[0.055, 0], [0.055, 0.01], [0.007, 0.018], [0.007, 0.26]], 18, { tint: BRASS, lm: 3 }); k.lathe("linen", x - 0.36, T + 0.23, z + 0.2, [[0.1, 0], [0.065, 0.13]], 20, { tint: [0.96, 0.88, 0.74], lm: 8 }); yield; soft(k, "glow", x - 0.36, T + 0.26, z + 0.2, 0.04, 0.05, 0.04, { tint: [5.5, 3.9, 2.1], lm: 0.4, e: 1, seg: 9, rows: 6, noCast: true }); R.lamp([x - 0.36, T + 0.29, z + 0.2], 4); yield; hydrangeas(k,x+.34,T,z+.17,.86,13); for (let i = 0; i < 4; i++) k.box("leather", x - 0.37, T + i * 0.009, z - 0.14, 0.18, 0.009, 0.27, { tint: mul(OX, 0.9 + (i % 2) * 0.2), lm: 6, bevel: 0.002 });
  yield; k.rect("pic",[x-.454,T+.0366,z-.01],[.168,0,0],[0,0,-.251],{pic:R.pic(.168,.251,plaque("Lucia’s\nDinner","#722c21","#efd7a7",{font:SERIF,size:.21,sub:.11}),1180),lm:7,noCast:true});
  yield; k.box("oak",x,0,z,.86,.084,.55,{tint:C.walnut,lm:6,bevel:.006});
}
const page=(s:number):Draw=>(g,w,h)=>{
  g.fillStyle="#f7efdd"; g.fillRect(0,0,w,h); g.fillStyle="#7a2a22"; g.font="700 "+h*.055+"px "+SERIF;
  g.fillText(s<0?"Reservations":"Walk-ins",w*.1,h*.09);
  g.strokeStyle="rgba(90,60,40,.35)"; g.lineWidth=1;
  const rows=s<0?["5:15   Baker • 5","5:30   Kit • 2","6:00   Cook • 4","7:15   Ava • 2","7:30   Nora • 3"]:["5:30   Sam • 2","5:45   Jules • 6","6:15   Lee • 2","6:25   Ellis • 8",""];
  rows.forEach((t,i)=>{
    const y=h*(.2+i*.145);
    g.beginPath(); g.moveTo(w*.08,y+h*.03); g.lineTo(w*.94,y+h*.03); g.stroke();
    g.fillStyle="#24406a"; g.font=h*.058+"px "+HAND; g.fillText(t,w*.1,y,w*.84);
  });
};
/** A low cupboard against the right wall with plates, cloths and flowers. */
function sideboard(R: RoomSet, x: number) { const k = R.k, w = 1.35, T = 0.86; k.box("oak", x, 0.14, 0.22, w, T - 0.17, 0.4, { tint: C.walnut, lm: 10, skip: "n", bevel: 0.008 }); k.box("marble", x, T - 0.03, 0.225, w + 0.05, 0.03, 0.43, { tint: hex("#efe7d8"), lm: 16, bevel: 0.006, skip: "" }); for (const s of [-1, 1]) { k.box("raisedPanel", x + s * 0.325, 0.2, 0.423, 0.57, T - 0.3, 0.012, { tint: C.walnut, lm: 9, skip: "n" }); for (const e of [-1, 1]) turned(k, "oak", [x + s * (w / 2 - 0.09), 0, 0.22 + e * 0.13], [x + s * (w / 2 - 0.09), 0.14, 0.22 + e * 0.13], [[0.014, 0], [0.022, 1]], 8, { tint: WOODS.dark, lm: 2 }); soft(k, "brass", x + s * 0.06, 0.5, 0.435, 0.024, 0.024, 0.024, { tint: BRASS, lm: 1, e: 1, seg: 9, rows: 5 }); } stack(k, x - 0.54, T, 0.2, 0.105, 11, WHITE); register(R, x - 0.14, T, 0.21, 0, { tint: [0.72, 0.68, 0.6], lines: ["Table 4","2 × Tiramisu|18","1 × Red wine|11","1 × Tap water|0"] }); receipts(R, x + 0.17, T, 0.2, 0.06); cardReader(k, x + 0.29, T, 0.32, -0.3); tipScreen(R,x+.29,T,.32); hydrangeas(k,x+.51,T,.21,1.13,9); R.solids.push([8.55, -0.55, 9, 0.85]); shelf(k, 6.0, 1.42, 0.62, 0.2, C.walnut); radio(k, 5.93, 1.42, 0.11, 0.05); codeStand(R, 6.22, 1.42, 0.12, -0.1, "Menu"); clipboard(R, 5.98, 1.12, 0.012, 0, { hang: true, title: "Orders" }); sodas(k,5.95,.24,.1,C.fir,2,{full:true}); R.solids.push([8.5, -1.3, 9, -0.8]); sodas(k, 3.05, 0.24, 0.04, C.fir, 3, { full: true, glass: [0.1, 0.02, 0.01] }); R.solids.push([8.6, -4.2, 9, -3.7]); cloth(k, x + 0.33, T, 0.13, 0.4, hex("#c9785a")); }

/** Who is here: the game's five diners, and nine more. */
function folk(): Spot[] {
  const S = 0.45, g = (who: string, x: number, z: number, rot: number, o: Partial<Spot> = {}): Spot => ({ who, x, z, rot, move: "sit", t: Math.abs(x * 3.1 + z * 1.7), ...o });
  return [
    g("ana", -4, -2.14, Math.PI, { busy: { do: "talk" }, seat: S, move: "sitTalk", wear: { top: "#efe6d4", bottom: "#7a3b2a", hair: "#2b1d16", skin: "#a8714b" } }), g("rene", -4, -3.86, 0, { busy: { do: "eat" }, seat: S, move: "sit", wear: { top: "#3f6f73", bottom: "#d8c8a8" } }),
    g("chema", 4, 1.86, Math.PI, { busy: { do: "drink", thing: "glass" }, seat: S, move: "sit", wear: { top: "#f3ede0", bottom: "#35506e", skin: "#9c6846" } }), g("pili", 4, 0.14, 0, { busy: { do: "talk" }, seat: S, move: "sitTalk", wear: { top: "#d2553f", bottom: "#efe4d2", skin: "#a36c47" } }), g("nacho", 0, -2.14, Math.PI, { busy: { do: "eat" }, seat: S, move: "sit", wear: { top: "#d9d2bd", bottom: "#4a3a30" } }),
    // on the bench and at the small tables
    g("sophie", -8.48, -0.35, Math.PI / 2, { busy: { do: "menu" }, seat: 0.44, move: "sit", wear: { top: "#8b9a76", hair: "#1f1a17" } }), g("luis", -7.02, -0.33, -Math.PI / 2, { busy: { do: "talk" }, seat: 0.42, move: "sitTalk", wear: { top: "#d9a24e", bottom: "#2f4656" } }), g("maggie", -8.48, -4.45, Math.PI / 2, { busy: { do: "drink", thing: "glass", tint: "#b8324a" }, seat: 0.44, move: "sit", wear: { top: "#e8ddc8", bottom: "#5f6f5a" } }), g("rosa", 8.48, 3.95, -Math.PI / 2, { busy: { do: "eat" }, seat: 0.44, move: "sit", wear: { top: "#f3ede0" } }),
    // the family at the big table
    g("lucy", 3.28, 4.24, 0, { busy: { do: "talk" }, seat: 0.42, move: "sitTalk", wear: { top: "#f0e4d0", bottom: "#c98a62" } }), g("vinnie", 5.7, 5.02, -Math.PI / 2, { busy: { do: "round" }, seat: 0.42, move: "sit", wear: { top: "#5a7f86", bottom: "#cdbb98" } }), g("dot", 4.1, 4.24, 0, { busy: { do: "eat" }, seat: 0.42, move: "sit", wear: { top: "#b9643f", bottom: "#2f4656" } }), g("ana", 3.42, 5.74, Math.PI, { busy: { do: "talk" }, seat: 0.42, move: "sit", wear: { top: "#d9b36a", bottom: "#5a3a4a", hair: "#3a2a22" } }), g("luis", 4.72, 5.74, Math.PI, { busy: { do: "eat" }, seat: 0.42, move: "sitTalk", wear: { top: "#e6ddc9", bottom: "#4a5a48", skin: "#9a6a48" } }),
    // at the pass
    g("mark", -3.85, -6.18, Math.PI, { busy: { do: "round" }, seat: 0.62, move: "sit", wear: { top: "#f2ead8", bottom: "#4a5a6a" } }), g("tona", 0.85, -6.18, Math.PI, { busy: { do: "eat" }, seat: 0.62, move: "sit" }),
    // the cooks, and somebody waiting by the door
    g("st_polo", -1.9, -7.98 - 0.55, 0.1, { busy: { do: "stir", at: [-1.72, 1.034, -7.89] }, move: "hip", wear: { top: "#f4f1e8", bottom: "#2e2a28" } }), g("mrs_lee", 1.05, -7.98 - 0.6, 0.2, { busy: { do: "chop" }, move: "wait", wear: { top: "#f4f1e8", bottom: "#4b2a24" } }), g("sophie", 7.0, -5.72, Math.PI - 0.3, { busy: { do: "phone", also: "bag", alsoTint: "#7a4a2c" }, move: "wait", wear: { top: "#d8e0da", bottom: "#a85f3e", hair: "#3b2618" } }),
    g("ines", -2, -0.28, Math.PI, { busy: { do: "eat" }, seat: S, move: "sit", wear: { top: "#d8c39c", bottom: "#4a5a48" } }), g("rene", -2, -1.72, 0, { busy: { do: "talk" }, seat: S, move: "sitTalk", wear: { top: "#a9b79a", bottom: "#4a3a30", skin: "#9a6a48" } }),
  ];
}
