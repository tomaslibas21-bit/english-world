// Granite heads, deep reveals and divided lights for the brick buildings on Oak Avenue.
import type { Kit, V3 } from "@/game/real/kit";
import { hex, mul, PANES } from "@/game/real/street";
import { PAINT as P, type Opening } from "./house";

export function windowBay(x:number,y:number,w=1.27,h=1.83,paint=P.white,cols=3,rows=4,display?:"clear"|((k:Kit,w:number,h:number)=>void)):Opening {
  const c=hex(paint),depth=.136;
  return {x,y,w,h,fit(k) {
    const glass=-depth, half=w/2;
    const back=typeof display==="function"?-.519:glass;
    if(typeof display==="function") {
      const wood=hex("#563c2b");
      for(const s of [-1,1]) {
        k.rect("wood",[s*half,0,back],[0,0,glass-back],[0,h,0],{flip:s<0,tint:wood,lm:3});
        const edge=s>0?-.1545:-.154;
        k.rect("wood",[-half,s>0?h:0,edge],[w,0,0],[0,0,back-edge],{flip:s>0,tint:wood,lm:3});
      }
      display(k,w,h);
    }
    k.rect(display==="clear"?"pane":"glass",[-half,0,back],[w,0,0],[0,h,0],{noCast:true,lm:.5});
    PANES.push({...k.place([0,0,back]),w,h,mx:cols,my:rows,top:h,shop:false});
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
      // Painted Roman numerals. Keep the hour ticks on smaller screens.
      const numbers=["XII","I","II","III","IV","V","VI","VII","VIII","IX","X","XI"];
      numbers.forEach((text,i)=>{
        const a=i*Math.PI/6, u=Math.cos(a), v=Math.sin(a);
        const at=(x:number,y:number):V3=>[x*u+y*v,y*u-x*v,.144+.006/r];
        const stroke=(x:number,d:number,f:number)=>{
          k.grid("steel",[[at(x+d-.012,.587),at(x+d+.012,.587)],[at(x+f-.012,.743),at(x+f+.012,.743)]],{lm:.5,tint:dark,noCast:true,pc:true});
        };
        let t=-[...text].reduce((w,g)=>w+(g==="I"?.058:.139),0)/2;
        for(const g of text) {
          const w=g==="I"?.058:.139,x=t+w/2;
          if(g==="I") stroke(x,0,0);
          else {
            stroke(x,g==="X"?-.041:0,.046);
            stroke(x,g==="X"?.041:0,-.046);
          }
          t+=w;
        }
      });
      for(let i=0;i<60;i++) {
        const hour=i%5===0;
        k.tube("steel",[point(i,.851,.159),point(i,hour?.763:.806,.159)],hour?.024:.009,4,{tint:dark,lm:1,pc:!hour,noCast:true});
      }
      for(const [angle,d,z,width] of [[17.1,.498,.185,.049],[25,.744,.201,.031]])
        k.tube("steel",[point(angle,-.118,z),point(angle,d,z)],width,6,{lm:1,tint:dark});
      k.tube("lampBrass",[[0,0,.14],[0,0,.219]],.067,10,{tint:bronze,lm:1});
    });
  },r);
}

// Number 31 and the station share a wall. Only the free end gets an overhang.
export function sharedGable(k:Kit,w:number,d:number,h:number,rise:number,house=false) {
  const over=house?.23:.48, run=d/2, drop=over*rise/run;
  const left=house?.018:-over, right=house?w+over:w;
  const white=hex(P.white);
  for(const s of [-1,1]) {
    const z=s>0?over:-d-over, slope:V3=[0,rise+drop,-s*(run+over)];
    const along:V3=[right-left,0,0];
    k.rect("slate",[left,h-drop+.12,z],along,slope,{lm:4,flip:s<0});
    k.rect("trim",[left,h-drop,z],along,slope,{lm:3,tint:white,flip:s>0});
    k.rect("trim",[left,h-drop,z],along,[0,.12,0],{lm:3,tint:white,flip:s<0});
    for(const t of [-1,1]) k.rect("trim",[t>0?right:left,h-drop,z],slope,[0,.12,0],{tint:white,lm:3,flip:s*t<0});
    k.poly(house?"clapboard":"redbrick",[s>0?w:house?.018:0,h,s>0?0:-d],[0,0,-s],[0,1,0],
      [[0,0],[d,0],[run,rise]],[],{lm:4,tint:house?hex(P.sage):[1,1,1]});
  }
  k.box("trim",(left+right)/2+(house?.014:-.014),h+rise+.067,-run,right-left,.091,.18,{tint:hex("#41454a"),lm:2,skip:""});
}

