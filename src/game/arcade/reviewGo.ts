// Review builds only (~/claude-work/lan/b7-build.sh sets VITE_BOOK_REVIEW=1): ?go=arcade opens the game standing
// at Cantina La Buchaca's two cabinets, ?go=road / ?go=billiards starts a cabinet's game the way the cabinet does, and
// ?go=taxi … ?go=gym goes where the arcade list's "visit" goes (Game.visitArcadeGame). A few places the list does
// not reach have their own value. The owner reviews the mini games from these links (27 Nov 2026). Course builds
// never read the address (src/ui/playMode.ts), so learners cannot reach this.
import { TOWN_GAMES, type Cabinet, type TownGame } from "./cabinets";

export const REVIEW_PLACES = ["cenote", "grotto", "ruins", "karaoke", "cinema"] as const;
export type ReviewPlace = (typeof REVIEW_PLACES)[number];
export type ReviewGo = "arcade" | Cabinet | TownGame | ReviewPlace;

export const REVIEW_GO: readonly ReviewGo[] = [
  "arcade", "road", "billiards", ...new Set(Object.values(TOWN_GAMES).flat()), ...REVIEW_PLACES,
];

/** ?go=… once: taken out of the address (a reload or the back button opens the game as usual), null unless the
 *  build is a review build and the value is one of REVIEW_GO. */
export function takeReviewGo(env: { readonly [key: string]: unknown }, loc: { href: string } = location,
  hist: Pick<History, "state" | "replaceState"> = history): ReviewGo | null {
  if (env.VITE_BOOK_REVIEW !== "1") return null;
  try {
    const url = new URL(loc.href);
    const go = url.searchParams.get("go");
    if (go === null) return null;
    url.searchParams.delete("go");
    hist.replaceState(hist.state, "", url.pathname + url.search + url.hash);
    return (REVIEW_GO as readonly string[]).includes(go) ? go as ReviewGo : null;
  } catch { return null; }
}
