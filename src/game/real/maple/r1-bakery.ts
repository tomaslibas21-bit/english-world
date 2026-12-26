import { rng, type Kit, type Piece } from "@/game/real/kit";
import { hex, mul, type RoomSet } from "@/game/real/rooms/set";
import { printFace } from "./r1-surfaces";
import { bagel as bakeRing, cinnamonRoll, muffin as bake } from "./in-food";

// Leave the pan ridges and all the berries where they were baked.
// Darken the rim exposed to the tin and vary the browning of each crown.
export function muffin(k:Kit,x:number,y:number,z:number,kind:"blueberry"|"chocolate",size=1,seed=1) {
  const first=k.pieces.length;
  bake(k,x,y,z,kind,size,seed);
  const paper=k.pieces[first],cap=k.pieces[first+1];
  paper.mat="paper";
  paper.o.tint=hex(kind==="blueberry"?"#a67950":"#71513d");
  paper.o.shade=Array.from({length:paper.pos.length/3},(_,n)=>n%41%2?.68:1);
  cap.o.shade=Array.from({length:cap.pos.length/3},(_,n)=>{
    const t=cap.st[n*2+1],a=cap.st[n*2]*Math.PI*2;
    return (.77+.19*Math.sin(seed*17)+.29*t)*(.95+.22*Math.sin(5*a+seed+8*t)+.18*Math.cos(8*a+seed*3));
  });
  // Keep the main berries and chips on phones and omit the smallest flecks.
  for(const p of k.pieces.slice(first+9)) if(p.mat==="gloss" && p.h<.016) p.o.pc=true;
}

// The side of a bun shows the seam rolled under it. A bagel has a tight
// join and a pale belt where the dough rose in the oven.
function crust(R:RoomSet,p:Piece,ring:boolean,seed:number) {
  // The plain bagel directly under the shelf lamp needs the matte bread
  // finish. Ease the step between light samples where the ends meet.
  if(ring && seed===5 && p.o.cols) {
    p.o.cols=p.o.cols.map((v,i)=>{
      const u=p.st[2*Math.floor(i/3)];
      return v*(1+.227*Math.max(0,(u-.72)/.28)-.114*Math.max(0,1-u/.22));
    });
    return;
  }
  const pattern=seed%3;
  const pic=R.pic(.35,ring?.154:.112,(g,w,h)=>{
    const random=rng(881+pattern*39);
    const dough=g.createLinearGradient(0,0,0,h);
    const tones=ring?["#6d3112","#c3762d","#e7a650","#a55621"]:["#723019","#ac511d","#dd8e44","#843211"];
    [0,ring?.32:.49,ring?.55:.76,1].forEach((t,i)=>dough.addColorStop(t,tones[i]));
    g.fillStyle=dough;g.fillRect(0,0,w,h);
    // Mottled crust, a few blisters, and the flour in the cracks.
    for(let i=0;i<94;i++) {
      const x=w*random(), y=random()*h, r=h*(.03+.14*random());
      // Continue each patch across the join in the cylindrical wrap.
      for(const u of [x,x-w,x+w]) {
        if(u+r<0 || u-r>w) continue;
        const bake=g.createRadialGradient(u,y,0,u,y,r);
        bake.addColorStop(0,i%3?"rgba(111,39,7,.19)":"rgba(255,215,146,.31)");
        bake.addColorStop(1,"rgba(152,72,20,0)");
        g.fillStyle=bake;g.fillRect(u-r,y-r,2*r,2*r);
      }
    }
    for(let i=0;i<1600;i++) {
      g.fillStyle=i%4?"rgba(94,35,11,.27)":"rgba(255,226,164,.63)";
      g.beginPath();g.arc(w*random(),h*random(),.25+random()**3*1.35,0,Math.PI*2);g.fill();
    }
    g.lineCap="round";
    if(!ring) for(const x of [0,w]) {
      for(let j=0;j<3;j++) {
        g.lineWidth=h*[.033,.015,.006][j];
        g.strokeStyle=["rgba(103,46,16,.26)","rgba(97,31,9,.51)","#85421e"][j];
        g.beginPath();g.moveTo(x,h*.32);g.bezierCurveTo(x-h*.021,h*.55,x+h*.017,h*.69,x,h*.91);g.stroke();
      }
    }
    if(!ring) {
      // The soft edge of the glaze runs into the folds, including on mobile.
      g.fillStyle="#f3d9aa";g.beginPath();g.moveTo(0,h*.36);
      for(let i=0;i<=w;i++) {
        const a=i/w*Math.PI*2;
        const drip=Math.max(0,Math.sin(7*a+pattern)+.15*Math.sin(13*a))**7;
        g.lineTo(i,h*(.497+.018*Math.sin(12*a)+.14*drip));
      }
      g.lineTo(w,h*.36);g.fill();
    }
  },1240,"crust-"+ring+pattern);
  if(p.o.cols) {
    // Preserve the baked ridges without applying the original orange twice.
    const toast=hex("#d0924d");
    p.o.cols=p.o.cols.map((v,i)=>v/toast[i%3]);
  }
  printFace(p,pic);
  p.o.tint=mul([1,1,1],.96+.12*Math.cos(seed*13));
}

export function bagel(R:RoomSet,x:number,y:number,z:number,size:number,seed:number) {
  const k=R.k, first=k.pieces.length;
  bakeRing(k,x,y,z,size,seed);
  crust(R,k.pieces[first],true,seed);
  // Keep eight sesame seeds on phones.
  for(const p of k.pieces.slice(first+9)) p.o.pc=true;
}

export function roll(R:RoomSet,x:number,y:number,z:number,size=1,seed=1) {
  const k=R.k, first=k.pieces.length;
  cinnamonRoll(k,x,y,z,size,seed);
  const [bun,spiral,sugar,icing,...drips]=k.pieces.slice(first);
  crust(R,bun,false,seed);
  bun.o.shade=Array.from({length:bun.pos.length/3},(_,n)=>{
    const a=bun.st[2*n]*Math.PI*2,t=bun.st[2*n+1];
    return (.56+.62*Math.sin(Math.PI*t))*(.96+.16*Math.sin(a*7+t*4+seed));
  });
  spiral.o.tint=hex("#bc702d"); sugar.o.tint=hex("#662a13");
  icing.o.tint=hex(seed%2?"#dfb270":"#ffe9b5");
  drips.forEach((p,i)=>{p.o.tint=hex((seed+i)%3?"#ebca9e":"#ae632b");});
}
