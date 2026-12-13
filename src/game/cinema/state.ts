import { create } from "zustand";
import type { Sentence } from "../../convo/compose";
import type { FilmRect } from "./program";

export const cinemaOpening = { paused: false, rect: null, caption: null, cardTime: 0 };

// Only the cards move in the DOM. During the picture update at subtitle
// changes, including bringing back the last line when the viewer pauses.
export const useCinema = create<{
  paused: boolean;
  rect: FilmRect | null;
  caption: Sentence | null;
  cardTime: number | null;
  justWatched: boolean;
}>(() => ({ ...cinemaOpening, justWatched: false }));
