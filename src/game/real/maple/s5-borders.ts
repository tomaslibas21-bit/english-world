import { rng, type RGB, type V3 } from "@/game/real/kit";
import { card, shape, tube } from "@/game/real/green/shape";
import type { Sort } from "@/game/real/green/sorts";
import { sprigs } from "./twigs";

// Old hydrangeas keep their summer heads through the autumn. Each stem has
// opposite pairs of serrated leaves, with the largest pair low down.
function heads(close:boolean,pc:boolean) {
  const leaf=shape(),wood=shape(),r=rng(507),n=17;
  const petals:RGB[]=[[.49,.31,.249],[.44,.233,.234],[.48,.393,.23],[.378,.249,.29],[.509,.4,.32]];
  for(let i=0;i<n;i++) {
    const a=2.4*i,d=Math.sqrt(i/n),u=Math.cos(a),v=Math.sin(a);
    const h=(.69+.24*r())*(1-.43*d*d),l=d*(.37+.065*r()),m=i/n;
    const at=(t:number):V3=>[u*l*(.16+.84*t),h*t,v*l*(.16+.84*t)];
    if(close) tube(wood,[at(0),at(.55),at(1)],t=>.008-.004*t,3,()=>[.141,.121,.043],
      {open:()=>.7,s:t=>[0,.01*t,m,0]});
    for(let j=0;j<(close?5:2);j++) {
      const t=close?.173+j*.186:.35+.5*j,b=a+j*1.57+r()*.61;
      const size=(close?.191:.298)*(1.23-.43*t)*(.81+.37*r());
      for(const s of [-1,1]) {
        const c=.78+.35*r();
        card(leaf,{at:at(t),way:[s*Math.cos(b),.49-.74*t,s*Math.sin(b)],out:[u,.47,v],
          pic:sprigs.leaf,size,wide:.84,c:[.052*c,.095*c,.028*c],
          open:.53+t*.4,s:[0,.01*t,m,.17],roll:r()-.5},close&&pc);
      }
    }
    const size=.137+r()*.061,c=petals[i%petals.length];
    for(let j=0;j<(close?4:2);j++) {
      const b=a+j*1.57;
      card(leaf,{at:at(.94),way:[Math.cos(b)*.79,1,Math.sin(b)*.79],out:[Math.cos(b),.93,Math.sin(b)],
        pic:sprigs.mophead,c,size:size*(close?1:1.26),wide:1.19,open:.81+r()*.15,s:[0,.01,m,.06],roll:r()*.6-.3},false);
    }
  }
  return {wood,leaf};
}

export function borders(groups:Map<string,Sort>,pc:boolean) {
  const hyd=groups.get("harbor-hydrangea")!;
  const close=()=>heads(true,pc),far=()=>heads(false,pc);
  hyd.lods=[close,far]; hyd.picture=close;
  for(const [k,q] of groups) {
    for(const place of q.places) {
      const [x,y,z]=place.p;
      if(k==="harbor-hydrangea" && x===-75.47 && typeof place.s==="number") {
        const s=place.s;
        // The stems spread along the wall above the rim of the cask.
        place.s=[.89*s,.83*s,1.21*s]; place.yaw=Math.sin(z)*.29;
      }
      if(k==="harbor-fern") {
        place.tint=[.58,.04];
        if(typeof place.s==="number") place.s*=.83;
      }
      if(x<77 || x>79.2 || z< -46 || z> -18 || y>.18 || typeof place.s!=="number") continue;
      const s=place.s;
      if(k==="harbor-mum") { place.s=[s,s*1.26,s*1.16]; place.tint=[.67,-.05]; }
      if(k==="harbor-aster") { place.s=[s*.85,s*1.35,s*.87]; place.tint=[.76,-.11]; }
      if(k==="harbor-hydrangea") {
        place.tint=[.78+.12*Math.sin(z*1.1),-.04];
        place.s=[1.11*s,s*(.92+.094*Math.cos(z)),s];
      }
    }
  }
}

// Harbor Road leaves town here, north of it lies Slate Cove. Main Street
// has its own gap below.
const open=(x:number,z:number)=>z> -42.4 && z< -28.6 || z< -41 && x> -143;
// The road ends at the edge of town. Beyond the grass the wood thickens
// in three uneven rows, with blueberry scrub at the sunny edge.
export function copse(groups:Map<string,Sort>,pc:boolean) {
  const r=rng(577),stand=["pine-green","oak-green","maple-turning","oak-turning","birch-turning","maple-green"];
  for(let row=0;row<3;row++) {
    for(let z=-62;z<31;z+=3.9+r()*2.85) {
      const x=-115-6*row-r()*3,w=z+r()*2;
      if(Math.abs(w+8)<2.33 && row===0 || open(x,w)) continue;
      const k=stand[Math.floor(r()*stand.length)],s=.86+.36*r()+.075*row;
      groups.get(k)!.places.push({p:[x,-.142,w],s,yaw:6.28*r(),near:pc?.43:.34});
      if(row===0) for(let j=0;j<4;j++) {
        const v=w-2+1.48*j; if(open(-114,v)) continue;
        const u=Math.min(x+r()*2.25,Math.abs(v+8)<12?-116.04:-113.22);
        groups.get(j%2?"rhody":"box")!.places.push({p:[u,-.144,v],yaw:r()*6,s:1.07+r()*.79,near:.67});
      }
    }
  }
  // Young trees in the gaps. Low leaves screen the open ground under
  // the mature crowns but leave a short stretch of grass behind the gate.
  for(let j=0;j<39;j++) {
    const z=-32+1.28*j+.59*r(),x=-124-r()*6;
    if(open(x,z)) continue;
    groups.get(j%4?"rhody":"box")!.places.push({p:[x,-.143,z],s:1.55+r()*1.23,yaw:6*r(),near:.41});
    if(j%3) continue;
    const name=stand[Math.floor(stand.length*r())];
    groups.get(name)!.places.push({p:[x+1.5,-.14,z+.8],s:.45+.27*r(),yaw:6*r(),near:.31});
  }
  for(const z of [-17.2,-16.3,-13.6,-12.1,-10.51,-5.78,-4.41,-2.66,-1.37,1.35]) {
    const s=.68+.28*r();
    groups.get("harbor-fern")!.places.push({p:[-113.56,-.141,z],s,yaw:7*r(),tint:[.56,0]});
  }
}
