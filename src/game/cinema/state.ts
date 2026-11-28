import { create } from "zustand";
import type { CatchSide, FilmRect, HandoffId } from "./program";

export type SandwichTarget = { id: HandoffId; x: number; y: number; catch?: {
  side: CatchSide; aim: number; ready: boolean; travel: number;
} };
export const cinemaOpening = { title: true, paused: false, playAlong: false, target: null, rect: null, fade: 0 };

// Only cuts that change the controls or the title card need a React render during the film.
export const useCinema = create<{
  title: boolean;
  paused: boolean;
  playAlong: boolean;
  target: SandwichTarget | null;
  rect: FilmRect | null;
  fade: number;
  justWatched: boolean;
}>(() => ({ ...cinemaOpening, justWatched: false }));
