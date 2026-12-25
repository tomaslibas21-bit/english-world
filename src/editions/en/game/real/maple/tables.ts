import { rng, type Kit } from "@/game/real/kit";
import { hex } from "@/game/real/street";
import { PAINT } from "./house";

/** The same turn and four places as town/parts. A bent ash back and a marble top on a cast foot. */
export function cafeTable(k: Kit,x: number,z: number,seed: number) {
  const r=rng(seed), iron=hex(PAINT.black);
  k.at(x,.152,z,r()*1.5,()=>{
    k.lathe("hammered",0,.70,0,[[0,0],[.40,0],[.42,.018],[.41,.035],[0,.036]],18,{tint:[1.95,1.9,1.83],lm:7});
    k.lathe("steel",0,0,0,[[.24,0],[.22,.02],[.065,.05],[.046,.124],[.03,.62],[.1,.7]],10,{tint:iron,lm:3});
    for(let i=0;i<4;i++) k.at(0,0,0,i*Math.PI/2+(r()-.5)*.4,()=>k.at(0,0,.66+r()*.12,Math.PI+(r()-.5)*.3,()=>{
      const c=hex(r()>.44?"#67462f":"#775238");
      k.box("wood",0,.43,0,.4,.035,.4,{tint:c,lm:5,bevel:.01,skip:""});
      for(const s of [-.17,.17]) {
        k.tube("wood",[[s,0,.17],[s,.43,.16]],.018,5,{tint:c,lm:2});
        k.tube("wood",[[s,0,-.18],[s,.45,-.17],[s,.784,-.237]],.018,5,{tint:c,lm:2});
      }
      k.tube("wood",[[-.17,.784,-.237],[-.135,.865,-.255],[0,.89,-.27],[.135,.865,-.255],[.17,.784,-.237]],.018,5,{tint:c,lm:2});
      for(const s of [-1,1]) k.tube("wood",[[s*.048,.46,-.156],[s*.078,.872,-.26]],.012,4,{tint:c,lm:1,fine:true});
    }));
    k.lathe("gloss",0,.736,0,[[.047,0],[.061,.059],[.037,.122],[.042,.14],[0,.14]],8,{tint:hex(PAINT.white),lm:2});
  });
}
