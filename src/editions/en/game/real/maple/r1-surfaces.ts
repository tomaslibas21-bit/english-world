import type { Kit, Piece } from "@/game/real/kit";
import type { RoomSet } from "@/game/real/rooms/set";

// Replace the finish of a face. Its light coordinates stay in st.
export function printFace(p:Piece,pic:ReturnType<RoomSet["pic"]>,mat="pic",uv=p.st) {
  p.mat=mat;
  p.o={...p.o,pic,tint:[1,1,1]};
  p.uv=uv.map((v,i)=>pic[i%2]+v*(pic[i%2+2]-pic[i%2]));
}

// Borrow the light of a flat table, plate or floor. The first three points
// give an affine map in room space even after the host has been turned.
export function onTop(k:Kit,on:Piece,draw:()=>void) {
  const start=k.pieces.length, a=on.pos, t=on.st;
  const ux=a[3]-a[0],uz=a[5]-a[2],vx=a[6]-a[0],vz=a[8]-a[2];
  const det=ux*vz-uz*vx;
  if(Math.abs(det)<1e-10) throw new Error("Expected three points on a horizontal surface");
  k.with({noCast:true},draw);
  for(const p of k.pieces.splice(start)) {
    for(let i=0;i<p.pos.length;i+=3) {
      const x=p.pos[i]-a[0],z=p.pos[i+2]-a[2],u=(x*vz-z*vx)/det,v=(z*ux-x*uz)/det;
      for(let j=0;j<2;j++) {
        const f=t[j]+u*(t[j+2]-t[j])+v*(t[j+4]-t[j]);
        p.st[i/3*2+j]=Math.min(1,Math.max(0,f));
      }
    }
    k.loose.push({p,on});
  }
}
