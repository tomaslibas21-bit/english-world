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

const branch = (species:"sugar"|"oak"|"birch"): Draw => t=>{
  const r=t.r, small=species==="birch", n=small?16:15;
  t.stem([[0,0,0],[.021,.39,0],[-.03,.82,.02]],.014,.003,bark);
  for(let i=0;i<n;i++) {
    const dir=i%2?-1:1, d=(i+.5)/n, x=dir*(.15+.18*Math.sin(d*Math.PI)), y=.26+.55*d;
    const a: V3=[.022-.041*d,y*.73,0], b: V3=[x,y,(r()-.5)*.24];
    t.stem([a,[x*.55,y*.86,b[2]*.4],b],.006,.002,bark);
    for(let j=0;j<9;j++) {
      const along=.13+.87*j/8, angle=dir*(j%2?1.77:.14)+(r()-.5)*1.13;
      const at: V3=[x*along,a[1]+(y-a[1])*along,b[2]*along+r()*.042], v=.48+r()*.45, warm=r();
      const f=small?oval:species==="oak"?oak:maple;
      const L=(small?.088:.112)*(.72+.5*r());
      const tone=(v-.32)*1.27;
      t.leaf(at,angle,r()-.45,r()*1.7-.85,{L,W:L*(small?.39:species==="oak"?.36:.53),f,c:[tone*(.78+.54*warm),tone*(1.35-.8*warm),tone*.79],c2:[.69,.55,.31],fold:.19,arch:.124,rows:small?8:16,cols:4});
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
