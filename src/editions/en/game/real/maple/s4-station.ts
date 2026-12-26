// Union Station. From the front left corner the platforms run west.
import type { Kit, V3 } from "@/game/real/kit";
import { hex } from "@/game/real/street";
import type { Lot } from "@/game/real/town/plan";
import { SIGNS } from "@/game/real/town/parts";
import { boxes, roller, sacks, suitcase } from "@/game/real/town/lived";
import { PAINT as P, chimney, door, front, sign, wallLamp } from "./house";
import { clock, drain, sharedGable, stringCourse, windowBay } from "./s4-masonry";
import { lobby } from "./s8-lobby";

const pine=hex("#1b3932"), brass=hex("#b18a51"),white=hex(P.white);
const rail=(k:Kit,p:V3[],d:number)=>k.tube("poste",p,d,7,{tint:pine,lm:3});

function suspended(k:Kit,x:number,z:number,w:number,h:number,y:number,text:string,rot=0) {
  k.at(x,y,z,rot,()=>{
    k.box("trim",0,0,0,w,h,.089,{lm:4,tint:hex(P.navy),skip:""});
    for(const a of [0,Math.PI]) k.at(0,0,0,a,()=>{
      SIGNS.push({...k.place([0,h*.5,.051]),w:w-.044,h:h-.06,text,bg:P.navy,fg:P.white,edge:P.gilt,font:"serif"});
    });
  });
}

function canopy(k:Kit,t:number,track:string) {
  const y=(z:number)=>3.583-.067*z;
  const half=5.28, run=4.78;
  k.at(t,0,0,0,()=>{
    // The thin roof has a white boarded soffit, with all four edges closed.
    k.rect("slate",[-half,y(run)+.116,run],[half*2,0,0],[0,.067*run,-run],{lm:5});
    k.rect("clapboard",[-half,y(run),run],[half*2,0,0],[0,.067*run,-run],{tint:white,lm:5,flip:true});
    k.box("trim",0,y(run)-.047,run,half*2+.146,.176,.135,{tint:white,lm:4,skip:""});
    k.box("poste",0,y(run)+.084,run+.087,half*2+.202,.065,.09,{tint:pine,lm:3,skip:""});
    for(const a of [-1,1]) {
      k.rect("trim",[a*half,y(run),run],[0,.067*run,-run],[0,.116,0],{lm:3,tint:white,flip:a<0});
      rail(k,[[a*half,y(run)+.069,run],[a*half,y(0)+.069,0]],.056);
    }
    for(const z of [.19,1.2,2.59,4,4.59]) k.box("poste",0,y(z)-.107,z,half*2-.037,.115,.084,{tint:pine,lm:3,skip:"t"});
    for(const x of [-4.6,0,4.6]) {
      for(const z of [1.2,4]) {
        const h=y(z)-.196;
        k.box("hammered",x,0,z,.342,.167,.342,{lm:5,bevel:.018});
        k.lathe("poste",x,.166,z,[[.128,0],[.128,.041],[.092,.074],[.078,.167],[.069,h-.38],[.102,h-.313],[.102,h-.28],[.08,h-.25],[.088,h-.16]],12,{tint:pine,lm:5});
        k.lathe("lampBrass",x,.91,z,[[.076,0],[.088,.016],[.077,.028],[.077,.071],[.088,.082],[.076,.096]],10,{tint:brass,lm:2});
        for(const s of [-1,1]) if(Math.abs(x+s)<half)
          rail(k,[[x,h-.623,z],[x+.094*s,h-.352,z],[x+.253*s,h-.138,z],[x+.562*s,h+.093,z]],.029);
        const dir=z===4?-1:1;
        rail(k,[[x,h-.648,z],[x,h-.386,z+dir*.073],[x,h-.125,z+dir*.241],[x,h+.084,z+dir*.549]],.029);
      }
      const beam:V3=[0,y(run)-y(.084),run-.084];
      for(const s of [-1,1]) k.rect("poste",[x+s*.059,y(.084)-.196,.084],beam,[0,.184,0],{lm:3,tint:pine,flip:s>0});
      k.rect("poste",[x-.059,y(.084)-.196,.084],[.118,0,0],beam,{lm:3,tint:pine});
      k.rect("poste",[x-.059,y(run)-.196,run],[.118,0,0],[0,.184,0],{tint:pine,lm:2});
    }
    for(const x of [-2.3,2.3]) {
      const h=y(2.59)-.108;
      k.box("steel",x,h-.062,2.59,1.367,.064,.209,{tint:pine,lm:3,skip:"t",bevel:.008});
      k.box("milk",x,h-.103,2.59,1.231,.043,.121,{tint:[1.32,1.16,.88],lm:2,skip:"t",bevel:.011});
    }
    for(const x of [-.863,.863]) rail(k,[[x,y(4)-.09,4],[x,2.937,3.59],[x,2.737,3.59]],.015);
    suspended(k,0,3.59,2.452,.564,2.174,track);
    // The keeper's clock hangs from the inner row, clear of the seats below it.
    rail(k,[[0,2.949,1.2],[1.726,2.949,1.2]],.036);
    rail(k,[[0,2.391,1.2],[.213,2.697,1.2],[.559,2.847,1.2],[.981,2.949,1.2]],.023);
    rail(k,[[1.416,2.991,1.2],[1.416,2.856,1.2]],.042);
    k.at(1.416,2.477,1.2,-.77,()=>clock(k,.423,P.ink,true));
    if(track==="Track 2") {
      // The glass screen on Oak Avenue faces the end of the platform.
      const x=4.6;
      for(const [y,h] of [[.227,2.247],[2.832,.174]]) k.rect("pane",[x,y,1.233],[0,0,2.733],[0,h,0],{lm:.5,noCast:true});
      for(const z of [1.232,3.396]) k.rect("pane",[x,2.474,z],[0,0,.552],[0,.358,0],{lm:.5,noCast:true});
      for(const h of [.223,1.191,3.011]) k.box("poste",x,h,2.6,.062,.059,2.806,{tint:pine,lm:3,skip:"ns"});
      for(const [y,h] of [[.231,2.243],[2.832,.204]]) k.box("poste",x,y,2.59,.061,h,.055,{tint:pine,lm:3,skip:"bt"});
      suspended(k,x,2.59,1.612,.358,2.474,"Oak Avenue",Math.PI/2);
    }
    rail(k,[[4.787,3.35,4.833],[4.787,3.026,4.79],[4.787,2.864,4.092],[4.787,.23,4.092],[4.787,.1,4.269]],.043);
  });
}

function entry(k:Kit) {
  // A pair of doors with sidelights fills the station's five metre opening.
  k.at(17,0,0,0,()=>{
    door(0,2.548,3.138,P.green,"clear").fit!(k);
    lobby(k,"station",5,3.138);
    for(const s of [-1,1]) {
      k.at(s*1.95,.646,0,0,()=>windowBay(0,0,1.101,2.31,P.white,3,4,"clear").fit!(k));
      k.box("granite",s*1.924,0,-.038,1.154,.553,.267,{lm:5});
      k.box("trim",s*1.346,0,.027,.161,3.213,.246,{tint:white,lm:4,skip:"ntb"});
    }
    k.box("trim",0,3.121,-.046,5,.748,.193,{lm:4,tint:white,skip:"n"});
    k.at(0,3.94,0,0,()=>windowBay(0,0,5,1.46,P.white,10,3).fit!(k));
    for(const s of [-1,1]) {
      k.box("granite",s*2.962,0,.14,.654,5.612,.28,{lm:6,skip:"n"});
      for(const y of [.659,5.28]) k.box("hammered",s*2.962,y,.178,.805,.23,.356,{lm:5,skip:"n"});
      k.at(s*2.962,0,.28,0,()=>wallLamp(k,0,2.959,true));
    }
    k.box("hammered",0,5.592,.153,7.19,.309,.651,{lm:5,skip:"n"});
    sign(k,0,3.139,5.476,.705,"Union Station",P.pine,P.gilt,.227);
    // The front gable meets the main slates in two valleys.
    const tip=9.962,base=5.901,w=5.16;
    k.poly("redbrick",[0,0,.302],[1,0,0],[0,1,0],[[-w,base],[w,base],[0,tip]],[],{lm:6});
    for(const s of [-1,1]){
      const e:V3=[s*w,base,.543],u:V3=[-s*w,tip-base,0];
      k.grid("slate",[[e,[0,tip,.543]],[ [s*4.86,base+.236,0],[0,tip,-8] ]],{lm:5,flip:s>0});
      k.rect("trim",e,u,[0,-.183,0],{lm:4,tint:white,flip:s<0});
      k.rect("trim",[s*w,base-.183,.543],u,[0,0,-.594],{tint:white,lm:3,flip:s<0});
    }
    k.box("trim",0,base-.198,.249,w*2+.051,.2,.624,{tint:white,lm:4,skip:""});
    k.at(0,7.48,.427,0,()=>clock(k,1.129));
  });
}

export function station(k:Kit,b:Lot) {
  const {w,d}=b;
  const wall={mat:"redbrick" as const,base:.56,brackets:false};
  const bays=[2.2,5.6,9,12.2,21.8,25,28.4,31.8];
  front(k,w,6,[...bays.map(x=>windowBay(x,.739,2.139,2.328,P.white,4,4)),
    {x:17,y:0,w:5,h:5.4}],{...wall,eaves:false});
  for(const x of [.295,w-.295]) drain(k,x,5.781);
  for(const x of [0,22.26]) k.at(x,0,0,0,()=>{
    stringCourse(k,11.74,5.484,.117,.101);
    k.box("trim",5.86,5.772,.136,11.744,.139,.286,{lm:4,tint:white,skip:"n"});
  });
  entry(k);
  k.at(0,0,-d,-Math.PI/2,()=>{
    front(k,d,6,[3,7.99,13].map(x=>windowBay(x,1.18,1.52,2.24)),wall);
    stringCourse(k,d,5.484,.117,.101);
    // Paired timber vents high on the street gable.
    for(const x of [7.28,8.72]) {
      k.box("louver",x,6.53,.042,1.023,1.412,.097,{tint:pine,lm:3,skip:"n"});
      for(const s of [-1,1]) {
        k.box("trim",x+s*.559,6.501,.044,.096,1.469,.115,{tint:white,lm:3,skip:"n"});
        k.box("hammered",x,7.187+s*.757,.073,1.371,.136,.181,{lm:3,skip:"n"});
      }
    }
    drain(k,15.48,5.77);
  });
  // The neighbouring house meets the last ten metres of the west wall.
  k.at(w,0,0,Math.PI/2,()=>front(k,d,6,[windowBay(13,1.18,1.52,2.24)],{...wall,base:0,eaves:false}));
  k.at(w,0,-d,Math.PI,()=>{
    front(k,w,6,[door(27.9,1.2,2.3,P.pine),...[2.4,6.2,20.4,24.2,31.6].map(x=>windowBay(x,2.9,2,1,P.white,4,2)),
      {x:11,y:0,w:3,h:3},{x:15.4,y:0,w:3,h:3}],wall);
    for(const x of [11,15.4]) {
      roller(k,x,3,3,{z:-.25,open:x===11?.12:0,tint:pine});
      for(const s of [-1,1]) k.box("hammered",x+s*1.5,0,-.116,.114,3,.37,{lm:4,skip:"nt"});
      k.box("hammered",x,3,-.127,3.386,.174,.395,{lm:4,skip:"n"});
      k.rect("plain",[x-1.5,0,-.45],[3,0,0],[0,3,0],{tint:[.02,.02,.02],lm:1,noCast:true});
    }
    k.box("hammered",13.2,0,.75,8.2,.42,1.5,{lm:5,bevel:.025});
    k.at(0,.42,0,0,()=>{sacks(k,13.3,.7,.1,4,hex("#cfc6b0"),6);boxes(k,16.7,.5,21,4)});
    sign(k,13.2,3.35,3.6,.549,"Baggage & Freight",P.pine,P.cream);
    for(const x of [.518,18.48,33.42]) drain(k,x,5.786);
    stringCourse(k,w,4.538,.112,.128);
    for(const x of [11,15.4]) wallLamp(k,x,4.142);
    wallLamp(k,28.92,2.359,true);
  });
  sharedGable(k,w,d,6,3.84);
  chimney(k,7.12,8.12,-6.49,2.56,1.067);
  chimney(k,27.26,8.12,-6.49,2.56,1.067);
  canopy(k,7.4,"Track 1");
  canopy(k,26.6,"Track 2");
  for(const [x,z,a,c,s] of [[9.4,2.1,.3,"#24406b",1],[9.95,2.3,-.2,"#86372b",.8],[28.9,2,.1,"#335b47",.95],[22.92,.65,1.2,"#3a3a3c",1]] as const)
    suitcase(k,x,z,a,hex(c),s);
  k.box("cloth",10.5,0,2.05,.55,.3,.34,{tint:hex("#6b5a3a"),lm:4,bevel:.063});
  boxes(k,25.4,.85,12,3);
  for(const t of [3.9,30.1]) sign(k,t,1.403,.842,.703,"Union|Station","#39312b",P.gilt,.054);
  for(const t of [10.6,23.4]) sign(k,t,1.38,.997,.703,t<17?"Boston|11:05 a.m.":"Seaside|10:15 a.m.",P.navy,P.white,.064);
  k.at(13.875,0,.54,0,()=>{
    k.box("poste",0,0,0,.893,1.914,.69,{lm:5,tint:pine,bevel:.026});
    k.box("trim",0,.811,.345,.755,.766,.046,{lm:4,tint:hex(P.ink),skip:"n"});
    for(let i=0;i<4;i++) for(let j=0;j<5;j++) {
      const t=(j-2)*.134,y=.853+i*.179;
      k.lathe("gloss",t,y,.408,[[.048,0],[.048,.119],[.031,.126],[0,.126]],7,{tint:hex(["#9f4d36","#d19c4f","#e7d9be"][j%3]),lm:2});
      k.box("steel",t,y-.023,.407,.132,.026,.097,{tint:brass,lm:1});
    }
    sign(k,0,1.608,.779,.242,"Cold Drinks",P.pine,P.cream,.37);
    k.box("rubber",0,.228,.351,.641,.173,.035,{lm:2,tint:hex(P.black)});
  });
}

// The smaller shelter across from the mill. The seat stays on its original line.
export function busStop(k:Kit) {
  k.at(-10,.152,44.75,0,()=>{
    for(const x of [-1.8,1.8]) for(const z of [-.86,.6]){
      k.box("hammered",x,0,z,.225,.124,.225,{lm:4});
      rail(k,[[x,.124,z],[x,2.5,z]],.049);
      rail(k,[[x,2.104,z],[x*.806,2.485,z]],.023);
    }
    k.box("poste",0,2.486,-.05,4.104,.126,1.809,{tint:pine,lm:5,skip:""});
    k.box("trim",0,2.467,-.05,3.91,.023,1.693,{tint:white,lm:4,skip:"t"});
    for(const x of [-1.8,0,1.8]) k.box("poste",x,.24,.601,.053,2.26,.051,{lm:3,tint:pine});
    for(const h of [.246,1.272,2.347]) k.box("poste",0,h,.601,3.6,.046,.069,{lm:3,tint:pine});
    k.rect("pane",[1.79,.258,.599],[-3.58,0,0],[0,2.093,0],{lm:.5,noCast:true});
    for(const x of [-1.113,1.113]) k.box("poste",x,0,.35,.091,.441,.362,{tint:pine,lm:3});
    for(let i=0;i<4;i++) k.box("wood",0,.44,.194+i*.104,3,.05,.097,{tint:hex("#8a583a"),lm:5,skip:""});
    k.at(0,0,0,Math.PI,()=>sign(k,0,2.247,1.953,.337,"Oak Avenue",P.pine,P.gilt,.99));
    for(const x of [-.789,.789]) rail(k,[[x,2.496,-.7],[x,2.399,-.937]],.016);
  });
}
