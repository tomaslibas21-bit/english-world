import type { Kit } from "@/game/real/kit";
import { COLORS as C, hex } from "@/game/real/street";
import { planter } from "@/game/real/town/buildings";
import { bike, chiller, meter, ZINC } from "@/game/real/town/lived";
import type { Lot } from "@/game/real/town/plan";
import { PAINT as P, type Finish, front, gable, sign, wallLamp } from "./house";
import { panes } from "./s3-glass";

// An old storehouse. The stone heads carry the brick above the steel windows.
export function sproutly(k:Kit,b:Lot) {
  const W=b.d,D=b.w,H=4.9,wall:Finish={mat:"redbrick",base:.39,corners:false,eaves:false};
  const head=(x:number,y:number,w:number)=>k.box("hammered",x,y,.039,w,.191,.117,{lm:5,skip:"n"});
  const bay=(x:number)=>panes(x,1.005,2.77,2.835,4,4,P.ink);
  front(k,W,H,[panes(b.door,0,3,3.2,2,1,P.ink,true,"sproutly",.23),
    ...[2.6,11.4].map(x=>panes(x,.7,2.7,2.3,4,3,P.ink,true,false,.23))],wall);
  head(7,3.257,3.57);
  for(const x of [2.6,11.4]) {
    head(x,3.05,3.15);
    wallLamp(k,x,3.88);
  }
  // One box over the bike rack. The picnic side has the barrel of red mums.
  planter(k,2.6,.388,2.63,.196);
  for(const x of [4.784,9.216]) wallLamp(k,x,2.77,true);
  sign(k,7,3.669,4.97,1.008,b.name!,P.green,P.white);
  k.at(0,0,-D,-Math.PI/2,()=>gable(k,D,W,H,2.47,{mat:"redbrick",over:.236}));
  // A louvred opening in the gable.
  k.box("trim",7,5.372,.038,1.31,.918,.082,{tint:hex(P.ink),lm:4,skip:"n"});
  for(let i=0;i<8;i++) k.box("steel",7,5.419+i*.106,.095,1.174,.062,.047,{tint:ZINC,lm:3,skip:"n"});
  head(7,6.29,1.518);
  for(const s of [-1,1]) k.at(s>0?W:0,0,s>0?0:-D,s*Math.PI/2,()=>{
    const bays=[2,6,10,14,18];
    front(k,D,H,bays.map(bay),wall);
    for(const x of bays) head(x,3.89,3.089);
    k.box("redbrick",D/2,H-.233,.063,D,.19,.127,{lm:4,skip:"n"});
    for(const x of [4,8,12,16]) k.box("redbrick",x,0,.097,.482,H-.233,.196,{lm:5,skip:"nbt"});
    if(s<0) {
      meter(k,19.69,H-.31);
      for(const x of [8,9.6]) chiller(k,x,0,.9);
    }
  });
  k.at(W,0,-D,Math.PI,()=>{
    front(k,W,H,[2.6,7,11.4].map(bay),wall);
    for(const x of [2.6,7,11.4]) head(x,3.89,3.089);
  });
  // a rack with bicycles, a long table outside, pipes and machines along the sides
  k.at(1.2, 0, 3.0, 0.1, () => { k.tube("steel", [[-1.2, 0, 0], [-1.2, 0.72, 0], [1.2, 0.72, 0], [1.2, 0, 0]], 0.024, 7, { tint: ZINC, lm: 3 }); }); bike(k, 1.0, 3.38, 0.13, hex("#2f7a4a"), { lean: 0.05 }); bike(k, 1.4, 2.58, 3.24, hex("#e8902a"), { lean: 0.04, basket: true }); for (const x of [0.35, 13.65]) { k.tube("steel", [[x, 0.045, 0.193], [x, 0.14, 0.06], [x, 4.9, 0.06]], 0.045, 7, { tint: hex("#7d868a"), lm: 2 }); }
  k.at(11.6, 0, 3.2, 0.08, () => { k.box("wood", 0, 0.71, 0, 2.2, 0.05, 0.8, { tint: C.wood, lm: 7, bevel: 0.01, skip: "" }); for (const s of [-1, 1]) { k.box("wood", 0, 0.43, s * 0.68, 2.2, 0.045, 0.28, { tint: C.wood, lm: 5, bevel: 0.01, skip: "" }); for (const x of [-0.8, 0.8]) k.tube("wood", [[x, 0.71, s * 0.12], [x, 0, s * 0.74]], 0.035, 6, { tint: C.darkwood, lm: 2 }); } for (const x of [-0.8, 0.8]) k.box("wood", x, 0.36, 0, 0.05, 0.08, 1.5, { tint: C.darkwood, lm: 2, skip: "" }); k.box("gloss", 0.5, 0.76, 0.1, 0.33, 0.018, 0.23, { tint: [0.6, 0.61, 0.62], lm: 2, fine: true }); k.lathe("gloss", -0.4, 0.76, -0.15, [[0.03, 0], [0.04, 0.09], [0.036, 0.09], [0, 0.07]], 10, { tint: hex("#2f7a4a"), lm: 1, fine: true }); });
}
