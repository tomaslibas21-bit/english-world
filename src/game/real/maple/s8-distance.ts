import { BufferAttribute, type Mesh } from "three";
import type { Squares } from "@/game/real/squares";

// Across town, a 15 cm strip takes about one pixel on a phone. Make one
// more distance list for those views. Keep entire faces, including long
// uprights and rails. Kit numbers its vertices separately for each piece,
// so consecutive triangles sharing a vertex range belong to the same face.
export function distantTrim(mesh:Mesh,s:Squares) {
  if(s.steps.length!==2 || mesh.userData.fine ||
    !/^real-(trim|steel|hammered|wood|wire|lampBrass|drift|gloss|rubber|chrome|iron|brass|copper|granite|poste)\b/.test(mesh.name)) return;
  const g=mesh.geometry, p=g.getAttribute("position"), index=g.index!, ids=index.array;
  const span=s.box.length/3, at=new Uint32Array(5*span), extra:number[]=[];
  at.set(s.at.subarray(0,3*span));
  // The last range belongs to shadows. Leave it and the packed light alone.
  at.set(s.at.subarray(3*span),4*span);
  let saved=0;
  for(let i=0;i<span;i+=2) {
    const j=2*span+i, start=s.at[j], count=s.at[j+1], end=start+count, from=extra.length;
    for(let a=start;a<end;) {
      let b=a,hi=-1;
      let x=Infinity,y=Infinity,z=Infinity,X=-Infinity,Y=-Infinity,Z=-Infinity;
      do {
        for(let l=0;l<3;l++) {
          const v=ids[b++], u=p.getX(v), h=p.getY(v), w=p.getZ(v);
          hi=Math.max(hi,v);
          x=Math.min(x,u); X=Math.max(X,u);
          y=Math.min(y,h); Y=Math.max(Y,h);
          z=Math.min(z,w); Z=Math.max(Z,w);
        }
      } while(b<end && Math.min(ids[b],ids[b+1],ids[b+2])<=hi);
      const dx=X-x,dy=Y-y,dz=Z-z;
      const wide=Math.max(dx,dy,dz), across=dx+dy+dz-wide-Math.min(dx,dy,dz);
      if(wide>2.45 || across>.152) for(let u=a;u<b;u++) extra.push(ids[u]);
      a=b;
    }
    const kept=extra.length-from;
    if(kept===count) extra.length=from;
    at[j+span]=kept===count?start:ids.length+from;
    at[j+span+1]=kept;
    saved+=count-kept;
  }
  if(saved<120) return;
  if(extra.length) {
    const next=ids instanceof Uint32Array?new Uint32Array(ids.length+extra.length):new Uint16Array(ids.length+extra.length);
    next.set(ids); next.set(extra,ids.length);
    g.setIndex(new BufferAttribute(next,1));
  }
  s.at=at;
  s.steps=[...s.steps,75];
}
