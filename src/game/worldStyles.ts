import type { WorldStyle } from "../state/store";

/** The trial world styles (toon, storybook, realistic; see style.ts) can be chosen: in `npm run dev`, or in a
 *  build made with VITE_WORLD_STYLES=1. Published builds show only "blocks" (owner's decision, 28 Sep 2026:
 *  keep them for later). No three.js here, so the settings panel can import it. */
export const STYLES_ENABLED = !!import.meta.env?.DEV || import.meta.env?.VITE_WORLD_STYLES === "1";

// A style in the address wins for this visit. The title, the game and Settings must agree.
const STYLES: WorldStyle[] = ["blocks", "toon", "storybook", "realistic", "cinematic"];
export function selectedStyle(saved: WorldStyle): WorldStyle {
  if (!STYLES_ENABLED) return "blocks";
  const q = typeof location !== "undefined" ? new URLSearchParams(location.search).get("style") as WorldStyle | null : null;
  if (q && STYLES.includes(q)) return q;
  return STYLES.includes(saved) ? saved : "blocks";
}
/** The "cinematic" style on a computer smooths its picture by itself (real/shaders/steady.ts): its canvas is made without the card's own smoothing, which would cost a tenth of each picture for nothing. */
export const smoothsItself = (saved: WorldStyle) => selectedStyle(saved) === "cinematic" && !matchMedia("(pointer: coarse)").matches;
