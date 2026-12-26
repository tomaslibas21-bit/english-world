// The town's plan in the realistic look: the same buildings, streets and doors as the game's own (world/layout.ts and the
// Spanish edition's theme.ts), written down once with the names on their signs. x = east, z = south, metres.
import "../maple/s4-planting";
import "../maple/s5-sites";
import "../maple/s2-sites";
import "../maple/s3-planting";
import "../maple/s6-sites";
export type Face = "n" | "s" | "e" | "w";
export interface Lot { id: string; x: number; z: number; w: number; d: number; h: number; face: Face; wall: string; trim: string; awning?: string; name?: string; sub?: string; door: number }
/** `door`: along the front from its left end, seen from the street (m). */
export const LOTS: Lot[] = [
  { id: "hotel", x: -87, z: -30, w: 22, d: 24, h: 17, face: "s", wall: "#a7a5a0", trim: "#f6f1e7", awning: "#233348", name: "Harborview Hotel", door: 11 },
  { id: "visitor", x: -56, z: -22, w: 13, d: 12, h: 6, face: "s", wall: "#304a40", trim: "#f6f1e7", awning: "#304a40", name: "Visitor Center", door: 6.5 },
  { id: "museum", x: -26, z: -31, w: 30, d: 24, h: 11, face: "s", wall: "#984634", trim: "#f6f1e7", name: "Museum of Art", door: 15 },
  { id: "police", x: 58, z: -27, w: 16, d: 16, h: 8, face: "s", wall: "#924539", trim: "#f6f1e7", name: "Police", door: 8 },
  { id: "pharmacy", x: -88, z: 7.5, w: 16, d: 14, h: 7, face: "n", wall: "#f6f1e7", trim: "#233e34", awning: "#304a40", name: "Harbor Pharmacy", door: 8 },
  { id: "cafe", x: -58, z: 7.5, w: 14, d: 14, h: 7, face: "n", wall: "#e5d6bb", trim: "#f6f1e7", awning: "#c76532", name: "Sunny Cup Café", door: 7 },
  { id: "trattoria", x: -41, z: 7.5, w: 16, d: 14, h: 7.5, face: "n", wall: "#903e2b", trim: "#233e34", awning: "#992b23", name: "Lucia's Trattoria", door: 8 },
  { id: "threads", x: -24, z: 7.5, w: 14, d: 14, h: 7, face: "n", wall: "#829080", trim: "#233348", awning: "#233348", name: "Threads", door: 7 },
  { id: "salon", x: -10, z: 7.5, w: 10, d: 14, h: 6.5, face: "n", wall: "#536c7d", trim: "#20292c", awning: "#20292c", name: "Snip & Style", door: 5 },
  { id: "bank", x: 13, z: 7.5, w: 15, d: 14, h: 9, face: "n", wall: "#b7b1a6", trim: "#f6f1e7", name: "Harbor Bank", door: 7.5 },
  { id: "post", x: 30, z: 7.5, w: 15, d: 14, h: 7.5, face: "n", wall: "#944537", trim: "#f6f1e7", awning: "#233348", name: "U.S. Post Office", door: 7.5 },
  { id: "office", x: 52, z: 10, w: 20, d: 18, h: 22, face: "n", wall: "#884435", trim: "#263233", name: "Brightline", door: 10 },
  { id: "rental", x: 84, z: 6.5, w: 16, d: 12, h: 6.5, face: "n", wall: "#284039", trim: "#f6f1e7", awning: "#304a40", name: "Harbor Car Rental", door: 8 },
  { id: "gas", x: 112, z: 17, w: 14, d: 10, h: 5.5, face: "n", wall: "#ede7da", trim: "#f6f1e7", awning: "#993227", name: "Gas & Go", door: 7 },
  { id: "apartments", x: -86, z: 55, w: 22, d: 18, h: 16, face: "n", wall: "#985944", trim: "#f6f1e7", name: "Maple Street Apartments", door: 11 },
  { id: "sophie", x: -54, z: 53, w: 13, d: 11, h: 7, face: "n", wall: "#f6f1e7", trim: "#1c2123", name: "12", door: 6.5 },
  { id: "dan", x: -30, z: 53, w: 13, d: 11, h: 7, face: "n", wall: "#934337", trim: "#f6f1e7", name: "24", door: 6.5 },
  { id: "house3", x: 22, z: 54, w: 12, d: 10, h: 7, face: "n", wall: "#829080", trim: "#f6f1e7", name: "31", door: 6 },
  { id: "station", x: 45, z: 57, w: 34, d: 16, h: 10, face: "n", wall: "#92513f", trim: "#233e34", name: "Union Station", door: 17 },
  { id: "house4", x: 90, z: 54, w: 12, d: 10, h: 7, face: "n", wall: "#985544", trim: "#f6f1e7", name: "72", door: 6 },
  { id: "house5", x: 108, z: 54, w: 11, d: 10, h: 7, face: "n", wall: "#878885", trim: "#f6f1e7", name: "53", door: 5.5 },
  { id: "pier", x: -30, z: -80, w: 18, d: 12, h: 6, face: "s", wall: "#f6dcaa", trim: "#2a6f6b", awning: "#2a9d8f", name: "The Pier", sub: "Seafood", door: 9 },
  { id: "terminal", x: 152, z: -8, w: 36, d: 44, h: 9.6, face: "w", wall: "#97918a", trim: "#f6f1e7", name: "Maple Harbor Airport", door: 22 },
  { id: "market", x: -52, z: -38.5, w: 19, d: 14, h: 6.8, face: "n", wall: "#a8ada5", trim: "#233e34", awning: "#934337", name: "Harbor Market", door: 9.5 },
  { id: "clinic", x: 98, z: 21.5, w: 11, d: 13, h: 6.5, face: "s", wall: "#a2bdca", trim: "#f6f1e7", awning: "#2f5849", name: "Harbor Family Clinic", door: 5.5 },
  { id: "gym", x: -15.5, z: 56, w: 13, d: 14, h: 7, face: "n", wall: "#894938", trim: "#20292c", awning: "#e76f51", name: "Harbor Fitness", door: 9.5 },
  { id: "sproutly", x: 147, z: -55, w: 20, d: 14, h: 7.5, face: "w", wall: "#944537", trim: "#252d2d", name: "Sproutly", door: 7 },
  { id: "pool-hall", x: -14, z: 23, w: 11, d: 11, h: 5.25, face: "s", wall: "#738585", trim: "#233e34", awning: "#873f3b", name: "The Corner Pocket", sub: "Billiards", door: 7 },
];
export const lot = (id: string) => LOTS.find((l) => l.id === id)!;
/** The closed bodies of the houses, a good deal smaller than they are (nobody looks through one from any side): least x, y, z, most x, y, z. */
// Gas & Go has an enclosed store inside its lot. Its open canopy is north of the lot.
export const bodies = (): number[] => LOTS.filter((l) => !/^(pier|market)$/.test(l.id)).flatMap((l) => {
  const solid = /^(rental|gas|clinic|sproutly|gym|dan|sophie|house3|house5)$/.test(l.id);
  const m = solid ? .66 : l.id === "apartments" ? 5 : /^(hotel|museum|station|terminal|police|house4)$/.test(l.id) ? 3.5 : 1.6;
  // Keep the full depth of every glazed lobby and the open returns bay
  // outside the opaque volume. Sproutly has a lower eave below its gable.
  const front = /^(rental|gas|clinic|sproutly)$/.test(l.id) ? 2.85 : m;
  return [l.x - l.w / 2 + (l.face==="w"?front:m), 0, l.z - l.d / 2 + (l.face==="n"?front:m),
    l.x + l.w / 2 - m, l.id==="sproutly"?4.65:l.h - (solid ? .55 : 1.2), l.z + l.d / 2 - (l.face==="s"?front:m)];
});
/** The streets: their middle lines and widths. */
export const EW: [number, number, number, number][] = [[-55, 9, -94, 126], [-8, 10, -112, 132], [38, 9, -112, 182], [76, 8, -104, 126]]; // z, width, x from, x to
export const NS: [number, number, number, number][] = [[-70, 8, -50.5, 72], [0, 9, -50.5, 98], [70, 8, -50.5, 72]]; // x, width, z from, z to
/** Laid with paving bricks instead of asphalt (x0, z0, x1, z1). */
export const ADOQUIN: [number, number, number, number][] = [[-74, -13, 74, -3], [-4.5, -59.5, 74, -50.5], [-4.5, -50.5, 4.5, -13], [66, -50.5, 74, -13]];
/** The streets that curve out of town: two in the north-east, one in the north-west (middle lines). */
export const BENDS: { w: number; p: [number, number][] }[] = [
  { w: 10, p: [[101, -8], [103, -8.35], [105, -9.33], [107, -10.86], [109, -12.84], [111, -15.19], [113, -17.81], [115, -20.61], [117, -23.5], [119, -26.39], [121, -29.19], [123, -31.81], [125, -34.16], [127, -36.14], [129, -37.67], [131, -38.65], [133, -39], [182, -39]] },
  { w: 9, p: [[115, -55], [117.5, -55.54], [120, -56.95], [122.5, -58.96], [125, -61.25], [127.5, -63.54], [130, -65.55], [132.5, -66.96], [135, -67.5], [182, -67.5]] },
  // (Harbor Road's west end: round the hotel's corner and out between Slate Cove and the garden, as the game drives it: world/roadExit.ts, two arcs of 7 m)
  { w: 9, p: [[-94, -55], [-95.11, -54.91], [-96.19, -54.65], [-97.21, -54.22], [-98.15, -53.64], [-98.99, -52.91], [-99.7, -52.06], [-100.27, -51.1], [-100.69, -50.07], [-100.93, -48.99], [-101.21, -47], [-101.5, -45], [-101.79, -43], [-102.07, -41.01], [-102.31, -39.93], [-102.73, -38.9], [-103.3, -37.94], [-104.01, -37.09], [-104.85, -36.36], [-105.79, -35.78], [-106.81, -35.35], [-107.89, -35.09], [-109, -35], [-112, -35]] },
];
/** Street lamps (x, z), where the game has them (moved a little where a house, a balcony or the station's roof stands; along calle Hidalgo they hang on the wooden poles, props.ts). */
export const LAMPS: [number, number][] = [[-92,-62.1],[-92,-47.9],[-44,-62.1],[-43.08,-47.9],[-20,-62.1],[-20,-47.9],[28,-62.1],[28,-47.9],[52,-62.1],[52,-47.9],[100,-62.1],[100,-47.9],[124,-67.3],[124,-47.9],[-92,-15.6],[-44,-15.6],[-20,-15.6],[28,-15.6],[52,-15.6],[100,-15.6],[100,-0.4],[124,-15.6],[125.95,.13],[-92,30.9],[-92,43.1],[-44,30.9],[-44,45.1],[-20,30.9],[28,30.9],[28,45.1],[52,30.9],[47.4,45.1],[124,30.9],[124,45.1],[-92,69.4],[-92,82.6],[-44,69.4],[-44,82.6],[-20,69.4],[-20,82.6],[28,69.4],[28,82.6],[52,69.4],[52,82.6],[100,69.4],[100,82.6],[124,69.4],[124,82.6],[-76.6,-43],[-63.4,-43],[-74.7,-19],[-63.4,-19],[-76.6,5],[-63.4,18.5],[-76.6,67.5],[-63.4,53],[-7.1,-43],[7.1,-43],[-7.1,-19],[7.1,-19],[7.1,18.5],[-7.1,53],[7.1,53],[63.4,-43],[76.6,-43],[65.39,-17.09],[76.6,-19],[63.4,5],[74.8,5],[63.4,53],[76.6,53]];
/** Openings in the malecón's wall, each with a few steps down to the sand (x from, x to). */
export const STEPS: [number, number][] = [[-97.2, -94.8], [-73.2, -70.8], [-49.2, -46.8], [-32.6, -27.4], [-13.2, -10.8], [10.8, 13.2], [34.8, 37.2], [58.8, 61.2], [82.8, 85.2], [106.8, 109.2]];
export const WALL_Z = -66.3;
/** The floor of the surf school's hut (maple/s2-surf.ts): level with the walk behind it, a step above the sand. */
export const SURF_FLOOR = { x0: -102.32, z0: -67.36, x1: -97.28, z1: -64.08, y: 0.165 };
/** Parked cars: model, x, z, the way they point (0 = east, a quarter = north), colour. */
export const PARKED: [string, number, number, number, string][] = [["hatchback", -80, -4.09, 0, "#2f62b8"], ["van", -88, -11.8, Math.PI, "#e6e2d6"], ["pickup", 89, -11.8, Math.PI, "#b8372a"], ["hatchback", -42, 41.46, 0, "#7f9a4a"], ["suv", 30, 34.6, Math.PI, "#a5355c"], ["pickup", -67.2, 20, -Math.PI / 2, "#e9e2cf"], ["van", 3.25, 60, Math.PI / 2, "#1f8f8a"], ["hatchback", 88, 41.46, 0, "#d98a1f"],
  ["sedan", 78.5, 20, -Math.PI / 2, "#eee8da"], ["suv", 82, 20, -Math.PI / 2, "#2f8f94"], ["van", 86, 20, -Math.PI / 2, "#d8653a"], ["pickup", 90, 20, -Math.PI / 2, "#4a4f5e"], ["sedan", 113.6, 4.4, Math.PI / 2, "#5b8fc4"], ["police", 54.15, -17.6, Math.PI, "#12171c"], ["ambulance", 102.5, 34.59, Math.PI, "#f2f1ec"], ["van", -38, -45.6, 0, "#1f7f76"], ["pickup", -54, 73.2, Math.PI, "#5f8f3a"], ["sedan", 99.25, 50.9, Math.PI / 2, "#8a1f2a"],
  ["sedan", 34, -58.52, Math.PI, "#c9c4b8"], ["hatchback", 52, -58.52, Math.PI, "#b5442f"], ["suv", -56, -51.48, 0, "#efece2"], ["hatchback", -16, -58.52, Math.PI, "#3d6f63"], ["pickup", 84, -58.52, Math.PI, "#c2a45a"], ["sedan", 46, 34.6, Math.PI, "#3f4a5a"]];
