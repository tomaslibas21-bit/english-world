import { LOCATIONS } from "../locations";
import { coverUrls } from "../../radio/books";
import { radioConfig, songCoverUrl } from "../../radio/songs";
import { SONG_COVERS } from "../songCovers";
import type { Ad } from "./types";

declare const __AD_PICTURE_VERSION__: string;

const sponsorColors: Record<string, string> = {
  airport: "#23556d", hotel: "#23615a", library: "#344964", "sunny-cup": "#884b28",
  "surf-palapa": "#256764", museum: "#594777", radio: "#29404d", "town-hall": "#3e654f",
  market: "#266049", "pool-hall": "#873f3b", trattoria: "#8a3429", "cenote-tour": "#315c44",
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
  const kind = ad.open?.kind === "story" || !/^BK/.test(ref) ? "stories" : "books";
  const { default: table } = await (kind === "books" ? import("../book-covers/books.json") : import("../book-covers/stories.json"));
  const urls = coverUrls(table, kind, ref);
  return urls[320] ?? urls[160];
}
