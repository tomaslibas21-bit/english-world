// Gas & Go. The shelves stay low enough to see the back counter over the chips.
import type { Spot } from "@/game/real/folk";
import { rng } from "@/game/real/kit";
import { wornMat } from "@/game/real/rooms/abarrotes";
import { bagOf, bagRow, barsOf, jarOf, jarRow, nevera as cooler, tied } from "@/game/real/rooms/botanas";
import { bin, camera, cloth, crates, deskThings, duct, evacuation, exitSign, extinguisher, fuseBox, handCard, mopBucket, receipts, register, rubberMat, wetSign } from "@/game/real/rooms/details";
import { handTruck, steelRoof, tubeLamp } from "@/game/real/rooms/forecourt";
import { BRASS, WHITE, framed, minisplit, napkins, socket, spots, stool } from "@/game/real/rooms/furniture";
import { labels } from "@/game/real/rooms/goods";
import { carton } from "@/game/real/rooms/home";
import { radio } from "@/game/real/rooms/house";
import { SANS, SCRIPT, fit } from "@/game/real/rooms/letters";
import { BLACK } from "@/game/real/rooms/machines";
import { clock, face, monitor } from "@/game/real/rooms/office";
import { entrance, fan, floor, wall, windowIn } from "@/game/real/rooms/parts";
import { hex, mul, type Draw, type RGB, type RoomSpec, type V3 } from "@/game/real/rooms/set";
import { carousel, chest, cups, goodsRow, rack, roller, waterRack, type Group } from "@/game/real/rooms/store";
import { round } from "@/game/real/rooms/shapes";
import { HARBOR as C, sash } from "../maple/in-parts";
import { asters, pumpkin } from "../maple/in-garden";
import { airpot, backSigns, bakeCase, freezerBacks, gradeGuide, head, lightClips, pumps, registerDetails, roadside, wayfinding } from "../maple/r-gas-station";
import { drink, frosted, snacks } from "../maple/r-gas-station-goods";
import { cashpoint, gondola, washerFluids, waterPacks } from "../maple/r-gas-station-store";

const CREAM=C.cream, OAK=C.walnut, RED=hex("#88352c"), SEA=hex("#28475b"), BRONZE=hex("#2b2926"), STONE=hex("#eee6d4"), GOLD=C.brass,
  STEEL:RGB=[.72,.74,.74], GREY:RGB=[.8,.82,.82], CASE=hex("#25282b"), COOL:RGB=[.95,.96,.95];
const P = Math.PI, at = (who: string, x: number, z: number, rot: number, move: string, wear: Spot["wear"], more: Partial<Spot> = {}): Spot => ({ who, x, z, rot, move, calm: 0.8, t: (x * 7 + z * 3 + 50) % 9, wear, ...more });
const people: Spot[] = [
  at("luis", -5.75, -3.45, P + 0.15, "shift", { top: "#e6dcc8", bottom: "#4a5a50" }), at("mark", 2.1, 1.45, P, "shift", { top: "#2f6f78", bottom: "#d8cbb2" }, { hold: "phone" }), at("ana", 4.35, -3.15, P, "hip", { top: "#e0a83e", bottom: "#efe4d2" }), at("sophie", 5.72, 2.6, P / 2, "shift", { top: "#efe6d4", bottom: "#b8452f" }), at("gael", 5.75, -1.42, 0, "sit", { top: "#c98263", bottom: "#3a4048" }, { seat: 0.72 }), at("beto", -3.25, 3.55, 0, "hip", { top: "#f0e6d2", bottom: "#4a5a50" }), at("ines", 3.6, 1.62, 0.1, "wait", { top: "#8fa39a", bottom: "#efe4d2", skin: "#a8734b" }),
];
const BAG = labels("bag"), BOX = labels("box"), CAN = labels("can"), BOT = labels("bottle"), g = (i: number, as: Group["as"], w: number, h: number, n: number, more: Partial<Group> = {}): Group => ({ i, as, w, h, n, ...more });
const CHIPS = [4, 5, 6, 7].map((n) => g(BAG[n], "bag", 0.17, 0.221, 3, { d: 0.07 })), TINS = CAN.slice(0, 7).map((i) => g(i, "can", 0.078, 0.11, 3)), PACK = BOX.slice(0, 5).map((i, n) => g(i, "box", 0.15, 0.2 + (n % 2) * 0.03, 2, { d: 0.055 })), DRY = [g(BOX[5], "box", 0.13, 0.19, 3, { d: 0.06 }), g(BOX[7], "box", 0.11, 0.219, 3, { d: 0.05 }), g(BOX[6], "box", 0.09, 0.15, 3, { d: 0.05 }), g(BAG[0], "bag", 0.12, 0.2, 3), g(BAG[2], "bag", 0.12, 0.2, 3)], SAUCE = [g(BOT[5], "bottle", 0.06, 0.19, 4, { glass: hex("#a3301e"), cap: RED }), g(BOT[1], "bottle", 0.064, 0.21, 3, { glass: hex("#5a2c14"), cap: GOLD }), g(BOT[6], "bottle", 0.066, 0.22, 3, { glass: hex("#9fb65a"), cap: WHITE }), g(BOT[2], "bottle", 0.066, 0.22, 3, { glass: hex("#8a1f33"), cap: WHITE })], CLEAN = [g(BOX[9], "box", 0.18, 0.218, 2, { d: 0.09 }), g(BOX[10], "box", 0.24, 0.218, 2, { d: 0.14 }), g(BOT[8], "bottle", 0.085, 0.22, 4, { glass: hex("#dfe9e2"), cap: hex("#2f6b4f") }), g(BOX[8], "box", 0.12, 0.068, 3, { d: 0.08, stack: 3 })];
const ice: Draw = (c, w, h) => { c.fillStyle = "#eef5f5"; c.fillRect(0, 0, w, h); c.strokeStyle = "#2f7f9a"; c.lineWidth = h * 0.03; c.lineCap = "round"; const flake = (x: number, y: number, s: number) => { for (let i = 0; i < 6; i++) { c.save(); c.translate(x, y); c.rotate((i * P) / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -s); c.moveTo(0, -s * 0.6); c.lineTo(-s * 0.25, -s * 0.85); c.moveTo(0, -s * 0.6); c.lineTo(s * 0.25, -s * 0.85); c.stroke(); c.restore(); } }; flake(w * 0.115, h * 0.5, h * 0.22); flake(w * 0.885, h * 0.5, h * 0.22); c.fillStyle = "#1f5f7a"; c.textAlign = "center"; c.textBaseline = "middle"; fit(c, "ICE", w / 2, h * 0.53, w * 0.5, h * 0.56, SANS, "900"); };
export const tienda: RoomSpec = {
  id: "gas-station", face: "n", h: 4.2, views: { front: 17, left: 13, back: 14 }, people, day: 8, exposure: 4.15, outside: 1.7, deep: 0.05,
  *build(R) {
    const { k, w, d } = R, B=snacks(R), lamp=(p:V3,q:number)=>R.lamp(p,q);
    // The coffee machine is under a window on the left.
    yield; const inn = entrance(R, { frame: STEEL, leaf: STEEL, h: 2.7, mat: null }), shop = [{ x: 0.5, y: 1.0, w: 4.2, h: 2.25 }, { x: 9.3, y: 1.0, w: 4.2, h: 2.25 }], side = { x: 3.2, y: 1.15, w: 2.9, h: 2.1 }, high = { x: 9.75, y: 2.72, w: 3.5, h: 0.85 },
      coffee={x:8.26,y:1.393,w:1.452,h:1.757}, finish={mat:"paintedBrick",tint:hex("#dcdacf"),dado:{h:.92,mat:"flatPanel",tint:hex("#813a32"),lm:13},skirt:null};
    yield; wall(R,"back",[high],finish); yield; wall(R,"left",[side,coffee],finish);
    yield; wall(R,"right",[],finish); yield; wall(R,"front",[inn,...shop],finish);
    yield; for(const q of shop) windowIn(R,"front",q,{frame:C.chalk,sillTint:STONE,sillMat:"marble",panes:[4,2],sill:.12});
    yield; windowIn(R,"left",side,{frame:C.chalk,sillTint:STONE,sillMat:"marble",panes:[3,2],sill:.14});
    yield; sash(R,"back",high,{pairs:2,lights:2}); yield; sash(R,"left",coffee,{pairs:1});
    yield; for(const s of ["left","right","back","front"] as const) R.wall(s,(k,len)=>{
      const rail=(x:number,b:number)=>k.box("oak",x,.912,.014,b,.049,.028,{tint:RED,bevel:.005,lm:6,skip:"n"});
      if(s==="front") {rail(inn.x/2-.006,inn.x);rail(len-inn.x/2+.006,inn.x);} else rail(len/2,len);
    });
    yield; floor(R,"linoleum",{tint:hex("#9fa49d")}); yield; wornMat(k,.12,4.22,-.05,[.12,.1,.085]);
    yield; steelRoof(R,[-3.75,-1.25,1.25,3.75],{tint:C.chalk,steel:hex("#d2cdc4")});
    // Cap the open ends of the corrugated steel roof.
    yield; for(const s of [-1,1])k.rect("lacquer",[-7,R.h,s*4.999],[14,0,0],[0,.055,0],{tint:C.chalk,lm:3,flip:s===1});
    // The shelves behind the register.
    yield; R.wall("back", () => {
      backSigns(R); for (const x of [2, 4, 6]) R.lamp([x, 3.9, 0.7], 4.5); for (const x of [7.35, 8.15]) R.lamp([x, 3.7, 0.95], 7, [1, 0.88, 0.68]);
      k.box("lacquer", 4.2, 1.14, 0.13, 3.0, 0.03, 0.25, { tint: GREY, lm: 12, bevel: 0.005, skip: "n" }); k.box("lacquer", 4.2, 1.52, 0.13, 3.0, 0.03, 0.25, { tint: GREY, lm: 12, bevel: 0.005, skip: "n" }); for (const x of [2.72, 4.2, 5.68]) k.box("lacquer", x, 1.17, 0.13, 0.026, 0.35, 0.244, { tint: GREY, lm: 7, skip: "bnt" }); k.box("glow", 4.2, 1.508, 0.2, 2.8, 0.007, 0.01, { tint: [5, 3.9, 2.6], lm: 0.3, skip: "", noCast: true }); for (const x of [3.2, 4.2, 5.2]) R.lamp([x, 1.46, 0.23], 1.3); bagRow(k, B.paper, 2.76, 3.5, 1.17, 0.25, { seed: 3, deep: 1, each: 2 }); jarRow(k, B.jars, 3.52, 4.17, 1.17, 0.25, { seed: 11, stack: 2, hi: 1.5 }); goodsRow(k, [SAUCE[1], PACK[1], CLEAN[3]], 4.23, 5.0, 1.17, 0.24, { seed: 4, deep: 1 }); jarRow(k, B.jars.slice(3), 5.02, 5.64, 1.17, 0.25, { seed: 13, stack: 2, hi: 1.5 }); jarRow(k, B.jars.slice(1, 5), 3.15, 3.91, 1.55, 0.22, { seed: 17 }); bagRow(k, B.nuts, 4.1, 5.25, 1.55, 0.22, { seed: 18, deep: 1, gone: 0.15 });
      k.box("lacquer", 3.812, 0.1, 0.22, 3.976, 0.72, 0.4, { tint: mul(GREY, 0.8), lm: 8, bevel: 0.006, skip: "bn" }); k.box("marble", 3.812, 0.82, 0.225, 3.992, 0.035, 0.43, { tint: STONE, lm: 14, bevel: 0.005, skip: "" }); for (let i = 0; i < 6; i++) { k.box("lacquer", 2.17 + i * 0.653, 0.15, 0.425, 0.6, 0.62, 0.014, { tint: RED, lm: 7, bevel: 0.004, skip: "n" }); k.box("brushed", 2.17 + i * 0.653, 0.7, 0.436, 0.16, 0.012, 0.014, { tint: STEEL, lm: 2, bevel: 0.003, skip: "n" }); }
      k.at(5.35, 0.855, 0.24, 0.1, () => monitor(k, 0, 0, 0, 0, { w: 0.42, pic: R.pic(0.42, 0.24, cameras, 520) })); radio(k, 4.72, 0.855, 0.22, -0.1, SEA); deskThings(k, 3.2, 0.855, 0.24, 0.2, ["pens", "tape", "stapler"], RED);
      clock(R,.83,3.151,.214,{rim:BRONZE,mat:"lacquer",face:face(4,12)});
    });
    // ---- coffee for the road
    yield; { const x = -6, z = -4.5; k.box("lacquer", x, 0.08, z, 1.58, 0.82, 0.78, { tint: mul(GREY, 0.8), lm: 9, bevel: 0.006, skip: "bn" }); k.box("rubber", x, 0, z, 1.48, 0.08, 0.68, { tint: BLACK, lm: 3, skip: "tb" }); k.box("marble", x, 0.9, z, 1.62, 0.036, 0.82, { tint: STONE, lm: 16, bevel: 0.006, skip: "" }); for (const s of [-1, 1]) { k.box("lacquer", x + s * 0.39, 0.13, z + 0.395, 0.76, 0.72, 0.016, { tint: RED, lm: 8, bevel: 0.004, skip: "n" }); k.box("brass", x + s * 0.06, 0.52, z + 0.408, 0.01, 0.16, 0.014, { tint: BRASS, lm: 2 }); } const T = 0.936; k.at(x - 0.32, T, z - 0.12, 0, () => { k.box("lacquer", 0, 0, 0, 0.62, 0.7, 0.46, { tint: BLACK, lm: 10, bevel: 0.02 }); k.box("steel", 0, 0.02, 0.24, 0.56, 0.025, 0.224, { tint: [0.8, 0.8, 0.8], lm: 6, bevel: 0.005 }); k.box("rubber", 0, 0.05, 0.215, 0.54, 0.24, 0.05, { tint: [0.01, 0.01, 0.01], lm: 5, skip: "nb" }); for (const s of [-0.14, 0.14]) { k.box("steel", s, 0.27, 0.27, 0.07, 0.06, 0.05, { tint: [0.85, 0.85, 0.85], lm: 4, bevel: 0.008, skip: "" }); for (const e of [-0.012, 0.012]) k.tube("steel", [[s + e, 0.27, 0.275], [s + e, 0.24, 0.275]], 0.005, 6, { tint: [0.85, 0.85, 0.85], lm: 1 }); } k.rect("pic-lit", [-0.24, 0.42, 0.2315], [0.48, 0, 0], [0, 0.22, 0], { tint: [1.3, 1.25, 1.15], lm: 0.3, noCast: true, pic: R.pic(0.48, 0.22, (c, a, b) => { c.fillStyle = "#33211a"; c.fillRect(0, 0, a, b); ["House", "Decaf", "Latte", "Cocoa"].forEach((t, i) => { const X = a * (0.135 + i * 0.243); c.fillStyle = ["#6b3d22", "#c08a5a", "#e0b98a", "#4a261a"][i]; c.beginPath(); c.arc(X, b * 0.4, b * 0.2, 0, 7); c.fill(); c.strokeStyle = "#f3e2c4"; c.lineWidth = b * 0.02; c.stroke(); c.fillStyle = "#f7ead2"; c.textAlign = "center"; c.textBaseline = "middle"; fit(c, t, X, b * 0.8, a * 0.22, b * 0.13, SANS, "700"); }); }, 520) }); }); cup2(x-.18,T+.045,z+.183); cups(k, x + 0.13, T, z - 0.2, 0.044, 9, CREAM); cups(k, x + 0.25, T, z - 0.2, 0.049, 8, hex("#c98263")); cups(k, x + 0.38, T, z - 0.2, 0.054, 7, CREAM); airpot(R,x+.62,T,z-.2); cloth(k, x - 0.62, T, z + 0.26, 0.5, [0.72, 0.74, 0.7], { stripe: RED, s: 0.8 }); napkins(k, x + 0.2, T, z + 0.14, 0.1); k.box("oak", x + 0.42, T, z + 0.16, 0.2, 0.05, 0.14, { tint: OAK, lm: 7, bevel: 0.004 }); for (let i = 0; i < 6; i++) k.box("linen", x + 0.35 + (i % 3) * 0.05, T + 0.045, z + 0.13 + Math.floor(i / 3) * 0.06, 0.03, 0.03, 0.045, { tint: [WHITE, hex("#e9c79a"), hex("#c98263")][i % 3], lm: 2 }); }
    yield; function cup2(x: number, y: number, z: number) { k.lathe("linen", x, y, z, [[0.03, 0], [0.041, 0.1]], 14, { tint: CREAM, lm: 6 }); k.lathe("gloss", x, y + 0.09, z, [[0.039, 0], [0, 0.0005]], 14, { tint: hex("#3a1d10"), lm: 3 }); }
    yield; k.lathe("lacquer", -4.6, 0, -4.5, [[0.17, 0], [0.19, 0.02], [0.2, 0.62], [0.205, 0.64], [0.18, 0.7], [0.1, 0.72], [0.09, 0.71], [0, 0.6]], 26, { tint: SEA, lm: 10 }); k.lathe("brass", -4.6, 0.62, -4.5, [[0.203, 0], [0.207, 0.008], [0.203, 0.016]], 26, { tint: BRASS, lm: 3 });
    // Painted boards and a dark oak top on the counter.
    yield; { const cx = -3, cz = -2.8, W = 4, D = 1, top = 1.05, F = cz + D / 2; k.box("soapstone", cx, top - 0.045, cz, W + 0.03, 0.045, D + 0.03, { tint: hex("#626660"), lm: 22, bevel: 0.012, skip: "" }); k.box("oak", cx, 0.1, cz - 0.02, W - 0.05, top - 0.145, D - 0.1, { tint: mul(OAK, 0.8), lm: 8, skip: "tb" }); k.box("rubber", cx, 0, cz, W - 0.16, 0.1, D - 0.18, { tint: BLACK, lm: 4, skip: "tb" }); k.rect("beadboard", [cx - W / 2 + 0.03, 0.1, F - 0.045], [W - 0.06, 0, 0], [0, top - 0.145, 0], { lm: 20, tint: C.cream }); for (const s of [-1, 1]) k.rect("beadboard", s < 0 ? [cx - W / 2 + 0.015, 0.1, cz - D / 2 + 0.05] : [cx + W / 2 - 0.015, 0.1, F - 0.045], [0, 0, s < 0 ? D - 0.095 : -(D - 0.095)], [0, top - 0.145, 0], { lm: 16, tint: C.cream }); k.box("brushed", cx, top - 0.085, F - 0.03, W - 0.01, 0.04, 0.03, { tint: RED, lm: 7, bevel: 0.004, skip: "n" }); k.box("brushed", cx, 0.1, F - 0.03, W - 0.01, 0.04, 0.03, { tint: RED, lm: 7, bevel: 0.004, skip: "n" });
      k.box("brushed", cx, 0.44, F - 0.03, 2.3, 0.36, 0.022, { tint: OAK, lm: 7, bevel: 0.004, skip: "n" }); k.rect("pic", [cx - 1.13, 0.452, F - 0.0175], [2.26, 0, 0], [0, 0.336, 0], { lm: 14, noCast: true, pic: R.pic(2.26, 0.336, pumps, 620) });
      register(R,-2.2,top,-2.82,P,{tint:BRONZE,lines:["Gas & Go","Pump 3|40.00","Coffee|1.99","Total|41.99"]});
      registerDetails(R,top);
      bakeCase(R,top);
      receipts(R,-1.9,top,-2.95,P-.1,{tint:BRONZE}); rubberMat(k,-3,-3.75,2.6,.55);
      // Lighters, pine air fresheners, and candy bars.
      { const lx = -3.32, lz = -2.5; k.box("lacquer", lx, top, lz, 0.24, 0.035, 0.1, { tint: BLACK, lm: 4, bevel: 0.004 }); for (let i = 0; i < 16; i++) { const X = lx - 0.1 + (i % 8) * 0.0285, Z = lz - 0.022 + Math.floor(i / 8) * 0.044; k.box("gloss", X, top + 0.02, Z, 0.021, 0.055, 0.011, { tint: [RED, SEA, GOLD, hex("#5f9a4f"), hex("#d9527a"), WHITE][(i * 5) % 6], lm: 2, bevel: 0.003 }); k.box("steel", X, top + 0.075, Z, 0.02, 0.012, 0.01, { tint: STEEL, lm: 1 }); } }
      { const px = -4.86, pz = -2.52; k.lathe("lacquer", px, top, pz, [[0.075, 0], [0.075, 0.01], [0.008, 0.016], [0.006, 0.46], [0.012, 0.47], [0, 0.476]], 16, { tint: BLACK, lm: 3 }); for (let i = 0; i < 12; i++) { const a = (i % 6) * 1.047 + Math.floor(i / 6) * 0.5, y = top + 0.41 - Math.floor(i / 6) * 0.2, X = px + Math.cos(a) * 0.075, Z = pz + Math.sin(a) * 0.075; k.tube("steel", [[px, y, pz], [X, y + 0.012, Z], [X, y - 0.022, Z]], 0.002, 4, { tint: STEEL, lm: 1 }); k.at(X, y - 0.02, Z, P / 2 - a, () => { for (const f of [0, 1]) k.poly("linen", [0, -0.12, f ? -0.001 : 0.001], [f ? -1 : 1, 0, 0], [0, 1, 0], [[-0.012, 0], [0.012, 0], [0.012, 0.02], [0.038, 0.02], [0.018, 0.056], [0.03, 0.056], [0.0, 0.125], [-0.03, 0.056], [-0.018, 0.056], [-0.038, 0.02], [-0.012, 0.02]], [], { tint: [hex("#3f8a4f"), hex("#3f8a4f"), GOLD, hex("#d9527a"), SEA, RED][(i + Math.floor(i / 6)) % 6], lm: 3 }); }); } }
      handCard(R,-3.611,top,-2.456,"Candy Bar\n$1.79",{w:.216,h:.134,rot:.095});
      cloth(k,-4.62,top,-3.12,.4,[.72,.74,.7],{stripe:SEA,s:.7}); roller(k,-4.4,top,-2.82,0);
      barsOf(k,B.bars[0],-3.937,top,-2.496,.01,{seed:41,left:.86});
      barsOf(k,B.bars[2],-3.937,top,-2.721,-.03,{seed:42,tall:true});
      handCard(R,-4.45,top,-2.447,"Hot Dogs",{w:.213,h:.107});
      handCard(R,-2.177,top,-2.47,"Tap your card\nDebit or credit",{w:.281,h:.151,bg:"#174264",ink:"#ffffff"});
    }
    // ---- the wall of fridges
    yield; { const x0 = 2.8, n = 4, cw = 0.85; for (let i = 0; i < n; i++) { cooler(k, x0 + cw * (i + 0.5), -4.34, cw - 0.012, 2.02, i + 1, BRONZE, {bottle:[4,0,1,2,4,5,6,3],can:[0,1,2,3,7,5,6,7]}, {
      bottle:(j,x,y,z,r,h)=>drink(R,j,x,y,z,r,h,false),can:(j,x,y,z,r,h)=>drink(R,j,x,y,z,r,h,true)
    }); for (const y of [0.45, 0.85, 1.25, 1.65]) R.lamp([x0 + cw * (i + 0.5), y, -4.08], 1.3, [0.9, 0.97, 1]); } for (const s of [0, 1]) k.box("lacquer", x0 - 0.03 + s * (n * cw + 0.06), 0, -4.5, 0.05, 2.36, 0.98, { tint: CASE, lm: 9, bevel: 0.006, skip: "b" }); k.box("lacquer", x0 + (n * cw) / 2, 2.03, -4.49, n * cw + 0.01, 0.33, 0.98, { tint: CASE, lm: 9, bevel: 0.006, skip: "n" }); k.rect("pic", [x0 + 0.04, 2.06, -3.998], [n * cw - 0.08, 0, 0], [0, 0.27, 0], { lm: 14, noCast: true, pic: R.pic(n * cw - 0.08, 0.27, (c, a, b) => { c.fillStyle = "#f7eeda"; c.fillRect(0, 0, a, b); c.fillStyle = "#8e1a10"; c.textAlign = "center"; c.textBaseline = "middle"; fit(c, "Cold Drinks     •     Bottled Water   $1.50", a / 2, b * 0.54, a * 0.95, b * 0.62, SANS, "800"); }, 420) }); }
    // The black backing closes the seams between the cooler doors.
    yield; k.box("lacquer",4.5,0,-4.66,3.407,2.03,.018,{tint:CASE,lm:5});
    // ---- shelves to walk round
    yield; for (const [n, z] of [[0, 0], [1, 2.8]] as [number, number][]) gondola(R, 2, z, 0, 3.94, 0.78, n ? 1.0 : 1.58, { wood: GREY, mat: "lacquer", levels: n ? [0.13, 0.45, 0.72] : [0.12, 0.42, 0.73, 1.0], head: n ? undefined : [head("Potato Chips   $1.99","#284637"), head("Pantry")], headTint: RED, shelf: [0.62, 0.60, 0.56] }, (s, j, y, x0, x1, zf, hi) => { const q = (n ? 0 : 2) + s; if (q === 2) { // (what one sees from the door: crisps and nuts, jars, coffee and sweets in their cartons, large bags below)
        const X = (t: number) => x0 + (x1 - x0) * t; if (j === 3) { bagRow(k, [B.crisps[2], B.nuts[0], B.crisps[0], B.nuts[4], B.crisps[3], B.crisps[4], B.crisps[6], B.nuts[1]], x0, X(0.56), y, zf, { seed: 4, each: 2, gone: 0.03, s: 1.2 }); bagRow(k, [B.nuts[2], B.crisps[1], B.crisps[9], B.nuts[5], B.crisps[8], B.crisps[11]], X(0.57), x1, y, zf, { seed: 9, each: 3, gone: 0.1, s: 1.2 }); }
        else if (j === 2) jarRow(k, B.jars, x0, x1, y, zf, { seed: 5, each: 3, hi }); else if (j === 1) { bagRow(k, B.paper, x0, X(0.36), y, zf, { seed: 2, each: 2, gone: 0.05 }); for (let i = 0; i < 5; i++) { const b = B.bars[i], a = X(0.415) + i * 0.27; barsOf(k, b, a, y, zf - 0.095, (i % 3 - 1) * 0.03, { seed: i + 2, left: [0.95, 0.6, 0.85, 0.35, 0.9][i] }); k.with({ pc: true }, () => barsOf(k, B.bars[(i + 2) % 6], a + 0.01, y, zf - 0.275, 0.02, { seed: i + 9, tall: true })); } for (const [i, a] of [0.87, 0.915, 0.958].entries()) tied(k, B.sweets[i], X(a), y, zf - 0.07 - (i % 2) * 0.05, 1.2, [RED, SEA, GOLD][i], i + 1); }
        else { bagRow(k, [B.crisps[10], B.crisps[7], B.crisps[5], B.crisps[0]], x0, X(0.42), y, zf, { seed: 6, each: 3, s: 1.14 }); goodsRow(k,PACK,X(.44),x1,y,zf,{seed:21,deep:2,high:hi}); } return; }
      const stock=[[CLEAN,PACK,DRY],[TINS,SAUCE,PACK],[],[DRY,TINS,SAUCE,CHIPS]][q][j];
      goodsRow(k,stock,x0,x1,y,zf,{seed:q*17+j+26,deep:stock===CLEAN?1:2,high:hi});
    });
    // The low shelf has a steel top for setting down groceries and a wire basket of nuts.
    yield; { const z = 2.44; k.box("lacquer", 2, 1.0, z, 3.94, 0.175, 0.035, { tint: RED, lm: 14, bevel: 0.004, skip: "b" }); k.box("lacquer", 2, 1.175, z, 3.96, 0.014, 0.05, { tint: [0.85, 0.84, 0.81], lm: 6, bevel: 0.004, skip: "" }); k.box("brushed", 2, 0.985, 2.8, 3.943, 0.022, 0.783, { tint: [0.27, 0.265, 0.26], lm: 16, bevel: 0.004, skip: "" }); k.box("lacquer", 2, 0.955, 3.196, 3.94, 0.05, 0.006, { tint: RED, lm: 5, skip: "n" });
      k.at(2, 1.0, z + 0.0182, 0, () => { const r = rng(5); for (let i = 0; i < 40; i++) { const X = (r() - 0.5) * 3.8, Y = r() < 0.6 ? 0.152 + r() * 0.018 : 0.02 + r() * 0.13, a = 0.003 + r() * r() * 0.012; k.poly("lacquer", [X, Y, 0.0006], [1, 0, 0], [0, 1, 0], Array.from({ length: 7 }, (_, q): [number, number] => [Math.cos(q * 0.9) * a * (0.6 + r() * 0.6), Math.sin(q * 0.9) * a * (0.5 + r() * 0.5)]), [], { tint: r() < 0.6 ? [0.62, 0.56, 0.5] : [0.3, 0.07, 0.06], lm: 2, noCast: true }); } });
      const S = { tint: [0.75, 0.76, 0.76] as RGB, lm: 2 }; for (const x of [0.4, 1.1, 1.9, 2.8, 3.6]) R.lamp([x, 1.0, 0.95], 3.2, [1, 0.95, 0.86], 0.3); /* (what the tubes over the aisle throw back from the board into the shelf) */ k.at(1.36, 1.05, z + 0.02, 0, () => { const a = 0.34, b = 0.1, c = 0.13; for (const y of [0, b / 2, b]) k.tube("steel", [[-a / 2, y, 0.004], [-a / 2, y, c], [a / 2, y, c], [a / 2, y, 0.004], [-a / 2, y, 0.004]], y === b ? 0.004 : 0.0022, 5, S); for (let i = 0; i <= 14; i++) k.tube("steel", [[-a / 2 + (a * i) / 14, b, c], [-a / 2 + (a * i) / 14, 0, c], [-a / 2 + (a * i) / 14, 0, 0.004]], 0.0017, 4, S); for (const e of [-1, 1]) k.tube("steel", [[e * a * 0.4, b, 0.004], [e * a * 0.4, b + 0.012, 0.0], [e * a * 0.4, b + 0.018, -0.045]], 0.004, 5, S); for (let i = 0; i < 6; i++) bagOf(k, B.nuts[i], -0.11 + (i % 3) * 0.11, 0.008, i > 2 ? 0.04 : 0.09, (i % 3 - 1) * 0.15, 0.5, i + 2); }); }
    yield; for (const [i, x, z, s] of [[0, 2.55, 2.66, 1.3], [3, 2.7, 2.72, 1.3], [1, 2.86, 2.65, 1.35], [2, 3.0, 2.74, 1.3]]) jarOf(k, B.jars[i], x, 1.007, z, i * 0.7, s); 
    yield; for(let i=0;i<8;i++) drink(R,i<4?4:6,3.166+i*.097,1.007,2.837,.036,.237,false);
    // The freezers, bottled water, red chip stand and window displays.
    yield; const chests=k.pieces.length;
    yield; chest(R, -5.6, 0.6, 0, 1.48, 0.78, 0.86, { glass: true, trim: SEA, front: (c, a, b) => { c.fillStyle = "#f3cdb8"; c.fillRect(0, 0, a, b); for (let i = 0; i < 5; i++) { const x = a * (0.1 + i * 0.2), t = ["#d9527a", "#f0c25a", "#6fae9f", "#8a5a3a", "#e2734a"][i]; c.fillStyle = t; c.beginPath(); c.roundRect(x - b * 0.12, b * 0.1, b * 0.24, b * 0.4, b * 0.12); c.fill(); c.fillStyle = "#e9cf9c"; c.fillRect(x - b * 0.025, b * 0.5, b * 0.05, b * 0.14); } c.fillStyle = "#7a2f3a"; c.textAlign = "center"; c.textBaseline = "middle"; fit(c, "Ice Cream & Pops", a / 2, b * 0.82, a * 0.7, b * 0.26, SCRIPT); }, fw: 1.3 }); yield; chest(R, -2.7, 2.2, 0, 1.42, 0.82, 0.92, { trim: SEA, front: ice, fw: 1.2 });
    yield; freezerBacks(R,chests);
    yield; { const fx = R.pic(1.3, 0.7, frosted, 420); k.rect("pic-gloss", [-3.35, 0.9268, 2.55], [1.3, 0, 0], [0, 0, -0.7], { pic: fx, lm: 9 }); for (const x of [-3.35, -2.69, -2.05]) k.box("brushed", x, 0.9235, 2.2, 0.026, 0.014, 0.72, { tint: STEEL, lm: 4, skip: "b" }); k.box("rubber", -2.58, 0.931, 2.2, 0.03, 0.02, 0.2, { tint: BLACK, lm: 2 }); } waterRack(k, -6.3, 3.05, 0, 0.98); 
    yield; const sweets = R.pic(0.94, 0.176, head("Snacks","#24384a"), 420); k.at(-3, 0, 0.3, 0, () => { for (const s of [0, 1]) k.at(0, 0, 0, s * P, () => { rack(k, 0, 0.116, 0, 0.98, 1.0, 0.23, 3, { wood: RED, mat: "beadboard" }, (j, y, z, x0, x1) => { bagRow(k, [[B.crisps[0], B.crisps[1], B.nuts[0], B.crisps[2], B.crisps[4]], [B.crisps[3], B.crisps[7], B.nuts[3], B.crisps[9], B.crisps[6]], [B.crisps[8], B.nuts[4], B.crisps[5], B.crisps[10], B.crisps[11]]][(j + s) % 3], x0, x1, y, z + 0.034, { seed: j * 3 + s + 2, each: 1, deep: j ? 1 : 2, gone: 0, s: [1.1, 1.09, 1.12][j] }); }); k.rect("pic", [-0.47, 1.012, 0.0225], [0.94, 0, 0], [0, 0.176, 0], { lm: 10, noCast: true, pic: sweets }); }); k.box("oak", 0, 1.0, 0, 0.98, 0.2, 0.043, { tint: OAK, lm: 7, bevel: 0.004 }); });
    yield; rack(k, 4.6, 4.3, P, 1.42, 0.98, 0.38, 3, { wood: STEEL, mat: "lacquer" }, (j, y, z, x0, x1) => { bagRow(k, B.crisps.slice(j * 4, j * 4 + 4), x0, x1, y, z + 0.03, { seed: j + 31, each: 2, deep: 1, gone: 0.1, s: 1.06 }); });
    yield; rack(k, -3.2, 4.3, P, 1.26, 0.98, 0.28, 3, { wood: STEEL, mat: "lacquer" }, (j, y, z, x0, x1) => { const C = labels("cover"); for (let i = 0; i < 5; i++) { const X = x0 + ((x1 - x0) * (i + 0.5)) / 5, L = C[(i * 3 + j * 2) % 8], e = 0.012 / 8, U = L % 8, V = Math.floor(L / 8); k.grid("goods-gloss", [[[X - 0.105, y + 0.002, z + 0.015], [X + 0.105, y + 0.002, z + 0.015]], [[X - 0.105, y + 0.27, z - 0.045], [X + 0.105, y + 0.27, z - 0.045]]], { pic: [U / 8 + e, 1 - (V + 1) / 8 + e, (U + 1) / 8 - e, 1 - V / 8 - e], lm: 9 }); } });
    // Keep the cash machine by the side wall. A second one fits the stand beside the door.
    yield; const atm=head("ATM","#173652");
    yield; cashpoint(R,6.62,2.6,-P/2,C.navy,atm);
    yield; k.at(2,0,4.32,P,()=>{
      cashpoint(R,0,0,0,hex("#35544d"),head("Harbor Bank","#214b41"));
      for(const x of [-.23,.23]) k.box("steel",x,1.68,-.076,.028,.499,.03,{tint:SEA,lm:3});
      k.box("lacquer",0,2.179,-.076,.756,.246,.046,{tint:C.navy,bevel:.01,skip:"",lm:6});
      k.rect("pic",[-.366,2.191,-.051],[.732,0,0],[0,.222,0],{pic:R.pic(.732,.222,atm,366),lm:8,noCast:true});
    },.916);
    // ---- a high table for a coffee before one drives on
    yield; round(k, "marble", 5.75, 1.02, -0.75, 0.36, 0.032, { tint: STONE, lm: 18, seg: 36, edge: "oak", edgeTint: OAK }); k.lathe("steel", 5.75, 0.002, -0.75, [[0.24, 0], [0.24, 0.01], [0.12, 0.022], [0.03, 0.035], [0.024, 0.1]], 26, { tint: BRONZE, lm: 16 }); k.lathe("steel", 5.75, 0, -0.75, [[0.024, 0.1], [0.024, 0.98], [0.12, 1.02]], 14, { tint: BRONZE, lm: 7 }); yield; stool(k, 5.75, -1.42, 0.74, OAK, { r: 0.17, metal: true, seatTint: RED, seat: "leather" }); yield; stool(k, 6.4, -0.5, 0.74, OAK, { r: 0.17, metal: true, seatTint: RED, seat: "leather" }); k.lathe("linen", 5.66, 1.052, -0.88, [[0.03, 0], [0.041, 0.1], [0.043, 0.104], [0.036, 0.112], [0, 0.113]], 14, { tint: CREAM, lm: 6 }); yield; napkins(k, 5.88, 1.052, -0.68, 0.4); R.solids.push([5.45, -1.05, 6.05, -0.45], [5.56, -1.62, 5.94, -1.22], [6.2, -0.7, 6.6, -0.3]);
    // Directions to the highway, the air machine and the restroom.
    yield; R.wall("right",()=>{
      framed(k,8.125,2.746,2.27,.478,R.pic(2.27,.478,head("Restroom around the side\nAsk for the key at the counter"),410),OAK,{f:.029});
      minisplit(k,3.8,3.1); extinguisher(R,6.35); evacuation(R,8.55,1.72);
      fuseBox(k,1.55,1.5,{top:3.8}); duct(k,[[6.733,1.31],[6.733,3.8]]);
      framed(k,5.2,1.95,1.25,.9,R.pic(1.25,.9,wayfinding,580),OAK,{mount:.07,f:.02});
      socket(k,6.733,1.25,"switch");
    });
    yield; R.wall("left",()=>{
      framed(k,7.165,2.354,1.502,.498,R.pic(1.502,.498,head("Tire Air   $1.50\nAround the back"),500),OAK,{f:.024});
      framed(k,1.772,2.16,1.581,1.226,R.pic(1.581,1.226,gradeGuide,600),OAK,{f:.037});
      pumpkin(k,3.62,1.155,.043,.522); pumpkin(k,3.847,1.155,.048,.449);
    });
    yield; spots(k, -6.4, 1.6, 3.95, -3.55, -1, 6, lamp, { power: 11, up: 0.25 }); yield; spots(k, 2.6, 6.4, 3.95, -2.4, -1, 3, lamp, { power: 11, up: 0.25 }); const top = R.h - 0.36; for (const [x, z, n, y] of [[2, 1.25, 3, 3.25], [2, -1.25, 3, 3.25], [-4.4, 1.25, 2, 3.25], [-3.2, -1.25, 3, 3.25], [-3.3, 3.75, 2, 3.25], [4.6, 3.75, 2, 3.25], [5.9, -1.25, 1, 3.25]] as [number, number, number, number][]) {
      const length=n*1.22+.06;
      tubeLamp(R,x,y,z,length,{power:n*7,color:COOL,top,dead:n===2&&x>0});
      lightClips(R,x,y,z,length);
    }
    // Light from the tube fixtures above the two aisles.
    yield; for (const x of [2.9, 4.4, 5.9]) R.lamp([x, 3.75, -3.7], 5, COOL, 0.35); for (const z of [-3.2, -0.4, 2.4]) { R.lamp([5.7, 3.6, z], 4, COOL, 0.35); R.lamp([-5.7, 3.6, z], 4, COOL, 0.35); } for (const x of [-4.4, -3, -1.6]) R.lamp([x, 2.6, -0.9], 5, COOL, 0.3); for (const x of [0.9, 2.2, 3.5]) R.lamp([x, 2.7, 1.55], 4, COOL, 0.3); R.lamp([-3, 1.9, 1.5], 2.4, COOL, 0.25);
    // (a tray for the cables, a pipe along the roof)
    yield; k.box("steel", -0.4, R.h - 0.42, 0.2, 0.2, 0.05, 9.9, { tint: GREY, lm: 3, skip: "" }); for (const e of [0, 0.05, 0.09]) k.tube("rubber", [[-0.46 + e, R.h - 0.365, -4.7], [-0.45 + e, R.h - 0.365, 0], [-0.46 + e, R.h - 0.365, 5]], 0.011, 6, { tint: [BLACK, [0.35, 0.36, 0.36] as RGB, BLACK][Math.round(e * 20)] ?? BLACK, lm: 2 }); k.tube("steel", [[-6.9, R.h - 0.385, 4.99], [-6.9, R.h - 0.385, -4.99]], 0.03, 10, { tint: hex("#a83c28"), lm: 3 });
    yield; fan(R, -1.0, 2.3, { blades: STEEL, drop: 0.75 }); yield; fan(R, 4.4, -2.5, { blades: STEEL, drop: 0.75 });
    yield; R.wall("right",()=>{
      framed(k,5.2,1.196,1.22,.316,R.pic(1.22,.316,roadside,700),OAK,{f:.017});
    });
    // The top shelf has oil. The blue gallon jugs fill the other three.
    yield; washerFluids(R);
    // Travel mugs on the round stand. A delivery still waits on the hand truck.
    yield; carousel(k,5.2,.95,{wood:OAK,boards:[[.4,.36],[.78,.34],[1.16,.3]]},(j,y,r)=>{
      for(let i=0;i<6;i++) {
        const a=i*P/3+j*.31, x=Math.cos(a)*r*.58,z=Math.sin(a)*r*.58;
        k.lathe("brushed",x,y,z,[[.048,0],[.051,.012],[.056,.161],[.054,.185]],12,{tint:[RED,SEA,C.fir,C.cream][(i+j)%4],lm:7});
        k.lathe("lacquer",x,y,z,[[.053,.183],[.056,.186],[.056,.198],[.045,.207],[0,.207]],12,{tint:BLACK,lm:5});
      }
    });
    yield; R.solids.push([4.85,.6,5.55,1.3]); yield; handCard(R,5.2,1.16,1.207,"Travel Mugs\n$9.99",{w:.187,h:.1,rot:.05});
    yield; handTruck(k, -0.42, -0.42, 0.25); k.at(-0.42, 0, -0.42, 0.25, () => { carton(k, 0, 0.016, 0.2, 0.03, 0.4, 0.3, 0.3, {}); carton(k, 0.01, 0.316, 0.2, -0.05, 0.38, 0.27, 0.29, {}); carton(k, -0.01, 0.586, 0.2, 0.06, 0.36, 0.24, 0.28, { open: true }); k.box('paper',-.01,.606,.2,.34,.036,.252,{tint:C.pine,lm:3}); for (let i = 0; i < 6; i++) bagOf(k, B.crisps[[7, 6, 7, 6, 7, 6][i]], -0.085 + (i % 2) * 0.165, 0.642, 0.115 + Math.floor(i / 2) * 0.08, 0.12 * ((i * 5) % 3 - 1), 0.96, i + 13); }); R.solids.push([-0.72, -0.62, -0.12, 0.05]);
    yield; crates(k, 2.35, -4.62, 0.04, hex("#c23b2a"), 4, { full: true, glass: hex("#3a2010") }); yield; crates(k, 1.88, -4.66, -0.05, hex("#2f6f4f"), 3, { full: true, glass: hex("#5f8a4a") }); R.solids.push([1.65, -4.85, 2.6, -4.4]); yield; waterPacks(R, 0.75, -4.55, 0, 3, 4); R.solids.push([0.25, -4.85, 1.25, -4.3]); k.box("oak",.758,.952,-4.41,.262,.011,.106,{tint:C.pine,lm:4,bevel:.002,skip:""});
    yield; handCard(R, 0.758, .963, -4.41, "Water   12 pack\n$8.99", { w: 0.24, h: 0.15, rot: 0, bg: "#faebcd" });
    yield; R.wall("front", () => { exitSign(R, 7, 3.05, { w: 0.42 }); });
    yield; camera(k, -5.2, 3.72, 0.2, "dome"); k.tube("steel", [[-5.2, 3.7, 0.2], [-5.2, R.h, 0.2]], 0.012, 6, { tint: GREY, lm: 1 }); yield; camera(k, 4.6, 3.72, -1.0, "dome"); k.tube("steel", [[4.6, 3.7, -1.0], [4.6, R.h, -1.0]], 0.012, 6, { tint: GREY, lm: 1 });
    yield; wetSign(R, -5.35, -2.95, 0.5); yield; mopBucket(k, 6.6, -3.25, 0.3); R.solids.push([6.35, -3.55, 6.9, -2.95]); yield; bin(R, 1.25, 4.62, P, "swing", [0.2, 0.22, 0.23]); R.solids.push([1.22, 4.45, 1.45, 4.8]);
    yield; k.box("oak",6.45,0,4.45,.46,.431,.461,{tint:C.oak,bevel:.01,lm:7});
    yield; asters(k,6.45,.431,4.45,1.695,22,hex("#af6b38")); R.solids.push([6.2,4.2,6.7,4.7]);
  },
};
/** Four pictures from the security monitor. */
function cameras(c: CanvasRenderingContext2D, w: number, h: number) { const r = rng(4); c.fillStyle = "#0b0d0f"; c.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { const x = (i % 2) * w * 0.5 + 2, y = Math.floor(i / 2) * h * 0.5 + 2, W = w * 0.5 - 4, H = h * 0.5 - 4, g = c.createLinearGradient(x, y, x, y + H); g.addColorStop(0, "#59626a"); g.addColorStop(1, "#8b9499"); c.fillStyle = g; c.fillRect(x, y, W, H); c.fillStyle = "#6d767c"; c.beginPath(); c.moveTo(x, y + H); c.lineTo(x + W * 0.3, y + H * 0.35); c.lineTo(x + W * 0.75, y + H * 0.35); c.lineTo(x + W, y + H); c.fill(); for (let j = 0; j < 5; j++) { c.fillStyle = ["#2f363b", "#c3c9cb", "#454d53"][j % 3]; c.fillRect(x + W * (0.08 + r() * 0.75), y + H * (0.3 + r() * 0.35), W * (0.06 + r() * 0.12), H * (0.12 + r() * 0.2)); } c.fillStyle = "#e9efe9"; c.font = `600 ${H * 0.13}px monospace`; c.textBaseline = "top"; c.textAlign = "left"; c.fillText(["PUMP 1", "PUMP 3", "ENTRY", "AISLE"][i], x + W * 0.04, y + H * 0.05); c.fillText("10:42", x + W * 0.74, y + H * 0.82); } }
