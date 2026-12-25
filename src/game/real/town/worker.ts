// Runs beside the page: makes the shapes of the town, or of what grows in it and lies round it, and hands them over. (Two of these run side by side, one for each.)
import { countryShapes } from "../far/shapes";
import { greenShapes } from "../green/shapes";
import type { Tier } from "../materials";
import { memory, townShapes } from "./shapes";

const self2 = self as unknown as { postMessage(m: unknown, t: Transferable[]): void; onmessage: ((e: MessageEvent<{ what: "town" | "around"; tier: Tier }>) => void) | null };
self2.onmessage = ({ data: { what, tier } }) => { const t = what === "town" ? townShapes(tier, true) : { green: greenShapes(tier), far: countryShapes(tier, true) }; self2.postMessage(t, memory(t)); };
