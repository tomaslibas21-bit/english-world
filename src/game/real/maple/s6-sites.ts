// The maple uses the old tree well between the square and the station.
import { beds, treeAt, trees } from "./planting";

const tree=treeAt(47,-18);
if(tree) { tree[2]="maple"; tree[3]=.92; tree[4]="turning"; }
else trees.push([47,-18,"maple",.92,"turning"]);
beds.push(
  [50.658,-18.192,"hydrangea",1.35],[50.248,-17.714,"hydrangea",.953],
  [65.21,-18.19,"hydrangea",1.11],[59.978,-18.414,"mum",1.04,"tub"],
  [55.615,.41,"rust",1.05,"tub"],[48.532,.391,"mum",1.05,"tub"]
);
