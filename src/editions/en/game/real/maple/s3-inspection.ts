// The return attendant's dry-erase board, on the back wall beside the hose.
import type { Sign } from "@/game/real/town/parts";

export function inspection(g:CanvasRenderingContext2D,s:Sign,w:number,h:number) {
  if(s.text!=="Return check") return false;
  g.scale(w/300,h/150);
  g.fillStyle="#262d2c"; g.fillRect(0,0,300,150);
  g.fillStyle="#b9bbb3"; g.fillRect(2,2,296,145);
  g.fillStyle=s.bg; g.fillRect(5,5,290,139);
  g.fillStyle=s.fg; g.fillRect(5,5,290,38);
  g.fillStyle=s.bg; g.font="bold 29px Arial, sans-serif"; g.textAlign="center";
  g.fillText(s.text,150,34);
  g.lineWidth=3; g.lineJoin=g.lineCap="round";
  const line=(ink:string,...p:number[])=>{
    g.beginPath(); g.strokeStyle=ink;
    for(let i=0;i<p.length;i+=2) g.lineTo(p[i],p[i+1]);
    g.stroke();
  };
  // Side elevation with a scuff marked on the rear quarter.
  const pen="#205786", red="#bc3828", ink="#364749";
  line(ink,17,105,19,88,47,82,70,62,112,62,137,81,151,84,154,105,17,105);
  line(ink,57,82,73,68,109,68,126,82,57,82);
  line(ink,90,68,90,104);
  for(const x of [44,126]) {
    g.beginPath(); g.arc(x,106,12,0,7); g.fillStyle=s.bg; g.fill(); g.stroke();
    g.beginPath(); g.arc(x,106,6,0,7); g.stroke();
  }
  g.strokeStyle=red; g.beginPath(); g.ellipse(142,91,14,11,-.26,0,7); g.stroke();
  line(red,139,92,145,89);
  g.textAlign="left"; g.font="bold 20px Arial, sans-serif";
  for(const [i,t] of ["Mileage","Fuel","Keys"].entries()){
    const y=55+29*i;
    g.fillStyle=ink; g.fillText(t,201,y+16); g.strokeStyle=ink;
    g.strokeRect(173,y,17,17);
    if(i<2) line(pen,175,y+7,182,y+14,196,y-3);
  }
  for(const [x,c] of [[35,pen],[76,red]] as const) {
    g.fillStyle=c; g.fillRect(x,138,39,6);
    g.fillStyle="#ddd7c9"; g.fillRect(x+10,138,25,6);
  }
  return true;
}
