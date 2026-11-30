import { create } from "zustand";
import type { KitLine, KitMic } from "../kit/dialogue";
import type { ResolvedPhrase } from "../kit/phrases";
import type { SayItCue } from "../kit/sayIt";
import type { Npc, Player, Round, Word } from "./logic";

export type Step = "intro" | "listen" | "ask" | "reply" | "fish" | "pair" | "move" | "score";
export type Result = { winner: Player | null; right: number; replies: number; cards: number; said?: number };
type Cue = KitLine & { speaker: Player };

interface GoFishUi {
  offered: boolean;
  phone: boolean;
  round: Round | null;
  step: Step;
  line: Cue | null;
  choices: KitLine[];
  mic: KitMic;
  micOn: boolean;
  target: Npc | null;
  picked: Word | null;
  hintCard: Word | null;
  hintReply: string | null;
  tip: string | null;
  gloss: boolean;
  busy: boolean;
  retry: boolean;
  incoming: Word | null;
  mate: Word | null;
  landing: { owner: Player; word: Word } | null;
  handSlot: { word: Word; index: number; scored?: true } | null;
  tallyPulse: Player | null;
  turnPulse: { host: Npc } | null;
  drawn: Word | null;
  drawSayIt: SayItCue | null;
  result: Result | null;
  review?: ResolvedPhrase[];
}

const empty: GoFishUi = {
  offered: false, phone: false, round: null, step: "intro", line: null, choices: [], mic: { status: "off", heard: "" }, micOn: true,
  target: null, picked: null, hintCard: null, hintReply: null, tip: null, gloss: true, busy: false,
  retry: false, incoming: null, mate: null, landing: null, handSlot: null, tallyPulse: null,
  turnPulse: null, drawn: null, drawSayIt: null, result: null, review: undefined,
};

export const useGoFish = create<GoFishUi>(() => empty);
export function resetGoFishUi() { useGoFish.setState(empty); }
