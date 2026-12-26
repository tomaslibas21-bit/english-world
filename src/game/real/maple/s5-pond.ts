import { rng, type V3 } from "@/game/real/kit";
import { shape, tube } from "@/game/real/green/shape";
import { clump } from "@/game/real/green/shrubs";
import type { Place, Sort } from "@/game/real/green/sorts";

// Flat rafts of duckweed caught in the reeds. Each little leaf has two daughters.
// The water is still at .19. Ripples change its reflection only.
function raft(n:number) {
  const leaf=shape(),r=rng(602);
  for(let i=0;i<n;i++) {
    const a=2.39996*i,d=.31*Math.pow(r(),.61),x=d*Math.cos(a),z=d*.6*Math.sin(a);
    for(let j=0;j<3;j++) {
      const t=a+j*2.1,h=.63+r()*.45,v=leaf.p.length/3;
      for(let m=0;m<5;m++) {
        const c=.012+.014*Math.cos(m*1.257),s=.011*Math.sin(m*1.257);
        leaf.p.push(x+c*Math.cos(t)-s*Math.sin(t),.0008*j+.00003*i,z-s*Math.cos(t)-c*Math.sin(t));
        leaf.n.push(0,1,0); leaf.c.push(.213*h,.342*h,.056*h);
        leaf.s.push(0,0,0,0); leaf.o.push(.93); leaf.t.push(0,0);
      }
      leaf.i.push(v,v+1,v+2,v,v+2,v+3,v,v+3,v+4);
    }
  }
  return {leaf};
}
function rushes(fine:boolean) {
  const leaf=clump("reed",8,fine),wood=shape();
  for(let i=0;i<(fine?4:2);i++) {
    const a=2.4*i,h=1.07+.14*Math.cos(a);
    const at=(y:number):V3=>[Math.cos(a)*(.056+.076*y),y,Math.sin(a)*(.056+.076*y)];
    const wind={s:(t:number):[number,number,number,number]=>[0,.008*t,.2*i,0],open:()=>.84};
    tube(wood,[at(0),at(h),at(h+.14)],t=>t===0?.008:.005,3,()=>[.124,.142,.046],wind);
    tube(wood,[at(h),at(h+.016),at(h+.123),at(h+.143)],t=>t===0||t===1?.005:.016,fine?6:4,()=>[.14,.043,.017],{...wind,s:()=>wind.s(.5)});
  }
  return {wood,leaf};
}
export function pond(groups:Map<string,Sort>,pc:boolean) {
  const plants:Place[]=[],mats:Place[]=[];
  for(const a of [-2.27,-2.16,-2.06,-1.96,-1.32,-1.21,-.37,-.29,.89,.97,1.08,1.21,1.33,2.38]) {
    const t=Math.sin(a),s=.81+.29*Math.cos(a*13);
    plants.push({p:[106+5.8*Math.cos(a)+.87*t,.135,-36+3.47*t],yaw:a*71,s});
    if(s>.66) mats.push({p:[106+5.37*Math.cos(a)+.8*t,.193,-36+3.21*t],yaw:-a-1.57,s:[.84+s*.38,1,s]});
  }
  groups.set("cattails",{lods:[()=>rushes(pc),()=>rushes(false)],places:plants,reach:[pc?13:7],shade:1});
  groups.set("duckweed",{lods:[()=>raft(pc?74:36),()=>raft(7)],places:mats,reach:[pc?10:6],cast:false});
}
