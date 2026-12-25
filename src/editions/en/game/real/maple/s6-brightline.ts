// The old loft on Main Street. The upper windows share a grid of steel sash.
// The sixth floor stands back from the cornice on all four sides.
import type { Kit, RGB } from "@/game/real/kit";
import { hex, PANES } from "@/game/real/street";
import type { Lot } from "@/game/real/town/plan";
import { bike, paper } from "@/game/real/town/things";
import { numberPlate, rainPipe, serviceMeter } from "../town/fittings";
import { PAINT as P, door, front, sign, type Opening } from "./house";

const steel=hex("#263233"), iron=hex("#1b2529"), brass=hex(P.brass);
const stone:RGB=[.83,.8,.722],both=[-1,1];

function lights(x:number,y:number,w:number,h:number,mx:number,shop=false,entry=false):Opening {
  return {x,y,w,h,fit(k) {
    const z=shop?-.18:-.146,my=shop?2:4;
    const pane=k.place([0,0,z]);
    PANES.push({...pane,w,h,mx,my,top:h,shop});
    // Smoked safety glass around the lobby and the ground floor offices.
    const smoked:RGB|undefined=pane.p[1]<2?[.052,.065,.067]:undefined;
    k.rect("glass",[-w/2,0,z],[w,0,0],[0,h,0],{lm:.5,noCast:true,tint:smoked});
    // A broad reveal in the masonry. The thinner steel bars meet the glass at the back.
    for(const a of both) {
      k.box("steel",a*(w/2-.022),0,z/2,.055,h,-z+.006,{tint:steel,lm:3,skip:a>0?"nbte":"nbtw"});
      const v=a>0?h-.061:0;
      k.box("steel",0,v,z/2,w-.048,.061,.012-z,{tint:steel,lm:3,skip:"new"});
    }
    for(let i=1;i<mx;i++) {
      const t=w*(i/mx-.5),b=shop?.075:i===mx/2?.057:.034;
      k.box("steel",t,.06,z+b/2,b,h-.12,b,{tint:iron,lm:2,skip:"ntb",noCast:!shop});
    }
    for(let i=1;i<my;i++) {
      const v=shop?h-.724:h*i/my,b=shop?.087:i===2?.058:.036;
      k.box("steel",0,v,z+b*.57,w-.084,b,b*1.14,{tint:steel,lm:2,skip:"new",noCast:!shop});
    }
    if(entry) {
      k.box("hammered",0,0,.012,w,.028,.386,{lm:4,skip:"nb"});
      for(const a of both) {
        const c=a*1.25;
        k.box("steel",c,.057,z+.08,.087,2.324,.16,{tint:steel,lm:3,skip:"n"});
        k.box("steel",a*.622,.049,z+.05,1.229,.234,.1,{tint:steel,lm:3,skip:"new"});
        k.box("lampBrass",a*.622,.088,z+.105,1.113,.154,.01,{tint:brass,lm:2,skip:"n"});
        const t=a*.121;
        for(const v of [.879,1.547]) k.box("steel",t,v,z+.056,.098,.134,.112,{tint:steel,lm:2,skip:"n"});
        k.tube("lampBrass",[[t,.932,z+.11],[t,.95,.027],[t,1.593,.027],[t,1.611,z+.11]],.021,8,{lm:2,tint:brass});
        k.box("steel",a*1.844,.055,z+.02,1.187,.193,.04,{lm:3,tint:steel,skip:"n"});
      }
    } else {
      k.box("hammered",0,-.116,.065,w+.28,.119,.13,{tint:stone,lm:4,skip:"n",off:[x,y]});
      k.box("hammered",0,h,.046,w+.328,.165,.092,{tint:stone,lm:4,skip:"n",off:[y,x]});
    }
  }};
}

function band(k:Kit,w:number,y:number,h:number,d:number,mat:string,c:RGB) {
  // Mitred at each end, so the two returns share an edge.
  const lo:[number,number,number][]=[[-d,y,d],[w+d,y,d]];
  k.grid(mat,[lo,lo.map(([a,b,z])=>[a,b+h,z])],{tint:c,lm:4});
  for(const a of [0,h]) k.grid(mat,[[[0,y+a,0],[w,y+a,0]],[[-d,y+a,d],[w+d,y+a,d]]],{flip:a>0,tint:c,lm:3});
}

// Shallow brick piers rising from the shop cornice. A stone cap bears on each one.
function pier(k:Kit,x:number,top:number) {
  const foot=4.127, start=foot+.193, head=top-.224;
  k.box("hammered",x,foot,.061,.604,.193,.122,{tint:stone,lm:3,skip:"nb"});
  k.box("redbrick",x,start,.037,.474,head-start,.074,{off:[x-.237,start],lm:5,skip:"nbt"});
  k.box("hammered",x,head,.059,.578,.224,.118,{tint:stone,lm:3,skip:"nt"});
  // Cast iron ties at each floor.
  for(let i=1;i<=3;i++) {
    const y=foot+i*3.454;
    k.box("steel",x,y-.085,.087,.17,.17,.026,{tint:iron,lm:2,skip:"n",fine:true});
    k.box("steel",x,y-.031,.106,.062,.062,.02,{tint:steel,lm:2,skip:"n",fine:true,pc:true});
  }
}

function entrance(k:Kit,b:Lot) {
  const x=b.door;
  for(const a of both) {
    const t=x+a*2.821;
    k.box("hammered",t,0,.106,.484,3.349,.212,{tint:stone,lm:6,skip:"nb"});
    for(const [y,h,d] of [[0,.454,.278],[.453,.075,.306],[2.925,.084,.269],[3.007,.238,.322]]) {
      k.box("hammered",t,y,d/2,.595,h,d,{lm:5,skip:"n"});
    }
    for(const q of [-1,0,1]) k.box("steel",t+q*.079,.596,.219,.029,2.221,.014,{lm:2,tint:hex("#59554b"),fine:true,skip:"n"});
    k.tube("steel",[[t,3.311,.867],[t,4.264,.064]],.022,6,{lm:2,tint:steel});
    k.box("steel",t,4.15,.048,.155,.18,.096,{tint:iron,lm:2,skip:"n"});
  }
  k.box("steel",x,3.169,.524,6.531,.155,1.048,{tint:steel,lm:4,skip:"n"});
  k.box("lampBrass",x,3.205,1.058,6.517,.028,.022,{tint:brass,lm:2,skip:"n"});
  // Set the name on the leading edge, high enough to read at the curb.
  for(const a of both) {
    k.box("steel",x+a*1.961,3.324,.881,.123,.564,.131,{tint:steel,lm:3,skip:"bs"});
    k.tube("steel",[[x+a*1.961,3.778,.842],[x+a*1.961,3.325,.213]],.019,5,{tint:steel,lm:2});
    k.lathe("steel",x+a*1.73,3.128,.515,[[.096,0],[.118,.017],[.118,.041]],10,{tint:iron,lm:2});
    k.lathe("milk",x+a*1.73,3.12,.515,[[0,0],[.097,.01]],10,{tint:[1.21,.93,.6],lm:1});
  }
  sign(k,x,3.324,5.023,.691,b.name!,P.ink,P.cream,1.019);
  k.rect("rubber",[x-1.3,.005,1.497],[2.6,0,0],[0,0,-1.2],{lm:3,tint:hex("#272621"),noCast:true});
  numberPlate(k,x-3.356,1.848,"120");
  k.box("steel",x+3.335,1.206,.037,.184,.302,.074,{lm:4,tint:iron,skip:"n"});
  k.box("lampBrass",x+3.335,1.272,.078,.068,.071,.02,{lm:1,tint:brass,skip:"n"});
  for(const t of [16.7,18.55]) k.tube("steel",[[t-.35,0,.62],[t-.35,.75,.62],[t+.35,.75,.62],[t+.35,0,.62]],.024,7,{tint:steel,lm:2});
  bike(k,16.7,0,.42,.03,"#1f7f86",{lean:-.12,load:"basket"});
  bike(k,18.55,0,.42,Math.PI+.02,"#e0a526",{lean:.12});
}

export function brightline(k:Kit,b:Lot) {
  const {w,d,h,door:x}=b,ledge=18.285,setback=1.51;
  function wall(l:number,face:number,top:boolean) {
    const main=face===0,east=face===3,rear=face===2;
    const W=top?l-2*setback:l,H=top?h-ledge:ledge;
    const n=top?4:main||rear?5:4,spacing=(W-.76)/n;
    const cuts:Opening[]=[];
    for(let i=0;i<n;i++) {
      const a=.38+(i+.5)*spacing;
      for(let j=0;j<(top?1:4);j++) {
        const y=top?.531:4.542+j*3.454;
        const width=spacing*(rear && i===2?.48:top?.743:.691);
        cuts.push(lights(a,y,width,top?2.283:j===3?2.066:2.41,width<2?3:4));
      }
    }
    if(!top) {
      if(main) cuts.push(lights(3.6,.4,5.2,2.7,4,true),lights(x,0,5,3.1,4,true,true),lights(16.4,.4,5.2,2.7,4,true));
      else if(rear) cuts.push(door(16.6,1.3,2.35,P.ink),...[2.3,6.12,9.98,13.43].map(t=>lights(t,1.13,2.302,1.93,3)));
      else if(east) cuts.push(door(4.4,1.02,2.12,P.ink),...[1.79,7.15,11.31,15.48].map(t=>lights(t,.827,2.436,2.412,4)));
      else cuts.push(...[2.62,6.74,11.04,15.41].map(t=>lights(t,.827,2.747,2.412,4)));
    }
    front(k,W,H-.051,cuts,{mat:"redbrick",base:top?0:main?.386:.645,eaves:false,lm:top||rear?5:8});
    band(k,W,H-.364,.153,.104,"hammered",stone);
    band(k,W,H-.211,.129,.185,"steel",iron);
    band(k,W,H-.082,.082,.296,"steel",steel);
    if(top) return;
    if(!main) band(k,W,3.558,.284,.089,"hammered",stone);
    else for(const a of both) k.box("hammered",x+a*6.559,3.558,.044,6.886,.284,.088,{lm:5,tint:stone,skip:"n"});
    band(k,W,4.034,.093,.132,"steel",steel);
    if(main || east) for(let j=1;j<n;j++) pier(k,.38+j*spacing,H-.364);
    if(main) entrance(k,b);
    if(east) {
      sign(k,15.512,17.177,3.717,.705,b.name!,"#703f32",P.white,.052);
      k.box("steel",4.4,1.575,-.086,.679,.191,.054,{tint:steel,lm:3,skip:"n"});
      paper(k,4.4,1.671,.649,.164,"DELIVERIES",undefined,P.ink,P.white,-.055);
      serviceMeter(k,5.438,1.472,2.916);
    }
    if(rear) {
      serviceMeter(k,18.141,1.47,3.238);
      rainPipe(k,.49,H-.18,undefined,{standOff:.193});
      numberPlate(k,15.426,1.751,"120");
    }
    if(face===1) rainPipe(k,l-.472,H-.18,undefined,{standOff:.193});
  }
  for(const a of [0,1,2,3]) k.at(a===1||a===2?w:0,0,a>1?-d:0,a*Math.PI/2,()=>{
    const l=a%2?d:w;
    wall(l,a,false);
    k.at(setback,ledge,-setback,0,()=>wall(l,a,true));
  });
  k.rect("concrete",[0,ledge,0],[w,0,0],[0,0,-d],{lm:2,tint:hex("#77797b")});
  k.rect("concrete",[setback,h,-setback],[w-2*setback,0,0],[0,0,-d+2*setback],{lm:2,tint:hex("#68696a")});
}
