import adsJson from "../src/content/ads/ads-mh.json";
import { AD_VOICE, adRadioText, adSentences } from "../src/content/ads";
import type { Ad } from "../src/content/ads/types";
import { audioKey } from "../src/audio-key";
import type { Utt } from "./enumerate";

export const ads = adsJson as Ad[];

export function adUtterances(): Utt[] {
  const unique = new Map<string, Utt>();
  const add = (say: string, where: string) => {
    const key = audioKey(AD_VOICE, 1, say);
    if (!unique.has(key)) unique.set(key, { voice: AD_VOICE, speed: 1, say, en: say, where });
  };
  for (const ad of ads) {
    for (const line of adSentences(ad)) add(line.say, "ads/" + ad.id);
    if (ad.spots.includes("radio")) add(adRadioText(ad), "ads/radio/" + ad.id);
  }
  return [...unique.values()];
}
