import { AD_VOICE, adRadioSentences, adRadioText, loadAds } from "./index";
import type { Ad } from "./types";
import type { RadioSpot } from "../radioSpots";

interface AdRadioSession {
  available(ad: Ad): boolean;
  broadcast(ad: Ad | undefined): void;
  mark(ad: Ad): void;
}

const ads = new Map<string, Ad>();
let session: AdRadioSession | undefined;
let active: Ad | undefined;
let heardTomas = false;

export async function loadRadioAds(): Promise<RadioSpot[]> {
  return (await loadAds()).filter((ad) => ad.spots.includes("radio")).map((ad) => {
    ads.set(ad.id, ad);
    return {
      id: ad.id, kind: "ad", place: ad.sponsor, recording: { voice: AD_VOICE, text: adRadioText(ad) },
      lines: adRadioSentences(ad).map((sentence) => ({ en: sentence.en, lt: sentence.nat, sentence })),
    };
  });
}

export function bindAdRadio(next: AdRadioSession) {
  session = next;
  next.broadcast(active);
  return () => { if (session === next) session = undefined; };
}

export function radioAdAvailable(id: string) {
  const ad = ads.get(id);
  if (!ad || (session && !session.available(ad))) return false;
  return ad.subject !== "tomas" || (!heardTomas && Math.random() < 0.05);
}

export function broadcastAd(id: string | undefined) {
  active = id ? ads.get(id) : undefined;
  if (active?.subject === "tomas") heardTomas = true;
  session?.broadcast(active);
}

export function seeRadioAd(id: string) {
  if (active?.id === id) session?.mark(active);
}
