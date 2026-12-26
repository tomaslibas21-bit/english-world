// Cars, walkers and the camera use the original tree wells. Autumn colour and
// the size of the crown must never change the clearance of a street.
import { trunks as original } from "@/game/real/green/trunks-shared";
import { trees } from "../maple/planting";

export function trunks(): [number,number,number,number][] {
  const list=original();
  for(const [x,z,f,s] of trees) if(!list.some(t=>t[0]===x && t[1]===z))
    list.push([x,z,(f==="birch"?.117:f==="oak"?.244:.216)*s,3*s]);
  return list;
}
