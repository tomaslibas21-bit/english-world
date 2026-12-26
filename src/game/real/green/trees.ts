// The same planting rows and twigs as maple/trees. Fit the tree to the
// street before making its close and distant shapes, its picture and shade.
import { grow, leaves, wood, type Kind, type Tree } from "@/game/real/green/trees-shared";
import type { Sort } from "@/game/real/green/sorts";
import { rng, type RGB } from "@/game/real/kit";
import { sprigs } from "../maple/twigs";
export * from "@/game/real/green/trees-shared";

function crown(species:string,mood:string,shore:boolean) {
  const seed=species.length*17+mood.length*37,r=rng(seed*93+106);
  const pine=species==="pine",birch=species==="birch",oak=species==="oak";
  const x=oak?2.94:birch?1.86:pine?1.8:2.58,y=oak?5.86:6.37,h=pine?4.21:oak?2.27:2.91;
  const pic=pine?sprigs.pine:oak?sprigs.oak:birch?sprigs.birch:sprigs.sugar;
  // A modest flare fits a cast iron tree well. The roots run under the paving.
  const kind:Kind={
    n:shore?261:pine?360:birch?260:380,fork:pine?3.12:oak?2.56:3,trunk:birch?.117:oak?.244:.216,
    mid:[0,y,0],rad:[x,h,x],step:.32,up:oak?.04:.14,wander:.48,bark:birch?"smooth":"ridged",
    wood:birch?[1.83,1.8,1.74]:[.47,.405,.345],reach:.83,per:4.15,size:shore?.86:pine?1.09:.78,wide:1,
    tip:.009,roots:.81,flute:.053,hang:birch?.76:.33,
    crown(rand) {
      const a=rand()*6.283,t=rand()*2-1;
      if(shore) {
        // Uneven whorls. Leave gaps between boughs and keep the shaded side shorter.
        const tier=Math.round(t*5), v=tier*.177+.084*(rand()-.5);
        const d=(.68-.39*v)*(.51+.57*Math.sqrt(rand()))*x*(1+.24*Math.cos(3*a+tier));
        const high=y+v*h+.24*Math.sin(a*2+tier);
        return [Math.sin(a)*d+.32*v,3.8+.79*(high-2.1),Math.cos(a)*d*.88+.21];
      }
      const v=pine?Math.round(t*5)/5+(rand()-.5)*.11:t;
      const d=(pine?(.58-.52*v)*1.16:Math.sqrt(1-v*v))*(.34+.67*Math.sqrt(rand()))*x;
      const high=y+v*h+.17*Math.sin(a*4);
      // A low whorl still clears the heads of people on the beach.
      return [Math.sin(a)*d,pine?3.8+.79*(high-2.1):high,Math.cos(a)*d*.89];
    },
    leaf:()=>[pic,[1,1,1]],
  };
  const t=grow("mango",seed,kind);
  if(pine) {
    for(const n of t.nodes) if(n.p[1]<=kind.fork && !n.limb) n.p[0]=n.p[2]=0;
    // Keep the leader even in the middle distance, right up to the last whorl.
    const tip=t.nodes.reduce((a,b)=>a.p[1]>b.p[1]?a:b);
    for(let n=tip;n.up>=0 && n.r<.057;n=t.nodes[n.up]) n.r=.057;
    for(const twig of t.cards) {
      if(twig.at[1]<kind.mid[1]) continue;
      if(!shore) twig.wide*=1.24;
      twig.way[1]-=.18;
    }
  }
  // The sunny ends of the branches turn first. Keep green in the lower crown.
  for(const q of t.cards) {
    const [u,v,w]=q.at,sun=(-.66*u+.5*w)/x+.68*(v-y)/h,a=r(),b=r();
    const turn=(mood==="green"?.043:mood==="turning"?.42:.76)+sun*.31+q.open*.11-.11;
    const tip=Math.min(1,Math.max(0,.41*q.open+.39*b+.34*sun));
    const c:RGB=shore?[.086+.069*tip,.148+.101*tip,.103+.049*tip]:pine?[.042,.103,.071]:a>turn
      ? [.055+b*.075,.098+b*.081,.027+b*.017]
      : a>turn-.175 ? [.236+b*.14,.16+b*.104,.034] : oak||birch
        ? [.266+b*.238,.114+b*.21,.034] : [.19+b*.17,.045+b*b*.073,.025];
    q.c=c;
  }
  return t;
}

export function prune(q:Sort,name:string,pc:boolean) {
  const [species,mood,site]=name.split("-");
  let t:Tree;
  const shore=site==="shore";
  const tree=()=>t??=crown(species,mood,shore);
  // More, smaller sprays avoid individual fan shapes against bright water on phones.
  const near=pc?1.28:shore?3:3.75, mid=pc?3.5:shore?5.5:7;
  q.lods=[
    ()=>({leaf:leaves(tree(),near,pc),wood:wood(tree(),pc?.017:.022,pc?12:9)}),
    ()=>({leaf:leaves(tree(),mid,false,1,1.04),wood:wood(tree(),pc?.034:.055,pc?8:6)})
  ];
  q.picture=()=>({leaf:leaves(tree(),2.3,false),wood:wood(tree(),.019,9)});
  q.shade=()=>({leaf:leaves(tree(),pc?3:9,false,.71),wood:wood(tree(),.031,6)});
  q.solid=()=>{
    const a=leaves(tree(),11,false,.54),b=wood(tree(),.052,6),n=a.p.length/3;
    for(const key of ["p","n","c","o","s","t"] as const) for(const v of b[key]) a[key].push(v);
    for(const i of b.i) a.i.push(i+n);
    return a;
  };
}
