// The game's own town (its walls, doors, places to stand, cars at the curb) and its passers-by may have been made before the game itself: the realistic look does that while
// somebody still fills in the title page (real/early.ts). Nobody else puts anything in here, and then the game makes its own as ever.
import type { Ambient } from "./ambient";
import type { NavGrid } from "./nav";
import type { TownWalls } from "./townCollisionCache";
import type { Town } from "./world/town";
/** `walls`: read from the town already, where no file has them ready; `ambient`: they still have to be put into the town's walls (`settle`), where the game would have made them. */
export interface MadeTown { town: Town; walls?: TownWalls; people?: { nav: NavGrid; ambient: Ambient } }
/** `take`: hands the town over, whole, if there is one, and its passers-by, if they are begun and of this quality. */
export const townSlot: { take: ((quality: "high" | "low") => MadeTown) | null } = { take: null };
