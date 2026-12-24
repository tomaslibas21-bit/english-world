// The workout as a scene that draws it by itself has to know it (the realistic look, src/game/real/games/gym.ts).
import type { Vector3 } from "three";
import type { GyMoveId } from "../../content/gym";
import type { MatContact } from "../soundscape";
import type { GymPhase } from "./round";

/** `beat` counts the exercises done; `player` and `trainer`: what each of them does (null: nothing). */
export interface GymScene {
  phase: GymPhase; beat: number; player: GyMoveId | null; trainer: GyMoveId;
  at: Record<"player" | "trainer", { x: number; z: number; heading: number }>;
}
/** Set while such a scene draws: it says itself when a foot or palm meets the mat (`hit`), for it shows the exercises at a pace of its own. */
export const GYM_DRAWN: { on: boolean; hit?: (contact: MatContact, at: Vector3) => void } = { on: false };
