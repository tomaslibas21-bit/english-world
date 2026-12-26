// The heavy things stand on the floor. Turn a chair about its centre, a fireplace about the middle of its back.
import type { Kit, RGB, V3 } from "@/game/real/kit";
import { hex, mul } from "@/game/real/rooms/set";
import { soft, turned, rod, board, curve } from "@/game/real/rooms/shapes";
import { HARBOR as C } from "./in-parts";

export function radiator(k: Kit, x: number, z = 0, sections = 11, tint = C.putty) {
  const w = sections*.073, q = { tint,lm:8 };
  for (const y of [.137,.685]) k.tube("steel",[[x-w/2,y,z+.145],[x+w/2+.043,y,z+.145]],.031,9,q);
  for (let i=0;i<sections;i++) {
    const X=x-w/2+(i+.5)*.073;
    for (const e of [.09,.2]) {
      soft(k,"steel",X,.10,z+e,.052,.615,.066,{ ...q,seg:8,rows:6,e:.63,ev:.21 });
      if (i===1 || i===sections-2) k.lathe("steel",X,0,z+e,[[.031,0],[.03,.013],[.017,.043],[.022,.126]],8,q);
    }
    for (const y of [.105,.648]) k.box("steel",X,y,z+.145,.051,.068,.11,{ ...q,bevel:.018,skip:"" });
  }
  const X=x+w/2+.043;
  rod(k,"brass",[[X,.685,z+.145],[X+.028,.675,z+.145],[X+.034,.605,z+.145],[X+.034,0,z+.145]],.012,{tint:C.brass,steps:2,lm:3});
  k.lathe("brass",X+.023,.687,z+.145,[[.019,0],[.011,.036],[.036,.041],[.036,.059],[0,.06]],12,{tint:C.brass,lm:4});
}

export function fireplace(k: Kit, x: number, z = 0, trim = C.cream) {
  const black=hex("#241e1b"), stone={ tint:hex("#767a78"),lm:15,bevel:.009,skip:"" };
  k.box("soapstone",x,0,z+.432,1.96,.07,.86,stone);
  k.box("oldBrick",x,.07,z+.042,1.72,.87,.084,{tint:mul(black,3),lm:14,skip:"n"});
  for (const s of [-1,1]) {
    k.box("oldBrick",x+s*.696,.07,z+.241,.328,.87,.482,{lm:16,skip:"ntb",bevel:.008});
    k.box("oak",x+s*.82,.07,z+.49,.122,1.073,.07,{tint:trim,lm:10,skip:"nb",bevel:.008});
    k.box("oak",x+s*.82,.07,z+.496,.153,.137,.107,{tint:trim,lm:8,skip:"nb",bevel:.008});
    k.box("steel",x+s*.39,.07,z+.29,.038,.105,.32,{tint:black,lm:6,bevel:.006,skip:"b"});
  }
  k.box("oldBrick",x,.94,z+.241,1.72,.23,.482,{lm:16,skip:"n",off:[0,.87]});
  for (const [y,w,h,d] of [[1.14,1.8,.06,.54],[1.2,1.86,.035,.568],[1.235,1.97,.057,.61]]) k.box("oak",x,y,z+d/2,w,h,d,{tint:trim,skip:"n",bevel:.008,lm:12});
  for (const [y,b] of [[.246,.23],[.246,.372],[.369,.301]]) {
    k.tube("bark",[[x-.46,y,z+b],[x+.457,y,z+b]],.071,10,{tint:hex("#685446"),lm:8});
    if (b===.23) for (const s of [-1,1]) k.lathe("steel",x+s*.39,.105,z+.45,[[.017,0],[.014,.31],[.024,.34],[0,.358]],9,{tint:black,lm:4});
  }
}

export function windsor(k: Kit, x: number,z: number,turn=0,tint=C.walnut) {
  k.at(x,0,z,turn,()=>{
    const q={tint,lm:8};
    for (const s of [-1,1]){
      for (const e of [-1,1]) turned(k,"oak",[s*.232,.00378,e*.216],[s*.158,.436,e*.141],[[.016,0],[.017,.06],[.013,.27],[.02,.37],[.017,.4],[.023,.72],[.018,.92],[.021,1]],9,q);
      k.tube("oak",[[s*.206,.158,-.19],[s*.206,.158,.19]],.012,8,q);
    }
    k.tube("oak",[[-.206,.158,0],[.206,.158,0]],.013,8,q);
    soft(k,"oak",0,.417,0,.472,.047,.439,{...q,e:.65,ev:.44,cap:true,at:([u,y,v])=>[u,y+.012*Math.min(1,Math.abs(u/.23)**2),v]});
    const bow=curve([[-.21,.454,-.126],[-.225,.75,-.186],[-.17,.927,-.237],[0,.983,-.28],[.17,.927,-.237],[.225,.75,-.186],[.21,.454,-.126]],4);
    board(k,"oak",bow,[0,0,1],.033,.036,q);
    for (let i=-3;i<=3;i++){
      const a=i/3;
      turned(k,"oak",[a*.163,.452,-.161+.031*a*a],[a*.172,.976-.06*a*a,-.278+.041*a*a],[[.011,0],[.008,.06],[.011,.26],[.008,.81],[.008,1]],7,q);
    }
  });
}

export function wingChair(k: Kit,x: number,z: number,turn=0,tint=C.fir) {
  k.at(x,0,z,turn,()=>{
    const q={tint,lm:14,e:.34,ev:.43,seg:20,rows:9};
    for (const s of [-1,1]) {
      for (const e of [-1,1]) turned(k,"oak",[s*.324,.002,e*.31],[s*.307,.222,e*.302],[[.025,0],[.024,.13],[.019,.22],[.037,.69],[.034,1]],8,{tint:C.walnut,lm:7});
      soft(k,"woolRug",s*.338,.254,0,.136,.395,.733,q);
      soft(k,"woolRug",s*.351,.545,0,.161,.136,.812,{...q,e:.49});
      soft(k,"woolRug",s*.332,.593,-.244,.113,.52,.392,{...q,e:.61,ev:.67,at:([x,y,z])=>[x,y,z-.13*(y-.61)]});
      rod(k,"linen",[[s*.318,.402,.36],[s*.318,.321,.373],[s*.316,.313,.35],[s*.316,.313,-.21]],.004,{tint:mul(tint,.75),lm:4,steps:3});
    }
    soft(k,"woolRug",0,.174,0,.782,.146,.771,q);
    soft(k,"woolRug",0,.306,.05,.569,.134,.671,{...q,puff:.008,cap:true});
    soft(k,"woolRug",0,.301,-.299,.73,.863,.197,{...q,at:([x,y,z])=>[x,y,z-.15*(y-.31)+.052*(x/.36)**2]});
    for (const i of [-1,0,1]) for (const y of [.68,.87]) soft(k,"woolRug",i*.139,y,-.211-.15*(y-.31)+.008*i*i,.031,.03,.028,{...q,tint:mul(tint,.67),seg:8,rows:4,e:1,pc:true});
  });
}

// Let the braids run round the oval, not straight across it.
export function braidedRug(k: Kit,x: number,z: number,w: number,d: number,tint: RGB=[1,1,1],turn=0) {
  k.at(x,.004,z,turn,()=>{
    const row=(r: number):V3[]=>Array.from({length:49},(_,i)=>[w*r*Math.cos(i*Math.PI/24)/2,0,d*r*Math.sin(i*Math.PI/24)/2]);
    k.grid("braid",[row(0),row(1)],{tint,lm:13,noCast:true});
    const p=k.pieces[k.pieces.length-1], repeats=Math.round(Math.PI*(w+d)/.96);
    for (let i=0;i<98;i++) {p.uv[2*i]=(i%49)*.48*repeats/48;p.uv[2*i+1]=(i<49?0:Math.min(w,d)/2);}
  });
}
