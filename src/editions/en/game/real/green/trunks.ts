import { treeAt, trees } from "../maple/planting";
// Where the trunks of the trees and palms stand, for whoever walks (tools/real/walkmap.ts makes the map of the ways) and for
// the camera (view.ts). The trees themselves grow in trees.ts; these are their trunks' measures, by kind.
import { PALMS, TREES } from "@/game/real/green/where";
/** how far a trunk reaches from its middle between knee and head, for a tree of size 1: as in TREE_KINDS (a ceiba: with its fins) */
const WIDE = [0.36, 0.29, 0.43, 0.29, 0.38, 0.85, 0.2, 0.21], PALM = 0.21;
/** x, z, radius, how high it goes before it branches */
export function trunks(): [number, number, number, number][] {
  const list:[number,number,number,number][]=[];
  for(const [x,z,h] of PALMS) if(!treeAt(x,z)) list.push([x,z,PALM,h]);
  for(const [x,z,s,k] of TREES) if(!treeAt(x,z)) list.push([x,z,WIDE[k]*s,3*s]);
  for(const [x,z,f,s] of trees) list.push([x,z,(f==="birch"?.117:f==="oak"?.244:.216)*s,3*s]);
  return list;
}
