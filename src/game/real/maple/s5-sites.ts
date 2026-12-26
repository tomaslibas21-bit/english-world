// The town plan loads the planting lists before the walk map and the plant worker use them.
import { PALMS, TREES } from "@/game/real/green/where";
import { beds, trees, treeAt, type Species, type TreeSite } from "./planting";

// Keep the gap between the big trees through which one sees the light and the sea.
const park: TreeSite[] = [
  [82.4,-39.4,"oak",1.33,"green"],[83.3,-36.4,"oak",1.09,"turning"],
  [84.9,-25.3,"maple",1.17,"turning"],[88,-22,"oak",1.4,"green"],
  [88.9,-30.8,"maple",1.06,"green"],[89.9,-45,"oak",1.15,"green"],
  [91.4,-44.3,"birch",1.09,"turning"],[91.3,-20.5,"maple",1.12,"autumn"],
  [94,-19.4,"oak",1.06,"green"],[94.2,-32.7,"maple",1.2,"turning"],
  [97.3,-26.1,"oak",1.51,"turning"],[97.3,-36.8,"birch",1.14,"turning"],
  [98,-17.9,"birch",.98,"green"],[102.1,-27.3,"maple",.99,"autumn"],
  [104.5,-23.8,"oak",1.05,"green"],[106.8,-28.6,"maple",1.07,"turning"],
  [119.4,-44.2,"pine",1.27,"green"],[126,-46,"pine",.94,"green"],
  [78,-13.8,"maple",.98,"turning"],[91,-13.8,"oak",.98,"green"],
  [94.5,-2.3,"maple",1.02,"turning"],[62.5,-2.3,"maple",1,"autumn"],
  [107.8,1,"maple",.96,"turning"],[115.9,-15.75,"maple",1,"autumn"],
  [130.2,7.6,"maple",.91,"green"],[132.1,11.2,"maple",.98,"turning"],
  [129.6,13.4,"pine",.83,"green"],[130.6,-22.5,"maple",.97,"turning"],
  [130.6,-27,"oak",.94,"green"],
  [92.1,-61.8,"birch",.82,"turning"],[106.1,-61.8,"pine",.97,"green"],
];
for(const site of park) if(!treeAt(site[0],site[1])) trees.push(site);
for(const [x,z,height] of [...PALMS,...TREES]) {
  if(treeAt(x,z)) continue;
  const j=Math.abs(Math.round(x*37+z*13));
  const f:Species=z< -66 || x>145 || j%8===3 ? "pine" : j%6===1 && height<3 ? "birch" : j%3===0 ? "oak" : "maple";
  const s=z< -66 ? (z===-67.2?.86:.8) : height>3 ? .85+.035*(j%5) : Math.max(.84,Math.min(1.22,height));
  trees.push([x,z,f,s,f==="pine" || j%3===2?"green":j%5===1?"autumn":"turning"]);
}

// The casks sit between pairs of shutters along the hotel's east wall.
beds.push([-75.47,-22.8,"aster",.96,"tub"],[-75.47,-32.4,"hydrangea",1.08,"tub"],
  [-75.47,-37.2,"mum",1.03,"tub"]);

// The damp end of the border has ferns. The sunny end has late asters and mums.
for(const [z,s] of [[-19.56,1.08],[-21.08,1.19],[-23.08,1.27],[-25.51,1.13],
  [-27.04,1.14],[-29.04,1.23],[-34.82,1.25],[-37.51,1.13],[-40.13,1.22],[-43.71,1.12]]) {
  beds.push([78.33+.14*Math.sin(z*1.35),z,"hydrangea",s,undefined,z*4.83],
    [77.83,z-.54,"fern",.81*s,undefined,z*3.86]);
}
for(const z of [-19.8,-22.05,-24.19,-24.51,-26.1,-28.23,-34.22,-36.69,-39.5,-42.5,-44.86])
  beds.push([77.62+.14*Math.cos(z*1.44),z,"aster",.92+.19*Math.sin(z*1.41),undefined,.92+.23*Math.cos(z)]);
for(const z of [-19.13,-21.55,-25.82,-29.65,-35.92,-43.1,-45.42])
  beds.push([77.64,z,"mum",.91+.14*Math.sin(z),undefined,z*4.32]);
