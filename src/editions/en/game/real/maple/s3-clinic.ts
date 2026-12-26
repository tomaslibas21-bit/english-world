import type { Kit } from "@/game/real/kit";
import { hex } from "@/game/real/street";
import { CEM, ZINC, bike, meter, paper } from "@/game/real/town/lived";
import { bench, board, cooler, pipe } from "@/game/real/town/parts";
import type { Lot } from "@/game/real/town/plan";
import { PAINT as P, door, front, gable, sash, wallLamp } from "./house";
import { creeper } from "./s3-creeper";
import { panes } from "./s3-glass";

export function clinic(k:Kit,b:Lot) {
  const {w,d,h,door:x}=b,wall={paint:b.wall,base:.52,brackets:false}, WHITE=hex(P.white);
  const signs={text:b.name!,fg:P.pine,bg:P.white,edge:P.green,art:"cross" as const,font:"serif" as const};
  const up=(u:number)=>sash(u,4.035,1.22,1.734,6);
  front(k,w,h,[panes(x,0,2,2.7,2,1,P.green,true,"clinic"),
    ...[2.2,8.8].map(u=>panes(u,.8,2.4,1.7,2,1,P.white,true)),...[2.2,x,8.8].map(up)],wall);
  board(k,x,2.933,5.963,.675,signs,.07);
  for(const t of [3.978,7.022]) wallLamp(k,t,2.64,true);
  pipe(k,.264,h-.32,WHITE);
  k.box("trim",3.926,1.347,.022,.549,.58,.046,{tint:hex(P.green),lm:3,skip:"n"});
  for(const [i,text] of ["Mon–Fri","8 a.m.–5 p.m.","Sat 9 a.m.–noon"].entries()){
    const bg=i?P.white:P.green;
    paper(k,3.926,1.728-i*.176,.503,.171,{text,bg,fg:i?P.ink:P.white,edge:bg},.051);
  }
  // The handrails, slope and waiting bench are the ones in the walk map.
  k.grid("concrete", [[[4.2, 0.005, 1.95], [6.8, 0.005, 1.95]], [[4.2, 0.06, 0.02], [6.8, 0.06, 0.02]]], { tint: CEM, lm: 7 }); k.poly("concrete", [6.8, 0, 0], [0, 0, 1], [0, 1, 0], [[0, 0], [1.95, 0], [0, 0.06]], [], { tint: CEM, lm: 2, flip: true }); k.poly("concrete", [4.2, 0, 0], [0, 0, 1], [0, 1, 0], [[0, 0], [1.95, 0], [0, 0.06]], [], { tint: CEM, lm: 2 }); for (const x of [4.12, 6.88]) { k.tube("chrome", [[x, 0, 1.9], [x, 0.9, 1.9], [x, 0.95, 1.8], [x, 0.98, 0.3], [x, 0.98, 0]], 0.021, 7, { tint: ZINC, lm: 2 }); k.tube("chrome", [[x, 0.52, 1.9], [x, 0.56, 0.35]], 0.014, 6, { tint: ZINC, lm: 1 }); k.tube("chrome", [[x, 0, 0.35], [x, 0.98, 0.35]], 0.018, 6, { tint: ZINC, lm: 1 }); } bench(k, 2.2, 0.55, 0, 0, hex(P.green));
  for(const s of [-1,1]) k.at(s>0?w:0,0,s>0?0:-d,s*Math.PI/2,()=>{
    const bays=[2.17,6.5,10.83],start=k.pieces.length;
    front(k,d,h,[...bays.map(u=>sash(u,1.106,1.384,1.61,6)),...bays.map(up)],wall);
    pipe(k,12.704,h-.32,WHITE);
    if(s<0) {
      const siding=k.pieces.slice(start).find(q=>q.mat==="clapboard")!;
      creeper(k,siding,wall.base);
      board(k,8.638,1.967,2.452,.71,{...signs,text:"Harbor",sub:"Family Clinic"},.07);
      cooler(k,8.638,3.161);
      bike(k,8.7,.36,0,hex(P.wine),{basket:true,lean:.12});
    } else {
      meter(k,.6,h-.34);
      // Oxygen bottles on the service side.
      k.at(4.4, 0, 0.45, 0, () => { for (const x of [-0.6, 0.6]) for (const z of [-0.25, 0.25]) k.tube("steel", [[x, 0, z], [x, 1.7, z]], 0.018, 5, { tint: WHITE, lm: 1 }); for (const y of [0.1, 1.68]) k.box("steel", 0, y, 0, 1.24, 0.03, 0.54, { tint: WHITE, lm: 1, skip: "" }); for (let i = 0; i < 4; i++) k.lathe("gloss", -0.42 + i * 0.28, 0.13, 0, [[0.11, 0], [0.11, 1.1], [0.08, 1.22], [0.03, 1.27], [0.03, 1.36]], 12, { tint: i % 2 ? hex("#1c7a55") : [0.75, 0.76, 0.75], lm: 3 }); });
    }
  });
  k.at(w,0,-d,Math.PI,()=>{
    front(k,w,h,[door(2,1.2,2.3,P.green),sash(5.5,1.21),sash(9,1.21),...[2,5.5,9].map(up)],wall);
    wallLamp(k,2.97,2.3,true);
    cooler(k,5.5,3.14);
  });
  gable(k,w,d,h,2.08,wall);
}
