import { deskFinishes } from "../maple/r3-surfaces";
// Dan and Nora's house. The garden is through the opening beside the hearth.
import type { Spot } from "@/game/real/folk";
import { rng } from "@/game/real/kit";
import { hood, stack, stockpot } from "@/game/real/rooms/eat";
import { basket, caneChair, cup, drumTable, floorLamp, framed, jar, plate, pot, shelf, socket } from "@/game/real/rooms/furniture";
import { fern } from "@/game/real/rooms/greens";
import { books } from "@/game/real/rooms/goods";
import { bookcase, cabinets, catAsleep, coatStand, fridge, guitar, hob, photo, rocker, tv } from "@/game/real/rooms/home";
import { kettle, sink } from "@/game/real/rooms/machines";
import { bin, broom, cloth, spray } from "@/game/real/rooms/details";
import { ceiling, curtain, curtainRod, entrance, fan, floor, wall } from "@/game/real/rooms/parts";
import { hex, mul, type Draw, type RGB, type RoomSet, type RoomSpec, type V3 } from "@/game/real/rooms/set";
import { soft } from "@/game/real/rooms/shapes";
import { rug, vase } from "@/game/real/rooms/stay";
import { HARBOR as C, brassSconce, milkPendant, sash } from "../maple/in-parts";
import { shipPainting } from "../maple/in-art";
import { braidedRug, windsor } from "../maple/in-furniture";
import { apple, asters, pumpkin } from "../maple/in-garden";
import { fireside, point, shade, sittingRoom, skiff } from "../maple/r-dans-house";
import { buffet, supper } from "../maple/r-dans-house-dinner";

const OAK=C.oak, CEDAR=C.walnut, BLUE=C.navy, STONE=C.chalk, LINEN=C.cream, SAND=C.putty, RED=C.madder, LEAF=C.sage, DAY:RGB=[1,.9,.76];
const P = Math.PI, at = (who: string, x: number, z: number, rot: number, move: string, seat: number | undefined, wear: Spot["wear"], more: Partial<Spot> = {}): Spot => ({ who, x, z, rot, move, ...(seat === undefined ? {} : { seat }), t: (x * 7 + z * 3 + 50) % 9, wear, ...more });
/** Two friends who came early. */
const people: Spot[] = [at("sophie", -5.42, 2.36, P, "sitTalk", 0.415, { top: "#e3c08a", bottom: "#4f6470" }), at("luis", -4.5, 2.36, P + 0.12, "sitTalk", 0.415, { top: "#7f9a93", bottom: "#ece2cf" })];

/** A snapshot: two or three people before the sea, a church, a cake. */
const snap = (n: number): Draw => (g, w, h) => { const sky = [["#9fc4cc", "#e6d3ae"], ["#d9b48c", "#8a5f48"], ["#a8bfa0", "#d9c49a"], ["#c9d6da", "#b98f6a"], ["#e3c9a0", "#6f8f8a"]][n % 5], q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, sky[0]); q.addColorStop(1, sky[1]); g.fillStyle = q; g.fillRect(0, 0, w, h); if (n % 5 === 0) { g.fillStyle = "#4f97a0"; g.fillRect(0, h * 0.42, w, h * 0.16); } if (n % 5 === 3) { g.fillStyle = "#efe2c6"; g.fillRect(w * 0.55, h * 0.16, w * 0.3, h * 0.5); g.fillRect(w * 0.6, h * 0.05, w * 0.07, h * 0.2); } const C = ["#6c4b33", "#e0bfa4", "#a8734b", "#c08a60"], T = ["#5f86b8", "#af5138", "#efe4d2", "#d9a441", "#4f6f5a"], m = 2 + (n % 2); for (let i = 0; i < m; i++) { const x = w * (0.5 + (i - (m - 1) / 2) * 0.24), y = h * (0.42 + ((i + n) % 2) * 0.05), r = h * 0.095; g.fillStyle = T[(i * 2 + n) % 5]; g.beginPath(); g.moveTo(x - r * 1.5, h); g.quadraticCurveTo(x - r * 1.5, y + r * 1.3, x, y + r * 1.1); g.quadraticCurveTo(x + r * 1.5, y + r * 1.3, x + r * 1.5, h); g.fill(); g.fillStyle = i === 1 ? "#8a6236" : "#1f1814"; g.beginPath(); g.arc(x, y - r * 0.12, r * 1.12, 0, 7); g.fill(); g.fillStyle = C[(i + n) % 4]; g.beginPath(); g.ellipse(x, y + r * 0.1, r * 0.78, r * 0.95, 0, 0, 7); g.fill(); } g.fillStyle = "rgba(255,236,200,.08)"; g.fillRect(0, 0, w, h); };

export const house: RoomSpec = {
  id: "dans-house", face: "n", h: 3.7, views: { front: 34, back: 45, right: 32, left: 23 }, people, day: 14, exposure: 5.0, outside: 1.65, deep: -0.18, polish: 0.49,
  *build(R) {
    const { k }=R, lamp=(p:V3,q:number)=>R.lamp(p,q,DAY);
    yield; const inn=entrance(R,{frame:STONE,leaf:C.fir,h:2.55,mat:hex("#7a4a32")});
    yield; const L={mat:"beadboard",tint:STONE,skirt:{h:.14,tint:LINEN},crown:LINEN};
    yield; const garden={x:2,y:.246,w:3.3,h:2.544},over={x:12.85,y:1.14,w:1.9,h:1.25};
    yield; const right={x:7.2,y:.8,w:2.2,h:1.9},front=[{x:2.2,y:.8,w:2.2,h:1.9},{x:11.6,y:.8,w:2.2,h:1.9}];
    yield; const parlor={x:7.08,w:1.324,y:.766,h:1.964};
    // The original plaster survives in the front room. The kitchen was lined later.
    yield; const parlorWall={...L,mat:"plaster",tint:hex("#bcc2ad")};
    yield; wall(R,"back",[garden,over],{...L,tint:hex("#e4d7b9")});
    yield; wall(R,"left",[parlor],parlorWall);
    yield; wall(R,"right",[right],{...L,tint:hex("#d1c5af")});
    yield; wall(R,"front",[inn,...front],parlorWall);
    yield; sash(R,"back",garden,{pairs:3});sash(R,"back",over,{pairs:2,sill:.075});
    yield; sash(R,"left",parlor,{curtain:LINEN});sash(R,"right",right,{pairs:2});for(const q of front) sash(R,"front",q,{pairs:2});
    yield; curtainRod(R, "back", 1.5, 5.38, 3.05, 0.13, hex("#2b2622")); yield; curtain(R, "back", 1.52, 2.05, 0.03, 3.03, LINEN, { out: 0.13, folds: 6 }); yield; curtain(R, "back", 5.02, 5.34, 0.03, 3.03, LINEN, { out: 0.13, folds: 5 }); for (const q of front) { curtainRod(R, "front", q.x - 0.4, q.x + q.w + 0.4, 2.98, 0.12, hex("#2b2622")); curtain(R, "front", q.x - 0.36, q.x + 0.06, 0.5, 2.96, LINEN, { out: 0.12, folds: 5 }); curtain(R, "front", q.x + q.w - 0.06, q.x + q.w + 0.36, 0.5, 2.96, LINEN, { out: 0.12, folds: 5 }); }
    yield; floor(R,"floorboards",{tint:hex("#765741"),lm:22}); yield; ceiling(R,{mat:"beadboard",tint:LINEN,lm:8});
    yield; for(let i=0;i<20;i++) k.box("oak",-7.6+i*.8,3.54,0,.135,.16,12,{tint:mul(CEDAR,1+.067*Math.sin(i*31)),rot:true,bevel:.005,lm:8,skip:"tns"});
    yield; partition(R); yield; yield* dinner(R); yield; kitchen(R,lamp); yield; fireside(R); yield; yield* daily(R); yield; yield* evening(R); yield; buffet(R);
    // The books, old photos and guitar on the wall behind the visitors.
    yield; bookcase(k, -7.79, 3.9, P / 2, 2.2, 1.95, 0.38, 3, 5, { wood: CEDAR, back: mul(CEDAR, 0.75) }, (i, j, y, x0, x1, hi) => { const n = i * 5 + j, m = (x0 + x1) / 2; if (n===7) {
        photo(k,m-.042,y,.076,.1,.264,.198,R.pic(.264,.198,snap(8),470),C.brass);
        vase(k,m+.188,y,0,.202,BLUE,0,"gloss");
      } else if(n===12) {
        for(let j=0;j<3;j++) k.at(m-.039,y+.057*j,.036,j*.069,()=>{
          k.box("linen",0,0,0,.412,.057,.247,{tint:[C.navy,C.fir,C.madder][j],lm:7,bevel:.01,skip:"b"});
          k.box("brass",0,.017,.125,.095,.023,.004,{tint:C.brass,lm:2,skip:"n"});
        });
      } else if (n===2) { vase(k, m - 0.13, y, 0.02, hi * 0.76, [BLUE, STONE, RED][n % 3], n % 3, "gloss"); basket(k, m + 0.15, y, 0.02, 0.11, hi * 0.5, SAND, "weave"); } else if (n % 7 === 4) { photo(k, m - 0.12, y, 0.04, 0.15, 0.2, 0.16, R.pic(0.2, 0.16, snap(n), 420), OAK); for (let q = 0; q < 4; q++) k.box("linen", m + 0.17, y + q * 0.024, 0, 0.23, 0.024, 0.17, { tint: [BLUE, SAND, RED, LEAF][q], lm: 3, skip: "b" }); } else { const e = x0 + (x1 - x0) * (0.55 + (n % 3) * 0.17); books(k, x0 + 0.02, e, y, 0.02, n + 31, { h: hi * 0.76, d: 0.2, calm:true }); } });
    yield; R.solids.push([-8, 2.75, -7.55, 5.05]); R.wall("left", () => { guitar(k, 4.05, 1.25, 0.012, {}); k.box("oak", 4.05, 2.22, 0.045, 0.05, 0.05, 0.09, { tint: CEDAR, lm: 2, bevel: 0.006, skip: "n" }); shipPainting(R,5.86,2.14,1.43,.898,14); });
    yield; skiff(R);
    yield; k.at(0,-.002,0,0,()=>braidedRug(k,-5,.9,3.6,2.7)); yield; sittingRoom(R);
    yield; caneChair(k,-6.35,-.35,.55,{wood:CEDAR,pad:SAND}); R.solids.push([-6.65,-.65,-6.05,-.05],[-5.5,.5,-4.5,1.5]);
    // Mittens has a stool to herself.
    yield; k.lathe("oak", -3.3, 0, 2.5, [[0.2, 0], [0.235, 0.1], [0.24, 0.3], [0.225, 0.385], [0, 0.385]], 26, { tint: CEDAR, lm: 11, rot: true }); yield; soft(k, "weave", -3.3, 0.385, 2.5, 0.46, 0.07, 0.46, { tint: RED, lm: 12, e: 1, ev: 0.6, seg: 26, rows: 7 }); yield; catAsleep(k, -3.3, 0.449, 2.5, 0.7, hex("#a8703f")); R.solids.push([-3.56, 2.24, -3.04, 2.76]);
    // Rockers and the television, in their usual places.
    yield; rug(k,5.09,2.835,3.257,2.316,{ground:C.putty,border:C.fir,line:BLUE,mat:"woolRug"});
    yield; rocker(k, 3.95, 3.45, P * 0.72, { wood: CEDAR, pad: BLUE }); yield; rocker(k, 6.2, 2.3, -P / 2 - 0.35, { wood: CEDAR, pad: RED }); R.solids.push([5.8, 1.9, 6.6, 2.7]); yield; drumTable(k, 5.1, 3.1, 0.3, 0.46, { mat: "boards", tint: OAK, foot: "oak" }); yield; cup(k,5.02,.46,3.02,STONE,{turn:2,saucer:false,fill:CEDAR}); k.box("linen", 5.2, 0.46, 3.18, 0.16, 0.026, 0.22, { tint: BLUE, lm: 4, skip: "b" }); R.solids.push([4.82, 2.82, 5.38, 3.38]); yield; floorLamp(k, 5.15, 4.35, lamp, { power: 10, shade: [1, 0.93, 0.8] }); for (const a of [0.4, 2.5, 4.6]) k.tube("brass", [[5.15, 1.42, 4.35], [5.15 + Math.cos(a) * 0.155, 1.57, 4.35 + Math.sin(a) * 0.155]], 0.0025, 4, { tint: hex("#b98a4a"), lm: 1 }); R.solids.push([4.95, 4.15, 5.35, 4.55]);
    yield; cabinets(k, 7.68, -1.75, -P / 2, [[0.55, "door"], [0.6, "open"], [0.55, "door"]], { h: 0.55, d: 0.42, front: CEDAR, mat: "oak", top: mul(CEDAR, 1.1), topMat: "oak", body: mul(CEDAR, 0.8) }); R.wall("right", () => { tv(k, 4.25, 0.86, 0.02, 1.2, { pic: R.pic(1.2, 0.678, match, 420), glow: [.145,.155,.16] });
      brassSconce(R,6.2,2.1); socket(k,3.2,.35); framed(k,2.18,1.996,1.5,1,R.pic(1.5,1,point,484),CEDAR,{f:.05,mount:.014});
    });
    yield; k.at(7.68,0,-1.75,-P/2,()=>{
      books(k,-.21,.196,.11,.015,15,{h:.155,d:.148,calm:true});
      k.box("rubber",0,.3225,.025,.413,.041,.273,{tint:C.iron,lm:6,bevel:.005,skip:"b"});
      k.box("glow",.143,.341,.162,.014,.005,.003,{tint:C.sage,lm:1});
    });
    yield; k.at(7.68,.55,-1.75,-P/2,()=>{vase(k,-.68,0,0,.26,BLUE,1,"gloss");asters(k,.631,0,0,1.28,7,C.madder);});
    yield; R.solids.push([-2.734,4.817,-2.266,5.283]);
    yield; coatStand(k,-2.5,5.05,{wood:CEDAR,hang:[hex("#8a9a8a"),BLUE],hat:LINEN});
    yield; R.wall("front",()=>{brassSconce(R,5.29,2.15);brassSconce(R,10.75,2.15);socket(k,5.29,1.25,"switch");
      for(const i of [0,1]) framed(k,15,1.62+i*.504,.48,.35,R.pic(.48,.35,snap(i*2),360),CEDAR,{mount:.043,f:.02});
    });
    yield; pumpkin(k,2.4,0,5.1,1.32);pumpkin(k,2.685,0,5.186,.85,C.cream);
    yield; for(const [x,z] of [[-7.25,-5.35],[7.35,.7],[6.6,5.2]]){
      pot(k,x,z,.18,.291,x>0?STONE:LEAF,{mat:"gloss"});
      fern(k,x,.253,z,.298,x>0?13:24);
    }
    yield; fan(R,-5,.8,{blades:CEDAR,drop:.6}); yield; shade(R);
    yield; milkPendant(R,5.2,2.5,1.2,.93,15); yield; milkPendant(R,-.62,2.72,3.9,.88,11);
    yield; for(const x of [4.4,6]) milkPendant(R,x,2.1,-4.35,.93,12);
  },
};

/** The match, small and green. */
const match: Draw = (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#2f6f3a"); q.addColorStop(1, "#3f8f47"); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i += 2) { g.fillStyle = "rgba(255,255,255,.05)"; g.fillRect((w * i) / 8, 0, w / 8, h); } g.fillStyle = "#6f7f86"; g.fillRect(0, 0, w, h * 0.16); for (let i = 0; i < 260; i++) { g.fillStyle = ["#c9b48c", "#af5138", "#efe4d2", "#3f5f7a"][i % 4]; g.fillRect(((i * 37) % 260) / 260 * w, ((i * 13) % 14) / 100 * h, w * 0.008, h * 0.012); } g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = h * 0.007; g.strokeRect(w * 0.06, h * 0.2, w * 0.88, h * 0.72); g.beginPath(); g.moveTo(w * 0.5, h * 0.2); g.lineTo(w * 0.5, h * 0.92); g.stroke(); g.beginPath(); g.ellipse(w * 0.5, h * 0.56, w * 0.09, h * 0.12, 0, 0, 7); g.stroke(); g.strokeRect(w * 0.06, h * 0.38, w * 0.12, h * 0.36); g.strokeRect(w * 0.82, h * 0.38, w * 0.12, h * 0.36); for (let i = 0; i < 17; i++) { const x = w * (0.14 + ((i * 53) % 74) / 100), y = h * (0.27 + ((i * 29) % 56) / 100); g.fillStyle = i % 2 ? "#e9e2d0" : "#c9402f"; g.fillRect(x, y, w * 0.009, h * 0.034); g.fillStyle = "#3a2c22"; g.fillRect(x + w * 0.0015, y - h * 0.013, w * 0.006, h * 0.013); } g.fillStyle = "#fff"; g.beginPath(); g.arc(w * 0.44, h * 0.6, h * 0.009, 0, 7); g.fill(); g.fillStyle = "rgba(20,24,28,.75)"; g.fillRect(w * 0.05, h * 0.05, w * 0.2, h * 0.075); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `${h * 0.055}px 'Colibri Tall', Arial`; g.fillText("MHS 2 - 1 BAY", w * 0.15, h * 0.09); };
/** The table, laid for tonight. */
function* dinner(R: RoomSet): Generator<void, void> {
  const k = R.k, X = 1.5, Z = -1.5, T = 0.76, W = 2.6, D = 1.15; k.box("oak", X, T - 0.045, Z, W, 0.045, D, { tint: hex("#815436"), lm: 24, bevel: 0.012, skip: "" }); for (const s of [-1, 1]) { k.box("oak", X + s * 0.92, 0.06, Z, 0.09, T - 0.105, 0.42, { tint: CEDAR, lm: 8, bevel: 0.012, skip: "tb", rot: true }); k.box("oak", X + s * 0.92, 0, Z, 0.12, 0.07, 0.86, { tint: CEDAR, lm: 7, bevel: 0.014, skip: "b" }); k.box("oak", X + s * 0.92, T - 0.1, Z, 0.1, 0.055, 0.84, { tint: CEDAR, lm: 5, skip: "t" }); } k.box("oak", X, 0.26, Z, 1.78, 0.1, 0.04, { tint: CEDAR, lm: 7, bevel: 0.005, skip: "ew" });
  // Keep the original shapes and packing. Only the two near chairs and supper can be put away for cards.
  yield;
  const seats = [[0.86, 0.93, P + 0.1], [2.14, 0.98, P - 0.16], [0.82, -0.95, -0.08],
    [2.2, -0.91, 0.12], [-0.17, -0.02, P / 2 + 0.07], [3.2, 0.05, -P / 2 - 0.1]];
  for (const [i, [x, dz, r]] of seats.entries()) {
    const z = Z + dz;
    const chair = () => caneChair(k, x, z, r, { wood: i % 2 ? CEDAR : OAK, pad: [SAND, BLUE, SAND, RED, BLUE, SAND][i], seat: 0.47 });
    if (i < 2) k.with({ part: "dinner-chairs" }, chair);
    else chair();
    R.solids.push([x - 0.27, z - 0.27, x + 0.27, z + 0.27]);
  }
  yield; k.with({ part: "dinner-props" }, () => supper(R));
}

function kitchen(R:RoomSet,lamp:(p:V3,q:number)=>void){
  const k=R.k;
  cabinets(k,5.2,-5.6,0,[[.6,"door"],[.6,"oven"],[.8,"drawers"],[.7,"door"],[.6,"door"],[.7,"door"]],
    {h:.92,d:.76,front:hex("#94a596"),top:C.oak,topMat:"butcherBlock",body:C.putty,knob:C.brass,over:.04});
  hob(k,4.1,.92,-5.6,0);sink(k,5.8,.92,-5.66,0,.6);deskFinishes(R);fridge(k,7.62,-5.6,0,{w:.68,h:1.8,d:.7,tint:STONE,mat:"gloss"});
  R.solids.push([7.28,-5.95,7.96,-5.25]);
  k.box("oak",5.2,.92,-5.97,4,.109,.06,{tint:OAK,lm:8,bevel:.005,skip:"bn"});
  for(const [x,w] of [[3.5,.6],[5.55,.7],[6.2,.6],[6.85,.7]]){
    for(const s of [-1,1]){
      k.box("lacquer",x+s*(w/2-.04),.101,-5.205,.057,.77,.014,{tint:hex("#98a999"),lm:7,bevel:.002,skip:"n"});
      k.box("lacquer",x,.458+s*.331,-5.205,w-.137,.054,.014,{tint:hex("#98a999"),lm:7,bevel:.002,skip:"n"});
    }
  }
  // The coffee station, on the little stand beside the oven.
  cabinets(k,2.75,-5.35,0,[[.429,"door"]],{h:.849,d:.41,front:STONE,body:C.putty,top:OAK,topMat:"butcherBlock"});
  k.at(2.75,.849,-5.35,0,()=>{
    k.lathe("brushed",0,0,0,[[.088,0],[.092,.014],[.092,.217],[.088,.224],[.071,.254],[0,.254]],18,{tint:STONE,lm:8});
    k.lathe("steel",0,.254,0,[[.014,0],[.022,.03],[0,.03]],12,{tint:C.iron,lm:3});
    k.tube("brass",[[.09,.194,0],[.151,.18,0],[.138,.061,0],[.091,.066,0]],.01,6,{tint:CEDAR,lm:4});
    k.tube("brushed",[[-.072,.061,0],[-.133,.171,0],[-.157,.195,0]],t=>.035-.022*t,10,{tint:STONE,lm:6});
  });
  R.wall("back",()=>{
    for(const y of [1.62,2.06]) shelf(k,10.95,y,1.12,.24,OAK,{});
    stockpot(k,10.61,1.62,.13,.106,.157,{mat:"gloss",tint:BLUE,lid:true});
    for(let i=0;i<4;i++) jar(k,10.931+i*.137,1.62,.13,.049,.156+(i%2)*.027,[RED,OAK,LEAF,LINEN][i],{mat:"gloss",lid:CEDAR});
    for(let i=0;i<3;i++)cup(k,10.471+i*.151,2.06,.13,[STONE,BLUE,STONE][i],{turn:.3,saucer:false,s:1.23});
    stack(k,11.06,2.06,.13,.1,6,STONE);vase(k,11.32,2.06,.13,.26,BLUE,2,"gloss");
  });
  k.at(0,0,-6,0,()=>hood(k,4.1,1.72,.86,.52,R.h-.004,{tint:STONE,rim:CEDAR})); lamp([4.1,1.66,-5.65],4);
  stockpot(k,3.925,.959,-5.715,.115,.16,{mat:"gloss",tint:BLUE,lid:true});
  kettle(k,4.215,.959,-5.485,-.32,STONE);
  plate(k,6.422,.92,-5.785,.123,C.sage);
  for (const [i,[x,z]] of [[-.042,.026],[.041,.025],[0,-.045]].entries()) apple(k,6.422+x,.928,-5.785+z,i===2?LEAF:C.madder,.91);
}

/** Same two wall lengths and passage. The casing follows a square lintel. */
const compass:Draw=(g,w,h)=>{
  g.scale(w/400,h/400);g.fillStyle="#e1cfab";g.fillRect(0,0,400,400);
  g.strokeStyle="#253541";g.lineWidth=9;g.strokeRect(26,26,348,348);
  g.lineWidth=3;g.strokeRect(38,38,324,324);
  g.translate(200,200);
  for(let i=0;i<16;i++){
    const length=i%2 ? 103 : i%4 ? 177 : 150;
    for(const s of [-1,1]){
      g.fillStyle=i%2?(s>0?"#ba9553":"#7d613c"):i%4?(s>0?"#c0644c":"#903226"):(s>0?"#456275":"#253541");
      g.beginPath();g.moveTo(0,-length);g.lineTo(s*21,-47);g.lineTo(0,0);g.fill();
    }
    g.rotate(Math.PI/8);
  }
  g.fillStyle="#9f5834";g.beginPath();g.arc(0,0,18,0,7);g.fill();
  g.strokeStyle="#ebe0c733";g.lineWidth=.9;
  for(let i=-197;i<200;i+=2){g.beginPath();g.moveTo(-200,i);g.lineTo(200,i);g.stroke();}
};
function partition(R:RoomSet){
  const k=R.k, X=-2.45;
  for(const [z0,z1] of [[-6,-4.65],[-1.35,.35]]){
    const start=k.pieces.length;
    const b=[X-.179,z0,X+.179,z1];R.solids.push(b);R.tall.push(b);
    k.box("plaster",X,0,(z0+z1)/2,.3,R.h,z1-z0,{tint:hex("#b4bda8"),lm:13,skip:"tb"});
    // A hand-pieced compass rose on the short wall beside the dining table.
    if(z1>0) {
      const wall=k.pieces.slice(start).find(p=>p.nor[0]>.999)!;
      const n=k.pieces.length;
      k.at(X+.15,1.61,-.47,P/2,()=>k.with({pc:true,noCast:true},()=>{
        k.box("oak",0,-.418,.018,.836,.836,.036,{tint:CEDAR,lm:8,skip:"n",bevel:.005});
        k.rect("pic",[-.387,-.387,.037],[.774,0,0],[0,.774,0],{pic:R.pic(.774,.774,compass,624)});
      }));
      for(const p of k.pieces.splice(n)){
        for(let i=0;i<p.pos.length;i+=3){
          p.st[i*2/3]=(z1-p.pos[i+2])/(z1-z0);p.st[i*2/3+1]=p.pos[i+1]/R.h;
        }
        k.loose.push({p,on:wall});
      }
    }
    k.box("lacquer",X,0,(z0+z1)/2,.332,.14,z1-z0+.004,{tint:LINEN,lm:8,skip:"b"});
  }
  k.box("plaster",X,2.8,-3,.3,R.h-2.8,3.3,{tint:hex("#b4bda8"),lm:13,skip:"tns"});
  for(const s of [-1,1]){
    for (const z of [-4.7,-1.30]) k.box("lacquer",X+s*.164,0,z,.029,2.8,.109,{tint:LINEN,lm:9,bevel:.003,skip:"tb"});
    k.box("lacquer",X+s*.164,2.8,-3,.029,.133,3.514,{tint:LINEN,lm:9,bevel:.003,skip:""});
  }
}

/** Between the door and the table: two old Windsor chairs and a table with a game of dominoes nobody has finished, and the niece's homework. */
function* evening(R: RoomSet): Generator<void, void> {
  const k=R.k,q=rng(53),X=3.35,Z=.95;
  yield; windsor(k,X-.05,Z+.86,P+.2);windsor(k,X+.35,Z-.86,.35); R.solids.push([X - 0.37, Z + 0.54, X + 0.27, Z + 1.2], [X + 0.03, Z - 1.2, X + 0.67, Z - 0.54], [X - 0.4, Z - 0.4, X + 0.4, Z + 0.4]);
  yield; drumTable(k,X,Z,.385,.54,{mat:"oak",tint:OAK,foot:"oak"}); const T=.54;
  // dominoes: the snake on the table, five standing before each of the two, the rest face down
  yield; const chain=[2,5,4,0,6,3,1,1,5,6];
  yield; let laid=0;
  yield; const tile=(x:number,z:number,r:number,up=false)=>k.at(X+x,T,Z+z,r,()=>{
    if(up) { k.box("gloss",0,0,0,.026,.052,.01,{tint:LINEN,lm:3,bevel:.002});return; }
    k.box("gloss",0,0,0,.026,.009,.052,{tint:LINEN,lm:3,bevel:.002});
    const i=laid++;
    if (i>=9) return;
    const half=i<5?[chain[i],chain[i+1]]:[chain[i+1],chain[i]];
    const pic=R.pic(.022,.048,(g,w,h)=>{
      g.fillStyle="#ede5d7";g.fillRect(0,0,w,h);g.fillStyle="#1d2525";
      g.fillRect(w*.07,h*.49,w*.86,h*.02);
      half.forEach((v,n)=>{
        const dot=(u:number,t:number)=>{g.beginPath();g.arc(w*u,h*(n+t)*.5,w*.092,0,7);g.fill();};
        if(v%2)dot(.5,.5);
        if(v>=2){dot(.2,.2);dot(.8,.8);}
        if(v>=4){dot(.8,.2);dot(.2,.8);}
        if(v===6){dot(.2,.5);dot(.8,.5);}
      });
    },1570);
    k.rect("pic",[-.011,.0095,.024],[.022,0,0],[0,0,-.048],{pic,lm:3,noCast:true});
  });
  yield; let x = -0.17, z = 0.02; for (let i = 0; i < 9; i++) { const turn = i > 4; tile(x, z, turn ? 0.04 * (q() - 0.5) : P / 2 + 0.05 * (q() - 0.5)); if (turn) z -= 0.054; else if (i === 4) { x += 0.04; z -= 0.013; } else x += 0.054; } for (let i = 0; i < 5; i++) { tile(-0.09 + i * 0.03, 0.27, 0.04 * (q() - 0.5), true); tile(0.0 + i * 0.03, -0.29, 0.05 * (q() - 0.5) + 0.2, true); } for (let i = 0; i < 6; i++) tile(-.253 + (i % 3) * .046, .114 + Math.floor(i / 3) * .07, (q() - .5) * .44);
  yield; for(const [a,b] of [[.27,.13],[-.2,-.22]]) {
    k.at(X+a,T,Z+b,.1,()=>{
      k.lathe("gloss",0,0,0,[[0,0],[.03,0],[.031,.01],[.031,.12],[.014,.165],[.0125,.215],[.014,.225],[.01,.225],[.01,.2],[0,.2]],16,{tint:hex("#603518"),lm:5});
      const pic=R.pic(.09,.065,(g,w,h)=>{
        g.fillStyle="#dbc494";g.fillRect(0,0,w,h);g.fillStyle="#274553";g.textAlign="center";
        g.font="bold "+h*.219+"px Georgia";g.fillText("HARBOR",w/2,h*.45,w*.72);g.fillText("ALE",w/2,h*.75);
      },1050,"harbor-ale");
      k.grid("pic",[.032,.101].map(y=>Array.from({length:7},(_,i):V3=>[.0322*Math.sin((i-3)*P/8),y,.0322*Math.cos((i-3)*P/8)])),{pic,lm:6});
    });
  }
  // on the third seat, a low stool: an exercise book, open, a pencil across it
  yield; k.lathe("oak", X - 0.88, 0.4, Z - 0.1, [[0, 0], [0.17, 0], [0.175, 0.012], [0.175, 0.03], [0, 0.034]], 24, { tint: OAK, lm: 8 }); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4; k.tube("oak", [[X - 0.88 + Math.cos(a) * 0.1, 0.4, Z - 0.1 + Math.sin(a) * 0.1], [X - 0.88 + Math.cos(a) * 0.17, 0, Z - 0.1 + Math.sin(a) * 0.17]], 0.014, 8, { tint: OAK, lm: 2 }); } R.solids.push([X - 1.07, Z - 0.29, X - 0.69, Z + 0.09]);
  yield; k.at(X - 0.88, 0.4345, Z - 0.1, 0.5, () => { for (const s of [-1, 1]) k.grid("linen", [[0, 0.002], [0.04, 0.011], [0.1, 0.009], [0.145, 0.004]].map(([u, y]) => [[s * u, y, 0.1] as V3, [s * u, y, -0.1] as V3]).map((r) => (s > 0 ? r : [...r].reverse())), { tint: hex("#f1ead8"), lm: 5 }); k.rect("pic", [0.012, 0.0118, 0.09], [0.125, 0, 0], [0, 0, -0.18], { pic: R.pic(0.125, 0.18, homework, 900), lm: 4, noCast: true }); k.box("lacquer", 0, 0, 0, 0.3, 0.0018, 0.206, { tint: hex("#2f5f86"), lm: 2, skip: "b" }); k.tube("lacquer", [[-0.1, 0.016, 0.05], [0.07, 0.016, -0.04]], 0.0036, 6, { tint: hex("#d9a441"), lm: 1 }); });
  // The market basket sits behind the folded cloth between the lasagna and the sink.
  yield; k.at(5.3,.92,-5.70,.3,()=>{
    basket(k,0,0,0,.178,.225,C.pine,"oak");
    // Both hoops keep the wood’s 22 sides on phones. Only the top of the lining shows.
    for(const [y,r] of [[.08,.1725],[.19,.1795]])k.lathe("steel",0,y,0,[[r,0],[r+.001,.012]],22,{tint:C.iron,lm:3});
    k.lathe("linen",0,.168,0,[[.151,0],[0,0]],17,{tint:C.putty,lm:5});
    for(let i=0;i<7;i++) apple(k,i?.093*Math.sin(i*1.047):0,.168,i?.093*Math.cos(i*1.047):0,i%3?RED:LEAF,1.14);
  });
  // a tea towel over the oven's handle, pulled down on one side
  yield; k.at(4.12, 0.685, -5.197, 0, () => k.grid("gingham", [[0.0, -0.36], [0.012, -0.18], [0.018, -0.02], [0.004, 0.014], [-0.012, -0.02], [-0.01, -0.16]].map(([z1, y1], j) => [-0.13, -0.05, 0.05, 0.13].map((u, i): V3 => [u + (j - 3) * 0.004, y1 * (1 - 0.16 * (i / 3)) + (j === 0 ? (i / 3) * 0.05 : 0), z1 + 0.022 + 0.004 * Math.sin(i * 2)])).reverse(), { lm: 7 }));
}
/** A page of a ten-year-old's homework. */
const homework: Draw = (g, w, h) => { g.fillStyle = "#f6f0de"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(70,110,160,.35)"; g.lineWidth = h * 0.003; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(0, h * (0.1 + i * 0.064)); g.lineTo(w, h * (0.1 + i * 0.064)); g.stroke(); } g.strokeStyle = "rgba(200,60,50,.5)"; g.beginPath(); g.moveTo(w * 0.14, 0); g.lineTo(w * 0.14, h); g.stroke(); g.fillStyle = "#2a3a6a"; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.font = `${h * 0.062}px 'Colibri Hand', cursive`; ["My family","Aunt Nora cooks","and Uncle Dan","sets the table.","Mittens the cat","sleeps all day."].forEach((t, i) => g.fillText(t, w * 0.18, h * (0.09 + i * 0.128), w * 0.78)); g.fillStyle = "#c9442f"; g.font = `${h * 0.09}px 'Colibri Hand', cursive`; g.fillText("A+", w * 0.74, h * 0.92); };

/** Mail, shoes by the door and the notes on the fridge. */
function* daily(R: RoomSet): Generator<void, void> {
  const k = R.k; k.at(0.95, 0, -5.66, 0, () => { k.box("oak", 0, 0.05, 0, 1.25, 0.42, 0.5, { tint: hex("#6f4a30"), lm: 9, bevel: 0.008 }); k.box("oak", 0, 0.475, 0, 1.29, 0.1, 0.54, { tint: hex("#7a5236"), lm: 10, bevel: 0.03, skip: "" }); for (const x of [-0.5, 0, 0.5]) k.box("steel", x, 0.05, 0.001, 0.045, x > 0 ? 0.525 : 0.53, 0.512 + (x ? 0 : 0.004), { tint: hex("#2a2826"), lm: 3, skip: "bt", bevel: 0.002 }); k.box("brass", 0, 0.42, 0.262, 0.08, 0.1, 0.014, { tint: hex("#a5762f"), lm: 1, bevel: 0.004, skip: "n" }); for (const s of [-1, 1]) k.box("oak", s * 0.55, 0, 0, 0.1, 0.05, 0.48, { tint: hex("#4a2f1e"), lm: 2 });
  });
  yield; R.solids.push([.28,-6,1.62,-5.38]);
  yield; k.box("rubber", 1.75, 0, 5.51, 0.832, 0.01, 0.36, { tint: [0.1, 0.1, 0.1], lm: 5 }); for (const [i, [x, t]] of ([[1.48, hex("#8a5230")], [1.75, hex("#e6dfd0")], [2.02, BLUE]] as [number, RGB][]).entries()) for (const s of [-1, 1]) k.at(x + s * 0.061, 0.01, 5.514 + s * 0.009 * i, P + s * 0.032 * (i + 1), () => { soft(k, i === 1 ? "weave" : "leather", 0, 0.012, 0.0, 0.088, i === 0 ? 0.045 : 0.075, 0.26, { tint: t, lm: 4, e: 0.75, ev: 0.6, seg: 16, rows: 6 }); k.box("rubber", 0, 0, 0, 0.09, 0.014, 0.265, { tint: i === 1 ? [0.85, 0.85, 0.82] : [0.06, 0.05, 0.045], lm: 2, bevel: 0.003 }); if (i) k.rect("rubber", [-0.026, 0.0855, -0.05], [0.052, 0, 0], [0, 0, -0.07], { tint: [0.04, 0.04, 0.04], lm: 1, noCast: true }); });
  yield; R.wall("front",()=>broom(k,4.98,{pan:true}));
  yield; const notes=["Coffee\nMilk","Call Mom\n8 p.m.","Mittens\nVet Fri","Farmers’\nMarket","BBQ\nSat 4 p.m."];
  yield; notes.forEach((note,i)=>{
    const x=7.65+(i%3-1)*.177,y=1.42-.255*Math.floor(i/3)+.051*Math.sin(i*2);
    const pic=R.pic(.134,.14,(g,w,h)=>{
      g.fillStyle=["#f1dea5","#e5d7c6","#f7dfb3","#ccdfd1","#d7dedf"][i];g.fillRect(0,0,w,h);
      g.fillStyle="#233242";g.textAlign="center";g.font="bold "+h*.184+"px 'Colibri Hand', cursive";
      note.split("\n").forEach((l,j)=>g.fillText(l,w*.5,h*(.45+.265*j),w*.89));
    },740);
    const a=.1*Math.sin(i+1),c=Math.cos(a),s=Math.sin(a);
    k.grid("pic",[0,.4,1].map(t=>[-1,1].map((u):V3=>[x+u*c*.067-s*t*.14,y+u*s*.067+c*t*.14,-5.2542+(t===0?.009:0)])),{pic,lm:6,noCast:true});
    k.box("gloss",x-s*.126,y+c*.126,-5.249,.03,.014,.011,{tint:[RED,BLUE,LEAF][i%3],lm:3,bevel:.002});
  });
  yield; cloth(k,5.307,.92,-5.434,.1,LINEN,{stripe:RED,s:.71}); yield; spray(k,6.148,.92,-5.85,.4,C.sage);
  yield; bin(R,2.4,-5.1,0,"pedal",C.putty); R.solids.push([2.2,-5.3,2.62,-4.9]);
}
