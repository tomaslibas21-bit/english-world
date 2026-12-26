import type { Kit, V3 } from "@/game/real/kit";
import { hex } from "@/game/real/street";
import { patch, type Kits, type P2 } from "@/game/real/town/ground";
import { PAINT, wallLamp } from "./house";
import { parkBench } from "./street";
import { walks } from "./s5-walks";

// Bisect each turn. The two stretches share the cut at the corner and the brick
// courses run through it. The darker row of headers is flush with the path.
function walk(k:Kit,line:P2[]) {
  const edge=(i:number,d:number):P2=>{
    const [x,z]=line[i];
    const normal=(a:P2,b:P2)=>{
      const u=b[0]-a[0],v=b[1]-a[1],l=Math.hypot(u,v);
      return [-v/l,u/l];
    };
    const j=Math.max(0,i-1),h=Math.min(i,line.length-2);
    const [ax,az]=normal(line[j],line[j+1]),[bx,bz]=normal(line[h],line[h+1]);
    const w=d/(1+ax*bx+az*bz);
    return [x+w*(ax+bx),z+w*(az+bz)];
  };
  for(let i=1;i<line.length;i++) {
    for(const [a,b] of [[-.95,-.75],[-.75,.75],[.75,.95]]) {
      patch(k,"paving",[edge(i-1,a),edge(i,a),edge(i,b),edge(i-1,b)],.149,6,
        b-a>1?[1,.98,.92]:[.71,.66,.64]);
    }
  }
}

export function parkAndInn(K:Kits) {
  const k=K.east;
  for(const line of walks) walk(k,line);
  for(const [x,z,r] of [[96.6,-40.6,.45],[100.4,-31.2,2.7],[113.8,-34.4,-1.2],[108,-42.2,3.3]])
    parkBench(k,x,z,r,.14);

  for(const [x,z] of [[86.2,-33],[110.6,-45.2]]) {
    k.box("granite",x,.14,z,1.7,.08,.8,{lm:6});
    k.box("granite",x,.22,z,.5,.52,.4,{lm:5});
    k.box("hammered",x,.74,z,1.75,.07,.85,{lm:6,bevel:.015,skip:""});
    for(const s of [-.85,.85]) {
      k.box("granite",x,.14,z+s,.4,.32,.28,{lm:4});
      k.box("hammered",x,.46,z+s,1.7,.07,.32,{lm:6,bevel:.015,skip:""});
    }
  }

  // The bottom of the pond keeps lawn blades out of the water.
  patch(k,"soil",Array.from({length:28},(_,i):P2=>{
    const a=2*Math.PI*i/28;
    return [106+6.46*Math.cos(a)+1.03*Math.sin(a),-36+4.12*Math.sin(a)];
  }),.144,1,[.14,.13,.09]);

  // A sloping drip over the granite along the east side of the inn.
  const west=K.west;
  west.at(-76,.152,-18,Math.PI/2,()=>{
    const white=hex(PAINT.white);
    west.box("trim",12,.65,.034,24,.137,.068,{tint:white,lm:5,skip:"nb"});
    const edge=(x:number):V3[]=>[[x,.767,.065],[x,.799,.094],[x,.832,0]];
    west.grid("trim",[edge(0),edge(24)],{tint:white,lm:4,flip:true});
    for(const x of [4.8,14.4,19.2]) wallLamp(west,x,2.85,true);
  });
}
