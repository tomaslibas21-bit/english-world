// The shapes of everything that grows in the town, made without a page (town/worker.ts): plants.ts goes through all its kinds as it does for the page, only that here
// all ground is free. Where a kind turns out to be needed that isn't here, the page makes it itself (herd.ts).
import type { Tier } from "../materials";
import { planting } from "../plants";
import { SMALLER, twigs, type Twigs } from "./leaves";
import { grown, type Grown } from "./sorts";

export interface Green { twigs: Twigs; kinds: Record<string, Grown> }
export function greenShapes(tier: Tier): Green {
  const kinds: Green["kinds"] = {}; for (const [name, o] of planting(tier, { on: () => true, out: () => false, all: true }).kinds) kinds[name] = grown(o); return { twigs: twigs(tier === "pc" ? {} : SMALLER), kinds };
}
