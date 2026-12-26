// Smaller objects in the galleries. The schooner is built around two brass cradles.
import { type Kit, type V3 } from "@/game/real/kit";
import { hex, mul, type RGB } from "@/game/real/rooms/set";
import { BRASS } from "@/game/real/rooms/furniture";
import { soft } from "@/game/real/rooms/shapes";

const P=Math.PI, walnut=hex("#523626"), oak=hex("#996b40"), iron=hex("#35302a"), ivory=hex("#eddbb6");
export function schooner(k:Kit) {
  const rod=(a:V3,b:V3,r=.006,t=oak)=>k.tube("oak",[a,b],r,6,{tint:t,lm:3});
  const cord=(a:V3,b:V3)=>rod(a,b,.0028,walnut);
  k.box("oak",0,0,0,1.08,.054,.36,{tint:walnut,lm:6,bevel:.01});
  k.box("brass",0,.054,0,1.036,.01,.321,{tint:BRASS,lm:5});
  for(const s of [-1,1])k.lathe("brass",s*.251,.064,0,[[.048,0],[.045,.012],[.019,.028],[.019,.1],[.036,.119]],12,{tint:BRASS,lm:4});
  const bow=(i:number)=>Math.sin(i*P/20), deck=(i:number)=>.405-.054*bow(i);
  for(const s of [-1,1]){
    const side=(v:number)=>Array.from({length:21},(_,j):V3=>{
      const i=s===1?j:20-j;
      return [(i-10)*.071*v+(i-10)*.045*(1-v),deck(i)*v+.163*(1-v),s*.17*bow(i)**.82*v**.63];
    });
    k.grid("oak",[side(0),side(.25),side(.4)],{tint:hex("#92422b"),lm:8});
    k.grid("oak",[side(.4),side(.7),side(.94)],{tint:iron,lm:8});
    k.grid("oak",[side(.94),side(1)],{tint:ivory,lm:6});
    k.tube("oak",side(1),.01,6,{tint:oak,lm:4});
    for(let i=3;i<19;i+=2)rod([.071*(i-10),deck(i),s*.17*bow(i)**.82],[.071*(i-10),deck(i)+.04,s*.17*bow(i)**.82],.004);
    k.tube("brass",side(1).map(([x,y,z]):V3=>[x,y+.04,z]),.004,5,{tint:BRASS,lm:2});
  }
  k.grid("oak",[1,-1].map(s=>Array.from({length:21},(_,i):V3=>[(i-10)*.071,deck(i),s*.17*bow(i)**.82])),{tint:oak,lm:8});
  k.box("oak",.318,.359,0,.15,.08,.113,{tint:ivory,lm:7});
  k.box("oak",.318,.439,0,.168,.014,.134,{tint:walnut,lm:4});
  rod([-.51,.389,0],[-.915,.493,0],.014);
  const sail=(a:V3,b:V3,c:V3,d:V3,tint:RGB)=>{
    const rows=Array.from({length:10},(_,i)=>{
      const v=i/9;
      return Array.from({length:11},(_,j):V3=>{
        const u=j/10;
        return [0,1,2].map(axis=>(a[axis]*(1-u)+b[axis]*u)*(1-v)+(c[axis]*(1-u)+d[axis]*u)*v+(axis===2?.077*Math.sin(u*P)*Math.sin(v*P)+.007*Math.sin(u*P*5):0)) as V3;
      });
    });
    k.grid("linen",rows,{tint,lm:8});
    for(const i of [2,5,8])k.tube("linen",rows.map(row=>row[i]),.0019,4,{tint:mul(tint,.61),lm:.4});
  };
  for (const [x,H,w] of [[-.277,1.198,.404],[.15,1.382,.518]]) {
    rod([x,.351,0],[x-.025,H,0],.014);
    rod([x,.48,0],[x+w,.45,0],.009);
    rod([x-.018,H-.26,0],[x+w*.83,H-.1,0],.008);
    sail([x+.01,.488,0],[x+w,.461,0],[x-.01,H-.265,0],[x+w*.82,H-.108,0],ivory);
    sail([x-.01,H-.247,0],[x+w*.69,H-.117,0],[x-.019,H-.03,0],[x-.018,H-.028,0],mul(ivory,.84));
    for(const s of [-1,1])for(const q of [-1,1])cord([x+q*.087,.386,s*.15],[x-.018,H-.26,0]);
    cord([x-.025,H,0],[x+w,.45,0]);
  }
  sail([-.867,.496,0],[-.48,.46,0],[-.3,1.163,0],[-.3,1.163,0],ivory);
  sail([-.613,.433,0],[-.295,.452,0],[-.3,1.064,0],[-.3,1.064,0],mul(ivory,.8));
  cord([-.914,.492,0],[-.302,1.198,0]);cord([-.302,1.198,0],[.125,1.382,0]);
  cord([.125,1.382,0],[.697,.433,0]);
  k.grid("linen",[[[.123,1.31,0],[.207,1.322,.022],[.293,1.345,.005]],[[.123,1.38,0],[.213,1.383,.022],[.293,1.345,.005]]],{tint:hex("#943529"),lm:2});
}

export function sextant(k:Kit) {
  const bar=(path:V3[],r=.009)=>k.tube("brass",path,r,7,{tint:BRASS,lm:4});
  k.box("oak",0,0,0,.435,.048,.172,{tint:walnut,lm:7,bevel:.006});
  const point=(a:number,r:number):V3=>[Math.sin(a)*r,.434-Math.cos(a)*r,.005];
  for(const rad of [.349,.372,.226])bar(Array.from({length:24},(_,i)=>point(i*.056-.644,rad)),.011);
  for(let i=-1;i<=1;i++)bar([point(i*.644,.374),[0,.434,.005]],.014);
  bar([[0,.436,.029],[.125,.058,.029]],.009);
  for(const x of [-.126,.126])bar([[x,.046,0],[x,.108,0]],.016);
  bar([[-.17,.264,.017],[.23,.283,.017]],.023);
  bar([[.211,.282,.017],[.236,.284,.017]],.032);
  k.box("brass",0,.416,0,.073,.043,.07,{tint:BRASS,lm:5,bevel:.004});
  k.box("steel",.116,.225,.02,.023,.12,.064,{tint:iron,lm:6});
}
export function rope(k:Kit,x:number,y:number,z:number,r:number) {
  for(let j=0;j<3;j++)k.tube("linen",Array.from({length:26},(_,i):V3=>{
    const a=2*P*i/25;
    return [x+r*Math.cos(a),y+.015+.029*j,z+r*Math.sin(a)];
  }),.015,6,{tint:mul(ivory,.65+.1*j),lm:4});
}
export function lamp(k:Kit) {
  k.lathe("brass",0,0,0,[[.1,0],[.103,.026],[.08,.043],[.096,.076],[0,.09]],16,{tint:BRASS,lm:4});
  k.lathe("gloss",0,.088,0,[[.061,0],[.083,.062],[.057,.195]],16,{tint:hex("#d6b77c"),lm:6});
  k.lathe("brass",0,.274,0,[[.098,0],[.092,.022],[.046,.043],[.044,.101],[.058,.114],[0,.128]],18,{tint:BRASS,lm:6});
  for(const s of [-1,1])k.tube("brass",[[s*.063,.044,0],[s*.105,.091,0],[s*.105,.243,0],[s*.042,.315,0]],.011,7,{tint:BRASS,lm:3});
  k.tube("steel",Array.from({length:16},(_,i):V3=>[.115*Math.cos(i*P/15),.255+.224*Math.sin(i*P/15),0]),.006,6,{tint:iron,lm:3});
}
export function wheel(k:Kit) {
  k.box("oak",0,0,0,.268,.044,.18,{tint:oak,lm:5});
  k.box("brass",0,.044,-.05,.047,.231,.06,{tint:BRASS,lm:6});
  const point=(a:number,r:number,z=0):V3=>[r*Math.cos(a),.283+Math.sin(a)*r,z];
  for(let i=0;i<8;i++){
    const a=i*P/4;
    k.tube("oak",[point(a,0),point(a,.223)],.011,7,{tint:oak,lm:3});
    k.tube("oak",[point(a,.181),point(a,.215)],.016,6,{tint:walnut,lm:3});
  }
  for(const z of [-.016,.016])k.tube("brass",Array.from({length:33},(_,i)=>point(i*P/16,.166,z)),.005,6,{tint:BRASS,lm:3});
  k.tube("oak",Array.from({length:33},(_,i)=>point(i*P/16,.166)),.018,8,{tint:walnut,lm:4});
  soft(k,"brass",0,.241,0,.085,.087,.094,{tint:BRASS,lm:4,seg:12,rows:6,e:.65});
}

export function port(k:Kit) {
  // A wharf and a row of clapboard sheds, with a white steeple behind them.
  k.box("lacquer",0,0,0,2.2,.018,1.51,{tint:hex("#456774"),lm:8});
  k.box("oak",0,.018,.221,2.18,.032,1.044,{tint:hex("#757141"),lm:8});
  for(let i=0;i<3;i++){
    const x=i*.57-.64;
    k.box("oak",x,.018,-.486,.156,.041,.37,{tint:oak,lm:4});
    for(const s of [-1,1]){
      soft(k,"oak",x+s*.144,.018,-.48,.082,.041,.244,{tint:s>0?ivory:walnut,lm:4,e:.85,seg:10,rows:4});
      k.tube("oak",[[x+s*.144,.045,-.48],[x+s*.144,.234,-.48]],.004,5,{tint:oak,lm:1});
    }
  }
  for(let i=0;i<7;i++)for(let j=0;j<3;j++){
    const x=-.9+i*.298,z=j*.331-.139,h=.092+(i*17+j*31)%6*.017,church=i===4&&j===2;
    const c=[ivory,hex("#974533"),hex("#6d786e"),hex("#d69851")][(i+j)%4];
    k.box("oak",x,.05,z,.211,h,.188,{tint:c,lm:6});
    for(const s of [-1,1]){
      k.grid("linen",[[[x-.116,.05+h,z+s*.108],[x+.116,.05+h,z+s*.108]],[[x-.116,.114+h,z],[x+.116,.114+h,z]]],{tint:iron,lm:5});
      k.grid("linen",[[[x+s*.105,.05+h,z-.096],[x+s*.105,.05+h,z+.096]],[[x+s*.105,.114+h,z],[x+s*.105,.114+h,z]]],{tint:c,lm:4});
      for(let f=-1;f<=1;f++)k.box("lacquer",x+f*.062,h-.01,z+s*.094,.031,.041,.002,{tint:iron,lm:2});
    }
    if(church){
      k.box("oak",x,.1+h,z,.074,.105,.07,{tint:ivory,lm:5});
      k.lathe("steel",x,.205+h,z,[[.061,0],[0,.134]],4,{tint:iron,lm:4});
    }
  }
}
