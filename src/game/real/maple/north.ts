// North side of Main Street. The hotel gallery, the Visitor Center porch and the museum steps
// have the old openings and floors. The game uses all three.
import type { Kit } from "@/game/real/kit";
import { hex } from "@/game/real/street";
import { SIGNS } from "@/game/real/town/parts";
import type { Lot } from "@/game/real/town/plan";
import { PAINT as P, chimney, door, front, gable, porch, sash, sign, steps, wallLamp, type Opening } from "./house";

const white=hex(P.white);
const row=(n:number,w:number)=>Array.from({length:n},(_,i)=>(i+.5)*w/n);
function band(k:Kit,w:number,y:number,h:number,d:number) {
  k.box("trim",w/2,y,d/2,w+2*d,h,d,{lm:6,tint:white,skip:"n"});
}

export function visitor(k:Kit,b:Lot){
  const {w,d,door:x}=b,o={paint:"#536e5c",brackets:false};
  k.with({lift:[1.65,1.58,1.49]},()=>{
    front(k,w,3.4,[door(x,1.8,2.5,P.pine,true,.1),...[2.6,10.4].map(t=>sash(t,.91,1.69,1.65))],o);
    sign(k,4.59,1.15,1.15,.429,"Town Maps",P.cream,P.pine,.072);
  });
  for(const a of [-1,1]) k.at(a>0?w:0,0,a>0?0:-d,a*Math.PI/2,()=>front(k,d,3.4,row(3,d).map(t=>sash(t,1,1.18,1.52)),{...o,base:.316}));
  k.at(w,0,-d,Math.PI,()=>front(k,w,3.4,[door(4,1.02,2.12,P.pine),sash(9.4,.91,1.5,1.65)],o));
  porch(k,w,[0,4.2,8.8,13],2.39);
  gable(k,w,d,3.4,2.9,{...o,over:.57,porch:2.52,roof:"cedar"});
  chimney(k,2.7,4.92,-7.2,2.47);
  for(const a of [5,8]) wallLamp(k,a,2.29,true);
  sign(k,x,2.184,5.23,.683,b.name!,P.pine,P.cream,2.64);
  for(const a of [4.79,8.21]) k.box("wood",a,2.315,2.33,.08,.105,.542,{tint:white,lm:1});
}

export function museum(k:Kit,b:Lot) {
  const {w,d,h,door:x}=b;
  function wing(n:number,width:number,main=false,entry?:number,back=false){
    const cuts:Opening[]=main?[door(x,2.8,4.18,P.walnut,false,.42)]:[];
    for(const a of row(n,width)) {
      if(!back && (!main||a!==x)) cuts.push(sash(a,1.15,1.78,3.26));
      cuts.push(sash(a,6.18,1.54,2.47));
    }
    if(entry) cuts.push(door(entry,1.02,2.12,P.pine));
    front(k,width,h,cuts,{mat:"redbrick",base:.7,lower:[5.31,"granite"],brackets:main});
    band(k,width,5.065,.205,.135);
    band(k,width,5.27,.125,.23);
    band(k,width,h-.65,.32,.068);
    if(!main) return;
    for(let i=0;i<=n;i++) {
      const t=Math.max(.31,Math.min(w-.31,w*i/n));
      k.box("trim",t,h,-.104,.49,.935,.427,{tint:white,lm:4});
      k.box("trim",t,h+.935,-.104,.55,.09,.47,{tint:white,lm:3,skip:""});
      k.lathe("hammered",t,h+1.025,-.104,[[.128,0],[.09,.07],[.23,.267],[.175,.42],[.045,.52],[0,.6]],8,{lm:2});
    }
    k.box("trim",w/2,h+.72,-.105,w-.5,.144,.247,{tint:white,lm:3,skip:""});
    for(let i=0;i<n;i++) for(let j=1;j<=10;j++) {
      const t=w*(i+j/11)/n;
      k.lathe("trim",t,h,-.105,[[.076,0],[.057,.111],[.099,.267],[.036,.544],[.079,.72]],5,{tint:white,lm:1,pc:true});
    }
  }
  wing(7,w,true);
  k.at(0,0,-d,-Math.PI/2,()=>wing(5,d,false,19.2));
  k.at(w,0,0,Math.PI/2,()=>wing(5,d));
  k.at(w,0,-d,Math.PI,()=>{
    wing(6,w,false,27.6,true);
    // Keep the west service door and the van bay free. The middle print
    // lines up with the wharf as one walks back from the restaurant.
    for(const [x,title] of [[5.45,"First Light"],[15,"Working Water"],[23.18,"Home Tide"]] as const){
      const width=x===15?5.28:2.58, h=3.24;
      k.box("trim",x,.882,.042,width+.129,h+.136,.084,{lm:4,tint:hex(P.ink),skip:"n"});
      k.box("hammered",x,4.259,.075,width+.274,.084,.173,{lm:4,skip:"n"});
      SIGNS.push({...k.place([x,.95+h/2,.091]),w:width,h,text:title,bg:P.cream,fg:P.navy,edge:P.ink});
    }
  });
  k.rect("slate",[0,h,0],[w,0,0],[0,0,-d],{lm:2});
  steps(k,x,6.4,3,.42,.42);
  for (const a of [-1,1]) {
    const t=x+a*1.931;
    k.box("hammered",t,.42,.153,.741,4.33,.306,{lm:7,skip:"nb"});
    for(const [y,height,depth] of [[.42,.51,.404],[.933,.097,.36],[4.368,.09,.374],[4.45,.223,.43]]) {
      k.box("hammered",t,y,depth*.5,.92,height,depth,{lm:5,skip:"n",bevel:.013});
    }
    k.at(t,3.31,.306,0,()=>wallLamp(k,0,0,true));
  }
  k.box("trim",x,4.674,.25,5.34,.73,.5,{tint:white,lm:6,skip:"n"});
  sign(k,x,4.691,5.2,.69,"MUSEUM OF ART",P.white,P.ink,.56);
  k.box("trim",x,5.403,.29,5.69,.13,.58,{tint:white,lm:4,skip:"n"});
  for(const t of [8.561,21.439]){
    // The hem is weighted to stop the fabric folding over the lettering.
    for(const y of [4.227,8.17]) k.tube("steel",[[t-.64,y,0],[t-.64,y,.338],[t+.64,y,.338],[t+.64,y,0]],.027,6,{lm:2,tint:hex(P.ink)});
    k.box("buntingCloth",t,4.23,.337,1.235,3.94,.014,{tint:hex(P.navy),lm:4,skip:""});
    SIGNS.push({...k.place([t,6.2,.351]),w:1.215,h:3.88,text:"Museum|of Art",bg:P.navy,edge:P.navy,fg:P.cream,font:"serif"});
  }
}

// Four attic windows meet the slope. The cheeks end where the main slates rise to their eaves.
function dormer(k:Kit,x:number,h:number) {
  k.at(x-.88,h+.62,-1.34,0,()=>{
    front(k,1.76,1.97,[sash(.88,.219,1.014,1.247,2)],{mat:"cedar",base:0,brackets:false});
    k.poly("cedar",[0,1.97,0],[1,0,0],[0,1,0],[[0,0],[1.76,0],[.88,.75]],[],{lm:3});
    for(const s of [-1,1]){
      const x=s>0?1.76:0;
      k.poly("cedar",[x,0,0],[0,0,-1],[0,1,0],[[0,0],[5.23,1.97],[0,1.97]],[],{lm:3,flip:s<0});
      const a:[number,number,number]=[x+s*.127,1.853,.148],u:[number,number,number]=[-s*1.007,.876,0];
      k.rect("slate",a,u,[0,0,-7.39],{lm:3,flip:s>0});
      k.rect("trim",a,u,[0,-.126,0],{tint:white,lm:3,flip:s<0});
      k.rect("trim",a,[0,0,-5.34],[0,-.126,0],{tint:white,lm:2,flip:s>0});
      k.rect("trim",[a[0],a[1]-.126,a[2]],u,[0,0,-7.39],{tint:white,lm:1,flip:s<0});
    }
  });
}

// A shingled belvedere over the hotel's east corner.
function turret(k:Kit,x:number,y:number,z:number){
  const n=10,r=1.93,u=Math.PI/n;
  k.at(x,y,z,0,()=>{
    k.lathe("cedar",0,0,0,[[r,0],[r,3.07]],n,{lm:5});
    for(let i=0;i<n;i++) k.at(0,0,0,2*i*u,()=>{
      const a=r*Math.cos(u);
      k.box("trim",0,1.05,a+.033,.812,1.75,.066,{tint:white,lm:4});
      k.box("glass",0,1.145,a+.073,.64,1.54,.02,{lm:2});
      k.box("trim",0,1.87,a+.096,.72,.071,.056,{tint:white,lm:2});
    });
    k.lathe("trim",0,3.06,0,[[r,0],[r+.26,.12],[r+.26,.24]],n,{tint:white,lm:4});
    k.lathe("slate",0,3.3,0,[[r+.26,0],[r-.25,.57],[.12,3.72]],n,{lm:4});
    k.lathe("lampBrass",0,7,0,[[.16,0],[.085,.087],[.151,.25],[.047,.368],[0,.896]],9,{tint:hex(P.brass),lm:2});
  });
}
export function hotel(k:Kit,b:Lot) {
  const {w,d,h}=b, xs=row(5,w),sides=row(5,d);
  const upper=(a:number[],shutters=false)=>[4.97,7.84,10.71,13.58].flatMap(y=>
    a.map(t=>sash(t,y,1.33,1.96,2,shutters?P.pine:undefined)));
  const o={mat:"cedar" as const,base:.65};
  const openings=xs.map(x=>({x,y:0,w:3.2,h:3.75}));
  front(k,w,h,[...upper(xs,true),...openings],o);
  band(k,w,4.205,.2,.125); band(k,w,4.405,.074,.19);
  for(const a of [-1,1]) k.at(a>0?w:0,0,a>0?0:-d,a*Math.PI/2,()=>{
    front(k,d,h,[...upper(sides,true),...sides.map(t=>sash(t,1.07,1.52,2.34,2,P.pine))],o);
    band(k,d,4.205,.2,.125); band(k,d,4.405,.074,.19);
  });
  k.at(w,0,-d,Math.PI,()=>front(k,w,h,[door(4.4,1.02,2.12,P.pine),door(17.6,1.02,2.12,P.pine),
    ...[8.2,11,13.8].map(t=>sash(t,1.23)),...upper(xs)],{...o,brackets:false}));
  k.at(0,0,-3.2,0,()=>k.with({lift:[1.39,1.32,1.24]},()=>{
    front(k,w,4.2,xs.map(t=>door(t,t===11?3:2.4,t===11?3.1:2.9,t===11?P.walnut:P.green,true)),{paint:P.cream,eaves:false});
    sign(k,11,3.327,2.18,.427,"Lobby",P.navy,P.gilt,.084);
  }));
  k.rect("paving",[0,-.002,0],[w,0,0],[0,0,-3.2],{lm:7});
  k.rect("trim",[0,4.2,-3.2],[w,0,0],[0,0,3.2],{tint:white,lm:3});
  for (const a of [-1,1]) k.rect("clapboard",[a>0?.3:w-.3,0,a>0?0:-3.2],[0,0,-3.2*a],[0,4.2,0],{tint:hex(P.cream),lm:4});
  for(let i=0;i<=5;i++) {
    const t=i*w/5, start=t===0?.3:t-.6, end=t===w?w-.3:t+.6;
    k.box("trim",(start+end)/2,0,-.152,end-start,4.2,.319,{tint:white,lm:5,skip:"bt"});
    k.box("granite",(start+end)/2,0,.014,end-start+.072,.649,.708,{lm:5});
    k.box("trim",(start+end)/2,3.57,-.144,end-start+.155,.18,.442,{tint:white,lm:4,skip:""});
    wallLamp(k,(start+end)/2,3.142,true);
  }
  k.box("trim",w/2,3.75,-.124,w-.6,.45,.384,{tint:white,lm:5,skip:"t"});
  sign(k,11,3.78,6.89,.598,b.name!,P.navy,P.gilt,.137);
  gable(k,w,d,h,4.55,{mat:"cedar",over:.39});
  for(const x of [3.2,18.8]) chimney(k,x,h+3.1,-13,2.74,.94);
  for(const x of xs.slice(0,4)) dormer(k,x,h);
  turret(k,w-1.98,h-.05,-2.14);
}
