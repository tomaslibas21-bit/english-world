// Short rooms seen from the street. These stay on the building side of
// the threshold, behind the existing door hardware and lettering.
import type { Kit } from "@/game/real/kit";
import { hex } from "@/game/real/street";
import { PAINT as P, sign } from "./house";

export type Lobby="station"|"airport"|"clinic"|"rental"|"gas"|"sproutly";

export function lobby(k:Kit,kind:Lobby,w:number,h:number) {
  const transit=kind==="station" || kind==="airport", gas=kind==="gas", mill=kind==="sproutly";
  const W=w+.86, D=transit?3.29:2.5, H=h+.08, x=W/2;
  const wood=hex(kind==="station"?"#945e3e":"#c2996d");
  const accent=hex(({station:P.pine,airport:P.navy,gas:"#902d28",clinic:"#527a78",rental:P.green,sproutly:"#31493e"})[kind]);
  const paint=hex(kind==="clinic"?"#e8f4ec":transit?"#f9e5bc":"#e7dacc"), trim=hex(P.white);
  const brass=hex(P.brass), frame=hex(P.ink);
  k.rect(mill || kind==="station"?"wood":"hammered",[-x,.006,-.104],[W,0,0],[0,0,.104-D],
    {lm:5,tint:kind==="clinic"?[.88,.97,.94]:[.91,.86,.75]});
  k.rect("trim",[-x,H,-D],[W,0,0],[0,0,D-.106],{lm:3,tint:trim});
  k.rect(mill?"redbrick":"trim",[-x,0,-D],[W,0,0],[0,H,0],{lm:5,tint:paint});
  for(const s of [-1,1]) {
    k.rect("trim",[s*x,0,-D],[0,0,D-.11],[0,H,0],{lm:4,tint:paint,flip:s<0});
    k.box("trim",s*(x-.027),0,(-D-.13)/2,.049,.94,D-.13,{tint:accent,lm:3,skip:"bt"});
    k.box("wood",s*(x-.047),.94,(-D-.13)/2,.09,.078,D-.13,{tint:wood,lm:2});
  }
  k.box("trim",0,0,-D+.027,W,.937,.054,{tint:accent,lm:3,skip:"nbt"});
  k.box("wood",0,.943,-D+.054,W,.077,.11,{tint:wood,lm:2,skip:"n"});
  if(transit) {
    for(const s of [-1,1]) {
      const t=s*W*(kind==="airport"?.41:.283); // (clear of the lettering)
      k.tube("lampBrass",[[t,H,-1.47],[t,2.52,-1.47]],.016,6,{lm:1,tint:brass});
      k.lathe("lampBrass",t,2.415,-1.47,[[.237,0],[.226,.06],[.063,.11],[.036,.15],[0,.16]],10,{lm:2,tint:brass});
      k.lathe("milk",t,2.415,-1.47,[[0,-.114],[.152,-.082],[.222,-.016],[.237,0]],10,{lm:2,tint:[1.49,1.14,.72]});
    }
  } else {
    k.box("steel",0,H-.084,-1.44,1.3,.085,.38,{tint:trim,lm:2,skip:"t"});
    k.box("milk",0,H-.103,-1.44,1.2,.02,.28,{tint:[1.29,1.17,.92],lm:1,skip:"t"});
  }
  if(gas || mill) {
    // Packaged goods at the store, ring binders and sample cartons at the mill.
    const palette=(gas?["#ae3f28","#db9224","#427270","#e6d9bb","#40587f"]:[P.pine,P.cream,P.blue,P.sage]).map(c=>hex(c));
    for(const s of [-1,1]) {
      k.box("wood",s*(x-.146),.006,-D+.342,.072,2.067,.45,{lm:2,tint:wood,skip:"b"});
    }
    for(let i=0;i<4;i++) {
      const y=.43+.42*i;
      k.box("wood",0,y,-D+.341,W-.364,.059,.445,{tint:wood,lm:2,skip:"ew"});
      // In the mill the top shelf, above the strip on the door, shows
      // what the people inside make. Keep the lettering clear of the mullion.
      if(mill && i===3) {
        k.at(-.83,y+.059,-D+.38,0,()=>sign(k,0,0,1.31,.326,"Soil sensors",P.green,P.white));
        for(const a of [.49,1.12]) {
          k.lathe("clay",a,y+.059,-D+.34,[[.104,0],[.151,.179],[.16,.183],[.16,.209]],9,{tint:hex("#b65d3b"),lm:2});
          k.lathe("clay",a,y+.268,-D+.34,[[.16,0],[0,0]],9,{tint:hex("#412d20"),lm:2});
          k.box("trim",a,y+.267,-D+.34,.081,.151,.046,{tint:trim,lm:2,skip:"b"});
          k.rect("trim",[a-.026,y+.357,-D+.315],[.052,0,0],[0,.041,0],{tint:accent,lm:1});
        }
        continue;
      }
      for(let j=0;j<7;j++) {
        if(mill && (i===0 && j===1 || i===1 && j===5 || i===2 && j===3)) continue;
        const a=(j-3)*(W-.46)/7, width=(W-.54)/7-.031, height=.182+.061*((i+j*j)%3);
        k.box("trim",a,y+.059,-D+.326,width,height,.268,{lm:2,tint:palette[(i*3+j)%palette.length],skip:"nb"});
        if(mill) k.rect("trim",[a-width*.35,y+.068+height*.48,-D+.464],[width*.56,0,0],[0,.068,0],{lm:1,tint:trim});
        if(gas) k.rect("trim",[a-width*.4,y+.116,-D+.464],[width*.8,0,0],[0,.073,0],{lm:1,tint:trim,fine:true});
      }
    }
    return;
  }
  const pos=kind==="station"?-.42:W*.122, width=transit?W*.61:W*.64;
  k.box("trim",pos,.007,-D+1.026,width,1.016,.498,{lm:4,tint:accent,skip:"bt"});
  k.box("wood",pos,1.023,-D+1.026,width+.132,.079,.628,{lm:4,tint:wood,skip:""});
  for(let i=0;i<=4;i++) k.box("wood",pos+(i/4-.5)*(width-.093),.07,-D+1.297,.071,.932,.044,{lm:2,tint:wood,skip:"n"});
  k.box("steel",pos+.22,1.102,-D+.982,.072,.191,.11,{lm:1,tint:frame});
  k.box("steel",pos+.22,1.254,-D+.982,.504,.31,.053,{lm:2,tint:frame});
  if(kind==="station") {
    // A brass ticket grille, with a clear speaking opening above the shelf.
    for(const s of [-1,1]) {
      k.box("wood",pos+s*.78,1.102,-D+1.029,.107,1.233,.13,{tint:wood,lm:3});
      for(let i=0;i<4;i++) {
        const t=pos+s*(.271+i*.13);
        k.box("lampBrass",t,1.102,-D+1.055,.019,1.18,.019,{tint:brass,lm:1});
      }
    }
    k.at(pos,2.185,-D+1.083,0,()=>sign(k,0,0,1.856,.367,"Ticket Office",P.pine,P.gilt));
  } else if(kind==="rental") {
    // Key hooks and their colour tags are on the staff side.
    k.box("wood",0,1.21,-D+.049,1.72,.929,.096,{tint:wood,lm:3,skip:"n"});
    for(let i=0;i<13;i++) {
      const x=(i%7-3)*.214,y=1.88-Math.floor(i/7)*.38;
      k.box("lampBrass",x,y,-D+.122,.04,.067,.067,{lm:1,tint:brass});
      if(i%4) k.box("trim",x,y-.144,-D+.135,.091,.164,.021,{lm:1,tint:i%2?trim:accent});
    }
  } else if(kind==="airport") {
    // Put the space between the words behind the centre bar of the doors.
    k.at(-.22,2.013,-D,0,()=>sign(k,0,0,3.376,.568,"Baggage Claim",P.navy,P.white));
  } else {
    k.box("trim",0,1.48,-D+.058,.226,.754,.076,{lm:2,tint:accent,skip:"n"});
    k.box("trim",0,1.747,-D+.061,.757,.22,.076,{lm:2,tint:accent,skip:"n"});
  }
}
