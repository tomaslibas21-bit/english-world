// West of the town in the live Maple Harbor: Slate Cove (world/slateCovePlan.ts), behind the gap in the town's edge at x -112. Its floors and walls are the game's own (feet.ts
// goes by them from x -109.5 on). In the other town of this look the cenote and the ruins lie here: tools/real/lay.mjs leaves those files out, and these stand in their place.
import { SLATE_COVE, inSlateCove } from "../../world/slateCovePlan";
export type P2 = [number, number];
export const WEST = { x0: SLATE_COVE.minX, x1: SLATE_COVE.maxX, z0: SLATE_COVE.minZ, z1: SLATE_COVE.maxZ };
/** (cinematic.ts asks for the cenote's middle: there is none) */
export const CEN = { x: 1e5, z: 1e5, R: 0, y: 0 };
export const isWest = (x: number, z: number) => x < WEST.x1 && inSlateCove(x, z);
/** How high the ground lies there, beside the town's meadow (0.1) and the promenade. */
export const base = (_x: number, _z: number) => 0.1;
/** Between the two ways into the caves: from how near those are fetched (cinematic.ts). */
export const MOUTHS = { x: -128, z: -64 };
