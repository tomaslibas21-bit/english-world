// At the fish counter. Like rooms/marisco the fish lie on a bed of ice, with their heads to the left.
import { rng, type Kit, type V3 } from "@/game/real/kit";
import { hex, mul, type RGB } from "@/game/real/rooms/set";
import { lobster as shell, oyster, rawFish } from "@/game/real/rooms/marisco";
import { ice } from "@/game/real/rooms/eat";
import { soft, rod } from "@/game/real/rooms/shapes";

export function lobster(k: Kit,x: number,y: number,z: number,turn=0,size=1,boiled=false) {
  const tint = hex(boiled ? "#c33e24" : "#583e32");
  k.at(x,y,z,turn,()=>{
    shell(k,0,0,0,0,tint);
    // The local lobster has a large crusher and a finer cutting claw.
    for (const s of [-1,1]) {
      const t=mul(tint,s<0?1.32:1.13), w=s<0 ? .069 : .054;
      k.tube("caparazon",[[-.101,.022,s*.025],[-.103,.014,s*.083],[-.15,.019,s*.106],[-.189,.023,s*.097]],u=>.011+u*.005,8,{tint:t,lm:6});
      soft(k,"caparazon",-.202,.002,s*.098,.094,.038,w,{tint:t,lm:10,e:.79,seg:14,rows:7});
      for (const e of [-1,1]) k.tube("caparazon",[[-.222,.02,s*.098+e*w*.23],[-.257,.019,s*.099+e*w*.27],[-.285,.015,s*.095+e*.006]],u=>.014-.011*u,8,{tint:mul(t,1.14),lm:7});
    }
  },size);
}
function catchOfDay(k: Kit,x: number,y: number,z: number,turn: number,l: number,cod: boolean) {
  const back=hex(cod?"#6f6748":"#3f5055"),dark=hex("#263233"),r=rng(cod?8:17);
  k.at(x,y-.001*l,z,turn,()=>{
    rawFish(k,0,0,0,0,1,back,hex("#d4d0be"),{slim:cod ? .98 : .89});
    if (cod) {
      rod(k,"escama",[[-.478,.012,.02],[-.495,.008,.031],[-.501,.004,.064]],.003,{tint:hex("#dbccab"),lm:2});
    } else soft(k,"gloss",-.248,.058,-.039,.042,.008,.023,{tint:dark,e:.93,seg:9,rows:4,lm:5});
    // A lateral line and broken flecks on the back of a cod.
    const flank=(t: number,u: number):V3=>{
      const v=t*10,i=Math.floor(v), interp=(a: number[])=>a[i]+(a[i+1]-a[i])*(v-i);
      const h=interp([.01,.04,.058,.068,.071,.067,.056,.042,.028,.018,.011]);
      const w=interp([.012,.066,.107,.13,.136,.13,.114,.09,.062,.041,.034]);
      return [t*.86-.5,h*Math.cos(u)+.002,-w*Math.sin(u)*(cod ? .98 : .89)];
    };
    k.tube("escama",Array.from({length:15},(_,j)=>flank(.217+j*.053,.29+.1*Math.sin(j*.53))),.0024,4,{tint:cod?hex("#ccbc94"):dark,lm:3});
    if (cod) for (let j=0;j<44;j++){
      const [u, v, w] = flank(.22+r()*.61,.48+r()*.66);
      soft(k,"escama",u,v-.004,w,.009+r()*.008,.009,.009,{tint:mul(back,.37),seg:5,rows:3,lm:2,pc:j>16});
    }
  },l);
}
export const cod=(k: Kit,x: number,y: number,z: number,turn=0,length=.51)=>catchOfDay(k,x,y,z,turn,length,true);
export const haddock=(k: Kit,x: number,y: number,z: number,turn=0,length=.43)=>catchOfDay(k,x,y,z,turn,length,false);
export function oystersOnIce(k: Kit,x: number,y: number,z: number,turn=0) {
  k.at(x,y,z,turn,()=>{
    const rim={tint:hex("#b7bdc1") as RGB,lm:8,bevel:.003,skip:""};
    k.box("brushed",0,0,0,.49,.038,.34,rim);
    for (const e of [-1,1]) {
      k.box("brushed",e*.241,.038,0,.008,.034,.34,rim);
      k.box("brushed",0,.038,e*.166,.474,.034,.008,rim);
    }
    ice(k,0,.051,0,.478,.324);
    for (let i=0;i<12;i++) oyster(k,-.17+i%4*.113,.062,-.105+Math.floor(i/4)*.105,(i%3)*.33-.3,.92,9+i);
  });
}
