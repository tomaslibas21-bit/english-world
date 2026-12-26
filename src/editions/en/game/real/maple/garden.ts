import { rng, type Kit, type RGB, type V3 } from "@/game/real/kit";
import { hex, mul } from "@/game/real/street";
import { clump } from "@/game/real/green/shrubs";
import { card, shape, tube } from "@/game/real/green/shape";
import type { Place, Sort } from "@/game/real/green/sorts";
import { beds, type Flower } from "./planting";
import { sprigs } from "./twigs";
import { zoneOf, type Kits } from "@/game/real/town/ground";

const tau=Math.PI*2;
const floor=.152;

/** A used oak cask sawn in two, with blackened hoops and the ends of its staves showing. */
export function barrel(k: Kit,x: number,z: number,s=1,y=floor,mill=false) {
  k.at(x,y,z,0,()=>{
    const r=rng(Math.round(31*x+91*z)), n=16, wood=hex(mill?"#547e81":"#896445");
    const point=(i:number,d:number,h:number):V3=>[Math.cos(tau*i/n)*d,h,-Math.sin(tau*i/n)*d];
    for(let i=0;i<n;i++) {
      const h=.425+r()*.012;
      const rows=[[.239,0],[.284,.29],[.289,h],[.259,h],[.259,.39]].map(([d,h])=>[point(i,d,h),point(i+1,d,h)]);
      k.grid(mill?"trim":"wood",rows,{rot:true,tint:mul(wood,.48+.49*r()),lm:3});
    }
    for (const [d,h] of [[.25,.049],[.29,.333]]) k.lathe("steel",0,h,0,[[d,0],[d+.006,.04]],n,{tint:hex(mill?"#abb2ae":"#342c25"),lm:2});
    k.lathe("soil",0,.394,0,[[.267,0],[0,.012]],n,{lm:2,tint:[.21,.17,.15]});
  },s);
}
export function pumpkin(k: Kit,x: number,z: number,s=1,y=floor) {
  k.at(x,y,z,0,()=>{
    const n=28;
    k.grid("trim",[[.006,.014],[.102,0],[.151,.044],[.161,.114],[.134,.2],[.076,.221],[.014,.204]].map(([r,v])=>
      Array.from({length:n+1},(_,i):V3=>[Math.cos(tau*i/n)*r*(i%2?.91:1),v,-Math.sin(tau*i/n)*r*(i%2?.91:1)])),{tint:hex("#b9591b"),lm:3});
    k.tube("wood",[[0,.20,0],[.003,.24,0],[.02,.261,0]],t=>.02-.01*t,6,{lm:1,tint:hex("#635536")});
  },s);
}
export function plantTubs(K: Kits) {
  for (const [x,z,,s,how,,base=floor] of beds) {
    if (how==="tub" || how==="millTub") barrel(K[zoneOf(x,z)],x,z,s,base,floor,how==="millTub");
    if (how==="urn") {
      const k=K[zoneOf(x,z)], green=hex("#294b43");
      k.at(x,base,z,0,()=>{
        k.lathe("steel",0,0,0,[[.237,0],[.18,.086],[.278,.418]],14,{tint:green,lm:3});
        k.lathe("lampBrass",0,0,0,[[.278,.418],[.293,.46],[.253,.46],[.253,.415]],14,{tint:hex("#b28a50"),lm:2});
        k.lathe("soil",0,.426,0,[[.257,0],[0,.008]],14,{lm:2,tint:[.21,.17,.15]});
      },s);
    }
  }
}
function bush(f:Flower, fine:boolean, far:boolean) {
  if(f==="fern") return {leaf:clump("fern",123,fine)};
  const hyd=f==="hydrangea", vine=f==="vine", r=rng(332+f.length), leaf=shape(), wood=shape();
  // Keep the flower heads and stem tips where the simpler (shadow) model puts them.
  // Extra leaves and petals must not change the random numbers for the next stem.
  const detail=rng(1332+f.length), n=vine?21:hyd?19:15;
  for(let i=0;i<n;i++) {
    const a=2.39996*i, d=Math.sqrt(i/n), u=Math.cos(a), v=Math.sin(a);
    const h=(hyd?.93:.36)*(1-.4*d*d)*(.86+.24*r()), radius=d*(hyd?.44:.301);
    const p:V3=vine?[u*d*.89,3.8-i*.11,.08+.095*r()]:[radius*u,h,radius*v];
    const base:V3=[p[0]*.16,0,p[2]*.16];
    const bend:V3=[p[0]*.58,p[1]*.61,p[2]*.58];
    if(!far) tube(wood,[base,bend,p],t=>(1-t*.58)*(hyd||vine?.011:.005),4,()=>[.195,.172,.07],{open:()=>.67,s:()=>[0,.01,i/n,.02]});
    for(let j=0;j<(far?3:hyd||vine?10:6);j++) {
      const next=j<3?r:detail, b=2.4*j+a, t=.12+.83*(j+next())/(far?3:hyd||vine?10:6), c=next();
      const at:V3=[base[0]+(p[0]-base[0])*t,p[1]*t,base[2]+(p[2]-base[2])*t];
      const size=(hyd?.265:vine?.32:.128)*(.76+.41*next())*(far?1.38:1);
      card(leaf,{at,way:[Math.sin(b),.57-t*.8,vine?.27:Math.cos(b)],out:[u,.47,v],pic:vine?sprigs.sugar:sprigs.leaf,
        size,wide:1.04,c:vine?[.2+.34*c,.028+.057*c,.014]:[.037+.032*c,.069+.06*c,.024],
        open:.39+.56*t,s:[0,.02,i/n,.22],roll:c-.5},fine);
    }
    if(vine) continue;
    const c:RGB=hyd? (i%3===0?[.465,.312,.251]:[.381,.196,.181]) : f==="aster"?[.39,.22,.428]:f==="mum"?[.77,.362,.032]:[.491,.073,.028];
    const sz=(hyd?.231:.179)*(.9+.19*r());
    for(let j=0;j<(far?2:4);j++) {
      const b=a+j*1.67;
      card(leaf,{at:[p[0],p[1]-sz*.25,p[2]],way:[Math.cos(b)*.6,1,Math.sin(b)*.6],out:[Math.sin(b),.53,Math.cos(b)],
        pic:hyd?sprigs.mophead:f==="aster"?sprigs.aster:sprigs.mum,c,size:sz,wide:1.02,open:.78+(j<2?r:detail)()*.21,s:[0,.025,i/n,.08],roll:b},fine);
    }
  }
  return {wood,leaf};
}
export function flowers(pc:boolean,add:(name:string,sort:Sort)=>void) {
  const groups = new Map<Flower,Place[]>();
  for (const [x,z,f,s,how,yaw,base=floor] of beds) {
    // Upright asters in the mill's painted tub. Keep their roots at the same soil line.
    const mill = how==="millTub";
    const y = how==="tub" || mill ? base+.389*s : how==="urn" ? base+.422*s : how==="vase" ? floor+.871 : floor-.008;
    const places=groups.get(f)??[]; groups.set(f,places);
    places.push({p:[x,y,z],yaw:yaw??(f==="vine"?0:x*33),s:mill?[s*.84,s*1.32,s*.84]:s});
  }
  for(const [f,places] of groups) {
    const close=()=>bush(f,pc,false), far=()=>bush(f,false,true);
    add("harbor-"+f,{places,lods:[close,far],reach:pc?[14,39]:[6,18],picture:close,bark:"smooth",shade:1});
  }
}
