import type { Kit, V3 } from "@/game/real/kit";
import { hex, mul } from "@/game/real/street";
import { ironFence, turned } from "@/game/real/town/lived";
import { PAINT as P, door, front, gable, sash } from "./house";
import { paling } from "./s4-gardens";

const white=hex(P.white),ink=hex(P.ink);

function splitWood(k:Kit,x:number,z:number) {
  const wood=hex("#bc9569"),bark=hex("#574231");
  k.at(x,0,z,0,()=>{
    for(const t of [-1.12,1.12]) k.box("wood",t,0,0,.118,1.012,.489,{tint:bark,lm:3});
    for(let i=0;i<6;i++) for(let j=0;j<12-i%2;j++) {
      const t=(j-5.5+i%2*.5)*.17,y=.087+i*.146,d=.205+.035*Math.sin(i+j*3);
      turned(k,"bark",[t,y,-d],[t,y,d],[[0,.087],[d*2,.087]],8,{tint:mul(bark,.834+.032*(j%7)),lm:2});
      turned(k,"wood",[t,y,-d],[t,y,d],[[0,0],[0,.087]],8,{tint:wood,lm:2});
      turned(k,"wood",[t,y,d],[t,y,-d],[[0,0],[0,.087]],8,{tint:wood,lm:2});
    }
  });
}

function tire(k:Kit) {
  const rope=hex("#947d60");
  k.at(-40,0,66,-.213,()=>{
    k.tube("bark",[[0,1.767,0],[-.117,2.179,.036],[-.34,2.523,.122],[-.919,2.799,.052],[-1.538,3.019,0],[-2.273,3.377,0],[-2.425,3.9,.264]],t=>.139-.121*t,8,{tint:hex("#8a745e"),lm:3});
    k.tube("bark",[[-.919,2.799,.052],[-1.164,3.293,.443],[-1.302,3.982,.891]],t=>.061-.048*t,7,{tint:hex("#8a745e"),lm:3});
    k.tube("cloth",[[-1.882,3.215,0],[-1.882,1.191,0]],.017,6,{lm:2,tint:rope});
    k.at(-1.882,.884,0,.452,()=>{
      turned(k,"rubber",[0,0,-.091],[0,0,.091],[[.02,.198],[0,.224],[.01,.312],[.034,.339],[.148,.339],[.172,.312],[.182,.224],[.162,.198],[.02,.198]],18,{tint:ink,lm:3});
      k.tube("cloth",[[0,.322,0],[0,.354,.107],[0,.195,.112],[0,.183,0],[0,.195,-.112],[0,.354,-.107],[0,.391,0]],.018,5,{lm:2,tint:rope});
    });
  });
}

// The car still has an open bay, at the same six post positions.
function garage(k:Kit){
  const w=4.577;
  for(const x of [97.1,101.4]) {
    for(const z of [48.4,51.6,54.8]) {
      k.box("hammered",x,0,z,.254,.293,.255,{lm:4});
      k.box("trim",x,.293,z,.166,2.222,.166,{tint:white,lm:4,skip:"bt"});
    }
    k.box("trim",x,2.513,51.6,.24,.211,6.634,{tint:white,lm:3,skip:"t"});
  }
  for(const z of [48.4,51.6,54.8]) k.box("trim",99.25,2.515,z,4.146,.21,.173,{tint:white,lm:3,skip:"tew"});
  k.at(96.961,0,48.312,-Math.PI/2,()=>gable(k,6.576,w,2.724,1.69,{mat:"cedar",over:.221}));
  k.at(99.25,0,48.311,Math.PI,()=>{
    const rim=hex("#a54422");
    k.box("trim",0,2.758,.042,1.628,1.016,.091,{lm:4,tint:white,skip:""});
    for(const s of [-1,1]) {
      k.box("trim",s*.346,3.021,.096,.037,.499,.023,{tint:ink,lm:2,skip:"n"});
      k.box("trim",0,3.254+s*.248,.097,.73,.041,.025,{tint:ink,lm:2,skip:"n"});
    }
    k.box("steel",0,2.938,.191,.17,.13,.224,{lm:2,tint:rim,skip:"n"});
    const circle=(i:number,d:number,y:number):V3=>[d*Math.sin(Math.PI*i/6),y,.493+d*Math.cos(Math.PI*i/6)];
    k.tube("steel",Array.from({length:13},(_,i)=>circle(i,.229,3.044)),.014,6,{tint:rim,lm:3});
    for(let i=0;i<12;i++) for(const s of [-1,1])
      k.tube("cloth",[circle(i,.229,3.038),circle(i+s*.5,.18,2.888),circle(i+s,.138,2.736),circle(i+s*1.5,.124,2.612)],.005,4,{tint:white,lm:1});
  });
}

// The front and rear gaps in the shed being framed are in the old openings.
export function workshop(k:Kit){
  k.box("hammered",4.5,0,-4,9.6,.22,8.6,{lm:4});
  k.at(0,.22,0,0,()=>{
    const o={paint:P.cream,base:0,brackets:false};
    front(k,9,2.72,[sash(2.16,.977,1.6,1.115),{x:6.68,y:0,w:1.1,h:2.2}],o);
    k.at(9,0,-8,Math.PI,()=>front(k,9,2.72,[{x:6.674,y:0,w:1,h:2.2}],o));
    k.at(9,0,0,Math.PI/2,()=>front(k,8,2.72,[sash(2.05,.974,1.4,1.22)],o));
    k.at(0,0,-8,-Math.PI/2,()=>front(k,8,2.72,[],o));
    for(const [x,z,r,w] of [[6.68,0,0,1.1],[2.326,-8,Math.PI,1]]) k.at(x,0,z,r,()=>{
      for(const s of [-1,1]) k.box("trim",s*(w/2+.033),0,-.059,.101,2.2,.217,{tint:white,lm:3});
      k.box("trim",0,2.2,-.057,w+.27,.158,.22,{lm:4,tint:white});
    });
    k.rect("wood",[.15,2.673,-7.85],[8.7,0,0],[0,0,7.7],{tint:hex("#aa8763"),lm:3});
    // The inside is still bare wood.
    for(const [x,z,r,l,a,w,y,h] of [[9,-.15,Math.PI,9,2.32,1.1,0,2.2],[0,-7.85,0,9,2.326,1,0,2.2],
      [.15,0,Math.PI/2,8,4,0,0,0],[8.85,-8,-Math.PI/2,8,5.95,1.4,.974,1.22]])
      k.at(x,0,z,r,()=>{
        const holes=w?[{x:a,y,w,h}]:[];
        if(r===Math.PI) holes.push({x:6.84,y:.977,w:1.6,h:1.115});
        front(k,l,2.674,holes,{mat:"cedar",corners:false,base:0,eaves:false});
      });
    // Stock hung from the far wall, above the floor and clear of both
    // door openings. The pale ends of the stock catch the light.
    for(const x of [2.326,6.68]) {
      k.box("steel",x,2.595,-4,1.406,.082,.313,{tint:ink,lm:2,skip:"t"});
      k.box("milk",x,2.549,-4,1.28,.046,.179,{tint:[1.24,1.14,.91],lm:1,skip:"t"});
    }
    for(const s of [-1,1]) {
      const x=6.68+s*.891;
      k.box("steel",x,.882,-7.795,.071,1.351,.121,{tint:ink,lm:2,skip:"n"});
      for(const h of [1.01,1.54,2.07]) k.box("steel",x,h,-7.581,.067,.067,.536,{tint:ink,lm:2});
    }
    for(let i=0;i<3;i++) for(let j=0;j<3;j++)
      k.box("wood",6.68+.043*(i-j),1.077+.53*i+j*.073,-7.527,2.571-i*.088+j*.079,.072,.237,
        {tint:hex(j===1?"#c79a63":"#e6c690"),lm:3});
    gable(k,9,8,2.72,2.34,o);
  });
  splitWood(k,11.44,-2.57);
}

export function yards(k:Kit){
  paling(k,-36.4,68.7,5.2,0,"#a3aea6");
  k.at(0,.14,0,0,()=>ironFence(k,[-31.1,68.7],[-28.3,68.7],1.75,hex(P.pine)));
  paling(k,-28.2,68.7,19);
  paling(k,-22.6,59.2,9.4,-Math.PI/2);
  paling(k,-36.5,58.7,9.9,-Math.PI/2,"#a3aea6");
  paling(k,84.2,68.75,29.4,0,"#c0b49f");
  k.at(0,.14,0,0,()=>{
    garage(k);
    tire(k);
    splitWood(k,-34.634,67.978);
    splitWood(k,-17.34,67.973);
    k.at(-28.185,0,64.569,0,()=>{
      const wall={paint:P.sage,base:.167,brackets:false};
      front(k,3.681,2.475,[door(1.184,1.262,2.1,P.pine),sash(2.821,.913,.794,.876,2)],wall);
      k.at(3.681,0,-2.472,Math.PI,()=>front(k,3.681,2.475,[],wall));
      for(const s of [-1,1]) k.at(s>0?3.681:0,0,s>0?0:-2.472,s*Math.PI/2,()=>front(k,2.472,2.475,[],wall));
      gable(k,3.681,2.472,2.475,1.018,wall);
    });
  });
}
