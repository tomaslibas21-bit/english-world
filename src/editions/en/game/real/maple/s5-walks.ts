import type { P2 } from "@/game/real/town/ground";

export const walks:P2[][]=[
  [[79,-46.4],[86,-42.5],[93,-39.5],[98.4,-37.4]],
  [[112.4,-38.6],[115.6,-42.4],[118,-46]],
  [[84,-16.4],[89,-26],[95,-32.5],[99.6,-34.4]],
];
export const wells=[[88,-22,.76,.69,1.091],[94.2,-32.7,.61,.56,.825],[97.3,-36.8,.46,.39,-.371],
  [-101.5,-36,.77,.87,0]];

// For a leaf the difference between lawn and brick matters. The usual
// height for feet is the pavement height right across the grass.
export function leafFloor(x:number,z:number,y:number) {
  if(x<77.4 || x>118 || z> -16.3 || z< -46.6) return y;
  for(const [a,b,w,d,t] of wells) {
    const u=x-a,v=z-b,c=Math.cos(t),s=Math.sin(t);
    if(Math.abs(c*u-s*v)<w+.028 && Math.abs(s*u+c*v)<d+.028) return .16;
  }
  for(const path of walks) for(let j=1;j<path.length;j++) {
    const [a,b]=path[j-1],u=x-a,v=z-b,dx=path[j][0]-a,dz=path[j][1]-b;
    const t=Math.max(0,Math.min(1,(u*dx+v*dz)/(dx*dx+dz*dz)));
    if(Math.hypot(u-t*dx,v-t*dz)<.965) return .149;
  }
  return .14;
}
