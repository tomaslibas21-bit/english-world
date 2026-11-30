// Review builds only: ?go= opens a mini-game or a walkable review location once the town is ready.
import { TOWN_GAMES, type Cabinet, type TownGame } from "./cabinets";

export const REVIEW_PLACES = ["cave", "ring", "karaoke", "cinema"] as const;
export type ReviewPlace = (typeof REVIEW_PLACES)[number];
export type ReviewGo = "arcade" | Cabinet | TownGame | ReviewPlace;

export const REVIEW_GO: readonly ReviewGo[] = [
  "arcade", "road", "billiards", ...new Set(Object.values(TOWN_GAMES).flat()), ...REVIEW_PLACES,
];

export type ReviewStart =
  | { kind: "cabinet" }
  | { kind: "mode"; id: TownGame | "karaoke"; option?: string }
  | { kind: "conversation"; situation: "x09-box-office" }
  | { kind: "arrival" | "cave" | "sea" | "photowalk" };

export const REVIEW_START: Readonly<Record<ReviewGo, ReviewStart>> = {
  arcade: { kind: "arrival" },
  road: { kind: "cabinet" },
  billiards: { kind: "cabinet" },
  taxi: { kind: "mode", id: "taxi" },
  sea: { kind: "sea" },
  surf: { kind: "mode", id: "surf", option: "beginner" },
  photowalk: { kind: "photowalk" },
  gofish: { kind: "mode", id: "gofish", option: "review" },
  barista: { kind: "mode", id: "barista", option: "review" },
  gym: { kind: "mode", id: "gym" },
  cave: { kind: "cave" },
  ring: { kind: "arrival" },
  karaoke: { kind: "mode", id: "karaoke" },
  cinema: { kind: "conversation", situation: "x09-box-office" },
};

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
