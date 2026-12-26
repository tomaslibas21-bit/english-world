// The trio's tune, an own one: its notes and its pace. The musicians' hands (band.ts) and their instruments (music.ts) both go by it.
/** Eighths, eight to a bar; 0 rests. Chords change every two bars. */
export const TUNE = [67, 0, 72, 0, 76, 0, 74, 72, 76, 0, 0, 72, 67, 0, 0, 0, 77, 0, 76, 74, 71, 0, 74, 0, 77, 0, 0, 74, 71, 0, 67, 0, 67, 0, 71, 0, 74, 0, 77, 76, 74, 0, 0, 71, 67, 0, 0, 0, 72, 0, 76, 0, 79, 0, 76, 72, 76, 0, 74, 0, 72, 0, 0, 0, 81, 0, 81, 79, 77, 0, 81, 0, 84, 0, 0, 81, 77, 0, 0, 0, 79, 0, 79, 77, 76, 0, 79, 0, 84, 0, 0, 79, 76, 0, 0, 0, 77, 0, 76, 0, 74, 0, 71, 0, 74, 0, 77, 0, 71, 0, 74, 0, 72, 0, 67, 0, 76, 0, 72, 0, 72, 0, 0, 0, 0, 0, 0, 0];
export const CHORDS = [[48, 64, 67, 72], [43, 62, 65, 71], [43, 62, 65, 71], [48, 64, 67, 72], [41, 65, 69, 72], [48, 64, 67, 72], [43, 62, 65, 71], [48, 64, 67, 72]], EIGHTH = 0.272;
export const WHITE = [0, 2, 4, 5, 7, 9, 11];
/** the note two steps below, for the second mallet */
export const third = (m: number) => { let k = m, n = 0; while (n < 2) { k--; if (WHITE.includes(((k % 12) + 12) % 12)) n++; } return k; };
/** How many eighths a note stands alone. */
export const rest = (i: number) => { let r = 1; while (r < 6 && !TUNE[(i + r) % TUNE.length]) r++; return r; };
/** Long notes are rolled: so many strokes to an eighth. */
export const ROLL = 2.6;
