import { rng, type Kit, type V3 } from "@/game/real/kit";
import { hex, mul } from "@/game/real/street";
import { BUCKETS, SIGNS } from "@/game/real/town/lists";
import { gourd, produce, type Produce } from "../town/produce";
import { preserves } from "../town/pinatas";
import { beds } from "./planting";
import { PAINT as P } from "./house";

const oak=hex("#ad865a"), spruce=hex("#60412c"), iron=hex(P.ink);
const tau=2*Math.PI;
type Rand=()=>number;

// The cloth pulls tight over the ridge and falls in folds between the uprights.
function canopy(k:Kit,seed:number,color:string,name:string) {
  const r=rng(seed),top=2.61+.085*(seed%3),d=1.35;
  const rail=(x:number)=>top-.088*(1-x*x/4.623);
  // One corner is tucked in beside the meeting house. The corn stand clears the step.
  const peg=(x:number,z:number):V3=>{
    const back=seed===3 && z<0?z*(1-.843*Math.min(1,Math.max(0,x/.691))):z;
    return [x,rail(x)-.27*Math.abs(z/d)-.014*z,back];
  };
  const pole=(x:number,z:number):V3=>{
    const p=peg(x,z);
    p[1]-=.043;
    return p;
  };
  const beam=(z:number)=>Array.from({length:7},(_,i)=>pole((i-3)*.677,z));
  const point=(i:number,j:number):V3=>{
    const u=i/24,x=4.3*(u-.5),t=j/8,z=(2*t-1)*d;
    const edge=peg(x,z), f=Math.sin(Math.PI*u);
    edge[1]+=.009*Math.sin(x*9+seed+t)*f-.053*Math.abs(Math.sin(t*tau))*f;
    return edge;
  };
  const rows=Array.from({length:9},(_,j)=>Array.from({length:25},(_,i)=>point(i,j)));
  const tint=hex(color);
  k.grid("buntingCloth",rows,{flip:true,tint,lm:6});
  for(const s of [-1,1]) {
    const z=1.25*s;
    k.tube("wood",beam(z),.028,6,{lm:2,tint:spruce});
    const edge=rows[s>0?8:0], hem=edge.map(([x,y,z],i):V3=>[x,y-.122-r()*.025,z+s*(.015+.014*Math.sin(i*1.7+seed))]);
    k.grid("buntingCloth",[hem,edge],{tint:mul(tint,.91),flip:s<0,lm:4});
    k.tube("cloth",hem,.007,4,{tint:mul(tint,.7),lm:1,fine:true,pc:true,noCast:true});
    const post=seed===6&&s>0?1.77:2.03*s;
    k.tube("wood",[pole(post,-1.25),pole(post,0),pole(post,1.25)],.033,6,{tint:spruce,lm:2});
    for(const t of [-1,1]) {
      const p=pole(post,t*1.25);
      k.tube("wood",[[post,0,p[2]],p],.038,7,{tint:mul(spruce,.92+r()*.26),rot:true,lm:4});
      k.lathe("steel",post,p[1]-.12,p[2],[[.04,0],[.041,.097]],7,{tint:iron,lm:2});
      k.lathe("steel",post,0,p[2],[[.067,0],[.066,.054],[.044,.086],[.043,.164]],7,{tint:iron,lm:2});
      k.tube("wood",[[post,p[1]-.32,p[2]],pole(post-.305*s,t*1.25)],.017,5,{tint:spruce,lm:1});
    }
  }
  k.tube("wood",beam(0),.037,7,{tint:spruce,lm:3});
  const w=name.length>8?1.57:1.28, y=top-.824;
  for(const x of [-w*.36,w*.36]) k.tube("steel",[[x,y+.277,1.337],pole(x,1.25)],.007,4,{tint:iron,lm:1});
  k.box("wood",0,y,1.337,w,.324,.045,{tint:spruce,lm:4,skip:""});
  SIGNS.push({...k.place([0,y+.162,1.365]),text:name,font:"serif",w:w-.044,h:.293,bg:"#eddfc5",edge:"#c1a175",fg:"#382d20"});
}

export function priceCard(k:Kit,x:number,y:number,z:number,text:string,w=.403) {
  k.box("wood",x,y-.072,z,w,.144,.012,{tint:hex("#bb925e"),lm:2,skip:"n"});
  SIGNS.push({...k.place([x,y,z+.01]),text,w,h:.144,bg:"#f6edce",fg:"#492d21",edge:"#e2d6ae",font:"serif"});
}

// Fruit trays sit on nailed pine boxes. A short slat across each end hides the end grain.
export function boxOf(k:Kit,x:number,y:number,z:number,w:number,d:number,h:number,kind:Produce,r:Rand,label?:string) {
  k.at(x,y,z,0,()=>{
    const tint=mul(oak,.83+.27*r()),lip=.145;
    if(h>lip) k.box("wood",0,0,0,w-.034,h-lip,d-.034,{tint:mul(tint,.56),lm:3,skip:"bt"});
    const count=Math.max(1,Math.round(h/.141)),b=h/count;
    for(const s of [-1,1]) {
      for(let j=0;j<count;j++) k.box("wood",0,j*b,s*(d/2-.009),w,b-.006,.018,
        {tint:mul(tint,.78+.3*r()),lm:3,off:[r(),r()],skip:j?"bt":"b"});
      k.box("wood",s*(w/2-.009),0,0,.018,h-.005,d-.036,{tint:mul(tint,.84),lm:3});
      for(const t of [-1,1]) {
        k.box("wood",s*(w/2-.044),0,t*(d/2-.04),.047,h+.006,.044,{tint:mul(tint,.84),rot:true,lm:2});
        for(let j=0;j<count;j++) k.rect("steel",[s*(w/2-.042)-.006,b*(j+.48),t*(d/2+.0015)],
          [.012,0,0],[0,.012,0],{flip:t<0,tint:iron,lm:1,noCast:true,fine:true,pc:true});
      }
    }
    const fill=kind==="corn"?h-.127:kind==="pumpkin"||kind==="squash"?h-.088:h-.042;
    produce(k,kind,0,0,w-.085,d-.075,fill,fill+.011,r,1.13);
    if(label) priceCard(k,0,h-.065,d/2+.006,label);
  });
}

function trestle(k:Kit,w:number,d:number,h:number,z:number,corner=false) {
  k.at(0,0,z,0,()=>{
    // Take a notch out of the last board where it meets the corner trim.
    const inset=corner?.218:0;
    k.box("wood",0,h-.051,inset/2,w,.051,d-inset,{tint:oak,lm:5,skip:""});
    if(corner) k.box("wood",-.588,h-.051,-d/2+inset/2,w-1.176,.051,inset,{tint:oak,lm:5,skip:"s"});
    for(const s of [-1,1]) {
      for(const t of [-1,1]) k.box("wood",s*(w/2-.13),0,t*(d/2-.107)+(t<0?inset:0),.078,h-.051,.078,{rot:true,tint:spruce,lm:3});
      k.box("wood",0,h-.205,s*(d/2-.047)+(s<0?inset:0),w-.12,.154,.042,{tint:spruce,lm:3,skip:"t"});
      k.box("wood",s*(w/2-.13),.128,inset/2,.078,.073,d-.16-inset,{tint:spruce,lm:2});
    }
    k.box("wood",0,.201,0,w-.2,.078,.068,{tint:oak,lm:2});
  });
}

function flowers(k:Kit,x:number,y:number,z:number,sort:number) {
  k.lathe("steel",x,y,z,[[.114,0],[.143,.256],[.152,.26],[.152,.28],[.14,.28],[.133,.239],[0,.23]],10,
    {tint:hex("#85867c"),lm:3});
  BUCKETS.push([...k.place([x,y+.269,z]).p,sort]);
}

function harvest(k:Kit,y:number,z:number,n:number,r:Rand) {
  for(let i=0;i<n;i++) {
    const x=(i-(n-1)/2)*.34+(r()-.5)*.064, a=.105+.052*r();
    const drift=y===0?.178:y<.72?.08:.04;
    gourd(k,x,y,z+drift*Math.cos(i*2.39),a,a*(1.07+.61*r()),["#bd541e","#d68829","#e2cb92","#ba4a16","#d36c1c"][Math.floor(r()*5)],r()*tau);
  }
}

function counter(k:Kit,i:number) {
  const r=rng(731+i);
  if(i===1||i===2) {
    // Two rows at the old fruit and vegetable stands. Sellers have a clear aisle behind them.
    const crops:Produce[]=i===1?["apple","golden","apple","pear","apple"]:["squash","tomato","corn","squash","corn"];
    const tags=i===1?["Macs",undefined,"$2 / lb","$3 / lb","Cortland"]:["$3 each","$2 / lb","3 for $2",undefined,undefined];
    for(let j=0;j<5;j++) {
      const x=(j-2)*.739;
      boxOf(k,x,0,.509,.723,.638,.48,crops[j],r,tags[j]);
      boxOf(k,x,0,-.116,.72,.585,.755,i===1?(j===2?"golden":"apple"):(j===3?"corn":"pumpkin"),r);
    }
    trestle(k,3.7,.45,.765,-.657);
    for(const x of [-1.56,1.56]) flowers(k,x,.765,-.667,i===1?5:1);
    harvest(k,.765,-.637,7,r);
    return;
  }
  const [w,d,h,z]=[[3.8,.9,.551,-.4],[],[],[3.8,1.3,.851,.1],[3.8,.8,.801,-.5],[3.8,1.2,.701,-.1],
    [3.8,1.1,.801,-.2],[3.6,.8,.751,-.5],[3.6,.8,.751,-.5]][i];
  trestle(k,w,d,h,z,i===3);
  if(i===0) {
    for(let j=0;j<7;j++) flowers(k,(j-3)*.51,h,z,[1,5,4,0,2,5,1][j]);
    // Keep the one price clear of both rows of pails.
    k.box("wood",.255,h,z+.257,.026,.635,.019,{tint:oak,lm:2,rot:true});
    priceCard(k,.255,h+.613,z+.273,"$8 a bunch",.752);
  } else if(i===5||i===7) {
    const syrup=i===7;
    for(const x of [-1.32,0,1.32]) preserves(k,x,h,z,syrup,r);
    priceCard(k,0,h-.13,z+d/2-.018,syrup?"$12 / pint":"$9 / jar",.624);
    if(!syrup) {
      harvest(k,0,.94,10,r);
      for(const x of [-1.25,.84,1.2]) gourd(k,x,0,.603,.122,.177,"#d16a1f",r()*tau);
    }
  } else if(i===6) {
    harvest(k,h,z-.252,10,r);
    for(const [j,kind] of (["corn","squash","corn","tomato","squash"] as const).entries())
      boxOf(k,(j-2)*.724,h,z+.242,.7,.5,.176,kind,r,j===2||j===4?undefined:kind==="corn"?"$6 / doz":"$2 / lb");
  } else {
    const sorts:Produce[]=i===8?["pear","apple","golden"]:i===3?["apple","pumpkin","corn"]:["pumpkin","apple","pumpkin"];
    for(const j of [0,1,2]) {
      const x=(j-1)*1.043;
      const label=i===8?["Pears","$2 / lb","Golden"][j]:sorts[j]==="pumpkin"?"$4 each":sorts[j]==="corn"?"$6 / doz":"$2 / lb";
      boxOf(k,x,h,z+(i===3?.262:0),.99,.524,.179,sorts[j],r,label);
    }
    if(i===3) harvest(k,h,z-.299,9,r);
    if(i===4) {
      harvest(k,0,.496,7,r);
      for(const x of [-.88,-.552,.68]) gourd(k,x,0,.094,.145,.215,"#c06924",r()*tau);
      for(const x of [-1.674,1.674]) flowers(k,x,h,z,5);
    }
  }
}

const stands:[number,number,string,string][]=[
  [14,-42,"Flowers","#deceb4"],[26,-43,"Orchard","#ded0b8"],[38,-42,"Produce","#3d5545"],
  [46,-36,"Farm Fresh","#af6251"],[20,-43,"Pumpkins","#b36655"],[32,-43,"Wild Honey","#e2d4b8"],
  [44,-43.5,"Sweet Corn","#465948"],[10,-38,"Maple Syrup","#365044"],[10,-28,"Apples","#e8dbc4"],
];
export function farmStands(k:Kit) {
  stands.forEach(([x,z,name,cloth],i)=>k.at(x,.152,z,x===10?Math.PI/2:0,()=>{
    canopy(k,i,cloth,name);
    counter(k,i);
  }));
}

for(const [x,f] of [[12.46,"rust"],[13.12,"mum"],[13.78,"aster"],[14.45,"mum"],[15.11,"rust"],[15.73,"aster"]] as const)
  beds.push([x,-41.43,f,.91,"tub"]);
beds.push([18.52,-42.48,"mum",.99,"tub"],[21.48,-42.45,"aster",.99,"tub"],
  [20.56,-25.23,"rust",1,"tub"],[21.2,-25.21,"mum",.84,"tub"],[24.94,-25.16,"aster",1.01,"tub"]);
