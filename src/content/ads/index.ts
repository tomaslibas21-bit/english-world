import { splitUnits, type Sentence } from "../../convo/compose";
import type { Ad, AdText, AdLine } from "./types";

export const AD_VOICE = "g_ad";

let ads: Promise<readonly Ad[]> | undefined;
export function loadAds(): Promise<readonly Ad[]> {
  return ads ??= Promise.all([import("./ads-mh.json"), import("./ipa-mh.json"), import("../../convo/ipa")])
    .then(([data, words, ipa]) => {
      ipa.registerIpaWords(words.default);
      return data.default as Ad[];
    }).catch((error: unknown) => {
      ads = undefined;
      throw error;
    });
}

export function adSentence(line: AdText | AdLine): Sentence {
  const en = splitUnits(line.en), lt = splitUnits(line.lt);
  const text = en.join(" ");
  return { en: text, say: text, units: en.map((unit, i) => ({ en: unit, lt: lt[i] })),
    nat: "nat" in line ? line.nat : lt.join(" ") };
}

export function adSentences(ad: Ad): Sentence[] {
  return [ad.headline, ...ad.lines].map(adSentence);
}

/** The radio audition is one continuous take with a spoken sign-off. */
export function adRadioSentences(ad: Ad): Sentence[] {
  return [...adSentences(ad), adSentence(ad.signature)];
}

export function adRadioText(ad: Ad): string {
  return adRadioSentences(ad).map(({ say }) => /[.!?…][”"’']?$/.test(say) ? say : say + ".").join(" ");
}
