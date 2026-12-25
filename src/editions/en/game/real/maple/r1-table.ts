import type { Kit } from "@/game/real/kit";
import type { RoomSet, RGB } from "@/game/real/rooms/set";
import { cutlery as setSilver, wineglass as stemware } from "@/game/real/rooms/eat";
import { printFace } from "./r1-surfaces";

// Existing flatware, with the slots and polished edges on the upper faces.
export function cutlery(R:RoomSet,x:number,y:number,z:number,turn:number,linen:RGB) {
  const k=R.k, first=k.pieces.length;
  setSilver(k,x,y,z,turn,linen);
  for(const p of k.pieces.slice(first)) {
    if(p.mat==="linen") {
      p.uv=p.uv.map(t=>t*3.4);
      continue;
    }
    if(p.mat!=="steel" || p.nor[1]<.99) continue;
    const fork=Math.abs(p.w-.019)<.0001, knife=Math.abs(p.w-.014)<.0001;
    const pic=R.pic(.032,fork?.076:knife?.155:.23,(g,w,h)=>{
      const metal=g.createLinearGradient(0,h*.45,w,h*.51);
      for(const [t,col] of [[0,"#596167"],[.11,"#fffcf0"],[.36,"#a6b0b1"],[.7,"#737575"],[.92,"#e7e6da"],[1,"#645f59"]] as const)
        metal.addColorStop(t,col);
      g.fillStyle=metal; g.fillRect(0,0,w,h);
      if(fork) {
        for(const t of [.235,.5,.765]) {
          g.fillStyle="#605349";
          g.beginPath(); g.moveTo(w*(t-.073),0); g.lineTo(w*(t+.073),0);
          g.lineTo(w*(t+.041),h*.67); g.quadraticCurveTo(w*t,h*.77,w*(t-.041),h*.67); g.fill();
        }
      } else if(knife) {
        g.fillStyle="#eee8d7";g.fillRect(0,0,w*.122,h);
      } else {
        g.strokeStyle="#4a4542"; g.lineWidth=w*.055;
        g.strokeRect(w*.18,h*.046,w*.64,h*.91);
      }
    },1750,fork?"four-tines":knife?"butter-knife":"cutlery-handle");
    printFace(p,pic,"pic-gloss");
  }
}

export function wineglass(k:Kit,x:number,y:number,z:number,fill?:RGB) {
  const i=k.pieces.length;
  stemware(k,x,y,z,fill);
  const foot=k.pieces[i], bowl=k.pieces[i+1];
  foot.mat=bowl.mat="pane-vessel";
  foot.o.tint=[.87,.94,.96];
  bowl.o.tint=[.92,.98,1];
}
