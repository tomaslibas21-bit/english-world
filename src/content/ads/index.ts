import { splitUnits, type Sentence } from "../../convo/compose";
import { EDITION } from "../../edition";
import { loadAdData } from "./data";
import type { Ad, AdText, AdLine } from "./types";

export const AD_VOICE = "es_ad";

let ads: Promise<readonly Ad[]> | undefined;
export function loadAds(): Promise<readonly Ad[]> {
  const course = EDITION.helper === "lt" ? "sm" : "sme";
  return ads ??= loadAdData().then((data) => data.filter((ad) => ad.courses.includes(course))).catch((error: unknown) => {
    ads = undefined;
    throw error;
  });
}

export function adGloss(line: AdText) {
  return EDITION.helper === "lt" ? line.lt : line.en;
}

export function adSentence(line: AdText | AdLine): Sentence {
  const target = splitUnits(line.es), gloss = splitUnits(adGloss(line));
  const text = target.join(" ");
  const nat = "natEn" in line ? (EDITION.helper === "lt" ? line.natLt : line.natEn) : gloss.join(" ");
  return { en: text, say: text, units: target.map((unit, i) => ({ en: unit, lt: gloss[i] ?? "" })), nat };
}

export function adSentences(ad: Ad): Sentence[] {
  return [ad.headline, ...ad.lines].map(adSentence);
}

export function adRadioSentences(ad: Ad): Sentence[] {
  return [...adSentences(ad), adSentence(ad.signature)];
}

export function adRadioText(ad: Ad): string {
  return adRadioSentences(ad).map(({ say }) => /[.!?…][”"’']?$/.test(say) ? say : say + ".").join(" ");
}
