import type { Kit, RGB, V3 } from "@/game/real/kit";
import { hex } from "@/game/real/street";

/** The first half metre of a window has real depth. The glass behind it draws the room and reflects the street. */
export function display(k: Kit, w: number, bays: number, name: string) {
  const brass=hex("#bc8b49"), c=hex("#473023"), width=w/bays;
  const diner = name.includes("Lucia"), drugs = name.includes("Pharmacy");
  for (const s of [-1,1]) {
    k.rect("wood",[s*w/2,0,-.52],[0,0,.45],[0,2.44,0],{flip:s<0,tint:c,lm:3});
    k.rect("wood",[-w/2,s>0?2.44:0,-.07],[w,0,0],[0,0,-.45],{flip:s>0,tint:c,lm:3});
  }
  for (let i=0;i<bays;i++) {
    const x=(i+.5)*width-w/2;
    if(i%2===0) {
      k.tube("lampBrass",[[x,1.58,-.32],[x,2.44,-.32]],.009,4,{tint:brass,lm:1});
      k.lathe("lampBrass",x,1.59,-.32,[[.088,0],[.09,.032],[.034,.054],[.023,.1],[0,.1]],8,{tint:brass,lm:1});
      k.lathe("milk",x,1.44,-.32,[[0,0],[.09,.016],[.132,.05],[.144,.103],[.084,.15]],12,{tint:[1.85,1.17,.54],lm:1});
    }
    if (drugs) for (let j=-1;j<2;j++) {
      const t=x+j*.27,h=j===0?.34:.24;
      k.lathe("gloss",t,0,-.26,[[.09,0],[.096,.04],[.096,h*.84],[.061,h],[0,h]],8,{tint:hex(j===1?"#914e26":"#d6c5a4"),lm:2});
      k.lathe("trim",t,h*.28,-.26,[[.097,0],[.097,h*.35]],8,{tint:hex("#faedcf"),lm:2,fine:true});
      k.box("trim",t,h*.425,-.161,.096,.014,.006,{tint:hex("#613b29"),lm:1,fine:true,skip:"n"});
      k.lathe("lampBrass",t,h,-.26,[[.072,0],[.074,.042],[0,.05]],8,{tint:brass,lm:1,fine:true});
    }
  }
  if (diner) {
    k.tube("lampBrass",[[-w/2,.683,-.201],[w/2,.683,-.201]],.011,6,{tint:brass,lm:1});
    const n=Math.ceil(w*20);
    const hem = (y:number): V3[]=>Array.from({length:n+1},(_,i)=>[-w/2+w*i/n,y-.006*Math.sin(i),-.2+.034*Math.sin(i*1.62)]);
    k.grid("gingham",[hem(.024),hem(.682)],{lm:5});
  }
}
