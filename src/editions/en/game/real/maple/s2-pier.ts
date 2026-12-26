import type { Kit, RGB, V3 } from "@/game/real/kit";
import { hex, mul } from "@/game/real/street";
import { SIGNS } from "@/game/real/town/parts";
import { PAINT as P, gable, wallLamp } from "./house";

const white=hex(P.white), blue=hex(P.navy), rope=hex("#cbb796"), grey=hex("#95a0a1");
const oak=hex("#90634a"), iron=hex("#363a39");
const tau=Math.PI*2;

// The line goes through each wooden float and comes back over the hook.
export function floats(k:Kit,x:number,y:number,z:number,n:number){
  const colors=["#ae3f29","#dda452","#476f73","#284264"];
  for(let i=0;i<n;i++){
    const t=x+(i-(n-1)/2)*.247, drop=.223+(i*7%5)*.064, c=hex(colors[i%4]);
    k.tube("steel",[[t,y,z],[t,y,z+.147],[t,y+.053,z+.152]],.014,5,{tint:iron,lm:1});
    k.tube("rope",[[t-.029,y-drop,z+.145],[t-.016,y+.015,z+.097],[t+.014,y+.018,z+.097],[t+.029,y-drop,z+.145]],.011,5,{lm:1,tint:rope});
    k.lathe("trim",t,y-drop-.52,z+.145,[[.048,0],[.048,.095],[.103,.14],[.109,.319]],9,{tint:c,lm:3});
    k.lathe("trim",t,y-drop-.201,z+.145,[[.109,0],[.109,.103],[.068,.2],[0,.211]],9,{tint:white,lm:3});
    k.lathe("trim",t,y-drop-.169,z+.145,[[.117,0],[.117,.03]],9,{tint:blue,lm:1});
  }
}

function pot(k:Kit,x:number,y:number,z:number){
  const w=.95,d=.51,h=.411;
  const slat=(u:number,v:number,t:number,l:number,a:number,b:number)=>
    k.box("drift",x+u,y+v,z+t,l,a,b,{tint:[.83,.72,.56],skip:"",lm:2});
  for(const s of [-1,1]){
    for (const t of [-1,1]) slat(s*.448,.032,t*.219,.04,.349,.042);
    for(const v of [0,.38]) slat(0,v,s*.23,w,.031,.05);
    for(const u of [-.47,-.15,.16,.47]) {
      slat(u,.004,s*.23,.024,.4,.037);
      slat(u,s<0?.035:.349,0,.03,.021,d);
    }
  }
  // Mesh runs round the bent hoops. Leave a funnel in one end.
  k.with({fine:true,noCast:true,lm:1},()=>{
    for(let i=-9;i<=9;i++){
      const u=x+i*.048;
      k.tube("steel",[[u,y+.04,z-.224],[u,y+.378,z-.224],[u,y+.378,z+.224],[u,y+.04,z+.224]],.0048,4,{tint:iron,pc:i%2!==0});
    }
    for(const s of [-1,1]) for(let i=1;i<=6;i++){
      const Q=z+s*.221;
      k.tube("steel",[[x-.46,y+i*.054,Q],[x+.46,y+i*.054,Q]],.005,4,{tint:iron});
      k.tube("steel",[[x-.46,y+.376,z+s*i*.032],[x+.46,y+.376,z+s*i*.032]],.004,4,{tint:iron,pc:true});
    }
    for(let i=0;i<13;i++){
      const a=i/13*tau;
      k.tube("rope",[[x+.466,y+h/2+.18*Math.cos(a),z+.222*Math.sin(a)],[x+.19,y+h/2+.079*Math.cos(a),z+.079*Math.sin(a)]],.006,4,{tint:rope});
    }
  });
}

function coil(k:Kit,x:number,y:number,z:number){
  for(let j=0;j<5;j++){
    const r=.215+.009*Math.sin(j*3),h=y+.022+j*.037;
    k.tube("rope",Array.from({length:17},(_,i):V3=>{
      const a=tau*i/16;
      return [x+r*Math.cos(a)+.012*j,h+.01*Math.sin(2*a+j),z+r*Math.sin(a)];
    }),.021,5,{lm:2,tint:rope});
  }
  k.tube("rope",[[x+.265,y+.171,z],[x+.306,y+.058,z+.048],[x+.39,y+.021,z+.235],[x+.5,y+.022,z+.28]],.019,5,{tint:rope,lm:1});
}

// Post positions also set the width of the ways through the restaurant.
const bays=[[.15,3.8,7.55,10.45,14.2,17.85],[.15,3.6,7.2,11.85],[.15,5.1,9.4,13.7,17.85],[.15,4.1,8,11.85]];
const height=3.72, rise=2.64;
export const under=(_x:number,z:number)=>height+rise*(1-Math.abs(6+z)/6);

export function pierHouse(k:Kit){
  const head=3.18;
  for(const [side,[x,z,w]] of [[0,0,18],[18,0,12],[18,-12,18],[0,-12,12]].entries()) k.at(x,0,z,side*Math.PI/2,()=>{
    const line=bays[side];
    k.box("trim",w/2,head,-.151,w-.04,height-head,.25,{tint:white,lm:5,skip:"t"});
    for(const [i,t] of line.entries()){
      if(i<line.length-1){
        k.box("trim",t,0,-.15,.24,head,.24,{tint:white,lm:5,skip:"bt"});
        k.box("trim",t,.012,-.15,.271,.293,.277,{tint:white,lm:3});
        k.box("trim",t,3.037,-.15,.299,.143,.302,{tint:white,lm:3,skip:"t"});
        const a=t+.12, b=line[i+1]-.12, l=b-a, m=(a+b)/2;
        const entry=side===0 && i===2, kitchen=(side===1 && i===2)||(side===2 && !i);
        if(kitchen){
          k.box("clapboard",m,0,-.17,l,head,.22,{tint:grey,lm:6,skip:"bt"});
          continue;
        }
        if(!entry) {
          k.box("clapboard",m,.006,-.15,l,.839,.199,{tint:grey,lm:6,skip:"bt"});
          k.box("trim",m,.845,-.15,l,.091,.322,{tint:white,lm:5,bevel:.01,skip:""});
          k.box("trim",m,.012,-.15,l,.11,.235,{tint:blue,lm:3,skip:"b"});
          const low=side ? .936 : 2.659;
          k.rect("pane",[a,low,-.162],[l,0,0],[0,head-low,0],{lm:2,noCast:true});
          for(let j=1;j<6;j++) k.box("trim",a+j*l/6,low,-.162,j%2?.036:.085,head-low,.097,{tint:white,lm:3,skip:"bt"});
          for(const y of side?[1.49,2.06,2.606]:[2.606]) k.box("trim",m,y,-.162,l,y===2.606?.084:.034,.118,{tint:white,lm:3,skip:""});
        }
      }
      if(!side) for(const s of [-1,1]){
        if((s<0&&!i)||(s>0&&i===line.length-1)) continue;
        k.tube("trim",[[t+s*.069,2.666,-.052],[t+s*.598,3.222,-.052]],.071,4,{tint:white,lm:3,rot:true});
      }
    }
    if(side%2) {
      // Interior lining sits inside the exterior gable, on the lintel.
      k.poly("clapboard",[0,height,-.075],[1,0,0],[0,1,0],[[0,0],[12,0],[6,rise]],[],
        {lm:6,flip:true,tint:hex("#c5bca4"),lift:[1.32,1.26,1.17]});
      k.box("trim",6,height-.083,-.146,12,.083,.349,{tint:white,lm:4,skip:""});
      k.box("trim",6,4.035,-.111,1.21,.96,.073,{tint:white,lm:4});
      k.box("louver",6,4.137,-.154,1,.76,.019,{tint:grey,lm:3});
      for(const s of [-1,1]) {
        k.tube("trim",[[6+s*4.29,height,-.116],[6+s*1.35,height+2.041,-.116]],.076,4,{tint:white,lm:3});
      }
      k.box("trim",6,4.035,.037,1.21,.96,.073,{tint:white,lm:4});
      k.box("louver",6,4.137,.079,1,.76,.019,{tint:blue,lm:3});
    }
  });
  for (const x of [5.4,12.6]) {
    const z1=-4.2,z2=-7.6;
    for(const z of [z1,z2]) k.box("trim",x,0,z,.216,under(x,z),.216,{tint:white,lm:4,skip:"bt"});
    k.box("trim",x,4.783,-6,.2,.29,5.6,{lm:4,tint:white,skip:""});
  }
  gable(k,18,12,height,rise,{roof:"shakes",mat:"clapboard",paint:"#909d9c",over:.84,porch:1.75});
  // Exposed tails, with the tie beams showing over the dining room.
  for(let i=0;i<=15;i++) {
    const x=i*1.18+.15;
    for(const z of [1.73,-12.82]){
      k.extrude("trim",[x,under(x,z)-.149,z],[x,under(x,-6)-.149,-6],[[-.057,.15],[-.057,0],[.057,0],[.057,.15]],{lm:3,tint:white});
      k.rect("trim",[x-.057,under(x,z)-.149,z],[.114,0,0],[0,.149,0],{lm:2,tint:white,flip:z<0});
    }
    if(i%3===0) k.box("trim",x,3.478,-6,.156,.168,11.46,{lm:4,tint:white,skip:""});
  }
  k.box("trim",9,2.912,1.743,19.68,.183,.124,{lm:4,tint:white,skip:""});
  k.box("trim",9,2.702,1.839,4.22,.81,.128,{lm:5,tint:white,skip:""});
  SIGNS.push({...k.place([9,3.107,1.91]),w:4.052,h:.676,text:"Fresh Seafood",bg:P.navy,fg:P.white,edge:P.cream,font:"serif"});
  for(const a of [6.36,11.64]) k.at(a,0,1.802,0,()=>wallLamp(k,0,3.034));
  for (const x of [1.09,16.91]) floats(k,x,3.399,-.024,4);
  k.at(18,0,-9.6,Math.PI/2,()=>floats(k,0,2.42,-.057,5));
}

export function pierGear(k:Kit){
  for(const [x,z,yaw] of [[-19.968,-75.05,-Math.PI/2],[-40.042,-85.91,Math.PI/2]]) k.at(x,.32,z,yaw,()=>{
    pot(k,0,0,0);
    k.at(.027,.411,0,.044,()=>pot(k,0,0,0));
    coil(k,-.91,0,.01);
  });
}

export function pendant(k:Kit,x:number,y:number,z:number,top:number,s=1){
  k.tube("rubber",[[x,y+.248*s,z],[x,top,z]],.009,4,{tint:iron,lm:1});
  k.at(x,y,z,0,()=>{
    k.lathe("trim",0,0,0,[[.279,0],[.28,.031],[.164,.106],[.122,.19],[.059,.198],[.055,.265],[0,.27]],12,{tint:blue,lm:3});
    k.lathe("lampBrass",0,0,0,[[.279,0],[.175,.068],[.081,.146]],12,{tint:hex(P.brass),lm:2,flip:true});
    k.lathe("glow",0,-.028,0,[[0,0],[.058,.039],[.082,.088],[.068,.18]],9,{tint:[2.1,1.6,.89],lm:1,noCast:true});
  },s);
}
