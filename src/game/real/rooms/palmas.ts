import { deskFinishes } from "../maple/r3-surfaces";
// Maple Street Apartments. Rita lives in 2C, across the hall from the flat for rent.
import type { Spot } from "@/game/real/folk";
import { hood } from "@/game/real/rooms/eat";
import { bench, cup, floorLamp, framed, socket } from "@/game/real/rooms/furniture";
import { grimeOn } from "@/game/real/rooms/grime";
import { radio } from "@/game/real/rooms/house";
import { arcade, bicycle, cabinets, carton, catAsleep, draped, fridge, hob, ladder, paintTin, wallCabinets } from "@/game/real/rooms/home";
import { bin, cloth, fuseBox, handCard, pipe, spray } from "@/game/real/rooms/details";
import { SERIF } from "@/game/real/rooms/letters";
import { sink } from "@/game/real/rooms/machines";
import { MORE } from "@/game/real/materials";
import { papers, pens, sheetSign } from "@/game/real/rooms/office";
import { ceiling, door, entrance, fan, leaf, strip, wall } from "@/game/real/rooms/parts";
import { hex, mul, type Draw, type RGB, type RoomSet, type RoomSpec, type V3 } from "@/game/real/rooms/set";
import { rod, soft, turned } from "@/game/real/rooms/shapes";
import { HARBOR as C, brassSconce, milkPendant, panelDoor, sash } from "../maple/in-parts";
import { radiator, windsor } from "../maple/in-furniture";
import { mail, stairs } from "../maple/r-apartments-hall";
import { application, documents, moveIn, notice } from "../maple/r-apartments-paper";
import { hooks, heat, highShelf, machines, neighbors, sinkBay, tools } from "../maple/r-apartments";

// Fine wrinkles on the cotton. The larger folds are in the mesh.
const CREASED = (deep: string, stain: string) => `{ vec2 a = vec2(vW.x + vW.y * .72, vW.z + vW.y * .58); a += vec2(mn(a * 1.3), mn(a * 1.1 + 7.)) * .10; float h[3]; for (int i = 0; i < 3; i++) { vec2 p = a + (i == 1 ? vec2(.012, 0.) : i == 2 ? vec2(0., .012) : vec2(0.)); h[i] = 0.; for (int j = 0; j < 5; j++) { float t = float(j) * 1.13 + .35, f = 1. + .35 * float(j); vec2 d = vec2(cos(t), sin(t)), q = vec2(dot(p, d) * 1.5 * f, dot(p, vec2(-d.y, d.x)) * 6.5 * f) + float(j) * 5.3; float n = 1. - abs(2. * mn(q) - 1.); h[i] += pow(n, 5.) * smoothstep(.35, .8, mn(q * .43 + 3.)) / f; } }
  float s = (h[0] - h[1]) * .75 + (h[0] - h[2]) * .55; alb *= clamp(1. + s * ${deep}, .62, 1.22); alb *= .93 + .12 * mn(a * 1.7 + 4.); float w = max(fwidth(a.x), fwidth(a.y)), nr = 1. - smoothstep(.0006, .003, w); alb *= 1. + (sin(a.x * 2600.) * sin(a.y * 2600.)) * .07 * nr; ${stain} }`;
MORE.dropCloth = { surf: "plain", special: "in", rough: 1.7, env: 0.16, more: { key: "dropCloth:", alb: CREASED(".95", "alb = mix(alb, alb * vec3(.80, .72, .60), smoothstep(.55, .8, mn(a * 3.3 + 2.)) * .45);") } };
MORE.dustSheet = { surf: "plain", special: "in", rough: 1.6, env: 0.2, more: { key: "dustSheet:", alb: CREASED(".55", "") } };
const LIME=C.chalk, TRIM=C.cream, OAK=C.oak, AGED=C.walnut, BRASS=C.brass, SAND=C.putty;
const DEEP=hex("#536355"), DADO=hex("#687760"), EUCA=hex("#8a9783"), CARD=hex("#a47e50");
const P = Math.PI, at = (who: string, x: number, z: number, rot: number, move: string, wear: Spot["wear"], more: Partial<Spot> = {}): Spot => ({ who, x, z, rot, move, t: (x * 7 + z * 3 + 50) % 9, wear, ...more });
const people: Spot[] = [
  // Two visitors in the kitchen, a neighbor going out and the painter.
  at("sophie", 2.05, -5.55, P - 0.5, "hip", { top: "#d9a27a", bottom: "#efe6d6", hair: "#2b1d16" }, { calm: 0.7 }), at("gael", 4.3, -5.45, -P / 2 - 0.3, "talkA", { top: "#e6e2d4", bottom: "#4f6470", hair: "#3b2618" }, { calm: 0.7 }), at("ines", -7.7, 3.3, P / 2 + 0.5, "shift", { top: "#c9704c" }, { hold: "phone", calm: 0.6 }), at("rene", 7.75, 4.9, -P / 2 - 0.5, "hip", { top: "#dcd8cc", bottom: "#8a8578" }, { calm: 0.7 }),
];
const marker = (t: string): Draw => (g, w, h) => { g.fillStyle = "#c79a6a"; g.fillRect(0, 0, w, h); g.fillStyle = "#2a2622"; g.textAlign = "center"; g.textBaseline = "middle"; g.save(); g.translate(w / 2, h / 2); g.rotate(-0.03); g.font = `${h * 0.72}px 'Colibri Hand', cursive`; g.fillText(t, 0, 0, w * 0.92); g.restore(); };

export const apartments: RoomSpec = {
  id: "apartments", face: "n", h: 3.6, views: { front: 30, left: 24, back: 45, right: 45 }, people, day: 13, exposure: 5.35, outside: 1.85, deep: -0.35, polish: 1.24,
  *build(R) {
    const { k,h }=R, inn=entrance(R,{frame:LIME,leaf:DEEP,h:2.5,mat:hex("#8a6a4a")});
    yield; const hall=hex("#899b99"), putty=hex("#ded3c1");
    yield; const L={tint:putty,mat:"plaster",skirt:{h:.143,tint:TRIM},crown:TRIM};
    yield; const back=[{x:11.3,y:1.12,w:3.2,h:1.65},{x:16.35,y:1.12,w:1.55,h:1.65}];
    yield; const left=[2.2,9.6].map(x=>({x,y:.85,w:1.7,h:2}));
    yield; const right=[{x:1.7,y:.45,w:2.1,h:2.2},{x:11.35,y:.85,w:1.7,h:2}];
    yield; const front=[1.2,4.5,14.9].map(x=>({x,y:.75,w:1.9,h:2.1}));
    yield; wall(R,"back",back,L);wall(R,"left",left,{...L,mat:"beadboard",tint:hall});wall(R,"right",right,L);wall(R,"front",[inn,...front],L);
    yield; for(const [side,holes] of [["left",left],["right",right],["back",back],["front",front]] as const)
      for(const q of holes)sash(R,side,q,{pairs:q.w>2.5?3:q.w>1.55?2:1});
    yield; stairs(R);
    yield; ceiling(R,{mat:"pressedTin",tint:hex("#d4cebf"),lm:10});
    yield; yield* overhead(R);
    // Both sides of the wall along the landing.
    yield; const X = 0.2, Z0 = -7, run = 8.5, W0 = 2.22, gap: [number, number][] = [[0.016, 0], [0.016, 0.126], [0.006, 0.14], [0, 0.14]]; k.at(-3 + X, 0, 7, P / 2, () => { strip(k, "plaster", 14, 0, h, [{ x: 14 - run - W0, y: 0, w: W0, h: 2.62 }], { tint: putty, lm: 13 }); for (const [a, b] of [[0, 14 - run - W0], [14 - run, 14]]) k.extrude("lacquer", [a, 0, 0], [b, 0, 0], gap, { tint: TRIM, lm: 5 }); }); k.at(-3 - X, 0, Z0, -P / 2, () => { strip(k, "beadboard", 14, 0, h, [{ x: run, y: 0, w: W0, h: 2.62 }], { tint: hall, lm: 13 }); for (const [a, b] of [[0, run], [run + W0, 14]]) k.extrude("lacquer", [a, 0, 0], [b, 0, 0], gap, { tint: TRIM, lm: 5 }); });
    yield; k.rect("lacquer", [-3.2, 0, 1.5], [0.4, 0, 0], [0, 2.62, 0], { tint: LIME, lm: 10 }); k.rect("lacquer", [-2.8, 0, 3.72], [-0.4, 0, 0], [0, 2.62, 0], { tint: LIME, lm: 10 }); k.rect("lacquer", [-3.2, 2.62, 1.5], [0.4, 0, 0], [0, 0, W0], { tint: LIME, lm: 10 }); R.tall.push([-3.2, -7, -2.8, 1.5]); yield; doorway(R); yield; yield* bedroom(R);
    yield; yield* landing(R);flat(R);
    // A few sole marks where people turn, at the stairs, the mail and the door.
    yield; for(const [i,[x,z]] of [[-4.01,5.599],[-4.104,-5.382],[-3.568,2.067],[-1.956,2.97],[.12,4.21]].entries())
      grimeOn(k,"scuff",x,0,z,.528,.423,{seed:i+7,k:.64});
    yield; grimeOn(k,"rub",-2.997,.012,2.576,.355,1.46,{seed:12,k:.69});
    yield; grimeOn(k,"ring",4.513,.76,-1.167,.092,.092,{seed:13,k:.62});
    yield; fan(R,4.4,.4,{blades:AGED,drop:.55});
    yield; deskFinishes(R,{drain:true});
  },
};

function* landing(R:RoomSet): Generator<void, void> {
  const k=R.k;
  yield; panelDoor(R,"back",3,DEEP,1,2.15);
  yield; R.wall("back",()=>{
    sheetSign(R,3,1.64,.286,.145,"2C","#50432a","#fff1c8",{font:SERIF,px:1040,rim:BRASS,z:.029});
    sheetSign(R,3,2.976,1.99,.23,"Hallway · 2nd floor","#3f4e3e","#ffedd4",{font:SERIF,px:520,rim:BRASS});
    for(const x of [1.73,4.27])brassSconce(R,x,2.06,1.04);
    k.box("brass",3.74,1.24,.014,.05,.09,.028,{tint:BRASS,lm:2,bevel:.004,skip:"n"});
  });
  yield; k.box("wool", -7, 0, -6.35, 0.95, 0.016, 0.55, { tint: hex("#8a6a4a"), lm: 14, bevel: 0.005 }); k.rect("pic", [-7.34, 0.0167, -6.24], [0.68, 0, 0], [0, 0, -0.22], { pic: R.pic(0.68, 0.22, (g, w, h) => { g.fillStyle = "#a5835e"; g.fillRect(0, 0, w, h); g.fillStyle = "#3a2c1e"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `700 ${h * 0.6}px ${SERIF}`; g.fillText("Welcome", w / 2, h * 0.54); }, 420), lm: 8, noCast: true });
  // The cat sleeps at Rita's end of the bench.
  yield; bench(k, -9.35, 1.15, P / 2, 1.5, OAK, { back: true }); yield; catAsleep(k, -9.35, 0.458, 0.9, 0.7); k.at(-9.42, 0.457, 1.6, 0.2, () => soft(k, "wool", 0, 0, 0, 0.38, 0.34, 0.13, { tint: C.madder, lm: 9, e: 0.5, ev: 0.5, seg: 22, rows: 9, at: (p) => [p[0], p[1], p[2]] })); R.solids.push([-9.75, 0.35, -9.0, 1.95]);
  yield; k.lathe("lacquer", -8.95, 0, 2.6, [[0, 0], [0.1, 0], [0.105, 0.02], [0.095, 0.2], [0.09, 0.205], [0.088, 0.02]], 20, { tint: DEEP, lm: 7 }); yield; rod(k, "lacquer", [[-8.85, 0.05, 2.6], [-8.72, 0.16, 2.6], [-8.66, 0.27, 2.6]], 0.012, { tint: DEEP, lm: 2, seg: 8 }); yield; rod(k, "lacquer", [[-9.04, 0.18, 2.6], [-9.14, 0.24, 2.6], [-9.1, 0.08, 2.6], [-9.05, 0.05, 2.6]], 0.007, { tint: DEEP, lm: 1 });
  yield; k.at(-3.2,0,-7,-P/2,()=>mail(R));
  yield; bicycle(k, -3.62, -2.6, -P / 2, hex("#933e34"), { lean: -0.06 }); R.solids.push([-3.95, -3.5, -3.2, -1.7]);
  yield; for(const z of [2.4,-3.2])milkPendant(R,-6.6,2.35,z,1.12,12);
  yield; neighbors(R);
}

function flat(R:RoomSet) {
  const k=R.k;
  k.at(-2.8,0,1.44,P/2,()=>{
    k.at(0,.01,.095,0,()=>leaf(k,.95,2.1,DEEP,false,{handle:BRASS}));
    // A painted board on twine, hung on the door rather than the window.
    for(const s of [-1,1])k.tube("linen",[[.47,1.894,.119],[.47+s*.24,1.742,.132]],.0033,5,{tint:AGED,lm:2});
    k.tube("brass",[[.47,1.893,.109],[.47,1.893,.135]],.008,8,{tint:BRASS,lm:2});
    sheetSign(R,.47,1.622,.613,.244,"For Rent","#f4e4bc","#261f16",{font:SERIF,px:980,rim:AGED,z:.115,size:.58});
    for(const x of [3.38,6.2])brassSconce(R,x,2.16,.87);
    socket(k,1.3,1.25,"switch");socket(k,4.6,.35);
    hooks(R);
  });
  // The three openings keep their width and position.
  const bays=[.75,4.75,8.75].map(x=>({x,w:3.3,h:2.85,arch:0}));
  arcade(k,-2.8,9.99,-3,R.h,bays,{tint:hex("#d8cbb5"),skirt:TRIM,mat:"plaster"});
  for(const [a,b] of [[-2.8,-2.05],[1.25,1.95],[5.25,5.95],[9.25,10]]){
    R.solids.push([a,-3.17,b,-2.83]);R.tall.push([a,-3.15,b,-2.85]);
  }
  for(const x of [-.4,3.6,7.6])for(const f of [-1,1]){
    const q={tint:TRIM,lm:9,bevel:.004},z=-3+f*.174;
    for(const s of [-1,1]){
      const X=x+s*1.738;
      k.box("lacquer",X,0,z,.176,2.85,.048,q);
      k.box("lacquer",X+s*.064,0,z+f*.03,.027,2.85,.018,q);
    }
    k.box("lacquer",x,2.844,z,3.7,.171,.063,{...q,skip:""});
    k.box("lacquer",x,3.021,z,3.751,.038,.108,{...q,skip:""});
  }
  heat(R);
  k.box("lacquer", 3.6, 0.09, -4.76, 2.2, 0.77, 0.48, { tint: DADO, lm: 12, bevel: 0.004, skip: "tb" }); k.box("lacquer", 3.6, 0, -4.78, 2.12, 0.09, 0.42, { tint: mul(DEEP, 0.7), lm: 5, skip: "tb" }); k.box("butcherBlock", 3.6, 0.86, -4.7, 2.5, 0.05, 0.78, { tint: OAK, lm: 20, bevel: 0.01, skip: "" }); for (let i = 0; i < 4; i++) { const X = 2.5 + (i + 0.5) * 0.55; for (const s of [-1, 1]) k.box("lacquer", X + s * 0.236, 0.105, -4.51, 0.065, 0.74, 0.022, { tint: DADO, lm: 5, bevel: 0.003, skip: "n" }); for (const y of [0.105, 0.775]) k.box("lacquer", X, y, -4.51, 0.407, 0.07, 0.022, { tint: DADO, lm: 5, bevel: 0.003, skip: "nwe" }); } R.solids.push([2.35, -5.1, 4.85, -4.3]);
  papers(k,4.22,.91,-4.62,.22,2,{seed:6,pic:R.pic(.21,.297,application,1900)});
  handCard(R,2.75,.91,-4.5,"Heat and water\nincluded",{w:.15,h:.1,rot:.15});
  spray(k, 4.35, 0.92, -6.84, 0.4); cloth(k, 4.75, 0.92, -6.5, 0.2, hex("#e4ddca"), { stripe: hex("#8aa58f"), s: 0.8 }); bin(R, 7.55, -6.62, 0, "pedal", hex("#c9c6bd")); k.box("wool", 9.25, 0.002, -4.25, 0.62, 0.014, 1.1, { tint: hex("#8a7a60"), lm: 12, bevel: 0.005 });
  R.wall("front", () => { k.box("beadboard", 5.264, 0, 0.24, 2.77, 0.43, 0.48, { tint: LIME, lm: 12, bevel: 0.03, skip: "nb" }); k.box("oak", 5.264, 0.43, 0.25, 2.806, 0.04, 0.52, { tint: OAK, lm: 16, bevel: 0.008, skip: "" }); for (const [i, x] of [4.15, 4.69, 6.26].entries()) soft(k, i === 1 ? "wool" : "weave", x, 0.47, 0.2, 0.42, 0.38, 0.14, { tint: [EUCA, SAND, C.navy][i], lm: 9, e: 0.5, ev: 0.5, seg: 22, rows: 9, at: (p) => [p[0], p[1], p[2] - (p[1] - 0.47) * 0.35] }); }); R.solids.push([3.0, 6.4, 6.43, 7]);
  // The new kitchen.
  door(R,"back",8.6,1.04,2.16,LIME,TRIM);
  R.wall("back",()=>{
    k.at(10.33,0,.012,0,()=>radiator(k,0,0,12,hex("#454139")),1.24);
    k.rect("lacquer",[14.976,.92,.008],[.948,0,0],[0,.94,0],{tint:hex("#c4c5bb"),lm:15});
    hood(k,15.45,1.85,.95,.5,R.h-.004,{tint:LIME,rim:OAK});
    highShelf(R);
    for (const X of [13.2, 14.75, 16.45]) socket(k, X, 1.02); wallCabinets(k, 18.07, 2.1, 2, 0.6, 0.75, { front: EUCA, body: mul(EUCA, 0.7), d: 0.4 }); pipe(k, [[19.55, 0], [19.55, 1.3], [19.2, 1.3]], { tint: hex("#d9a441") }); k.box("brass", 19.55, 0.95, 0.04, 0.03, 0.05, 0.03, { tint: BRASS, lm: 1, skip: "" }); k.box("steel", 19.6, 0.95, 0.06, 0.09, 0.014, 0.008, { tint: hex("#b9372a"), lm: 1, skip: "" });
  });
  cabinets(k, 5, -6.67, 0, [[0.6, "door"], [0.8, "gap"], [0.75, "drawers"], [0.6, "oven"], [0.6, "gap"], [0.65, "drawers"]], { h: 0.92, d: 0.64, front: EUCA, top: C.pine, topMat: "butcherBlock", body: mul(EUCA, 0.7) }); sink(k, 3.98, 0.92, -6.68, 0, 0.62); hob(k, 5.45, 0.92, -6.66, 0); fridge(k, 8.6, -6.52, 0, { w: 0.78, h: 1.92, d: 0.72, tint: [0.8, 0.82, 0.8], mat: "brushed" });
  sinkBay(R,EUCA);machines(R);moveIn(R);
  // A hall closet with brass knobs beside the bath.
  panelDoor(R,"right",5.6,LIME,.92,2.12);
  R.wall("right",()=>{
    for(let i=0;i<5;i++){
      const X=7.33+i*.66;
      k.box("lacquer",X,0,.172,.658,2.3,.344,{tint:TRIM,lm:10,skip:"n",bevel:.004});
      for(const [Y,H] of [[.135,.75],[1.014,1.156]])k.box("lacquer",X,Y,.35,.495,H,.02,{tint:LIME,lm:8,bevel:.008,skip:"n"});
      turned(k,"brass",[X+.26,1,.344],[X+.26,1,.394],[[.012,0],[.012,.52],[.022,.64],[.02,.92],[0,1]],8,{tint:BRASS,lm:3});
    }
    k.box("lacquer",8.65,2.3,.2,3.37,.063,.4,{tint:LIME,lm:11,bevel:.006,skip:""});
    brassSconce(R,4.45,2.1,.85);socket(k,6.45,1.25,"switch");
  });
  R.solids.push([9.55,0,10,3.4]);
  // The rolled rug and the painter’s chair.
  k.at(-2.5, 0, -0.9, P / 2, () => { k.tube("wool", [[-1.25, 0.1, 0], [1.25, 0.1, 0]], 0.1, 18, { tint: hex("#a4583f"), lm: 10 }); for (const s of [-1, 1]) {
      const roll = R.pic(.2,.2,(g,w,h)=>{
        g.fillStyle="#ab6a51";g.fillRect(0,0,w,h);
        for(let i=0;i<17;i++){
          g.strokeStyle=i%2?"#643e2a":"#d6ac7d";g.lineWidth=.014*w;
          g.beginPath();g.arc(w*.5,h*.5,(.025+.028*i)*w,0,2*P);g.stroke();
        }
        g.fillStyle="#352419";g.beginPath();g.arc(w*.5,h*.5,w*.047,0,2*P);g.fill();
      },860,"rolledWoolEnd");
      const pts=Array.from({length:18},(_,i):[number,number]=>[.1*Math.cos(i*P/9),.1*Math.sin(i*P/9)]);
      k.poly("pic",[1.25*s,.1,0],[0,0,-s],[0,1,0],pts,[],{pic:roll,lm:8});
      k.tube("linen", [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i): V3 => [s * 0.7, 0.1 + Math.sin((i / 8) * 2 * P) * 0.104, Math.cos((i / 8) * 2 * P) * 0.104]), 0.006, 5, { tint: SAND, lm: 1 }); for (let i = 0; i < 9; i++) k.tube("linen", [[s * 1.25, 0.04 + (i % 3) * 0.06, -0.07 + i * 0.017], [s * (1.31 + (i % 2) * 0.02), 0.02 + (i % 3) * 0.045, -0.075 + i * 0.019]], 0.004, 4, { tint: SAND, lm: 1, pc: true }); } }); R.solids.push([-2.79, -2.2, -2.35, 0.4]); windsor(k,6,-.75,-P/2-.5,AGED); R.solids.push([5.75, -1.0, 6.25, -0.5]);
  // The old sofa and the table for signing the lease.
  draped(k, 5, 1.85, P - 0.07, 2.2, [0.86, 0.845, 0.81], "dustSheet"); R.solids.push([3.85, 1.3, 6.15, 2.45]); const T = 0.76; k.box("oak", 5, T - 0.03, -1.2, 1.25, 0.03, 0.72, { tint: mul(AGED, 1.6), lm: 18, bevel: 0.004, skip: "" }); for (const s of [-1, 1]) { const X = 5 + s * 0.42; k.box("oak", X, T - 0.09, -1.2, 0.06, 0.06, 0.66, { tint: mul(AGED, 0.95), lm: 5, bevel: 0.003, skip: "" }); for (const a of [-1, 1]) for (const b of [-1, 1]) k.tube("oak", [[X + a * 0.13, 0, -1.2 + b * 0.31], [X + a * 0.02, T - 0.085, -1.2 + b * 0.27]], 0.017, 6, { tint: mul(AGED, 0.95), lm: 4 }); for (const b of [-1, 1]) k.box("oak", X, 0.3, -1.2 + b * 0.293, 0.19, 0.045, 0.018, { tint: mul(AGED, 0.95), lm: 3, skip: "" }); }
  documents(R,T);
  pens(k,5.535,T,-1.444,DEEP,3);
  cup(k,4.499,T,-1.314,EUCA,{fill:hex("#321709"),turn:-.5});
  carton(k, 1, 0, 4.5, 0.1, 0.62, 0.46, 0.46, { pic: R.pic(0.42, 0.156, marker("Kitchen"), 420), mat: "plain", tint: CARD }); carton(k, 1.03, 0.46, 4.47, 0.36, 0.46, 0.32, 0.36, { mat: "plain", tint: CARD, open: true, pic: R.pic(0.313, 0.109, marker("Books"), 420) }); carton(k, 1.62, 0, 4.62, -0.35, 0.42, 0.36, 0.42, { mat: "plain", tint: CARD }); R.solids.push([1.35, 4.35, 1.95, 4.95]);
  painter(R);
  milkPendant(R,1.4,2.62,-.4,1.08,6,R.h-.052);
  for(const x of [3.05,4.15])milkPendant(R,x,2.12,-4.7,.73,5);
  milkPendant(R,8.2,2.4,-1.5,.78,5);
}

function* overhead(R:RoomSet): Generator<void, void> {
  const { k,h }=R;
  yield; const C: RGB = hex("#f1ebdc"), X = 1.4, Z = -0.4; k.lathe("plaster", X, h - 0.052, Z, [[0.0, 0.0], [0.07, 0.0], [0.09, 0.012], [0.1, 0.03], [0.2, 0.026], [0.22, 0.012], [0.25, 0.012], [0.27, 0.03], [0.36, 0.034], [0.38, 0.022], [0.41, 0.022], [0.43, 0.05]].map(([r, y]): [number, number] => [Math.max(0.0005, r), y]), 40, { tint: C, lm: 12, flip: false, noCast: true }); for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * P; soft(k, "plaster", X + Math.cos(a) * 0.155, h - 0.05, Z + Math.sin(a) * 0.155, 0.055, 0.03, 0.055, { tint: C, lm: 4, e: 0.9, seg: 10, rows: 6, noCast: true }); }
  // Crown molding around the living room.
  yield; const M: [number, number][] = [[0.11, 0], [0.11, -0.018], [0.075, -0.035], [0.05, -0.075], [0.018, -0.1], [0.018, -0.12], [0, -0.12]], O: [number, number][] = [[-2.8, -2.84], [-2.8, 6.99], [6.43, 6.99], [6.43, -0.2], [9.99, -0.2], [9.99, -2.84], [-2.8, -2.84]]; for (let i = 0; i + 1 < O.length; i++) k.extrude("plaster", [O[i][0], h, O[i][1]], [O[i + 1][0], h, O[i + 1][1]], M, { tint: C, lm: 6, noCast: true });
}

const rent=notice("Apartment 2B",[
  "Maple Street Apartments","One bedroom   ·   $1,400 a month","Heat and water included",
  "Security deposit of $1,400","New kitchen, no furniture","One free parking space",
  "Bring ID and proof of income","Please see Mr. Patel downstairs"
]);

// The drop cloth lies flat under the ladder, the tins and the radio.
function painter(R:RoomSet) {
  const k=R.k;
  const X=34,Z=24;
  const crease=(u:number,v:number)=>[[.9,.35,.3],[.2,1,.75],[.75,-.6,.12],[1,.1,.62],[-.5,1,.1],[.6,.8,.95]].reduce((s,[a,b,c],i)=>{
    const d=(a*u+b*v-c+.035*Math.sin((b*u-a*v)*9+i))/.028;
    return s+(.55+.45*Math.sin((b*u-a*v)*5+i*2))*Math.exp(-(Math.abs(d)**1.5));
  },0);
  const rows=Array.from({length:Z+1},(_,j)=>Array.from({length:X+1},(_,i):V3=>{
    const u=i/X,v=j/Z,rim=Math.max(0,1-Math.min(u,1-u,v,1-v)/.11);
    const x=.16+u*2.56+rim*.05*Math.sin(v*17+1),z=1.42-v*2.1+rim*.05*Math.sin(u*21)+.09*Math.sin(u*3.4+.4);
    const weight=Math.min(1,Math.max(0,Math.abs(x-1.6)-.58,Math.abs(z-.12)-.63)*7,
      Math.max(0,Math.abs(x-.67)-.34,Math.abs(z-.46)-.42)*7,Math.max(0,Math.abs(x-1.25)-.32,Math.abs(z-.98)-.32)*7,
      Math.max(0,Math.abs(x-2.35)-.24,Math.abs(z-.95)-.18)*7);
    return [x,.005+weight*(.013*Math.min(1,crease(u,v))+rim*(.004+.028*Math.max(0,Math.sin(u*19+v*13))**2)),z];
  }));
  k.grid("dropCloth",rows,{tint:hex("#d6c6ab"),lm:26,noCast:true});
  k.at(0,.005,0,0,()=>{
  ladder(k, 1.62, 0.12, 0.42, { h: 1.95, wood: AGED }); R.solids.push([1.2, -0.45, 2.05, 0.7]); paintTin(k, 0.82, 0.72, hex("#efe9d8"), { open: true, y: 0 }); paintTin(k, 0.52, 0.35, EUCA, { y: 0 }); paintTin(k, 0.8, 0.22, EUCA, { y: 0, s: 0.8 }); R.solids.push([0.4, 0.1, 0.98, 0.9]);
  k.at(1.25, 0, 0.98, 0.7, () => { k.box("oak", 0, 0, 0, 0.3, 0.05, 0.34, { tint: [0.75, 0.75, 0.73], lm: 6, bevel: 0.006 }); k.rect("gloss", [-0.13, 0.0505, 0.15], [0.26, 0, 0], [0, 0, -0.2], { tint: hex("#e9e4d4"), lm: 6, noCast: true }); turned(k,"wool",[-.11,.079,-.03],[.11,.079,-.03],[[0,0],[.028,0],[.028,1],[0,1]],12, { tint: hex("#efeadc"), lm: 5 }); k.tube("steel", [[0.11, 0.08, -0.03], [0.15, 0.08, -0.03], [0.15, 0.1, 0.1], [0, 0.11, 0.12]], 0.004, 5, { tint: [0.7, 0.7, 0.7], lm: 1 }); k.tube("lacquer", [[0, 0.11, 0.12], [0, 0.13, 0.27]], 0.014, 8, { tint: AGED, lm: 2 }); });
    radio(k,2.35,0,.95,-.4,hex("#774d36"));
  });
  // The chest and its mirror are still waiting for a home.
  k.at(-2.52, 0, 5.25, P / 2 - 0.04, () => { cabinets(k, 0, 0, 0, [[0.427, "drawers"], [0.427, "drawers"]], { h: 0.86, d: 0.44, front: hex("#8a5a3a"), mat: "oak", top: hex("#7a4c30"), topMat: "oak", body: hex("#5f3b26") }); turned(k,"weave",[-.502,.91,-.012],[.482,.91,.064],[[0,0],[.05,0],[.05,1],[0,1]],12, { tint: hex("#cdbf9f"), lm: 7 }); k.box("oak", 0.111, 0.86, -0.17, 0.576, 0.84, 0.03, { tint: hex("#7a4c30"), lm: 6, bevel: 0.006, skip: "" }); k.rect("mirror", [-0.127, 0.91, -0.154], [0.476, 0, 0], [0, 0.74, 0], { lm: 2 }); }); handCard(R, -2.36, 0.86, 5.561, "Keep?", { w: 0.16, h: 0.1, rot: P / 2 + 0.2 }); R.solids.push([-2.8, 4.794, -2.26, 5.73]);
  floorLamp(k,2.35,5.05,(p,q)=>R.lamp(p,q),{h:1.55,metal:BRASS,power:5});
  R.solids.push([2.17,4.87,2.53,5.23]);
  framedAtEntry(R);
}

function framedAtEntry(R:RoomSet){
  const k=R.k;
  k.at(-2.8,0,7,P/2,()=>{
    fuseBox(k,.75,1.55,{tint:TRIM});
    framed(k,1.828,2.062,.45,.586,R.pic(.45,.586,rent,1230),AGED,{f:.027});
  });
  k.at(-2.8,0,-1.62,P/2,()=>tools(R));
}

function doorway(R:RoomSet){
  const k=R.k,a=3.72,b=7;
  R.tall.push([-3.2, a, -2.8, b]); R.solids.push([-3.2, a, -2.8, b]);
  // The lintel and the second leaf against the wall.
  for (const X of [-2.785, -3.215]) { for (const z of [1.44, a + 0.06]) k.box("lacquer", X, 0, z, 0.03, 2.62, 0.12, { tint: TRIM, lm: 7, bevel: 0.006, skip: "b" }); k.box("lacquer", X, 2.6, (1.5 + a) / 2, 0.034, 0.14, a - 1.5 + 0.24, { tint: TRIM, lm: 7, bevel: 0.006, skip: "" }); } k.box("oak", -3, 0.0, (1.5 + a) / 2, 0.44, 0.012, a - 1.5, { tint: [0.36, 0.2, 0.11], lm: 9, bevel: 0.004, skip: "b" });
  k.at(-2.705, 0.01, a + 0.12, -P / 2, () => leaf(k, 0.95, 2.1, DEEP, false));
}

// The single bedroom with a wrapped mattress against the wall.
function* bedroom(R: RoomSet): Generator<void, void> {
  const k = R.k, X = 6.43, T = 0.14, Z = -0.2, L = 7 - Z, D = { x: 3.2, y: 0, w: 0.9, h: 2.12 }, q = { tint: hex("#c1c5b7"), lm: 13 }, S: [number, number][] = [[0.016, 0], [0.016, 0.088], [0.006, 0.1], [0, 0.1]], N = 10 - X;
  yield; const foot = (len: number, at?: { x: number; w: number }) => { for (const [a, b] of at ? [[0, at.x - 0.08], [at.x + at.w + 0.08, len]] : [[0, len]]) k.extrude("lacquer", [a, 0, 0], [b, 0, 0], S, { tint: TRIM, lm: 5 }); }, frame = (x: number) => { for (const u of [x - 0.04, x + D.w + 0.04]) k.box("lacquer", u, 0, 0.01, 0.08, D.h + 0.08, 0.02, { tint: TRIM, lm: 7, bevel: 0.005, skip: "nb" }); k.box("lacquer", x + D.w / 2, D.h, 0.012, D.w + 0.16, 0.08, 0.024, { tint: TRIM, lm: 7, bevel: 0.005, skip: "n" }); };
  yield; k.at(X, 0, Z, -P / 2, () => { strip(k, "plaster", L, 0, R.h, [D], q); foot(L, D); frame(D.x); socket(k, D.x + D.w + 0.28, 1.2, "switch"); socket(k, 1.9, 0.35); socket(k, 1.75, 0.35, "data"); socket(k, 5.6, 0.35); });
  yield; k.tube("lacquer", [[X - 0.05, 0.002, Z + 0.1], [X - 0.05, R.h - 0.002, Z + 0.1]], 0.036, 12, { tint: [0.035, 0.035, 0.037], lm: 5 }); for (const y of [0.5, 1.9, 3.2]) k.box("steel", X - 0.045, y, Z + 0.1, 0.092, 0.035, 0.092, { tint: [0.05, 0.05, 0.052], lm: 2, bevel: 0.004, skip: "" });
  yield; k.at(X + T, 0, 7, P / 2, () => { const E = { ...D, x: L - D.x - D.w }; strip(k, "plaster", L, 0, R.h, [E], q); foot(L, E); frame(E.x); socket(k, E.x - 0.3, 1.2, "switch"); });
  yield; k.rect("lacquer", [X, 0, Z + D.x], [T, 0, 0], [0, D.h, 0], { tint: TRIM, lm: 9 }); k.rect("lacquer", [X + T, 0, Z + D.x + D.w], [-T, 0, 0], [0, D.h, 0], { tint: TRIM, lm: 9 }); k.rect("lacquer", [X, D.h, Z + D.x], [T, 0, 0], [0, 0, D.w], { tint: TRIM, lm: 9 }); k.box("oak", X + T / 2, 0, Z + D.x + D.w / 2, T + 0.02, 0.01, D.w, { tint: mul(OAK, 0.8), lm: 8, skip: "b" });
  yield; k.at(X + T + 0.03, 0.01, Z + D.x + D.w - 0.02, -0.12, () => leaf(k, D.w - 0.05, D.h - 0.03, LIME, false));
  // Leave the passage to the bath open.
  yield; R.solids.push([6.578,3.862,7.45,4.016]);
  yield; k.at(X, 0, Z + T, 0, () => { strip(k, "plaster", N, 0, R.h, [], q); foot(N); });
  yield; k.at(10, 0, Z, P, () => { strip(k, "plaster", N, 0, R.h, [], q); foot(N); });
  yield; k.rect("beadboard", [X - 0.006, 0, Z], [0, 0, T], [0, R.h, 0], q);
  yield; for (const b of [[X, Z, X + T, Z + D.x], [X, Z + D.x + D.w, X + T, 7], [X, Z, 10, Z + T]]) { R.solids.push(b); R.tall.push(b); }
  yield; k.at(8.2, 0, 0.16, 0, () => { soft(k, "linen", 0, 0, 0, 1.9, 1.36, 0.2, { tint: hex("#e9e6de"), lm: 13, e: 0.18, ev: 0.3, seg: 34, rows: 12 }); for (const y of [0.35, 1.0]) k.box("lacquer", 0, y, 0, 1.92, 0.03, 0.225, { tint: hex("#7d9aa8"), lm: 3, bevel: 0.004, skip: "" }); }); R.solids.push([7.2, -0.06, 9.2, 0.32]);
  yield; milkPendant(R,8.2,2.5,3,.75,5);
}
