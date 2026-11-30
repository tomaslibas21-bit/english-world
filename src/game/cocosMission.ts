import type { ConvUI } from "../state/store";

export type CocosMissionPhase = "pay" | "show" | "pulp";

/** Playback cues share the payment decision; watching never adds an eighth answer. */
export function cocosMission(checklist: ConvUI["checklist"], phase: CocosMissionPhase, watch: string) {
  return checklist.filter(item => item.id !== "pulp" || phase === "pulp").map(item => ({
    ...item,
    ...(item.id === "pay" && phase !== "pulp" ? { done: false, lt: phase === "show" ? watch : item.lt } : {}),
    current: item.id === (phase === "pulp" ? "pulp" : "pay"),
  }));
}
