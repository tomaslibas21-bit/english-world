import { station } from "./s9-island";
import { beachGrass } from "./s2-dunes";
import type { Kit } from "@/game/real/kit";
import { hex } from "@/game/real/street";
import { PAINT as P, chimney, door, front, gable, sash, wallLamp } from "./house";

// The door looks south to the way from the jetty, as in the game: the middle of the house at x, z, the ground at y.
export function keeper(k:Kit,x:number,z:number,y:number){
  for(const [i,[a,b]] of [[-2.72,2.36],[-1.5,2.5],[2.62,2.3],[2.9,.6],[2.86,-1.5],[-2.9,-1.2],[-2.86,-2.2],[1.2,-2.62],[-.4,-2.7]].entries()) {
    // The clump under the front window reaches the keeper's shins.
    // Keep its light-map slots but omit the non-shadowing blades there.
    k.with({gone:a===-1.5 && b===2.5},()=>beachGrass(k,x+a,y-.01,z+b,.62,i+61));
  }
  const w=4.96,d=4.22,h=3.12,rise=1.77,f=.3;
  const first=k.pieces.length;
  k.at(x-w/2,y+f,z+1.98,0,()=>{
    k.box("granite",w/2,-f-.25,-d/2,w+.18,f+.105,d+.18,{lm:4,tint:[.75,.74,.72],skip:"bt"});
    k.box("hammered",w/2,-.146,-d/2,w+.252,.146,d+.252,{lm:4,skip:""});
    const finish={paint:P.white,brackets:false,base:.23,lm:5};
    front(k,w,h,[door(2.94,1.04,2.2,P.pine),sash(1.03,.86,.89,1.49)],finish);
    wallLamp(k,3.98,2.18,true);
    k.box("hammered",2.94,-f-.05,.27,1.42,.2,.62,{lm:3,bevel:.012}); k.box("hammered",2.94,-f+.13,.2,1.317,.17,.36,{lm:3,bevel:.012});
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
  station(k,k.pieces.slice(first),x,y,z+1.98,w,d);
}
