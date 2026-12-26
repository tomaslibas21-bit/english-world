// The live game's caves behind Slate Cove (cave/plan.ts, world/slateCave.ts) as the look's drawing asks for them. The rooms, ways, trees and pools are the very ones this drawing was made for in
// the other town of the look, so its rock and its baked light fit; who lives here, what is carved and what the stone is like is Slate Cove's own.
export { BRIDGE, FALLS, ISLAND, PATH as SACBE, POOLS, TREES, floorY, inside, roofY, walkable } from "../../cave/plan";
export { CHAMBERS, GATES, KEEPERS } from "../../world/slateCave";
export { slateRune } from "../../world/slateRunes";
/** the way over the river that a keeper opens: no wide gate there, its rail stays free */ export const BRIDGE_GATE = "fern";
/** the figures of the look that stand in for the two keepers (grotto-alux.bin) */ export const FIGURE: Record<string, string> = { bram: "kin", fern: "nikte" };
