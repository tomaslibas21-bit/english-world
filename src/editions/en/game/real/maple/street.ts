// Street furniture in town coordinates. The walk is 15.2 cm above the datum.
import type { Kit, RGB, V3 } from "@/game/real/kit";
import { hex } from "@/game/real/street";
import { bench, lamp, SIGNS } from "@/game/real/town/parts";
import { PAINT as P } from "./house";
import { bike } from "@/game/real/town/things";

const floor=.152, iron=hex(P.ink), green=hex("#263f36"), white=hex(P.white);
export function postLamp(k:Kit,x:number,z:number,globe=false) {
  lamp(k,x,z,globe?0:1,floor);
  if(globe) return;
  for(const a of [-1,1]) for(const b of [-1,1]){
    k.tube("steel",[[x+.11*a,floor+3.478,z+.11*b],[x+.164*a,floor+3.95,z+.164*b]],.013,5,{lm:1,tint:iron});
  }
}
export function parkBench(k:Kit,x:number,z:number,turn=0,y=floor) {
  bench(k,x,z,turn,y,iron);
}

// The flat back of the cane basket follows the steering tube. The binding folds over the lip.
export function marketBike(k:Kit,x:number,y:number,z:number,turn:number,color:string,lean:number) {
  bike(k,x,y,z,turn,color,{lean});
  k.at(x,y,z,turn,() => {
    const ring = (y: number, back: number, front: number, r: number): V3[] => {
      const corners = [[front,r*.68],[front,-r*.68],[front-.042,-r],[back+.024,-r],
        [back,-r*.8],[back,r*.8],[back+.024,r],[front-.042,r],[front,r*.68]];
      return corners.map(([x,z]) => [x,y,z+y*lean]);
    };
    const floor = (y: number): V3[] => Array.from({length:9}, () => [.45,y,y*lean]);
    k.grid("wood", [floor(.763),ring(.763,.357,.542,.114),ring(.914,.318,.55,.141),
      ring(.918,.314,.556,.146),ring(.938,.312,.556,.146),ring(.938,.322,.545,.135),
      ring(.778,.363,.532,.105),floor(.778)], {
      tint: hex("#a87b45"), lm: 2.3, shade: [.42,.59,1,.43,.48,1,.44,.32].flatMap(a => Array(9).fill(a))
    });
  });
}

export function litterBasket(k:Kit,x:number,z:number) {
  const tau=Math.PI*2;
  k.lathe("steel",x,floor,z,[[.202,0],[.231,.024],[.228,.06],[.196,.081],[.209,.679],[.244,.798],[.222,.798],[.19,.667],[0,.66]],12,{tint:hex("#151c1c"),lm:3});
  for (const [y,r] of [[.06,.228],[.663,.244],[.784,.285]]) {
    k.lathe("steel",x,floor+y,z,[[r-.029,0],[r,.006],[r,.03],[r-.006,.039],[r-.058,.039]],16,{tint:green,lm:2});
  }
  for (let i=0;i<20;i++) {
    const a=i/20*tau, pt=(r:number,y:number):V3=>[x+Math.cos(a)*r,y+floor,z+Math.sin(a)*r];
    k.tube("steel",[pt(.211,.076),pt(.23,.679),pt(.269,.812)],.015,4,{tint:green,lm:1});
  }
}

/** Rolled edges, letter slot under the brow, feet set a little way back. */
export function mailbox(k:Kit,x:number,z:number,turn=0) {
  const blue=hex("#244165"),rub=hex("#0e141e"),edge=hex("#40526a");
  k.at(x,floor,z,turn,()=>{
    for(const a of [-1,1]) for(const b of [-1,1]){
      k.box("steel",a*.237,0,b*.189,.046,.265,.046,{tint:blue,lm:2});
      k.box("steel",a*.237,0,b*.189,.062,.032,.066,{tint:edge,lm:1});
    }
    const arch=(i:number,r:number):[number,number]=>[Math.cos(i*Math.PI/12)*r,.874+Math.sin(i*Math.PI/12)*r];
    const hood=Array.from({length:13},(_,i)=>arch(i,.265));
    for (const s of [-1,1]) {
      k.poly("steel",[s*.279,0,0],[0,0,-s],[0,1,0],[[.265,.232],...hood,[-.265,.232]],[],{lm:6,tint:blue});
      k.tube("steel",[[s*.279,.239,.265],...hood.map(([d,h]):V3=>[s*.279,h,d]),[s*.279,.239,-.265]],.013,5,{lm:1,tint:edge});
    }
    k.grid("steel",[[.265,.232],...hood,[-.265,.232]].map(([d,h])=>[[-.279,h,d],[.279,h,d]]),{lm:5,tint:blue});
    k.box("steel",0,.224,0,.574,.035,.555,{lm:3,tint:blue,skip:""});
    k.box("steel",0,.32,.271,.473,.489,.015,{tint:edge,lm:4,skip:"n"});
    k.box("steel",0,.328,.277,.455,.472,.018,{tint:blue,lm:4,skip:"n"});
    k.box("steel",0,.842,.267,.455,.066,.027,{tint:rub,lm:2,skip:"n"});
    k.box("steel",0,.91,.284,.508,.038,.071,{tint:blue,lm:2,bevel:.01,skip:""});
    k.box("steel",0,.828,.292,.471,.018,.065,{tint:edge,lm:2,skip:""});
    SIGNS.push({...k.place([0,.631,.29]),w:.321,h:.142,text:"MAIL",bg:"#244165",fg:P.white,edge:"#244165",font:"serif"});
  });
}

export function streetNames(k:Kit,x:number,z:number,a:string,b:string) {
  k.lathe("steel",x,floor,z,[[.09,0],[.09,.043],[.037,.091],[.031,2.95],[.061,2.975],[.05,3.027],[0,3.067]],7,{tint:green,lm:2});
  for(const [text,y,r] of [[a,2.918,0],[b,2.609,Math.PI/2]] as const) {
    k.at(x,y,z,r,()=>{
      k.box("steel",0,-.121,0,1.278,.242,.073,{tint:green,lm:2,skip:""});
      for(const s of [0,Math.PI]) k.at(0,0,0,s,()=>SIGNS.push({...k.place([0,0,.039]),w:1.272,h:.235,text,bg:"#234737",edge:"#234737",fg:"#fffdf8"}));
    });
  }
}
export function stopSign(k:Kit,x:number,z:number,turn=0) {
  const red="#b82b24";
  k.at(x,floor,z,turn,()=>{
    k.tube("steel",[[0,0,0],[0,2.548,0]],.031,6,{tint:hex("#818889"),lm:2});
    const octagon=(z:number,r:number,tint:RGB,back=false)=>k.poly("gloss",[0,2.263,z],[back?-1:1,0,0],[0,1,0],
      Array.from({length:8},(_,i)=>[Math.cos((i+.5)*Math.PI/4)*r,Math.sin((i+.5)*Math.PI/4)*r]),[],{tint,lm:5});
    octagon(.029,.421,[.42,.438,.433],true);
    octagon(.031,.421,white);
    octagon(.035,.393,hex(red));
    SIGNS.push({...k.place([0,2.263,.043]),w:.621,h:.231,text:"STOP",bg:red,fg:"#ffffff",edge:red});
  });
}

/** Two faced chalkboard, with the feet splayed under the hinge. */
export function sandwich(k:Kit,x:number,z:number,turn:number,title:string,line:string,y=floor){
  const wood=hex("#875634");
  k.at(x,y,z,turn,()=>{
    k.tube("lampBrass",[[-.346,1.083,0],[.346,1.083,0]],.021,6,{tint:hex(P.brass),lm:2});
    for(const a of [0,Math.PI]) k.at(0,0,0,a,()=>{
      for(const s of [-1,1]) {
        k.box("wood",s*.294,.004,.094,.052,1.099,.054,{tint:wood,lm:3,skip:"",rot:true});
        k.tube("wood",[[s*.293,.01,.283],[s*.293,.334,.107],[s*.293,1.09,0]],.031,5,{tint:wood,lm:3});
      }
      k.box("trim",0,.242,.078,.558,.775,.046,{tint:green,lm:5,skip:""});
      for(const h of [.202,.99]) k.box("wood",0,h,.096,.559,.062,.066,{tint:wood,lm:3,skip:""});
      SIGNS.push({...k.place([0,.622,.107]),w:.522,h:.694,text:title,sub:line,bg:"#263b36",fg:P.cream,edge:P.ink,font:"serif"});
    });
  });
}
