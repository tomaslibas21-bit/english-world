// Runs beside the page: builds the town (shapes.ts) and hands it over.
import type { Tier } from "../materials";
import { memory, townShapes } from "./shapes";

const self2 = self as unknown as { postMessage(m: unknown, t?: Transferable[]): void; onmessage: ((e: MessageEvent<Tier>) => void) | null };
self2.onmessage = ({ data: tier }) => { const t = townShapes(tier, true); self2.postMessage(t, memory(t)); };
