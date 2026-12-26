// One extra row in green/leaves. Each tree twig is drawn only once, leaf by leaf.
// Its light and shade stay in the picture when the branch turns colour.
import type { RGB, V3 } from "@/game/real/kit";
import type { Draw, Twig } from "@/game/real/green/leaves";

export const sprigs = { sugar:32, oak:33, birch:34, pine:35, leaf:36, mophead:37, mum:38, aster:39 } as const;
const tau=Math.PI*2;
const oval = (t:number)=>Math.pow(Math.sin(Math.PI*t),.78);
const maple = (t:number)=> {
  const edge=[.05,.27,.39,.87,.76,.53,.98,.79,.69,.66,.42,.29,.41,.275,.22,.11,0], i=Math.floor(t*16);
  return edge[i]+(edge[i+1]-edge[i])*(t*16-i);
};
const oak = (t:number)=>oval(t)*(.72+.23*Math.sin(t*31)+.17*t);
const bark: RGB=[.22,.16,.095];

/** The end of a limb: leaves in pairs on their stalks, sky between them. `fine`: for phones, where one card is twice as large. */
const branch = (species:"sugar"|"oak"|"birch",fine=1): Draw => t=>{
  const r=t.r, small=species==="birch", nodes: V3[]=[], gap=(small?.096:.112)/fine, want=Math.round((small?42:32)*fine*fine);
  // Scattered, never in rows. One close fan of leaves had the outline of a single huge one.
  for(let k=0;k<2400&&nodes.length<want;k++) {
    const x=(r()-.5)*.86, y=.09+.83*r(), rim=Math.hypot(x/.43,(y-.52)/.45);
    if(rim>1-.2*r()||Math.sin(x*13+1.1)*Math.sin(y*11+.6)>.46||nodes.some(q=>Math.hypot(q[0]-x,q[1]-y)<gap)) continue;
    nodes.push([x,y,(r()-.5)*.17]);
  }
  t.stem([[0,0,-.04],[.024,.28,-.03],[-.02,.57,-.03],[.018,.82,-.03]],.011,.003,bark);
  for(const [x,y,z] of nodes) {
    const foot=Math.max(.03,y*.64-.03), way=Math.atan2(x,y-foot), many=r()<.3?3:2;
    t.stem([[.02*Math.sin(foot*8),foot,-.03],[x*.52,foot+(y-foot)*.6,z*.4],[x,y,z]],.0042/fine,.0016,bark);
    for(let j=0;j<many;j++) {
      // The third one is the shoot's own tip. The heavy ones hang.
      const a=way+(j===2?0:(j?1:-1)*(.95+.55*r()))+(r()-.5)*.5, turn=a+(Math.sin(a)<0?-1:1)*.36;
      const L=(small?.084:.125)/fine*(.74+.48*r()), tone=.19+.44*(z+.085)/.17+.25*r(), warm=r();
      t.leaf([x,y,z+.012*j],turn,(r()-.5)*1.1,(r()-.5)*1.5,{L,W:L*(small?.4:species==="oak"?.37:.52),f:small?oval:species==="oak"?oak:maple,
        c:[tone*(.78+.54*warm),tone*(1.35-.8*warm),tone*.79],c2:[.69,.55,.31],fold:.19,arch:.15,rows:small?8:16,cols:4});
    }
  }
};
const pine: Draw = t=>{
  for (let i=0;i<11;i++) {
    const a=(i/10-.5)*2.65,x=Math.sin(a)*.38,y=.64+Math.cos(a)*.245-.18*Math.abs(a),z=t.r()*.16;
    t.stem([[0,0,0],[x*.44,y*.5,z*.6],[x,y,z]],.01,.003,bark);
    for (let j=0;j<50;j++) {
      const f=.24+.76*j/50, c=.39+t.r()*.49;
      t.leaf([x*f,y*f,z*f],a*.66+(j%2?1:-1)*(.35+t.r()*.83),t.r()-.5,0,
        {L:.056+t.r()*.066,W:.006,f:oval,c:[c*.9,c,c],c2:[c,c,c],rows:3,cols:2,arch:.14});
    }
  }
};
const bloom = (type:"mum"|"aster"|"hydrangea"): Draw=> t=>{
  const mop=type==="hydrangea", n=mop?39:12;
  for(let i=0;i<n;i++) {
    const a=i*2.39996,u=Math.sqrt(1-i/n),x=Math.cos(a)*u*(mop?.366:.32),y=.5+Math.sin(a)*u*(mop?.348:.3),z=.25*(1-u*u);
    const v=.48+.34*i/n+.16*t.r(), count=mop?4:type==="mum"?32:13;
    for(let j=0;j<count;j++) {
      const layer=j/count,L=mop?.084:(type==="aster"?.151:.176-.086*layer);
      const c=v*(.8+.3*t.r());
      t.leaf([x,y,z+.016*layer],j*tau/(mop?4:type==="mum"?13:count)+a,mop?t.r()*.4:.03+layer*.69,.28*t.r(),
        {L,W:mop?.05:type==="mum"?.031:.022,c:[c,c*.96,c*.91],c2:[.32,.19,.09],f:oval,k:2,arch:.15,rows:5,cols:2});
    }
    t.leaf([x,y-.017,z+.035],0,0,0,{L:.038,W:.018,c:[1,.62,.15],c2:[.6,.33,.06],f:oval,k:2,rows:4});
  }
};
export const draws: Record<keyof typeof sprigs,Draw> = {
  sugar:branch("sugar"),oak:branch("oak"),birch:branch("birch"),pine,
  leaf(t:Twig) { t.leaf([0,.01,0],0,0,0,{L:.966,W:.36,f:v=>oval(v)*(.975+.025*Math.cos(102*v)),c:[.89,.9,.76],c2:[.97,.94,.71],rows:26,cols:8,fold:.22,arch:.21}); },
  mophead:bloom("hydrangea"),mum:bloom("mum"),aster:bloom("aster"),
};
/** A phone hangs a quarter as many cards on a tree, each twice as large. */
export const small: Partial<Record<keyof typeof sprigs,Draw>> = { sugar:branch("sugar",1.5),oak:branch("oak",1.5),birch:branch("birch",1.5) };
