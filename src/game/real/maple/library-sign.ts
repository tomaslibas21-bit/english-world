// The live game's library (content/library.ts: only where its books can be fetched) is number 31 on Oak Avenue, a closed house in the other game of this look. Its name hangs on a board above the
// porch roof, to be read from across the street, and stands on the porch's beam for whoever is close to it. Painted boards only (town/signs.ts): the baked light needn't know of them.
import { LIBRARY_ENABLED } from "../../../content/library";
import { LOCATIONS } from "../../../content/locations";
import type { Sign } from "../town/parts";
import { lot } from "../town/plan";
import { PAINT as P } from "./house";

export function librarySigns(): Sign[] {
  if (!LIBRARY_ENABLED) return [];
  const b = lot("house3"), front = b.z - b.d / 2, paint = { rot: Math.PI, bg: P.navy, fg: P.gilt, font: "serif" as const };
  return [
    { ...paint, edge: P.gilt, text: LOCATIONS.library.name, p: [b.x, 3.88, front - 0.035], w: 5.2, h: 0.46 },
    { ...paint, edge: P.navy, text: "Public Library", p: [b.x, 2.82, front - 1.94], w: 2.1, h: 0.17 },
  ];
}
