// Planting plan in town metres. An entry on a tree site changes what grows there,
// leaving the pit, the walking map and the camera's clearance where they were.
import { PALMS, TREES } from "@/game/real/green/where";
export type Season = "green"|"turning"|"autumn";
export type Species = "maple"|"oak"|"birch"|"pine";
export type TreeSite = [x:number,z:number,kind:Species,size:number,mood:Season];
export const trees: TreeSite[] = [
  [-78,-2.3,"maple",1.01,"turning"],[-50,-2.3,"maple",1,"turning"],
  [-32,-2.3,"oak",.92,"green"],[-16,-2.3,"maple",.95,"autumn"],[21.5,-2.3,"maple",.98,"turning"],
  [-100,-13.8,"oak",1.18,"autumn"],[-45,-13.8,"maple",1.06,"turning"],
  [-10.5,-13.8,"maple",1.13,"autumn"],[-39.2,-13.6,"oak",.93,"turning"],
  [-103.2,5.4,"maple",1.12,"autumn"],[-106.8,11.2,"pine",1.23,"green"],[-101.6,16.4,"birch",.98,"turning"],
];
// Trees down a sight line, for instance through the gap between the hotel and the visitor center.
for(const [x,z] of [...PALMS,...TREES]) if (x<46 && z<34 && z>=-66 || x===-66 && z< -66) {
  if(trees.some(t=>t[0]===x && t[1]===z)) continue;
  const j=Math.abs(Math.round(x*13+z*19));
  const species: Species = x< -100 || z>20 && j%5===1 ? "pine" : j%6===1?"birch":j%3===0?"oak":"maple";
  trees.push([x,z,species,.86+.06*(j%5),species==="pine"||j%5===3?"green":j%4===0?"autumn":"turning"]);
}
export const treeAt = (x:number,z:number)=>trees.find(t=>t[0]===x && t[1]===z);

export type Flower = "hydrangea"|"mum"|"rust"|"aster"|"fern"|"vine";
export type BedSite = [x:number,z:number,flower:Flower,scale:number,container?:"tub"|"vase"|"bed",yaw?:number];
export const beds: BedSite[] = [
  [-51.33,-.055,"hydrangea",.9,"tub"],[-52.17,-.036,"mum",.85,"tub"],[-52.76,.01,"rust",.74,"tub"],
  [-63.89,-.06,"hydrangea",.91,"tub"],[-62.97,-.11,"aster",.84,"tub"],
  [-54.6,-1.35,"mum",.49,"vase"],[-61.4,-1.35,"mum",.49,"vase"],
  [-44,-1.35,"aster",.45,"vase"],[-38,-1.35,"rust",.44,"vase"],
  [-65.47,6.43,"mum",1.01,"tub"],[-65.49,11.68,"rust",1.01,"tub"],
  [-78.49,6.17,"hydrangea",1.24],[-78.06,5.47,"fern",.75],[-78.77,7.23,"fern",.94],
  [-78.58,8.12,"hydrangea",1.14],[-78.41,9.3,"rust",1.29],[-78.51,9.97,"aster",1.12],
  [-97.73,2.4,"hydrangea",1.09],[-97.87,3.54,"fern",1.07],[-98.21,4.42,"aster",1.24],
  [-80.75,-.19,"hydrangea",1.04,"tub"],[-81.79,-.08,"mum",.96,"tub"],
  [-79.54,1.58,"aster",.88,"tub"],[-79.56,2.22,"mum",.82,"tub"],[-79.993,12.734,"vine",1,"bed",Math.PI/2],
  [-5.59,-.14,"hydrangea",1.17,"tub"],[-6.52,-.09,"aster",.91,"tub"],[-5.34,-1.05,"rust",.83,"tub"],
  [-48.36,-.22,"mum",.91,"tub"],[-33.83,-.23,"hydrangea",.9,"tub"],
  [-16.992,5.1,"vine",1.17,"bed",Math.PI/2],
];
for (const [x,d] of [[-24,1.9],[-10,1.7],[-88,2]]) {
  beds.push([x-d,-.35,"rust",.91,"tub"],[x+d,-.35,"mum",.87,"tub"]);
}

for(const x of [-97.31,-89.2,-84.8,-76.68]) beds.push([x,-17.28,"hydrangea",1.14,"tub"]);
for(const x of [-39.61,-33.95,-30.33,-21.67,-18.05,-12.39]) beds.push([x,-18.27,"mum",1.14,"tub"]);
// Leave the path off the east end of the Visitor Center porch clear.
beds.push([-54.54,-13.36,"hydrangea",.78,"tub"],[-50.38,-13.22,"aster",.84,"tub"]);
beds.push([22.02,.92,"hydrangea",1.49,"tub"],[21.25,1.36,"fern",.75,"tub"],
  [5.66,-.08,"hydrangea",1.09,"tub"],[6.28,-.67,"rust",.86,"tub"]);
beds.push([-64.35,15.018,"hydrangea",1.17,"tub"],[-63.32,15.021,"aster",.91,"tub"]);
