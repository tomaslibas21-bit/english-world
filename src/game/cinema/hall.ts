import type { WebGLRenderer } from "three";
import type { FilmRect, filmRect } from "./program";

/** What is round the picture, if somebody else draws it (real/games/cinema.ts): the hall with its curtain. */
export interface HallFrame {
  renderer: WebGLRenderer; width: number; height: number; rect: FilmRect;
  /** the film's second, and whether nothing is to move by itself */
  time: number; still: boolean;
  /** Draws the film's picture into `rect` as always. `alone`: nothing else is cleared. */
  film(rect: FilmRect, alone: boolean): void;
}
export const HALL: { draw: ((f: HallFrame) => void) | null; /** where the picture lies, if the hall wants room round it */ rect?: typeof filmRect | null } = { draw: null };
