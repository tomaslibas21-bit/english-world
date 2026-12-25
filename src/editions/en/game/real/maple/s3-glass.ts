import type { Kit } from "@/game/real/kit";
import { hex, mul, PANES } from "@/game/real/street";
import { PAINT as P, type Opening } from "./house";
import { lobby, type Lobby } from "./s8-lobby";

// Face of a steel window, or a pair of automatic doors between fixed lights.
// The glass and the inside face of each glazing bar meet at the gasket.
export function panes(x:number,y:number,w:number,h:number,n:number,rows:number,
    paint=P.white,shop:boolean|"store"=false,sliding:false|Lobby=false,depth=.18):Opening {
  return {x,y,w,h,fit(k:Kit) {
    const z=-depth, frame=hex(paint), iron=hex(P.ink), dark=mul(frame,.65);
    const bar=(u:number,v:number,a:number,b:number,d:number,tint=frame)=>
      k.box("steel",u,v,z+d/2,a,b,d,{tint,lm:3,skip:a>b?"new":"nbt",rot:a<b});
    PANES.push({...k.place([0,0,z]),w,h,mx:n,my:rows,top:h,shop:!!shop});
    // At the door there is a real interior. Elsewhere use the procedural
    // window light. The old room photographs stay disabled in town/peek.
    k.rect(sliding?"pane":"glass",[-w/2,0,z],[w,0,0],[0,h,0],
      {lm:.5,noCast:true,tint:!sliding && shop!=="store"?[1,.72,1]:undefined});
    if(sliding) lobby(k,sliding,w,h);
    const edge=sliding?.086:.057;
    for (const s of [-1,1]) {
      const t=s*(w/2-.009);
      bar(t,0,.108,h,depth+.037);
      bar(s*(w/2-.071),0,.016,h,.037,iron);
      bar(0,s<0?0:h-edge,w-.126,edge,depth+.023);
      if(!sliding) k.box("trim",t+s*.045,-.022,.052,.025,h+.044,.03,{tint:dark,lm:2,skip:"n",fine:true,pc:true});
    }
    const b=rows>2?.035:.055;
    for(let i=1;i<n;i++) {
      const u=w*(i/n-.5);
      if(sliding) {
        bar(u,edge,.089,h-2*edge,.113);
        bar(u,edge,.014,h-2*edge,.119,iron);
      } else bar(u,edge,b,h-2*edge,.071);
    }
    for(let j=1;j<rows;j++) for(let i=0;i<n;i++) {
      const a=i?b/2:.063, e=i<n-1?b/2:.063;
      bar(-w/2+(i+.5)*w/n+(a-e)/2,h*j/rows-b/2,w/n-a-e,b,.065);
    }
    if(sliding) {
      k.box("steel",0,h-.049,.029-depth/2,w+.15,.106,depth+.102,{tint:frame,lm:4});
      k.box("rubber",0,h-.03,.091,.235,.059,.046,{tint:iron,lm:2,bevel:.01,skip:"n"});
      k.box("steel",0,0,.062-depth/2,w,.017,depth+.124,{tint:dark,lm:3,skip:"b"});
    } else {
      k.box("hammered",0,-.076,.09-depth/2,w+.211,.087,depth+.148,{lm:4,skip:"n"});
      k.box("trim",0,h-.018,.019,w+.176,.068,.082,{tint:frame,lm:3,skip:"n"});
    }
  }};
}
