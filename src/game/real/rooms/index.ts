// All rooms of the realistic look, by the game's names. A room that isn't here yet is drawn in the game's own old look.
import type { RoomSpec } from "./set";

export const ROOMS: Record<string, () => Promise<RoomSpec>> = {
  "sunny-cup": () => import("./cafe").then((m) => m.cafe),
};
export const hasRoom = (id: string) => id in ROOMS;
/** The rooms one sees from the street through their windows (picture: `node tools/real/peek.mjs ID`, once the room has its last light), and how high they are. */
export const PEEKS: Record<string, number> = {
  // "sunny-cup": 4.6 (follows with its light)
};
