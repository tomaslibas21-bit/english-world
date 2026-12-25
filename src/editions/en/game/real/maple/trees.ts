// The same growth, bark, wind and distant photographs as green/trees.
// The sun is in the south-west. Exposed tips turn before leaves near the trunk.
import { grow, leaves, wood, type Kind, type Tree } from "@/game/real/green/trees";
import { shape, type Shape } from "@/game/real/green/shape";
import type { Place, Sort } from "@/game/real/green/sorts";
import { rng, type RGB } from "@/game/real/kit";
import { trees, type Season, type Species } from "./planting";
import { sprigs } from "./twigs";

const shoreline = (species:Species,z:number) => species==="pine" && z< -59.5;
const groupName = (species:Species,mood:Season,z:number) =>
  species+"-"+mood+(shoreline(species,z)?"-shore":"");

function crown(species: Species, mood: Season, seed: number) {
  const pine=species==="pine", birch=species==="birch", oak=species==="oak", r=rng(seed*93+106);
  const x=oak?2.94:birch?1.86:pine?1.8:2.58, y=oak?5.86:6.37, h=pine?4.21:oak?2.27:2.91;
  const kind: Kind={
    n:pine?360:birch?260:380, fork:pine?2.1:oak?2.56:3, trunk:birch?.117:oak?.244:.216,
    mid:[0,y,0],rad:[x,h,x],step:.32,up:oak?.04:.14,wander:.48,bark:birch?"smooth":"ridged",
    wood:birch?[1.83,1.8,1.74]:[.47,.405,.345],reach:.83,per:4.15,size:pine?.98:.89,wide:1,
    tip:.009,roots:6,flute:.08,hang:birch?.76:.33,
    crown(rand,i) {
      const a=rand()*6.283, t=rand()*2-1;
      const v=pine ? Math.round(t*5)/5+(rand()-.5)*.11 : t;
      const d=(pine?(.58-.52*v):Math.sqrt(1-v*v))*(.34+.67*Math.sqrt(rand()))*x;
      return [Math.sin(a)*d,y+v*h+.17*Math.sin(a*4),Math.cos(a)*d*.89];
    },
    leaf:()=>[sprigs[species==="maple"?"sugar":species],[1,1,1]],
  };
  const t = grow("mango",seed,kind);
  for (const q of t.cards) {
    const [u,v,w]=q.at, sun=(-.66*u+.50*w)/x+.68*(v-y)/h, a=r(), b=r();
    const turn=(mood==="green"?.05:mood==="turning"?.475:.82)+sun*.33+q.open*.11-.11;
    const c: RGB=pine?[.042,.103,.071] : a>turn
      ? [.068+b*.094,.118+b*.099,.024+b*.016]
      : a>turn-.175 ? [.3+b*.18,.164+b*.104,.028] : oak||birch
        ? [.34+b*.31,.096+b*.21,.025] : [.242+b*.218,.026+b*b*.071,.018];
    q.c = c;
  }
  return t;
}

function join(a: Shape,b: Shape) {
  const n=a.p.length/3;
  for(const key of ["p","n","c","o","s","t"] as const) for(const v of b[key]) a[key].push(v);
  for(const i of b.i) a.i.push(i+n);
  return a;
}
export function deciduous(pc: boolean, add: (name:string,sort: Sort)=>void) {
  const groups=new Map<string,Place[]>();
  for (const [x,z,species,s,mood] of trees) {
    const name=groupName(species,mood,z);
    if(groups.has(name)) continue;
    const places:Place[]=[]; groups.set(name,places);
    const seed=species.length*17+mood.length*37;
    let t:Tree;
    const tree=()=>t??=crown(species,mood,seed);
    add(name,{places,big:true,bark:species==="birch"?"smooth":"ridged",
      lods:[
        ()=>({leaf:leaves(tree(),pc?1.28:3.75,pc),wood:wood(tree(),pc?.014:.022,pc?12:9)}),
        ()=>({leaf:leaves(tree(),pc?3.5:7,false,1,1.04),wood:wood(tree(),pc?.034:.055,pc?8:6)})],
      reach:pc?[22,57]:[10,27],
      picture:()=>({leaf:leaves(tree(),2.3,false),wood:wood(tree(),.019,9)}),
      solid:()=>join(leaves(tree(),11,false,.54),wood(tree(),.052,6)),
      shade:()=>({leaf:leaves(tree(),pc?3:9,false,.71),wood:wood(tree(),.031,6)}),
    });
  }
  for(const [x,z,species,s,mood] of trees) {
    const r=rng(Math.abs(x*3142+z*613));
    // Keep the side of a crown within the strip between the building and the road.
    const street=z===-2.3 || z===-13.6;
    const shore=shoreline(species,z), spread=shore?1+.119*Math.sin(x):1;
    groups.get(groupName(species,mood,z))!.push({p:[x,z< -66?-.02:.144,z],yaw:(r()-.5)*(shore?4.7:.91),
      s:[s*(.96+.12*r())*spread,s,street?.77:s],tint:[.87+.28*r(),r()*.14-.08],lean:[.05*r()-.025,street?-.014:0]});
  }
}
