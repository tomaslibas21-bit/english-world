import adsJson from "../src/editions/es/content/ads/ads-pc.json";
import { AD_VOICE, adRadioText, adSentences } from "../src/content/ads/index";
import type { Ad } from "../src/content/ads/types";
import { audioKey } from "../src/audio-key";
import type { EsUtt } from "./es-voices/lines-es";

export const ads = adsJson as Ad[];

export function adUtterances(): EsUtt[] {
  const unique = new Map<string, EsUtt>();
  const add = (say: string, where: string) => {
    const key = audioKey(AD_VOICE, 1, say);
    if (!unique.has(key)) unique.set(key, { voice: AD_VOICE, speed: 1, say, shown: say, where, sits: [] });
  };
  for (const ad of ads) {
    for (const line of adSentences(ad)) add(line.say, "ads/" + ad.id);
    if (ad.spots.includes("radio")) add(adRadioText(ad), "ads/radio/" + ad.id);
  }
  return [...unique.values()];
}
