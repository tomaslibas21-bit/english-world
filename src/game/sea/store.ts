import type { CueClock } from "../road/pacer";
import { create } from "zustand";
import type { SayItCue } from "../kit/sayIt";
import type { GateFeedback, RoadResult } from "../road/store";
import type { Prompt } from "../road/words";
import type { PlayWay } from "../road/save";
import { SEA_SECONDS } from "./course";

export type CrossingTitle = { opacity: number; node?: HTMLElement };

export function showCrossingTitle(title: CrossingTitle, opacity: number) {
  title.opacity = opacity;
  if (title.node) {
    title.node.style.opacity = String(opacity);
    title.node.toggleAttribute("data-visible", opacity > 0);
  }
}

type SeaUi = {
  phase: "town" | "briefing" | "loading" | "drive" | "turn" | "result" | "unavailable" | "guide";
  way: PlayWay;
  crossing?: CrossingTitle;
  cue?: CueClock;
  cuePending?: boolean;
  passing?: { prompt: Prompt; gateId: number; lane: number };
  prompt?: Prompt;
  sayIt?: SayItCue;
  gateId?: number;
  openingGate?: boolean;
  answeredLane?: number;
  hurryAvailable: boolean;
  remaining: number;
  steered: boolean;
  points: number;
  pointsPop?: { amount: number; gateId: number; hurried?: boolean };
  streak: number;
  feedback?: GateFeedback;
  result?: RoadResult;
};

const initial: SeaUi = { phase: "town", way: "words", remaining: SEA_SECONDS, points: 0, streak: 0, steered: false, hurryAvailable: false };
export const useSea = create<SeaUi>(() => initial);
export function resetSeaUi() { useSea.setState(initial, true); }
export const seaPointsAnchor: { node?: HTMLElement } = {};
