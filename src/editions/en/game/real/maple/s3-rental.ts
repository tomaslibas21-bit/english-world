import type { Kit, V3 } from "@/game/real/kit";
import { hex } from "@/game/real/street";
import { BLACK, CEM, cabinet, drum, meter, paper, roller } from "@/game/real/town/lived";
import { pipe, SIGNS } from "@/game/real/town/parts";
import type { Lot } from "@/game/real/town/plan";
import { PAINT as P, awning, door, front, gable, sash, sign, wallLamp } from "./house";
import { panes } from "./s3-glass";

export function rental(k:Kit,b:Lot) {
  const {w,d,h,door:x}=b, wall={paint:b.wall,brackets:false}, white=hex(P.white);
  const upper=(u:number)=>sash(u,4.282,1.39,1.528,6);
  front(k,w,h,[panes(3.7,.35,5.4,2.6,4,1,P.white,true,false,.52),
    panes(x,0,1.9,2.75,2,1,P.white,true,"rental"),{x:12.6,y:0,w:4.6,h:3},
    ...[1.6,4.8,8,11.2,14.4].map(upper)],wall);
  service(k);
  lobby(k);
  // One awning for the lobby. Leave headroom for vans on the right.
  for(const u of [.55,9.78]) k.box("trim",u,.32,.067,.335,2.777,.134,{tint:white,lm:6,rot:true,skip:"n"});
  k.box("trim",5.165,3,.109,9.61,.14,.22,{tint:white,lm:6,skip:"n"});
  awning(k,5.165,9.28,3.126,P.green,1.34,.414);
  k.box("trim",5.165,3.14,.043,9.61,.912,.086,{tint:white,lm:6,skip:"nb"});
  k.box("trim",5.165,3.196,.107,9.45,.798,.042,{tint:hex(P.pine),lm:6,skip:"n"});
  SIGNS.push({...k.place([5.907,3.595,.136]),w:7.057,h:.694,text:b.name!,font:"serif",bg:P.pine,fg:P.white,edge:P.pine});
  for(const u of [3.126,6.986,12.6]) wallLamp(k,u,4.073);
  sign(k,12.6,3.313,2.55,.482,"Returns",P.white,P.pine);
  paper(k,9.343,1.545,.43,.58,{text:"Open",sub:"8 a.m. – 8 p.m.",bg:P.white,fg:P.pine});
  for(const t of [.235,15.765]) pipe(k,t,h-.31,white);
  for(const s of [-1,1]) k.at(s>0?w:0,0,s>0?0:-d,s*Math.PI/2,()=>{
    front(k,d,h,[...[2,6,10].map(u=>sash(u,1.18,1.53,1.46)),...[2,6,10].map(upper)],wall);
    if(s>0) meter(k,.61,h-.36);
    else sign(k,6,3.04,5.87,.723,b.name!,P.pine,P.white);
  });
  k.at(w,0,-d,Math.PI,()=>{
    front(k,w,h,[door(4,1.2,2.3,P.pine),sash(8,1.14),sash(12,1.14),...[2,6,10,14].map(upper)],wall);
    pipe(k,.254,h-.31,white);
    wallLamp(k,4.93,2.32,true);
    sign(k,8,3.24,6.84,.646,b.name!,P.pine,P.white);
  });
  gable(k,w,d,h,1.69,wall);
}

function service(k:Kit) {
  const WHITE=hex(P.white);
  for(const x of [10.198,15.002]) k.box("trim",x,0,.052,.204,3.02,.105,{tint:WHITE,lm:5,rot:true,skip:"n"});
  k.box("trim",12.6,3.02,.055,5.084,.188,.115,{tint:WHITE,lm:5,skip:"n"});
  roller(k, 12.6, 4.6, 3.0, { z: -0.4, open: 0.55, tint: hex("#c9cdc6") }); k.rect("concrete", [10.3, 0.003, 0], [4.6, 0, 0], [0, 0, -2.6], { tint: CEM, lm: 4, noCast: true }); k.rect("clapboard", [10.3, 0, -2.6], [4.6, 0, 0], [0, 3.0, 0], { tint: hex("#9caeaa"), lm: 4 }); for (const q of [0, 1]) k.rect("redbrick", q ? [14.9, 0, -2.6] : [10.3, 0, 0], [0, 0, q ? 2.6 : -2.6], [0, 3.0, 0], { tint: [1,1,1], lm: 3, flip: false }); k.rect("trim", [10.3, 3.0, -2.6], [4.6, 0, 0], [0, 0, 2.6], { tint: WHITE, lm: 2 }); k.box("gloss", 12.6, 2.95, -1.5, 1.2, 0.05, 0.12, { tint: [1.5, 1.55, 1.5], lm: 2, skip: "t" });
  k.box("steel",11.2,.003,-2,1.231,.051,.502,{tint:BLACK,lm:2,skip:"bt"});
  // Keep the checklist in the opening, clear of the hose and the drum.
  paper(k,13.997,.94,1.30,.65,{text:"Return check",bg:"#f3f1df",fg:P.pine},-2.589);
  k.at(10.3,0,-1.053,Math.PI/2,()=>paper(k,0,1.201,1.108,.33,
    {text:"← Key drop",bg:P.pine,fg:P.white,edge:P.white}));
  k.at(14.9,0,-1.32,-Math.PI/2,()=>paper(k,0,1.054,1.249,.41,
    {text:"Keep clear",bg:"#f5bf47",fg:P.black,edge:P.black}));
  // A maple worktop, a rail of tools and a coil of air hose.
  const oak=hex("#a07a50"), metal=hex("#f1f0e2");
  cabinet(k,11.2,-2,0,1.3,1,.55,hex("#a03229"),{doors:3});
  drum(k,13.9,-1.95,hex("#2d5375"),.003);
  k.box("wood",11.2,1,-2.145,1.399,.047,.888,{tint:oak,lm:3,skip:""});
  k.box("trim",12.6,.003,-2.574,4.6,.163,.052,{tint:hex(P.ink),lm:2,skip:"nbew"});
  k.box("steel",11.2,1.14,-2.575,1.33,.539,.05,{tint:hex(P.ink),lm:3,skip:"n"});
  k.box("steel",11.19,1.512,-2.531,1.183,.044,.042,{tint:BLACK,lm:2,skip:"n"});
  for(let i=0;i<6;i++) {
    const x=10.72+.126*i, y=1.209+.032*i;
    k.box("chrome",x,y,-2.499,.031,1.55-y,.024,{tint:metal,lm:1,fine:true,skip:"n"});
    k.box("chrome",x,y-.016,-2.499,.061,.052,.025,{tint:metal,lm:1,fine:true,skip:"n"});
  }
  for(const [i,t] of [P.white,P.navy].entries()) {
    const x=11.482+.142*i;
    k.box("gloss",x,1.047,-2.258,.118,.181,.078,{tint:hex(t),lm:1,fine:true});
    k.box("gloss",x+.025,1.228,-2.258,.051,.041,.046,{tint:hex("#bb3224"),lm:1,fine:true});
  }
  k.box("steel",12.728,1.377,-2.485,.061,.062,.23,{tint:metal,lm:2});
  const hose:V3[]=Array.from({length:35},(_,i)=>{
    const a=4*Math.PI*i/32;
    return [12.728+.201*Math.sin(a),1.15+.319*Math.cos(a)-.018*Math.cos(2*a),-2.536+.0036*i];
  });
  hose.push([12.938,.689,-2.33],[12.991,.479,-2.29]);
  k.tube("rubber",hose,.017,4,{tint:hex("#e36822"),lm:1,fine:true});

  // The spare tires have flat treads, a shoulder and a hollow centre.
  for(let i=0;i<3;i++) {
    const x=12.7+[0,.037,.018][i], y=.003+i*.192;
    k.lathe("rubber",x,y,-1.9,[[.212,0],[.294,0],[.319,.024],[.319,.166],[.291,.192],[.193,.192]],14,
      {tint:hex("#28292a"),lm:2});
  }
  k.lathe("rubber",12.718,.387,-1.9,[[.193,.192],[.187,.015],[0,.015]],14,{tint:BLACK,lm:1});
}


// A pair of warm pendants behind the window, travel leaflets along its sill
// and a slot for keys on the wall between the entrance and the workshop.
function lobby(k:Kit) {
  const brass=hex(P.brass);
  for(const x of [1.675,4.375]) {
    k.tube("lampBrass",[[x,2.121,-.297],[x,2.899,-.297]],.012,5,{tint:brass,lm:1});
    k.lathe("lampBrass",x,2.11,-.297,[[.128,0],[.13,.027],[.058,.061],[.046,.115],[0,.115]],10,{tint:brass,lm:2});
    k.lathe("milk",x,1.932,-.297,[[0,0],[.112,.031],[.158,.085],[.137,.119],[.089,.18]],12,{tint:[1.49,.918,.493],lm:1});
  }
  k.at(4.411,.407,-.263,0,()=>{
    const oak=hex("#776046");
    k.box("wood",0,0,0,.865,.059,.204,{tint:oak,lm:3});
    k.box("wood",0,.059,-.074,.865,.27,.043,{tint:oak,lm:3});
    k.box("wood",0,.059,.096,.865,.081,.017,{tint:oak,lm:2});
    for(const [i,t] of [P.navy,P.wine,P.green,P.blue,P.copper].entries()) {
      const x=(i-2)*.164;
      k.box("trim",x,.059,0,.144,.247,.097,{tint:hex(P.cream),lm:2});
      k.box("trim",x,.06,.053,.144,.247,.011,{tint:hex(t),lm:2,skip:"n"});
      for(const y of [.249,.278]) k.rect("trim",[x-.052,y,.061],[.104,0,0],[0,.011,0],{tint:hex(P.white),lm:1,fine:true,pc:true});
    }
  });
  const x=9.343;
  k.box("steel",x,.863,.095,.406,.478,.194,{tint:hex(P.black),lm:3,bevel:.018});
  k.box("steel",x,1.212,.202,.332,.053,.035,{tint:hex("#89877e"),lm:2,skip:"n"});
  k.box("rubber",x,1.213,.221,.312,.019,.012,{tint:BLACK,lm:1,skip:"n"});
  paper(k,x,1.021,.354,.135,{text:"Key drop",bg:P.ink,fg:P.white,edge:P.ink},.198);
}
