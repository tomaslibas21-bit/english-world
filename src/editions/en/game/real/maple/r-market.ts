// The deep green signs in Harbor Market and the small cards on the shelf edges.
import { fit, plaque, SERIF, SANS } from "@/game/real/rooms/letters";
import { hex, type Draw, type RoomSet } from "@/game/real/rooms/set";
import { HARBOR as C } from "./in-parts";

export const dark = hex("#252b2d"), metal = hex("#a8afb1"), green = "#203a31", ivory = "#fff2d6";
export const roofHeight = (z: number) => 6.3 - Math.abs(z) * .2;

export function hanging(R: RoomSet, x: number, y: number, z: number, w: number, h: number, title: string, turn = 0, top?: number) {
  const k = R.k, [a,b] = title.split("\n");
  const pic = R.pic(w,h,(g,W,H) => {
    g.fillStyle = green; g.fillRect(0,0,W,H);
    g.strokeStyle = "#d4b37a"; g.lineWidth = H * .014;
    g.strokeRect(.055*H,.055*H,W-.11*H,H*.89);
    g.textBaseline = "middle"; g.textAlign = "center"; g.fillStyle = ivory;
    if (b) {
      g.fillStyle="#dfbd80";
      fit(g,a.toUpperCase(),W/2,H*.265,W*.52,H*.197,SANS,"800");
      for(const x of [.1,.715]) g.fillRect(x*W,H*.246,W*.185,H*.012);
      g.fillStyle=ivory;
      fit(g,b.replace("  "," · "),W/2,H*.647,W*.877,H*.34,SERIF,"700");
    } else fit(g,a,W/2,H*.533,W*.876,H*.58,SERIF,"700");
  },330,title);
  k.at(x,y,z,turn,()=>{
    k.box("lacquer",0,-h/2-.016,0,w+.032,h+.032,.055,{ tint:C.fir, lm:8, bevel:.006, skip:"" });
    for (const s of [-1,1]) {
      k.rect("pic",[-s*w/2,-h/2,s*.029],[s*w,0,0],[0,h,0],{pic,lm:14,noCast:true});
      const X = s*w*.365, end = top ?? roofHeight(z - X*Math.sin(turn));
      k.tube("brass",[[X,h/2+.014,0],[X,end-y,0]],.008,7,{tint:C.brass,lm:3});
      k.lathe("brass",X,h/2+.014,0,[[.022,0],[.022,.013],[.012,.029],[.008,.029]],10,{tint:C.brass,lm:3});
    }
  });
}

/** A sign, backed by whatever it is fastened to. */
export function label(R:RoomSet,x:number,y:number,z:number,w:number,h:number,text:string,bg=green,fg=ivory,px=700) {
  const draw = plaque(text,bg,fg,{font:SERIF,border:"#c9ac76",size:text.includes("\n")?.46:.68,sub:.27,worn:.13});
  R.k.rect("pic",[x-w/2,y-h/2,z],[w,0,0],[0,h,0],{pic:R.pic(w,h,draw,px,text+bg+w),lm:12,noCast:true});
}

export function price(R:RoomSet,x:number,y:number,z:number,name:string,cost:string,w=.21,h=.075) {
  const draw:Draw = (g,W,H)=>{
    g.fillStyle="#fcf5e1"; g.fillRect(0,0,W,H); g.textBaseline="middle"; g.textAlign="center";
    g.fillStyle=green; fit(g,name,W*.5,H*.29,W*.94,H*.41,SANS,"900");
    g.fillStyle="#85372a"; fit(g,cost,W*.5,H*.73,W*.94,H*.46,SANS,"900");
  };
  R.k.rect("pic",[x-w/2,y-h/2,z],[w,0,0],[0,h,0],{pic:R.pic(w,h,draw,1100,"ticket"+name+cost),lm:10,noCast:true});
}
