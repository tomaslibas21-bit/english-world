// The Visitor Center in the old boathouse. Chuck marks the way on a free street map.
// A second map hangs above the green boards. The town wharf stands on its own table.
import type { Spot } from "@/game/real/folk";
import { HARBOR as C, milkPendant, sash } from "../maple/in-parts";
import { harborPainting } from "../maple/in-coast";
import { coastChart } from "../maple/in-art";
import { hydrangeas, pumpkin } from "../maple/in-garden";
import { mapleSyrup } from "../maple/in-food";
import { terminal } from "../maple/r2-lettering";
import { wireless, fareCard, townGuide, headland, pierStudy, jazz, photoWalk, busSchedule, waterfront, buoyRail, tourSlate, localHours, mapleBoughs, cameraBody } from "../maple/r-visitor-center";
import { BRASS, IRON, WHITE, basket, bench, cup, drumTable, framed, garrafon, pot, rattanChair, stool } from "@/game/real/rooms/furniture";
import { books } from "@/game/real/rooms/goods";
import { fern, within } from "@/game/real/rooms/greens";
import { SANS, SERIF, fit, plaque } from "@/game/real/rooms/letters";
import { clock, leaflets, notice, papers, raised, sheetSign } from "@/game/real/rooms/office";
import { ceiling, door, entrance, fan, wall } from "@/game/real/rooms/parts";
import { hex, mul, type Draw, type RGB, type RoomSpec, type V3 } from "@/game/real/rooms/set";
import { rod, soft } from "@/game/real/rooms/shapes";
import { type Kit, rng } from "@/game/real/kit";
import { bin, camera, cardReader, evacuation, exitSign, extinguisher, handCard, papers as notes, receipts, register, rubberMat, sandMat, wallFan } from "@/game/real/rooms/details";
import { radio } from "@/game/real/rooms/house";
import { grime, grimeOn, grimeUnder, stands } from "@/game/real/rooms/grime";

const OAK = C.oak, SEA = hex("#526953"), SE = "#344d42", CORAL = C.madder, SAND = C.cream, STONE = C.putty, BRONZE = hex("#3e3529"), LINEN = C.cream, SUN = hex("#c7924a");
const TEAK2 = hex("#895939");
const P = Math.PI, INK = hex("#112b26");
const prints = () => [headland(), pierStudy(true), coastChart(), pierStudy(false), harborPainting("Maple Harbor",44), townGuide];
const guides = ["The Lighthouse","Harbor Tours","Whale Watching","Town Beach","Art Museum","Photo Walk","Bus Schedule"];
function cover(i: number):Draw {
  const view = [headland(),harborPainting("",33),coastChart(),headland(true),harborPainting("",19),photoWalk,busSchedule][i];
  return (g,w,h)=>{
    g.save();g.beginPath();g.rect(0,0,w,h*.64);g.clip();view(g,w,h*.64);g.restore();
    g.fillStyle = [SE,"#304964","#683a2d","#4b6170","#806940","#654342",SE][i];g.fillRect(0,h*.64,w,h*.36);
    g.fillStyle = "#fff2dd";g.textAlign = "center";g.textBaseline = "middle";
    fit(g,guides[i],w*.5,h*.77,w*.92,h*.102,SERIF,"700");fit(g,"Maple Harbor",w*.5,h*.91,w*.82,h*.053,SANS);
  };
}
const people: Spot[] = [
  { who: "maggie", x: -1.7, z: 2.78, rot: P, move: "wait", hold: "phone", t: 2, wear: { top: "#dd8a6c", bottom: "#efe6d3" } }, { who: "frank", x: -2.65, z: 2.82, rot: P + 0.15, move: "wait", t: 5, wear: { top: "#e9e2d0", bottom: "#7a705c" } }, { who: "lucy", x: -5.72, z: 2.25, rot: -P / 2, move: "wait", t: 1, wear: { top: "#3f8f86", bottom: "#efe4d2" } },
  { who: "mark", x: 5.55, z: 0.95, rot: P / 2, move: "wait", t: 4, wear: { top: "#efe6d4", bottom: "#4f6472" } }, { who: "ana", x: 3.75, z: -4.35, rot: P - 0.2, move: "shift", hold: "phone", t: 6, wear: { top: "#e9b65a" } }, { who: "rene", x: 4.75, z: -4.3, rot: P + 0.25, move: "talkB", t: 3, wear: { top: "#cfe0d6", bottom: "#5a5344" } }, { who: "pili", x: -3.5, z: 4.15, rot: P, move: "sit", seat: 0.42, t: 2, wear: { top: "#f1ead9", bottom: "#c9654a" } }, { who: "sophie", x: 2.45, z: 0.35, rot: P / 2 - 0.35, move: "sit", seat: 0.4, t: 3, wear: { top: "#d9b56a", bottom: "#f0e8d8" } }, { who: "luis", x: -4.3, z: 4.15, rot: P, move: "sitTalk", seat: 0.42, t: 7, wear: { top: "#5f8f9a", bottom: "#d9cdb4" } },
];

export const visitor: RoomSpec = {
  id: "visitor-center", face: "s", h: 4.3, views: { front: 22, left: 24, right: 18 }, people, day: 8, exposure: 4.08, outside: 1.18, deep: -.06, polish: 0.6, park: { left: 6, right: 6 },
  *build(R) {
    const { k, w, d } = R, inn = entrance(R, { frame: C.chalk, leaf: SEA, h: 2.7, mat: C.fir });
    // ---- the shell
    yield; const W = { front: [{ x: 0.7, y: 0.75, w: 3.9, h: 2.5 }, { x: 9.4, y: 0.75, w: 3.9, h: 2.5 }], left: [{ x: 5.7, y: 0.75, w: 2.3, h: 2.5 }, { x: 9.0, y: 0.75, w: 2.1, h: 2.5 }], right: [{ x: 1.9, y: 0.75, w: 2.7, h: 2.5 }] }, WB = hex("#e0d9c7"), GB=hex("#5e7466");
    yield; const L = { mat: "listones", tint: WB, skirt: { h: 0.13, tint: SEA, mat: "painted" }, dado: { h: 1.25, tint: GB, mat: "beadboard", rail: SEA } }, DRIFT=hex("#997458");
    // The closed restroom door at the end of the aisle left of the information desk.
    const wc = 3.91, width = .94, height = 2.05;
    yield; wall(R, "back", [{ x: wc - width / 2, y: 0, w: width, h: height, blind: .12 }], L);
    yield; door(R, "back", wc, width, height, SEA, C.chalk, { mat: "painted" });
    yield; wall(R, "left", W.left, L); yield; wall(R, "right", W.right, L); yield; wall(R, "front", [inn, ...W.front], L);
    yield; for(const s of ["front","left","right"] as const) for(const q of W[s]) sash(R,s,q,{pairs:q.w>3?3:2,lights:6,sill:.14});
    yield; { const Q = 0.92, A = w / 2, B = d / 2; k.grid("floorboards", [[[-A, 0, B], [A, 0, B]], [[-A, 0, -B], [A, 0, -B]]], { uvs: [0, 0, 0, w * Q, d * Q, 0, d * Q, w * Q], lm: 24, noCast: true, tint: [.407, .276, .168] }); } sandMat(k, 0, 4.35, 1.8, 0.8); 
    yield; k.lathe("braid", 3.05, 0, 0.75, [[1.3,0],[1.3,.008],[0,.008]], 48, {tint:C.pine,lm:14});
    yield; for(let i=1;i<=16;i++) k.lathe("braid",3.05,.008,.75,[[.079*i+.032,0],[.079*i,.003],[.079*i-.042,0]],40,{tint:[SEA,C.pine,C.cream,C.walnut,C.oak,C.cream][i%6],lm:7,noCast:true});
    yield; const first=k.pieces.length;
    yield; rattanChair(k, 2.45, 0.35, P / 2 - 0.35, { rods: C.oak, linen: LINEN, pillow: SEA }); yield; rattanChair(k, 3.55, 1.45, -P + 0.45, { rods: C.oak, linen: LINEN, pillow: C.cream });
    yield; for (const q of k.pieces.slice(first)) if(q.mat==="linen"){q.mat="tartan";q.o.tint=[.41,.63,.79];}
    yield; drumTable(k, 3.45, 0.35, 0.34, 0.4, { mat: "boards", tint: OAK }); yield; papers(k, 3.4, 0.4, 0.4, 0.7, 3, { w: 0.3, h: 0.21, pic: R.pic(0.3, 0.21, townGuide, 1470, "smallmap") }); yield; cup(k, 3.6, 0.4, 0.2, SEA, { fill: [0.62, 0.38, 0.2], turn: 1 }); R.solids.push([2.05, -0.05, 2.85, 0.75], [3.15, 1.05, 3.95, 1.85], [3.1, 0.0, 3.8, 0.7]);
    yield; ceiling(R, { tint: [.93, .896, .79], mat: "listones", lm: 8 }); { const q = rng(8); for (let i = 0; i < 8; i++) { const X = -w / 2 + (w * (i + 0.5 + (q() - 0.5) * 0.2)) / 8, a = 0.16 + q() * 0.05, b = 0.23 + q() * 0.045; k.box("oak", X, R.h - b, 0, a, b, d, { tint: mul(DRIFT, 0.78 + q() * 0.4), lm: 9, bevel: 0.014, skip: "tns", rot: true, off: [q() * 9, q() * 9] });
    } }
    yield; canoe(R, 0.12, 3.38, 0.2, 3.8);
    // Three views of the coast above the file drawers.
    yield; R.wall("back", () => {
      raised(R,5.51,3.39,6.42,.545,"Welcome to Maple Harbor!",INK,{font:SERIF,space:.017,deep:.021,px:354});
      [pierStudy(true),harborPainting("",17),pierStudy(false)].forEach((view,i)=>{
        const x=5.52+i*1.48;
        framed(k,x,2.18,1.08,.94,R.pic(1.08,.94,view,455),C.walnut,{f:.052,mount:.045});
        R.lamp([x,3.05,.5],3.4,[1,.86,.66]);
      });
      framed(k,11.58,2.52,3.86,2.27,R.pic(3.86,2.27,townGuide,428),C.walnut,{f:.065,mount:.021}); for (const x of [10.5, 11.6, 12.7]) R.lamp([x, 3.75, 0.7], 6, [1, 0.88, 0.7]);
      framed(k,2.26,2.26,1.84,1.16,R.pic(1.84,1.16,headland(),532),C.walnut,{f:.06,mount:.026});
      k.box("oak", 6.98, 0.98, 0.17, 4.6, 0.04, 0.32, { tint: OAK, lm: 14, bevel: 0.006, skip: "n" }); k.box("oak", 6.98, 0.1, 0.17, 4.5, 0.88, 0.3, { tint: mul(OAK, 0.88), lm: 7, skip: "bnt" }); for (let i = 0; i < 6; i++) k.box("oak", 4.73 + 0.75 * (i + 0.5), 0.14, 0.33, 0.73, 0.8, 0.02, { tint: OAK, lm: 7, bevel: 0.004, skip: "n", rot: true, off: [i * 0.7, i * 0.3] }); k.box("oak", 6.98, 0, 0.15, 4.4, 0.1, 0.24, { tint: mul(OAK, 0.5), lm: 3, skip: "bnt" }); books(k, 4.85, 5.7, 1.02, 0.16, 14, { h: 0.25 }); cup(k,6.05,1.02,.16,C.navy); basket(k, 6.45, 1.02, 0.17, 0.11, 0.14); for (let i = 0; i < 5; i++) k.box("paper", 6.4 + i * 0.025, 1.06, 0.14 + (i % 2) * 0.04, 0.02, 0.22, 0.1, { tint: [WHITE, SEA, SUN, CORAL, WHITE][i], lm: 2 }); pot(k, 7.95, 0.17, 0.085, 0.14, SEA, { y: 1.02, saucer: false, mat: "gloss" }); within(k, [-w / 2, -d / 2, w / 2, d / 2], () => fern(k, 7.95, 1.14, 0.17, 0.3, 6));
      clock(R,1.27,3.39,.30,{rim:C.walnut,mat:"oak"}); buoyRail(k,2.25,1.47);
      sheetSign(R,wc,1.59,.56,.154,"Lobster Buoys",SE,"#f8eaca",{z:.028,px:720,font:SERIF,rim:C.brass}); glassOf(R,9.33,2.6);
      for (let i = 0; i < 3; i++) k.box("linen", 8.55, 1.02 + i * 0.03, 0.17, 0.3 - i * 0.02, 0.028, 0.22, { tint: [SEA, SAND, CORAL][i], lm: 4, bevel: 0.003 }); cup(k,8.98,1.02,.16,C.cream);
    });
    yield; yield* counter(k, R); yield; yield* model(k, R); yield; traps(k, R, 6.35, 4.05); R.solids.push([5.9, 3.7, 6.8, 4.4]); yield; fishing(k, R);
    // ---- the two bookcases, the rack of leaflets, what one takes home, the postcards
    yield; for (const [i, x] of [-5.5, -4].entries()) bookcase(R,k, x, -1, i);
    yield; R.wall("left", () => { 
      const lf=guides.map((_,i)=>R.pic(.105,.22,cover(i),1070,"fold"+i));
      evacuation(R, 0.55, 1.9); extinguisher(R, 5.02); notes(R, 0.95 - 0.4, 1.5, 3, 7, { notes: ["Boat slip\nfor rent", "Used\nkayak", "Fall art\nclasses"], w: 0.16 }); leaflets(k, 3.6, 0.42, 1.86, 4, 12, lf, { wood: OAK, step: 0.33 }); k.box("oak", 3.6, 0, 0.14, 1.86, 0.42, 0.26, { tint: mul(OAK, 0.88), lm: 6, bevel: 0.006, skip: "bn" }); sheetSign(R, 3.6, 2.0, 1.35, 0.18, "Free Guides", SE, "#fbf4e2", { font: SERIF, px: 420 }); framed(k, 1.5, 2.0, 0.8, 1.06, R.pic(0.8, 1.06, busSchedule, 480), OAK, { f: 0.018 }); });
    yield; souvenirs(k, R); yield; stand(k, R, 4.6, 3.6); yield; bench(k, -3.9, 4.15, P, 2.2, OAK, { back: true });
    yield; R.wall("right", () => { sheetSign(R, 7.3, 2.42, 1.3, 0.22, "Souvenirs", SE, "#fbf4e2", { font: SERIF, px: 420 }); lifeRing(k, R, 5.32, 2.12); framed(k, 9.35, 2.05, 0.72, 0.98, R.pic(0.72, 0.98, notice("Need help?", ["Could you repeat that?", "More slowly, please.", "How do you spell it?", "Could you write it down?"], {band:SE,foot:"Just ask at the desk."}), 470), OAK, { f: 0.018 }); framed(k,10.87,1.99,.91,1.15,R.pic(.91,1.15,jazz,450),C.walnut,{f:.033}); wallFan(k, 5.32, 3.1, { tint: [0.24, 0.4, 0.4] }); net(k, 8.75, 11.7, 3.72); 
      for (const [i,t] of ["Art prints\n$8", "Maple syrup\n$12", "Sweaters\n$32", "Mugs\n$10"].entries()) handCard(R,[6.68,7.88,6.72,7.78][i],[1.44,1.82,.56,1.02][i]+.014,.454,t,{w:.147,h:.078,hang:true});
    });
    yield; R.wall("front", () => { exitSign(R, 7, 2.94, { w: 0.44 });
      // The notices are clipped to the open doors, just above the handles.
      k.at(5.79,0,.06,.10,()=>{ k.box("oak",-.54,1.33,.0185,.74,.98,.006,{tint:C.walnut,lm:8,skip:"s"});
        k.at(-.54,0,.021,0,()=>framed(k,0,1.82,.74,.98,R.pic(.74,.98,notice("Visitor Center", ["Mon – Sat|9 a.m. – 5 p.m.", "Sunday|Closed", "Free maps", "Bus passes"],{band:SE,foot:"Free Wi-Fi   •   harborfun",size:.42}),650),C.walnut,{f:.032})); });
      k.at(8.21,0,.06,-.10,()=>{ k.box("oak",.54,1.33,.0185,.74,.98,.006,{tint:C.walnut,lm:8,skip:"s"});
        k.at(.54,0,.021,0,()=>framed(k,0,1.82,.74,.98,R.pic(.74,.98,localHours,650),C.walnut,{f:.032})); });
      raised(R, 7, 3.38, 2.2, 0.2, "Enjoy your walk!", INK, { deep: 0.016, px: 340 }); });
    // ---- lamps, fans, plants
    yield; milkPendant(R,-2,2.6,1.5,1.54,20);
    // Keep even the bottom of the glass above the lettering seen from the entrance.
    yield; for(const x of [-1.6,0,1.6]) milkPendant(R,x,3.35,-3.3,1.09,11);
    yield; milkPendant(R,3.05,2.72,.75,1.38,18);
    yield; milkPendant(R,4.7,2.7,3.4,1.13,14);
    yield; R.lamp([4.5,3.6,-3.6],18,[1,.88,.72]);
    yield; for (const [x,z] of [[2.6,3],[-3.3,-2]]) {
      // The forward fan hangs below a joist. Keep both sets of blades level.
      const dy=x>0?.245:0;
      if(dy) k.box("oak",x,4.027,z,.24,.029,.21,{tint:DRIFT,lm:6,bevel:.005,skip:""});
      k.at(0,-dy,0,0,()=>fan(R,x,z,{blades:C.walnut,drop:.7-dy}));
      R.fans[R.fans.length-1].y=R.h-.7;
      k.lathe("brass",x,3.58,z,[[.064,-.033],[.133,-.031],[.149,-.021],[.149,.021],[.112,.028]],24,{tint:C.brass,lm:5});
    }
    yield; camera(k,0,R.h,5.2);
    yield; tourSlate(R,1.66,3.02,-.24); R.solids.push([1.3, 2.66, 2.02, 3.3]); yield; garrafon(k, 6.55, 3.1, -P / 2, { stand: SEA, clear:true });
    yield; k.lathe("gloss",6.55,.91,3.1,[[.14,0],[.12,.004],[.039,.005]],20,{tint:WHITE,lm:6}); R.solids.push([6.3, 2.85, 6.8, 3.35]); yield; bin(R, -6.55, 3.7, P / 2, "swing"); R.solids.push([-6.8, 3.45, -6.3, 3.95]); R.solids.push([5.6, -5.8, 6.2, -5.3]);
    yield; for(const [x,z] of [[6,5],[-6,5],[-6.3,-5.2]]) {
      pot(k,x,z,.29,.48,SEA,{mat:"painted",saucer:false});
      fern(k,x,.441,z,.6,x>0?6:9);
    }
    yield; pumpkin(k,2.2,0,4.9,1.28);
    yield; pumpkin(k,5.95,0,-5.53,1.77);
    yield; for(const [i,x] of [-5.6,-4.2,3.4,5].entries()){
      pot(k,x,5.9,.065,.11,[CORAL,STONE,SEA,SAND][i],{y:.75,mat:"gloss",saucer:false});
      fern(k,x,.845,5.90,.145,i+6);
    }
  },
};
/** Panelled pine, a worn oak top, the register, free maps and a brass bell. */
function* counter(k: Kit, R: Parameters<RoomSpec["build"]>[0]): Generator<void, void> {
  const cz = -3.3, W = 5, D = 1, F = cz + D / 2, T = 1.08; k.box("butcherBlock", 0, T - 0.06, cz + 0.02, W + 0.14, 0.06, D + 0.1, { tint: OAK, lm: 22, bevel: 0.014, skip: "" }); 
  yield; k.box("painted",0,.1,cz-.03,W-.04,T-.16,D-.10,{tint:SEA,lm:12,skip:"tb"});
  yield; k.box("oak",0,0,cz-.02,W-.12,.1,D-.14,{tint:C.walnut,lm:5,skip:"bt"});
  yield; for(const s of [-1,1]) {
    const y=s===1?.93:.10;
    k.box("painted",0,y,F-.055,W,.09,.05,{tint:SEA,lm:10,skip:"n"});
    k.box("painted",0,y+(s===1?-.016:.09),F-.052,W,.016,.03,{tint:SEA,lm:10,skip:"n"});
  }
  yield; for(let i=0;i<5;i++){
    const x=(i-2)*1.225;
    k.box("painted",x,.19,F-.056,.1,.74,.048,{tint:SEA,lm:11,skip:"ntb"});
    for(const s of [-1,1]) {
      if((!i && s<0)||(i===4 && s>0)) continue;
      k.box("painted",x+s*.061,.206,F-.05,.022,.708,.031,{tint:mul(SEA,.92),lm:11,bevel:.005,skip:"ntb"});
    }
  }
  yield; for(let i=0;i<4;i++) k.box("beadboard",(i-1.5)*1.225,.204,F-.073,1.125,.712,.014,{tint:mul(SEA,1.06),lm:18,skip:"n"});
  yield; for(const s of [-1,1]) k.box("painted",s*2.479,.1,cz-.03,.041,.92,.905,{tint:SEA,lm:10,skip:s<0?"etb":"wtb"});
  yield; k.at(-.6,T,-3.05,.1,()=>{
    k.box("leather",0,0,0,.50,.014,.34,{tint:SEA,lm:7,bevel:.005});
    for (const s of [-1,1]) {
      const x=s*.119;
      k.box("paper",x,.014,0,.228,.009,.31,{tint:C.cream,lm:8});
      k.rect("pic",[x-.114,.0236,.155],[.228,0,0],[0,0,-.31],{pic:R.pic(.228,.31,s<0?headland():photoWalk,1670),lm:8,noCast:true});
    }
  });
  yield; cameraBody(k,-.823,T,-3.52);
  yield; const cards=[1,2,4,0,5].map(i=>R.pic(.105,.22,cover(i),1070,"fold"+i));
  yield; for(let i=0;i<5;i++) k.at(.968+i*.135,T,-2.996-(i%2)*.046,.164-i*.082,()=>{
    k.box("paper",0,0,0,.104, .003,.22,{tint:WHITE,lm:3});
    k.rect("pic",[-.052,.0036,.11],[.104,0,0],[0,0,-.22],{pic:cards[i],lm:8,noCast:true});
  });
  yield; k.lathe("brass", 1.9, T, -3.15, [[0.045, 0], [0.046, 0.008], [0.04, 0.02], [0.022, 0.038], [0.006, 0.045], [0.006, 0.055], [0, 0.056]], 18, { tint: BRASS, lm: 4 });
  yield; papers(k,.09,T,-3.14,.045,5,{w:.52,h:.31,pic:R.pic(.52,.31,townGuide,1330,"deskmap"),seed:4});
  yield; k.tube("lacquer",[[.397,T+.0045,-2.99],[.407,T+.0045,-3.16]],.0045,7,{tint:CORAL,lm:1});
  yield; k.tube("steel",[[.407,T+.0045,-3.16],[.4076,T+.0045,-3.17]],.0047,7,{tint:C.brass,lm:1});
  yield; k.tube("rubber",[[.4076,T+.0045,-3.17],[.408,T+.0045,-3.176]],.0044,7,{tint:C.madder,lm:1});
  yield; k.tube("oak",[[.397,T+.0045,-2.99],[.3966,T+.0045,-2.981]],.0033,7,{tint:C.pine,lm:1});
  yield; k.tube("steel",[[.3966,T+.0045,-2.981],[.3963,T+.0045,-2.976]],.0014,6,{tint:C.iron,lm:1});
  yield; papers(k,.59,T,-3.36,-.09,4,{w:.20,h:.26,pic:R.pic(.2,.26,busSchedule,1450,"bus")});
  yield; register(R, -1.5, T, -3.45, P, { lines: ["Visitor Center", "2 × Postcard|2", "1 × Free Map|0", "1 × Day Pass|5"] }); yield; receipts(R, -1.1, T, -3.6, P); yield; terminal(R,"$7.00",()=>cardReader(k, -1.12, T, -2.98, 0.2)); k.at(.70,T,-2.945,-.135,()=>{
    k.box("oak",0,0,0,.24,.055,.095,{tint:C.walnut,lm:6,bevel:.005});
    for(let i=0;i<2;i++) {
      k.box("paper",0,.055+i*.067,-.022,.216,.067,.03,{tint:STONE,lm:5});
      k.rect("pic",[-.108,.0554+i*.067,-.0064],[.216,0,0],[0,.066,0],{pic:R.pic(.216,.066,fareCard(i===1),1570),lm:7,noCast:true});
    }
  }); yield; handCard(R,-1.75,T,-2.92,"Free Maps",{w:.25,h:.11});
  yield; k.at(-.275,T,-3.39,0,()=>{
    const w=.231, h=.129, t=h*.96, d=h*.32;
    const face=(s:number)=>[0,1].map((v):V3[]=>[
      [-s*w/2,t*v,s*d*.5*(1-v)],[s*w/2,t*v,s*d*.5*(1-v)]
    ]);
    k.grid("pic",face(1),{pic:R.pic(w,h,wireless,1590),lm:9});
    k.grid("linen",face(-1),{tint:[.9,.88,.82],lm:5});
  });
   radio(k, 1.85, T, -3.6, P - 0.3, C.madder); yield; rubberMat(k, 0.2, -4.35, 2.6, 0.62); 
  // Both ends of the binoculars have glass, with a rubber rim on the eye pieces.
  yield; k.at(1.28,T,-3.42,.5,()=>{
    for(const s of [-1,1]){
      const row=(z:number,r:number)=>Array.from({length:17},(_,j):V3=>[s*.035+r*Math.cos(j*P/8),.029+r*Math.sin(j*P/8),z]);
      const shell=(mat:string,tint:RGB,profile:number[][])=>k.grid(mat,profile.map(([z,r])=>row(z,r)),{tint,lm:5});
      shell("gloss",C.navy,[[-.055,0],[-.055,.024]]);
      shell("rubber",C.iron,[[-.055,.024],[-.059,.024],[-.059,.029],[-.042,.029],[-.041,.027],[.026,.027],[.033,.019]]);
      shell("steel",C.brass,[[.033,.019],[.037,.019]]);
      shell("rubber",C.iron,[[.037,.019],[.069,.018],[.071,.021],[.079,.021],[.079,.014],[.075,.014]]);
      shell("gloss",C.navy,[[.075,.014],[.075,0]]);
    }
    k.box("rubber",0,.022,-.01,.045,.018,.05,{tint:C.iron,lm:3,skip:""});
    k.lathe("steel",0,.04,-.01,[[.011,0],[.011,.011],[0,.011]],12,{tint:C.iron,lm:3});
  });
  yield; cup(k, -0.3, T, -3.55, SEA, { fill: [0.05, 0.022, 0.01], turn: 2 }); 
  yield; hydrangeas(k,2.18,T,-3.24,1.73,54,hex("#a86351"));
  yield; cup(k,-2.1,T,-3.2,C.cream,{s:1.35});
  yield; for (let i = 0; i < 5; i++) k.tube("lacquer", [[-2.1, T + 0.02, -3.2], [-2.1 + Math.cos(i * 1.3) * 0.04, T + 0.17, -3.2 + Math.sin(i * 1.3) * 0.04]], 0.0036, 6, { tint: [SEA, CORAL, SUN, IRON, WHITE][i], lm: 1 }); yield; stool(k, 0.75, -4.55, 0.68, OAK, { seat: "linen", seatTint: SAND });
}
/** The fishermen's old canoe, hung from the roof on ropes, its paint worn, two paddles in it (`L`: its length, along x). */
function canoe(R: Parameters<RoomSpec["build"]>[0], x: number, y: number, z: number, L: number) { const { k } = R, n = 28, W = 0.36, H = 0.34, O = hex("#435872"), hull = (i: number, a: number, s: number): V3 => { const t = i / n, u = 2 * t - 1, b = Math.pow(Math.max(0, 1 - Math.abs(u) ** 2.4), 0.72), sheer = 0.16 * Math.abs(u) ** 3, h = H * (0.35 + 0.65 * b); return [u * L / 2 * (1 + 0.012 * Math.cos(a)), H + sheer - Math.max(0, Math.cos(a)) * h * s, Math.sin(a) * W * b * s + (b < 0.02 ? Math.sin(a) * 0.012 : 0)]; }, A = Array.from({ length: 15 }, (_, j) => -P / 2 + (j / 14) * P); k.at(x, y, z, 0.12, () => {
  const band = (a0: number, a1: number, s: number, t: RGB, m: string, flip: boolean) => k.grid(m, A.slice(a0, a1 + 1).map((a) => Array.from({ length: n + 1 }, (_, i) => hull(i, a, s))), { tint: t, lm: 9, flip }); 
  for(const [a,b,t] of [[0,2,O],[2,3,mul(O,1.2)],[3,4,C.cream],[4,5,C.putty],[5,9,C.cream],[9,10,C.putty],[10,11,C.cream],[11,12,mul(O,1.2)],[12,14,O]] as [number,number,RGB][]) band(a,b,1,t,"painted",false);
  band(0, 14, 0.93, hex("#8a6a48"), "oak", true);
  for (const s of [-1, 1]) k.tube("oak", Array.from({ length: n + 1 }, (_, i) => { const p = hull(i, s * P / 2, 0.98); return [p[0], p[1] + 0.006, p[2]] as V3; }), 0.017, 7, { tint: hex("#7a5636"), lm: 5 }); for (const u of [-0.42, 0.06, 0.5]) { const b = Math.pow(1 - Math.abs(u) ** 2.4, 0.72) * W * 0.882; k.box("oak", u * L / 2, H - 0.07, 0, 0.17, 0.022, b * 2, { tint: hex("#9a7348"), lm: 7, bevel: 0.004, skip: "" }); }
  for (const u of [-0.62, 0.62]) { const X = u * L / 2, p = Array.from({ length: 13 }, (_, i): V3 => { const a = -P / 2 + (i / 12) * P, q = hull(Math.round(((u + 1) / 2) * n), a, 1.05); return [X, q[1], q[2]]; }); k.tube("wool", p, 0.011, 7, { tint: SAND, lm: 3 }); for (const s of [0, 12]) k.tube("wool", [p[s], [X, R.h - y - (u<0?.255:0), p[s][2] * 0.35]], 0.011, 7, { tint: SAND, lm: 2 }); }
  for (const s of [-1, 1]) k.at(0.1 * s, H - 0.018 + s * 0.016, s * 0.06, s * 0.07, () => { k.tube("oak", [[-0.85, 0, 0], [0.6, 0, 0]], 0.015, 8, { tint: hex("#b98a52"), lm: 4 }); for (const f of [false, true]) k.grid("oak", [-1, -0.4, 0.4, 1].map((v) => [0.55, 0.68, 0.95, 1.12, 1.17].map((X, i): V3 => [X, (f ? -1 : 1) * 0.009 * (1 - v * v), v * [0.02, 0.07, 0.095, 0.075, 0.03][i]])), { tint: hex("#c0453a"), lm: 5, flip: !f }); }); }); }
/** A barometer in brass, from a ship (in a wall's frame). */
function glassOf(R: Parameters<RoomSpec["build"]>[0], x: number, y: number) { const { k } = R; clock(R, x, y, 0.13, { face: (g, w) => { g.fillStyle = "#f6efdc"; g.fillRect(0, 0, w, w); g.translate(w / 2, w / 2); g.fillStyle = "#2a2622"; g.textAlign = "center"; g.textBaseline = "middle"; for (let i = 0; i <= 30; i++) { g.save(); g.rotate(-2.2 + (i / 30) * 4.4); g.fillRect(-w * 0.004, -w * 0.46, w * 0.008, w * (i % 5 ? 0.04 : 0.07)); g.restore(); } for (const [t, a] of [["Rain", -1.1], ["Change", 0], ["Fair", 1.1]] as [string, number][]) { g.save(); g.rotate(a); fit(g, t, 0, -w * 0.31, w * 0.26, w * 0.075, SERIF, "700"); g.restore(); } g.fillStyle = "#1f2f52"; g.save(); g.rotate(0.85); g.fillRect(-w * 0.01, -w * 0.4, w * 0.02, w * 0.5); g.restore(); g.beginPath(); g.arc(0, 0, w * 0.04, 0, 7); g.fill(); g.setTransform(1, 0, 0, 1, 0, 0); } }); void k; }
/** The waterfront in miniature. */
function* model(k: Kit, R: Parameters<RoomSpec["build"]>[0]): Generator<void, void> {
  const X = -2, Z = 1.5, T = 0.8; k.box("oak", X, 0.1, Z, 1.86, T - 0.2, 1.06, { tint: mul(TEAK2, 0.9), lm: 8, skip: "tb" }); k.box("rubber", X, 0, Z, 1.74, 0.1, 0.94, { tint: [0.04, 0.035, 0.03], lm: 3, skip: "tb" }); for (let i = 0; i < 3; i++) for (const f of [1, -1]) k.box("oak", X - 0.61 + i * 0.61, 0.15, Z + f * 0.535, 0.58, T - 0.31, 0.02, { tint: TEAK2, lm: 7, bevel: 0.006, skip: f > 0 ? "n" : "s", rot: true, off: [i * 0.7, i * 0.4] });
  yield; k.box("oak", X, T - 0.1, Z, 2.3, 0.1, 1.5, { tint: TEAK2, lm: 12, bevel: 0.01, skip: "" }); const y = T + 0.012, W = 2.2, D = 1.4; k.box("plaster", X, T, Z, W, 0.012, D, { tint: hex("#cdc3a4"), lm: 26 }); for (const [a, b, c, e] of [[X, Z - D / 2 - 0.02, W + 0.08, 0.04], [X, Z + D / 2 + 0.02, W + 0.08, 0.04], [X - W / 2 - 0.02, Z, 0.04, D], [X + W / 2 + 0.02, Z, 0.04, D]]) k.box("oak", a, T - 0.002, b, c, 0.035, e, { tint: mul(TEAK2, 0.85), lm: 7, bevel: 0.004 });
  yield; waterfront(R,X,y,Z);
  yield; k.box("brass", X, T - 0.075, Z + 0.752, 0.62, 0.055, 0.006, { tint: BRASS, lm: 4, skip: "n" }); k.rect("pic", [X - 0.3, T - 0.072, Z + 0.7555], [0.6, 0, 0], [0, 0.05, 0], { pic: R.pic(0.6, 0.05, plaque("Maple Harbor  ·  The Wharf", "#d9b468", "#2a2013", { border: null, size: 0.66, worn: 0 }), 520), lm: 7, noCast: true }); R.lamp([X, 2.3, Z], 9, [1, 0.88, 0.7]);
}
/** Guidebooks and local prints, displayed on both faces of the old shelves. */
function bookcase(R:Parameters<RoomSpec["build"]>[0],k: Kit, x: number, z: number, n: number) { k.at(x, 0, z, P / 2, () => { const W = 1.2, H = 1.72, D = 0.46, q = { tint: OAK, lm: 8 }; for (const s of [-1, 1]) k.box("oak", s * (W / 2 - 0.015), 0, 0, 0.03, H, D, { ...q, bevel: 0.004, rot: true }); k.box("oak", 0, 0.04, 0, W - 0.06, H - 0.06, 0.02, { tint: mul(OAK, 0.8), lm: 8, skip: "tb" }); for (const y of [0.06, 0.5, 0.94, 1.36, H - 0.03]) k.box("oak", 0, y, 0, W - 0.06, 0.026, D - 0.01, { ...q, lm: 9, skip: "ew" });
  const covers=guides.map((_,i)=>R.pic(.105,.22,cover(i),1070,"fold"+i));
  // Shallow racks on the end panels face the entrance.
  k.at(-.6,0,0,-P/2,()=>{
    for(let i=0;i<4;i++){
      const y=.245+.33*i;
      k.box("oak",0,y,.031,.436,.018,.062,{tint:C.walnut,lm:8,bevel:.003,skip:"n"});
      for(let j=0;j<3;j++){
        const a=(j-1)*.134;
        k.box("paper",a,y+.018,.025,.119,.239,.038,{tint:C.cream,lm:6});
        k.rect("pic",[a-.059,y+.018,.0446],[.118,0,0],[0,.239,0],{pic:covers[(i*3+j+n*4)%7],lm:7,noCast:true});
      }
      k.box("oak",0,y+.018,.052,.427,.029,.012,{tint:OAK,lm:6});
      k.tube("brass",[[-.206,y+.127,0],[-.206,y+.127,.049],[.206,y+.127,.049],[.206,y+.127,0]],.0036,6,{tint:C.brass,lm:3});
    }
    sheetSign(R,0,1.59,.41,.109,n?"Local Guides":"To the Coast",SE,"#f8eaca",{px:876,font:SERIF});
  });
  for(const f of [1,-1]) k.at(0,0,0,f>0?0:P,()=>{
    const e=n*2+(f>0?0:1);
    books(k,-.54,.02,.966,.12,40+e,{h:.27,d:.17});
    books(k,-.1,.54,.526,.12,50+e,{h:.27,d:.17});
    for(const [i,y] of [1.386,.966,.526].entries()){
      const x=[-.54,.036,-.54][i],count=[7,3,3][i],w=[1.075,.505,.43][i];
      k.box("oak",x+w/2,y,.114,w,.041,.178,{tint:OAK,lm:5});
      k.box("oak",x+w/2,y+.04,.07,w,.143,.03,{tint:mul(OAK,.77),lm:4});
      for(let j=0;j<count;j++){
        const a=x+(j+.5)*w/count;
        k.box("paper",a,y+.041,.10,.118,.218,.03,{tint:C.cream,lm:5});
        k.rect("pic",[a-.059,y+.041,.1157],[.118,0,0],[0,.218,0],{pic:covers[(e+i*2+j)%7],lm:7,noCast:true});
      }
      k.box("oak",x+w/2,y+.035,.126,w,.035,.02,{tint:OAK,lm:6});
    }
    for(let i=0;i<3;i++) k.box("oak",-.36+i*.36,.086,.12,.32,.26,.19,{tint:mul(OAK,.92),lm:6,bevel:.006});
  });
  if(!n) mapleBoughs(k,-.27,H-.004,0);
  else pumpkin(k,-.26,H-.004,0,.81,C.putty);
  basket(k,.26,H-.004,0,.132,.137);
}); }
/** Local art, syrup, enamel cups and woollens. */
function souvenirs(k: Kit, R: Parameters<RoomSpec["build"]>[0]) { R.wall("right", () => { const X = 7.3, W = 2.2, D = 0.46, q = { tint: OAK, lm: 9 }; k.box("oak", X, 0, 0.015, W - 0.012, 2.1, 0.025, { tint: mul(OAK, 0.82), lm: 10, skip: "bn" }); for (const s of [-1, 0, 1]) k.box("oak", X + s * (W / 2 - 0.016), 0, D / 2, 0.032, 2.1, D, { ...q, bevel: 0.004, rot: true, skip: "bn" }); for (const y of [0.05, 0.56, 1.02, 1.44, 1.82]) { k.box("oak", X, y, D / 2, W - 0.06, 0.028, D - 0.01, { ...q, lm: 11, skip: "newb" }); k.rect("oak", [X - W / 2 + 0.03, y, 0.03], [W - 0.06, 0, 0], [0, 0, D - 0.05], { ...q, lm: 5 }); if (y > 0.3) { k.box("glow", X, y - 0.008, D - 0.05, W - 0.2, 0.007, 0.012, { tint: [4.4, 3.4, 2.2], lm: 0.3, skip: "", noCast: true }); for (const s of [-1, 1]) R.lamp([X + s * 0.5, y - 0.05, D - 0.06], 1.5, [1, 0.8, 0.56]); } } k.box("oak", X, 2.1, D / 2, W + 0.03, 0.03, D + 0.02, { ...q, skip: "n", bevel: 0.006 });
  const art=prints(), B=[SEA,CORAL,STONE,C.navy,C.cream,C.pine];
  for(const s of [-1,1]){
    for(let i=0;i<5;i++) mapleSyrup(k,X+s*(.135+i*.194),1.848,.27,.95,.09*Math.sin(i+3*s));
    for(let i=0;i<3;i++) {
      const x=X+s*(.206+.335*i), pic=art[i+(s>0?3:0)];
      k.box("oak",x,1.468,.258,.302,.227,.042,{tint:C.walnut,lm:7,bevel:.006});
      k.rect("pic",[x-.135,1.486,.2797],[.27,0,0],[0,.19,0],{pic:R.pic(.27,.19,pic,840,"art"+(i+3*s)),lm:8});
    }
    // The enamel mugs are sold on their own. Keep the handles clear of the divider.
    for(let i=0;i<5;i++) cup(k,X+s*(.14+i*.193),1.048,.28,B[(i+2+s)%6],{turn:.3*i,s:1.3,saucer:false});
    for(let i=0;i<3;i++) for(let j=0;j<[4,3,5][i];j++) k.box(i===2?"tartan":"weave",X+s*(.2+i*.34),.588+j*.045,.24+(j%3)*.008,.292,.045,.32,{tint:B[(i+2*j+2+s)%6],lm:5,bevel:.012});
    for(let i=0;i<2;i++) {
      const x=X+s*(.28+i*.5);
      basket(k,x,.078,.24,.186,.234);
      for(let j=0;j<3;j++){
        const c=B[i*3+j],u=x-.12+j*.12,v=.22+(j%2)*.061;
        k.tube("wool",[[x-.08+j*.08,.118,.24],[u,.385,v],[u,.42,v]],.043,9,{tint:c,lm:4});
        k.lathe("wool",u,.42,v,[[.043,0],[.036,.003],[.028,.002],[.019,.005],[0,.004]],9,{tint:c,lm:4});
      }
    }
  }
}); }
/** A turning stand of postcards, as high as one's eyes. */
function stand(k: Kit, R: Parameters<RoomSpec["build"]>[0], x: number, z: number) { k.lathe("steel", x, 0, z, [[0.3, 0], [0.3, 0.016], [0.05, 0.04], [0.016, 0.06], [0.016, 1.72], [0.022, 1.73], [0, 1.76]], 26, { tint: BRONZE, lm: 6 }); const V = prints().map((q, i) => R.pic(0.15, 0.105, q, 1180, "vc" + i)); for (let i = 0; i < 6; i++) k.at(x, 0, z, (i / 6) * P * 2 + 0.2, () => { for (let j = 0; j < 7; j++) { const y = 0.62 + j * 0.155; k.grid("pic", [[[-0.075, y, 0.196], [0.075, y, 0.196]], [[-0.075, y + 0.104, 0.172], [0.075, y + 0.104, 0.172]]], { pic: V[(i * 2 + j * 5) % 6], lm: 7 }); k.grid("linen", [[[0.075, y, 0.1945], [-0.075, y, 0.1945]], [[0.075, y + 0.104, 0.1705], [-0.075, y + 0.104, 0.1705]]], { tint: WHITE, lm: 3 }); k.box("steel", 0, y - 0.005, 0.182, 0.16, 0.005, 0.038, { tint: BRONZE, lm: 1, skip: "" }); } for (const s of [-1, 1]) k.tube("steel", [[s * 0.06, 0.6, 0.1675], [s * 0.06, 1.7, 0.1675]], 0.003, 5, { tint: BRONZE, lm: 1 }); for (const y of [0.6, 1.7]) { k.box("steel",0,y-.003,.1675,.128,.006,.008,{tint:BRONZE,lm:2,skip:""}); k.tube("steel", [[0, y, 0], [0, y, 0.1675]], 0.004, 5, { tint: BRONZE, lm: 1 }); } }); }
/** A net hung up to dry on its pegs (in a wall's frame) from x0 to x1, its upper edge at y: it sags between them, corks along its lower edge. */
function net(k: Kit, x0: number, x1: number, y: number) { const W = x1 - x0, H = 0.72, top = (u: number) => y - 0.2 * Math.abs(Math.sin(u * P * 3)), at = (u: number, v: number): V3 => [x0 + W * u, top(u) - v * (H + 0.14 * Math.sin(u * P * 2 + 0.6)), 0.03 + 0.05 * Math.sin(v * 2.6) * (0.6 + 0.4 * Math.sin(u * 17))], n = 24, o = { tint: hex("#d9cba6"), lm: 1 }, G = { tint: [0.17, 0.15, 0.11] as RGB, lm: 0.4 }; for (let i = 0; i < n + 6; i++) for (const s of [1, -1]) { const p: V3[] = []; for (let j = 0; j <= 7; j++) { const v = j / 7, u = (s > 0 ? i / n - 0.25 * v : (i - 6) / n + 0.25 * v); if (u >= 0 && u <= 1) p.push(at(u, v)); } if (p.length > 1) k.tube("glow", p, 0.0024, 3, { ...G, noCast: true, pc: i % 2 > 0 }); } for (const [v, r] of [[0, 0.007], [1, 0.006]]) k.tube("wool", Array.from({ length: 37 }, (_, i) => at(i / 36, v)), r, 5, { ...o, lm: 2 }); for (let i = 0; i < 12; i++) { const p = at((i + 0.5) / 12, 1); k.tube("oak", [[p[0] - 0.03, p[1], p[2]], [p[0] + 0.03, p[1] + 0.004, p[2]]], 0.021, 9, { tint: i % 4 === 1 ? hex("#c0453a") : hex("#b98a52"), lm: 2 }); } for (let i = 0; i < 4; i++) { const p = at(i / 3, 0); k.tube("steel", [[p[0], p[1] + 0.012, 0], [p[0], p[1] + 0.008, 0.045], [p[0], p[1] + 0.022, 0.05]], 0.0045, 6, { tint: IRON, lm: 1 }); } }
/** A life ring with its rope (in a wall's frame), once red and white. */
function lifeRing(k: Kit, R: Parameters<RoomSpec["build"]>[0], x: number, y: number) { const r = 0.29, q = 0.062, ringAt = (a: number, b: number): V3 => [x + Math.cos(a) * (r + Math.cos(b) * q), y + Math.sin(a) * (r + Math.cos(b) * q), 0.075 + Math.sin(b) * q * 0.85]; for (let i = 0; i < 8; i++) { const a0 = (i * P) / 4 + (i % 2 ? 0.2 : -0.2) - P / 8, a1 = ((i + 1) * P) / 4 + (i % 2 ? -0.2 : 0.2) - P / 8; k.grid("weave", Array.from({ length: 13 }, (_, b) => Array.from({ length: 9 }, (_, a) => ringAt(a0 + ((a1 - a0) * a) / 8, (-b / 12) * P * 2))), { tint: i % 2 ? hex("#c8503a") : hex("#e9e2d0"), lm: 18, flip:true }); } for (let i = 0; i < 4; i++) { const a = (i * P) / 2 + P / 4, b = a + P / 2; rod(k, "wool", [0, 0.25, 0.5, 0.75, 1].map((v): V3 => { const c = a + (b - a) * v, h = r + q + 0.045 * Math.sin(v * P); return [x + Math.cos(c) * h, y + Math.sin(c) * h - 0.01 * Math.sin(v * P), 0.085]; }), 0.006, { tint: SAND, lm: 9, seg: 6, flat: { at: [0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6, 1], w: 0.25 } }); k.tube("wool", Array.from({ length: 11 }, (_, j) => { const w = ringAt(a, (j / 10) * P * 2); return [x + (w[0] - x) * 1.012, y + (w[1] - y) * 1.012, w[2] + 0.002] as V3; }), 0.0055, 5, { tint: SAND, lm: 1 }); } k.tube("steel", [[x, y + r - q * 0.4, 0], [x, y + r - q * 0.45, 0.1]], 0.007, 7, { tint: IRON, lm: 1 }); const t = R.pic(0.62, 0.62, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = "#1f3f5a"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `800 ${w * 0.066}px ${SANS}`; const T = (s: string, m: number, d: number) => [...s].forEach((c, i) => { const a = m + d * (i - (s.length - 1) / 2) * 0.17; g.save(); g.translate(w / 2 + Math.cos(a) * w * 0.468, h / 2 + Math.sin(a) * h * 0.468); g.rotate(a + (d > 0 ? P / 2 : -P / 2)); g.fillText(c, 0, 0); g.restore(); }); T("MAPLE", -P / 2, 1); T("HARBOR", P / 2, -1); }, 500); k.rect("pic", [x - 0.31, y - 0.31, 0.1295], [0.62, 0, 0], [0, 0.62, 0], { pic: t, lm: 5, noCast: true }); }
/** Two old traps for lobster, laths with gaps, one on the other: they carry the free maps, shells, a float; its painted buoys and rope beside. */
function traps(k: Kit, R: Parameters<RoomSpec["build"]>[0], x: number, z: number) { const T = hex("#8f7f69"), one = (y: number, rot: number, w: number, d: number, h: number, n: number) => k.at(x, y, z, rot, () => { const r = rng(n), q = (): PieceTint => ({ tint: mul(T, 1.0 + r() * 0.5), lm: 15, bevel: 0.003, skip: "", off: [r() * 5, r() * 5] }); for (const sx of [-1, 0, 1]) { for (const sz of [-1, 1]) k.box("oak", sx * (w / 2 - 0.03), 0.02, sz * (d / 2 - 0.032), 0.036, h - 0.04, 0.036, q()); k.box("oak", sx * (w / 2 - 0.03), 0, 0, 0.04, 0.024, d - 0.02, q()); k.box("oak", sx * (w / 2 - 0.03), h - 0.046, 0, 0.046, 0.026, d - 0.03, q()); } const lath = (Y: number, s: number) => k.box("oak", 0, Y, s * (d / 2 - 0.007), w, 0.036, 0.013, q()); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) lath(0.03 + i * ((h - 0.085) / 3), s); for (let i = 0; i < 6; i++) k.box("oak", 0, h - 0.02, -d / 2 + 0.035 + (i * (d - 0.07)) / 5, w, 0.013, 0.058, q()); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.box("oak", s * (w / 2 - 0.006), 0.05 + i * ((h - 0.12) / 2), 0, 0.013, 0.036, d - 0.03, q()); /* (the way in: a funnel of net) */ const F = (a: number, t: number): V3 => [w / 2 - 0.02 - t * 0.2, h * 0.5 + Math.sin(a) * (0.1 - t * 0.05), Math.cos(a) * (0.12 - t * 0.06)]; for (let i = 0; i < 10; i++) k.tube("wool", [F(i * 0.63, 0), F(i * 0.63 + 0.3, 1)], 0.0024, 4, { tint: SAND, lm: 1 }); for (const t of [0, 0.5, 1]) k.tube("wool", Array.from({ length: 13 }, (_, i) => F((i / 12) * P * 2, t)), 0.003, 4, { tint: SAND, lm: 1 }); });
  one(0, 0.12, 0.84, 0.54, 0.36, 3); one(0.362, -0.05, 0.8, 0.52, 0.34, 8); const Y = 0.362 + 0.333; stands(k, x, 0, z, 0.84, 0.54, 0.12, 0.13);
  k.at(x, Y, z, -0.05, () => { const M = R.pic(0.3, 0.21, townGuide, 1470, "smallmap"); k.box("oak", -0.18, 0, 0.02, 0.32, 0.012, 0.3, { tint: OAK, lm: 7, bevel: 0.003 }); for (const s of [-1, 1]) { k.box("oak", -0.18, 0.012, 0.02 + s * 0.145, 0.32, 0.035, 0.01, { tint: OAK, lm: 4 }); k.box("oak", -0.18 + s * 0.155, 0.012, 0.02, 0.01, 0.035, 0.28, { tint: OAK, lm: 4 }); } for (const [i, a] of [-0.25, -0.115].entries()) for (let j = 0; j < 7 - i * 3; j++) k.at(a + (j % 2) * 0.004, 0.012 + j * 0.006, 0.02 - (j % 3) * 0.004, (j % 3) * 0.03 - 0.03, () => k.box("paper", 0, 0, 0, 0.115, 0.006, 0.22, { tint: WHITE, lm: 5 })); for (const [i, a] of [-0.25, -0.115].entries()) k.rect("pic", [a - 0.054, 0.0125 + (7 - i * 3) * 0.006, 0.125], [0.108, 0, 0], [0, 0, -0.21], { pic: M, lm: 9, noCast: true, rot: true });
    soft(k, "gloss", 0.2, 0.004, -0.09, 0.17, 0.17, 0.17, { tint: [0.1, 0.34, 0.27], lm: 8, e: 1, seg: 20, rows: 12 }); k.tube("wool", Array.from({ length: 21 }, (_, i): V3 => [0.2 + Math.cos((i / 20) * P * 2) * 0.062, 0.008, -0.09 + Math.sin((i / 20) * P * 2) * 0.062]), 0.008, 6, { tint: SAND, lm: 2 }); /* (shells: a conch and small ones) */ for (const [a, b, w, c] of [[0.1, 0.12, 0.13, "#e9c9ae"], [0.25, 0.14, 0.07, "#d9a58a"], [0.31, 0.08, 0.05, "#efe3cc"], [0.19, 0.19, 0.045, "#cfae86"]] as [number, number, number, string][]) k.at(a, 0, b, a * 9, () => { for (let i = 0; i < 6; i++) { const t = i / 5, q = w * (0.42 - 0.34 * t); soft(k, "lacquer", (t - 0.3) * w * 0.9, 0, 0, q * 1.1, q * 1.15, q * 1.25, { tint: mul(hex(c), 1 - 0.08 * (i % 2)), lm: 3, e: 1, seg: 12, rows: 6 }); } }); }); handCard(R, x - 0.18, Y, z + 0.209, "Free Maps", { w: 0.15, rot: -0.05 });
  for (const [i, c] of [CORAL, SEA, SUN].entries()) { const X = x + 0.47, Z = z - 0.12 + i * 0.13, y0 = 0.36 - i * 0.07; k.lathe("lacquer", X, y0, Z, [[0.001, 0], [0.03, 0.01], [0.05, 0.05], [0.052, 0.13], [0.035, 0.18], [0.012, 0.2], [0.001, 0.201]], 14, { tint: c, lm: 5 }); k.lathe("lacquer", X, y0 + 0.07, Z, [[0.0535, 0], [0.0535, 0.035]], 14, { tint: hex("#efe7d4"), lm: 4 }); k.tube("wool", [[X, y0 + 0.19, Z], [X - 0.02, 0.58, Z], [X - 0.07, 0.665, Z]], 0.005, 5, { tint: SAND, lm: 1 }); }
  k.tube("wool", Array.from({ length: 81 }, (_, i): V3 => { const a = i * 0.39, q = 0.17 - 0.028 * Math.floor(i / 32) + 0.006 * Math.sin(i * 1.7); return [x - 0.68 + Math.cos(a) * q, 0.014 + Math.floor(i / 16) * 0.018 + (i % 16) * 0.0011, z + 0.12 + Math.sin(a) * q]; }), 0.012, 6, { tint: mul(SAND, 1.15), lm: 9, flat: { at: [0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6, 1], w: 0.4 } }); stands(k, x - 0.68, 0, z + 0.12, 0.3, 0.3, 0, 0.09); R.solids.push([x - 0.9, z - 0.1, x - 0.46, z + 0.34]); }
type PieceTint = { tint: RGB; lm: number; bevel: number; skip: string; off: [number, number] };
/** What sixty years of wet nets, sand and shoes have done here; a board put in later. */
function fishing(k: Kit, R: Parameters<RoomSpec["build"]>[0]) { for (const [x, z, a, b, rot, n, t] of [[0.2, 2.6, 2.0, 6.4, 0.03, 3, 1.14], [-0.2, -2.0, 4.6, 1.3, 0.04, 7, 1.12], [2.4, -0.2, 3.8, 1.3, -0.8, 9, 1.08], [-3.0, 3.1, 4.4, 1.2, 0.2, 12, 1.1], [0, 5.2, 3.0, 1.4, 0, 15, 1.2], [5.2, -2.6, 2.6, 3.4, 0, 18, 0.84], [-5.8, -3.0, 2.0, 3.6, 0, 21, 0.82], [5.4, 4.4, 2.6, 2.4, 0, 24, 0.86]]) grimeOn(k, "dust", x, 0.002, z, a, b, { seed: n, rot, k: 1.1, tint: [t, t * (t < 1 ? 0.96 : 0.99), t * (t < 1 ? 0.9 : 0.95)] }); for (const [x, z, n] of [[0.3, -2.2, 3], [2.9, 1.2, 6], [-1.8, 2.8, 9], [0.4, 4.4, 12], [4.4, -4.4, 15]]) grimeOn(k, "scuff", x, 0.002, z, 1.4, 0.9, { seed: n, k: 0.8 }); grimeOn(k, "stain", 4.6, 0.002, 4.7, 0.9, 0.7, { seed: 6, k: 0.8 });
 R.wall("back", () => { grime(k, "run", 0.3, 1.4, 1.2, 1.9, { seed: 3, k: 0.7 }); grime(k, "run", 8.7, 1.3, 0.9, 2.2, { seed: 7, k: 0.6 }); grime(k, "stain", 3.5, 2.9, 1.3, 0.9, { seed: 5, k: 0.6 }); grime(k, "hands", 9.8, 0.95, 3.4, 0.55, { seed: 4, k: 0.5, z: 0.02 }); }); R.wall("right", () => { grime(k, "run", 9.9, 1.35, 1.8, 2.0, { seed: 6, k: 0.6 }); grime(k, "chips", 8.6, 0.15, 3.2, 1.0, { seed: 9, z: 0.02, k: 0.8, n: 0.2, tint: [1.5, 1.35, 1.2] }); grime(k, "stain", 4.9, 3.2, 1.0, 0.8, { seed: 8, k: 0.6 }); }); R.wall("left", () => { grime(k, "chips", 0.2, 0.15, 2.3, 1.0, { seed: 12, z: 0.02, k: 0.8, n: 0.2, tint: [1.5, 1.35, 1.2] }); grime(k, "run", 4.6, 1.4, 0.8, 2.2, { seed: 13, k: 0.6 }); }); for (const [x, z, a, b, n] of [[-4.6, -4.3, 1.5, 1.1, 3], [3.6, 2.2, 1.1, 0.9, 8]]) grimeUnder(k, "stain", x, R.h - 0.004, z, a, b, { seed: n, k: 0.8 });
  // (the counter: its edge pale and dark by turns, rings of cups, worn paint; the table of the model where everybody leans)
  const T = 1.08; for (const [x, a, n] of [[-1.6, 1.4, 3], [0.1, 1.9, 5], [1.7, 1.2, 8]]) grimeOn(k, "rub", x, T, -2.8, a, 0.13, { seed: n, tint: [1.3, 1.26, 1.18] }); for (const [x, z, n] of [[-0.05, -2.95, 2], [0.5, -3.3, 5], [-1.85, -3.2, 8]]) grimeOn(k, "ring", x, T, z, 0.08, 0.08, { seed: n, k: 0.6 }); grime(k, "hands", -2.4, 0.1, 4.8, 0.3, { z: -2.8 - 0.0285, seed: 6, k: 0.8 }); grime(k, "scuff", -2.4, 0.1, 2.4, 0.3, { z: -2.8 - 0.0285, seed: 8 }); grime(k, "scuff", 0, 0.1, 2.4, 0.3, { z: -2.8 - 0.0285, seed: 11 }); stands(k, -0.6, T, -3.05, 0.5, 0.34, 0.1, 0.04); stands(k, -1.5, T, -3.45, 0.32, 0.3, 0, 0.05); stands(k, 1.85, T, -3.6, 0.3, 0.09, -0.3, 0.05); grimeOn(k, "rub", -2, 0.8, 2.22, 1.9, 0.07, { seed: 4 }); grime(k, "hands", -3.0, 0.7, 2.0, 0.1, { z: 2.252, seed: 5, k: 0.6 }); }
