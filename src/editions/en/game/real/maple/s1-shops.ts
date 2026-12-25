import { rng, type Kit, type V3 } from "@/game/real/kit";
import { hex, mul, PANES } from "@/game/real/street";
import type { Lot } from "@/game/real/town/plan";
import { SIGNS } from "@/game/real/town/lists";
import { PAINT as P, door, front, sign, wallLamp, type Opening } from "./house";
import { beds } from "./planting";
import { boxOf } from "./s1-farms";

const pine=hex(P.pine), ink=hex(P.black), white=hex(P.white), brass=hex(P.brass);
const brick={mat:"redbrick" as const,base:.305};

// The dark glass reflects the street. Shelves, bottles and lamps stand in the reveal.
function pane(k:Kit,x:number,y:number,z:number,w:number,h:number,n:number) {
  PANES.push({...k.place([x,y,z]),w,h,mx:n,my:1,top:h,shop:true});
  k.rect("glass",[x-w/2,y,z],[w,0,0],[0,h,0],{tint:[.039,.044,.038],lm:1,noCast:true});
}

function pendant(k:Kit,x:number,y:number,z:number,ceiling:number) {
  k.tube("rubber",[[x,y+.206,z],[x,ceiling,z]],.011,5,{lm:1,tint:ink});
  k.lathe("lampBrass",x,y+.139,z,[[.139,0],[.127,.034],[.053,.072],[.031,.126],[0,.126]],9,{lm:2,tint:brass});
  k.lathe("milk",x,y,z,[[0,0],[.095,.019],[.166,.072],[.159,.117],[.118,.149]],12,{lm:2,tint:[1.65,1.3,.92]});
}

// Tins, paper sacks and bottles on broad wooden shelves.
function shelf(k:Kit,x:number,y:number,z:number,w:number,seed:number,rows:number) {
  const r=rng(seed),oak=hex("#9c7044");
  for(let j=0;j<rows;j++) {
    const h=y+j*.357;
    k.box("wood",x,h,z,w,.049,.299,{tint:oak,lm:3,skip:"n"});
    const groups=Math.round(w/.78);
    for(let i=0;i<groups;i++) {
      const t=x-w/2+(i+.5)*w/groups, n=3+Math.floor(r()*2),b=.148+.117*r(), d=.76*w/groups/n;
      const bottles=(i+seed+j)%3===1;
      const c=hex(["#87552c","#d7b681","#51372a","#a35433","#5b6b46","#97513c"][(i+seed+2*j)%6]);
      for(let m=0;m<n;m++) {
        const u=t+(m-(n-1)/2)*(d+.022), q={lm:1,tint:mul(c,.78+.24*r()),noCast:true,fine:true};
        if(bottles) k.lathe("gloss",u,h+.049,z,[[.059,0],[.059,b*.69],[.026,b*.84],[.026,b],[0,b]],6,q);
        else k.box("trim",u,h+.049,z,d,b,.157,{...q,skip:"nb"});
        k.rect("cloth",[u-d*.38,h+.079,z+(bottles?.059:.08)],[d*.76,0,0],[0,b*.395,0],
          {lm:1,tint:hex(j%2?"#bc9e6d":"#dfd0aa"),fine:true,pc:true,noCast:true});
      }
    }
  }
}

function shoppingCart(k:Kit,x:number,z:number,turn:number) {
  k.at(x,-.003,z,turn,()=>{
    const silver=hex("#b3b8b6");
    const rail=(path:V3[],r=.009,small=false)=>k.tube("chrome",path,r,small?3:6,{tint:silver,lm:1.3,fine:small,noCast:small});
    for(const s of [-1,1]) {
      const u=.215*s;
      rail([[u,.154,-.373],[u,.154,.323],[u,.196,.358],[u,.527,.323],[u,.953,.454]],.016);
      rail([[u,.183,-.343],[u,.475,.314]],.013);
      rail([[u,.414,-.29],[u,.153,-.302]],.014);
      for(const v of [-.314,.32]) {
        k.tube("rubber",[[u-.021,.063,v],[u+.021,.063,v]],.063,10,{tint:ink,lm:1});
        k.tube("steel",[[u-.026,.063,v],[u+.026,.063,v]],.03,8,{tint:silver,lm:1});
        rail([[u-.023,.063,v],[u-.023,.13,v+.017],[u,.152,v+.017],[u+.023,.13,v+.017],[u+.023,.063,v]],.01);
      }
    }
    const corner=(s:number,t:number,u:number):V3=>[s*(.22+.043*u),.421+.435*u,t*(.323+.064*u)-.027];
    for(let j=0;j<=6;j++) {
      const a=j/6;
      rail([[1,1],[1,-1],[-1,-1],[-1,1],[1,1]].map(([s,t])=>corner(s,t,a)),j%6?.005:.013,j%6!==0);
    }
    for(const t of [-1,1]) {
      for(let j=-6;j<=6;j++) rail([corner(t,j/6,0),corner(t,j/6,1)],.0045,true);
      for(let j=-3;j<=3;j++) rail([corner(j/4,t,0),corner(j/4,t,1)],.0045,true);
    }
    for(let j=-3;j<=3;j++) rail([corner(j/4,1,0),corner(j/4,-1,0)],.005,true);
    rail([[-.215,.935,.446],[-.215,.978,.477],[.215,.978,.477],[.215,.935,.446]],.017);
    k.tube("rubber",[[-.196,.978,.477],[.196,.978,.477]],.023,8,{tint:pine,lm:2});
  });
}

// Keep all three bays and the cross aisle behind the island counters open.
function marketBay(k:Kit,x:number,w:number,entry:boolean) {
  const d=.45,top=4.07;
  for(const s of [-1,1]) {
    const u=x+s*w/2;
    k.rect("redbrick",[u,0,0],[0,0,-d],[0,top,0],{lm:7,flip:s>0});
    k.box("trim",u-s*.057,0,-.153,.114,top,.185,{tint:pine,rot:true,skip:"bt",lm:5});
  }
  k.rect("wood",[x-w/2,top,0],[w,0,0],[0,0,-d],{flip:true,tint:hex("#7b5a40"),lm:3});
  pane(k,x,3.151,-.183,w-.224,.916,3);
  k.box("trim",x,3.073,-.114,w,.105,.21,{tint:pine,skip:"ew",lm:4});
  for(const a of [-1,1]) k.box("trim",x+w*a/6,3.178,-.138,.061,.892,.104,{tint:pine,lm:3,skip:"bt"});
  k.box("hammered",x,top,.052,w+.36,.218,.2,{lm:5,skip:"n"});
  if(entry) return;
  // This glass ends at the old rear edge of the wooden bin. One can still walk behind it.
  const back=-2.666;
  k.box("trim",x,0,-2.262,3.6,.686,.904,{tint:pine,lm:4});
  k.box("wood",x,.686,-2.262,3.62,.067,.916,{tint:hex("#b58d60"),lm:4,skip:""});
  pane(k,x,.753,back,3.6,3.847,3);
  k.rect("clapboard",[x+1.8,.753,back-.032],[-3.6,0,0],[0,3.847,0],{lm:4,tint:hex("#a9a27b")});
  for(const m of [-1.8,-.6,.6,1.8]) {
    k.box("trim",x+m,.753,back+.023,.064,3.847,.119,{tint:pine,lm:3,rot:true,skip:"bt"});
  }
  for(const y of [.753,2.965,3.689]) k.box("trim",x,y,back+.059,3.6,.08,.134,{tint:pine,lm:4,skip:""});
  for(const a of [-1,1]) k.at(x+a*1.2,0,0,0,()=>shelf(k,0,1.193,-2.423,1.094,Math.floor(x+a*2),3));
  const r=rng(Math.round(x*37));
  for(let i=-2;i<=2;i++) boxOf(k,x+.695*i,.753,-2.105,.67,.493,.16,
    i===0?"pumpkin":i===1?"golden":i===-2?"squash":"apple",r);
}

export function harborMarket(k:Kit,b:Lot) {
  const {w,d,h,door:x}=b;
  const bays=[{x:3.4,w:4.4},{x,w:4.6},{x:15.6,w:4.4}];
  front(k,w,h,bays.map(a=>({...a,y:0,h:4.07})),brick);
  for(const a of bays) marketBay(k,a.x,a.w,a.x===x);
  for(const dir of [-1,1]) k.at(dir===1?w:0,0,dir===1?0:-d,dir*Math.PI/2,()=>{
    front(k,d,h,[],{...brick,brackets:false});
  });
  k.at(w,0,-d,Math.PI,()=>front(k,w,h,[],{...brick,brackets:false}));
  k.rect("slate",[0,h,0],[w,0,0],[0,0,-d],{lm:2});
  // The return walls and oak ceiling enclose the original recess.
  k.rect("paving",[.4,-.002,0],[18.2,0,0],[0,0,-5.5],{lm:7,noCast:true});
  k.rect("wood",[.4,4.6,-5.5],[18.2,0,0],[0,0,5.5],{lm:4,tint:hex("#a7825d")});
  for(const [a,dir] of [[.4,1],[18.6,-1]]) k.rect("redbrick",[a,0,0],[0,0,-5.5],[0,4.6,0],{lm:5,flip:dir<0});
  k.at(19,0,-.45,Math.PI,()=>front(k,w,4.6,bays.map(a=>({x:w-a.x,w:a.w,y:0,h:4.07})),{...brick,base:0,eaves:false}));
  for(let j=0;j<13;j++) k.box("wood",.63+j*1.48,4.446,-2.974,.111,.154,5.05,{lm:2,tint:hex("#694b34"),skip:"tns"});
  k.at(.4,0,-5.5,0,()=>front(k,18.2,4.6,[door(9.1,2.61,3.182,P.pine,true)],{paint:"#cabca0",base:.535,eaves:false}));
  for(const a of [3.4,6.45,9.5,12.55,15.6]) pendant(k,a,2.68,-1.286,4.6);
  for(const a of [3.4,15.6]) {
    shelf(k,a,.538,-5.326,4.75,Math.round(a),5);
    k.box("trim",a,0,-5.054,4.83,.527,.892,{tint:pine,lm:4});
    pendant(k,a,2.79,-3.925,4.6);
  }
  k.at(0,0,-5.5,0,()=>sign(k,x,3.467,4.8,.513,"Fresh from the Harbor",P.pine,P.cream,.13));
  // A white bead all round the sign, over the stone headers.
  k.box("trim",x,4.433,.064,7.88,1.19,.128,{lm:5,tint:white,skip:"n"});
  sign(k,x,4.492,7.755,1.069,b.name!,P.pine,"#f2dfb6",.168);
  for(const a of [6.45,12.55]) wallLamp(k,a,3.316);
  const r=rng(332);
  for(const a of [2.2,16.8]) {
    boxOf(k,a-.5,-.003,.605,.976,.837,.741,a<9?"apple":"squash",r,"$2 / lb");
    boxOf(k,a+.5,-.003,.605,.976,.837,.741,"pumpkin",r,"$4 each");
    boxOf(k,a-.469,-.003,1.254,.687,.444,.327,"corn",r,"$6 / doz");
  }
  shoppingCart(k,.289,1.189,.04);
  shoppingCart(k,.897,1.252,-.045);
}
beds.push([-47.94,-46.021,"aster",.99,"tub"],[-50.11,-46.019,"mum",.96,"tub"],
  [-53.875,-46.087,"rust",1.01,"tub"],[-56.123,-46.036,"hydrangea",1.14,"tub"]);
