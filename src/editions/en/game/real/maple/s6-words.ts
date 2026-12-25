// A few shared props still supply the old lettering.
import type { Sign } from "@/game/real/town/parts";

const labels = new Map<string,[string,string?]>([
  ["Mango",["Apples","$2 / lb"]],["Piña",["Pumpkins","$4 each"]],
  ["Papaya",["Squash","$2 / lb"]],["Limón",["Pumpkins","$4 each"]],
  ["Descarga",["Deliveries"]],
  ["Bike hire",["Bike Rentals"]]
]);

// The market has new price cards and a painted sign on its service door.
// Omit the old slips behind them where the same price or name is already in place.
export function townSigns(signs:Sign[]):Sign[] {
  return signs.filter(s=>{
    const label=labels.get(s.text);
    if(!label) return true;
    return !signs.some(t=>t.text===(label[1]??label[0]) &&
      Math.hypot(t.p[0]-s.p[0],t.p[1]-s.p[1],t.p[2]-s.p[2])<.15);
  }).map(townSign);
}

function townSign(s:Sign):Sign {
  // Centre the handbill on the clear trim between the left edge and the window sill.
  if(s.text==="Torneo") return {...s,p:[s.p[0]-.065,s.p[1]-.557,s.p[2]+.031],
    text:"Pool League",sub:"Friday nights",w:.286,h:.367};
  const match=labels.get(s.text);
  return match?{...s,text:match[0],sub:match[1]}:s;
}
