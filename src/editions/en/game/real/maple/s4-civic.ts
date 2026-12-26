// The mill keeps its cast iron sashes and the Town Hall its recessed front doors.
import type { Kit } from "@/game/real/kit";
import { hex, PANES } from "@/game/real/street";
import { bike } from "@/game/real/town/lived";
import type { Lot } from "@/game/real/town/plan";
import { PAINT as P, chimney, door, front, gable, sign, wallLamp, type Opening } from "./house";
import { clock, drain, stringCourse, windowBay } from "./s4-masonry";

const white=hex(P.white),iron=hex(P.ink);

function cupola(k:Kit,x:number,h:number,z:number){
  k.at(x,h,z,0,()=>{
    k.box("clapboard",0,0,0,2.284,3.686,2.284,{tint:white,lm:5,skip:"bt"});
    for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]) k.at(0,0,0,a,()=>{
      k.box("louver",0,.914,1.158,1.193,.729,.051,{tint:hex(P.pine),lm:3,skip:"n"});
      for(const s of [-1,1]) {
        k.box("trim",s*.66,.865,1.194,.118,.854,.11,{tint:white,lm:4,skip:"n"});
        k.box("trim",s*.995,.161,1.165,.201,3.484,.093,{tint:white,lm:4,skip:"n",rot:true});
      }
      k.at(0,2.748,1.214,0,()=>clock(k,.721));
    });
    for(const [y,w] of [[.729,2.57],[1.726,2.551],[3.589,2.589],[3.765,2.782]])
      k.box("trim",0,y,0,w,.179,w,{tint:white,lm:4,skip:""});
    k.at(0,3.944,0,Math.PI/4,()=>{
      k.lathe("slate",0,0,0,[[1.967,0],[1.402,.286],[.457,1.26],[.117,1.906]],4,{lm:4});
    });
    k.lathe("lampBrass",0,5.849,0,[[.146,0],[.093,.138],[.17,.304],[.083,.419],[.036,.435],[.023,1.184],[0,1.205]],9,{tint:hex(P.brass),lm:2});
    k.tube("lampBrass",[[-.584,6.651,0],[.592,6.651,0]],.03,6,{lm:1,tint:hex(P.brass)});
    for(const s of [-1,1]) k.poly("lampBrass",[0,6.651,.002*s],[s,0,0],[0,1,0],
      [[.374*s,-.138],[.69*s,0],[.374*s,.138]],[],{lm:2,tint:hex(P.brass),flip:s<0});
  });
}

export function townHall(k:Kit,b:Lot) {
  const {w,d,h,door:x}=b;
  const wall={mat:"redbrick" as const,base:.67};
  const bays=[2,6,10], tall=bays.map(t=>windowBay(t,4.117,1.509,1.958));
  front(k,w,h,[...bays.map(t=>({x:t,y:0,w:2.7,h:3.2})),...tall],wall);
  k.at(0,0,-2.38,0,()=>{
    front(k,w,3.49,[door(2.3,1.2,2.2,P.green),door(x,1.9,2.6,P.walnut),door(9.7,1.2,2.2,P.green)],
      {mat:"granite",base:0,eaves:false});
    sign(k,4,1.18,1.514,.943,"Town Meeting|Tuesday  7 p.m.",P.pine,P.cream);
    sign(k,8,1.44,.95,.519,"1927",P.ink,P.gilt);
  });
  k.rect("paving",[0,-.002,0],[w,0,0],[0,0,-2.38],{lm:7});
  k.rect("trim",[0,3.48,-2.38],[w,0,0],[0,0,2.38],{lm:5,tint:white});
  for(const a of bays) {
    k.lathe("lampBrass",a,3.052,-1.34,[[.169,0],[.155,.054],[.023,.094],[.023,.344],[.101,.372],[.117,.43]],9,
      {tint:hex(P.brass),lm:2});
    k.lathe("milk",a,3.052,-1.34,[[0,-.246],[.144,-.205],[.197,-.101],[.169,0]],10,{tint:[1.44,1.23,.813],lm:2});
  }
  for(const s of [-1,1]) k.at(s>0?w:0,0,s>0?0:-d,s*Math.PI/2,()=>{
    const a=s>0?2:8;
    front(k,d,h,[...[2,5,8].filter(t=>t!==a).map(t=>windowBay(t,1.119,1.331,1.729)),
      ...[2,5,8].map(t=>windowBay(t,4.117,1.331,1.958))],{...wall,brackets:false});
    stringCourse(k,d,3.477,.178);
  });
  k.at(w,0,-d,Math.PI,()=>{
    front(k,w,h,[door(6,1.2,2.4,P.green),windowBay(2.2,1.14),windowBay(9.8,1.14),...tall],{...wall,brackets:false});
    stringCourse(k,w,3.477,.178);
    drain(k,.56,h);
  });
  for(const [t,u] of [[.307,.686],[4,1.3],[8,1.3],[11.693,.686]]) {
    k.box("granite",t,0,-.125,u,3.21,.538,{lm:6,skip:"bt"});
    for(const y of [.08,2.937]) k.box("hammered",t,y,-.089,u+.063,.247,.713,{lm:5,skip:""});
    if(u>1) k.at(t,0,.146,0,()=>wallLamp(k,0,2.464,true));
  }
  for(const s of [-1,1]) {
    const x=s>0?w-.363:.363;
    k.box("granite",x,0,-1.376,.138,3.48,2.01,{lm:5,skip:"bt"});
  }
  k.box("granite",6,3.203,-.051,12.074,.588,.689,{lm:5,skip:""});
  k.box("hammered",6,3.736,.144,12.217,.122,.436,{lm:5,skip:"n"});
  sign(k,6,3.227,4.663,.478,"Town Hall",P.pine,P.gilt,.363);
  gable(k,w,d,h,2.66,{mat:"redbrick",over:.383});
  cupola(k,6,8.898,-5);
}

// Tall lights and a stepped brick parapet on each face of the old mill.
export function gym(k:Kit,b:Lot) {
  const {w,d,h,door:x}=b;
  const wall={mat:"redbrick" as const,eaves:false as const,base:.384};
  const light=(t:number,y:number,width=1.978)=>windowBay(t,y,width,2.036,"#313737",4,5);
  function bay(width:number,points:number[],low:Opening[]) {
    front(k,width,h,[...low,...points.map(u=>light(u,4.196))],wall);
    stringCourse(k,width,6.475,.088,.069);
    for(const [y,v] of [[6.593,.081],[6.727,.139]]) k.box("redbrick",width/2,y,v/2,width+2*v,.143,v,{lm:4,skip:"new"});
    stringCourse(k,width,6.886,.127,.189);
    for(const u of [.249,width-.249]) k.box("redbrick",u,.385,.066,.466,6.087,.133,{lm:5,skip:"nbt"});
  }
  const panes=PANES.length;
  bay(w,[1.926,5.064,8.142,11.141],[light(1.909,.733),light(4.413,.733),light(6.926,.733),
    door(x,1.9,2.75,P.ink,true,0,P.ink),light(11.714,.733,1.186)]);
  // Nothing is stuck to the door glass here.
  for(const p of PANES.slice(panes)) p.shop=false;
  for(const s of [-1,1]) k.at(s>0?w:0,0,s>0?0:-d,s*Math.PI/2,()=>{
    const points=[2.09,5.34,8.66,11.91];
    bay(d,points,points.map(t=>light(t,.716)));
    if(s<0) {
      sign(k,7,3.045,5.6,.664,"Harbor Fitness",P.ink,P.cream);
      for(const t of [5.421,8.579]) wallLamp(k,t,3.811);
    }
    drain(k,.762,h);
  });
  k.at(w,0,-d,Math.PI,()=>bay(w,[1.89,4.963,8.037,11.11],[door(3,1.2,2.3,P.ink),light(7,.906),light(10.6,.906)]));
  k.rect("slate",[0,h,0],[w,0,0],[0,0,-d],{lm:3});
  chimney(k,2.648,h,-10.51,3.61,1.12);
  sign(k,5.215,3.042,6.697,.677,b.name!,P.ink,P.white,.143);
  for(const t of [3.408,7.022]) wallLamp(k,t,3.816);
  wallLamp(k,10.81,2.559,true);
  k.tube("steel",[[4.3,0,1.15],[4.3,.72,1.15],[6.9,.72,1.15],[6.9,0,1.15]],.024,7,{tint:iron,lm:3});
  bike(k,5.3,1.52,.03,iron,{lean:.05});
  bike(k,5.8,.70,3.18,hex("#963d2f"),{lean:.04});
}
