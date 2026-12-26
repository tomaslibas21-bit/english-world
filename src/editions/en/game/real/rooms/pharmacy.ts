// Harbor Pharmacy. The old dispensary with its jars and drawers still runs the length of the back wall.
import { HARBOR as C, sash } from "../maple/in-parts";
import { hangingSign } from "../maple/in-art";
import { harborPainting } from "../maple/in-coast";
import { printFace } from "../maple/r1-surfaces";
import { cablePort, payment } from "../maple/r1-payment";
import { storeBottles, pain, stomach, skin, care, baby, vitamins, aid, byDoor, diapers, gondola, medFridge, pack, packRow, paperBag, recipeTray, pickup } from "../maple/r-pharmacy";
import type { Spot } from "@/game/real/folk";
import { leaves } from "@/game/real/rooms/boughs";
import { rng } from "@/game/real/kit";
import { BRASS, WHITE, framed, minisplit, pot, socket } from "@/game/real/rooms/furniture";
import { fern, fig, trailing, within } from "@/game/real/rooms/greens";
import { SANS, SERIF, fit, plaque, sign } from "@/game/real/rooms/letters";
import { coldcase } from "@/game/real/rooms/machines";
import { door, entrance, wall, ceiling, floor } from "@/game/real/rooms/parts";
import { hex, mul, type Draw, type RGB, type RoomSet, type RoomSpec, type V3 } from "@/game/real/rooms/set";
import { carousel, chest, waitSeat } from "@/game/real/rooms/store";
import { rod, soft, turned } from "@/game/real/rooms/shapes";
import { bin, camera, cardReader, crates, evacuation, exitSign, extinguisher, handCard, receipts, register, rubberMat } from "@/game/real/rooms/details";
import { keys, monitor, program, sheetSign } from "@/game/real/rooms/office";
import { COOL, COOLGLOW, gel, sensor } from "@/game/real/rooms/service";
import { restShade } from "@/game/real/rooms/clinic-things";
import { flatBoxes, openTray, twoSteps } from "@/game/real/rooms/pharmacy-things";
const OAK = C.oak, GREEN = C.fir, DEEP = hex("#1e362f"), STONE = hex("#efe9dc"), SAGE = C.sage, MINT = hex("#e8e4da"), CREAM = hex("#f4ecdc");
const gilt = (text:string) => plaque(text, "#1c382f", "#fff1c8", {font:SERIF, size:.69, border:"#d8b274",worn:.07});
const P = Math.PI, at = (who: string, x: number, z: number, rot: number, move: string, wear: Spot["wear"], more: Partial<Spot> = {}): Spot => ({ who, x, z, rot, move, calm: 0.8, t: (x * 7 + z * 3 + 50) % 9, wear, ...more });
const people: Spot[] = [
  at("frank", 6.3, 4.1, -P / 2, "sit", { top: "#a7b596", bottom: "#6a5a48" }, { seat: 0.445 }), at("maggie", 6.3, 3.4, -P / 2, "sitTalk", { top: "#c98263", bottom: "#efe4d0" }, { seat: 0.445 }), at("pili", -4.5, 0.55, P, "hip", { top: "#d9a04a", bottom: "#4a5a50" }), at("luis", -3.7, 3.85, P - 0.1, "shift", { top: "#f2ead8", bottom: "#5f6a56" }),
  at("beto", -5.8, 4.9, -P / 2, "sit", { top: "#7f93a0", bottom: "#4a4038" }, { seat: 0.445, busy: { do: "listen", with: [-6.64, 4.9, 1.07] } }), at("lucy", 3.05, -2.2, P + 0.1, "shift", { top: "#0c4028", bottom: "#efe4d2" }, { hold: "phone" }), at("ana", 4.2, 0.5, -0.45, "shift", { top: "#ecc3b4", bottom: "#ecc3b4" }),
];
/** The word over a shelf, beside it what one finds there; the paint has come off its lower edge here and there. */
const head = (t: string, sub = "") => (g: CanvasRenderingContext2D, w: number, h: number) => { g.fillStyle = "#1f3a30"; g.fillRect(0, 0, w, h); g.fillStyle = "#f4ecdc"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, t, w * (sub ? 0.27 : 0.5), h * 0.54, w * (sub ? 0.46 : 0.9), h * 0.6, SERIF, "700"); if (sub) { g.fillStyle = "#c9d8bd"; fit(g, sub, w * 0.75, h * 0.56, w * 0.42, h * 0.32, SANS, "700"); } const r = rng(t.length * 9 + 1); for (let i = 0; i < 34; i++) { const x = r() * w, a = h * (0.02 + r() * r() * 0.12); g.fillStyle = `rgba(214,214,200,${0.25 + r() * 0.5})`; g.beginPath(); g.ellipse(x, r() < 0.75 ? h : 0, a * (0.6 + r() * 2), a * 0.6, 0, 0, 7); g.fill(); } };
export const pharmacy: RoomSpec = {
  id: "pharmacy", face: "n", h: 4.4, views: { front: 15, left: 12, right: 14 }, people, day: 7, exposure: 6.1, outside: 1.6, deep: -0.2, polish: .51,
  *build(R) {
    const { k, w, d } = R, IN = [-w / 2, -d / 2, w / 2, d / 2];
    // The high window lets sun in over the first aid shelves.
    yield; const inn = entrance(R, { frame: C.chalk, leaf: C.fir, h: 2.7, mat: hex("#4c5a55") }), shop = [{ x: 1.5, y: 0.9, w: 3.1, h: 2.35 }, { x: 9.4, y: 0.9, w: 3.7, h: 2.35 }], garden = { x: 3.95, y: 0.7, w: 2.0, h: 2.85 }, sun = { x: 3.4, y: 2.62, w: 5.4, h: 0.95 }, L = { mat:"plaster", tint:hex("#c5d3c5"), skirt:{h:.12, tint:C.putty, mat:"lacquer"} };
    yield; wall(R,"back",[],L); yield; wall(R,"left",[garden],L); yield; wall(R,"right",[sun],L); yield; wall(R,"front",[inn,...shop],L);
    yield; for(const [i,q] of [...shop,inn].entries()) yield* leaves(R,"front",q,{seed:61+i,open:.29,gaps: 1.15,out:.72, far: true });
    yield; for(const q of shop) sash(R,"front",q,{pairs:2,sill:.12});
    yield; sash(R,"left",garden,{pairs:2,sill:.16}); yield; sash(R,"right",sun,{pairs:4,lights:2});
    yield; floor(R,"ceramic",{tint:hex("#c6c5b9"),rot:true}); yield; ceiling(R,{mat:"pressedTin",tint:C.chalk,lm:8});
    yield; const Q=R.h;
    yield; for(const z of [-4.5,-2.5,-.35,2.4,4.7]) for(const x of [-5.4,-1.8,1.8,5.4]) {
      k.lathe("brass",x,Q-.104,z,[[.124,0],[.155,.017],[.128,.034],[.138,.079],[.17,.094],[.17,.104]],16,{tint:BRASS,lm:5});
      k.lathe("milk",x,Q-.314,z,[[0,0],[.085,.019],[.153,.103],[.159,.162],[.128,.21],[0,.21]],18,{tint:[1,.85,.66],lm:.4,noCast:true});
      R.lamp([x,Q-.218,z],15,[1,.89,.76],.146);
    }
    yield; for (const side of ["front","back","left","right"] as const) R.wall(side,(_,len)=>{
      k.box("lacquer",len/2,Q-.18,.022,len,.15,.044,{tint:C.chalk,lm:8,skip:"n"});
      k.box("lacquer",len/2,Q-.067,.046,len,.067,.092,{tint:C.cream,lm:8,skip:"n",bevel:.009});
    });
    yield; for (const [x, z, q] of [[-2.9, 2.6, "smoke"], [2.9, -2.1, "smoke"]] as [number, number, "smoke" | "water"][]) sensor(k, x, Q, z, q); yield; camera(k, -1.8, Q, -2.4); yield; camera(k, 4.6, Q, 4.7);
    // Worn strip on the floor where the line starts.
    yield; k.rect("pic", [-.8, 0.0035, -2.18], [3.6, 0, 0], [0, 0, -0.17], { lm: 10, noCast: true, pic: R.pic(3.6, 0.17, (g, a, b) => { g.fillStyle = "#745b36"; g.fillRect(0, 0, a, b); g.fillStyle = "#eef2ea"; g.textAlign = "center"; g.textBaseline = "middle"; fit(g, "Please wait here", a * 0.5, b * 0.54, a * 0.3, b * 0.62, SANS, "800"); const q = rng(8); for (let i = 0; i < 420; i++) { const X = a * (0.5 + (q() + q() + q() - 1.5) * 0.62), Y = q() * b; g.strokeStyle = `rgba(206,208,196,${0.08 + q() * 0.5})`; g.lineWidth = b * (0.01 + q() * q() * 0.12); g.beginPath(); g.moveTo(X, Y); g.lineTo(X + (q() - 0.5) * b * 1.6, Y + (q() - 0.5) * b * 0.5); g.stroke(); } }, 260) });
    // ---- the cabinet: drawers below, shelves above, an arch in the middle with the oldest jars
    yield; R.wall("back", () => {
      const X0 = 3.4, X1 = 11.35, D = 0.42, W = X1 - X0, H = 2.95, B = 0.98; k.box("lacquer", (X0 + X1) / 2, 0.08, 0.02, W, H - 0.08, 0.03, { tint: mul(DEEP, 0.9), lm: 9, skip: "bn" }); k.box("lacquer", (X0 + X1) / 2, 0.08, D / 2 + 0.01, W, B - 0.08, D, { tint: GREEN, lm: 8, skip: "bn" }); k.box("rubber", (X0 + X1) / 2, 0, D / 2 - 0.02, W - 0.06, 0.08, D - 0.06, { tint: [0.03, 0.03, 0.03], lm: 3, skip: "bnt" }); k.box("oak", (X0 + X1) / 2, B, D / 2 + 0.02, W + 0.03, 0.035, D + 0.04, { tint: OAK, lm: 14, bevel: 0.006, skip: "n" });
      const nx = 26, ny = 4, dw = (W - 0.06) / nx, dh = (B - 0.14) / ny; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const X = X0 + 0.03 + dw * (i + 0.5), y = 0.11 + dh * j, op = [22, 61, 75].includes(i * ny + j) ? 0.05 + (i % 3) * 0.03 : (i * 3 + j * 7) % 11 === 0 ? 0.006 : 0; /* (three were not pushed shut) */ k.box("lacquer", X, y + 0.006, D + 0.018 + op / 2, dw - 0.014, dh - 0.014, 0.018 + op, { tint: mul(GREEN, 1.06 + ((i*7+j)%5)*.032), lm: 5, bevel: 0.004, skip: "n" }); k.box("brass",X,y+dh*.53,D+.029+op,.094,.038,.004,{tint:BRASS,lm:3,skip:"n"});
        const tab=String.fromCharCode(65+i);
        k.rect("pic",[X-.036,y+dh*.53+.006,D+.032+op],[.072,0,0],[0,.025,0],{lm:3,noCast:true,
          pic:R.pic(.072,.025,plaque(tab,"#f7edd6","#343730",{font:SERIF,border:null,size:.81}),1200,"index-"+tab)});
        soft(k, "brass", X, y + dh * 0.24, D + 0.036 + op, 0.024, 0.024, 0.022, { tint: BRASS, lm: 1, e: 1, seg: 6, rows: 4, pc: j===0 || (i + j) % 2 === 1 }); }
      // Five bays of shelves and the recessed cabinet in the middle.
      const cuts = [X0, X0 + 1.42, X0 + 2.84, 8.0 - 0.72, 8.0 + 0.72, X1 - 1.31, X1].sort((a, q) => a - q); for (const x of cuts) k.box("lacquer", Math.min(X1 - 0.02, Math.max(X0 + 0.02, x)), B + 0.035, D / 2 - 0.02, 0.045, H - B - 0.035, D - 0.05, { tint: GREEN, lm: 9, bevel: 0.004, skip: "bn" }); k.box("lacquer", (X0 + X1) / 2, H, D / 2 + 0.0, W + 0.04, 0.05, D + 0.02, { tint: GREEN, lm: 9, bevel: 0.008, skip: "n" }); k.extrude("lacquer", [X0 - 0.02, H + 0.05, 0], [X1 + 0.02, H + 0.05, 0], [[D + 0.01, 0], [D + 0.05, 0.03], [D + 0.05, 0.06], [D - 0.02, 0.075]], { tint: GREEN, lm: 6 });
      const Y = [1.38, 1.76, 2.14, 2.52], r = rng(9); for (let q = 0; q < cuts.length - 1; q++) { const a = cuts[q] + 0.03, e = cuts[q + 1] - 0.03, mid = Math.abs((a + e) / 2 - 8) < 0.1; for (const [j, y] of [B + 0.035, ...Y].entries()) { const hi = [...Y, H][j] - 0.03; if (mid) continue; if (j) k.box("oak", (a + e) / 2, y - 0.022, D / 2 - 0.02, e - a + 0.01, 0.022, D - 0.06, { tint: OAK, lm: 11, bevel: 0.003, skip: "ewn" }); { k.box("glow", (a + e) / 2, hi + (j===4?.027:.005), D - 0.07, e - a - 0.12, 0.006, 0.01, { tint: [4.6, 4.3, 3.7], lm: 0.3, skip: "", noCast: true }); for (const s of [-0.25, 0.25]) R.lamp([(a + e) / 2 + s * (e - a), hi - 0.035, D - 0.05], 1.7, [1, 0.92, 0.8]); } if (j === 4 || (j === 3 && q % 3 === 1)) { const names = ["YARROW", "LINDEN", "ORANGE", "CHAMOMILE", "ROSEMARY", "EUCALYPTUS", "FENNEL", "SAGE", "MINT", "MALLOW"]; const left=a+(j===4&&q===4?.399:0),right=e-(j===4&&q===2?.399:0),n=Math.min(5,Math.floor((right-left)/.195));
          for (let i = 0; i < n; i++) apothecaryJar(R, left + ((right-left)*(i+.5))/n, y, 0.2, 0.3 - (i % 2) * 0.03, names[(q * 3 + i + j) % 10], { turn: (r() - 0.5) * 0.5 }); } else packRow(R, k, [pain, vitamins, stomach, aid, pain][(q + j) % 5], a, e, y, D - 0.07, { seed: q * 7 + j + 3, high: hi - 0.02 }); } }
      // The old cabinet niche with a little light behind the edge.
      { const cx = 8, y0 = B + 0.035, aw = 1.3, N = 18, ah = 1.42, S = ah - aw / 2; k.poly("plaster", [cx, y0, 0.04], [1, 0, 0], [0, 1, 0], [[-aw / 2, 0], [aw / 2, 0], ...Array.from({ length: N + 1 }, (_, i): [number, number] => [Math.cos((i / N) * P) * aw / 2, S + Math.sin((i / N) * P) * aw / 2])], [], { tint: hex("#d9b47c"), lm: 14 }); k.poly("lacquer", [cx, y0, D - 0.07], [1, 0, 0], [0, 1, 0], [[aw / 2, 0], [0.71, 0], [0.71, 1.465], [-0.71, 1.465], [-0.71, 0], [-aw / 2, 0], ...Array.from({ length: N + 1 }, (_, i): [number, number] => [-Math.cos((i / N) * P) * aw / 2, S + Math.sin((i / N) * P) * aw / 2])], [], { tint: GREEN, lm: 12 }); k.grid("lacquer", [0.04, D - 0.07].map((z) => [[-aw / 2, 0] as [number, number], ...Array.from({ length: N + 1 }, (_, i): [number, number] => [-Math.cos((i / N) * P) * aw / 2, S + Math.sin((i / N) * P) * aw / 2]), [aw / 2, 0] as [number, number]].map(([u, v]): V3 => [cx + u, y0 + v, z])), { tint: mul(GREEN, 1.1), lm: 9 }); k.tube("glow", Array.from({ length: N + 3 }, (_, i): V3 => { const t = Math.min(N, Math.max(0, i - 1)), u = i === 0 ? -aw / 2 : i === N + 2 ? aw / 2 : -Math.cos((t / N) * P) * aw / 2, v = i === 0 || i === N + 2 ? 0.02 : S + Math.sin((t / N) * P) * aw / 2; return [cx + u * 0.985, y0 + v * 0.985, 0.055]; }), 0.007, 5, { tint: [1.4, 1.03, .61], lm: 0.3, noCast: true }); for (const [x, y] of [[-0.5, 0.35], [0.5, 0.35], [-0.35, 1.1], [0.35, 1.1], [0, 1.28]]) R.lamp([cx + x, y0 + y, 0.13], 1.9, [1, 0.84, 0.64]);
        k.box("oak", cx, y0 + 0.62, 0.17, aw, 0.022, 0.24, { tint: OAK, lm: 11, bevel: 0.003, skip: "n" }); apothecaryJar(R, cx - 0.42, y0 + 0.642, 0.17, 0.3, "CHAMOMILE", { turn: 0.15 }); apothecaryJar(R, cx + 0.42, y0 + 0.642, 0.17, 0.3, "EUCALYPTUS", { turn: -0.15 }); apothecaryJar(R, cx, y0 + 0.642, 0.17, 0.4, "HARBOR 1912", { ink: "#8a3b2a" }); apothecaryJar(R, cx - 0.4, y0, 0.2, 0.42, "YARROW", {}); apothecaryJar(R, cx + 0.42, y0, 0.2, 0.38, "ORANGE", {}); k.lathe("marble", cx + 0.02, y0, 0.22, [[0.07, 0], [0.075, 0.02], [0.05, 0.04], [0.08, 0.08], [0.105, 0.17], [0.112, 0.175], [0.095, 0.17], [0.06, 0.09], [0, 0.07]], 24, { tint: STONE, lm: 14 }); turned(k, "marble", [cx + 0.04, y0 + 0.09, 0.22], [cx + 0.13, y0 + 0.3, 0.25], [[0.024, 0], [0.012, 0.25], [0.01, 0.8], [0.017, 0.95], [0, 1]], 12, { tint: STONE, lm: 6 }); }
      // Gilt lettering over the counter.
      const name = (x:number,y:number,z:number,w:number,h:number,text:string)=>{
        k.box("oak",x,y,z,w,h,.067,{tint:DEEP,lm:9,bevel:.008,skip:""});
        k.rect("pic",[x-w/2+.011,y+.011,z+.035],[w-.022,0,0],[0,h-.022,0],{pic:R.pic(w,h,gilt(text),390),lm:12,noCast:true});
      };
      name(7.4,3.125,.0335,4.2,.53,"Harbor Pharmacy");
      name(8,2.48,.417,2.24,.454,"Prescriptions");
      for (const X of [5.79,9.01]) k.tube("brass",[[X,3.655,.034],[X,R.h,.034]],.008,7,{tint:BRASS,lm:3});
      k.box("oak",8,2.48,.20925,1.393,.47,.3485,{tint:DEEP,lm:6,skip:"bn"});
      for (const x of [5.6,7.4,9.2]) R.lamp([x,3.95,.5],4);
      name(1.7,2.88,.0335,.7,.64,"Rx");
      framed(k, 12.95, 1.65, 0.6, 0.8, R.pic(0.6, 0.8, mapleLeaf, 580), OAK, { mount: 0.07, f: 0.018 }); });
    yield; medFridge(R, 4.78, -5.68, 0); R.solids.push([4.4, -6, 5.15, -5.3]);
    yield; R.solids.push([-3.65, -6, 4.4, -5.5]); k.box("lacquer", -4.6, 0, -5.8, 1.46, 2.05, 0.4, { tint: DEEP, lm: 7, bevel: 0.004, skip: "bn" }); yield; coldcase(k, -4.6, -5.3, 0, 1.46, 2.05, { tint: DEEP, light: true, kinds: ["bottle", "bottle", "can", "bottle"], head: R.pic(1.4, 0.17, plaque("Cold drinks", "#072e1b", "#f4ecdc", { font: SERIF, size: 0.72, border: null, worn: 0 }), 420) }); for (const y of [0.6, 1.2, 1.7]) R.lamp([-4.6, y, -5.05], 1.6, [0.9, 0.97, 1]);
    // The old counter, white panels with a dark green rail.
    yield; { const cx = 1, cz = -3.8, W = 5, D = 1, top = 1.06, F = cz + D / 2; k.box("marble", cx, top - 0.05, cz, W + 0.04, 0.05, D + 0.04, { tint: STONE, lm: 22, bevel: 0.012, skip: "" }); k.box("oak", cx, 0.1, cz - 0.02, W - 0.04, top - 0.15, D - 0.1, { tint: mul(OAK, 0.8), lm: 8, skip: "tb" }); k.box("rubber", cx, 0, cz, W - 0.16, 0.1, D - 0.18, { tint: [0.03, 0.03, 0.03], lm: 4, skip: "tb" }); 
      k.rect("raisedPanel",[cx-W/2+.02,.1,F-.045],[W-.04,0,0],[0,.91,0],{tint:C.chalk,lm:16});
      for (let i=0;i<6;i++) k.box("lacquer",cx-2.45+i*.98,.166,F-.033,.062,.574,.035,{tint:C.chalk,lm:9,bevel:.005,skip:"nbt"});
      k.box("lacquer",cx,.638,F-.034,4.96,.102,.03,{tint:C.chalk,lm:10,bevel:.005,skip:"n"});
      for (const e of [-1,1]) {
        k.box("lacquer",cx+e*2.489,.1,cz-.01,.018,.91,.94,{tint:C.chalk,lm:10,skip:"bt"});
        k.box("lacquer",cx+e*2.486,.74,cz-.01,.044,.18,.952,{tint:GREEN,lm:10,skip:"bt"});
      }
      k.box("lacquer",cx,.74,F-.025,5.012,.18,.046,{tint:GREEN,lm:12,bevel:.004});
      for(const y of [.1,.944]) k.box("lacquer",cx,y,F-.026,5,.066,.044,{tint:C.chalk,lm:9,bevel:.004,skip:"n"});
      const topDetails=k.pieces.length;
      restShade(k, "marble", { x: cx, z: cz, w: W + 0.04, d: D + 0.04, y: top, b: 0.012, tint: STONE, lm: 22 }, [[-1.2, -3.98, 0.27, 0.2], [-0.88, -3.95, 0.27, 0.2], [-0.56, -3.98, 0.27, 0.2], [-0.15, -3.95, 0.2, 0.17], [0.2, -4.15, 0.42, 0.14], [2.35, -3.9, 0.36, 0.36], [2.78, -4.0, 0.14, 0.18], [2.0, -3.5, 0.09, 0.15], [0.36, -3.485, 0.3, 0.13], [3.22, -3.66, 0.3, 0.22], [1.0, -3.72, 0.21, 0.29], [-0.98, -3.6, 0.6, 0.12]]);
      // The old contact patches were conspicuous pale squares against the marble.
      // Give the pickup form and payment reader their own stitched writing pads.
      for(const p of k.pieces.slice(topDetails)) {
        const form=Math.abs(p.w-.3)<.001;
        if(!form && Math.abs(p.w-.18)>.001) continue;
        const pad=R.pic(p.w,p.h,(g,w,h)=>{
          const grain=rng(276);
          g.fillStyle=form?"#385249":"#414749";g.fillRect(0,0,w,h);
          for(let i=0;i<6200;i++) {
            g.fillStyle=i%3?"rgba(243,218,156,.06)":"rgba(0,0,0,.13)";
            g.fillRect(w*grain(),h*grain(),1.7,1.4);
          }
          g.strokeStyle="#161e19"; g.lineWidth=w*.015;g.strokeRect(0,0,w,h);
          g.strokeStyle="#bea26a";g.lineWidth=.004*w;g.setLineDash([.012*w,.005*w]);
          g.strokeRect(w*.023,w*.023,w*.954,h-.046*w);
        },1180);
        printFace(p,pad);
        p.o.pc=false;
      }
      // Trays on the left, the register on the right, room for the pharmacist in between.
      const TR = [C.sage, C.putty, C.fir]; for (let i = 0; i < 3; i++) recipeTray(R, k, -1.2 + i * 0.32, top, -3.98 + (i % 2) * 0.03, 0.05 - i * 0.06, TR[i], i); monitor(k, -0.15, top, -3.95, P - 0.35, { w: 0.42, up: 0.09, pic: R.pic(0.42, 0.24, program(6, { title: "Prescriptions", bar: "#1f3a30" }), 380) }); keys(k, 0.2, top, -4.15, P); for (const [i, n] of ["Rx 410", "Rx 412", "Rx 416", "Rx 418"].entries()) paperBag(R, k, -1.22 + i * 0.16, top, -3.62 + (i % 2) * 0.05, 0.1 - i * 0.12, n, { h: 0.17 + (i % 3) * 0.025 });
      const till=k.pieces.length;
      register(R, 2.35, top, -3.9, P, { lines: ["Order 214", "1 × Ibuprofen|8.99", "1 × Bandages|4.49", "Total|13.48"] }); receipts(R, 2.75, top, -4.0, P); cardReader(k, 2.0, top, -3.5, 0.15);
      payment(R,till,"$13.48");
      const stone=k.pieces.find(p=>p.mat==="marble" && p.nor[1]>.99 && Math.abs(p.pos[1]-top)<.00001 && p.w>5)!;
      cablePort(R,stone,2.15,-3.6);
      handCard(R, 2.95, top, -3.5, "Bandages\n$4.49", { w: 0.13, rot: -0.2 }); k.box("lacquer", 3.22, top, -3.66, 0.3, 0.02, 0.22, { tint: [0.8, 0.82, 0.83], lm: 6, bevel: 0.004 }); openTray(k, 0.36, top, -3.42, 0.3, GREEN); for (let i = 0; i < 7; i++) if (i !== 3) k.at(0.24 + (i % 4) * 0.075, top + 0.003, -3.45 - Math.floor(i / 4) * 0.055, (i % 3 - 1) * 0.08, () => pack(R, k, aid[8])); for (let i=0;i<6;i++) k.at(3.151+i%2*.139,top+.02,-3.727+Math.floor(i/2)*.063,.043-i*.017,()=>pack(R,k,aid[0]));
      pickup(R,top); turned(k, "lacquer", [1.12, top + 0.005, -3.62], [1.2, top + 0.005, -3.5], [[0.004, 0], [0.005, 0.9], [0.001, 1]], 7, { tint: DEEP, lm: 2 }); k.lathe("brass", 1.62, top, -3.5, [[0.04, 0], [0.042, 0.008], [0.036, 0.03], [0.012, 0.042], [0.006, 0.05], [0, 0.055]], 18, { tint: BRASS, lm: 6 }); for (let i = 0; i < 2; i++) k.at(0.685 - i * .172, top, -3.64 - i * .044, -.08 + i * .18, () => pack(R, k, pain[i])); rubberMat(k, 1, -4.85, 2.6, 0.7);
      for (const [i,x] of [-.4,2.4].entries()) k.rect("pic",[x-.42,.747,F-.0005],[.84,0,0],[0,.165,0],
        {pic:R.pic(.84,.165,gilt(sign(i?"Pick up":"Drop off")),630),lm:9,noCast:true});
    }
    // ---- two shelves to walk round, one along the sunny wall
    yield; const WH: RGB = [0.88, 0.87, 0.84], lv = [0.14, 0.5, 0.85, 1.18], G = { wood: WH, mat: "lacquer", shelf: [0.62, 0.62, 0.6] as RGB, headTint: GREEN }; yield; gondola(R, -4.5, -0.5, 0, 3.96, 0.58, 1.86, { ...G, levels: lv, head: [head("Cough & Cold"),head("Skin Care")] }, (s, j, y, x0, x1, zf, hi) => packRow(R, k, s ? skin : [care, pain, pain, pain][j], x0, x1, y, zf, { seed: s * 5 + j + 11, high: hi, prices:true })); yield; gondola(R, -4.5, 2.8, 0, 3.96, 0.58, 1.86, { ...G, levels: lv, head: [head("Supplements"),head("Baby Care")] }, (s, j, y, x0, x1, zf, hi) => packRow(R, k, s ? baby : [baby, vitamins, vitamins, vitamins][j], x0, x1, y, zf, { seed: s * 5 + j + 23, high: hi, prices:true }));
    yield; gondola(R, 5.9, 1, -P / 2, 3.96, 0.5, 2.1, { ...G, levels: [0.14, 0.52, 0.88, 1.24, 1.56], head: [head("First Aid  ·  Pain Relief"), null], one: true }, (s, j, y, x0, x1, zf, hi) => { const q = [aid, stomach, pain, aid, pain][j]; packRow(R, k, q, x0, x1, y, zf, { seed: j + 41, high: hi, prices:true }); }); k.at(5.9, 0, 1, P / 2, () => k.box("lacquer", 0, 0.02, 0.18, 3.9, 1.95, 0.12, { tint: mul(WH, 0.9), lm: 8, skip: "bn" }));
    // A small selection of everything beside the door.
    yield; byDoor(R);
    // (behind the counter: steps to the upper jars; boxes pressed flat against the wall)
    yield; twoSteps(k, 3.05, -5.2, 0.2, mul(OAK, 0.82)); yield; flatBoxes(k, -6.98, -2.2, P / 2, 6); R.solids.push([-7, -2.75, -6.68, -1.65]);
    // (this morning's delivery, half put away)
    yield; { crates(k, -6.55, 1.15, P / 2, hex("#4f7f9a"), 2); k.at(-5.75, 0, 1.6, 0.35, () => { const c: RGB = [0.52, 0.36, 0.2]; for (const s of [-1, 1]) { k.box("painted", s * 0.2, 0, 0, 0.008, 0.26, 0.3, { tint: c, lm: 6, skip: "b" }); k.box("painted", 0, 0, s * 0.15, 0.4, 0.26, 0.008, { tint: c, lm: 6, skip: "b" }); k.grid("painted", [[[s * 0.2, 0.26, s * 0.15], [s * 0.2, 0.26, -s * 0.15]], [[s * 0.31, 0.2, s * 0.15], [s * 0.31, 0.2, -s * 0.15]]], { tint: mul(c, 1.1), lm: 6 }); k.grid("painted", [[[s * 0.31, 0.199, s * 0.15], [s * 0.31, 0.199, -s * 0.15]], [[s * 0.2, 0.259, s * 0.15], [s * 0.2, 0.259, -s * 0.15]]], { tint: c, lm: 3 }); } k.rect("painted", [-0.2, 0.02, 0.15], [0.4, 0, 0], [0, 0, -0.3], { tint: c, lm: 4 }); for (let i = 0; i < 6; i++) k.at(-0.12 + (i % 3) * 0.12, 0.02, 0.06 - Math.floor(i / 3) * 0.13, 0, () => pack(R, k, [vitamins[0], vitamins[1], skin[0]][i % 3])); }); R.solids.push([-6.8, 0.9, -5.45, 1.85]); }
    // Diapers on a pallet and a chest of ice cream below the window.
    yield; { const X = -1.45, Z = 3.05; k.at(X, 0, Z, 0.13, () => { for (const x of [-0.42, 0, 0.42]) k.box("oak", x, 0, 0, 0.09, 0.085, 0.72, { tint: [0.6, 0.44, 0.27], lm: 6, skip: "b" }); for (let i = 0; i < 6; i++) k.box("oak", 0, 0.085, -0.31 + i * 0.124, 0.98, 0.018, 0.09, { tint: mul([0.66, 0.48, 0.3], 0.92 + (i % 3) * 0.07), lm: 7, skip: "b" }); 
      k.box("linen",0,.103,0,.287,.72,.404,{tint:C.cream,lm:6});
      for(let j=0;j<4;j++) for(let i=0;i<3;i++) for(let row=0;row<5;row++)
        if(i!==1 || j===3 || row===0 || row===4) k.at((i-1)*.302,.103+j*.24,(row-2)*.137,row<2?P:0,()=>diapers(R,(j+i+row)%4));
      k.box("brass",0,.085,-.356,.022,1.19,.022,{tint:BRASS,lm:4});
      k.box("oak",0,1.14,-.356,.378,.202,.036,{tint:OAK,lm:7,bevel:.009,skip:""});
      for(const e of [0,P]) k.at(0,0,-.356,e,()=>k.rect("pic",[-.18,1.149,.019],[.36,0,0],[0,.184,0],
        {pic:R.pic(.36,.184,plaque("Diapers\n$12.99","#1c382f","#fff1c8",{font:SERIF,size:.38,sub:.44}),750,"diaper-sign"),lm:10,noCast:true}));
    });
    R.solids.push([X - .55,Z - .45,X + .55,Z + .45]); }
    yield; chest(R,4.2,5.45,P,1.3,.7,.88,{glass:true,trim:GREEN,front:gilt("Ice Cream\nBlueberry  •  Vanilla  •  Maple")}); R.solids.push([3.5,5.05,4.9,5.85]);
    // ---- the glass case, its sign over it
    yield; { const x = 2.55, z = -0.4, W = 1.78, D = 0.72; k.box("lacquer", x, 0.08, z, W, 0.42, D, { tint: C.chalk, lm: 9, bevel: 0.006 }); k.box("rubber", x, 0, z, W - 0.1, 0.08, D - 0.1, { tint: [0.03, 0.03, 0.03], lm: 3, skip: "tb" }); for (const s of [-1, 1]) for (const e of [-1, 1]) k.box("brass", x + s * (W / 2 - 0.012), 0.5, z + e * (D / 2 - 0.012), 0.018, 0.52, 0.018, { tint: BRASS, lm: 2, skip: "tb" }); for (const e of [-1, 1]) { k.box("brass", x, 1.0, z + e * (D / 2 - 0.012), W, 0.02, 0.018, { tint: BRASS, lm: 2, skip: "" }); k.box("brass", x + e * (W / 2 - 0.012), 1.0, z, 0.018, 0.02, D - 0.03, { tint: BRASS, lm: 2, skip: "ns" }); k.rect("pane-clean", [x - (e * W) / 2 + e * 0.01, 0.5, z + e * (D / 2 - 0.006)], [e * (W - 0.02), 0, 0], [0, 0.5, 0], { noCast: true, lm: 0.4 }); k.rect("pane-clean", [x + e * (W / 2 - 0.006), 0.5, z + (e * D) / 2 - e * 0.01], [0, 0, -e * (D - 0.02)], [0, 0.5, 0], { noCast: true, lm: 0.4 }); } k.rect("pane-clean", [x - W / 2, 1.026, z + D / 2], [W, 0, 0], [0, 0, -D], { noCast: true, lm: 0.4 }); for (const end of [-1,1]) {
        k.box("brass",x+end*(W/2-.022),.747,z,.023,.017,D-.036,{tint:BRASS,lm:6,skip:""});
        k.box("brass",x,.743,z+end*(D/2-.025),W-.055,.014,.013,{tint:BRASS,lm:5,skip:""});
      }
      k.rect("pane-clean", [x - W / 2 + 0.02, 0.77, z + D / 2 - 0.02], [W - 0.04, 0, 0], [0, 0, -D + 0.04], { noCast: true, lm: 0.4 });
      // The brass rails conceal the lights from above. Each strip shines down.
      for(const e of [-1,1]) {
        const rail=z+e*(D/2-.012);
        k.rect("glow",[x-W/2+.03,.999,rail-.006],[W-.06,0,0],[0,0,.006],
          {tint:[4.6,4.1,3.3],lm:.3,noCast:true});
        for(const s of [-.5,0,.5]) R.lamp([x+s,.96,rail-e*.05],.6,[1,.88,.7],.025);
      }
      for(const e of [0,1]) k.at(x,0,z,e*P,()=>{
        // Beaded trim around the painted case.
        for(const y of [.113,.437]) k.box("lacquer",0,y,D/2+.009,W-.046,.036,.022,{tint:C.chalk,lm:8,bevel:.005,skip:"n"});
        for(const s of [-1,1]) k.box("lacquer",s*(W/2-.046),.149,D/2+.009,.046,.288,.022,{tint:C.chalk,lm:7,bevel:.004,skip:"n"});
        k.box("brass",0,.494,D/2,.006+W,.014,.013,{tint:BRASS,lm:6,skip:""});
        if(e) {
          packRow(R,k,[vitamins[1],vitamins[3],vitamins[5],aid[8]],-.78,.795,.776,.293,{wrap:true,seed:64,high:.984});
          packRow(R,k,aid,-.8,.8,.506,.296,{seed:50,high:.728});
        }
      });
      // Stone mortar, glass droppers and the two sizes of wooden swab.
      k.box("woolRug",x,.5,z,1.684,.006,.64,{tint:C.putty,lm:10,skip:"b"});
      k.at(x,.506,z,0,()=>{
        const white={tint:STONE,lm:7}, amber=hex("#79411e");
        k.lathe("marble",-.393,0,.175,[[.048,0],[.062,.015],[.055,.029],[.098,.088],[.103,.119],[.089,.12],[.08,.087],[.043,.044],[0,.04]],18,white);
        turned(k,"marble",[-.407,.062,.175],[-.286,.218,.175],[[.02,0],[.024,.07],[.011,.38],[.016,.9],[0,1]],12,white);
        for (const [j,X] of [-.753,-.62].entries()){
          k.lathe("pane",X,0,.179,[[0,.009],[.049,0],[.05,.101],[.046,.102],[.045,.012]],14,{lm:.5,noCast:true});
          for(let i=0;i<8;i++){
            const angle=i*2*P/8, dx=Math.sin(angle), dz=Math.cos(angle);
            const Y=.165+j*.03+.012*Math.sin(5*i);
            k.tube("oak",[[X+.021*dx,.009,.179+.021*dz],[X+.038*dx,Y,.179+.038*dz]],.005,5,{lm:2,tint:C.pine});
            k.lathe("linen",X+.038*dx,Y-.009,.179+.038*dz,[[.005,0],[.008,.01],[0,.016]],6,{tint:C.chalk,lm:2});
          }
        }
        for(const [j,X] of [-.17,-.084,.002].entries()){
          const h=.126-.012*j;
          k.lathe("gloss",X,0,.19,[[0,0],[.031,0],[.033,.01],[.033,h-.023],[.016,h-.014],[.016,h]],12,{tint:amber,lm:4});
          k.lathe("rubber",X,h,.19,[[.019,0],[.019,.017],[.009,.02],[.008,.04],[0,.045]],10,{tint:C.iron,lm:3});
          k.lathe("paper",X,.027,.19,[[.034,0],[.034,.046]],12,{tint:C.cream,lm:4});
        }
        for(const [j,X] of [.18,.338,.497,.656].entries())
          for(let row=0;row<(j===1?2:1);row++) k.at(X,row*pain[j].h,.198,-.09+j*.06,()=>pack(R,k,pain[j]));
      });
      // Green felt under the bottles leaves a clear margin of glass.
      k.box("woolRug",x,.77,z,1.595,.006,.617,{tint:C.fir,lm:13,skip:""});
      k.at(x,.776,z,0,()=>{
        for (let j=0;j<2;j++) {
          const X=j?.485:-.485;
          for(let i=0;i<4;i++) k.at(X+(i-1.5)*.092,0,.161+Math.sin(i+j)*.016,-.1+.05*i,()=>pack(R,k,storeBottles[j],undefined,true));
        }
        // Keep the comparison legible on a phone even at the smaller bottle size.
        const label:Draw=(g,w,h)=>{
          g.fillStyle="#19372e"; g.fillRect(0,0,w,h);
          g.strokeStyle="#d9b56a"; g.lineWidth=.014*h; g.strokeRect(.012*w,.035*h,.976*w,.93*h);
          g.textBaseline="middle"; g.textAlign="center"; g.fillStyle="#ffe0a2";
          fit(g,"Store brand",.5*w,.19*h,.88*w,.244*h,SERIF,"700");
          for(const [j,{name,cents}] of storeBottles.entries()) {
            const y=(.488+j*.297)*h;
            g.textAlign="left"; g.fillStyle="#fffaf0";
            fit(g,name,.054*w,y,.622*w,.258*h,SANS,"700");
            g.textAlign="right";
            fit(g,"$"+(cents/100).toFixed(2),.947*w,y,.235*w,.264*h,SANS,"800");
          }
        };
        k.box("lacquer",0,0,.271,.51,.149,.014,{tint:GREEN,lm:6,bevel:.003,skip:""});
        k.rect("pic",[-.248,.006,.279],[.496,0,0],[0,.137,0],{lm:9,noCast:true,pic:R.pic(.496,.152,label,940)});
        k.box("lacquer",0,0,.214,.3,.012,.1,{tint:GREEN,lm:3});
      });
    }
    yield; hangingSign(R,2.75,2.99,-.4,1.52,.47,"Vitamins");
    // ---- vitamins on a round stand; sun lotion and glasses
    yield; carousel(k,3.7,1.5,{wood:OAK},(j,y,r)=>{
      const n=Math.floor((r-.048)*66);
      for(let i=0;i<n;i++) {
        const a=i/n*P*2;
        if ((i*7+j*5)%13===0) continue;
        k.at(Math.cos(a)*(r-.046),y,Math.sin(a)*(r-.046),P/2-a,()=>pack(R,k,vitamins[[1,2,3,0,5][(j+Math.floor(i/3))%5]],undefined,true));
      }
    }); R.lamp([3.7,2.3,1.5],2);
    yield; { const x = -1.8, z = 1.2, W = 0.88, D = 0.44; for (const s of [-1, 1]) k.box("lacquer", x + s * (W / 2 - 0.014), 0, z, 0.028, 1.5, D, { tint: WH, lm: 9, bevel: 0.005, skip: "b" }); k.box("oak", x, 1.5, z, W + 0.02, 0.03, D + 0.02, { tint: OAK, lm: 11, bevel: 0.005, skip: "" }); k.box("lacquer", x, 0.05, z - D / 2 + 0.02, W - 0.05, 1.42, 0.02, { tint: MINT, lm: 9, skip: "b" }); for (const [j, y] of [0.1, 0.44, 0.78, 1.12].entries()) { k.box("lacquer", x, y - 0.02, z + 0.01, W - 0.056, 0.02, D - 0.05, { tint: [0.9, 0.91, 0.91], lm: 11, skip: "ew" }); if (j < 3) k.at(x, 0, z, 0, () => packRow(R, k, [[skin[3], aid[4], skin[0], vitamins[0]], [aid[4], skin[7], skin[2], skin[5]], [vitamins[0], aid[4], skin[1], vitamins[2]]][j], -W / 2 + 0.04, W / 2 - 0.04, y, D / 2 - 0.03, { seed: 71 + j, high: y + 0.3 })); else for (let i = 0; i < 5; i++) shades(x - 0.32 + i * 0.16, y + .034, z + 0.12, i + j); } k.rect("pic", [x - 0.4, 1.285, z - D / 2 + 0.0315], [0.8, 0, 0], [0, 0.16, 0], { lm: 9, noCast: true, pic: R.pic(0.8, 0.16, plaque("Sun Care", "#244334", "#fff4d8", { font: SANS, size: 0.66, border: null, worn: 0 }), 420) });  for (const s of [-0.28, 0, 0.28]) R.lamp([x + s, 1.4, z + 0.16], 0.8, COOL); k.box("glow", x, 1.492, z + 0.17, W - 0.12, 0.008, 0.012, { tint: COOLGLOW, lm: 0.3, skip: "", noCast: true });
      k.rect("pic", [x + 0.41, 0.07, z - D / 2 + 0.0085], [-0.82, 0, 0], [0, 1.38, 0], { lm: 12, noCast: true, pic: R.pic(0.82, 1.38, harborPainting("",19), 395) }); }
    yield; function shades(x: number, y: number, z: number, i: number) { const t = [[0.05, 0.03, 0.02], [0.3, 0.12, 0.05], [0.04, 0.05, 0.05], [0.5, 0.36, 0.18]][i % 4] as RGB; k.at(x, y, z, 0, () => { for (const s of [-1, 1]) { const E = Array.from({ length: 15 }, (_, a): V3 => { const q = (a / 14) * P * 2; return [s * 0.034 + Math.cos(q) * 0.026, Math.sin(q) * 0.021, 0]; }); k.tube("lacquer", E, 0.0035, 5, { tint: t, lm: 2 }); k.poly("gloss", [s * 0.034, 0, 0.0005], [1, 0, 0], [0, 1, 0], E.slice(0, 14).map((p): [number, number] => [p[0] - s * 0.034, p[1]]), [], { tint: [0.03, 0.03, 0.035], lm: 3 }); rod(k, "lacquer", [[s * 0.06, 0.006, 0], [s * 0.066, 0.004, -0.02], [s * 0.066, 0.0, -0.1], [s * 0.066, -0.031, -0.13]], 0.0028, { tint: t, lm: 1, seg: 5, steps: 2 }); } k.box("oak",0,-.034,-.009,.013,.04,.018,{tint:OAK,lm:3}); k.tube("lacquer", [[-0.009, 0.005, 0], [0, 0.009, 0.002], [0.009, 0.005, 0]], 0.003, 5, { tint: t, lm: 1 }); k.box("oak", 0, -0.034, -0.075, 0.023, 0.012, 0.138, { tint: OAK, lm: 2 }); }); }
    // ---- blood pressure, the scales, baskets, chairs
    yield; { const x = -6.6, z = 4.9; k.at(x, 0, z, P / 2, () => { k.box("lacquer", 0, 0, -0.02, 0.66, 0.72, 0.54, { tint: WHITE, lm: 10, bevel: 0.025 }); k.box("lacquer", 0, 0.7, -0.17, 0.66, 0.62, 0.24, { tint: WHITE, lm: 10, bevel: 0.025, skip: "b" }); k.box("lacquer", 0, 0.72, 0.06, 0.62, 0.035, 0.36, { tint: GREEN, lm: 9, bevel: 0.01 }); k.box("lacquer", 0, 0.94, -0.045, 0.4, 0.26, 0.012, { tint: [0.03, 0.04, 0.04], lm: 6, bevel: 0.004, skip: "n" }); k.rect("pic-lit", [-0.18, 0.96, -0.0385], [0.36, 0, 0], [0, 0.22, 0], { tint: [1.5, 1.7, 1.6], lm: 0.3, noCast: true, pic: R.pic(0.36, 0.22, (g, a, q) => { g.fillStyle = "#123b34"; g.fillRect(0, 0, a, q); g.fillStyle = "#bff2dc"; g.font = `800 ${q * 0.4}px ${SANS}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("120 / 80", a / 2, q * 0.36); g.strokeStyle = "#66d9a8"; g.lineWidth = q * 0.035; g.beginPath(); for (let i = 0; i <= 40; i++) { const t = (i % 20) / 20, v = t > 0.4 && t < 0.5 ? -0.22 : t >= 0.5 && t < 0.56 ? 0.1 : 0; g[i ? "lineTo" : "moveTo"]((a * i) / 40, q * (0.75 + v)); } g.stroke(); }, 500) }); turned(k, "gloss", [0.0, 0.86, 0.02], [0.0, 0.86, 0.24], [[.066,0],[.075,0],[.095,.05],[.095,.95],[.075,1],[.064,1]], 24, { tint: DEEP, lm: 7 }); turned(k, "rubber", [0,.86,.24], [0,.86,.02], [[.064,0],[.066,1]],24,{tint:C.iron,lm:3,flip:true}); k.box("lacquer", 0, 0.75, 0.13, 0.11, 0.03, 0.2, { tint: WHITE, lm: 3 }); soft(k, "gloss", 0.24, 0.755, 0.12, 0.05, 0.018, 0.05, { tint: hex("#c23a34"), lm: 3, e: 1, seg: 12, rows: 5 }); }); seat(-5.8,4.9); R.wall("left", () => { framed(k, 1.1, 1.95, 1.2, 0.3, R.pic(1.2, 0.3, plaque(sign("Blood Pressure"), "#1f3a30", "#f7f0e0", { font: SANS, size: 0.6, border: null, worn: 0 }), 420), BRASS, { f: 0.012, mat: "brass" }); }); }
    yield; k.at(-4.4, 0, 5.3, P, () => { k.box("lacquer", 0, 0, 0.0, 0.42, 0.1, 0.5, { tint: GREEN, lm: 9, bevel: 0.02 }); k.box("rubber", 0, 0.1, 0.05, 0.32, 0.008, 0.34, { tint: [0.03, 0.03, 0.03], lm: 6 }); k.box("lacquer", 0, 0.08, -0.17, 0.13, 1.18, 0.1, { tint: GREEN, lm: 8, bevel: 0.02, skip: "b" }); turned(k, "lacquer", [0, 1.4, -0.24], [0, 1.4, -0.08], [[0, 0], [0.19, 0.02], [0.2, 0.15], [0.2, 0.85], [0.185, 1]], 32, { tint: GREEN, lm: 9 }); turned(k, "brass", [0, 1.4, -0.082], [0, 1.4, -0.07], [[0.19, 0], [0.186, 1], [0.172, 1]], 32, { tint: BRASS, lm: 4 }); k.poly("pic-gloss", [0, 1.4, -0.0795], [1, 0, 0], [0, 1, 0], Array.from({ length: 32 }, (_, i): [number, number] => [Math.cos((i / 32) * P * 2) * 0.172, Math.sin((i / 32) * P * 2) * 0.172]), [], { lm: 10, pic: R.pic(0.344, 0.344, (g, a) => { g.fillStyle = "#f7f1e0"; g.fillRect(0, 0, a, a); g.translate(a / 2, a / 2); g.fillStyle = "#26312b"; g.textAlign = "center"; g.textBaseline = "middle"; for (let i = 0; i <= 60; i++) { const t = -P * 1.25 + (i / 60) * P * 1.5; g.save(); g.rotate(t); g.fillRect(a * 0.4, -a * 0.004, a * (i % 5 ? 0.03 : 0.055), a * 0.008); g.restore(); if (i % 10 === 0) { g.font = `800 ${a * 0.075}px ${SANS}`; g.fillText(String(i * 5), Math.cos(t) * a * 0.31, Math.sin(t) * a * 0.31); } } g.fillStyle = "#c23a34"; g.save(); g.rotate(-P * 1.25); g.fillRect(-a * 0.06, -a * 0.009, a * 0.44, a * 0.018); g.restore(); g.beginPath(); g.arc(0, 0, a * 0.03, 0, 7); g.fill(); g.fillStyle = "#26312b"; g.font = `700 ${a * 0.06}px ${SERIF}`; g.fillText("lb", 0, a * 0.2); g.setTransform(1, 0, 0, 1, 0, 0); }, 620) }); k.box("brass", 0, 0.9, -0.115, 0.05, 0.05, 0.012, { tint: BRASS, lm: 3, bevel: 0.004 }); });
    // Nested shopping baskets, only the upper one has its handles raised.
    yield; k.at(2.6,0,5.2,.05,()=>{
      k.box("lacquer",0,0,0,.423,.329,.264,{tint:GREEN,lm:7,skip:"t",bevel:.013});
      for(let i=0;i<5;i++){
        const y=.213+i*.075;
        for(const e of [-1,1]) {
          k.box("lacquer",0,y,e*.143,.47,.03,.028,{tint:GREEN,lm:5,bevel:.005,skip:""});
          k.box("lacquer",e*.224,y,0,.028,.03,.26,{tint:GREEN,lm:5,bevel:.005,skip:""});
          if(i===4){
            k.box("lacquer",0,.329,e*.129,.421,.184,.01,{tint:GREEN,lm:5,skip:"tb"});
            k.box("lacquer",e*.206,.329,0,.01,.184,.248,{tint:GREEN,lm:5,skip:"tb"});
            rod(k,"steel",[[-.219,.542,e*.01],[-.182,.557,e*.119],[.182,.557,e*.119],[.219,.542,e*.01]],.006,{tint:C.iron,lm:3,steps:3});
          }
        }
      }
      k.box("lacquer",0,.32,0,.403,.01,.248,{tint:DEEP,lm:5});
    });
    yield; for (const z of [3.4, 4.1, 4.8]) seat(6.3,z);
    // Finish the exposed edge of the bent plywood on the shared seats.
    yield; function seat(x:number,z:number) {
      waitSeat(k,x,z,-P/2,OAK);
      k.at(x,0,z,-P/2,()=>{
        const profile=[[.235,.425],[.225,.45],[.16,.462],[0,.452],[-.14,.45],[-.2,.48],[-.235,.56],[-.27,.72],[-.3,.86],[-.302,.875]];
        const edge=(u:number,i:number,s:number):V3=>[u*.24*(1-.06*Math.max(0,i-6)),profile[i][1]+(i<5?.014*u*u:0)+s*.006,profile[i][0]+(i>=5?.026*u*u+s*.006:0)];
        for(const s of [-1,1]){
          k.grid("oak",profile.map((_,i)=>[edge(s,i,s),edge(s,i,-s)]),{lm:5,tint:OAK});
          k.grid("oak",[-1,1].map(f=>[-1,-.7,0,.7,1].map(u=>edge(u,s>0?0:9,f*s))),{lm:5,tint:OAK});
          for(const d of [-.22,.21]) k.lathe("rubber",s*.2,0,d,[[.014,0],[.014,.016],[.01,.018]],8,{tint:C.iron,lm:2});
        }
      });
    }
    // ---- the door to the doctor, pictures, lamps, plants
    yield; door(R, "right", 2.1, 1.1, 2.3, [0.86, 0.88, 0.88], [0.6, 0.62, 0.63], { glazed: true }); R.wall("right", () => { minisplit(k, 0.95, 3.35); framed(k, 9.4, 1.75, 0.5, 0.66, R.pic(0.5, 0.66, harborPainting("",28), 320), OAK, { mount: 0.06, f: 0.018 }); framed(k, 10.2, 1.75, 0.5, 0.66, R.pic(0.5, 0.66, mapleLeaf, 320), OAK, { mount: 0.06, f: 0.018 }); socket(k, 2.95, 1.25, "switch"); }); R.wall("left", () => { for (const [i, x] of [4.3, 4.95, 5.6].entries()) { pot(k, x, -0.02, 0.085, 0.14, [STONE, SAGE, C.navy][i], { y: 0.705, mat:"gloss" }); if (i === 1) fern(k, x, 0.83, -0.02, 0.3, 5); else trailing(k, x, 0.83, 0.0, 0.42, i + 4, { out: P / 2, vines: 6 }); } framed(k, 8.6, 2.48, 0.9, 1.15, R.pic(0.9, 1.15, herbs, 420), OAK, { mount: 0.08, f: 0.02 }); });
    yield; R.wall("back", () => { extinguisher(R, 13.72); }); R.wall("front", () => { exitSign(R, 7, 2.98, { w: 0.46 }); evacuation(R, 13.52, 1.95); }); yield; gel(R, -1.62, 1.05, 5.3, { post: true, rot: P }); R.solids.push([-1.8, 5.1, -1.45, 5.5]); yield; bin(R, 5.55, -2.6, -P / 2, "swing"); R.solids.push([5.3, -2.8, 5.8, -2.4]); R.wall("right", () => { sheetSign(R, 2.1, 2.56, 1.0, 0.17, "Consultation", "#1f3a30", "#ffffff", { px: 380 }); });
    // On phones, thin the big fig by whole leaves. Keep the stalk for each remaining leaf.
    yield; function indoorFig(x:number,z:number,h:number,seed:number,tint:RGB){
      pot(k,x,z,.27,.46,tint,{mat:"gloss"});
      const start=k.pieces.length;
      within(k,IN,()=>fig(k,x,.41,z,h,seed,h>1.75?{leaf:.27}:{}));
      let leaf=0;
      for(const p of k.pieces.slice(start)){
        if(p.mat!=="leafy2"||p.wide!==5)continue;
        if(p.o.pc)leaf++;
        p.o.pc=h>1.75&&leaf%3===0;
      }
    }
    yield; indoorFig(6,5.2,2,3,STONE);
    yield; indoorFig(-6.35,-4,1.5,4,SAGE);
    yield; R.solids.push([-6.62,-4.28,-6.08,-3.72]);
  },
};
/** Four pressed herbs. */
function herbs(g: CanvasRenderingContext2D, w: number, h: number) { g.fillStyle = "#f3ead4"; g.fillRect(0, 0, w, h); const r = rng(3), N = ["Yarrow", "Tansy", "Chamomile", "Mint"]; for (let i = 0; i < 4; i++) { const cx = w * (i % 2 ? 0.72 : 0.28), y0 = h * (i > 1 ? 0.88 : 0.41); g.strokeStyle = "#6f7f52"; g.lineWidth = w * 0.006; g.beginPath(); g.moveTo(cx, y0); g.quadraticCurveTo(cx + w * 0.02, y0 - h * 0.18, cx - w * 0.01, y0 - h * 0.32); g.stroke(); for (let j = 0; j < 9; j++) for (const s of [-1, 1]) { const t = 0.12 + j * 0.08, x = cx + Math.sin(t * 2) * w * 0.012, y = y0 - h * 0.32 * t, l = w * (0.13 - j * 0.008) * (0.8 + r() * 0.3); g.save(); g.translate(x, y); g.rotate(s > 0 ? -0.6 - r() * 0.2 : P + 0.6 + r() * 0.2); g.fillStyle = ["#7f8f5c", "#8a9c74", "#93a468", "#6f8450"][i]; g.beginPath(); g.ellipse(l / 2, 0, l / 2, l * [0.2, 0.1, 0.06, 0.15][i], 0, 0, 7); g.fill(); g.restore(); } if (i !== 3) for (let j = 0; j < (i === 2 ? 5 : 3); j++) { const x = cx + (j - 1) * w * 0.045, y = y0 - h * (0.33 + (j % 2) * 0.025); g.fillStyle = ["#d99a2e", "#d9c04a", "#fbf6e8", ""][i]; for (let q = 0; q < 10; q++) { g.beginPath(); g.ellipse(x + Math.cos(q * 0.628) * w * 0.022, y + Math.sin(q * 0.628) * w * 0.022, w * 0.014, w * 0.007, q * 0.628, 0, 7); g.fill(); } g.fillStyle = "#b5762a"; g.beginPath(); g.arc(x, y, w * 0.013, 0, 7); g.fill(); } g.fillStyle = "#5a4632"; g.textAlign = "center"; g.font = `italic 700 ${h * 0.034}px ${SERIF}`; g.fillText(N[i], cx, y0 + h * 0.045); } }

/** One red leaf, pressed and kept under glass. */
function mapleLeaf(g:CanvasRenderingContext2D,w:number,h:number) {
  g.fillStyle="#ede1c5";g.fillRect(0,0,w,h);
  g.save();g.translate(w*.47,h*.65);g.rotate(.15);g.scale(w,w);
  g.strokeStyle="#835035";g.lineWidth=.009;g.beginPath();g.moveTo(-.04,.245);g.lineTo(0,0);g.stroke();
  const half=[[0,-.685],[.068,-.524],[.146,-.56],[.102,-.308],[.218,-.413],[.228,-.347],[.393,-.388],[.335,-.223],[.403,-.2],[.188,-.037],[.22,.04],[0,0]];
  for(const s of [-1,1]) {
    const grad=g.createLinearGradient(0,-.6,s*.23,0);
    grad.addColorStop(0,"#a84f29");grad.addColorStop(.58,s<0?"#a34226":"#973f27");grad.addColorStop(1,"#773725");
    g.fillStyle=grad;g.beginPath();
    for(const [x,y] of half) g.lineTo(s*x,y);g.fill();
    g.strokeStyle="#cf8650";g.lineWidth=.005;
    for(const [x,y] of [[0,-.62],[.36,-.36],[.36,-.2],[.124,-.505]]) {
      g.beginPath();g.moveTo(0,-.015);g.lineTo(s*x,y);g.stroke();
    }
  }
  g.restore();g.textAlign="center";g.fillStyle="#5c402c";fit(g,"Sugar maple",w*.5,h*.93,w*.6,h*.047,SERIF,"italic");
}

/** Porcelain jars still used for the dried herbs. */
function apothecaryJar(R:RoomSet,x:number,y:number,z:number,h:number,name:string,o:{turn?:number;ink?:string}) {
  const k=R.k,r=h*.295, ink = o.ink ?? "#30463f";
  k.at(x,y,z,o.turn??0,()=>{
    k.lathe("gloss",0,0,0,[[.85*r,0],[r,.077*h],[r,.708*h],[.73*r,.781*h],[.73*r,.818*h]],12,{tint:C.chalk,lm:8});
    k.lathe("brass",0,h*.818,0,[[.73*r,0],[.85*r,0],[.85*r,h*.035],[.15*r,h*.085],[.2*r,h*.15],[0,h*.17]],12,{tint:BRASS,lm:5});
    const pic = R.pic(.257,.158,(g,w,h)=>{
      g.fillStyle="#f1ecde"; g.fillRect(0,0,w,h);
      g.strokeStyle="#b68a44";g.lineWidth=h*.018;
      g.beginPath();g.ellipse(w/2,h/2,.349*w,.302*h,0,0,Math.PI*2);g.stroke();
      g.fillStyle=ink;g.textAlign="center";g.textBaseline="middle";
      fit(g,name,w*.5,h*.511,w*.593,h*.194,SERIF,"700");
    },850,"herb-"+name);
    k.grid("pic-gloss",[.12,.66].map(v=>Array.from({length:7},(_,i):V3=>{
      const a=(6-i)*Math.PI/6;
      return [(r+.0008)*Math.cos(a),v*h,(r+.0008)*Math.sin(a)];
    })),{pic,lm:9});
  });
}
