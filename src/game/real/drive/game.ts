// What the driving part needs to know of the game: its rides, its traffic and passers-by, the taxi game; all of it only read.
import type { Ambient } from "../../ambient";
import type { Ride, Rides } from "../../rides/Rides";
import type { createTaxiMode } from "../../taxi/mode";
import type { RoadEntry } from "../../road/entry";

export interface DriveSource { truck?(): import("./truck").TruckPose | null; rides: Rides; ambient: Ambient; taxi: ReturnType<typeof createTaxiMode>; /** the desert road, with Don Rigo's lift at the edge of town (lift.ts) */ road: RoadEntry; /** the game's own clock (s) */ time(): number }
/** A ring on the sand, beside the boards, until the lesson starts. */
export interface DriveSource { surfStart?: import("three").Group }
export type { Ride };
/** a car the learner sits in, gets into or out of just now */
export const ridden = (G: DriveSource): Ride | null => { const r = G.rides.riding; return r?.kind === "car" ? r : null; };
