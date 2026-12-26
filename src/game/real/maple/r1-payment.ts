import type { Piece } from "@/game/real/kit";
import type { RoomSet } from "@/game/real/rooms/set";
import { fit, SANS } from "@/game/real/rooms/letters";
import { onTop, printFace } from "./r1-surfaces";

// Print directly on the moulded keys, from the bottom row upwards.
export function keycap(R:RoomSet,p:Piece,i:number) {
  const key=["×","0","OK","7","8","9","4","5","6","1","2","3"][i];
  const pic=R.pic(.04,.026,(g,w,h)=>{
    g.fillStyle=["#a33228","#f2c56b","#236549"][i]??"#d2d3c9";
    g.fillRect(0,0,w,h);
    g.fillStyle=i===0||i===2?"#fff6de":"#17222a";
    g.textBaseline="middle"; g.textAlign="center";
    fit(g,key,w/2,h*.54,w*.85,h*.89,SANS,"900");
  },1550,"keycap-"+key);
  printFace(p,pic);
}

// Bring the till lead through a small metal ferrule in the worktop.
export function cablePort(R:RoomSet,on:Piece,x:number,z:number) {
  onTop(R.k,on,()=>{
    R.k.lathe("steel",x,on.pos[1],z,[[.016,0],[.014,.004],[0,.004]],8,
      {tint:[.3,.27,.25],shade:[...Array(9).fill(.55),...Array(9).fill(1),...Array(9).fill(.08)]});
  });
}

// The customer side of register() and cardReader(). Salon already has a display.
export function payment(R:RoomSet,start:number,total?:string) {
  let i=0;
  for(const p of R.k.pieces.slice(start)) {
    if(p.mat==="linen" && p.o.pc && Math.abs(p.w-.056)<.0001 && Math.abs(p.h-.05973)<.0001) {
      p.mat="paper";
    }
    if(p.mat==="rubber" && p.o.noCast && Math.abs(p.w-.017)<.0001 && p.nor[1]>.95 && i<12)
      keycap(R,p,i++);
    if(p.mat!=="glow" || !total) continue;
    const pad=Math.abs(p.w-.062)<.0001;
    if(!pad && Math.abs(p.w-.11)>.0001) continue;
    const pic=R.pic(.14,pad?.088:.04,(g,w,h)=>{
      g.fillStyle=pad?"#193453":"#122824"; g.fillRect(0,0,w,h);
      g.textBaseline="middle"; g.textAlign="center";
      g.fillStyle=pad?"#fafffa":"#b3ffcd";
      fit(g,total,w/2,h*(pad?.372:.53),w*.94,h*(pad?.445:.89),SANS,"800");
      if(pad) {
        g.fillStyle="#a6e4ff";
        fit(g,"Tap or insert",w/2,h*.788,w*.91,h*.242,SANS,"700");
      }
    },1670,(pad?"pad":"total")+total);
    printFace(p,pic,"pic-lit");
    p.o.tint=[.65,.85,.77];
  }
}
