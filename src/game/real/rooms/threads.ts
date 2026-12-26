// Threads, Main Street. The old sewing table still stands by the window display.
import type { Spot } from "@/game/real/folk";
import { rng } from "@/game/real/kit";
import { paperBag, sewing } from "@/game/real/rooms/clothes";
import { leaves } from "@/game/real/rooms/boughs";
import { camera, cardReader, deskThings, exitSign, extinguisher, handCard, papers, powerStrip, receipts, register } from "@/game/real/rooms/details";
import { BRASS, basket, framed, jar, minisplit, posy, pot, rattanChair, socket, spots, table } from "@/game/real/rooms/furniture";
import { glassIn, mirrors } from "@/game/real/rooms/mirrors";
import { fig, within } from "@/game/real/rooms/greens";
import { carton, ladder } from "@/game/real/rooms/home";
import { onTop } from "../maple/r1-surfaces";
import { cablePort, payment } from "../maple/r1-payment";
import { SERIF, menu, plaque, sign } from "@/game/real/rooms/letters";
import { gooseneck } from "@/game/real/rooms/machines";
import { ceiling, curtain, curtainRod, door, entrance, fan, floor, wall } from "@/game/real/rooms/parts";
import { hex, mul, type RGB, type RoomSpec, type V3 } from "@/game/real/rooms/set";
import { rod, round, soft, turned } from "@/game/real/rooms/shapes";
import { HARBOR as C, brassSconce, milkPendant, sash } from "../maple/in-parts";
import { shipPainting, priceCard } from "../maple/in-art";
import { display, folded, flannel, checkout, jeans, racks, sweaterStack, runner, onHanger, shoes } from "../maple/r-threads";

const LIME = C.chalk, OAK = hex("#a67e59"), BRONZE = hex("#2b2622"), STONE = hex("#e1d6c4"), LINEN = C.cream, RUST = hex("#95513b"),
  WINE = hex("#87303c"), GOLD = hex("#dfad38"), SAND = hex("#c3ad90"), INDIGO = C.navy, SAGE = C.fir, ROSE = hex("#d1a499"), CREAM = C.chalk, SKY = hex("#718697");
const P = Math.PI, at = (who: string, x: number, z: number, rot: number, move: string, wear: Spot["wear"], more: Partial<Spot> = {}): Spot => ({ who, x, z, rot, move, calm: 0.8, t: (x * 7 + z * 3 + 50) % 9, wear, ...more });
const people: Spot[] = [
  at("pili", -4.35, 0.32, P - 0.2, "hip", { top: "#efe6d4", bottom: "#b9694a" }), at("rene", 6.72, -3.2, P / 2, "shift", { top: "#7f93a0", bottom: "#d8cbb2" }), at("ana", 0.55, 1.5, P, "hip", { top: "#d9a04a", bottom: "#efe4d2" }), at("lucy", 1.6, 1.62, -P + 0.55, "talkA", { top: "#efe6d4", bottom: "#2f4f6b" }),
  at("frank", 6.05, 2.46, P, "sit", { top: "#a7b596", bottom: "#5a4a3c" }, { seat: 0.455 }), at("maggie", -7.06, -1.9, P / 2, "sitTalk", { top: "#c98263", bottom: "#efe4d0" }, { seat: 0.4 }), at("ines", 6.75, -0.98, P / 2, "hip", { top: "#8f2f45", skin: "#a8734b" }), at("luis", -5.35, 3.78, 0.35, "shift", { top: "#f2ead8", bottom: "#5f6a56" }), at("sophie", -2.3, -4.75, P, "wait", { top: "#7fa0a6", bottom: "#e6dcc8" }), at("beto", -6.3, 1.95, P + 0.25, "shift", { top: "#e6dcc8", bottom: "#3a4048" }),
];

export const threads: RoomSpec = {
  id: "threads", face: "n", h: 4.6, views: { front: 15, back: 11 }, people, day: 8, exposure: 4.6, outside: 1.6, deep: -0.05, polish: 0.76,
  *build(R) {
    mirrors(R); const { k, w, d } = R, IN = [-w / 2, -d / 2, w / 2, d / 2], lamp = (p: V3, q: number) => R.lamp(p, q);
    // Sashes looking into the yard and a clerestory over the sweaters.
    yield; const inn = entrance(R, { frame: OAK, leaf: OAK, h: 2.7, mat: hex("#a8865c") }), shop = [{ x: 3.3, y: 0.55, w: 2.4, h: 2.75 }, { x: 10.32, y: 0.55, w: 4.6, h: 2.75 }], garden = [{ x: 0.55, y: 0.55, w: 1.85, h: 3.2 }, { x: 14.4, y: 0.55, w: 1.25, h: 3.2 }], band = { x: 3.3, y: 3.52, w: 5.4, h: 0.72 }, L = { tint: hex("#c1c5b6"), mat: "plaster", skirt: { h: 0.1, tint: mul(LIME, 0.86), mat: "plaster" } }, OLD: RGB = C.walnut;
    yield; wall(R, "back", [...garden, band], L); yield; wall(R, "left", [], L); yield; wall(R, "right", [], L); yield; wall(R, "front", [inn, ...shop], L); for (const [i, q] of [inn, ...shop].entries()) yield* leaves(R, "front", q, { seed: 21 + i, open: 0.5 , gaps: 1, far: true });
    yield; for (const q of garden) sash(R,"back",q,{pairs:1,sill:.12});
    yield; sash(R,"back",band,{pairs:5,lights:2});
    yield; for (const [i,q] of shop.entries()) sash(R,"front",q,{pairs:i?4:2,lights:2});
    yield; for (const q of garden) { curtainRod(R, "back", q.x - 0.36, q.x + q.w + (q.x > 9 ? 0.3 : 0.36), 3.95, 0.13, BRASS); curtain(R, "back", q.x - 0.34, q.x + 0.06, 0.05, 3.93, LINEN, { out: 0.13 }); curtain(R, "back", q.x + q.w - 0.06, q.x + q.w + 0.28, 0.05, 3.93, LINEN, { out: 0.13 }); }
    yield; floor(R,"floorboards",{tint:hex("#805e46")});
    yield; ceiling(R,{mat:"boards",tint:C.chalk,beams:{gap:1.23,w:.165,h:.2,tint:hex("#795941"),uneven:.05}});
    yield; runner(k);

    // The sample wall beside the sewing machine, from navy through flax to cream.
    yield; R.wall("left", () => { const x0 = 2.75, x1 = 10.0, y0 = 0.5, y1 = 4.18, n = 156, r = rng(77), ramp: [number, RGB][] = [[0, INDIGO], [.16, SKY], [.32, SAGE], [.5, SAND], [.71, LINEN], [.83, CREAM], [.92, SKY], [1, INDIGO]], col = (t: number): RGB => { const i = Math.max(1, ramp.findIndex((q) => q[0] >= t)), [a, A] = ramp[i - 1], [b, B] = ramp[i], u = (t - a) / (b - a); return [0, 1, 2].map((c) => A[c] + (B[c] - A[c]) * u) as RGB; };
      for (let i = 0; i < 29; i++) { const a = x0 + ((x1 - x0) * i) / 29; k.rect("linen", [a, y0 + 0.07, 0.006], [(x1 - x0) / 29, 0, 0], [0, y1 - y0 - 0.1, 0], { tint: mul(col((i + 0.5) / 29), 0.95), lm: 12 }); }
      for (const y of [y0, y1 - 0.02]) { k.box("oak", (x0 + x1) / 2, y, 0.052, x1 - x0 + 0.24, 0.09, 0.1, { tint: OAK, lm: 9, bevel: 0.008, skip: "n" }); } for (let i = 0; i < n; i++) { const X = x0 + 0.02 + ((x1 - x0 - 0.04) * i) / (n - 1), t = Math.min(0.999, Math.max(0.001, i / (n - 1) + (r() - 0.5) * 0.07)), z = 0.05 + (i % 2) * 0.016; k.tube("wool", [[X, y0 + 0.085, z], [X + (r() - 0.5) * 0.004, (y0 + y1) / 2, z + 0.003], [X, y1 - 0.018, z]], 0.008 + r() * 0.0025, 5, { tint: mul(col(t), 1.0 + r() * 0.35), lm: 4 }); }
      papers(R, 10.72, 1.86, 3, 5, { w: .18, notes: ["Shorten hem\nThursday", "Pearl buttons\n½ inch", "Pick up\nSaturday"] });
      spots(k,x0+.3,x1-.3,4.3,1.1,-1,6,lamp,{power:10,up:.305});
      socket(k,1.9,.35); extinguisher(R,2.2); shipPainting(R,1.32,1.96,1.32,.81,4);
    });
    // the folding table before it, a chair for whoever waits
    yield; sewing(k, -6.72, 0.82, P, { cloth: WINE }); for (const x of [-7.07, -6.37]) k.tube("steel", [[x, 0.08, 0.8], [x, 0.15, 0.8]], 0.007, 6, { tint: [0.03, 0.03, 0.034], lm: 2 }); yield; folded(k, -7.02, 0.76, 0.92, 0.1, [INDIGO, SKY, CREAM], { w: 0.24, d: 0.2 }); { const [x, z] = [-6.62, 0.2]; k.lathe("oak", x, 0.44, z, [[0.001, 0], [0.15, 0], [0.165, 0.012], [0.16, 0.03], [0.001, 0.032]], 24, { tint: OLD, lm: 9 }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.5; turned(k, "oak", [x + Math.cos(a) * 0.17, 0, z + Math.sin(a) * 0.17], [x + Math.cos(a) * 0.1, 0.445, z + Math.sin(a) * 0.1], [[0.012, 0], [0.017, 0.5], [0.013, 1]], 8, { tint: OLD, lm: 3 }); } soft(k, "weave", x, 0.468, z, 0.31, 0.045, 0.31, { tint: SAGE, lm: 9, e: 1, ev: 0.6, seg: 20, rows: 5 }); }
    yield; basket(k, -7.42, 0, 0.42, 0.2, 0.26, [0.86, 0.68, 0.48]); for (let i = 0; i < 6; i++) k.at(-7.42 + Math.cos(i * 1.4) * 0.085, 0.01, 0.42 + Math.sin(i * 1.4) * 0.085, i, () => turned(k, "linen", [-0.03, 0.02, 0], [0.05, 0.3, 0.03], [[0.03, 0], [0.032, 0.5], [0.028, 0.97], [0.002, 1]], 10, { tint: [CREAM, GOLD, SAGE, ROSE, INDIGO, RUST][i], lm: 5 })); yield; powerStrip(k, -7.7, 1.3, P / 2, [[-0.2, -0.05]]);
    yield; rattanChair(k, -7.1, -1.9, P / 2, { linen: LINEN, pillow: WINE }); yield; round(k, "marble", -7.2, 0.46, -2.78, 0.21, 0.025, { tint: STONE, lm: 14, seg: 28 }); k.lathe("brass", -7.2, 0, -2.78, [[0.14, 0], [0.14, 0.01], [0.012, 0.02], [0.012, 0.455], [0.05, 0.462]], 20, { tint: BRASS, lm: 7 }); yield; posy(k, -7.16, 0.485, -2.8, RUST, CREAM, 4, 1.4); R.solids.push([-7.56, -2.32, -6.66, -1.46], [-7.42, -3.0, -6.98, -2.56]);
    // The shelves above the low cupboard, with warm lights under the boards.
    yield; R.wall("back", () => {
      // End the run just shy of the fitting room casing. The left edge stays at 3.05.
      const X = 5.915, D = 0.42, S = 5.73;
      k.box("oak", X, 0, 0.0225, S - 0.032, 2.2, 0.015, { tint: mul(OAK, 0.62), lm: 9, skip: "bn" });
      for (let i = 0; i < 6; i++) k.box("oak", X - S / 2 + 0.016 + (i * (S - 0.032)) / 5, 0, D / 2 + 0.03, 0.032, 2.2, D, { tint: OAK, lm: 9, bevel: 0.004, skip: "bn" }); const Y = [0.08, 0.52, 0.94, 1.36, 1.78, 2.2]; for (const [j, y] of Y.entries()) for (let i = 0; i < 5; i++) { const cx = X - S / 2 + 0.032 + ((S - 0.032) / 5) * (i + 0.5) - 0.016, cw = (S - 0.032) / 5 - 0.034; if (j < 5) k.box("oak", cx, y - 0.028, D / 2 + 0.03, cw, 0.028, D - 0.01, { tint: OAK, lm: 11, bevel: 0.003, skip: "ewn", off: [i, j] }); if (j > 1) { k.box("glow", cx, y - 0.036 - (j === 5 ? 0.0 : 0), D - 0.02, cw - 0.1, 0.007, 0.012, { tint: [5, 3.9, 2.6], lm: 0.4, skip: "", noCast: true }); R.lamp([cx, y - 0.07, D - 0.03], 1.7, [1, 0.78, 0.54]); } } k.box("oak", X, 2.2, D / 2 + 0.035, S + 0.03, 0.035, D + 0.03, { tint: OAK, lm: 12, bevel: 0.006, skip: "n" });
      k.box("oak",X,0,.225,S-.024,.053,D-.028,{lm:8,tint:C.oak,skip:"btn"});
      const colors = [[C.chalk,SAND,C.putty], [INDIGO,SKY,hex("#27272d")], [SAGE,C.sage,C.putty],
        [C.iron,C.navy,hex("#886c57")], [WINE,hex("#933f3d"),hex("#6f3731")]], r = rng(41);
      for (let i=0;i<5;i++) for (let j=0;j<5;j++) for (let side=0;side<2;side++) {
        const x = X-S/2+.016+((S-.032)/5)*(i+.5)+(side-.5)*.51;
        const tint = colors[(i+j*2+side)%5][(i+j+side)%3];
        const pile = Array.from({length:3+Math.floor(r()*3)},(_,n)=>mul(tint,.9+.14*r()+n*.021));
        folded(k,x,Y[j],.25+(r()-.5)*.023,(r()-.5)*.076,pile,{w:.439,d:.324,h:.056,mat:"woolRug"});
      }
      k.rect("pic-lit",[4.36,2.38,.006],[3.28,0,0],[0,.91,0],{lm:.5,noCast:true,tint:[.34,.32,.29],
        pic:R.pic(3.28,.91,plaque("Threads\nM A P L E   H A R B O R","#532632","#ffeac4",
          {font:SERIF,wt:"italic 700",size:.62,sub:.15,border:"#c59a62",worn:.28}),378)});
      const prices = ["Jackets|$59.99","Shirts|$34.99","T-shirts|$19.99","Sweaters|$44.99","Jeans|$54.99","Pants|$49.99",
        "Dresses|$69.99","Coats|$129.99","Scarves|$24.99","Shoes|$79.99","Sneakers|$69.99"];
      framed(k,11.95,2.56,1.72,1.8,R.pic(1.72,1.8,menu("Fall collection",prices,{bg:"#242522",accent:"#f1d4a0",seed:4,big:1.3}),440),C.walnut,{f:.044});
      for (const x of [11.5,12.4]) R.lamp(gooseneck(k,x,3.62,BRASS,{out:.5}),5);
      framed(k,9.7,2.85,1.26,.9,R.pic(1.26,.9,plaque("Sale\n20% off","#7d3136","#fff2d6",
        {font:SERIF,wt:"italic 700",size:.59,sub:.31,border:"#e4c28a",worn:.5}),440),C.walnut,{f:.024});
      k.box("oak", 11.95, 0.08, 0.24, 3.3, 0.8, 0.42, { tint: mul(OAK, 0.86), lm: 9, skip: "bn", bevel: 0.006 }); k.box("marble", 11.95, 0.88, 0.245, 3.38, 0.035, 0.45, { tint: STONE, lm: 16, skip: "", bevel: 0.006 }); for (let i = 0; i < 5; i++) { k.box("beadboard", 10.63 + i * 0.66, 0.15, 0.455, 0.6, 0.66, 0.014, { tint: C.putty, lm: 9, skip: "n" }); soft(k, "brass", 10.63 + i * 0.66 + (i % 2 ? -0.24 : 0.24), 0.46, 0.475, 0.024, 0.024, 0.028, { tint: BRASS, lm: 2, e: 1, seg: 10, rows: 6 }); }
      const t = 0.915; folded(k, 10.6, t, 0.26, 0.05, [WINE, CREAM, RUST], { w: 0.34, d: 0.26 }); spools(12.9, t, 0.25); posy(k, 13.35, t, 0.25, STONE, ROSE, 8, 1.7); jar(k, 11.42, t, 0.25, 0.07, 0.16, GOLD); jar(k, 11.6, t, 0.28, 0.06, 0.13, WINE);
      folded(k,12.26,t,.24,.02,[INDIGO,SKY,INDIGO],{w:.37,d:.32,h:.052});
      framed(k,11.132,1.321,1.22,.42,R.pic(1.22,.42,plaque("Returns & exchanges\n30 days with receipt","#ece0cb","#36332c",{font:SERIF,size:.39,sub:.233}),425),OAK,{f:.018});
      socket(k, 10.18, 1.25, "switch"); });
    yield; door(R, "back", 9.35, 0.86, 2.1, C.oak, C.cream, { mat: "oak" });
    yield; R.wall("back",()=>k.at(0,0,.026,0,()=>framed(k,9.35,1.614,.554,.302,
      R.pic(.554,.302,plaque("Fitting\nRoom","#543b2a","#f9ead4",{font:SERIF,size:.52,sub:.35,border:null}),720),BRASS,{mat:"brass",f:.012})));
    yield; function spools(x: number, y: number, z: number) { for (const [i, c] of [WINE, GOLD, INDIGO, CREAM, RUST].entries()) { const X = x + (i % 3) * 0.1 - 0.1, Z = z + (i > 2 ? 0.09 : -0.02) + 0.0; k.lathe("wool", X, y + 0.012, Z, [[0.02, 0], [0.04, 0.012], [0.036, 0.07], [0.018, 0.092]], 14, { tint: c, lm: 7 }); k.lathe("oak", X, y, Z, [[0.036, 0], [0.036, 0.012], [0.014, 0.013]], 12, { tint: OAK, lm: 3 }); k.lathe("oak", X, y + 0.1, Z, [[0.016, 0], [0.016, 0.01], [0, 0.011]], 10, { tint: OAK, lm: 2 }); } }
    yield; racks(R);
    // The low front table keeps the sight line to the till open.
    yield; k.at(1.03, 0, 3.4, 0, () => { const T = 0.76; table(k, 0, 0, 0, 2.6, 0.7, OAK, { h: T, turned: true }); for (let i = 0; i < 4; i++) k.box("oak", 0, 0.2, (i - 1.5) * 0.14, 2.42, 0.018, 0.13, { tint: mul(OAK, 0.88 + (i % 3) * 0.06), lm: 9, bevel: 0.003, skip: "", off: [i * 0.6, i * 0.3] });
      for (const i of [0,1,2,3]) flannel(k,-1.04+.38*(i%2),T,i<2?-.17:.166,i*.021-.04,[SKY,hex("#dfcbbb"),SKY,WINE][i],i<=2,[3,2,2,3][i]);
      basket(k,-.22,T,-.136,.174,.18,[.72,.56,.4]);
      rolls(-.22,T+.019,-.136,.094,.269);
      sweaterStack(R,.26,T,-.135,-.045,[SAND,LINEN,CREAM]);
      sweaterStack(R,.76,T,-.143,.02,[INDIGO,INDIGO,SKY,INDIGO]);
      folded(k,.94,T,.194,.035,[WINE,RUST,WINE],{w:.42,d:.26,h:.049,mat:"woolRug"});
      folded(k,.4,T,.193,-.06,[C.fir,SAGE],{w:.445,d:.24,h:.052,mat:"woolRug"});
      basket(k, -0.95, 0.218, 0, 0.18, 0.2, [0.92, 0.76, 0.54]); folded(k, -0.4, 0.218, 0.02, 0.03, [CREAM, SAND, CREAM, LINEN, CREAM], { w: 0.42, d: 0.3, h: 0.045 }); folded(k, 0.1, 0.218, 0.02, -0.05, [INDIGO, SKY, INDIGO], { w: 0.42, d: 0.3, h: 0.045 }); shoes(R,.62,.218,0,.1,C.cream,true); shoes(R,.98,.218,0,-.08,C.walnut,false);
    });
    yield; function rolls(x:number,y:number,z:number,r:number,h:number) {
      for (const [i,c] of [SAGE,WINE,INDIGO,C.putty,C.iron,SKY,C.cream].entries()) {
        const a = i*P/3, q = i===6?0:r, X = x+Math.cos(a)*q, Z = z+Math.sin(a)*q;
        turned(k,"woolRug",[X,y,Z],[X+Math.cos(a)*q*.34,y+h+(i%3)*.035,Z+Math.sin(a)*q*.34],
          [[.04,0],[.045,.64],[.044,.98],[.033,1],[.022,.985],[.009,1],[.001,.97]],12,{tint:c,lm:8});
      }
    }
    yield; basket(k,-.62,0,3.5,.2,.34,[.68,.54,.39]); rolls(-.62,.034,3.5,.101,.434); R.solids.push([-.82,3.3,-.42,3.7]);
    yield; handCard(R,.868,.76,3.49,"Sale",{w:.205,h:.196,bg:"#883136",ink:"#fff0d6"});
    yield; R.wall("front",()=>exitSign(R,8,2.98,{w:.4}));
    // The red dress on the dais and the yellow jacket Chloe points out in the window.
    yield; display(R,-6.6,-4.3,.5,"sweater",C.sage);
    yield; { const [x, z] = [-0.98, -2.05]; k.lathe("oak", x, 0, z, [[0.52, 0], [0.52, 0.13], [0.54, 0.14], [0.54, 0.165], [0.53, 0.172]], 36, { tint: OLD, lm: 11 }); k.poly("boards", [x, 0.172, z], [1, 0, 0], [0, 0, -1], Array.from({ length: 36 }, (_, i): [number, number] => [Math.cos((i / 36) * 6.283) * 0.53, Math.sin((i / 36) * 6.283) * 0.53]), [], { tint: OLD, lm: 14 }); 
      k.at(0,.172,0,0,()=>display(R,x,z,.12,"dress",WINE));
      priceCard(R,x+.29,.172,z+.34,"Dress",6999,.1);
      R.solids.push([x - 0.5, z - 0.5, x + 0.5, z + 0.5]); for (const [a, b] of [[-0.5, 0.9], [0.55, 0.75], [0.1, -0.9]]) R.lamp([x + a, 3.5, z + b], 9, [1, 0.84, 0.66], 0.03); }
    yield; display(R,-3.55,-4.2,.25,"sweater",CREAM);
    yield; display(R,6.9,.8,-P/2-.35,"dress",INDIGO);
    yield; display(R,-2.4,4.7,P-.35,"jacket",GOLD);
    yield; round(k, "boards", -5, 0.82, 4.6, 0.43, 0.034, { tint: OAK, lm: 18, seg: 36 }); k.lathe("oak", -5, 0, 4.6, [[0.2, 0], [0.2, 0.02], [0.06, 0.045], [0.045, 0.1], [0.04, 0.7], [0.07, 0.8], [0.12, 0.82]], 22, { tint: mul(OAK, 0.85), lm: 9 });
    yield; sweaterStack(R,-5.11,.854,4.49,-.13,[C.putty,C.iron,SKY]);
    yield; priceCard(R,-4.8,.854,4.79,"Sweater",4499,.5);
    // ---- the counter: fluted oak under stone, bags, the till, ribbon and paper
    yield; const cx = 4.6, cz = -3.6, CW = 3.4, D = 1.0, top = 1.06, F = cz + D / 2; k.box("marble", cx, top - 0.05, cz, CW, 0.05, D, { tint: STONE, lm: 22, bevel: 0.012, skip: "" });
    yield; const stone=k.pieces.find(p=>p.mat==="marble" && p.nor[1]>.99 && Math.abs(p.pos[1]-top)<.00001 && p.w>3)!;
    yield; k.box("oak", cx, 0.09, cz, CW - 0.12, top - 0.14, D - 0.12, { tint: mul(OAK, 0.7), lm: 8, skip: "tb" }); k.box("rubber", cx, 0, cz, CW - 0.2, 0.09, D - 0.2, { tint: [0.03, 0.025, 0.02], lm: 4, skip: "tb" }); const flute = (n: number, x0: number, z0: number, dx: number, dz: number) => { for (let i = 0; i < n; i++) { const X = x0 + dx * (i + 0.5), Z = z0 + dz * (i + 0.5), s = Math.hypot(dx, dz) * 0.5; k.grid("oak", [0.1, top - 0.055].map((y) => Array.from({ length: 7 }, (_, j): V3 => { const a = P - (j / 6) * P, u = Math.cos(a) * s, v = Math.sin(a) * s * 0.7; return dz ? [X + (dz < 0 ? v : -v), y, Z + Math.sign(dz) * u] : [X + u, y, Z + v]; })), { tint: mul(OAK, 0.94 + ((i * 7) % 5) * 0.03), lm: 9, rot: true, off: [i * 0.37, 0] }); } }; flute(54, cx - CW / 2 + 0.06, F - 0.06, (CW - 0.12) / 54, 0); flute(14, cx - CW / 2 + 0.06, cz - D / 2 + 0.06, 0, (D - 0.12) / 14); flute(14, cx + CW / 2 - 0.06, F - 0.06, 0, -(D - 0.12) / 14); k.box("brass", cx, 0.088, cz, CW - 0.07, 0.014, D - 0.07, { tint: BRASS, lm: 5, skip: "tb" });
    yield; const logo = R.pic(0.24, 0.12, plaque("Threads", "#efe4cf", "#8f2f45", { font: SERIF, wt: "italic 700", border: null, size: 0.74, worn: 0 }), 500, "bag");
    yield; const till=k.pieces.length;
    yield; register(R, 5.6, top, cz - 0.02, P, { tint: BRONZE, lines: ["Threads", "1 × Jacket|59.99", "Sales tax|3.60", "Total|63.59"] }); yield; cardReader(k, 5.24, top, cz + 0.3, -0.2);
    yield; payment(R,till,"$63.59");
    yield; cablePort(R,stone,5.4,cz+.28);
    yield; receipts(R, 5.98, top, cz - 0.12, P + 0.1, { tint: BRONZE }); yield; checkout(R,5.05,top,cz+.34); yield; deskThings(k, 4.22, top, cz + 0.3, 0.3, ["pens"], INDIGO); k.tube("linen", [[4.36, top + 0.006, cz + 0.12], [4.46, top + 0.004, cz + 0.28], [4.573, top + 0.008, cz + 0.265], [4.628, top + 0.008, cz + 0.31], [4.648, top + 0.008, cz + 0.36]], 0.008, 4, { tint: hex("#e6b84a"), lm: 5 }); k.lathe("wool", 4.33, top, cz + 0.1, [[0.03, 0], [0.036, 0.012], [0.03, 0.022], [0.001, 0.022]], 16, { tint: hex("#e6b84a"), lm: 5 }); for (const e of [1, -1]) { rod(k, "steel", [[4.98, top + 0.004, cz - 0.02], [4.88, top + 0.005, cz + e * 0.012 - 0.01]], 0.0055, { tint: [0.75, 0.75, 0.76], lm: 2 }); k.tube("lacquer", Array.from({ length: 11 }, (_, i): V3 => [5.02 + Math.cos((i / 10) * 6.283) * 0.024, top + 0.006, cz - 0.02 - e * 0.022 + Math.sin((i / 10) * 6.283) * 0.018]), 0.0045, 5, { tint: [0.03, 0.03, 0.03], lm: 1 }); }
    // Two forged shanks between the old blades and the finger loops.
    yield; onTop(k,stone,()=>{
      const z=cz-.02;
      for(const s of [-1,1]) {
        k.tube("steel",[[4.976,top+.005,z],[4.999,top+.006,z+s*.015]],.0048,6,{tint:BRONZE});
        const blade=cz+s*.012-.01;
        k.grid("steel",[
          [[4.863,top+.005,blade+s*.003],[4.864,top+.0058,blade+s*.0025],[4.865,top+.005,blade+s*.002]],
          [[4.881,top+.007,blade+s*.0058],[4.881,top+.011,blade],[4.881,top+.007,blade-s*.006]],
          [[4.977,top+.007,z+s*.006],[4.977,top+.01,z],[4.977,top+.007,z-s*.006]]
        ],{flip:s>0,tint:[.69,.75,.78],shade:[1,.8,.54]});
      }
      k.lathe("brass",4.978,top+.008,z,[[.007,0],[.007,.003],[0,.004]],10,{tint:BRASS});
    });
    yield; paperBag(k, 3.3, top, cz + 0.08, 0.12, 0.27, 0.33, logo, hex("#efe4cf")); yield; paperBag(k, 3.66, top, cz - 0.02, -0.18, 0.22, 0.27, R.pic(0.24, 0.12, plaque("Threads", "#8f2f45", "#f3e6cf", { font: SERIF, wt: "italic 700", border: null, size: 0.74, worn: 0 }), 500, "bag2"), hex("#8f2f45")); yield; flannel(k,4.53,top,cz-.056,.08,C.chalk,true,2); yield; round(k, "oak", 6.1, top, cz + 0.32, 0.09, 0.014, { tint: OAK, lm: 8, seg: 20 }); for (let i = 0; i < 3; i++) k.lathe("brass", 6.07 + i * 0.03, top + 0.014, cz + 0.3 + (i % 2) * 0.04, [[0.013, 0], [0.016, 0.004], [0.013, 0.008]], 14, { tint: BRASS, lm: 2 }); yield; posy(k, 6.18, top, cz - 0.3, RUST, hex("#f0c98a"), 3, 1.5); yield; jar(k, 4.06, top, cz - 0.2, 0.055, 0.12, GOLD, { level: 0.5 }); for (const [x, y, z] of [[5.15, 2.3, cz + 0.2], [5.82, 2.62, cz - 0.05]]) milkPendant(R,x,y,z,.82,8);
    yield; carton(k, 2.62, 0, -4.78, 0.2, 0.46, 0.32, 0.36, { open: true }); yield; folded(k, 2.62, 0.02, -4.78, 0.2, [SKY, CREAM], { w: 0.34, d: 0.25 }); yield; carton(k, 2.5, 0, -5.3, -0.1, 0.42, 0.36, 0.34, {}); yield; carton(k, 2.52, 0.36, -5.3, 0.15, 0.36, 0.24, 0.3, {}); R.solids.push([2.2, -5.55, 2.95, -4.5]); yield; ladder(k, 1.28, -4.62, 0.12, { h: 1.7, wood: mul(OAK, 0.85) }); R.solids.push([1.0, -5.05, 1.6, -4.2]); yield; camera(k, 7.55, R.h, -5.55);
    // One pair to try on at the round table.
    yield; round(k, "marble", 1.15, 0.74, -2.15, 0.52, 0.036, { tint: STONE, lm: 20, seg: 44, edge: "brass", edgeTint: BRASS }); k.lathe("oak", 1.15, 0, -2.15, [[0.3, 0], [0.3, 0.03], [0.12, 0.07], [0.075, 0.18], [0.075, 0.6], [0.16, 0.73], [0.18, 0.74]], 26, { tint: mul(OAK, 0.9), lm: 11 }); R.solids.push([0.75, -2.55, 1.55, -1.75]); yield; folded(k, 0.98, 0.776, -2.02, 0.35, [WINE, ROSE, WINE, CREAM], { w: 0.34, d: 0.27 }); yield; basket(k, 1.38, 0.776, -2.3, 0.14, 0.15, [0.86, 0.68, 0.48]); for (let i = 0; i < 4; i++) k.at(1.38 + Math.cos(i * 1.6) * 0.055, 0.791, -2.3 + Math.sin(i * 1.6) * 0.055, i, () => k.lathe("wool", 0, 0, 0, [[0.012, 0], [0.042, 0.02], [0.05, 0.045], [0.042, 0.07], [0.012, 0.088]], 14, { tint: [GOLD, INDIGO, RUST, SAGE][i], lm: 7 })); k.lathe("gloss", 1.1, 0.776, -2.42, [[0.05, 0], [0.085, 0.05], [0.095, 0.14], [0.055, 0.22], [0.035, 0.27], [0.046, 0.29]], 20, { tint: hex("#efe0c8"), lm: 12 }); for (let i = 0; i < 7; i++) { const a = i * 2.4, q = 0.05 + (i % 3) * 0.03; k.tube("leafy", [[1.1, 1.04, -2.42], [1.1 + Math.cos(a) * q * 0.6, 1.25, -2.42 + Math.sin(a) * q * 0.6], [1.1 + Math.cos(a) * q * 1.5, 1.42 + (i % 2) * 0.07, -2.42 + Math.sin(a) * q * 1.5]], 0.0018, 4, { tint: [0.6, 0.45, 0.25], lm: 2 }); soft(k, "wool", 1.1 + Math.cos(a) * q * 1.55, 1.4 + (i % 2) * 0.07, -2.42 + Math.sin(a) * q * 1.55, 0.022, 0.09, 0.022, { tint: [0.82, 0.66, 0.42], lm: 3, e: 1, seg: 8, rows: 6 }); } shoes(R,1.42,.776,-1.92,.1,C.walnut,false);
    // Shoes, a full length mirror and the bench by the changing rooms.
    yield; R.wall("right", () => { const X = 2.4, S = 2.36, Y = [0.34, 0.76, 1.18, 1.6]; for (const s of [-1, 1]) k.box("oak", X + s * (S / 2 - 0.016), 0, 0.2, 0.032, 2.02, 0.37, { tint: OAK, lm: 9, bevel: 0.004, skip: "bn" }); k.box("oak", X, 2.0, 0.2, S + 0.02, 0.034, 0.39, { tint: OAK, lm: 12, bevel: 0.005, skip: "n" }); k.box("oak", X, 0, 0.012, S - 0.06, 2.0, 0.012, { tint: C.oak, lm: 11, skip: "bn" }); for (const [j, y] of Y.entries()) { k.box("oak", X, y - 0.026, 0.2, S - 0.064, 0.026, 0.36, { tint: OAK, lm: 12, bevel: 0.003, skip: "ewn" }); k.box("glow", X, (Y[j + 1] ?? 2.0) - 0.033, 0.36, S - 0.24, 0.007, 0.01, { tint: [5, 3.9, 2.6], lm: 0.4, skip: "", noCast: true }); for (const q of [-0.7, 0, 0.7]) R.lamp([X + q, (Y[j + 1] ?? 2.0) - 0.07, 0.34], 2, [1, 0.78, 0.54]); 
        for (let i=0;i<5;i++) {
          const tint = (j<2?[C.walnut,C.iron,C.cream]:[C.chalk,C.iron,SKY])[(i+2*j)%3];
          shoes(R,X+(i-2)*.446,y,.199,(i-2)*.064,tint,j>=2);
        }
      }
      for (let i=0;i<5;i++) {
        const x = X+(i-2)*.446;
        k.box("paper",x,0,.207,.35,.15,.273,{tint:C.pine,lm:8,bevel:.004});
        k.box("paper",x,.15,.207,.36,.033,.284,{tint:C.walnut,lm:7,bevel:.004});
        k.rect("pic",[x-.081,.03,.345],[.162,0,0],[0,.089,0],{lm:7,pic:R.pic(.162,.089,plaque("US "+(7+i),"#f3ead4","#2e302a",{size:.76,border:null}),710)});
      }
      framed(k,X,2.52,1.58,.442,R.pic(1.58,.442,plaque("Shoes  $79.99\nSneakers  $69.99","#23364a","#fff1d2",{font:SERIF,size:.52,sub:.31}),410),OAK);
      const m = 5, mw = 1.06, mh = 2.25;
      glassIn(k,"tall",[m,0,.03],[1,0,0],[0,1,0],[[-mw/2,.1],[mw/2,.1],[mw/2,.1+mh],[-mw/2,.1+mh]]);
      for (const x of [m-mw/2-.024,m+mw/2+.024]) k.box("oak",x,.1,.032,.05,mh,.062,{tint:OAK,lm:9,bevel:.005,skip:"n"});
      for (const y of [.05,mh+.1]) k.box("oak",m,y,.032,mw+.1,.052,.062,{tint:OAK,lm:9,bevel:.005,skip:"n"});
      brassSconce(R,m-.95,1.95); brassSconce(R,m+.95,1.95);
      minisplit(k,6.6,3.75); shipPainting(R,8.15,1.95,1.48,.89,41);
      spots(k,1,6.2,4.3,1.1,-1,5,lamp,{power:9,up:.305});
    });
    yield; table(k, 4.2, 1.0, 0, 1.38, 0.68, OAK, { h: 0.78 }); 
    yield; jeans(R,3.76,.78,1,-.043);
    yield; folded(k,4.17,.78,1.04,.04,[C.navy,C.iron,SAND],{w:.342,d:.296,h:.046});
    yield; sweaterStack(R,4.59,.78,1,-.06,[C.fir,SAGE,SAGE,CREAM]);
    yield; priceCard(R,3.74,.78,1.255,"Jeans",5499);
    yield; priceCard(R,4.17,.78,1.255,"Pants",4999);
    yield; priceCard(R,4.6,.78,1.255,"Sweater",4499);
    yield; for (let i = 0; i < 2; i++) k.box("oak", 4.2, 0.2, 0.84 + i * 0.32, 1.2, 0.02, 0.28, { tint: mul(OAK, 0.9), lm: 8, bevel: 0.004, skip: "" }); for (const [i, x] of [3.85, 4.2, 4.55].entries()) { k.box("oak", x, 0.22, 1.0, 0.3, 0.15, 0.4, { tint: mul(OAK, 0.8 + i * 0.1), lm: 8, bevel: 0.005 }); }
    yield; k.box("oak", 6.4, 0.38, 2.5, 1.58, 0.045, 0.42, { tint: OAK, lm: 14, bevel: 0.008, skip: "" }); for (const s of [-1, 1]) k.box("oak", 6.4 + s * 0.62, 0, 2.5, 0.05, 0.38, 0.36, { tint: mul(OAK, 0.85), lm: 6, bevel: 0.006 }); yield; soft(k, "linen", 6.4, 0.42, 2.5, 1.5, 0.07, 0.4, { tint: LINEN, lm: 13, e: 0.12, ev: 0.5, seg: 36, rows: 7, puff: 0.008 });
    // Two fitting rooms with linen curtains on a brass rod.
    yield; { const z0 = 3.6, x0 = 5.12, x1 = 8, H = 2.42, mid = 6.56, T = 0.09; for (const x of [x0, mid]) { k.box("beadboard", x, 0, (z0 + 6) / 2, T, x === x0 ? H + 0.42 : H, 6 - z0, { tint: C.cream, lm: 13, skip: "bs" }); } k.box("beadboard", (x0 - T / 2 + x1) / 2, H, z0 + 0.13, x1 - x0 + T / 2, 0.42, 0.26, { tint: C.cream, lm: 13, bevel: 0.012, skip: "e" }); k.box("beadboard", (x0 - T / 2 + x1) / 2, H + 0.42, (z0 + 6) / 2, x1 - x0 + T / 2, 0.03, 6 - z0, { tint: LIME, lm: 9, skip: "es" }); k.rect("beadboard", [x0, H, z0 + 0.26], [x1 - x0, 0, 0], [0, 0, 6 - z0 - 0.26], { tint: LIME, lm: 8 });
      k.at((x0 + x1) / 2, H + 0.075, z0 - 0.004, P, () => { k.box("oak", 0, 0, 0.004, 1.5, 0.27, 0.016, { tint: OAK, lm: 8, bevel: 0.004, skip: "n" }); k.rect("pic", [-0.735, 0.013, 0.0135], [1.47, 0, 0], [0, 0.244, 0], { lm: 14, noCast: true, pic: R.pic(1.47, 0.244, plaque(sign("Fitting Rooms"), "#f3e8d4", "#6d2f33", { font: SERIF, border: null, size: 0.74, worn: 0.3 }), 420) }); });
      k.tube("brass", [[x0 + T / 2, H - 0.09, z0 + 0.1], [x1, H - 0.09, z0 + 0.1]], 0.0125, 9, { tint: BRASS, lm: 4 }); for (const [a, b, t] of [[5.2, 6.44, C.navy], [6.65, 7.1, C.navy]] as [number, number, RGB][]) { const n = Math.round((b - a) / 0.075), rr = rng(Math.round(a * 9)); const FF = Array.from({ length: n * 4 + 1 }, (_, i) => ({ x: a + ((b - a) * i) / (n * 4), z: Math.sin((i / 4) * P * 2) * (0.03 + rr() * 0.012) })); k.grid("linen", [0.04, 0.8, 1.6, H - 0.1].map((y, j) => FF.map((f): V3 => [f.x + Math.sin(j * 1.3 + f.x * 9) * 0.01, y, z0 + 0.1 + f.z * (1.2 - j * 0.2)]).reverse()), { tint: t, lm: 9 }); for (let i = 0; i <= n; i += 2) k.lathe("brass", a + ((b - a) * i) / n, H - 0.11, z0 + 0.1, [[0.02, 0], [0.022, 0.02], [0.02, 0.04]], 10, { tint: BRASS, lm: 2, pc: true }); }
      for (const x of [5.84, 7.28]) { R.lamp([x, H - 0.12, 4.9], 7); k.lathe("glow", x, H - 0.018, 4.9, [[0.001, 0], [0.08, 0], [0.085, 0.017]], 18, { tint: [5, 3.9, 2.7], lm: 0.5, noCast: true }); k.box("oak", x, 0.42, 5.78, 0.9, 0.045, 0.36, { tint: OAK, lm: 10, bevel: 0.006, skip: "" }); } R.wall("front", () => { for (const x of [0.72, 2.16]) k.rect("mirror", [x - 0.32, 0.7, 0.012], [0.64, 0, 0], [0, 1.45, 0], { lm: 2 }); }); R.wall("right", () => { for (const y of [1.65]) k.box("oak", 10.9, y, 0.02, 0.5, 0.07, 0.03, { tint: OAK, lm: 5, bevel: 0.005, skip: "n" }); }); onHanger(R,7.86,1.672,4.75,-P/2,"dress",WINE,3); rod(k, "brass", [[7.985, 1.69, 4.75], [7.86, 1.672, 4.75], [7.845, 1.7, 4.75]], 0.005, { tint: BRASS, lm: 1 });
      R.tall.push([5.05, 3.5, 5.2, 6, H + 0.45], [6.5, 3.6, 6.62, 6, H + 0.45], [5.05, 3.55, 8, 3.8, H + 0.45]); R.solids.push([5.05, 5.6, 8, 6]); }
    // Milk glass over the tables, brass and oak up in the beams.
    yield; for (const [x,z,y,size] of [[-4.1,.75,3.03,1.41],[-1.22,1.95,2.93,1.377],[1.07,1.85,2.99,1.313],[4.25,1,3.05,1.33]])
      milkPendant(R,x,y,z,size,9);
    yield; fan(R,2.6,-1.5,{blades:C.walnut}); yield; fan(R,-4.2,-3,{blades:C.walnut});
    yield; spots(k, -4.4, 0.4, 4.2, -4.3, -1, 5, lamp, { power: 11, up: 0.405 }); yield; spots(k, -6.6, -2.2, 4.2, 3.6, 1, 4, lamp, { power: 10, up: 0.405 });
    // (one short track before each rail: the clothes get the light, not the floor between)
    yield; for (const [x0, x1, z] of [[-5.0, -3.0, 0.15], [0.05, 2.0, 1.62], [-5.0, -3.0, 3.6]]) { spots(k, x0, x1, 3.98, z, -1, 4, lamp, { power: 6, up: 0.6  }); for (let i = 0; i < 4; i++) R.lamp([x0 + ((x1 - x0) * (i + 0.5)) / 4, 2.55, z - 0.32], 4.2, [1, 0.86, 0.68], 0.12); /* (their beams are narrow: most of their light arrives on the cloth) */ } spots(k, 0.6, 2.2, 3.98, 4.45, -1, 3, lamp, { power: 9, up: 0.6  });
    yield; const plants = k.pieces.length;
    yield; pot(k, -7.2, 5.2, 0.29, 0.5, STONE, {mat:"lacquer"}); yield; within(k, IN, () => fig(k, -7.2, 0.45, 5.2, 2.0, 4, { leaf: 0.28 })); yield; pot(k, 1.92, -5.52, 0.2, 0.36, INDIGO, {mat:"lacquer"}); yield; within(k, IN, () => fig(k, 1.92, 0.31, -5.52, .87, 6)); yield; pot(k, 7.35, 1.95, 0.22, 0.4, STONE, {mat:"lacquer"}); yield; within(k, IN, () => fig(k, 7.35, 0.35, 1.95, 1.75, 5)); R.solids.push([1.68, -5.8, 2.16, -5.3], [7.1, 1.7, 7.6, 2.2]);
    // The stems also hold up the leaves in the phone version.
    yield; for (const p of k.pieces.slice(plants)) if (p.mat === "leafy2" && p.o.pc) p.o.pc = false;
  },
};
