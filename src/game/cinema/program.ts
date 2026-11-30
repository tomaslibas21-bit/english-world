export const CINEMA_SEAT = { x: 3.25, z: -3, heading: Math.PI / 2, approachX: 4.23 };
export const CINEMA_TITLE = { es: "Almuerzo al vuelo", lt: "Nuskridę pietūs" };
export const CINEMA_SEAT_PROMPT = { label: "Sentarse a ver la caricatura", lt: "Atsisėsti ir žiūrėti filmuką" };
export const CINEMA_TICKETS = {
  x: -5.55, z: 4.6, reach: 0.65, signZ: 3.92,
  label: "Boletos de cine", lt: "Kino bilietai", situation: "x15-taquilla",
};
export const FILM_SECONDS = 47;
export const FILM_FPS = 24;
const FADE = FILM_SECONDS - 0.3;
export const BEATS = {
  title: 2.25,
  spot: 5,
  theftShot: 6.5,
  takeReady: 8.125,
  theft: 8.5,
  emptyHand: 8.75,
  emptyHandEnd: 8.75 + 0.65,
  crates: 12,
  hurdleLandings: [14.625, 16.875, 19.125],
  turn: 20,
  skid: 24,
  catchShot: 27.5,
  toss: 31.375,
  catchReady: 32.625,
  catch: 33,
  perchShot: 35,
  perch: 39,
  shareShot: 42.5,
  shareReady: 44.125,
  split: 44 + 1 / 6,
  share: 44.5,
  tableau: FADE - 2,
  fade: FADE,
} as const;

export const SHOTS = [
  { start: 0, still: 0 },
  { start: BEATS.title, still: BEATS.spot },
  { start: BEATS.theftShot, still: BEATS.takeReady },
  { start: BEATS.crates, still: BEATS.hurdleLandings[0] - 0.7 },
  { start: BEATS.turn, still: BEATS.skid },
  { start: BEATS.catchShot, still: BEATS.catchReady },
  { start: BEATS.perchShot, still: BEATS.perch },
  { start: BEATS.shareShot, still: BEATS.shareReady },
] as const;

export const HANDOFFS = [
  { id: "take", hold: BEATS.takeReady, action: BEATS.theft, after: BEATS.emptyHand },
  { id: "catch", hold: BEATS.catchReady, action: BEATS.catch, after: BEATS.catch + 0.125 },
  { id: "share", hold: BEATS.shareReady, action: BEATS.split, after: BEATS.share },
] as const;
export type HandoffId = typeof HANDOFFS[number]["id"];
export type CatchSide = -1 | 1;
export const CATCH_TRAVEL = 0.4;
export const CATCH_TOLERANCE = 0.2;
export const REACH_SETTLE = 0.125;
export type HandoffPose = { side: CatchSide | 0; aim: number; weight?: number; acknowledged?: HandoffId };

// The reduced-motion storyboard uses the same cuts, with an additional exposure for each change of ownership.
export function exposure(seconds: number, reduced: boolean, acknowledged?: HandoffId) {
  const frame = Math.floor(seconds * FILM_FPS + 1e-9) / FILM_FPS;
  const shot = Math.max(0, SHOTS.findLastIndex(cut => (reduced ? seconds : frame) >= cut.start));
  if (!reduced) return { shot, time: frame };
  const pickup = HANDOFFS.find(beat => beat.id === acknowledged && beat.id !== "share"
    && seconds > beat.hold && seconds < beat.action);
  if (pickup) return { shot, time: pickup.hold + 1 / FILM_FPS };
  const after = HANDOFFS.find(beat => beat.action > SHOTS[shot].start
    && beat.action < (SHOTS[shot + 1]?.start ?? FILM_SECONDS) && seconds >= beat.action);
  return { shot, time: after?.after ?? SHOTS[shot].still };
}

export function filmRect(w: number, h: number) {
  const aspect = w <= 640 && w < h ? 4 / 3 : 16 / 9;
  const width = Math.max(1, Math.floor(Math.min(w, (h - 100) * aspect)));
  const height = Math.max(1, Math.round(width / aspect));
  const left = Math.floor((w - width) / 2);
  const bottom = Math.floor((h - height + 52) / 2);
  return { aspect, width, height, left, top: h - height - bottom, bottom };
}
export type FilmRect = ReturnType<typeof filmRect>;

export const SCORE_PULSE = 0.24;
type Note = { hz: number; length: number; level: number; delay: number };
const pluck = (pitch: number, length: number, level: number, delay = 0): Note =>
  ({ hz: 440 * 2 ** ((pitch - 69) / 12), length, level, delay });
export const PICKUP = pluck(72, 0.084, 0.065);

export const ACCENTS = [
  { at: BEATS.spot, sample: "cinemaGull", fallback: pluck(80, 0.13, 0.10), notes: [], duck: 0.27 },
  { at: BEATS.theft, notes: [pluck(76, 0.14, 0.16), pluck(86, 0.24, 0.17, 0.095)], duck: 0.36 },
  { at: BEATS.emptyHand, sample: "cinemaLaugh", notes: [], duck: 0.23 },
  ...BEATS.hurdleLandings.map(at => ({
    at, sample: "cinemaLand" as const, notes: [pluck(44, 0.07, 0.17)], duck: 0.18,
  })),
  { at: BEATS.skid, sample: "cinemaSkid", notes: [pluck(61, 0.14, 0.17), pluck(47, 0.24, 0.15, 0.115)], duck: 0.42 },
  { at: BEATS.toss, sample: "cinemaToss", fallback: pluck(74, 0.16, 0.10), notes: [], duck: 0.22 },
  { at: BEATS.catch, notes: [pluck(67, 0.19, 0.15)], duck: 0.26 },
  { at: BEATS.perch, notes: [pluck(72, 0.12, 0.10)], duck: 0.18 },
  { at: BEATS.split, notes: [pluck(76, 1.85, 0.14), pluck(60, 2.48, 0.14, 0.17)], duck: FILM_SECONDS - BEATS.split },
] as const;

// The keeper's low downbeat and the gull's high offbeat trade phrases.
const BARS = [
  [60, 0, 72, 76, 55, 0, 79, 76],
  [60, 72, 0, 69, 55, 67, 0, 71],
  [53, 0, 69, 72, 57, 0, 77, 76],
  [55, 74, 71, 0, 55, 67, 0, 0],
];
export function scoreNote(beat: number, shot: number) {
  const pitch = BARS[Math.floor(beat / 8) % BARS.length][beat % 8];
  if (!pitch || shot === 7 || (shot === 5 && beat % 4 > 0)) return;
  const bass = beat % 4 === 0;
  return pluck(pitch + (shot === 3 ? 5 : 0), bass ? 0.18 : 0.10, bass ? 0.067 : 0.048);
}
