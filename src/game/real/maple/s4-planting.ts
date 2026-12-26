// The same sites are read on the page, in the plant worker and by the walk map.
import { beds, trees, treeAt, type TreeSite } from "./planting";

const sites:TreeSite[]=[
  [29.3,43.5,"maple",1.01,"turning"],[60.7,43.5,"maple",.93,"autumn"],
  [-39.7,44.8,"maple",1.11,"turning"],[-8.4,46.6,"maple",.85,"turning"],
  [16.1,44.9,"maple",.91,"turning"],[-94.9,44.9,"birch",.82,"turning"],
  [92.8,45,"oak",.91,"turning"],[114.6,45,"maple",1,"green"],
  [-101.5,56,"maple",1,"green"],[-100,70,"pine",1,"green"],
  [-60.5,69.1,"maple",.96,"turning"],[-40,66,"oak",1.08,"green"],
  [-16,70,"birch",.98,"turning"],[11,68,"oak",1.15,"turning"],
  [78,57,"maple",.9,"turning"],[78,68,"pine",1.16,"green"],
  [100,68,"oak",1,"green"],[120,58,"maple",1.15,"turning"],
  [-42.03,48.48,"maple",.864,"turning"],[-63.1,51.8,"maple",.85,"autumn"],[-38.8,58.8,"birch",.82,"turning"],
  [-20.6,66.1,"birch",.76,"green"],[11.5,64,"maple",.9,"autumn"],
];
for(const t of sites) if(!treeAt(t[0],t[1])) trees.push(t);

beds.push(
  [-75.53,45.46,"hydrangea",1.08,"tub"],[-88.26,45.51,"mum",1.17,"tub"],
  [-74.995,50.43,"vine",1.05,"bed",Math.PI/2],
  [-46.29,49.05,"hydrangea",1.09],[-46.35,50.2,"fern",.81],[-46.19,53.42,"hydrangea",1.28],
  [-46.17,54.46,"hydrangea",1.07],[-46.36,56.9,"fern",1.22],[-46.23,57.66,"hydrangea",.95],
  [-42.04,46.896,"hydrangea",1.04],[-40.84,47.08,"rust",.95],[-37.6,47.19,"hydrangea",1.31],
  [-52.69,47.03,"mum",.92,"tub"],[-56.22,46.01,"rust",.87,"tub"],
  [-61.38,64.77,"hydrangea",1.17],[-61.52,66.06,"fern",1.2],[-61.48,67.48,"hydrangea",1.16],
  [-60.13,47.49,"vine",1.23,"bed",Math.PI],[-31.53,46.9,"mum",1.06,"tub"],
  [26.14,48.42,"rust",.9,"tub"],[16.91,48.5,"mum",.9,"tub"],
  [58.1,48.46,"aster",1.09,"tub"],[31.9,48.45,"rust",.94,"tub"],
  [94.52,48.39,"mum",1.07,"tub"],[85.42,48.45,"aster",1,"tub"],
  [109.31,48.46,"mum",.83,"tub"],[-20.01,48.31,"aster",1.09,"millTub"]
);
