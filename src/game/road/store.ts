import type { CueClock } from "./pacer";
import { create } from "zustand";
import type { KitLine, KitMic } from "../kit/dialogue";
import type { SayItCue } from "../kit/sayIt";
import type { GateWord, Prompt } from "./words";
import type { PlayWay } from "./save";
import type { PhraseReviewEntry } from "../../ui/kit/phraseLine";

export type RoadResult = {
  points: number; speedBonus?: number; right: number; total: number; streak: number; distance: number;
  record: boolean; cards: number; missed: GateWord[]; recovered: GateWord[]; phrases?: GateWord[]; said?: number;
  review?: readonly PhraseReviewEntry[];
  missedEntries?: readonly PhraseReviewEntry[];
  practiceEntries?: readonly PhraseReviewEntry[];
};

export type GateFeedback = {
  correct: boolean; entry: PhraseReviewEntry; saveWord: boolean;
  correcting?: boolean;
  comparison?: { chosen: string; expected: string; lang: string };
  options?: readonly PhraseReviewEntry[]; gapEntry?: PhraseReviewEntry;
};

type RoadUi = {
  loadingCabinet: boolean;
  phase: "briefing" | "loading" | "lift" | "drive" | "result" | "unavailable";
  way: PlayWay;
  line: KitLine | null; choices: KitLine[]; mic: KitMic; micOn: boolean;
  cue?: CueClock;
  cuePending?: boolean;
  passing?: { prompt: Prompt; gateId: number; answer: { lane: number; correct: boolean } };
  prompt?: Prompt; gateId?: number; sayIt?: SayItCue; ghost: boolean;
  hurryAvailable: boolean;
  choosing?: boolean; answer?: { lane: number; correct: boolean };
  pointsPop?: { amount: number; gateId: number; hurried?: boolean };
  checkpointsPassed: number;
  remaining: number; points: number; streak: number;
  feedback?: GateFeedback;
  result?: RoadResult;
};

export const roadPointsAnchor: { node?: HTMLElement } = {};

const initial: RoadUi = {
  loadingCabinet: false, phase: "loading", way: "words", line: null, choices: [], mic: { status: "off", heard: "" }, micOn: true,
  ghost: false, remaining: 150, points: 0, streak: 0, checkpointsPassed: 0, hurryAvailable: false,
};

export const useRoad = create<RoadUi>(() => initial);
export function resetRoadUi() { useRoad.setState(initial, true); }

export const roadMissAnchor: { node?: HTMLElement } = {};
