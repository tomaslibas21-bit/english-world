// Runs beside the page: makes the shapes of the town, or of what grows in it, and hands them over. (Two of these run side by side, one for each.)
import { greenShapes } from "../green/shapes";
import type { Tier } from "../materials";
import { memory, townShapes } from "./shapes";

const self2 = self as unknown as { postMessage(m: unknown, t: Transferable[]): void; onmessage: ((e: MessageEvent<{ what: "town" | "green"; tier: Tier }>) => void) | null };
self2.onmessage = ({ data: { what, tier } }) => { const t = what === "town" ? townShapes(tier, true) : greenShapes(tier); self2.postMessage(t, memory(t)); };
