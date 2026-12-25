import type { Kit } from "@/game/real/kit";
import { hex } from "@/game/real/street";
import { PAINT as P, chimney, door, front, gable, sash, wallLamp } from "./house";

// The door faces the tower. The back of the house sits on the low eastern ledge.
export function keeper(k:Kit,x:number,z:number){
  const w=4.96,d=4.22,h=3.12,rise=1.77;
  k.at(x+3.45,1.81,z-2.77,-Math.PI/2,()=>{
    k.box("granite",w/2,-1.69,-d/2,w+.18,1.69,d+.18,{lm:4,tint:[.68,.67,.67],skip:"bt"});
    const finish={paint:P.white,brackets:false,base:.23,lm:5};
    front(k,w,h,[door(2.94,1.04,2.2,P.pine),sash(1.03,.86,.89,1.49)],finish);
    wallLamp(k,3.98,2.18,true);
    k.box("hammered",2.94,-.17,.304,1.33,.17,.61,{lm:3});
    for(const s of [-1,1]) k.at(s>0?w:0,0,s>0?0:-d,s*Math.PI/2,()=>{
      front(k,d,h,[sash(d*.5,.81,1.04,1.56,6)],finish);
      k.box("trim",d/2,h+.19,.03,.69,.66,.096,{tint:hex(P.white),lm:3});
      k.box("louver",d/2,h+.254,.087,.55,.53,.018,{tint:hex("#99a09a"),lm:2});
    });
    k.at(w,0,-d,Math.PI,()=>front(k,w,h,[1.25,3.71].map(t=>sash(t,.91,.89,1.41)),finish));
    const start=k.pieces.length;
    gable(k,w,d,h,rise,{roof:"cedar",paint:P.white,over:.26});
    for(const p of k.pieces.slice(start)) if(p.mat==="cedar") p.o.tint=[1.26,.406,.267];
    chimney(k,1.39,h+1.01,-2.36,1.81,.61);
  });
}
