// Which trees stand where. Their shapes, near and far, are made by green/trees (`prune`).
import type { Place, Sort } from "@/game/real/green/sorts";
import { rng } from "@/game/real/kit";
import { prune } from "../green/trees";
import { trees, type Season, type Species } from "./planting";

const shoreline = (species:Species,z:number) => species==="pine" && z< -59.5;
const groupName = (species:Species,mood:Season,z:number) =>
  species+"-"+mood+(shoreline(species,z)?"-shore":"");

export function deciduous(pc: boolean, add: (name:string,sort: Sort)=>void) {
  const groups=new Map<string,Place[]>();
  for (const [,z,species,,mood] of trees) {
    const name=groupName(species,mood,z);
    if(groups.has(name)) continue;
    const places:Place[]=[]; groups.set(name,places);
    const q:Sort={places,big:true,bark:species==="birch"?"smooth":"ridged",reach:pc?[22,57]:[10,27],lods:[]};
    prune(q,name,pc); add(name,q);
  }
  for(const [x,z,species,s,mood] of trees) {
    const r=rng(Math.abs(x*3142+z*613));
    // Keep the side of a crown within the strip between the building and the road.
    const street=z===-2.3 || z===-13.6;
    const shore=shoreline(species,z), spread=shore?1+.119*Math.sin(x):1;
    groups.get(groupName(species,mood,z))!.push({p:[x,z< -66?-.02:.144,z],yaw:(r()-.5)*(shore?4.7:.91),
      s:[s*(.96+.12*r())*spread,s,street?.77:s],tint:[.87+.28*r(),r()*.14-.08],lean:[.05*r()-.025,street?-.014:0]});
  }
}
