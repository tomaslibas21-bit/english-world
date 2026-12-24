// Where the trunks of the trees and palms stand, for whoever walks (tools/real/walkmap.ts makes the map of the ways) and for
// the camera (view.ts). The trees themselves grow in trees.ts; these are their trunks' measures, by kind.
import { PALMS, TREES } from "../plants";
/** how far a trunk reaches from its middle between knee and head, for a tree of size 1: as in TREE_KINDS (a ceiba: with its fins) */
const WIDE = [0.36, 0.29, 0.43, 0.29, 0.38, 0.85, 0.2, 0.21], PALM = 0.21;
/** x, z, radius, how high it goes before it branches */
export const trunks = (): [number, number, number, number][] => [...PALMS.map(([x, z, h]): [number, number, number, number] => [x, z, PALM, h]), ...TREES.map(([x, z, s, k]): [number, number, number, number] => [x, z, WIDE[k] * s, 3 * s])];
