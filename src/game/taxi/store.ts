import { create } from "zustand";
import type { KitLine, KitMic } from "../kit/dialogue";
import type { ResolvedPhrase } from "../kit/phrases";
import type { Action, taxiScore } from "./route";

interface TaxiUi {
  line: KitLine | null;
  revealed: KitLine | null;
  choices: KitLine[];
  mic: KitMic;
  micOn: boolean;
  gloss: boolean;
  action: Action | null;
  progress: boolean[];
  total: number;
  feedback: boolean;
  retry: boolean;
  replay: boolean;
  result: (ReturnType<typeof taxiScore> & { fare: number; tip: number; onTarget: boolean; cards: number; hotel: boolean }) | null;
  review?: ResolvedPhrase[];
}

const empty: TaxiUi = {
  line: null, revealed: null, choices: [], mic: { status: "off", heard: "" }, micOn: true, gloss: true, action: null, result: null, review: undefined,
  progress: [], total: 0, feedback: false, retry: false, replay: false,
};
export const useTaxi = create<TaxiUi>(() => empty);
export function resetTaxiUi() { useTaxi.setState(empty); }
