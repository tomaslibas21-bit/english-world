import { create } from "zustand";
import type { CatchSide, FilmRect, HandoffId } from "./program";

export type SandwichTarget = { id: HandoffId; x: number; y: number; catch?: {
  side: CatchSide; aim: number; ready: boolean; travel: number;
} };
export const cinemaOpening = { title: true, paused: false, playAlong: false, target: null, rect: null, fade: 0 };

export const useCinema = create<{
  title: boolean;
  paused: boolean;
  playAlong: boolean;
  target: SandwichTarget | null;
  rect: FilmRect | null;
  fade: number;
}>(() => cinemaOpening);
