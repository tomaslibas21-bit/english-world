// The same coastal prints as on the museum wall, cropped above the captions.
// The leaflet supplies its own title. Nothing to fetch before drawing the sheet.
import type { Draw } from "@/game/real/rooms/set";
import type { Photo } from "@/game/real/rooms/photos-shared";
import { coastalPrint } from "../maple/s7-prints";

export type { Photo };
const prints = ["First Light", "Home Tide", "Working Water"];

export function photo(i: Photo): Draw {
  const text = prints[i % prints.length];
  return (g, w, h) => {
    g.save();
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    const width = h * (text === "Working Water" ? 1.65 : 1);
    g.translate((w - width) / 2, 0);
    coastalPrint(g, { text }, width, h * 108 / 81);
    g.restore();
  };
}
