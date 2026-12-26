// The same planting rows and twigs as maple/trees. Fit the tree to the
// street before making its close and distant shapes, its picture and shade.
import { finer, grow, leaves, wood, type Kind, type Tree } from "@/game/real/green/trees-shared";
import type { Sort } from "@/game/real/green/sorts";
import { rng, type RGB } from "@/game/real/kit";
import { sprigs } from "../maple/twigs";
export * from "@/game/real/green/trees-shared";

// From summer green to the last week on the branch.
const ramps: Record<string,RGB[]> = {
  maple:[[.05,.104,.024],[.088,.142,.026],[.23,.196,.028],[.42,.205,.024],[.43,.104,.018],[.315,.036,.016]],
  birch:[[.066,.122,.028],[.112,.156,.03],[.24,.214,.032],[.41,.292,.034],[.5,.322,.034],[.45,.25,.03]],
  oak:[[.046,.094,.022],[.076,.12,.024],[.158,.138,.026],[.27,.142,.026],[.29,.094,.022],[.205,.058,.02]],
  pine:[[.034,.076,.04],[.04,.088,.045]], shore:[[.044,.09,.052],[.066,.122,.068]],
};
function colour(ramp: RGB[], t: number): RGB {
  const f=Math.max(0,Math.min(.9999,t))*(ramp.length-1), i=Math.floor(f), a=ramp[i], b=ramp[i+1], m=f-i;
  return [a[0]+(b[0]-a[0])*m,a[1]+(b[1]-a[1])*m,a[2]+(b[2]-a[2])*m];
}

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
  // Twice as many twigs at three quarters of the size: from the street one of the old ones read as a single leaf a metre wide.
  const fine=finer(t,seed), ripe=mood==="green"?.08:mood==="turning"?.5:.86;
  for(const q of fine.cards) {
    // The sunny ends of the branches turn first. A limb turns as a whole. Its neighbour may be a week behind,
    // but no twig stands alone in its colour.
    const [u,v,w]=q.at, sun=(-.66*u+.5*w)/x, high=(v-y)/h, b=.88+.26*r();
    const limb=Math.sin(u*1.45+seed)*Math.sin(w*1.6+seed*1.7)+.7*Math.sin(v*1.9+u*.8+seed*2.3);
    const turn=pine?.5+.4*limb+.3*q.open-.2:ripe+.25*sun+.15*high+.22*(q.open-.72)+.13*limb+(r()-.5)*.13;
    const c=colour(ramps[shore?"shore":species],turn); q.c=[c[0]*b,c[1]*b,c[2]*b];
  }
  return fine;
}

export function prune(q:Sort,name:string,pc:boolean) {
  const [species,mood,site]=name.split("-");
  let t:Tree;
  const shore=site==="shore";
  const tree=()=>t??=crown(species,mood,shore);
  // More, smaller sprays avoid individual fan shapes against bright water on phones.
  const near=pc?1.28:shore?4.4:5, mid=pc?2.4:shore?7:8;
  q.lods=[
    ()=>({leaf:leaves(tree(),near,pc),wood:wood(tree(),pc?.017:.022,pc?12:9)}),
    ()=>({leaf:leaves(tree(),mid,false,1,1.04,Math.pow(near,.42)),wood:wood(tree(),pc?.034:.04,pc?8:6)})
  ];
  q.picture=()=>({leaf:leaves(tree(),2.3,false),wood:wood(tree(),.019,9)});
  q.shade=()=>({leaf:leaves(tree(),pc?5:16,false,.71),wood:wood(tree(),.031,6)});
  q.solid=()=>{
    const a=leaves(tree(),22,false,.54),b=wood(tree(),.052,6),n=a.p.length/3;
    for(const key of ["p","n","c","o","s","t"] as const) for(const v of b[key]) a[key].push(v);
    for(const i of b.i) a.i.push(i+n);
    return a;
  };
}
