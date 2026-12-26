// The same growth, bark, wind and distant photographs as green/trees.
// The sun is in the south-west. Exposed tips turn before leaves near the trunk.
import { finer, grow, leaves, wood, type Kind, type Tree } from "@/game/real/green/trees";
import { shape, type Shape } from "@/game/real/green/shape";
import type { Place, Sort } from "@/game/real/green/sorts";
import { rng, type RGB } from "@/game/real/kit";
import { trees, type Season, type Species } from "./planting";
import { sprigs } from "./twigs";

const shoreline = (species:Species,z:number) => species==="pine" && z< -59.5;
const groupName = (species:Species,mood:Season,z:number) =>
  species+"-"+mood+(shoreline(species,z)?"-shore":"");

// From summer green to the last week on the branch.
const ramps: Record<Species,RGB[]> = {
  maple:[[.05,.104,.024],[.088,.142,.026],[.23,.196,.028],[.42,.205,.024],[.43,.104,.018],[.315,.036,.016]],
  birch:[[.066,.122,.028],[.112,.156,.03],[.24,.214,.032],[.41,.292,.034],[.5,.322,.034],[.45,.25,.03]],
  oak:[[.046,.094,.022],[.076,.12,.024],[.158,.138,.026],[.27,.142,.026],[.29,.094,.022],[.205,.058,.02]],
  pine:[[.042,.103,.071]],
};
function colour(ramp: RGB[], t: number): RGB {
  const f=Math.max(0,Math.min(.9999,t))*(ramp.length-1), i=Math.floor(f), a=ramp[i], b=ramp[i+1], m=f-i;
  return [a[0]+(b[0]-a[0])*m,a[1]+(b[1]-a[1])*m,a[2]+(b[2]-a[2])*m];
}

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
  // Twice as many twigs at three quarters of the size: from the street one of the old ones read as a single leaf a metre wide.
  const t = finer(grow("mango",seed,kind),seed);
  const ramp = ramps[species], ripe = mood==="green"?.08:mood==="turning"?.5:.86;
  for (const q of t.cards) {
    const [u,v,w]=q.at, high=(v-y)/h, sun=(-.66*u+.5*w)/x;
    if (pine) { const b=.86+.3*r(); q.c=[.042*b,.103*b,.071*b]; continue; }
    // A limb turns as a whole. Its neighbour may be a week behind, but no twig stands alone in its colour.
    const limb = Math.sin(u*1.45+seed)*Math.sin(w*1.6+seed*1.7)+.7*Math.sin(v*1.9+u*.8+seed*2.3);
    const turn = ripe+.25*sun+.15*high+.22*(q.open-.72)+.13*limb+(r()-.5)*.13;
    const b=.88+.26*r(), c=colour(ramp,turn); q.c=[c[0]*b,c[1]*b,c[2]*b];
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
        ()=>({leaf:leaves(tree(),pc?1.28:7.5,pc),wood:wood(tree(),pc?.014:.022,pc?12:9)}),
        ()=>({leaf:leaves(tree(),pc?2.4:14,false,1,1.04),wood:wood(tree(),pc?.034:.055,pc?8:6)})],
      reach:pc?[22,57]:[10,27],
      picture:()=>({leaf:leaves(tree(),2.3,false),wood:wood(tree(),.019,9)}),
      solid:()=>join(leaves(tree(),22,false,.54),wood(tree(),.052,6)),
      shade:()=>({leaf:leaves(tree(),pc?4:18,false,.71),wood:wood(tree(),.031,6)}),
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
