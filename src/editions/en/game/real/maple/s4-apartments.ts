// The corner of Maple and Oak. A shop and the door to the flats share the front wall.
import { rng, type Kit, type V3 } from "@/game/real/kit";
import { hex, mul } from "@/game/real/street";
import { aerial, mono, scooter } from "@/game/real/town/lived";
import type { Lot } from "@/game/real/town/plan";
import { PAINT as P, chimney, door, front, sign, wallLamp, type Opening } from "./house";
import { pumpkin } from "./garden";
import { drain, stringCourse, windowBay } from "./s4-masonry";

const metal=hex("#212124"),white=hex(P.white);
const levels=[3.78,6.83,9.88,12.93];

// The stairs rise in the outer half. Leave a passage between the stairs and the windows.
function escape(k:Kit,x:number) {
  const rod=(a:V3,b:V3,r=.018,small=false)=>k.tube("steel",[a,b],r,4,{tint:metal,lm:1.6,fine:small});
  const bar=(x:number,y:number,z:number,w:number,h:number,d:number,skip="")=>
    k.box("steel",x,y,z,w,h,d,{lm:2,tint:metal,skip});
  k.at(x,0,0,0,()=>{
    for(const [j,y] of levels.entries()) {
      for(const z of [.08,.66,1.505]) bar(0,y-.132,z,7.14,.134,.061);
      for(const t of [-3.528,-2.085,2.085,3.528]) {
        bar(t,y-.127,.756,.072,.126,1.47);
        if(!j && x<10 && t>0) continue;
        bar(t,y-.85,.063,.078,.812,.105,"n");
        rod([t,y-.79,.08],[t,y-.1,1.33],.042);
      }
      for(let i=0;i<36;i++) {
        const t=(i-17.5)*.198, d=j===0||Math.abs(t)>2.07?1.46:.617;
        bar(t,y-.014,d/2+.033,.145,.032,d);
      }
      for(const s of [-1,1]) {
        rod([s*3.54,y+1,0],[s*3.54,y+1,1.5],.027);
        for(let i=0;i<9;i++) rod([s*3.54,y,i*.166],[s*3.54,y+1,i*.166],.018,i%4!==0);
      }
      for(const h of [.121,1]) bar(0,y+h,1.51,7.14,.043,.045);
      for(let i=0;i<=42;i++) {
        const t=(i-21)*.169;
        rod([t,y,1.51],[t,y+1,1.51],i%7===0?.025:.014,i%7!==0);
      }
      if(!j) continue;
      k.at(0,y-3.05,1.069,j%2?0:Math.PI,()=>{
        const n=15,l=4.18, H=3.05;
        for(const z of [-.358,.358]) {
          rod([-l/2,0,z],[l/2,H,z],.07);
          rod([-l/2,.927,z],[l/2,H+.927,z],.023);
          for(let i=0;i<=n;i+=3) {
            const t=(i/n-.5)*l,h=i*H/n;
            rod([t,h,z],[t,h+.927,z],.018);
          }
        }
        for(let i=1;i<=n;i++) bar(((i-.5)/n-.5)*l,H*i/n-.054,0,.259,.055,.72);
      });
    }
    // A retracted drop ladder at the west end of the bottom landing.
    for(const t of [2.67,3.28]) rod([t,2.814,1.579],[t,5.697,1.579],.033);
    for(let i=0;i<=10;i++) rod([2.67,2.875+i*.27,1.579],[3.28,2.875+i*.27,1.579]);
    for(const y of [3.7,4.78]) bar(2.975,y-.029,1.54,.786,.06,.134);
  });
}

function appleBox(k:Kit,x:number,y:number,z:number,seed:number,full=true) {
  const r=rng(seed),wood=hex("#936740");
  k.at(x,y,z,seed%2?.058:-.037,()=>{
    for(const s of [-1,1]) for(const q of [-1,1]) k.box("wood",s*.315,0,q*.205,.043,.375,.047,{lm:2,tint:wood,skip:"b"});
    k.box("wood",0,0,0,.68,.039,.461,{lm:3,tint:mul(wood,.79)});
    for(let i=0;i<3;i++) for(const s of [-1,1]){
      k.box("wood",0,.02+i*.119,s*.244,.723,.108,.028,{lm:4,tint:mul(wood,.73+.33*r()),skip:""});
      k.box("wood",s*.349,.018+i*.119,0,.026,.107,.46,{lm:3,tint:mul(wood,.71+.29*r()),skip:""});
    }
    if(!full) return;
    k.box("wood",0,.04,0,.618,.229,.39,{lm:2,tint:hex("#552619"),skip:"b"});
    for(let i=0;i<6;i++) for(let j=0;j<4;j++) {
      const t=(i-2.5)*.099+.008*r(),v=(j-1.5)*.097+.006*r();
      const c=hex(r()>.3?"#982923":"#c5502d");
      k.lathe("gloss",t,.269,v,[[.025,0],[.049,.048],[.047,.078],[.024,.091],[0,.082]],7,{tint:mul(c,.64+.48*r()),lm:1.5});
      k.tube("wood",[[t,.351,v],[t+.011,.373,v]],.004,4,{tint:wood,lm:.6,pc:true,fine:true});
    }
    for(let i=1;i<5;i++) for(let j=1;j<3;j++)
      k.lathe("gloss",(i-2)*.098-.047,.338,(j-1.5)*.097,[[.023,0],[.048,.043],[.043,.078],[.023,.089],[0,.082]],7,
        {tint:hex(i%2?"#a4301e":"#c04d2c"),lm:2});
  });
}

// Keep the opening and both steps. Two small lights flank the glazed door.
function grocery(k:Kit) {
  const c=hex(P.pine);
  k.at(6.9,.4,0,0,()=>{
    door(0,1.168,2.4,P.green,true,0,P.cream).fit!(k);
    for(const s of [-1,1]) {
      const t=s*1.292;
      k.at(t,.266,0,0,()=>windowBay(0,0,1.178,1.946,P.cream,3,4).fit!(k));
      k.box("trim",t,0,-.047,1.337,.256,.236,{tint:c,lm:4});
      k.box("trim",t,.036,.087,.966,.151,.039,{tint:mul(c,1.44),lm:3,skip:"n"});
      for(const u of [.682,1.954]) {
        k.box("trim",s*u,0,.019,.182,2.437,.321,{lm:5,tint:hex(P.cream),skip:"nbt"});
        k.box("trim",s*u,0,.175,.219,.23,.073,{lm:4,tint:white,skip:"n"});
      }
    }
    k.box("trim",0,2.364,.081,4.23,.113,.291,{lm:5,tint:white,skip:"n"});
  });
  k.box("hammered",6.9,0,.32,1.5,.2,.62,{lm:6,bevel:.015});
  k.box("hammered",6.9,.2,.16,1.5,.2,.32,{lm:5,bevel:.015});
  k.box("trim",6.9,2.852,.073,4.217,.651,.151,{tint:hex(P.cream),lm:5,skip:"n"});
  sign(k,6.9,2.874,4.06,.598,"Maple Grocery",P.pine,P.gilt,.178);
  wallLamp(k,6.9,3.448);
  for(const [x,z,n] of [[4.83,.479,3],[5.603,.489,2],[5.142,1.053,1]])
    for(let j=0;j<n;j++) appleBox(k,x,j*.375,z,n,j===n-1 && n!==2);
  pumpkin(k,5.55,.465,1.32,.75);
  pumpkin(k,5.81,.988,.91,0);
  mono(k,8.25,.75,-.3,hex("#963d2f"));
  scooter(k,2,1.2,.25,hex("#ac342c"),{box:hex("#d69a36")});
}

export function apartments(k:Kit,b:Lot) {
  const {w,d,h,door:x}=b;
  function wall(length:number,bays:number[],low:Opening[],street=false) {
    const upper=levels.flatMap(y=>bays.map(t=>windowBay(t,y+.342,1.31,1.827,P.white,3,4)));
    front(k,length,h,[...low,...upper],{mat:"redbrick",base:.668,brackets:street,eaves:P.cream,lm:8});
    for(const y of [3.197,9.297,15.397]) stringCourse(k,length,y);
  }
  wall(w,[2.28,6.53,9.763,12.237,15.47,19.72],[
    windowBay(2.3,.93,1.75,1.712,P.white,4,4),
    {x:6.9,y:.4,w:3.8,h:2.4},door(x,1.9,2.8,P.green,true),
    windowBay(15.4,.93,1.72,1.71),windowBay(19.7,.93,1.72,1.71)
  ],true);
  grocery(k);
  escape(k,4.27);
  escape(k,w-4.27);
  k.box("hammered",x,-.02,.62,2.5,.1,1,{lm:7,bevel:.015});
  sign(k,x,2.984,3.349,.466,b.name!,P.ink,P.gilt,.101);
  wallLamp(k,9.616,2.43,true);
  k.box("steel",12.35,1.236,.047,.216,.393,.094,{tint:metal,lm:4,skip:"n"});
  for(let i=0;i<10;i++) k.box("lampBrass",12.312+i%2*.075,1.279+Math.floor(i/2)*.072,.097,.04,.031,.013,{lm:1,tint:hex(P.brass),fine:true});
  k.box("steel",13.15,1,.087,.95,.72,.161,{tint:metal,lm:4,skip:"n"});
  for(let i=0;i<20;i++) {
    const t=12.776+(i%5)*.186, y=1.032+Math.floor(i/5)*.17;
    k.box("steel",t,y,.174,.175,.157,.021,{tint:hex("#68645a"),lm:2,skip:"n"});
    k.box("steel",t,y+.105,.191,.11,.022,.015,{tint:metal,lm:1,skip:"n",fine:true});
  }
  for(const s of [-1,1]) k.at(s>0?w:0,0,s>0?0:-d,s*Math.PI/2,()=>{
    wall(d,[2.09,5.08,8.02,10.96,15.72],[windowBay(2.09,1,1.31,1.655),windowBay(15.72,.92,1.41,1.735)]);
    drain(k,9.42,h);
    sign(k,5.624,1.238,2.699,.945,"Maple Street|Apartments",P.ink,P.gilt,.077);
  });
  k.at(w,0,-d,Math.PI,()=>{
    wall(w,[1.91,5.48,9.11,12.89,16.52,20.09],[door(11,1.2,2.3,P.pine),windowBay(4.4,1.13),windowBay(17.6,1.13)]);
    drain(k,7.23,h);
    drain(k,14.77,h);
    wallLamp(k,12.06,2.42,true);
  });
  k.rect("slate",[0,h,0],[w,0,0],[0,0,-d],{lm:2});
  for(const u of [1.71,w-1.71]) chimney(k,u,h,-8.71,1.71,1.19);
  aerial(k,10.8,h,-13.8);
}
