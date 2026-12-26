import { rng, type Kit, type V3 } from "@/game/real/kit";
import { hex, mul } from "@/game/real/street";
import { groundY } from "@/game/real/town/ground";

// The green centre is sheltered. The outer blades dry out first and bend towards the road.
export function beachGrass(k:Kit,x:number,y:number,z:number,s:number,seed:number){
  const r=rng(seed);
  const c=["#9c984e","#6c713c","#b4a460","#c8ae75","#c1a06b"].map(hex);
  for(let i=0;i<69;i++){
    const a=2.39996*i+seed, co=Math.cos(a),si=Math.sin(a), f=Math.sqrt(r()), lean=f*(.15+.37*r()), wind=.051+r()*.106;
    const px=x+s*(co*f*.217),pz=z+s*(si*f*.158), width=(.007+r()*.009)*s, high=(.26+.622*r())*(1-.41*f)*s;
    const point=(t:number,d:number):V3=>[px+co*lean*s*t*t-d*si*width,y+high*t*(1.3-.326*t*f)-.025,pz+s*(si*lean+wind)*t*t+d*co*width];
    const row=(t:number,w:number)=>[point(t,-w),point(t,w)];
    const tint=mul(c[Math.min(4,Math.floor(f*2.9+r()*2.2))],.812+r()*.39);
    k.grid("buntingCloth",[row(0,1.1),row(.47,.852),row(.773,.561),row(1,.018)],
      {tint,lm:.7,shade:[.28,.28,.7,.76,.98,.89,1.246,1.121],pc:i>31,fine:i>25,noCast:true});
    if(i%11===0){
      const p=point(1,0);
      k.tube("cloth",[point(.919,0),p,[p[0]+co*.046*s,p[1]+.117*s,p[2]+si*.059*s]],t=>.014*s*(t===.5?1:.21),4,{tint:c[3],fine:true,lm:1,noCast:true});
    }
  }
}

function boulder(k:Kit,x:number,z:number,s:number,seed:number){
  const r=rng(seed),y=groundY(x,z), n=s>.25?11:6;
  const shape=Array.from({length:n},(_,i)=>[i*2*Math.PI/n+r()*.12,.86+r()*.27,.79+r()*.26]);
  shape.push(shape[0]);
  const v=.664+r()*.365, tone=hex(["#918e85","#86857f","#878889","#777575"][seed%4]);
  const rings=s>.25?[[-.21,.854],[.115,1],[.386,.893],[.619,.541],[.67,0]]:[[-.16,1],[.37,.78],[.55,0]];
  k.grid("hammered",rings.map(([h,w])=>shape.map(([a,t,b]):V3=>[
    x+s*(Math.cos(a)*w*t+h*.198),y+s*h*(w?b+.138*Math.sin(a):1),z+s*v*w*t*Math.sin(a)
  ])),{lm:2,flip:true,tint:tone,shade:rings.flatMap(([h])=>shape.map(([,t])=>t*(.68+h*.652))),fine:s<.112,noCast:s<.112});
}

export function dunes(k:Kit){
  // Leave the steps, the trees, the rack and the path at the top of the sand clear.
  const beds=[[-102,.96],[-93,1],[-88,.753],[-82,.94],[-76,.69],[-68,.76],[-62,.71],[-56,.89],[-51,.691],
    [-17.2,.9],[-8.49,.89],[-3.61,.71],[1.04,.94],[7.45,.793],[15.65,.916],[17.31,.84],[26,.94],[32,.787],
    [39,.79],[45,.81],[49,.75],[53.4,.95],[57,.94],[62.7,.76],[67.36,1],[72,.86],[78,.898],[81.1,.71],
    [86.32,.93],[87.18,.85],[88.86,.97],[92.78,.78],[94.18,.953],[101.7,1],[103.2,.84],[105.16,.906],[112,.86]];
  const r=rng(754);
  for(const [i,[x,s]] of beds.entries()){
    const z=-67.01-r()*.255;
    beachGrass(k,x,groundY(x,z),z,s,127+i);
    beachGrass(k,x+.309,groundY(x,z),z-.07,s*.69,388+i);
    boulder(k,x-.43,z-.015,.246+r()*.291,i);
    if(i%3) boulder(k,x-.745,z-.255,.158+r()*.14,11+i);
    for(let j=0;j<5;j++) boulder(k,x+r()*1.23-.63,z-.139-r()*.465,.039+r()*.105,25+i+j);
  }
}
