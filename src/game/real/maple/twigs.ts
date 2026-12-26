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

/** The end of a limb: leaves in pairs on their stalks, sky between them. `fine`, `full`: for phones, where a card is twice as large and there are fewer. */
const branch = (species:"sugar"|"oak"|"birch",fine=1,full=1): Draw => t=>{
  const r=t.r, small=species==="birch", nodes: V3[]=[], gap=(small?.096:.112)/fine/Math.sqrt(full), want=Math.round((small?42:32)*fine*fine*full);
  // Scattered, never in rows. One close fan of leaves had the outline of a single huge one.
  for(let k=0;k<2400&&nodes.length<want;k++) {
    const x=(r()-.5)*.92, y=.07+.88*r(), rim=Math.hypot(x/.46,(y-.51)/.46), way=Math.atan2(x,y-.51);
    // Thinner towards an uneven rim, or a crown of these looks sewn from discs.
    if(rim+.13*Math.sin(way*2+.7)+.1*Math.sin(way*5+2.1)>1.02-.5*r()*r()||r()<rim*rim*.42||Math.sin(x*13+1.1)*Math.sin(y*11+.6)>.46*full*full||nodes.some(q=>Math.hypot(q[0]-x,q[1]-y)<gap)) continue;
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
// White pine: soft brushes of needles towards the ends of short shoots, the shoots shorter towards the tip.
const needles = (phone=false): Draw => t=>{
  const r=t.r;
  t.stem([[0,0,-.05],[.012,.4,-.045],[-.008,.8,-.02],[0,.9,0]],.011,.003,bark);
  for(let i=0;i<15;i++) {
    const v=i/14, side=i===14?0:i%2?1:-1, long=side?(.44-.27*v)*(.72+.4*r()):.11, y=.07+.79*v;
    const a: V3=[.004,y,-.04], b: V3=[side*long*.93,y+long*(side?.3+.16*r():1),(r()-.5)*.17], way=Math.atan2(b[0]-a[0],b[1]-a[1]);
    t.stem([a,[(a[0]+b[0])/2,(a[1]+b[1])/2-.012,(a[2]+b[2])/2],b],.0045,.002,bark);
    const tufts=side?6:3;
    for(let k=0;k<tufts;k++) {
      const f=.3+.7*k/(tufts-1), p: V3=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f], lit=.2+.42*(p[2]+.085)/.17+.16*f;
      for(let j=0;j<(phone?11:17);j++) {
        const c=lit*(.75+.5*r()), old=r()<.04;
        t.leaf([p[0],p[1],p[2]+r()*.02],way+(r()-.5)*(k===tufts-1?2.5:2),(r()-.5)*1.3,0,
          {L:.062+r()*.05,W:phone?.0056:.0036,f:oval,c:old?[c*2.6,c*1.25,c*.6]:[c*.94,c,c*.93],c2:[c,c,c],rows:3,cols:2,arch:.12});
      }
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
  sugar:branch("sugar"),oak:branch("oak"),birch:branch("birch"),pine:needles(),
  leaf(t:Twig) { t.leaf([0,.01,0],0,0,0,{L:.966,W:.36,f:v=>oval(v)*(.975+.025*Math.cos(102*v)),c:[.89,.9,.76],c2:[.97,.94,.71],rows:26,cols:8,fold:.22,arch:.21}); },
  mophead:bloom("hydrangea"),mum:bloom("mum"),aster:bloom("aster"),
};
/** A phone hangs a quarter as many cards on a tree, each twice as large: smaller leaves on them, and closer. */
export const small: Partial<Record<keyof typeof sprigs,Draw>> = { sugar:branch("sugar",1.35,1.5),oak:branch("oak",1.35,1.5),birch:branch("birch",1.35,1.4),pine:needles(true) };
