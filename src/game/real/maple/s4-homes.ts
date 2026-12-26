// The four lots all face north. Keep the low granite step and the kitchen door opposite it.
import type { Kit, V3 } from "@/game/real/kit";
import { hex } from "@/game/real/street";
import type { Lot } from "@/game/real/town/plan";
import { bike, mono, scooter, trike, aerial } from "@/game/real/town/lived";
import { sharedGable } from "./s4-masonry";
import { pumpkin } from "./garden";
import { PAINT as P, chimney, cornice, door, front, gable, sash as windowSash, sign, wallLamp, type Finish, type Opening } from "./house";

const white=hex(P.white), iron=hex(P.ink);
export const HOMES = {
  sophie:{paint:P.white,shutter:P.black,entry:P.walnut},
  dan:{paint:P.barn,shutter:"#303831",entry:"#789589"},
  house3:{paint:P.sage,shutter:P.pine,entry:P.navy},
  house5:{paint:"",shutter:P.blue,entry:P.wine}
};

// Recess the slats between two full-height stiles. The hinge screws into the stile.
function sash(x:number,y:number,w=1.12,h=1.76,panes:2|6=6,paint?:string):Opening {
  const opening=windowSash(x,y,w,h,panes);
  if(!paint) return opening;
  const tint=hex(paint),a=Math.min(.51,w*.435);
  return {...opening,fit(k) {
    opening.fit!(k);
    for(const s of [-1,1]) {
      const t=s*(w/2+.12+a/2);
      k.box("louver",t,.063,.045,a-.098,h-.1,.078,{tint,lm:4,skip:"newbt"});
      for(const q of [-1,1]) {
        k.box("trim",t+q*(a/2-.026),.034,.056,.052,h-.042,.112,{tint,lm:3,skip:"n",rot:true});
        k.box("trim",t,q>0?h-.088:.034,.054,a-.104,.08,.108,{tint,lm:3,skip:"new"});
      }
      k.box("trim",t,h/2-.04,.093,a-.104,.08,.033,{tint,lm:3,skip:"new"});
      for(const v of [.2,h-.23]) k.box("trim",t-s*(a/2-.026),v,.12,.086,.04,.019,{tint:iron,lm:2,skip:"n",fine:true,pc:true});
    }
  }};
}

function rail(k:Kit,a:number,b:number,z:number,y:number) {
  for(const h of [.14,.87]) k.box("trim",(a+b)/2,y+h,z,b-a,.071,.089,{lm:4,tint:white,skip:"ew"});
  const n=Math.ceil((b-a)/.136);
  for(let i=1;i<n;i++) k.box("trim",a+(b-a)*i/n,y+.21,z,.041,.66,.041,{lm:2,tint:white,skip:"bt"});
}

// A shed roof, with the ceiling and the two short returns visible under the slates.
function gallery(k:Kit,a:number,b:number,posts:number[],depth:number) {
  const x=(a+b)*.5,w=b-a, reach=depth+.27, h=2.86, pitch=.54;
  const face:V3=[a,h,reach], run:V3=[0,pitch,-reach];
  k.rect("slate",[a,h+.127,reach],[w,0,0],run,{lm:5});
  k.rect("trim",face,[w,0,0],run,{lm:4,tint:white,flip:true});
  k.rect("trim",face,[w,0,0],[0,.127,0],{lm:4,tint:white});
  for(const end of [a,b]) k.rect("trim",[end,h,reach],run,[0,.127,0],{lm:4,tint:white,flip:end===a});
  k.box("trim",x,h-.143,depth,w-.23,.207,.21,{lm:4,tint:white,skip:"t"});
  k.box("trim",x,h-.074,depth,w-.15,.058,.263,{lm:4,tint:white,skip:""});
  for(const u of posts) {
    k.box("hammered",u,0,depth,.302,.179,.302,{lm:5});
    k.box("trim",u,.179,depth,.211,.786,.211,{lm:4,tint:white});
    k.lathe("trim",u,.965,depth,[[.146,0],[.146,.053],[.103,.086],[.081,.167],[.096,.212],[.07,.27],
      [.07,1.51],[.096,1.56],[.081,1.616],[.125,1.657]],9,{lm:4,tint:white,rot:true});
    k.box("trim",u,2.617,depth,.249,.1,.249,{tint:white,lm:3,skip:"bt"});
    for(const s of [-1,1]) if(u+s*.81>a && u+s*.81<b)
      k.tube("trim",[[u,2.165,depth],[u+s*.13,2.411,depth],[u+s*.31,2.582,depth],[u+s*.67,2.755,depth]],.046,6,{lm:3,tint:white});
  }
}

function swing(k:Kit,x:number) {
  const paint=hex("#46605b");
  k.at(x,0,1.02,0,()=>{
    k.box("trim",0,-.01,-.007,3.594,.115,2.025,{tint:hex("#858079"),lm:5});
    for(const s of [-1,1]) {
      const t=s*.856;
      k.box("trim",t,2.746,-.1525,.091,.164,1.735,{lm:3,tint:white,skip:"ns"});
      k.box("trim",t,2.824,-.967,.127,.51,.106,{lm:3,tint:white,skip:"nt"});
      k.box("trim",t,.485,0,.063,.071,.64,{lm:3,tint:paint,skip:""});
      k.box("trim",t,.554,.207,.061,.192,.061,{lm:2,tint:paint,skip:"bt"});
      k.box("trim",t,.74,0,.086,.055,.61,{lm:3,tint:paint,skip:""});
      k.tube("steel",[[t,.494,-.284],[t,1.24,0],[t,.494,.291]],.012,5,{lm:2,tint:iron});
      k.tube("steel",[[t,1.24,0],[t,2.75,0]],.012,5,{lm:2,tint:iron});
      k.tube("trim",[[t,.487,-.209],[t,1.142,-.363]],.039,6,{tint:paint,lm:3});
    }
    for(let i=0;i<5;i++) {
      k.box("trim",0,.552,-.204+i*.111,1.653,.037,.102,{tint:paint,lm:3,skip:""});
      k.box("trim",0,.639+i*.107,-.246-i*.025,1.684,.093,.037,{tint:paint,lm:3,skip:""});
    }
    k.box("gingham",-.381,.59,-.009,.714,.07,.409,{lm:4,bevel:.025,skip:"b"});
  });
}

// Long slope towards the back garden. The barge boards follow the two pitches.
function saltbox(k:Kit,w:number,d:number,h:number) {
  const peak=3.56, rise=3.61;
  for(const s of [-1,1]) {
    const run=s<0?d-peak:peak, z=s<0?-d:0, v=.27*rise/run;
    k.poly("clapboard",[s>0?w:0,h,z],[0,0,-s],[0,1,0],[[0,0],[d,0],[run,rise]],[],{lm:5,tint:hex(P.barn)});
    k.at(s>0?0:w,h,z,s>0?0:Math.PI,()=>{
      const u:V3=[w+.54,0,0],t:V3=[0,rise+v,-run-.27];
      k.rect("slate",[-.27,.14-v,.27],u,t,{lm:4});
      k.rect("trim",[-.27,-v,.27],u,t,{tint:white,lm:3,flip:true});
      k.rect("trim",[-.27,-v,.27],u,[0,.14,0],{tint:white,lm:4});
      for(const x of [-.27,w+.27]) k.rect("trim",[x,-v,.27],t,[0,.14,0],{tint:white,lm:3,flip:x<0});
    });
  }
  k.box("trim",w/2,h+rise+.09,-peak,w+.57,.079,.18,{tint:iron,lm:3,skip:""});
  chimney(k,7.53,h+2.86,-peak,1.96,1.03);
  aerial(k,10.43,h+2.6,-5.43,2.22);
}

function turret(k:Kit,h:number) {
  // Eight faces and a flared skirt. Each sash lies on a flat of the octagon.
  k.at(9.98,h-.28,-2.02,0,()=>{
    const r=1.66, a=Math.PI/8, flat=r*Math.cos(a);
    k.at(0,0,0,a,()=>k.lathe("cedar",0,0,0,[[r,0],[r,2.68]],8,{lm:4}));
    for(let i=0;i<8;i++) k.at(0,0,0,i*2*a,()=>{
      k.box("trim",0,1.038,flat+.038,.786,1.43,.08,{tint:white,lm:4,skip:"n"});
      k.box("glass",0,1.134,flat+.082,.609,1.244,.018,{lm:1,skip:"n"});
      for(const y of [1.73,2.05]) k.box("trim",0,y,flat+.109,.651,.044,.035,{tint:white,lm:2,skip:"n"});
      k.box("trim",0,1.012,flat+.109,.856,.071,.17,{tint:white,lm:3,skip:"n"});
    });
    k.at(0,0,0,a,()=>{
      k.lathe("trim",0,2.636,0,[[r,0],[1.84,.13],[1.84,.218]],8,{lm:4,tint:white});
      k.lathe("slate",0,2.854,0,[[1.84,0],[1.47,.443],[.1,3.28]],8,{lm:4});
      k.lathe("lampBrass",0,6.134,0,[[.105,0],[.065,.104],[.134,.213],[.059,.317],[0,.67]],9,{lm:2,tint:hex(P.brass)});
    });
  });
}

// A louvred attic vent with an octagonal casing in the Cape gable.
function atticVent(k:Kit,x:number,y:number) {
  k.at(x,y,0,0,()=>{
    const ring=(r:number,z:number):V3[]=>Array.from({length:9},(_,i)=>{
      const a=(i-.5)*Math.PI/4;
      return [r*Math.sin(a),r*Math.cos(a),z];
    });
    k.grid("trim",[ring(.644,.002),ring(.644,.114),ring(.574,.114),ring(.553,.057),ring(.487,.057)],{tint:white,lm:3,flip:true});
    k.grid("trim",[ring(.487,.057),ring(.487,.005),ring(0,.005)],{tint:iron,lm:2,flip:true});
    for(let i=-5;i<=5;i++) {
      const w=Math.min(.897,1.266-Math.abs(i)*.163);
      k.box("trim",0,.0815*i-.029,.04,w,.059,.046,{lm:2,tint:hex("#bec4bc"),skip:"n"});
    }
  });
}

export function home(k:Kit,b:Lot,o:typeof HOMES.sophie) {
  const {w,d,h,door:x}=b, cape=b.id==="sophie",red=b.id==="dan",victorian=b.id==="house3";
  const wall:Finish={...(o.paint?{paint:o.paint}:{mat:"cedar"}),base:.43,brackets:victorian};
  const upper=cape?[2.48,5.21,7.79,10.52]:red?[2.55,6.5,10.45]:victorian?[2.25,4.79,7.25,9.78]:[2.26,5.5,8.74];
  front(k,w,h,[door(x,1.3,2.55,o.entry,cape||red?"panelled":false),sash(w*.19,.943,1.23,1.735,6,o.shutter),
    sash(w*.81,.943,1.23,1.735,6,o.shutter),
    ...upper.map(t=>sash(t,4.26,1.1,victorian?1.99:1.75,victorian?2:6,o.shutter))],wall);
  for(const s of [-1,1]) {
    // The station and number 31 have a party wall.
    const shared=victorian && s===-1;
    k.at(s>0?w:0,0,s>0?0:-d,s*Math.PI/2,()=>{
      const outside=[sash(1.95,.99,1.2,1.71,6,o.shutter),sash(d*.5,1.37,.78,1.12,2,o.shutter),sash(d-1.95,.99,1.2,1.71,6,o.shutter),
        sash(d*.25,4.32,1.13,1.64,6,cape?o.shutter:undefined),sash(d*.75,4.32,1.13,1.64,6,cape?o.shutter:undefined)];
      if(shared) {
        k.at(0,0,-.018,0,()=>front(k,d,h,[],{...wall,corners:false,eaves:false,base:0}));
      } else {
        front(k,d,h,outside,{...wall,eaves:false});
        cornice(k,d,h-.007,P.white,false);
        k.tube("trim",[[.284,.127,.225],[.284,.258,.098],[.284,h-.35,.098],[.284,h-.177,.203]],.042,7,{tint:white,lm:3,rot:true});
      }
    });
  }
  k.at(w,0,-d,Math.PI,()=>{
    front(k,w,h,[door(w/2,1,2.25,o.entry,true),sash(2.26,.98),sash(w-2.26,.98),
      ...[2.35,w/2,w-2.35].map(u=>sash(u,4.33,1.09,1.52,2))],{...wall,brackets:false});
    wallLamp(k,w/2+.92,2.22,true);
  });
  sign(k,x+1.089,1.767,.367,.308,b.name!,red?P.pine:o.entry,P.gilt,.047);
  wallLamp(k,x-1.101,2.36,true);
  k.box("hammered",x,-.02,.32,1.9,.14,.7,{lm:7,bevel:.015});
  pumpkin(k,x+.784,.39,.87,.12);
  if(cape) {
    k.at(w,0,0,Math.PI/2,()=>gable(k,d,w,h,4.22,{paint:P.white,over:.295}));
    atticVent(k,w*.5,h+1.343);
    chimney(k,5.5,h+2.762,-5.78,2.344,.94);
    gallery(k,4.68,12.25,[5.08,7.94,11.86],1.84);
    swing(k,9.9);
    rail(k,8.05,11.75,1.84,.104);
    k.at(11.86,0,0,-Math.PI/2,()=>rail(k,0,1.739,0,.104));
    bike(k,3.8,.47,0,hex("#94733e"),{basket:true,lean:.13});
    pumpkin(k,7.67,.27,1.12,0);
  } else if(red) {
    saltbox(k,w,d,h);
    gallery(k,4.73,8.27,[5.06,7.94],1.38);
    scooter(k,3.35,1,.12,hex("#374f69"),{helmet:hex("#db9f43")});
    pumpkin(k,5.26,.59,1.25,0);
  } else if(victorian) {
    sharedGable(k,w,d,h,2.69,true);
    turret(k,h);
    chimney(k,3.15,h+1.56,-6.2,2.35);
    gallery(k,.28,11.83,[.66,3.34,8.61,11.41],1.82);
    rail(k,.77,3.23,1.82,0);
    rail(k,8.72,11.3,1.82,0);
    // A pie cooling on the old window counter.
    const shelf=w*.81;
    k.box("wood",shelf,.72,.42,1.8,.05,.42,{tint:hex("#986f46"),lm:5,bevel:.01,skip:""});
    for(const s of [-.7,.7]) {
      const x=shelf+s;
      k.tube("steel",[[x,.4,0],[x,.704,.55],[x,.704,0]],.02,5,{tint:iron,lm:1});
    }
    k.lathe("steel",shelf,.77,.44,[[.128,0],[.161,.046],[.174,.047],[.174,.052],[0,.052]],16,{lm:2});
    k.lathe("wood",shelf,.821,.44,[[.144,0],[.15,.016],[.118,.032],[0,.051]],16,{lm:2,tint:hex("#c78349")});
    mono(k,7.75,.95,.35,white);
    mono(k,4.25,.7,.1,hex(P.barn));
    bike(k,2.75,.5,.03,hex("#344948"),{stand:true,lean:.06,basket:true});
  } else {
    gable(k,w,d,h,3.62,{roof:"cedar",mat:"cedar"});
    chimney(k,2.31,h+2.49,-4.49,2.33);
    gallery(k,4.05,7.26,[4.38,6.93],1.56);
    bike(k,2.9,.4,0,hex("#963d33"),{lean:.12});
    bike(k,3.1,1.12,.05,hex("#37564e"),{lean:.1});
    trike(k,9.1,1.7,2.95,hex("#3e607b"),()=>k.box("wood",0,0,0,.5,.3,.4,{tint:hex("#97795c"),lm:4}));
  }
}
