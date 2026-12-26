// Handbills by the police station and the pool hall.
import type { Sign } from "@/game/real/town/parts";

const inks:Record<string,string>={
  "Lost dog":"#81372a","Bike Safety":"#214747","Beach Cleanup":"#175371","Town Meeting":"#1c344c","Pool League":"#234638"
};

export function handbill(g:CanvasRenderingContext2D,s:Sign,w:number,h:number) {
  const ink=inks[s.text];
  if(!ink || !s.sub) return false;
  g.save();
  g.scale(w/100,h/100);
  g.fillStyle=g.strokeStyle=ink;
  g.textAlign="center"; g.textBaseline="middle";
  g.font="bold 15px Arial, sans-serif"; g.fillText(s.text.toUpperCase(),50,22,78);
  g.font="bold 12px Georgia, serif"; g.fillText(s.sub,50,82,77);
  g.lineWidth=2.7;
  g.lineCap=g.lineJoin="round";
  const line=(d:string)=>g.stroke(new Path2D(d));
  const disc=(x:number,y:number,r:number,fill=false)=>{
    g.beginPath(); g.arc(x,y,r,0,Math.PI*2); if(fill) g.fill(); else g.stroke();
  };
  if(s.text==="Lost dog") {
    // Brown floppy ears and a pale muzzle.
    g.fillStyle="#744027"; disc(50,50,17,true);
    g.fillStyle="#42231b";
    for(const x of [32,68]) {
      g.beginPath(); g.ellipse(x,48,6,12,x<50?.35:-.35,0,7); g.fill();
    }
    g.fillStyle="#dba46f"; disc(50,59,10,true);
    g.fillStyle="#231c1b"; disc(50,56,4,true);
    for(const x of [43,57]) disc(x,48,2,true);
  } else if(s.text==="Pool League") {
    for(let i=0;i<3;i++) for(let j=0;j<=i;j++) {
      g.fillStyle=["#a42d24","#26436d","#191a1b","#b67a15","#26534c","#802c3d"][i*(i+1)/2+j];
      const x=50+(j-i/2)*14,y=39+i*12;
      disc(x,y,6.6,true); g.fillStyle="#f1ecda"; disc(x-1,y-.4,2.4,true);
    }
  } else if(s.text==="Bike Safety") {
    disc(30,57,12); disc(70,57,12);
    line("M30 57 L42 41 L61 41 L48 57 Z M48 57 L38 35 M33 35 H43 M70 57 L59 34 L66 32");
  } else if(s.text==="Beach Cleanup") {
    disc(52,47,10,true);
    for(const y of [56,64]) line("M21 "+y+" q7 -5 14 0 t14 0 t14 0 t14 0");
    line("M25 42 q5 -2 8 3 q3 -6 7 -6");
  } else {
    g.fill(new Path2D("M20 46 L50 31 L80 46 Z")); g.fillRect(22,65,56,4);
    for(let i=0;i<5;i++) g.fillRect(27+i*10.5,49,4,14);
  }
  g.restore();
  return true;
}
