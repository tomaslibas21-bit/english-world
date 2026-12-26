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
export type BedSite = [x:number,z:number,flower:Flower,scale:number,container?:"tub"|"urn"|"millTub"|"vase"|"bed",yaw?:number,base?:number];
const apron=.147; // House brick is 5 mm below the public pavement.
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
  [-79.54,1.58,"aster",.88,"tub",undefined,apron],[-79.56,2.22,"mum",.82,"tub",undefined,apron],[-79.993,12.734,"vine",1,"bed",Math.PI/2],
  [-5.59,-.14,"hydrangea",1.17,"tub"],[-6.52,-.09,"aster",.91,"tub"],[-5.34,-1.05,"rust",.83,"tub"],
  [-48.36,-.22,"mum",.91,"tub"],[-33.83,-.23,"hydrangea",.9,"tub"],
  [-16.992,5.1,"vine",1.17,"bed",Math.PI/2],
];
for (const [x,d] of [[-24,1.9],[-10,1.7],[-88,2]]) {
  beds.push([x-d,-.35,"rust",.91,"tub"],[x+d,-.35,"mum",.87,"tub"]);
}

// Keep the low pair either side of the lobby in matching painted urns.
beds.push([-97.31,-17.28,"hydrangea",1.08,"tub",undefined,apron],[-89.2,-17.28,"aster",1.12,"urn",undefined,apron],
  [-84.8,-17.28,"mum",1.07,"urn",undefined,apron],[-76.68,-17.28,"rust",1.13,"tub"]);
for(const [i,x] of [-39.61,-33.95,-30.33,-21.67,-18.05,-12.39].entries())
  beds.push([x,-18.27,(["rust","aster","mum","mum","aster","rust"] as const)[i],1.14,"tub"]);
// Leave the path off the east end of the Visitor Center porch clear.
beds.push([-54.54,-13.36,"hydrangea",.78,"tub"],[-50.38,-13.22,"aster",.84,"tub"]);
beds.push([22.02,.92,"hydrangea",1.49,"tub"],[21.25,1.36,"fern",.75,"tub"],
  [5.66,-.08,"hydrangea",1.09,"tub"],[6.28,-.67,"rust",.86,"tub"]);
beds.push([-64.35,15.018,"hydrangea",1.17,"tub"],[-63.32,15.021,"aster",.91,"tub"]);

// Keep the narrow paved strips round the lots and all service entries open.
// The back garden of the inn and the low border facing the pool.
beds.push([-90.63,-43.54,"fern",.83],[-89.54,-43.41,"hydrangea",1.31],[-88.68,-43.75,"aster",.86],
  [-87.74,-43.51,"hydrangea",1.08],[-86.31,-43.81,"fern",.97],[-85.65,-43.39,"rust",.86],
  [-85.04,-43.62,"aster",.74],[-84.17,-43.47,"hydrangea",1.32],[-83.36,-43.94,"fern",.82],
  [-99.48,-20.71,"hydrangea",1.12],[-99.76,-21.58,"fern",1.01],[-99.43,-22.3,"rust",1.04]);
// Museum. Keep the low beds under the prints and turn the ends round onto Main Street.
beds.push([-42.64,-17.35,"hydrangea",.95],[-42.32,-16.58,"rust",.87],[-43.28,-16.76,"fern",.97],
  [-9.57,-16.75,"aster",.85],[-8.96,-17.08,"fern",1.02],
  [-9.59,-24.39,"hydrangea",1.11],[-9.24,-25.34,"fern",.79],[-9.46,-26.18,"aster",.92],
  [-9.52,-30.39,"hydrangea",1.24],[-9.51,-32.25,"rust",.86],
  [-31.73,-44.46,"aster",.81],[-29.58,-44.37,"fern",.83],[-22.1,-44.52,"fern",.94],
  [-20.65,-44.56,"mum",.91],[-19.56,-44.38,"fern",.94]);
// Kitchen gardens and bank return. Trained vines climb the piers between lights.
beds.push([-92.48,14.517,"vine",1,"bed",0],[-93.28,15.98,"hydrangea",1.26],[-92.35,16.22,"fern",.95],
  [-91.49,15.92,"rust",1.06],[-85.31,15.91,"fern",1.02],[-84.66,16.13,"aster",.88],
  [-60.87,16.07,"hydrangea",1.14],[-60.06,15.95,"mum",.92],[-59.19,16.31,"fern",.87],
  [-55.73,15.87,"rust",1.01],[-54.9,16.11,"fern",.74],[-40.13,14.52,"vine",1.07,"bed",0],
  [-41.25,16.1,"aster",.83],[-40.29,16.27,"fern",.77],[-39.49,15.91,"hydrangea",1.07],
  [-38.4,16.02,"hydrangea",1.25],[-37.7,16.44,"fern",.86],[-27.12,15.87,"aster",.95],
  [-26.39,16.28,"rust",.83],[-25.65,15.95,"fern",1.14],[-23.62,14.52,"vine",.91,"bed",0],
  [15.47,14.52,"vine",1.04,"bed",0],[13.93,15.97,"fern",1.1],[14.79,16.03,"hydrangea",1.32],
  [15.95,15.91,"hydrangea",1.11],[16.64,16.38,"rust",.94],[17.31,16.13,"aster",.95],
  [18.06,15.93,"fern",.87]);
