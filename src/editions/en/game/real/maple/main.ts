import type { Kit, V3 } from "@/game/real/kit";
import type { Lot } from "@/game/real/town/plan";
import { bike } from "@/game/real/town/things";
import { SIGNS, bench } from "@/game/real/town/parts";
import { hex } from "@/game/real/street";
import { pumpkin } from "./garden";
import { type Finish, gable, chimney, front, sash, door, PAINT as P, shopFront, sign, wallLamp } from "./house";

export function cafe(k: Kit,b: Lot) {
  const {w,d,h} = b;
  const wall = {paint:P.cream};
  front(k,w,h,[...shopFront(k,w,b.door,1.7,b.name!,{paint:P.white,fg:"#462c22",stripe:P.copper,width:6.7}), ...[1.66,4.35,7,9.65,12.34].map(x=>sash(x,4.31,1.16,1.84,6,P.black))],wall);
  for (const right of [true,false]) k.at(right?w:0,0,right?0:-d,right?Math.PI/2:-Math.PI/2,()=>{
    const low = right ? [sash(2,1.08,1.05,1.6)] : [door(5,1.02,2.12,P.walnut),sash(12.38,1.04,.93,1.62)];
    front(k,d,h,[...low,...[1.7,5.25,8.75,12.3].map(x=>sash(x,4.4,1.08,1.62,6))],wall);
    if(right) {
      // The downpipe follows the corner board to the shoe over the paving.
      for(const x of [.209,d-.209]) {
        k.tube("trim",[[x,.107,.219],[x,.232,.119],[x,h-.347,.119],[x,h-.179,.21]],.048,8,{rot:true,tint:hex(P.white),lm:3});
        for (const y of [.413,2.24,4.528,6.12]) k.box("steel",x,y,.089,.115,.029,.167,{tint:hex("#687176"),lm:2,skip:"n"});
      }
      sign(k,8.7,1.49,5.4,1.64,"Sunny Cup",P.wine,P.cream,.056);
      for(const x of [5.48,11.91]) wallLamp(k,x,3.04,true);
    }
  });
  k.at(w,0,-d,Math.PI,()=>{
    front(k,w,h,[...[2,6,10,12.4].map(x=>sash(x,4.4)),sash(2,1.02,1.12,1.74,6,P.green),
      sash(5.34,1.19,1.16,1.43,2),sash(6.69,1.19,1.16,1.43,2),sash(12.4,1.02)],wall);
    kitchenVent(k,9.78);
  });
  gable(k,w,d,h,2.4,wall); chimney(k,2.2,h+1.15,-7,2.4);
  bike(k,.95,0,2.95,.03,"#365c59",{lean:.1,load:"basket"});
}

// Sloping weather hood on the kitchen extract.
function kitchenVent(k:Kit,x:number) {
  const metal=hex("#818b84");
  k.box("trim",x,2.198,.053,1.21,.707,.106,{lm:4,tint:hex(P.white),skip:"n"});
  k.box("louver",x,2.267,.115,1.084,.554,.044,{lm:4,tint:hex("#505e5a"),skip:"n"});
  k.rect("steel",[x-.664,2.851,.328],[1.328,0,0],[0,.152,-.33],{tint:metal,lm:3});
  k.box("steel",x,2.794,.328,1.328,.059,.013,{lm:3,tint:metal,skip:""});
  for(const s of [-1,1]) k.poly("steel",[x+s*.664,2.794,0],[0,0,1],[0,1,0],
    [[0,0],[.328,0],[.328,.057],[0,.209]],[],{lm:2,tint:metal,flip:s>0});
}

// A narrow gap at the back for deliveries, the tall windows on the street.
export function shop(k: Kit,b: Lot) {
  const {w,d,h,id,door:x}=b;
  const rx=id==="pharmacy", salon=id==="salon", restaurant=id==="trattoria";
  const paint=rx||restaurant?P.pine:salon?P.ink:P.navy;
  const wall: Finish = restaurant ? {mat:"redbrick"} : {paint:rx?P.white:salon?P.blue:P.sage};
  const stripe=rx?P.green:restaurant?"#992b23":salon?undefined:P.navy;
  const n=rx||restaurant?5:salon?3:4;
  const upper=(w:number,n:number,open=false)=>Array.from({length:n},(_,i)=>
    sash(w*(i+.5)/n,4.27,1.14,salon?1.54:restaurant?2.12:1.88,restaurant?2:6,open?rx?P.green:P.black:undefined));
  const frontBay=shopFront(k,w,x,1.7,b.name!,{paint,stripe,fg:salon?P.white:P.gilt});
  front(k,w,h,[...frontBay,...upper(w,n,true)],wall);
  k.at(0,0,-d,-Math.PI/2,()=>{
    const service=rx?[door(11.4,1.02,2.12,paint)]:[];
    const cuts=salon ? [
      ...upper(d,3),
      ...[2.26,4.07,9.93,11.74].map(t=>sash(t,1.17,1.17,1.84,2))
    ] : [...upper(d,4,rx),...service];
    front(k,d,h,cuts,{...wall,brackets:rx||salon,paint:salon?"#657f91":wall.paint});
    if(salon) {
      sign(k,7,1.65,3.55,.846,b.name!,P.ink,P.cream,.082);
      wallLamp(k,7,2.77);
    }
    if (rx) {
      sign(k,6.753,1.52,6.381,1.32,b.name!,P.pine,P.gilt,.084);
      for(const x of [4.33,6.75,9.17]) wallLamp(k,x,2.952);
      wallLamp(k,12.41,2.43,true);
    }
  });
  k.at(w,0,0,Math.PI/2,()=>front(k,d,h,[door(rx?3.4:restaurant?6.6:salon?7.4:9.4,1.02,2.12,paint),...upper(d,3)],{...wall,brackets:false}));
  k.at(w,0,-d,Math.PI,()=>{
    const lower=restaurant?[sash(5.08,1.17,1.36,1.71,2),sash(6.71,1.17,1.36,1.71,2)]
      :salon?[sash(w/2,1.43,.95,1.25)]
      :[sash(w*.42,1.14,1.21,1.68,6,rx?P.green:undefined),sash(w*.68,1.14,1.21,1.68)];
    front(k,w,h,[...upper(w,3),sash(1.7,1),...lower,sash(w-1.7,1)],{...wall,brackets:false});
    if(restaurant) kitchenVent(k,11.1);
  });
  gable(k,w,d,h,rx?2.67:2.22,{...wall,roof:salon?"cedar":"slate"});
  chimney(k,rx?w-2.55:2.31,h+1.23,-8,2.63);
  if (rx) {
    bench(k,13.1,.62,0,0,hex(P.pine));
    bike(k,3,0,2.9,.05,"#3d5158",{lean:.1,load:"crate"});
    pumpkin(k,1.27,.85,1.16,.002);
  }
  blade(k,.33,4.14,rx?"Rx":salon?"Snip & Style":b.name!,rx?1.02:restaurant?1.72:1.45,paint);
}

// The two faces share a metal hanger and see the same afternoon light.
export function blade(k:Kit,x:number,y:number,text:string,w:number,paint=P.pine){
  const c=hex(P.ink),h=text==="Rx"?.86:.586;
  const bar=(a:V3[],d:number)=>k.tube("steel",a,d,6,{tint:c,lm:1.2});
  bar([[x,y,0],[x,y,w+.58]],.032);
  bar([[x,y+.56,0],[x,y+.28,.42],[x,y+.11,.96],[x,y,1.26]],.021);
  k.box("steel",x,y-.053,.041,.09,.685,.082,{tint:c,lm:2});
  for (const z of [.48,w+.18]) bar([[x,y,z],[x,y-.16,z]],.017);
  k.at(x,y-h-.148,w/2+.33,Math.PI/2,()=>{
    k.box("trim",0,0,0,w,h,.085,{tint:hex(paint),lm:3,skip:""});
    for(const a of [0,Math.PI]) k.at(0,0,0,a,()=>SIGNS.push({...k.place([0,h/2,.048]),w,h,text,bg:paint,fg:P.gilt,font:"serif",edge:paint}));
  });
}
