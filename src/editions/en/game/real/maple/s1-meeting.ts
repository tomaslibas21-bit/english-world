import type { Kit, V3 } from "@/game/real/kit";
import { hex } from "@/game/real/street";
import { PAINT as P, door, front, gable, sash, sign, steps, wallLamp } from "./house";

const white=hex(P.white);

// The ridge runs back from the green double doors. The little cross stays at its old height.
export function meetingHouse(k:Kit) {
  k.at(47,.152,-45.5,-Math.PI/2,()=>{
    const wall={paint:"#f1eee4",base:.36}, h=7.4;
    front(k,9,h,[door(4.5,2.3,3.74,P.pine,false,.36),sash(1.33,1.56,1.05,3.05),
      sash(7.67,1.56,1.05,3.05),sash(4.5,5.08,1.39,1.53)],wall);
    for(const dir of [-1,1]) {
      k.at(dir===1?9:0,0,dir===1?0:-10,dir*Math.PI/2,()=>{
        front(k,10,h,[1.78,5,8.22].map(x=>sash(x,1.57,1.54,4.35)),wall);
        for(const x of [.282,9.718]) k.tube("trim",[[x,.192,.259],[x,.323,.119],[x,h-.44,.119],[x,h-.21,.303]],.054,8,{rot:true,tint:white,lm:3});
      });
      const u=4.5+dir*1.447;
      k.box("trim",u,.36,.069,.327,3.967,.138,{tint:white,lm:5,rot:true,skip:"nbt"});
      for(const [y,b,d] of [[.36,.231,.197],[3.893,.073,.178],[4.041,.146,.204],[4.187,.076,.25]]) {
        k.box("trim",u,y,d/2,.432,b,d,{tint:white,lm:4,skip:"n"});
      }
      wallLamp(k,4.5+dir*2.034,3.061,true);
    }
    k.at(9,0,-10,Math.PI,()=>front(k,9,h,[sash(2,1.74,1.44,3.66),sash(7,1.74,1.44,3.66)],wall));
    k.at(0,0,-10,-Math.PI/2,()=>gable(k,10,9,h,1.7,{...wall,over:.366}));
    steps(k,4.5,4.4,3,.36,.38);
    k.box("trim",4.5,4.263,.113,3.442,.383,.226,{lm:4,tint:white,skip:"n"});
    k.box("trim",4.5,4.646,.152,3.585,.082,.304,{lm:4,tint:white,skip:"n"});
    sign(k,4.5,4.29,3.263,.32,"MEETING HOUSE",P.white,P.ink,.233);
    // A round attic vent under the rake.
    const ring=(r:number,z:number):V3[]=>Array.from({length:25},(_,i)=>{
      const a=i*Math.PI/12; return [4.5+Math.cos(a)*r,8.07+Math.sin(a)*r,z];
    });
    k.grid("louver",[ring(.315,.045),ring(.001,.045)],{lm:2,tint:hex("#626861")});
    k.grid("trim",[ring(.396,0),ring(.393,.096),ring(.31,.096),ring(.31,.037)],{tint:white,lm:4});
    k.at(4.5,0,-1.69,0,()=>{
      k.box("clapboard",0,8.51,0,1.944,1.07,1.944,{lm:4,tint:white,skip:"bt"});
      for(const [y,w,d] of [[9.58,2.158,.128],[9.708,2.026,.113],[10.938,2.071,.144],[11.082,2.192,.076]])
        k.box("trim",0,y,0,w,d,w,{tint:white,lm:3,skip:""});
      for(let i=0;i<4;i++) k.at(0,0,0,i*Math.PI/2,()=>{
        k.box("louver",0,9.821,.829,1.57,1.117,.089,{lm:3,tint:hex("#61635f"),skip:"nbt"});
        for(const x of [-.833,.833]) k.box("trim",x,9.821,.866,.24,1.117,.174,{tint:white,lm:3,skip:"bt"});
        for(let j=0;j<7;j++) k.rect("trim",[-.717,9.847+j*.147,.941],[1.434,0,0],[0,.105,-.069],{tint:hex("#c7c7bd"),lm:2});
      });
      k.lathe("trim",0,11.158,0,[[.993,0],[.894,.146],[.781,.256]],8,{tint:white,lm:4});
      const p=(a:number,y:number,r:number):V3=>[r*Math.cos(a),y,-r*Math.sin(a)];
      for(let j=0;j<8;j++) {
        const a=j*Math.PI/4,b=a+Math.PI/4;
        k.grid("steel",[[p(a,11.414,.781),p(b,11.414,.781)],[p(a,13.89,.058),p(b,13.89,.058)]],
          {lm:3,tint:hex("#536562")});
        k.tube("steel",[p(a,11.414,.781),p(a,13.89,.058)],.019,5,{lm:1,tint:hex("#818c81")});
      }
      k.lathe("lampBrass",0,13.882,0,[[.072,0],[.116,.081],[.072,.156],[.018,.185],[.015,.588],[0,.59]],10,{lm:2,tint:hex(P.brass)});
      k.tube("lampBrass",[[-.171,14.294,0],[.171,14.294,0]],.02,6,{lm:1,tint:hex(P.brass)});
    });
  });
}
