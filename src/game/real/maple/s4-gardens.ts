// The gate opens onto the stepping stones. The guests enter the garden through
// the second gap, beside the house. Leave both sides of the drinks table clear.
import { rng, type Kit, type V3 } from "@/game/real/kit";
import { hex, mul } from "@/game/real/street";
import { bottle } from "@/game/real/town/lived";
import { PAINT as P, picketFence, sign } from "./house";

const white=hex(P.white),ink=hex(P.ink);
export function paling(k:Kit,x:number,z:number,width:number,angle=0,paint="#c5c6b8") {
  k.at(x,.14,z,angle,()=>{
    const n=Math.ceil(width/2.5);
    for(const s of [-1,1]) {
      k.rect("clapboard",[s>0?0:width,.071,s*.046],[width*s,0,0],[0,1.346,0],{tint:hex(paint),rot:true,lm:5});
    }
    k.box("trim",width/2,1.414,0,width,.064,.125,{tint:white,lm:2,skip:""});
    for(let i=0;i<=n;i++) k.box("trim",i*width/n,0,0,.15,1.536,.151,{tint:white,lm:3,rot:true});
  });
}

function drinks(k:Kit) {
  k.at(-57,.152,66,0,()=>{
    for(const x of [-1.34,1.34]) for(const z of [-.395,.395])
      k.box("wood",x,-.012,z,.083,.696,.083,{lm:3,tint:hex("#8a6743")});
    k.box("wood",0,.682,0,3,.068,1.1,{tint:hex("#997858"),lm:5,skip:""});
    k.box("gingham",0,.75,0,3.1,.038,1.2,{lm:5,skip:"b"});
    for(const z of [-.596,.596]) k.box("gingham",0,.526,z,3.1,.227,.009,{lm:4,skip:"bt"});
    for(const x of [-1.23,-1.03,-.83]) bottle(k,x,.788,.108,hex("#445327"));
    for(let i=0;i<7;i++) {
      const t=.697+i%4*.162,z=i<4?.135:-.057;
      k.lathe("trim",t,.788,z,[[.031,0],[.045,.111],[.039,.111],[.025,.014],[0,.014]],8,{tint:i%2?white:hex(P.barn),lm:2});
    }
    k.lathe("trim",0,.788,0,[[.2,0],[.289,.04],[.278,.062],[0,.042]],14,{tint:white,lm:3});
    for(let i=0;i<6;i++) {
      const a=i*Math.PI/3;
      k.lathe("wood",Math.sin(a)*.147,.839,Math.cos(a)*.147,[[.058,0],[.068,.068],[.059,.087],[0,.096]],8,{lm:2,tint:hex("#bc793e")});
    }
  });
}

function letterBox(k:Kit,x:number,z:number,n:string) {
  k.at(x,.14,z,Math.PI,()=>{
    k.box("trim",0,0,0,.114,1.068,.114,{tint:white,lm:3,rot:true});
    k.box("trim",0,.885,.11,.134,.094,.72,{tint:white,lm:3,skip:""});
    k.tube("trim",[[0,.569,0],[0,.877,.331]],.045,5,{lm:3,tint:white});
    k.box("poste",0,.975,.134,.27,.198,.53,{tint:ink,lm:3,skip:"t"});
    const arc=(v:number):V3[]=>Array.from({length:11},(_,i)=>[-.135*Math.cos(i*Math.PI/10),1.173+.135*Math.sin(i*Math.PI/10),v]);
    k.grid("poste",[arc(.399),arc(-.131)],{tint:ink,lm:3});
    for(const v of [.399,-.131]) k.poly("poste",[0,0,v],[1,0,0],[0,1,0],arc(v).reverse().map(([a,b])=>[a,b]),[],{tint:ink,lm:2,flip:v<0});
    k.box("steel",.147,1.053,.125,.023,.331,.033,{tint:hex("#b33427"),lm:2,skip:""});
    k.box("steel",.146,1.311,.17,.025,.084,.099,{tint:hex("#b33427"),lm:2,skip:""});
    k.at(0,0,.399,0,()=>sign(k,0,1.022,.229,.181,n,P.ink,P.cream,.016));
  });
}

function leaves(k:Kit,x:number,z:number,seed:number){
  const r=rng(seed),paint=[P.barn,"#995126","#b87b2c","#814527","#cf942a"];
  k.at(x,.14,z,r(),()=>{
    // A mound of brown leaves under the brighter ones.
    const level=(d:number)=>.226*(1-d*d);
    const ring=(d:number)=>Array.from({length:13},(_,i):V3=>[.65*d*Math.cos(i*Math.PI/6),level(d),-.377*d*Math.sin(i*Math.PI/6)]);
    k.grid("soil",[ring(1),ring(.72),ring(0)],{lm:3,tint:hex("#a16739")});
    for(let i=0;i<125;i++){
      const d=Math.sqrt(r())*1.35,a=i*2.3999,t=.645*d*Math.cos(a),v=.37*d*Math.sin(a),s=.036+r()*.037;
      k.at(t,Math.max(0,level(d))+.003,v,a,()=>k.grid("trim",[[[-s,.017,s*.46],[0,0,s],[s,.025,s*.41]],[[0,.043,-s],[0,.037,-s],[0,.043,-s]]],
        {lm:.5,tint:mul(hex(paint[i%5]),.6+r()*.5),fine:true,noCast:true}));
    }
  });
}

export function gardens(k:Kit) {
  for(const [x,w] of [[-47.35,2.15],[-42.9,6.25]]) k.at(x+w,.14,46.15,Math.PI,()=>picketFence(k,w));
  k.at(-45.15,.14,46.31,-Math.PI/2,()=>picketFence(k,1.29));
  paling(k,-62,70.48,16);
  paling(k,-62,58.5,11.902,-Math.PI/2);
  paling(k,-46,58.5,.9,-Math.PI/2);
  paling(k,-46,62.8,7.596,-Math.PI/2);
  drinks(k);
  for(const z of [63.5,68.5]) {
    const p=(u:number):V3=>[-61.6+u*15.2,2.922-.375*Math.sin(Math.PI*u),z];
    for(const x of [-61.6,-46.4]) k.box("trim",x,.14,z,.078,2.84,.078,{lm:3,tint:white,rot:true});
    k.tube("wire",Array.from({length:25},(_,i)=>p(i/24)),.011,4,{tint:ink,lm:1});
    for(let i=1;i<24;i++) {
      const [x,y]=p(i/24);
      k.lathe("steel",x,y-.068,z,[[.019,0],[.022,.073]],6,{tint:ink,lm:1});
      k.lathe("milk",x,y-.166,z,[[0,0],[.047,.023],[.042,.065],[.016,.098]],7,{tint:[1.6,1.13,.53],lm:1});
    }
  }
  letterBox(k,-45.7,46.529,"12");
  letterBox(k,-37.035,46.56,"24");
  letterBox(k,115.07,47.87,"53");
  leaves(k,-40.469,48.66,33);
  leaves(k,-63.47,50.093,47);
  leaves(k,116.2,47.9,48);
}
