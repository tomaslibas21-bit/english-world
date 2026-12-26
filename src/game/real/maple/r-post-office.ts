// The last two brass screens from the old counter. The grille has a row of little fans along its upper edge.
import type { Kit } from "@/game/real/kit";
import { hex, mul, type RoomSet, type V3 } from "@/game/real/rooms/set";
import { plaque, SERIF } from "@/game/real/rooms/letters";
import { HARBOR as C } from "./in-parts";
import { hydrangeas } from "./in-garden";

const pi = Math.PI, B = { tint:C.brass, lm:4 };
export function grille(k:Kit,x:number,y:number,z:number) {
  k.at(x,y,z,0,()=>{
    const line = (p:V3[], r=.006, pc=false) => k.tube("brass",p,r,pc?5:7,{...B,pc});
    for(const s of [-1,1]) {
      k.lathe("brass",s*.29,0,0,[[.034,0],[.034,.01],[.022,.015],[.02,.06],[.022,.066],[.014,.077]],12,B);
      line([[s*.29,.064,0],[s*.29,.55,0],[s*.28,.574,0],[s*.26,.584,0],[0,.584,0]],.013);
    }
    for(const h of [.082,.158,.51]) line([[-.29,h,0],[.29,h,0]],.008);
    for(let i=-5;i<=5;i++) {
      const u=i*.0475;
      line([[u,.082,0],[u,.51,0]]);
      for(const h of [.112,.48]) k.lathe("brass",u,h,0,[[.006,0],[.012,.008],[.006,.016]],7,{...B,pc:true});
      if(i<5) for(const h of [.158,.51]) line([[u,h,0],[u+.006,h+.026,0],[u+.024,h+.042,0],[u+.041,h+.026,0],[u+.0475,h,0]],.0036,h<.2);
    }
    for(let j=-2;j<=2;j++) {
      const u=j*.097;
      line([[u-.048,.51,0],[u,.576,0],[u+.048,.51,0]],.004);
    }
  });
}

/** The queue runs between iron standards with heavy brass caps. */
export function rope(k:Kit) {
  const pos=[[-2.38,.6],[-.62,.63],[1.1,.6]];
  pos.forEach(([x,z],i)=>{
    k.lathe("steel",x,0,z,[[.17,0],[.17,.019],[.155,.032],[.052,.049],[.032,.073],[.032,.897]],18,{ tint:C.iron,lm:6 });
    k.lathe("brass",x,0,z,[[.068,.046],[.049,.06],[.044,.096],[.032,.109]],16,B);
    k.lathe("brass",x,.85,z,[[.032,0],[.042,.006],[.041,.019],[.036,.025],[.036,.074],[.046,.078],[.046,.087],[.024,.095],[.041,.107],[.045,.13],[.035,.155],[.018,.166],[0,.171]],16,B);
    if(!i) return;
    const [a,b]=pos[i-1];
    const cord=Array.from({length:25},(_,j):V3=>{
      const t=j/24;
      return [a+.034+(x-a-.068)*t,.903-1.42*t*(1-t),b+(z-b)*t];
    });
    k.tube("linen",cord,.022,8,{tint:hex("#192e4c"),lm:8});
    for(const m of [0,23]) k.tube("brass",[cord[m],cord[m+1]],.026,9,B);
    const twist=Array.from({length:201},(_,j):V3=>{
      const t=j/200, a1=t*pi*76, [u,h,v]=cord[Math.min(23,Math.floor(t*24))], f=j===200?1:t*24%1, [p,q,r]=cord[Math.min(24,Math.floor(t*24)+1)];
      return [u+(p-u)*f,h+(q-h)*f+.019*Math.cos(a1),v+(r-v)*f+.019*Math.sin(a1)];
    });
    k.tube("linen",twist,.0045,4,{tint:hex("#304563"),lm:2,pc:true,noCast:true});
  });
}

/** Four square feet, rolled lid, pull and collection card. */
export function mailbox(R:RoomSet,x:number,z:number,rot:number) {
  const {k}=R, blue=hex("#1b4272"), q={tint:blue,lm:10};
  k.at(x,0,z,rot,()=>{
    for(const a of [-1,1]) for(const b of [-1,1]){
      k.box("steel",a*.236,0,b*.202,.074,.022,.074,{tint:C.iron,lm:3});
      k.box("lacquer",a*.236,.022,b*.202,.055,.284,.055,q);
    }
    k.box("lacquer",0,.306,0,.574,.82,.502,{...q,bevel:.018,skip:""});
    const arc=(u:number):V3[]=>Array.from({length:17},(_,j)=>[u,1.108+.225*Math.sin(j*pi/16),.251*Math.cos(j*pi/16)]);
    k.grid("lacquer",[arc(-.287),arc(.287)],{...q,flip:true});
    for(const s of [-1,1]){
      k.poly("lacquer",[s*.287,0,0],[0,0,-s],[0,1,0],arc(0).map(([,h,v]):[number,number]=>[v,h]),[],q);
      k.box("lacquer",0,s<0?.36:.874,0,.584,.024,.512,{...q,bevel:.005,skip:""});
    }
    k.box("rubber",0,.957,.256,.452,.087,.014,{tint:hex("#0a1322"),lm:3,skip:"n"});
    k.box("lacquer",0,1.044,.284,.476,.027,.077,{...q,bevel:.006,skip:"n"});
    k.box("brushed",0,.941,.266,.407,.013,.028,{...B,skip:"n"});
    k.box("lacquer",0,.41,.254,.49,.43,.018,{...q,tint:mul(blue,.89),skip:"n"});
    k.rect("pic",[-.206,.514,.264],[.412,0,0],[0,.238,0],{pic:R.pic(.412,.238,plaque("U.S. MAIL\nCOLLECTION   •   5 p.m.","#f1eee4","#193763",{font:SERIF,size:.4,sub:.145}),640),lm:8,noCast:true});
    k.lathe("brass",.205,.43,.266,[[.013,0],[.013,.028],[0,.028]],9,B);
  });
}

/** The last dusty pink hydrangeas from the yard, in a half barrel by the clock. */
export function barrel(k:Kit) {
  const x=5.85,z=-4.55;
  k.lathe("oak",x,0,z,[[.268,0],[.307,.104],[.33,.34],[.309,.565],[.282,.64],[.263,.64],[.262,.595],[0,.595]],22,{tint:C.walnut,lm:13});
  for(const [h,r] of [[.075,.309],[.3,.334],[.543,.317]]) k.lathe("steel",x,h,z,[[r-.01,0],[r,0],[r,.027],[r-.012,.03]],22,{tint:C.iron,lm:6});
  k.lathe("soil",x,.603,z,[[.264,0],[.263,.03],[.145,.037],[0,.036]],22,{tint:hex("#523c2c"),lm:5});
  hydrangeas(k,x,.118,z,3.8,14,hex("#b07870"));
}
