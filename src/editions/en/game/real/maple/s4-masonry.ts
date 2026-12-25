// Granite heads, deep reveals and divided lights for the brick buildings on Oak Avenue.
import type { Kit, RGB, V3 } from "@/game/real/kit";
import { hex, mul, PANES } from "@/game/real/street";
import { PAINT as P, type Opening } from "./house";

export function windowBay(x:number,y:number,w=1.27,h=1.83,paint=P.white,cols=3,rows=4):Opening {
  const c=hex(paint),depth=.136;
  return {x,y,w,h,fit(k) {
    const glass=-depth, half=w/2;
    k.rect("glass",[-half,0,glass],[w,0,0],[0,h,0],{noCast:true,lm:.5});
    PANES.push({...k.place([0,0,glass]),w,h,mx:cols,my:rows,top:h,shop:false});
    for(const s of [-1,1]) {
      k.box("trim",s*(half-.039),0,-.055,.084,h,.163,{lm:4,tint:c,rot:true,skip:"nbt"});
      k.box("trim",0,s<0?0:h-.082,-.056,w-.09,.082,.16,{lm:3,tint:c,skip:"new"});
    }
    const bead=(x:number,y:number,w:number,h:number,d:number,mid=false)=>
      k.box("trim",x,y,glass+d/2,w,h,d,{lm:mid?3:1.5,tint:mid?mul(c,.91):c,skip:w>h?"new":"nbt",noCast:!mid});
    for(let i=1;i<cols;i++) bead((i/cols-.5)*(w-.155),.08,.027,h-.16,.033);
    for(let i=1;i<rows;i++){
      const mid=i===rows/2,v=mid?.066:.029;
      bead(0,.08+(h-.16)*i/rows-v/2,w-.159,v,mid?.073:.044,mid);
    }
    k.box("hammered",0,-.126,-.012,w+.258,.126,.284,{lm:5,skip:"n"});
    k.box("hammered",0,h,-.033,w+.364,.183,.243,{lm:5,skip:"n"});
  }};
}

export function stringCourse(k:Kit,w:number,y:number,h=.138,d=.063) {
  k.box("hammered",w/2,y,d/2,w+2*d,h,d,{lm:4,skip:"new"});
}

export function drain(k:Kit,x:number,h:number) {
  const c=hex("#52433b");
  k.tube("steel",[[x,.09,.289],[x,.212,.133],[x,h-.37,.133],[x,h-.21,.195]],.051,8,{tint:c,lm:3,rot:true});
  for(let y=.43;y<h-.39;y+=2.87) {
    k.box("steel",x,y,.054,.134,.042,.118,{tint:c,lm:2,skip:"n"});
    k.lathe("steel",x,y-.008,.133,[[.061,0],[.061,.061]],8,{tint:mul(c,1.22),lm:2});
  }
}

// A heavy cast rim, a cream dial and two hands set to the afternoon.
export function clock(k:Kit,r:number,paint=P.ink,both=false) {
  const c=hex(paint), bronze=hex("#b28a54"), dark=hex("#211b17");
  const point=(i:number,d:number,z:number):V3=>[Math.sin(i*Math.PI/30)*d,Math.cos(i*Math.PI/30)*d,z];
  k.at(0,0,0,0,()=>{
    const loop=(d:number,z:number)=>Array.from({length:41},(_,i)=>point(-i*1.5,d,z));
    k.grid("steel",[loop(1,-.162),loop(1,.162)],{tint:c,lm:4});
    for(const a of both?[0,Math.PI]:[0]) k.at(0,0,0,a,()=>{
      k.grid("lampBrass",[loop(1,.162),loop(.955,.203),loop(.9,.202),loop(.884,.14)],{tint:bronze,lm:4});
      k.poly("trim",[0,0,.14],[1,0,0],[0,1,0],loop(.885,0).slice(0,-1).map(([x,y])=>[x,y]),[],{tint:hex("#faecd6"),lm:5});
      for(let i=0;i<60;i++) {
        const hour=i%5===0;
        k.tube("steel",[point(i,.851,.159),point(i,hour?.673:.806,.159)],hour?.024:.009,4,{tint:dark,lm:1,pc:!hour,noCast:true});
      }
      for(const [angle,d,z,width] of [[17.1,.498,.185,.049],[25,.744,.201,.031]])
        k.tube("steel",[point(angle,-.118,z),point(angle,d,z)],width,6,{lm:1,tint:dark});
      k.tube("lampBrass",[[0,0,.14],[0,0,.219]],.067,10,{tint:bronze,lm:1});
    });
  },r);
}
