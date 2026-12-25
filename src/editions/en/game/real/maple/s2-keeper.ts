import { beachGrass } from "./s2-dunes";
import type { Kit } from "@/game/real/kit";
import { hex } from "@/game/real/street";
import { PAINT as P, chimney, door, front, gable, sash, wallLamp } from "./house";

// The door faces the tower. The back of the house sits on the low eastern ledge.
export function keeper(k:Kit,x:number,z:number){
  // The ledge drops away quickly on the east side.
  for(const [i,[a,b,h]] of [[-2.74,2.4,1.79],[-2.36,2.7,1.85],[-2.05,2.95,1.84],[-3.78,1.76,.923],
    [2.74,2.1,1.88],[2.538,2.612,1.54],[3.92,2.58,1.182],
    [4.27,2.49,1.27],[5.01,2.43,1.245],[6.79,2.38,.677]].entries()) {
    beachGrass(k,x+a,h,z+b,.698,i+61);
  }
  const w=4.96,d=4.22,h=3.12,rise=1.77;
  k.at(x+3.45,2.024,z-2.77,-Math.PI/2,()=>{
    k.box("granite",w/2,-2.35,-d/2,w+.18,2.204,d+.18,{lm:4,tint:[.75,.74,.72],skip:"bt"});
    k.box("hammered",w/2,-.146,-d/2,w+.252,.146,d+.252,{lm:4,skip:""});
    const finish={paint:P.white,brackets:false,base:.23,lm:5};
    front(k,w,h,[door(2.94,1.04,2.2,P.pine),sash(1.03,.86,.89,1.49)],finish);
    wallLamp(k,3.98,2.18,true);
    k.box("hammered",2.94,-.383,.231,1.317,.282,.347,{lm:3});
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
