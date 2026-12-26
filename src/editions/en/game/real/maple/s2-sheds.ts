import type { Kit, RGB, V3 } from "@/game/real/kit";
import { hex } from "@/game/real/street";
import { board } from "@/game/real/town/parts";
import { PAINT as P, gable, sign } from "./house";
import { floats } from "./s2-pier";

const white=hex(P.white), sage=hex("#7b928d"), navy=hex(P.navy);

// One of the small pulling boats. The flat part of the sheer takes the painted name.
export function dory(k:Kit,paint:RGB,soil=false) {
  const shape=[[-2.08,.389,.137],[-1.85,.478,.071],[-1.42,.545,.018],[-.91,.598,0],
    [0,.598,0],[.9,.598,0],[1.23,.56,.019],[1.6,.416,.071],[1.93,.185,.16],[2.12,0,.228]];
  const line=(s:number,f:number,lap=0):V3[]=>shape.map(([x,w,t])=>[
    x*(.889+.111*f),t+f*.654,s*(w*(.569+.431*f)+lap*w/.598)
  ]);
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const lo=i/5, hi=lo+.2;
      k.grid("trim",[line(s,lo,.013),line(s,hi)],{tint:i?paint:navy,lm:6,flip:s<0,off:[i*.42,0],shade:[...shape.map(()=>1),...shape.map(()=>i?.864:1)]});
      if(i) k.grid("drift",[line(s,lo),line(s,lo,.013)],{tint:[.68,.64,.59],lm:2,flip:s<0});
    }
    k.grid("drift",[line(s,.042,-.021),line(s,1,-.025)],{lm:3,flip:s>0});
    k.tube("trim",line(s,1),.039,7,{tint:navy,lm:3});
    k.tube("drift",line(s,.956,.012),.013,5,{lm:2});
    k.tube("drift",[line(s,0,.012)[0],line(s,1)[0]],.026,6,{lm:2});
    for(const x of [-1.12,-.71,.66,1.14]) k.tube("drift",[[x*.89,.024,s*.277],[x,.654,s*(Math.abs(x)>1?.541:.564)]],.026,5,{lm:2,rot:true});
  }
  k.grid("drift",[line(1,.02),line(-1,.02)],{lm:2});
  k.grid("trim",[[line(-1,0)[0],line(1,0)[0]],[line(-1,1)[0],line(1,1)[0]]],{tint:paint,lm:3});
  k.tube("drift",[line(-1,1)[0],line(1,1)[0]],.04,7,{lm:3});
  k.tube("drift",[[1.88,.225,0],[2.14,.919,0]],.041,6,{lm:2});
  if(soil) {
    // Mound the earth under the plants, just clear of the rim.
    const mound=(s:number):V3[]=>line(s,.94,-.066).map(([x,y,z])=>[x,Math.max(.711,y+.013),z*.725]);
    k.grid("soil",[line(1,.924,-.012),mound(1),mound(-1),line(-1,.924,-.012)],{lm:4,tint:[.43,.335,.268]});
  }
  else for(const x of [-1.18,0,.97]) k.box("drift",x,.475,0,.228,.039,Math.abs(x)>1?.976:1.04,{lm:3,skip:""});
}

export function boatHouse(k:Kit){
  // The posts leave both ends of the counter open.
  for(const x of [-1.95,1.95]) {
    for(const z of [-2.2,2.25]) k.box("trim",x,x>0?.51:-.068,z,.174,x>0?2.176:2.754,.174,{tint:white,lm:4});
    k.box("trim",x,2.478,.025,.185,.203,4.62,{lm:4,tint:white,skip:""});
  }
  for(const z of [-2.2,2.25]) k.box("trim",0,2.47,z,3.8,.192,.202,{tint:white,lm:4,skip:""});
  k.at(1.95,0,2.25,Math.PI/2,()=>gable(k,4.45,3.9,2.68,1.61,{roof:"cedar",mat:"clapboard",paint:P.blue,over:.424}));
  k.box("clapboard",0,-.045,-2.066,3.86,2.71,.151,{tint:sage,lm:4,skip:"bt"});
  k.box("trim",0,3.221,2.278,.66,.54,.085,{lm:3,tint:white});
  k.box("louver",0,3.273,2.33,.532,.431,.028,{lm:2,tint:navy});
  sign(k,0,2.408,3.67,.546,"Harbor Kayaks",P.navy,P.white,2.399);
  board(k,0,.26,2.69,.404,{text:"Rentals & Lessons",font:"serif",bg:P.navy,fg:P.cream,edge:P.blue},2.023);
  floats(k,-1.546,2.529,2.358,2);
  // Bow out on the inland wall. The two lower racks carry the kayaks.
  k.at(-.105,1.956,-2.555,0,()=>dory(k,white),.735);
  for(const x of [-.91,.766]){
    k.box("drift",x,1.897,-2.555,.074,.07,.87,{lm:2,skip:""});
    k.tube("drift",[[x,1.548,-2.126],[x,1.92,-2.728]],.035,5,{lm:2,rot:true});
  }
}

export function toursHut(k:Kit){
  k.at(-37,.152,-64.45,0,()=>{
    k.box("clapboard",0,0,0,2.55,1.04,1.9,{tint:sage,lm:6});
    k.box("trim",0,0,0,2.597,.139,1.94,{tint:white,lm:4});
    k.box("drift",0,1.04,.9,2.8,.055,.56,{lm:6,bevel:.013,skip:""});
    k.box("cedar",0,1.04,-.879,2.54,1.52,.134,{lm:5,skip:"bt"});
    for(const s of [-1,1]){
      const x=s*1.2;
      for(const z of [-.86,.86]) k.box("trim",x+s*.005,.136,z,.163,2.417,.163,{lm:4,tint:white,skip:"bt"});
      k.box("trim",x,2.321,0,.155,.209,1.702,{lm:3,tint:white,skip:""});
      k.box("trim",x,1.04,-.101,.155,.093,1.49,{lm:2,tint:white});
      k.rect("pane",[s*1.21,1.115,s*.82],[0,0,-1.64*s],[0,1.241,0],{lm:2,noCast:true});
      k.box("trim",x,1.11,0,.115,1.22,.041,{tint:white,lm:2});
      k.box("trim",x,1.859,0,.117,.037,1.64,{tint:white,lm:2,skip:""});
    }
    k.box("trim",0,2.327,.892,2.38,.223,.139,{tint:white,lm:3,skip:""});
    k.at(1.275,0,.95,Math.PI/2,()=>gable(k,1.9,2.55,2.546,1.018,{mat:"clapboard",paint:"#7b928d",roof:"cedar",over:.33}));
    sign(k,0,2.246,2.42,.477,"Harbor Tours",P.pine,P.white,1.014);
    sign(k,0,.326,2.084,.47,"Whale Watching",P.cream,P.pine,1.018);
    k.at(0,0,0,Math.PI,()=>sign(k,0,1.723,2.4,.309,"Whale Watching · Harbor Tours",P.pine,P.white,.976));
    // The flukes on the gable and a board of departure times inside.
    k.poly("trim",[0,2.778,.981],[1,0,0],[0,1,0],
      [[-.052,0],[-.081,.098],[-.218,.18],[-.421,.251],[-.466,.365],[-.28,.323],[-.099,.302],[0,.218],[.099,.302],[.28,.323],[.466,.365],[.421,.251],[.218,.18],[.081,.098],[.052,0]],[],{tint:white,lm:3});
    board(k,-.34,1.41,1.283,.642,{text:"Departures",sub:"9 am   ·   1 pm   ·   4 pm",bg:P.pine,fg:P.cream,edge:P.white,font:"serif"},-.742);
    floats(k,.733,2.283,-.811,2);
    for(let i=0;i<5;i++) k.box("cloth",-.899+i*.18,1.095,.843,.143,.019+.009*(i%3),.223,{tint:hex([P.blue,P.cream,P.copper,P.navy,P.white][i]),lm:2});
  });
}
