// The bakery. All heights are measured from the shelf or plate, size 1 is life size.
import { rng, type Kit, type V3, type RGB } from "@/game/real/kit";
import { hex, mul } from "@/game/real/rooms/set";
import { dona } from "@/game/real/rooms/food";
import { soft, rod } from "@/game/real/rooms/shapes";
import { bag, bottle, boxed, labels, tin } from "@/game/real/rooms/goods";
import { HARBOR as C } from "./in-parts";

const P=Math.PI, crust=hex("#d0924d"), toast=hex("#ba6a2f"), chocolate=hex("#412016"), cream=hex("#f7e6bf");
const dotted = (k: Kit,p: V3,r: number,tint: RGB,pc=false) =>
  soft(k,"gloss",p[0],p[1]-r*.64,p[2],r*2,r*1.41,r*1.85,{tint,e:.81,seg:6,rows:4,lm:3,noCast:true,pc});

export function muffin(k: Kit,x: number,y: number,z: number,kind:"blueberry"|"chocolate"="blueberry",size=1,seed=1) {
  const berry=kind==="blueberry",q=rng(seed*931);
  k.at(x,y,z,seed*1.62,()=>{
    k.grid("linen",[0,1].map(t=>Array.from({length:41},(_,i):V3=>{
      const a=-P*i/20,r=.031+t*.009-(i%2)*.0023;
      return [r*Math.cos(a),t*.044,r*Math.sin(a)];
    })),{tint:hex(berry?"#b4845e":"#684333"),lm:12});
    const rows=[[.036,.039],[.047,.042],[.052,.051],[.049,.061],[.037,.074],[.019,.083],[0,.085]];
    k.grid("pan",rows.map(([r,h])=>Array.from({length:21},(_,i):V3=>{
      const a=-P*i/10,t=r*(1+.035*Math.cos(7*a)+.026*Math.sin(5*a));
      return [t*Math.cos(a),h+r*.046*Math.sin(8*a+h*202),t*Math.sin(a)];
    })),{tint:berry?crust:hex("#71371f"),lm:16});
    for (let i=0;i<14;i++){
      const a=i*2.4+q()*.51,v=(i+.45)/14,r=.048*Math.sqrt(v),h=.084-.014*v-.008*v*v-.006*v**4;
      const X=Math.cos(a)*r,Z=Math.sin(a)*r;
      if (berry) dotted(k,[X,h,Z],.005+.002*q(),mul(blueberry,.78+.7*q()),i>9);
      else k.at(X,h-.003,Z,a,()=>k.box("gloss",0,0,0,.009,.006,.008,{tint:mul(chocolate,.9+q()),bevel:.0015,lm:3,pc:i>8}));
    }
    for (let i=0;i<18;i++){
      const a=i*2.41,v=q(),r=.043*Math.sqrt(v);
      dotted(k,[Math.sin(a)*r,.084-.018*v-.004*v*v,Math.cos(a)*r],.0018+q()*.001,berry?cream:toast,true);
    }
  },size);
}
const blueberry=hex("#33314d");
export function bagel(k: Kit,x: number,y: number,z: number,size=1,seed=1) {
  const q=rng(43*seed);
  k.at(x,y,z,seed,()=>{
    const prof=[[.011,.016],[.015,.004],[.031,0],[.049,.003],[.057,.011],[.059,.024],[.054,.036],[.042,.044],[.025,.045],[.015,.038],[.011,.029],[.011,.016]];
    k.grid("pan",prof.map(([r,h])=>Array.from({length:23},(_,i):V3=>{
      const a=-P*i/11,R=r*(1+.035*Math.cos(3*a)+.01*Math.sin(7*a));
      return [R*Math.cos(a),h*(1+.053*Math.sin(a*4)),R*Math.sin(a)];
    })),{lm:14,tint:[1,1,1],cols:prof.flatMap(([r,h])=>Array.from({length:23},(_,i)=>{
      const bake = r < .018 ? .26 : h < .012 ? .88 : h < .032 ? 1.21 : r < .033 ? .69 : .86;
      return mul(crust,bake*(1+.08*Math.sin(i*P*5/11+seed+h*120)));
    }).flat())});
    for (let i=0;i<52;i++){
      const a=q()*P*2,r=.022+q()*.022;
      soft(k,"linen",Math.cos(a)*r,(.0431-.0016*Math.abs(.032-r)*82)*(1+.053*Math.sin(a*4)),Math.sin(a)*r,.0047,.0025,.0022,
        {tint:i%7?cream:chocolate,lm:2,e:1,seg:5,rows:3,noCast:true,pc:i>13});
    }
  },size);
}
export function donut(k: Kit,x: number,y: number,z: number,size=1,glaze=chocolate) {
  dona(k,x,y-.0016*size,z,glaze,size);
}
export function cinnamonRoll(k: Kit,x: number,y: number,z: number,size=1,seed=1) {
  k.at(x,y,z,seed*1.37,()=>{
    k.lathe("pan",0,0,0,[[.044,0],[.052,.004],[.056,.023],[.055,.042],[.051,.047],[0,.05]],20,{lm:12,tint:toast});
    const spiral=(n: number,d: number,h: number)=>Array.from({length:n},(_,i):V3=>{
      const t=i/(n-1),a=t*6.4*P,l=.002+.046*t+d;
      return [Math.sin(a)*l,.052-.005*t+h,Math.cos(a)*l];
    });
    k.tube("pan",spiral(68,0,0),.0076,6,{lm:9,tint:crust});
    k.tube("gloss",spiral(64,.006,.001),.003,5,{lm:6,tint:hex("#75412b")});
    k.tube("gloss",spiral(62,-.001,.006),t=>.0025+.001*Math.sin(t*37),5,{lm:5,tint:cream});
    for (let i=-1;i<=1;i++) rod(k,"gloss",[[-.041,.056,.021*i],[.012,.059,.02*i-.005],[.049,.052,.022*i],[.055,.035,.021*i]],.0024,{tint:cream,lm:4,steps:3,pc:true});
  },size);
}
/** The folds get darker towards each point. The flat side of the crescent rests on the tray. */
export function croissant(k: Kit,x: number,y: number,z: number,size=1,turn=0) {
  k.at(x,y,z,turn,()=>{
    const cols: number[]=[];
    const grid=Array.from({length:29},(_,i)=>{
      const t=i/28,a=P*(.077+.846*t),q=Math.sin(t*P), seam=(i+1)%4;
      const r=(.00013+.032*q**.71)*[.815,.965,1,.955][seam];
      return Array.from({length:9},(_,j):V3=>{
        const angle=-j*P/4, d=Math.cos(angle)*r, h=Math.sin(angle);
        const shade=[.52,.83,1.08,1.12][seam]*(.8+.2*q);
        const c=h>.76?toast:crust;cols.push(...mul(c,shade));
        return [(.072-d)*Math.cos(a),r*.878*(1+h),(.062-d)*Math.sin(a)-.036];
      });
    });
    k.grid("pan",grid,{cols,lm:13});
  },size);
}
export function cookie(k: Kit,x: number,y: number,z: number,size=1,seed=1) {
  k.at(x,y,z,seed,()=>{
    soft(k,"pan",0,0,0,.096,.017,.096,{tint:crust,lm:10,e:1,ev:.5,seg:19,rows:6,
      at:([x,y,z],a)=>{const t=1+.026*Math.cos(16*P*a); return [x*t,y,z*t];}});
    for (let i=0;i<12;i++){
      const a=i*2.41,r=.036*Math.sqrt((i+.5)/12);
      dotted(k,[Math.cos(a)*r,.016-.003*i/12,Math.sin(a)*r],.0042,chocolate,i>7);
    }
  },size);
}

/** Fluted pie dish with a crimped edge, fruit and strips of pastry. */
export function pie(k: Kit,x: number,y: number,z: number,fruit:"blueberry"|"apple"="blueberry",size=1) {
  const blue=fruit==="blueberry", r=rng(blue?91:28);
  k.at(x,y,z,.22,()=>{
    k.lathe("gloss",0,0,0,[[.103,0],[.111,.004],[.135,.038],[.142,.042],[.141,.05],[.132,.05],[.129,.042]],32,{tint:blue?C.navy:C.cream,lm:14});
    k.lathe("gloss",0,0,0,[[.133,.043],[.122,.05],[0,.057]],30,{lm:11,tint:blue?hex("#3e1f39"):toast});
    k.grid("pan",[[.138,.048],[.135,.057],[.127,.059],[.118,.053],[.114,.044]].map(([R,y])=>Array.from({length:61},(_,i):V3=>{
      const a=-P*i/30,u=R+.004*Math.cos(29*a);return [u*Math.cos(a),y+.002*Math.cos(29*a),u*Math.sin(a)];
    })),{tint:crust,lm:14});
    for (let i=0;i<(blue?107:27);i++) {
      const a=i*2.4,l=.111*Math.sqrt(i/(blue?107:27)),X=l*Math.cos(a),Z=l*Math.sin(a),Y=.055-l*.052;
      if (blue) dotted(k,[X,Y,Z],.008, mul(blueberry,.7+r()),i>=56);
      else k.at(X,Y-.004,Z,a,()=>soft(k,"gloss",0,0,0,.033,.011,.021,{tint:mul(crust,.78+r()*.36),e:.8,seg:7,rows:4,lm:5}));
    }
    for (const angle of [0,P/2]) k.at(0,0,0,angle,()=>{
      for (let j=-3;j<=3;j++) {
        const X=j*.032,L=Math.sqrt(.124**2-X*X);
        k.grid("pan",Array.from({length:19},(_,i)=>{
          const Z=L*(1-i/9),t=Math.hypot(X,Z)/.124;
          return [-.007,0,.007].map((e):V3=>[X+e,.059-.007*t*t+.004*Math.cos(P*Z/.032)*(j%2?-1:1)*(angle?1:-1)+.002*(1-Math.abs(e/.007)),Z]);
        }),{lm:10,tint:mul(crust,1.08+(.1*r()))});
      }
    });
  },size);
}

/** Turkey on wheat, with lettuce, sliced tomato and a folded layer of meat. */
export function sandwich(k: Kit,x: number,y: number,z: number,size=1,turn=0) {
  k.at(x,y,z,turn,()=>{
    const q=rng(9);
    for (const b of [0,.054]) soft(k,"pan",0,b,0,.141,.02,.094,{tint:crust,seg:18,rows:6,e:.35,ev:.39,lm:11});
    soft(k,"gloss",0,.023,0,.133,.012,.09,{tint:hex("#ac432c"),seg:15,rows:4,e:.72,ev:.37,lm:8});
    for (const [h,c] of [[.02,"#6b8a35"],[.037,"#d4a080"],[.046,"#eebfaa"],[.051,"#99ab54"]] as const){
      const shape=Array.from({length:32},(_,i)=>{
        const a=i*P/16,sg=(t: number)=>Math.sign(t)*Math.abs(t)**.54;
        return [sg(Math.cos(a))*(.068+q()*.007),h+q()*.007,sg(Math.sin(a))*(.047+q()*.007)];
      });
      k.grid("linen",[0,.83,1].map(t=>[...shape,shape[0]].map(([X,Y,Z]):V3=>[X*t,Y-.004*(1-t),Z*t])),{tint:hex(c),lm:8});
    }
    soft(k,"pan",0,.069,0,.127,.006,.081,{tint:hex("#e0c290"),e:.36,ev:.23,seg:14,rows:4,lm:10});
  },size);
}

export function paperCup(k: Kit,x: number,y: number,z: number,size=1,sleeve=C.fir) {
  k.at(x,y,z,0,()=>{
    k.lathe("paper",0,0,0,[[.028,0],[.029,.004],[.045,.128],[.043,.133]],18,{tint:C.chalk,lm:10});
    k.lathe("paper",0,0,0,[[.032,.024],[.039,.08]],18,{tint:sleeve,lm:9});
    k.lathe("lacquer",0,0,0,[[.046,.125],[.047,.129],[.045,.133],[.041,.134],[.04,.141],[.034,.141],[.032,.136],[0,.136]],18,{tint:C.chalk,lm:8});
    soft(k,"rubber",0,.14,.037,.013,.002,.003,{tint:C.iron,lm:2,rows:3,seg:7,pc:true});
  },size);
}
export function mapleSyrup(k: Kit,x: number,y: number,z: number,size=1,turn=0) {
  k.at(x,y,z,turn,()=>{
    bottle(k,labels("bottle")[2],0,0,0,.049,.213,hex("#743414"),C.brass);
    rod(k,"gloss",[[.019,.177,0],[.044,.18,0],[.051,.159,0],[.036,.145,0]],.006,{tint:hex("#8a4823"),lm:5,steps:3});
  },size);
}
export function grocer(k: Kit,x: number,y: number,z: number,kind:"box"|"bag"|"tin"|"bottle",index=0,turn=0) {
  const i=labels(kind==="tin"?"can":kind)[index%8];
  k.at(x,y,z,turn,()=>{
    if (kind==="tin") tin(k,i,0,0,0,.041,.117);
    else if (kind==="bottle") bottle(k,i,0,0,0,.034,.246,hex("#69503a"),C.brass);
    else if (kind==="box") boxed(k,i,0,0,0,.169,.236,.071);
    else bag(k,i,0,0,0,.135,.21,.076);
  });
}
