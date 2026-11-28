import { create } from "zustand";
import type { PoolCall } from "./calls";
import type { KitLine } from "../kit/dialogue";
import type { Progress } from "../../state/progress";
import type { PhraseReviewEntry } from "../../ui/kit/phraseLine";

export interface PoolSave {
  best: number;
  rounds: number;
  rulesHeard: boolean;
}

export function poolSave({ pool }: Progress): PoolSave {
  return { best: pool?.best ?? 0, rounds: pool?.rounds ?? 0, rulesHeard: pool?.rulesHeard ?? false };
}

interface PoolUi {
  cue: KitLine | null;
  aside: KitLine | null;
  rally: boolean;
  help: "long" | "first-pass" | "short" | null;
  directionCredit: boolean;
  notice: "timing" | "wrong" | null;
  canHit: boolean;
  call: PoolCall | null;
  pulse: boolean;
  personal: boolean;
  streak: number;
  result: { best: number; learnerHits: number; directions: number; directionCalls: number; drops: number; cards: number; review?: readonly PhraseReviewEntry[] } | null;
}

const empty: PoolUi = { cue: null, aside: null, rally: false, help: null, directionCredit: false, notice: null, canHit: false, call: null, pulse: false, personal: false, streak: 0, result: null };
export const usePool = create<PoolUi>(() => empty);
export const resetPoolUi = () => usePool.setState(empty);
