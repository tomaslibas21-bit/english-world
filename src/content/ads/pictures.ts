import { LOCATIONS } from "../locations";
import { coverUrls } from "../../radio/books";
import { radioConfig, songCoverUrl } from "../../radio/songs";
import { SONG_COVERS } from "../songCovers";
import type { Ad } from "./types";
import { outdoorTier } from "../../game/road/tier";
import { useStore } from "../../state/store";

declare const __AD_PICTURE_VERSION__: string;

const sponsorColors: Record<string, string> = {
  airport: "#294966", hotel: "#78384a", library: "#344964", "sunny-cup": "#8a4b2b",
  "harbor-surf": "#215d60", museum: "#484372", lighthouse: "#195777", radio: "#29404d", "town-hall": "#3e654f",
};

export function sponsorArt(ad: Ad) {
  return { color: sponsorColors[ad.sponsor] ?? "#355555", icon: LOCATIONS[ad.sponsor]?.icon ?? "★" };
}

export async function adPictureUrl(ad: Ad): Promise<string | undefined> {
  if (ad.picture.kind !== "cover") {
    return `${import.meta.env.BASE_URL}ads/pictures/${ad.id}.webp?v=${__AD_PICTURE_VERSION__}`;
  }
  const { ref } = ad.picture;
  if (ad.open?.kind === "atlas") return "/atlasas/images/zodynas/" + ref + ".webp";
  if (SONG_COVERS.has(ref)) {
    return songCoverUrl(radioConfig() ?? { index: "/songs/index.json", files: null, recordings: null }, ref, 640) ?? undefined;
  }
  const kind = ad.open?.kind === "story" || !ref.startsWith("BOOK-") ? "stories" : "books";
  const { default: table } = await (kind === "books" ? import("../book-covers/books.json") : import("../book-covers/stories.json"));
  const urls = coverUrls(table, kind, ref);
  // A fast computer (the road game's "rich" tier) gets the course's 640 px cover, which every course serves for books
  // and stories, so a board stays sharp up close; phones keep the 320 px one.
  const big = outdoorTier(useStore.getState().settings.quality) === "rich" ? urls[320]?.replace(/\.320\.webp$/, ".640.webp") : undefined;
  return big ?? urls[320] ?? urls[160];
}
