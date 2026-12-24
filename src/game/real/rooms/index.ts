// All rooms of the realistic look, by the game's names. A room that isn't here yet is drawn in the game's own old look.
import peeks from "./peeks.json";
import type { RoomSpec } from "./set";

export const ROOMS: Record<string, () => Promise<RoomSpec>> = {
  zoo: () => import("./zoo").then((m) => m.zoo),
  zoo3: () => import("./zoo3").then((m) => m.zoo3),
  zoo2: () => import("./zoo2").then((m) => m.zoo2),
  "sunny-cup": () => import("./cafe").then((m) => m.cafe),
  trattoria: () => import("./trattoria").then((m) => m.trattoria),
  market: () => import("./market").then((m) => m.market),
  "pool-hall": () => import("./billiards").then((m) => m.billiards),
  sproutly: () => import("./sproutly").then((m) => m.sproutly),
  airport: () => import("./airport").then((m) => m.airport),
  station: () => import("./station").then((m) => m.station),
  museum: () => import("./museum").then((m) => m.museum),
  "the-pier": () => import("./pier").then((m) => m.pier),
  // living and working
  hotel: () => import("./hotel").then((m) => m.hotel),
  office: () => import("./linea").then((m) => m.office),
  apartments: () => import("./palmas").then((m) => m.apartments),
  "dans-house": () => import("./casa").then((m) => m.house),
  gym: () => import("./gimnasio").then((m) => m.gym),
  // services
  bank: () => import("./bank").then((m) => m.bank),
  // shops
  threads: () => import("./threads").then((m) => m.threads),
  salon: () => import("./salon").then((m) => m.salon),
  pharmacy: () => import("./pharmacy").then((m) => m.pharmacy),
  "gas-station": () => import("./tienda").then((m) => m.tienda),
  "post-office": () => import("./post").then((m) => m.post),
  "car-rental": () => import("./rental").then((m) => m.rental),
  clinic: () => import("./clinic").then((m) => m.clinic),
  police: () => import("./police").then((m) => m.police),
  "visitor-center": () => import("./visitor").then((m) => m.visitor),
  library: () => import("./biblioteca").then((m) => m.library),
  "town-hall": () => import("./townhall").then((m) => m.townhall),
};
export const hasRoom = (id: string) => id in ROOMS;
/** The rooms one sees from the street through their windows, and how high they are: written by tools/real/lights.mjs once a room has its last light. */
export const PEEKS: Record<string, number> = peeks;
