import { Quaternion, Vector3 } from "three";
import type { LifeKit } from "@/game/real/life/part";
import { Herd, type Kind } from "@/game/real/life/zoo";
import { chance, type Habit } from "@/game/real/life/yard";
import { near, pose, ss, still, turnTo } from "@/game/real/life/legs";
import { CAT } from "@/game/real/life/kinds";
import { wildlife } from "./s5-wildlife";

const coats=[[0x786855,0x443832,0xe2d9c6],[0x856650,0x433325,0xf1dfbb],[0x736c64,0x373130,0xeee7d7]];
const across=new Vector3(1,0,0),shoulder=new Vector3(),paw=new Vector3(),back=new Vector3(0,0,-1),pitch=new Quaternion();
// Walk the middle of the granite coping, including the pond's slight skew.
function rim(d:number) {
  const a=2.76-d/5.45,u=Math.cos(a),v=Math.sin(a);
  return [106+6.45*u+1.0375*v,.3,-36+4.15*v];
}
const runs=[
  {length:4.7,point:rim},
  {length:6.7,point:(d:number)=>[80.8+.28*d,.14,-30.7+d]},
  {length:5.7,point:(d:number)=>[90.3+d,.14,-36.79+.31*d]},
  {length:5.6,point:(d:number)=>[102.4+.84*d,.14,-20.4-.29*d]},
  {length:5.9,point:(d:number)=>[114.8+.26*d,.14,-30.1+d]},
];

export function squirrels(K:LifeKit,zoo:Record<string,Kind>):Habit {
  const pc=K.tier==="pc",H=new Herd(wildlife(zoo.cat,"squirrel"),K.tier,K.field,5,
    {hairs:940,eye:"#22170f",bare:"#302220",pink:"#765448",reach:pc?[7,19,43]:[6,14,32]});
  const all=runs.slice(0,pc?5:3).map(({length,point},i)=>{
    const r=chance(707+i),s=length*.42,[x,y,z]=point(s),next=point(s+.05);
    const b=H.add({x,y,z,h:Math.atan2(next[0]-x,next[2]-z),size:.54+.065*r(),
      tint:[...coats[i%3],i],soft:[.88,.5,.21]});
    return {b,length,point,r,s,target:s,wait:4.5+r()*7,p:{...still(),t:r()*13},flee:false};
  });
  return {herd:H,floor:b=>b.y,
    live({dt,me}) {
      for(const q of all) {
        const {b,p,point,length,r}=q,dx=me.x-b.x,dz=me.z-b.z,dist=Math.hypot(dx,dz);
        if(dist>29) continue;
        const next=point(q.s+.01),angle=Math.atan2(next[0]-b.x,next[2]-b.z);
        p.t+=dt; q.wait-=dt;
        if(dist<1.6 && !q.flee) {
          q.flee=true;
          q.target=Math.sin(angle)*dx+Math.cos(angle)*dz>0?0:length;
          q.wait=3+r()*4;
        } else if(q.wait<0 && dist>2) {
          q.flee=false; q.target=r()*length; q.wait=4+r()*9;
        }
        const sign=q.target>q.s?1:-1,d=Math.abs(q.target-q.s);
        const turn=turnTo(b.h,angle+(sign<0?Math.PI:0));
        if(d>.018) b.h+=turn*(1-Math.exp(-dt*12));
        const go=d>.018 && Math.abs(turn)<.72;
        p.v=near(p.v,go?(q.flee?2.54:1.04):0,dt,13);
        const step=go?Math.min(d,p.v*dt):0;
        q.s+=step*sign; p.way+=step;
        [b.x,b.y,b.z]=point(q.s);
        const pause=1-ss(.01,.26,p.v);
        p.sit=near(p.sit,pause*ss(-.35,.15,Math.sin(p.t*1.45))*.91,dt,8);
        p.sniff=pause*(1-p.sit)*.66*ss(0,.71,Math.sin(4*p.t));
        p.yaw=pause*.64*Math.sin(2.6*p.t); p.nod=pause*.14*Math.cos(4.5*p.t);
      }
    },
    pose(b) {
      const p=all.find(q=>q.b===b)!.p;
      pose(b,p,CAT);
      // When it sits up, take the weight off the forefeet and bring the
      // paws together to the chest. Let the elbows fall back under them.
      if(p.sit>.005) for(const side of ["L","R"]) {
        const upper=b.bone("farm"+side),elbow=b.bone("felb"+side);
        const wrist=b.bone("fwri"+side),toe=b.bone("ftoe"+side);
        const lift=ss(.01,.86,p.sit);
        shoulder.copy(b.P[upper]);
        shoulder.x*=.63; shoulder.y+=.004*Math.sin(13*p.t)+.023; shoulder.z+=.075;
        paw.copy(b.P[wrist]).lerp(shoulder,lift);
        b.reach(upper,elbow,wrist,paw,back,back);
        pitch.setFromAxisAngle(across,-2.36*lift);
        b.whole(wrist,pitch,[toe]);
      }
      // A quick flick, then curl the brush up over the back. Stream it
      // behind on the run. Only these four joints follow the lift.
      const rise=1-ss(.02,1.08,p.v),swish=Math.pow(Math.max(0,Math.sin(p.t*2.7)),6);
      const angles=[.16+.63*rise+.73*p.sit,.27+.57*rise,.16+.52*rise,-.31+.52*rise];
      for(let j=0;j<4;j++) {
        const name="tail"+(j+1),i=b.bone(name),prev=b.K.parents[i];
        b.L[i].identity();
        b.turn(name,angles[j]+.06*swish,Math.sin(p.t*14-j)*.16*swish);
        b.G[i].copy(b.G[prev]).multiply(b.L[i]);
        b.P[i].fromArray(b.K.J,3*i);
        for(let h=0;h<3;h++) b.P[i].setComponent(h,b.P[i].getComponent(h)-b.K.J[3*prev+h]);
        b.P[i].applyQuaternion(b.G[prev]).add(b.P[prev]);
      }
      b.done();
    }
  };
}
