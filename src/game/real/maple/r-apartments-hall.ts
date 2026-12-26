// The last flight to the second floor. The rest of the building is beyond the door below.
import { turned } from "@/game/real/rooms/shapes";
import { framed } from "@/game/real/rooms/furniture";
import { leaf } from "@/game/real/rooms/parts";
import { sheetSign } from "@/game/real/rooms/office";
import { hex, mul, type RoomSet } from "@/game/real/rooms/set";
import { HARBOR as C } from "./in-parts";
import { notice } from "./r-apartments-paper";

export function stairs(R:RoomSet) {
  const k=R.k, x=-4.4, z=5.1, run=4.4, width=1.36, H=2.34, depth=.263;
  const hole:[number,number][]=[[1.2,.54],[5.6,.54],[5.6,1.9],[1.2,1.9]];
  k.poly("floorboards",[-10,0,7],[1,0,0],[0,0,-1],[[0,0],[20,0],[20,14],[0,14]],[hole],
    {tint:hex("#735d49"),rot:true,lm:22,noCast:true});
  R.solids.push([x-run-.12,z-.11,x+.06,z+width+.11]);
  const trim={tint:hex("#899b99"),lm:8}, wood={tint:C.walnut,lm:9};
  // Below the landing the treads must not cast contact patches at floor height.
  k.with({part:"backStair"},()=>k.at(x,0,z,0,()=>{
    k.rect("beadboard",[0,-H,0],[-run,0,0],[0,H,0],{...trim,flip:true});
    k.rect("beadboard",[-run,-H,width],[run,0,0],[0,H,0],{...trim,flip:true});
    k.rect("beadboard",[-run,-H,width],[0,0,-width],[0,H,0],trim);
    k.rect("floorboards",[-run,-H,width],[run-12*depth,0,0],[0,0,-width],{tint:C.oak,lm:11});
    k.at(-run,-H,width/2,Math.PI/2,()=>{
      for(const s of [-1,1])k.box("oak",.53*s,0,.026,.1,2.14,.052,wood);
      k.box("oak",0,2.04,.026,.96,.1,.052,wood);
      k.at(-.48,.006,.02,0,()=>leaf(k,.96,2.03,C.fir,true));
      k.rect("pic-gloss",[-.37,.846,.004],[.74,0,0],[0,1.08,0],{pic:R.pic(.74,1.08,(g,w,h)=>{
        const wash=g.createLinearGradient(0,0,w,h);
        wash.addColorStop(0,"#93a9a9");wash.addColorStop(.46,"#d1dcd3");wash.addColorStop(1,"#a3b2b4");
        g.fillStyle=wash;g.fillRect(0,0,w,h);
        g.fillStyle="#ffffff38";
        for(let i=0;i<460;i++){
          const a=i*11.267,r=1.19+Math.sin(i*37.12);
          g.beginPath();g.ellipse(.5*w+.49*w*Math.cos(a),.5*h+.483*h*Math.sin(a),r*4,r*3,a,0,7);g.fill();
        }
      },406),lm:9});
      sheetSign(R,0,1.52,.46,.148,"LOBBY","#f5eacb","#303328",{rim:C.brass,z:.035});
    });
    for(let i=0;i<13;i++){
      const X=-i*depth,Y=-(i+1)*.18;
      k.rect("lacquer",[X-.024,Y,0],[0,0,width],[0,.15,0],trim);
      const nose=i===0?.03:.045;
      k.box("oak",X-.03+nose/2,Y+.15,width/2,nose,.03,width,{...wood,skip:"nsb"});
      if(i<12)k.box("oak",X-depth/2-.0045,Y-.03,width/2,depth-.039,.03,width,{tint:C.oak,lm:8,skip:"nsweb"});
    }
    for(const side of [0,width]){
      const Z=side===0?.054:side-.054;
      const outer=side===0?-.065:width+.065;
      k.tube("oak",[[0,.858,outer],[0,.858,Z],[-3.29,-1.395,Z],[-3.29,-1.395,side]],.034,9,wood);
      for(let i=1;i<=5;i++){
        const X=-i*.59,Y=.858+X*.685;
        k.tube("brass",[[X,Y-.018,Z],[X,Y-.111,Z],[X,Y-.111,side]],.011,6,{tint:C.brass,lm:3});
      }
    }
    R.lamp([-3.71,-.41,.7],6,[1,.8,.58],.2);
  }));
  const post=(X:number,Z:number)=>{
    k.box("oak",X,0,Z,.104,1.02,.104,{...wood,bevel:.005});
    for(const [y,w,h] of [[0,.143,.21],[.21,.13,.04],[.876,.124,.044],[.994,.151,.044]])
      k.box("oak",X,y,Z,w,h,w,{...wood,bevel:.006,skip:""});
    k.lathe("brass",X,1.038,Z,[[.048,0],[.045,.019],[.026,.028],[.049,.06],[.044,.092],[0,.112]],10,
      {tint:mul(C.brass,.71),lm:4});
  };
  const rail=(X:number,Z:number,angle:number,len:number,n:number)=>k.at(X,0,Z,angle,()=>{
    k.box("oak",len/2,.93,0,len-.104,.076,.092,{...wood,bevel:.015,skip:"ew"});
    k.box("oak",len/2,0,0,len-.11,.068,.084,{...wood,bevel:.006,skip:"ewb"});
    for(let i=1;i<n;i++){
      const a=i*len/n;
      for(const y of [.068,.72])k.box("lacquer",a,y,0,.036,.21,.036,{...trim,skip:"tb"});
      k.lathe("lacquer",a,.278,0,[[.021,0],[.014,.065],[.023,.119],[.014,.2],[.012,.398],[.022,.442]],5,trim);
    }
  });
  for(const Z of [z-.072,z+width+.072]){
    for(const X of [x-run-.072,x-run/2,x])post(X,Z);
    rail(x-run-.072,Z,0,run/2+.072,17);rail(x-run/2,Z,0,run/2,17);
  }
  rail(x-run-.072,z-.072,-Math.PI/2,width+.144,12);
}

// Each box has a slot, a lock and a small card under a brass edge.
export function mail(R:RoomSet) {
  const k=R.k, metal=hex("#9e7843");
  k.box("oak",1.5,.87,.104,1.57,.82,.208,{tint:C.walnut,lm:9,bevel:.006,skip:"n"});
  for(const y of [.85,1.69])k.box("oak",1.5,y,.123,1.65,.042,.246,{tint:C.oak,bevel:.007,lm:8,skip:"n"});
  for(const [i,t] of ["1A","1B","1C","1D","2A","2B","2C","2D"].entries()){
    const X=.93+.38*(i%4),Y=i<4?1.292:.906;
    k.box("brass",X,Y,.22,.371,.374,.024,{tint:metal,lm:9,bevel:.004,skip:"n"});
    k.box("rubber",X,Y+.25,.234,.285,.032,.006,{tint:hex("#211b15"),lm:2,skip:"n"});
    k.box("brass",X,Y+.282,.244,.309,.021,.027,{tint:C.brass,lm:5,bevel:.004,skip:"n"});
    if(i===2 || i===6)k.at(X,Y+.25,.233,0,()=>{
      const u=i===6?.104:.066;
      k.box("plain",0,-u,.01,.193,u,.005,{tint:C.chalk,lm:7});
      k.rect("pic",[-.095,-u,.013],[.19,0,0],[0,u,0],{pic:R.pic(.19,u,notice(t,["Maple Street"],"#fef7e4","#697e8b"),840),lm:6,noCast:true});
    });
    sheetSign(R,X-.046,Y+.085,.141,.064,t,"#ffefd2","#212c24",{px:920,rim:C.brass,z:.232});
    turned(k,"brass",[X+.094,Y+.085,.231],[X+.094,Y+.085,.251],[[.024,0],[.024,1],[0,1]],10,{tint:C.brass,lm:3});
    k.box("rubber",X+.094,Y+.074,.252,.005,.022,.003,{tint:C.iron,lm:1});
  }
  sheetSign(R,1.5,1.94,1.55,.181,"Maple Street Apartments","#303e33","#fff1d2",{font:"Georgia",px:640,rim:C.brass});
  framed(k,2.87,1.509,.64,.78,R.pic(.64,.78,notice("Collection days",[
    "Trash pickup on Monday","Use the bins out back.","Blue bins for recycling","Cans, bottles and paper","Flatten cardboard boxes.","Keep the lobby clear."
  ],"#fff9e6","#355469"),725),C.oak,{f:.029});
  R.solids.push([-3.45,-6.32,-3.2,-4.68]);
}
