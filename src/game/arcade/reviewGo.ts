// Review builds only: ?go=arcade arrives at Cantina La Buchaca's cabinets. The other links start the activity
// through Game.reviewGo. Course builds never read these links (src/ui/playMode.ts).
import { CINEMA_TICKETS } from "../cinema/program";
import { CENOTE_MODE } from "../cenoteTour/entry";
import { TOWN_GAMES, type Cabinet, type TownGame } from "./cabinets";

export const REVIEW_PLACES = ["cenote", "grotto", "ruins", "karaoke", "cinema"] as const;
export type ReviewPlace = (typeof REVIEW_PLACES)[number];
export type ReviewGo = "arcade" | Cabinet | TownGame | ReviewPlace;

export const REVIEW_GO: readonly ReviewGo[] = [
  "arcade", "road", "billiards", ...new Set(Object.values(TOWN_GAMES).flat()), ...REVIEW_PLACES,
];

export type ReviewStart =
  | { kind: "picker" | "glyph" }
  | { kind: "cabinet"; id: Cabinet }
  | { kind: "mode"; id: Exclude<TownGame, "sea" | "photowalk"> | "karaoke"; option?: string }
  | { kind: "sea"; id: "sea" }
  | { kind: "photo"; id: "photowalk"; option: "visit" }
  | { kind: "cenote"; id: string; situation: string; option: string }
  | { kind: "conversation"; situation: string };

export const REVIEW_START: Readonly<Record<ReviewGo, ReviewStart>> = {
  arcade: { kind: "picker" },
  road: { kind: "cabinet", id: "road" },
  billiards: { kind: "cabinet", id: "billiards" },
  taxi: { kind: "mode", id: "taxi" },
  sea: { kind: "sea", id: "sea" },
  surf: { kind: "mode", id: "surf", option: "beginner" },
  photowalk: { kind: "photo", id: "photowalk", option: "visit" },
  loteria: { kind: "mode", id: "loteria", option: "review" },
  barista: { kind: "mode", id: "barista", option: "review" },
  gym: { kind: "mode", id: "gym" },
  pool: { kind: "mode", id: "pool", option: "review" },
  cenote: { kind: "cenote", id: CENOTE_MODE, situation: "x14-cenote", option: "board" },
  grotto: { kind: "glyph" },
  ruins: { kind: "conversation", situation: "x06-custodio" },
  karaoke: { kind: "mode", id: "karaoke" },
  cinema: { kind: "conversation", situation: CINEMA_TICKETS.situation },
};

/** ?go=… once: taken out of the address (a reload or the back button opens the game as usual), null unless the
 *  build is a review build and the value is one of REVIEW_GO. */
export function takeReviewGo(env: { readonly [key: string]: unknown }, loc?: { href: string },
  hist?: Pick<History, "state" | "replaceState">): ReviewGo | null {
  if (env.VITE_BOOK_REVIEW !== "1") return null;
  try {
    const url = new URL((loc ?? location).href);
    const go = url.searchParams.get("go");
    if (go === null) return null;
    url.searchParams.delete("go");
    const addressHistory = hist ?? history;
    addressHistory.replaceState(addressHistory.state, "", url.pathname + url.search + url.hash);
    return (REVIEW_GO as readonly string[]).includes(go) ? go as ReviewGo : null;
  } catch { return null; }
}
