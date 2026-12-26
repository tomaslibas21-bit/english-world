// The same grade and price on the roadside and on the pump. A meter
// remembers the previous sale even with the handle back in its cradle.
import type { Sign } from "@/game/real/town/parts";

export const grades=[["Regular","3.49"],["Plus","3.89"],["Premium","4.19"],["Diesel","3.89"]];

export function fuelSign(g:CanvasRenderingContext2D,s:Sign,w:number,h:number) {
  if(!s.sub) return false;
  const meter=s.sub.endsWith("/gal") && s.text.startsWith("$");
  if(!meter && !grades.some(([grade,price])=>s.text===grade && s.sub===price)) return false;
  const line=(t:string,x:number,y:number,width:number,size:number,color:string)=>{
    g.font=`bold ${size*h}px Arial, sans-serif`;
    g.fillStyle=color;
    g.fillText(t,x*w,y*h,width*w);
  };
  g.textAlign="center"; g.textBaseline="middle";
  g.fillStyle=s.bg; g.fillRect(0,0,w,h);
  if(!meter) {
    g.fillStyle=s.edge; g.fillRect(.635*w,0,.365*w,h);
    line(s.text,.316,.535,.57,.62,s.fg);
    line(s.sub,.818,.535,.32,.685,"#ffc860");
    return true;
  }
  g.fillStyle=s.edge; g.fillRect(.018*w,.041*h,.964*w,.515*h);
  const gallons=(parseFloat(s.text.slice(1))/parseFloat(s.sub.slice(1))).toFixed(3);
  line(s.text,.248,.313,.425,.397,"#e3f7cf");
  line(gallons+" gal",.724,.313,.457,.334,"#e3f7cf");
  g.fillStyle=s.fg; g.fillRect(.506*w,.598*h,.007*w,.343*h);
  line(s.sub,.259,.798,.465,.277,s.fg);
  line("Pay inside",.759,.698,.421,.213,s.fg);
  line("or insert card",.759,.885,.421,.171,s.fg);
  return true;
}
