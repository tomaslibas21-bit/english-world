// Runs beside the page: makes the shapes of the town, or of what grows in it and lies round it, and hands them over. (Two of these run side by side, one for each.)
import { countryShapes } from "../far/shapes";
import { greenShapes } from "../green/shapes";
import type { Tier } from "../materials";
import { memory, townShapes } from "./shapes";

const self2 = self as unknown as { postMessage(m: unknown, t: Transferable[]): void; onmessage: ((e: MessageEvent<{ what: "town" | "around"; tier: Tier }>) => void) | null };
const progress = () => self2.postMessage("progress", []);
self2.onmessage = ({ data: { what, tier } }) => {
  if (what === "town") {
    const t = townShapes(tier, true, progress); self2.postMessage(t, memory(t));
  } else {
    const green = greenShapes(tier); progress();
    const t = { green, far: countryShapes(tier, true) }; self2.postMessage(t, memory(t));
  }
};
