// All rooms of the realistic look, by the game's names. A room that isn't here yet is drawn in the game's own old look.
import type { RoomSpec } from "./set";

export const ROOMS: Record<string, () => Promise<RoomSpec>> = {
  "sunny-cup": () => import("./cafe").then((m) => m.cafe),
};
export const hasRoom = (id: string) => id in ROOMS;
