// Harbor Car Rental still has the old garage's concrete floor, pressed metal ceiling and tool chest.
// The first car stands on the right, with the roof folded for a fine September day.

import type { Spot } from "@/game/real/folk";
import { HARBOR as C, milkPendant, sash } from "../maple/in-parts";
import { hydrangeas } from "../maple/in-garden";
import { harborPainting } from "../maple/in-coast";
import { chair, counterKey, deskPhone, keyBoard, panels, blinds, guides } from "../maple/r-car-rental";
import { imprint, terminal } from "../maple/r2-lettering";
import { parking, returns, route, agreement, coast, rates, terms, drive, card } from "../maple/r-car-rental-art";

import { convertible } from "../maple/r-car-rental-roadster";
import { BRASS, WHITE, cup, glass, drumTable, framed, garrafon, laptop, minisplit, pot, socket, spots, stool } from "@/game/real/rooms/furniture";
import { cardReader, exitSign, extinguisher, handCard, powerStrip, receipts, register } from "@/game/real/rooms/details";
import { cone, guideBox, jack, toolChest, tyres } from "@/game/real/rooms/garage";
import { fern } from "@/game/real/rooms/greens";
import { SANS, SERIF, fit } from "@/game/real/rooms/letters";
import { gooseneck } from "@/game/real/rooms/machines";
import { papers, pens, sheetSign } from "@/game/real/rooms/office";
import { entrance, fan, floor, ceiling, wall } from "@/game/real/rooms/parts";
import { hex, mul, type RGB, type RoomSpec, type V3 } from "@/game/real/rooms/set";
import { soft, turned } from "@/game/real/rooms/shapes";
import { carousel, rack } from "@/game/real/rooms/store";
import { suitcase } from "@/game/real/rooms/travel";

import { onFloor, onTop, roundShade } from "@/game/real/rooms/years";

const OAK=C.oak, GREEN=hex("#1d3c31"), STONE=C.cream, SAND=hex("#dcc8a4"), BRONZE=hex("#27302c"), OLD=hex("#865838"), BEAM=hex("#493428");
const P = Math.PI, at = (who: string, x: number, z: number, rot: number, move: string, wear: Spot["wear"], more: Partial<Spot> = {}): Spot => ({ who, x, z, rot, move, calm: 0.8, t: (x * 7 + z * 3 + 50) % 9, wear, ...more }), look = (x: number, z: number, a: number, b: number) => Math.atan2(a - x, b - z);
const WHEEL: [number, number][] = [[0, 0], [0.017, 0], [0.019, 0.15], [0.019, 0.85], [0.017, 1], [0, 1]], HUB: [number, number][] = [[0, 0], [0.009, 0], [0.009, 1], [0, 1]];
const T: [number, number] = [-3.3, 0.5], SEATS: [number, number][] = [[-4.4, -0.2], [-2.2, -0.2], [-4.4, 1.3], [-2.2, 1.3]];
const people: Spot[] = [
  at("pili", -4.36, -0.18, look(-4.4, -0.2, ...T), "sitTalk", { top: "#d9a04a", bottom: "#efe4d2" }, { seat: 0.425 }), at("chema", -2.24, 1.27, look(-2.2, 1.3, ...T), "sitTalk", { top: "#f0e8d8", bottom: "#4a5a50" }, { seat: 0.425 }), at("ana", 0.85, -1.73, P, "sit", { top: "#c98263", bottom: "#efe4d0" }, { seat: 0.70 }), at("luis", 3.72, -1.5, P / 2 + 0.1, "hip", { top: "#efe6d4", bottom: "#3a4048" }), at("sophie", 3.66, -0.5, P / 2 + 0.25, "talkA", { top: "#7f93a0", bottom: "#efe4d2" }), at("mark", 1.72, 0.95, look(1.72, 0.95, 2.8, 0.3), "wait", { top: "#1f5a4c", bottom: "#d8cbb2" }),
];

export const rental: RoomSpec = {
  id: "car-rental", face: "n", h: 4.2, views: { front: 16, back: 13, left: 14 }, people, day: 8, exposure: 4.34, outside: 1.32, deep: 0.25, polish: 0.61,
  *build(R) {
    const { k } = R, lamp = (p: V3, q:number) => R.lamp(p,q);

    // ---- the shell: a wide window to the yard where the cars wait
    yield; const inn = entrance(R, { frame: OAK, leaf: OAK, h: 2.7, mat: hex("#5f7a68") }), shop = [{ x: 0.5, y: 0.5, w: 4.1, h: 2.75 }, { x: 9.4, y: 0.5, w: 4.1, h: 2.75 }], yard = { x: 9.75, y: 0.75, w: 3.7, h: 2.55 }, side = { x: 0.95, y: 0.75, w: 1.9, h: 2.75 };
    yield; const L = { mat:"paintedBrick",tint:hex("#dbd8cb"),dado:{h:1.30,mat:"beadboard",tint:GREEN,rail:mul(GREEN,.78)},skirt:{h:.125,tint:mul(GREEN,.68)} };
    yield; wall(R, "back", [yard], L); yield; wall(R, "left", [side], L); yield; wall(R, "right", [], L); yield; wall(R, "front", [inn, ...shop], L);
    yield; for(const q of shop)sash(R,"front",q,{pairs:3,lights:2,sill:.12});
    yield; sash(R,"back",yard,{pairs:2,lights:2,sill:.14});
    yield; sash(R,"left",side,{pairs:2,sill:.16});
    yield; floor(R,"harborSlab",{tint:hex("#a39f96")});
    yield; years();
    yield; ceiling(R,{mat:"pressedTin",tint:hex("#ad8865"),lm:11,beams:{gap:1.40,w:.177,h:.195,tint:BEAM}});
    yield; R.wall("back",()=>blinds(k,yard.x+yard.w/2,yard.y+yard.h+.042,yard.w-.04,yard.h,.665));
    yield; for(const q of shop)R.wall("front",()=>blinds(k,q.x+q.w/2,q.y+q.h+.042,q.w-.04,q.h,.789));
    // The gilded sign, lit by three small gooseneck lamps.
    yield; R.wall("back", () => {
      keyBoard(R);
      k.box("lacquer",7,2.42,.04,4.9,.92,.08,{tint:GREEN,lm:11,bevel:.013,skip:"n"});
      const sign=R.pic(4.84,.86,(g,w,h)=>{
        g.fillStyle="#183a2e";g.fillRect(0,0,w,h);
        g.strokeStyle="#dcc087";g.lineWidth=h*.018;g.strokeRect(h*.048,h*.049,w-h*.096,h*.902);
        g.textAlign="center";g.textBaseline="middle";
        g.fillStyle="#0f211d";fit(g,"Harbor Car Rental",w*.502,h*.556,w*.854,h*.62,SERIF,"700");
        g.fillStyle="#f5deb1";fit(g,"Harbor Car Rental",w*.5,h*.54,w*.854,h*.62,SERIF,"700");
      },420);
      k.rect("pic",[4.58,2.45,.081],[4.84,0,0],[0,.86,0],{pic:sign,noCast:true,lm:14});
      for (const x of [5.2, 7, 8.8]) { gooseneck(k, x, 3.635, BRONZE, { out: 0.55 }); R.lamp([x, 3.46, 0.55], 4.5, [1, 0.82, 0.6]); }
      R.lamp([2.75,3.3,.6],5);
      extinguisher(R,9.43);
    });

    // ---- the counter
    yield; { const cz = -2.8, W = 5, D = 1, top = 1.05, F = cz + D / 2; k.box("oak", 0, top - 0.065, cz, W + 0.04, 0.065, D + 0.04, { tint: hex("#826047"), lm: 22, bevel: 0.01, skip: "" }); k.box("oak", 0, 0.09, cz, W - 0.16, top - 0.155, D - 0.16, { tint: mul(OLD, 0.7), lm: 7, skip: "tb" }); k.box("rubber", 0, 0, cz, W - 0.2, 0.09, D - 0.2, { tint: [0.03, 0.03, 0.03], lm: 4, skip: "tb" });
      panels(k,F);

      laptop(k,1.2,top,-2.95,P,{});
      register(R,1.95,top,-2.88,P,{tint:BRONZE,lines:["Rental agreement","3 × Compact|135.00","Total|135.00"]});
      terminal(R,"$135.00",()=>cardReader(k,1.60,top,-2.5,.15)); receipts(R,2.28,top,-2.7,P-.2,{tint:BRONZE});
      deskPhone(k,.62,top,-3.05,P+.2); powerStrip(k,-.2,-3.45,0,[[.3,.2]]);
      for(let i=0;i<3;i++) {
        guideBox(R,-1.69+i*.171,top,-3.098-(i%2)*.03,.15*(i-1));
        imprint(k.pieces[k.pieces.length-1],R.pic(.12,.07,route(i),1840),true);
      }
      handCard(R,-1.348,top,-2.496,"Driver’s license\n& credit card",{w:.24,h:.124,rot:-.075});
      pens(k,-.88,top,-2.82,C.walnut,3);
      counterKey(R,-.546,top,-2.56);
      for(const [x,z,t,license] of [[-.315,-2.641,-.155,true],[-.317,-2.51,.19,false]] as [number,number,number,boolean][])k.at(x,top,z,t,()=>{
        k.box("lacquer",0,0,0,.099,.0018,.062,{tint:license?STONE:C.navy,lm:3});
        k.rect("pic",[-.0495,.0022,.031],[.099,0,0],[0,0,-.062],{pic:R.pic(.099,.062,card(license),2400),noCast:true,lm:5});
      });
      const chart=R.pic(.32,.357,rates,1600,"rates"), rules=R.pic(.22,.287,terms,1510,"terms");
      k.at(-.531,top,-2.943,-.09,()=>{
        k.box("oak",0,0,0,.341,.021,.081,{tint:C.walnut,lm:6,bevel:.004});
        k.box("lacquer",0,.021,0,.334,.371,.014,{tint:GREEN,lm:9,skip:"b"});
        for(const s of [-1,1])k.rect("pic",[-.16*s,.028,.0079*s],[.32*s,0,0],[0,.357,0],{pic:chart,lm:9,noCast:true});
      });
      const contract=R.pic(.216,.289,agreement,1650,"agreement");
      for(const [x,z,turn,pic] of [[-.048,-2.578,.041,contract],[.315,-2.618,-.083,rules]] as [number,number,number,typeof chart][]){
        k.at(x,top,z,turn,()=>{
          k.box("leather",0,0,0,.245,.012,.329,{tint:GREEN,lm:8,bevel:.004});
          papers(k,0,.012,0,0,2,{w:.216,h:.289,pic,seed:3});
        });
      }
      k.tube("lacquer",[[.112,top+.005,-2.473],[.157,top+.005,-2.62]],.005,8,{tint:C.navy,lm:3});
      k.tube("brass",[[.112,top+.005,-2.473],[.109,top+.005,-2.462]],t=>.005-.0045*t,7,{tint:BRASS,lm:1});
      // A call bell, with a plunger and a dark lip under the dome.
      k.lathe("rubber",.63,top,-2.533,[[.052,0],[.054,.004],[.053,.009],[.045,.012],[0,.012]],18,{tint:C.iron,lm:5});
      k.lathe("brass",.63,top+.012,-2.533,[[.043,0],[.046,.003],[.042,.02],[.036,.03],[.023,.038],[.008,.041],[.006,.054],[.013,.055],[.013,.06],[0,.061]],18,{tint:BRASS,lm:6});
      for(const x of [-.85,.85]) stool(k,x,-1.75,.7,OAK,{r:.197});
      for(const x of [-2.10,2.1]) milkPendant(R,x,2.355,-2.75,1.415,9,4.005);
    }
    // The coffee table, four straight-backed oak chairs and a folded road map.
    yield; for(const [x,z] of SEATS) chair(k,x,z,look(x,z,...T));
    yield; drumTable(k,T[0],T[1],.44,.42,{mat:"oak",tint:OLD,foot:"oak"});
    yield; hydrangeas(k,-3.43,.42,.611,.875,14,hex("#af7259"));
    yield; cup(k,-3.60,.42,.339,STONE,{fill:[.05,.022,.01],turn:1});
    yield; cup(k,-3.039,.42,.705,C.putty,{fill:[.62,.38,.2],turn:3});
    yield; glass(k,-3.21,.42,.793,.032,.12,[.73,.8,.83]);
    yield; k.at(-3.209,.42,.352,.225,()=>{
      k.box("paper",0,0,0,.408,.004,.279,{tint:WHITE,lm:8});
      k.rect("pic",[-.202,.0046,.135],[.404,0,0],[0,0,-.27],{pic:R.pic(.404,.27,coast,1030),lm:12,noCast:true});
    });

    yield; toyCar(-1.891,1.05,-2.49,.44);
    /** The first car of the house, as a toy: its paint knocked off at the corners. */
    yield; function toyCar(x: number, y: number, z: number, rot: number) { const c = hex("#792e29"); roundShade(k, x, y + 0.0004, z, 0.085, 0.75); k.at(x, y, z, rot, () => { soft(k, "gloss", 0, 0.014, 0, 0.21, 0.052, 0.09, { tint: c, lm: 6, e: 0.6, ev: 0.5, seg: 26, rows: 8 }); soft(k, "gloss", -0.012, 0.055, 0, 0.112, 0.046, 0.078, { tint: c, lm: 5, e: 0.55, ev: 0.6, seg: 24, rows: 7 }); for (const s of [-1, 1]) { k.box("gloss", -0.012, 0.067, s * 0.0372, 0.072, 0.02, 0.003, { tint: [0.03, 0.04, 0.045], lm: 1, bevel: 0.001 }); for (const q of [-0.066, 0.064]) { turned(k, "rubber", [q, 0.019, s * 0.034], [q, 0.019, s * 0.046], WHEEL, 16, { tint: [0.03, 0.03, 0.03], lm: 1 }); turned(k, "steel", [q, 0.019, s * 0.044], [q, 0.019, s * 0.0475], HUB, 12, { tint: [0.75, 0.75, 0.74], lm: 1 }); } soft(k, "glow", 0.103, 0.034, s * 0.027, 0.006, 0.012, 0.012, { tint: [0.7, 0.66, 0.5], lm: 1, e: 1, seg: 8, rows: 5, noCast: true }); } k.box("steel", 0.106, 0.018, 0, 0.005, 0.009, 0.08, { tint: [0.7, 0.7, 0.7], lm: 1, bevel: 0.002 }); }); }
    // Marks where the stools have been pushed back.
    yield; function years() {
      for(const x of [-.85,.85])onFloor(k,"scuffs",x,-1.61,1.05,.68,x,.43);
      onFloor(k,"path",0,2.6,4.35,1.6,P/2,.67); onFloor(k,"path",0,-1.51,4.5,1.07,0,.68);

      onTop(k, "hands", -0.4, 1.0503, -2.55, 3.6, 0.42, 0, 0.8); onTop(k, "ring", 1.2, 1.0504, -2.5, 0.3, 0.3, 2, 0.8);
    }
    // The old convertible stands on the same patch of floor as before.
    yield; { const X=5.3,Z=-.72,W=2.1,D=4;

      k.box("steel", X + 0.05, 0, Z - 0.95, 0.62, 0.03, 0.44, { tint: [0.3, 0.31, 0.32], lm: 4, bevel: 0.006, skip: "" }); cone(k, X - 1.42, Z + 2.0, 0.46); cone(k, X - 1.42, Z - 1.98, 0.46); R.solids.push([X - 1.58, Z + 1.85, X - 1.26, Z + 2.15], [X - 1.58, Z - 2.13, X - 1.26, Z - 1.83]); convertible(R, X, 0, Z, 0.06, { paint: hex("#692e26"), plate: "MH  01" }); R.solids.push([X - W / 2, Z - D / 2, X + W / 2, Z + D / 2]); }
    yield; R.wall("right",()=>{ spots(k, 1.2, 8.8, 3.92, 1.5, -1, 7, lamp, { power: 11, up: 0.28 }); minisplit(k,9.1,3.25);
      for(const x of [6.64,8.094])framed(k,x,2.214,1.105,1.354,R.pic(1.105,1.354,drive(x<7),440),C.walnut,{f:.032,mount:.048});
    });
    // ---- leaflets, brochures, seats for children, water
    yield; carousel(k, 2.8, 0.3, { wood: OLD, boards: [[0.36, 0.42], [0.72, 0.37], [1.06, 0.31]] }, (j, y, r) => { const n = Math.round(r * 15), q = r - 0.045; for (let i = 0; i < n; i++) { const a = (i / n) * P * 2; k.at(Math.cos(a) * q, y, Math.sin(a) * q, P / 2 - a, () => { k.box("oak",0,0,-.004,.111,.011,.049,{tint:OAK,lm:3});
          k.box("oak",0,.011,.014,.111,.019,.009,{tint:OAK,lm:3});
          k.box("oak",0,.011,-.0215,.102,.054,.012,{tint:OLD,lm:3});
          guides(k,0,.011,0,.1,.21,.034,leaflet((i+j*2)%5));
        });
      }
    });
    yield; soft(k, "brass", 2.8, 1.55, 0.3, 0.05, 0.05, 0.05, { tint: BRASS, lm: 2, e: 1, seg: 10, rows: 6 });
    yield; function leaflet(i:number) {
      const t=["Penobscot Bay","Cape Cod","Portland","Maple Harbor","New England"][i];
      const picture=i===4?coast:harborPainting("",[15,9,3,11][i]);
      return R.pic(.1,.21,(g,w,h)=>{
        g.fillStyle="#ece0c8";g.fillRect(0,0,w,h);
        g.save();g.translate(w*.055,h*.18);g.beginPath();g.rect(0,0,w*.89,h*.59);g.clip();
        picture(g,w*.89,h*.59);g.restore();
        g.fillStyle=["#264555","#964633","#375340","#67503b","#214839"][i];
        g.fillRect(0,h*.031,w,h*.139);g.fillRect(0,h*.885,w,h*.115);
        g.textAlign="center";g.textBaseline="middle";fit(g,"Coastal drives",w*.5,h*.822,w*.84,h*.063,SERIF,"700");
        g.fillStyle="#fff6e3";fit(g,t,w*.5,h*.105,w*.9,h*.082,SERIF,"700");
        fit(g,"VISITOR GUIDE",w*.5,h*.945,w*.84,h*.05,SANS,"700");
      },930,"guide"+i);
    }
    yield; rack(k, 2.6, 4.3, P, 0.72, 1.32, 0.32, 3, { wood: GREEN, mat: "lacquer" }, (j, y, z, x0, x1) => { for (let i = 0; i < 4; i++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / 4; guides(k,x,y,z+.012,.14,.29,.062,leaflet((i*2+j)%5)); } });
    yield; { const X = 4.35, Z = 4.52; k.box("oak", X, 0.36, Z, 1.7, 0.05, 0.5, { tint: OAK, lm: 14, bevel: 0.008, skip: "" }); for (const s of [-1, 1]) k.box("oak", X + s * 0.72, 0, Z, 0.05, 0.36, 0.44, { tint: mul(OAK, 0.86), lm: 6, bevel: 0.006 }); R.solids.push([X - 0.86, Z - 0.28, X + 0.86, 5]); childSeat(X - 0.42, 0.41, Z + 0.02, P + 0.2, GREEN); childSeat(X + 0.4, 0.41, Z + 0.02, P - 0.25, C.madder); }
    yield; function childSeat(x: number, y: number, z: number, rot: number, tint: RGB) { k.at(x, y, z, rot, () => { soft(k, "lacquer", 0, 0, 0.0, 0.42, 0.13, 0.42, { tint: [0.06, 0.06, 0.065], lm: 7, e: 0.4, seg: 24, rows: 6 }); soft(k, "weave", 0, 0.1, 0.06, 0.33, 0.1, 0.34, { tint, lm: 10, e: 0.35, seg: 22, rows: 7 }); soft(k, "lacquer", 0, 0.08, -0.17, 0.4, 0.62, 0.13, { tint: [0.06, 0.06, 0.065], lm: 7, e: 0.4, ev: 0.35, seg: 24, rows: 8 }); soft(k, "weave", 0, 0.16, -0.1, 0.3, 0.36, 0.1, { tint, lm: 9, e: 0.35, seg: 22, rows: 7 }); soft(k, "weave", 0, 0.52, -0.1, 0.27, 0.17, 0.1, { tint: mul(tint, 0.8), lm: 8, e: 0.45, seg: 20, rows: 6 }); for (const s of [-1, 1]) { soft(k, "weave", s * 0.185, 0.14, 0.03, 0.075, 0.15, 0.32, { tint: mul(tint, 0.85), lm: 8, e: 0.5, seg: 18, rows: 6 }); soft(k, "weave", s * 0.165, 0.46, -0.05, 0.075, 0.22, 0.19, { tint: mul(tint, 0.85), lm: 8, e: 0.5, seg: 18, rows: 6 }); k.tube("linen", [[s * 0.06, 0.5, -0.048], [s * 0.05, 0.36, -0.042], [s * 0.018, 0.24, 0.03]], 0.011, 6, { tint: [0.05, 0.05, 0.05], lm: 3 }); } k.box("lacquer", 0, 0.2, 0.05, 0.05, 0.05, 0.02, { tint: hex("#a8322a"), lm: 2, bevel: 0.006, skip: "" }); }); }
    yield; garrafon(k,-6.2,-4.2,.15,{stand:OLD,clear:true});
    // The map faces the bay. The signs lead to the lot and back.
    yield; R.wall("left",()=>{
      framed(k,8.05,2.448,3.066,2.054,R.pic(3.066,2.054,coast,456),C.walnut,{f:.041,mount:.014});
      framed(k,5.34,2.127,1.053,1.175,R.pic(1.053,1.175,parking,568),OLD,{f:.028});
      framed(k,4.02,2.127,.906,1.182,R.pic(.906,1.182,returns,517),OLD,{f:.028});
      socket(k,7.1,.35); spots(k,3.9,9.3,3.92,1.25,-1,5,lamp,{power:9,up:.28});
    });
    yield; for(const [x,z] of [[5.8,3.6],[-6.45,4.4],[-2.9,-4.2]]){
      pot(k,x,z,.275,.48,z<0?C.sage:hex("#c3b9a2"),{mat:"gloss"}); fern(k,x,.426,z,.518,Math.abs(Math.floor(z*4)));
    }
    yield; R.solids.push([-6.75,4.1,-6.15,4.7]);
    yield; milkPendant(R,-3.3,2.3,.5,1.48,15); yield; milkPendant(R,.2,2.775,1.9,1.61,12);
    yield; suitcase(k, -1.5, 0, 1.75, 0.5, { tint: hex("#385970"), pull: 0.35 }); yield; suitcase(k, -1.32, 0, 1.32, 0.25, { tint: SAND, w: 0.36, h: 0.5 }); R.solids.push([-1.75, 1.15, -1.1, 1.95]);
    // The corner still used for repairs.
    yield; toolChest(k, -5.0, -4.7, 0); yield; jack(k, -6.45, -2.55, P / 2 + 0.25); yield; tyres(k, -6.55, -1.55, 4); yield; tyres(k, -6.5, -3.3, 2); R.solids.push([-5.4, -4.95, -4.6, -4.45], [-6.9, -1.9, -6.2, -1.2], [-6.95, -3.65, -6.15, -2.2]); yield; cup(k,-4.86,.866,-4.7,C.putty,{saucer:false,s:1.28,turn:.3,fill:[.042,.022,.01]}); yield; soft(k, "weave", -5.12, 0.866, -4.66, 0.24, 0.035, 0.18, { tint: hex("#a8432e"), lm: 6, e: 0.8, seg: 18, rows: 5, at: (p, u) => [p[0], p[1]+.01*Math.sin(u*25)*Math.min(1,Math.max(0,(p[1]-.866)*40)), p[2]] });
    yield; R.wall("front",()=>{
      exitSign(R,7,3.02,{w:.42});
      sheetSign(R,7,3.422,2.48,.278,"←  Rental lot outside","#1c372f","#fff0d6",{rim:BRASS,px:410,size:.72});
    });
    yield; fan(R, 0, -0.4, { blades: BEAM, drop: 0.7 });
  },
};
