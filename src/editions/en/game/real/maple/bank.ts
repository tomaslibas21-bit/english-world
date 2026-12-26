import type { Kit, RGB, V3 } from "@/game/real/kit";
import { hex } from "@/game/real/street";
import { column } from "@/game/real/town/parts";
import type { Lot } from "@/game/real/town/plan";
import { bike, disc } from "@/game/real/town/things";
import { PAINT as P, door, front, gable, sash, sign, steps, wallLamp } from "./house";

const white=hex(P.white),iron=hex(P.ink);
const tau=2*Math.PI;
function clock(k:Kit){
  const ring=(r:number,z:number,width:number,c:RGB,n=32)=>{
    const points=Array.from({length:n+1},(_,i):V3=>[r*Math.cos(i*tau/n),r*Math.sin(i*tau/n),z]);
    k.tube("steel",points,width,6,{lm:2,tint:c});
  };
  k.at(-.798,3.711,-.402,0,()=>{
    k.box("steel",.759,-.05,0,.112,.874,.206,{tint:iron,lm:3,skip:""});
    k.tube("steel",[[.766,.7,0],[-.12,.7,0]],.039,8,{tint:iron,lm:2});
    k.tube("steel",[[.77,.21,0],[.636,.474,0],[.478,.59,0],[.206,.709,0]],.031,7,{tint:iron,lm:2});
    k.lathe("steel",0,-.719,0,[[0,0],[.058,.083],[.038,.106],[.083,.177],[.031,.235],[.031,1.213],[.083,1.446],[.039,1.491],[.067,1.564],[0,1.637]],8,{lm:1,tint:iron});
    ring(.497,0,.117,iron);
    for(const a of [0,Math.PI]) k.at(0,0,0,a,()=>{
      disc(k,"trim",0,0,.081,.51,white,{n:32,lm:5});
      ring(.485,.096,.039,iron);
      ring(.448,.1,.009,hex(P.brass));
      for(let i=0;i<60;i++) {
        const a=tau*i/60,s=Math.sin(a),c=Math.cos(a);
        k.tube("steel",[[s*.428,c*.428,.095],[s*.408,c*.408,.095]],i%5?.005:.012,4,{tint:iron,lm:.4,pc:!!(i%5)});
        if(i%5) continue;
        const roman=["XII","I","II","III","IV","V","VI","VII","VIII","IX","X","XI"][i/5];
        for(let j=0;j<roman.length;j++){
          const x=s*.321+(j-(roman.length-1)/2)*.045,y=c*.321;
          const mark=(a:number,b:number)=>k.tube("steel",[[x+a,y+.033,.097],[x+b,y-.033,.097]],.006,4,{tint:iron,lm:.5});
          if(roman[j]==="I") mark(0,0);
          else if(roman[j]==="V"){mark(-.024,0);mark(.024,0);}
          else {mark(.023,-.023);mark(-.023,.023);}
        }
      }
      k.tube("steel",[[-.289,.233,.106],[.072,-.056,.106]],.013,5,{tint:iron,lm:1});
      k.tube("steel",[[-.051,.032,.113],[.201,-.138,.113]],.02,6,{tint:iron,lm:1});
      disc(k,"lampBrass",0,0,.13,.033,hex(P.brass));
    });
  });
}
export function bank(k:Kit,b:Lot) {
  const {w,d,h,door:x}=b,o={mat:"granite" as const,base:.65};
  const a=[2.6,7.5,12.4],side=[1.93,5.32,8.68,12.07];
  front(k,w,h,[door(x,2.2,3.36,P.walnut,false,.24,P.white,true),sash(2.6,1.03,1.6,2.72),sash(12.4,1.03,1.6,2.72),
    ...a.map(t=>sash(t,5.69,1.51,2.16))],o);
  for(const s of [-1,1]) k.at(s>0?w:0,0,s>0?0:-d,s*Math.PI/2,()=>{
    front(k,d,h,side.flatMap(t=>[sash(t,1.12,1.41,2.56),sash(t,5.69,1.36,2.16)]),o);
    for(const [y,h,r] of [[4.39,.064,.125],[4.46,.552,.105],[5.01,.133,.16]]) k.box("trim",d/2,y,r/2,d+.21,h,r,{lm:5,tint:white,skip:"n"});
  });
  k.at(w,0,-d,Math.PI,()=>{
    front(k,w,h,[door(5,1.02,2.12,P.pine),...a.map(t=>sash(t,5.69,1.51,2.16)),
      ...a.map(t=>sash(t,1.37,1.41,2.31))],o);
    wallLamp(k,6.021,2.38,true);
  });
  steps(k,x,14.6,2,.24,.9);
  for (const t of [1,4.75,10.25,14]) column(k,t,.12,1.35,4.38,.3,white,"trim",16);
  k.box("trim",x,4.64,.85,14.6,.544,1.75,{tint:white,lm:6,skip:"n"});
  k.box("trim",x,4.53,.945,14.74,.116,1.77,{tint:white,lm:5,skip:"n"});
  k.box("trim",x,5.17,.92,14.89,.137,1.9,{tint:white,lm:5,skip:"n"});
  sign(k,x,4.617,5.33,.589,b.name!,P.white,P.ink,1.861);
  for (const t of [5.82,9.18]) wallLamp(k,t,3.58,true);
  clock(k);
  k.rect("slate",[0,h,0],[w,0,0],[0,0,-d],{lm:2});
}

export function post(k:Kit,b:Lot) {
  const {w,d,h,door:x}=b,o={mat:"redbrick" as const,base:.61};
  const a=[2,5.2,9.8,13];
  front(k,w,h,[door(x,2,3.1,P.navy,true,0,P.white,true),...a.map(t=>sash(t,.91,1.48,2.21)),...[...a,7.5].map(t=>sash(t,4.7,1.08,1.83))],o);
  for (const s of [-1,1]) k.at(s>0?w:0,0,s>0?0:-d,s*Math.PI/2,()=>{
    front(k,d,h,[...[1.79,5.27,8.73,12.21].map(t=>sash(t,4.59,1.18,1.92)),...(s<0?[door(2,1.02,2.12,P.navy)]:[])],o);
  });
  k.at(w,0,-d,Math.PI,()=>front(k,w,h,[door(6,1.02,2.12,P.navy),...a.map(t=>sash(t,4.7))],o));
  sign(k,x,3.54,6.53,.661,b.name!,P.navy,P.white);
  for(const t of [6,9]) wallLamp(k,t,2.84,true);
  gable(k,w,d,h,2.8,o);
  bike(k,11.42,.002,.42,.05,"#a3281f",{lean:-.13,load:"bags",bag:"#8a2f22"});
}
