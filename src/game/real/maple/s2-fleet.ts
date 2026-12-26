import * as THREE from "three";
import { Shapes } from "@/game/real/sea/boats";
import { type RGB, type V3 } from "@/game/real/kit";
import { hex } from "@/game/real/street";
import { looseMaterial, type Tier } from "@/game/real/materials";
import { seaY } from "@/game/real/town/swell";
import { lobsterBuoys } from "./s9-moorings";

// The rower turns at -9.5 and 87.5, between z -92 and -101.
// The open strip behind the pier stays clear for the boats people drive.
const berths = [
  [-13.4,-106,-.26,1,0],[-1.2,-114,2.77,.91,1],
  [28.2,-111,2.83,.93,2],[47,-112.2,.46,1.05,0],
  [63.6,-85.35,2.82,.81,1],[82.4,-119,.2,1.04,0],
  [-68,-109,2.6,.956,2],[-1.7,-86.9,.26,.418,3],
] as const;
const navy=hex("#1b3653"), white=hex("#eeeae0"), iron=hex("#303535"), red=hex("#942f21");
const glass=hex("#263545"), rope=hex("#c5af89"), oak=hex("#8a6343");
const paint=[navy,white,hex("#304846"),white];

const places=berths.map(([x,z,turn,scale,id])=>({x,z,turn,scale,id,color:paint[id],yaw:turn as number,dx:1,dz:0}));
let stamp=NaN;
export function moorings(t:number){
  if(t===stamp) return places;
  stamp=t;
  for(let i=0;i<places.length;i++){
    const p=places[i];
    p.yaw=p.turn+.054*Math.sin(.118*t+i*2.7);
    p.dx=Math.cos(p.yaw);
    p.dz=-Math.sin(p.yaw);
  }
  return places;
}

// Sections run from the square stern up to the stem. The rail rises over the cuddy.
function boat(id:number,pc:boolean,far:boolean) {
  const b=new Shapes(false), c=paint[id], dinghy=id===3, accent=c===white?navy:white;
  const rod=(a:V3,end:V3,r:number,col=iron)=>b.tube([a,end],r,col,.5,far?3:5,0,1);
  const stations=[[-5,1.46,0],[-4.22,1.63,0],[-2.75,1.717,.013],[-1.05,1.72,.05],
    [.7,1.695,.115],[2.16,1.56,.248],[3.32,1.215,.411],[4.32,.671,.572],[5.062,.026,.713]];
  const line=(s:number,h:number,w:number):V3[]=>stations.map(([x,z,v])=>[
    x+v*(h-1)*.86,h+v*(h+.53)*.623,s*z*w
  ]);
  const bands:[number,number,RGB][]=[[-.62,.37,red],[-.244,.814,red],[.083,.912,c],[.826,.986,accent],[.933,1,c],[1.028,1.008,iron],[1.106,1.008,white]];
  for(let i=1;i<bands.length;i++){
    const [a,u,col]=bands[i-1],[h,w]=bands[i];
    for(const s of [-1,1]) b.grid([line(s,a,u),line(s,h,w)],col,.41,s>0);
    for(const j of [0,stations.length-1]){
      const row=(v:number,m:number)=>[line(-1,v,m)[j],line(1,v,m)[j]];
      b.grid([row(a,u),row(h,w)],col,.4,!j);
    }
  }
  for(const s of [-1,1]) b.grid([line(s,.561,.932),line(s,1.106,1.008)],white,.48,s<0);
  b.grid([line(1,.561,.932),line(-1,.561,.932)],dinghy?oak:hex("#85867f"),.6,true);
  b.grid([line(-1,-.62,.37),line(1,-.62,.37)],red,.6,true);
  const deck=(s:number)=>line(s,1.106,1.008).slice(dinghy?7:4);
  b.grid([deck(1),deck(-1)],white,.56,true);
  if(dinghy){
    for(const x of [-3.6,-.3,2.76]) b.box(x,.941,0,.625,.102,x>2?2.615:x< -3?3.14:3.246,oak);
    for(const s of [-1,1]) rod([-3.8,1.033,s*.625],[2.55,1.066,s*.853],.059,rope);
  } else {
    // The pilothouse has a visor, sloping windscreen and white bars between panes.
    b.box(.751,1.068,0,3.55,1.006,2.594,white);
    b.box(2.824,1.422,0,1.21,.198,1.785,white);
    b.box(2.917,1.691,0,1.613,.371,1.867,white);
    b.box(.543,1.583,0,3.13,.098,2.798,c===white?navy:c);
    for(const s of [-1,1]){
      b.box(.49,2.032,s*1.299,2.92,.887,.082,glass,.17);
      for(const x of [-.97,.012,.992,1.95]) b.box(x,2.042,s*1.303,.091,.902,.119,white);
      b.box(-.489,1.748,s*1.334,.615,1.46,.083,white);
      b.box(-.481,2.059,s*1.384,.451,.64,.035,glass);
      b.box(2.944,1.737,s*.944,.648,.173,.035,glass);
      if(!far) for(const x of [-3.96,-1.815]){
        rod([x,1.14,s*1.58],[x,.773,s*1.846],.018,rope);
        b.lathe([x,.291,s*1.841],[[.067,0],[.151,.084],[.148,.483],[.042,.599],[0,.616]],white,.6,7);
      }
    }
    for(const s of [1,-1]){
      const x=s>0?1.948:-.938;
      b.grid([[ [x,1.583,-1.284],[x,1.583,1.284] ],[ [x+.132,2.47,-1.284],[x+.132,2.47,1.284] ]],glass,.2,s<0);
      for(const z of [-1.244,-.414,.414,1.244]) rod([x,1.55,z],[x+.139,2.51,z],.05,white);
    }
    if(!far){
      // A sliding door, the aft coaming and wipers on the forward lights.
      b.box(-1.047,1.088,-.346,.057,1.082,.751,hex("#bec1b9"));
      b.box(-1.089,1.083,-.048,.055,.188,.05,iron);
      b.box(-1.066,1.411,.781,.081,.224,.506,oak);
      b.box(-1.057,.651,0,.135,.087,2.692,white);
      for(const z of [-.822,0,.822]) rod([2.08,2.452,z+.191],[2.015,1.793,z-.179],.012,iron);
      for(const s of [-1,1]) {
        b.box(.936,2.635,s*1.27,.198,.103,.119,s>0?red:hex("#426c4d"));
        b.box(-.289,1.453,s*1.396,.142,.038,.038,iron);
      }
    }
    b.box(.57,2.504,0,3.86,.123,3.089,white);
    b.box(.57,2.58,0,3.828,.037,3.062,navy);
    rod([.74,2.593,0],[.74,4.676,0],.041,white);
    rod([.74,3.438,-.79],[.74,3.438,.79],.036,white);
    b.box(.738,3.012,0,.506,.144,.729,white);
    b.box(.74,4.657,0,.129,.15,.123,iron);
    const rail=id===2?-.83:.86;
    rod([-.743,2.6,rail],[-.86,5.51,rail],.021,iron);
    rod([1.62,2.6,-rail],[1.63,4.32,-rail],.017,white);
    // A pot hauler and its stays above the working deck.
    const tip:V3=[-3.68,3.238,-1.89];
    rod([-1.083,.598,-1.104],[-1.08,3.685,-1.105],.059,white);
    rod([-1.08,1.61,-1.105],tip,.051,white);
    rod([-1.08,3.685,-1.105],tip,.019,iron);
    rod(tip,[-3.68,1.166,-1.814],.018,rope);
    rod([-1.08,3.685,-1.105],[1.64,2.62,-1.092],.017,iron);
    for(const [x,y] of [[-4.278,.588],[-3.112,.59],[-4.278,1.122]]) {
      if(far) {
        b.box(x,y+.244,.749,1.095,.507,.785,oak);
        continue;
      }
      for(const z of [.365,1.128]){
        for(const v of [0,.483]) b.box(x,y+v,z,1.095,.055,.064,oak);
        for(let j=0;j<=6;j++) b.box(x-.513+j*.171,y+.241,z,.037,.469,.036,j%3===0?oak:iron);
      }
      for(const t of [-.517,0,.517]) b.box(x+t,y+.479,.749,.042,.054,.78,oak);
    }
    if(pc&&!far) for (const s of [-1,1]){
      const pts=line(s,1.106,1).slice(5).map(([x,y,z]):V3=>[x,y+.458,z]);
      for(const p of pts) rod([p[0],p[1]-.49,p[2]],p,.021,white);
      b.tube(pts,.021,white,.49,5,0,7);
      for(const x of [-.556,1.841]) rod([x,2.593,s*1.36],[x,2.666,s*1.36],.021,white);
      rod([-.556,2.661,s*1.36],[1.841,2.661,s*1.36],.021,white);
    }
  }
  return b.merged(0);
}

export function fleet(tier:Tier,time:{value:number}){
  const g=new THREE.Group(), m=looseMaterial({tier},{vertexColors:true,roughness:.5,envMapIntensity:.91,side:THREE.DoubleSide},undefined,"lobster");
  const pc=tier==="pc", hulls=paint.map((_,i)=>boat(i,pc,false)), distant=hulls.map((h,i)=>i===3?h:boat(i,pc,true));
  const boats=berths.map((q,i)=>{
    const id=q[4], b=new THREE.LOD();
    b.name=id===3?"harbor-dinghy":"lobster-"+i;
    b.scale.setScalar(q[3]);
    const close=new THREE.Mesh(hulls[id],m);
    close.receiveShadow=true;
    b.addLevel(close,0);
    if(id!==3) b.addLevel(new THREE.Mesh(distant[id],m),pc?65:34,.11);
    g.add(b);
    return b;
  });

  // Give the mooring its own water level. The pennant takes up the slack as the bow lifts.
  const float=new Shapes(false), line=new Shapes(false), transform=new THREE.Matrix4(), cleat=new THREE.Vector3();
  float.lathe([0,0,0],[[0,-.196],[.226,-.053],[.229,.043],[.167,.167],[.061,.193],[0,.22]],white,.39,8);
  float.lathe([0,0,0],[[.234,.035],[.191,.132]],red,.42,8);
  line.tube([[5.119,1.806,0],[5.49,.935,0],[6.36,.213,0],[6.801,.092,0]],.023,rope,.78,4,0,6);
  const balls=new THREE.InstancedMesh(float.merged(0),m,boats.length), ropes=new THREE.InstancedMesh(line.merged(0),m,boats.length);
  const buoys=lobsterBuoys(tier);
  g.add(balls,ropes,buoys.group);
  const update=()=>{
    const t=time.value;
    buoys.update(t);
    for(const [i,{x,z,yaw,dx,dz,scale}] of moorings(t).entries()){
      const b=boats[i], len=4.2*scale;
      const at=(d:number,s:number)=>seaY(x+dx*d-dz*s,z+dz*d+dx*s,t);
      const fore=at(len,0),aft=at(-len,0), pitch=(fore-aft)/(2*len), y=at(0,0)*.42+(fore+aft)*.29;
      b.position.set(x,y,z);
      b.rotation.set((at(0,-scale)-at(0,scale))/(4*scale),yaw,pitch,"YXZ");
      const d=6.84*scale, water=at(d,0);
      transform.makeScale(scale,scale,scale).setPosition(x+dx*d,water,z+dz*d);
      balls.setMatrixAt(i,transform);
      cleat.set(5.119*scale,1.806*scale,0).applyQuaternion(b.quaternion);
      const u=(cleat.x-5.119*scale*dx)/1.806, v=(cleat.z-5.119*scale*dz)/1.806;
      transform.set(dx*scale,u,-dz*scale,x,0,(y+cleat.y-water)/1.806,0,water,
        dz*scale,v,dx*scale,z,0,0,0,1);
      ropes.setMatrixAt(i,transform);
    }
    balls.instanceMatrix.needsUpdate=ropes.instanceMatrix.needsUpdate=true;
  };
  update();
  return {group:g,update};
}
