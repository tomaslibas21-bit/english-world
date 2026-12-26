import { rng, type Kit, type RGB, type V3 } from "@/game/real/kit";
import { hex, mul } from "@/game/real/street";
import { FARO, ISLE, ISLE_Y, JETTY, TURF_IN } from "@/game/real/town/rocks";
import { fender, rockGulls, tideMark, verge, weatherBoard } from "./s9-island";
import { keeper } from "./s2-keeper";
import { beachGrass } from "./s2-dunes";
import { floats } from "./s2-pier";
import { trap } from "./s4-boatyard";
import { parkBench } from "./street";
import { PAINT as P } from "./house";

// The lighthouse island: turf over the ledge (town/rocks.ts), the ways, the jetty on the town's side,
// the keeper's house. Edge, height, house, bench and jetty are where the game has them (world/rides.ts).
type P2=[number,number];
const [X,Z]=FARO, Y=ISLE_Y, GREY:RGB=hex("#c4b29e"), rope=hex("#dcc79f");
/** The edge drawn in by `d` metres; its corners rounded. */
function inside(d:number):P2[] {
  const n=ISLE.length, p=ISLE.map((q,i):P2=>{
    const a=ISLE[(i+n-1)%n], b=ISLE[(i+1)%n], u=Math.hypot(q[0]-a[0],q[1]-a[1]), v=Math.hypot(b[0]-q[0],b[1]-q[1]);
    const m:P2=[-(q[1]-a[1])/u,(q[0]-a[0])/u], w:P2=[-(b[1]-q[1])/v,(b[0]-q[0])/v], k=d/Math.max(.4,1+m[0]*w[0]+m[1]*w[1]);
    return [q[0]+(m[0]+w[0])*k,q[1]+(m[1]+w[1])*k];
  });
  const o:P2[]=[]; p.forEach((q,i)=>{ const b=p[(i+1)%n]; for(let j=0;j<8;j++) o.push([q[0]+(b[0]-q[0])*j/8,q[1]+(b[1]-q[1])*j/8]); });
  const N=o.length; return o.map((_,i):P2=>{ let x=0,z=0; for(let j=-3;j<=3;j++){ const q=o[(i+j+N)%N]; x+=q[0]/7; z+=q[1]/7; } return [x,z]; });
}
function flat(k:Kit,mat:string,p:P2[],y:number,lm:number,tint?:RGB) {
  const [a,b]=p[0]; k.poly(mat,[X+a,y,Z+b],[1,0,0],[0,0,-1],p.map(([x,z]):P2=>[x-a,b-z]),[],{lm,tint,noCast:true,off:[X+a,-(Z+b)]});
}
/** A way of crushed shell and gravel, its edges worn. */
function way(k:Kit,l:P2[],w:number,seed:number,y:number) {
  const r=rng(seed), q:P2[]=[]; l.forEach((a,i)=>{ const b=l[i+1]; if(!b){ q.push(a); return; } const m=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/.6)); for(let j=0;j<m;j++) q.push([a[0]+(b[0]-a[0])*j/m,a[1]+(b[1]-a[1])*j/m]); });
  const side=(s:number)=>q.map((c,i):P2=>{ const a=q[Math.max(0,i-1)], b=q[Math.min(q.length-1,i+1)], u=Math.hypot(b[0]-a[0],b[1]-a[1])||1, d=s*(w/2+(r()-.5)*.16); return [c[0]-(b[1]-a[1])/u*d-X,c[1]+(b[0]-a[0])/u*d-Z]; });
  const outline=[...side(1),...side(-1).reverse()];
  flat(k,"soil",outline,y,5,[2.15,1.98,1.66]);
  for(let i=0;i<q.length*5;i++){ const c=q[Math.floor(r()*q.length)], x=c[0]+(r()-.5)*w*1.15, z=c[1]+(r()-.5)*w*1.15, s=.018+r()*.03; k.lathe("hammered",x,y-.006,z,[[s,0],[s*.8,s*.55],[0,s*.7]],5,{tint:mul([1.1,1.04,.95],.75+r()*.5),lm:.6,fine:true,pc:i%2===0,noCast:true}); }
  // Test against the same worn outline we drew. The seeded grass must
  // still be made in order, even where the gravel has replaced it.
  return (x:number,z:number) => {
    let inside=false;
    for(let i=0,j=outline.length-1;i<outline.length;j=i++){
      const [a,b]=outline[i], [c,d]=outline[j];
      if((b>z-Z)!==(d>z-Z) && x-X < a+(c-a)*(z-Z-b)/(d-b)) inside=!inside;
    }
    return inside;
  };
}
function jetty(k:Kit) {
  const [x0,z0,x1,z1,top]=JETTY, r=rng(85), n=Math.round((x1-x0)/.148), w=(x1-x0)/n;
  for(let i=0;i<n;i++){ const g=.8+r()*.36, e=r()*.05; k.box("drift",x0+(i+.5)*w,top-.045,(z0+z1)/2,w-.011,.045,z1-z0+e,{lm:6,rot:true,off:[r()*4,r()*4],skip:"b",tint:[g*1.03,g*1.06,g*1.09]});
    weatherBoard(k,k.pieces[k.pieces.length-1],i);
  }
  for(const z of [z0+.2,(z0+z1)/2,z1-.2]) k.box("drift",(x0+x1)/2,top-.27,z,x1-x0,.225,.12,{lm:2,tint:mul(GREY,.62),skip:"t"});
  for(const [i,x] of [x0+.19,x0+3.25,x0+6.25].entries()) {
    k.box("drift",x,top-.43,(z0+z1)/2,.14,.16,z1-z0-.1,{lm:2,tint:mul(GREY,.6),skip:""});
    for(const z of [z0+.19,z1-.19]) {
      const l=(r()-.5)*.05; k.tube("drift",[[x+l,-2.1,z],[x+l*.6,-.13,z]],.15,10,{tint:hex("#3d4234"),lm:1.5,rot:true});
      k.tube("drift",[[x+l*.6,-.13,z],[x+l*.5,.05,z]],.153,10,{tint:hex("#54513c"),lm:2,rot:true});
      k.tube("drift",[[x+l*.5,.05,z],[x,top+.5,z]],.143,10,{tint:mul(GREY,.8+r()*.2),lm:3,rot:true,off:[r()*3,r()*2]});
      const post=k.pieces[k.pieces.length-1];
      tideMark(k,post,x,z,l);
      if(i===0) fender(k,post,z);
      k.lathe("steel",x,top+.5,z,[[.152,0],[.152,.012],[.08,.05],[0,.055]],10,{tint:[.33,.36,.35],lm:1});
      if(i<2) for(let t=0;t<3;t++) k.tube("cloth",Array.from({length:13},(_,j):V3=>{ const a=j/12*Math.PI*2; return [x+Math.cos(a)*.158,top+.2+t*.032,z+Math.sin(a)*.158]; }),.015,5,{tint:rope,lm:.8,fine:true});
    }
  }
  // a ladder at the head, a fender of rope along it, the lamp on its post
  for(const s of [-.21,.21]) k.tube("steel",[[x0-.06,-.95,z1-1.1+s],[x0-.06,top+.02,z1-1.1+s],[x0-.03,top+.62,z1-1.1+s],[x0+.32,top+.64,z1-1.1+s],[x0+.36,top,z1-1.1+s]],.021,6,{tint:hex("#6a655b"),lm:1});
  for(let i=0;i<6;i++) k.tube("steel",[[x0-.06,-.75+i*.27,z1-1.31],[x0-.06,-.75+i*.27,z1-.89]],.015,5,{tint:hex("#6a655b"),lm:.6});
  k.at(x0+.19,top,z0+.62,0,()=>{
    k.box("drift",0,0,0,.13,1.78,.13,{lm:3,tint:[.85,.78,.7]}); k.tube("steel",[[0,1.68,0],[0,1.78,.0],[.0,1.84,.14],[0,1.78,.3]],.014,6,{tint:hex(P.ink),lm:1});
    k.lathe("steel",0,1.62,.3,[[.012,.15],[.09,.11],[.098,.09],[.03,.09]],10,{tint:hex(P.ink),lm:1}); k.lathe("milk",0,1.49,.3,[[0,0],[.045,.012],[.066,.07],[.062,.2],[.03,.22]],12,{tint:[1.15,.9,.6],lm:.5,noCast:true});
    k.lathe("steel",0,1.47,.3,[[0,0],[.05,.006],[.052,.03],[.045,.032]],10,{tint:hex(P.ink),lm:.6});
  });
}

export function island(k:Kit) {
  rockGulls(k);
  // Turf that thins out towards the ledge: a darker, shorter ring where the salt reaches it.
  flat(k,"grass",inside(TURF_IN-.12),Y-.016,2,[1.16,1.08,.74]);
  const turf=k.pieces[k.pieces.length-1];
  flat(k,"grass",inside(TURF_IN+.95),Y-.008,3.4,[.98,1.02,.86]);
  const j:P2=[101,-83.1], c:P2=[111.7,-88];
  const landing=way(k,[[JETTY[2]-.12,-83.15],[98,-83.02],j,[103.3,-84.62]],1.55,31,Y+.004);
  const cottage=way(k,[[101.1,-83.18],[104.5,-83.35],[108.6,-83.62],[111.2,-83.72],[111.62,-84.4],[111.7,-85.95]],1.4,32,Y+.008);
  const gravel=(x:number,z:number)=>landing(x,z)||cottage(x,z);
  verge(k,turf,gravel);
  jetty(k); keeper(k,c[0],c[1],Y);
  parkBench(k,113.82,-84.45,Math.PI/2,Y);
  // Beach grass on the headlands and at the turns, thickest out of the wind behind the tower.
  const r=rng(92); for(const [a,b,n] of [[-10.6,-1.2,5],[-9.1,1.6,4],[-6.1,3.6,4],[-3.4,5.4,4],[2.6,5.1,4],[6.0,4.3,3],[4.6,1.6,3],[10.7,2.3,5],[12.8,-.6,4],[12.1,-5,3],[8.6,-7.1,4],[4.2,-8.2,4],[-1.1,-7.6,4],[-4.9,-6.9,4],[-8.6,-5.1,4]] as [number,number,number][])
    for(let i=0;i<n;i++){
      const x=X+a+(r()-.5)*1.5, z=Z+b+(r()-.5)*1.1;
      k.with({gone:gravel(x,z)},()=>beachGrass(k,x,Y-.01,z,.62+r()*.42,Math.round(a*31+b*7)+i*13+400));
    }
  // What the keeper has lying about: traps, floats, a coil, the oars and a barrow of split wood.
  for(const [x,z,a,l] of [[95.62,-86.2,.23,0],[95.64,-86.22,.27,.433],[96.72,-86.36,-.12,0]] as [number,number,number,number][]) k.at(x,Y+l,z,a,()=>trap(k,Math.round(x*3)));
  k.at(97.9,Y,-86.05,.4,()=>{ k.tube("drift",[[-.55,0,0],[-.55,1.12,0]],.045,6,{lm:2}); k.tube("drift",[[.55,0,0],[.55,1.12,0]],.045,6,{lm:2}); k.tube("drift",[[-.72,1.06,0],[.72,1.06,0]],.032,6,{lm:2}); floats(k,-.42,.98,.05,4); });
  for(let i=0;i<4;i++) k.tube("cloth",Array.from({length:17},(_,q):V3=>[96.1+Math.cos(q*.3927)*(.25-i*.012),Y+.02+i*.032,-84.55+Math.sin(q*.3927)*(.25-i*.012)]),.017,6,{tint:rope,lm:1});
  k.at(114.35,Y,-88.6,Math.PI/2,()=>{ const q=rng(6); for(let l=0;l<5;l++) for(let i=0;i<9-l%2;i++) {
      const u=-.95+i*.225+(l%2)*.11, h=.09+l*.165, R=.08+q()*.02, g=.8+q()*.35, end=.22+q()*.05;
      k.tube("drift",[[u,h,-.2],[u,h,end]],R,8,{tint:mul([.8,.68,.54],g),lm:1.5,rot:true,off:[q()*3,q()*3]});
      k.poly("drift",[u,h,end],[1,0,0],[0,1,0],Array.from({length:8},(_,a):P2=>[Math.cos(a*Math.PI/4)*R*1.01,Math.sin(a*Math.PI/4)*R*1.01]),[],{tint:mul([1.35,1.12,.82],g),lm:1.5,off:[q()*3,q()*3]});
    } for(const s of [-1.12,1.0]) k.box("drift",s,0,.03,.07,.95,.07,{lm:2,tint:GREY}); });
}
