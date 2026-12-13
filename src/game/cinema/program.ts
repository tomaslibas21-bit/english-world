export const CINEMA_SEAT = { x: 3.25, z: -3, heading: Math.PI / 2, approachX: 4.23 };
export const CINEMA_TITLE = { es: "Una ola, por favor", lt: "Vieną bangą, prašau" };
export const CINEMA_SEAT_PROMPT = { label: "Sentarse a ver la caricatura", lt: "Atsisėsti ir žiūrėti filmuką" };
export const CINEMA_TICKETS = {
  x: -5.55, z: 4.6, reach: 0.65, signZ: 3.92,
  label: "Boletos de cine", lt: "Kino bilietai", situation: "x15-taquilla",
};
export const FILM_SECONDS = 81;
export const FILM_FPS = 24;

// Each entry is [cut, held drawing]. Extra drawings let reduced motion
// tell the whole joke without moving the camera or spinning the viewer.
export const SHOTS = [
  [0, .35], [1, 3], [5.5, 6.35], [7, 7.65], [9, 9.5], [10, 11.6],
  [12.5, 13.18], [13.5, 14.55], [16.5, 17.1], [18.5, 19.35], [20, 21.64],
  [22.5, 22.68], [23.1, 23.54], [24.6, 25.14], [25.5, 26.5], [27.5, 28.5],
  [29.5, 30.52], [31.25, 31.83], [32.5, 32.88], [34.25, 34.92],
  [35.5, 35.77], [36.125, 36.29], [37, 37.75], [38, 38.32], [39.5, 40.64], [41.5, 41.92],
  [42.5, 42.71], [43, 43.125], [43.625, 44.56], [45.5, 46.18], [47, 47.83], [49, 50.88],
  [51.5, 52.56], [53, 53.91], [54.5, 55.35], [55.5, 56.44], [57.75, 58.55],
  [59, 59.65], [60.5, 61.67], [62.5, 63.53], [64, 64.34], [64.75, 66],
  [67.5, 68.61], [69.5, 70.31], [71.25, 72.16], [73, 73.74], [75.5, 76.41],
  [77, 77.32], [78, 78.26], [79, 79.43], [80, 80.67],
] as const;

export function exposure(seconds: number, reduced: boolean) {
  const frame = Math.floor(seconds * FILM_FPS + 1e-9) / FILM_FPS;
  if (!reduced) return frame;
  return SHOTS.findLast(([start]) => frame >= start)?.[1] ?? 0;
}

export function filmRect(w: number, h: number, reading = false) {
  const portrait = w <= 640 && w < h;
  const aspect = portrait ? 4 / 3 : 16 / 9;
  const band = portrait ? 204 : reading ? 124 : 100;
  const width = Math.max(1, Math.floor(Math.min(w, (h - band) * aspect)));
  const height = Math.max(1, Math.round(width / aspect));
  const left = Math.floor((w - width) / 2);
  const bottom = Math.max(band - 10, Math.floor((h - height + (portrait ? 194 : band - 24)) / 2));
  return { aspect, width, height, left, top: h - height - bottom, bottom };
}
export type FilmRect = ReturnType<typeof filmRect>;
