import type { CueClock } from "./pacer";
import { create } from "zustand";
import type { KitLine, KitMic } from "../kit/dialogue";
import type { ResolvedPhrase } from "../kit/phrases";
import type { SayItCue } from "../kit/sayIt";
import type { PlayWay } from "./save";
import type { GateWord, Prompt } from "./words";

export type GateFeedback = { correct: boolean; word: GateWord; phrase?: boolean; correcting?: boolean;
  comparison?: { chosen: string; expected: string; lang: "lt" | "en" } };

export type RoadResult = {
  points: number; speedBonus?: number; right: number; total: number; streak: number; distance: number;
  record: boolean; cards: number; missed: GateWord[]; recovered: GateWord[]; phrases?: GateWord[]; said?: number;
  review?: ResolvedPhrase[];
  missedReview?: ResolvedPhrase[];
  practicedReview?: ResolvedPhrase[];
};

type RoadUi = {
  loadingCabinet: boolean;
  phase: "briefing" | "loading" | "lift" | "drive" | "result" | "unavailable";
  way: PlayWay;
  line: KitLine | null; choices: KitLine[]; mic: KitMic; micOn: boolean;
  cue?: CueClock;
  cuePending?: boolean;
  prompt?: Prompt; gateId?: number; sayIt?: SayItCue; ghost: boolean;
  passing?: { prompt: Prompt; gateId: number; answer: { lane: number; correct: boolean } };
  remaining: number; points: number; streak: number; checkpointsPassed: number;
  choosing?: boolean;
  hurryAvailable: boolean;
  answer?: { lane: number; correct: boolean };
  pointsPop?: { amount: number; gateId: number; hurried?: boolean };
  feedback?: GateFeedback;
  result?: RoadResult;
};

const initial: RoadUi = {
  loadingCabinet: false, phase: "loading", way: "words", line: null, choices: [], mic: { status: "off", heard: "" }, micOn: true,
  ghost: false, remaining: 150, points: 0, streak: 0, checkpointsPassed: 0, hurryAvailable: false,
};

export const useRoad = create<RoadUi>(() => initial);
export function resetRoadUi() { useRoad.setState(initial, true); }

export const roadPointsAnchor: { node?: HTMLElement } = {};

export const roadMissAnchor: { node?: HTMLElement } = {};
