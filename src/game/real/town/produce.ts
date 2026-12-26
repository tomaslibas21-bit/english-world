// The farm boxes are measured from the inside of the rim. Only the top layer of apples shows.
import type { Kit, RGB, V3 } from "@/game/real/kit";
import { hex, mul } from "@/game/real/street";

export type Produce = "apple"|"golden"|"pear"|"tomato"|"squash"|"pumpkin"|"corn";
export const FRUIT:Produce[]=["apple","pear","golden","apple"];
export const FRUIT2:Produce[]=["golden","apple","pear"];
export const GREENS:Produce[]=["squash","tomato","corn"], GREENS2:Produce[]=["corn","pumpkin","squash"];

const tau=Math.PI*2;
type Rand=()=>number;
const flesh = {
  apple:["#9b251a","#cd4230","#da6932","#a02a1e","#84191b"], golden:["#b5a634","#d7ac3f","#b89828"],
  pear:["#b7aa46","#93882b","#c09a3b"], tomato:["#ce3723","#ad2717","#c03215"],
};

// Grooves run to the dimple at the stem. The thick stems keep their colour even on white pumpkins.
export function gourd(k:Kit,x:number,y:number,z:number,radius:number,height:number,color:string,turn:number) {
  const n=radius>.117?20:14;
  const path=[[.25,.04],[.58,0],[.94,.195],[1,.54],[.87,.85],[.46,1],[.08,.91]];
  const rows=path.map(([r,h])=>Array.from({length:n+1},(_,i):V3=>{
    const a=turn+tau*i/n, d=r*radius*(i%2?.865:1)*(.984+.041*Math.sin(3*a+turn));
    return [x+Math.cos(a)*d,y+height*h,z-Math.sin(a)*d];
  }));
  const shade=rows.flatMap((row,j)=>row.map((_,i)=>(i%2?.73:1.12)*(j<2?.62:j===6?.54:1)));
  k.grid("trim",rows,{lm:2,tint:hex(color),shade,fine:true});
  const h=y+height*.903;
  k.tube("wood",[[x,h,z],[x+.009,h+radius*.28,z],[x+.031,h+radius*.44,z+.01],[x+.032,h+radius*.45,z+.011]],
    t=>t===1?0:radius*(.137-.087*t),5,{tint:hex("#595026"),lm:1.5,fine:true});
}

function ear(k:Kit,x:number,y:number,z:number,l:number,a:number,r:Rand) {
  k.at(x,y,z,a,()=>{
    const c=hex(r()<.22?"#bc782c":"#e7b958");
    // Shadow inside the husks and a lighter edge where the leaves turn out.
    const shade=[.34,.65,.97,1.08,.82].flatMap(v=>Array(8).fill(v));
    k.lathe("trim",0,0,0,[[.025,0],[.031,l*.27],[.026,l*.79],[.018,l*.94],[0,l]],7,{tint:c,lm:1.5,fine:true,shade});
    for(let i=0;i<3;i++) {
      const t=i*tau/3,h=(.68+r()*.66)*l;
      const p=(u:number,v:number,w:number):V3=>[Math.cos(t)*u+Math.sin(t)*w,v,-Math.sin(t)*u+Math.cos(t)*w];
      k.grid("buntingCloth",[[p(.024,0,-.013),p(.024,0,.013)],[p(.034,h*.55,-.024),p(.036,h*.55,.02)],
        [p(.047,h*.86,-.012),p(.055,h*.86,.011)],[p(.071,h,-.005),p(.071,h,0)]],
        {lm:1.5,tint:hex(["#a4a65d","#cbc484","#708040"][i]),shade:[.28,.44,.51,.94,.79,1.21,1.14,.86],fine:true,noCast:true});
    }
    // Only the exposed side of the cob needs the lines between rows of kernels.
    for(let i=0;i<6;i++) {
      const t=.397+i*.067, radius=.031-(t-.27)*.005/.52;
      const row=(v:number)=>Array.from({length:4},(_,j):V3=>{
        const angle=(j-1.5)*tau/7+Math.PI*.857;
        return [radius*Math.cos(angle),v,-radius*Math.sin(angle)];
      });
      k.grid("trim",[row(l*t),row(l*t+.002)],{tint:mul(c,.49),pc:true,fine:true,lm:.5,noCast:true});
    }
  });
}

/** One picking, seen from above a flat or sloping tray. */
export function produce(k:Kit,sort:Produce,x:number,z:number,w:number,d:number,y0:number,y1:number,r:Rand,far=1) {
  const at=(v:number)=>y0+(y1-y0)*(.5-v/d), corn=sort==="corn", big=sort==="squash"||sort==="pumpkin";
  const tint=hex(big?"#56341d":corn?"#79682d":flesh[sort][0]);
  k.rect("wood",[x-w/2,y0,z+d/2],[w,0,0],[0,y1-y0,-d],{tint:mul(tint,.52),lm:2});
  const spacing=big?(sort==="pumpkin"?.236:.189):corn?.113:.094*far;
  const nx=Math.max(1,Math.floor(w/spacing)),nz=Math.max(1,Math.floor(d/(big||corn?spacing:.87*spacing)));
  for(let j=0;j<nz;j++) {
    const n=nx-(!big&&!corn&&j%2&&nx>1?1:0);
    for(let i=0;i<n;i++) {
      const u=(i-(n-1)/2+(r()-.5)*.09)*w/nx, v=(j-(nz-1)/2+(r()-.5)*.11)*d/nz;
      const X=x+u,Z=z+v, y=at(v), a=tau*r(), size=Math.min(w/nx,d/nz);
      if(big) {
        const squash=sort==="squash", b=size*(.411+.078*r());
        const colors=squash?["#777135","#384633","#d8b869","#445638"]:["#d66e1d","#a84716","#e19732","#bd531a","#cf5e1b"];
        gourd(k,X,y,Z,b,b*(squash?1.83:1.15+.58*r()),colors[Math.floor(r()*colors.length)],a);
      } else if(corn) {
        ear(k,X,y,Z,.217+r()*.108,a,r);
      } else {
        const R=size*(.449+.066*r()), h=R*(sort==="pear"?2.42:sort==="tomato"?1.57:1.84);
        const cols=flesh[sort], color=hex(cols[Math.floor(r()*cols.length)]);
        const mound=Math.max(0,1-3.1*(u*u/(w*w)+v*v/(d*d)));
        const t=h*(.96+.184*r()+.236*mound), b=y+t;
        k.lathe("gloss",X,y,Z,[[R*.61,0],[R,t*.43],[R*(sort==="pear"?.43:.83),t*.85],[R*.37,t],[0,t*.918]],
          far>1.3?5:6,{tint:mul(color,.75+r()*.44),lm:1.3,fine:true,noCast:true,
            shade:[.48,.91,1.08,.96,.53].flatMap(q=>Array(far>1.3?6:7).fill(q))});
        if(r()<.53 && far<1.3) k.tube("wood",[[X,b-.006,Z],[X+Math.cos(a)*.009,b+.013,Z+Math.sin(a)*.008]],.0033,3,
          {lm:.6,tint:hex("#514021"),pc:true,fine:true,noCast:true});
      }
    }
  }
}
