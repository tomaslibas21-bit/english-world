import type { AdKind } from "../content/ads/types";

export interface AdsSeen {
  version: 1;
  /** Every ad seen, including across completed rotations. */
  ids: string[];
  /** Seen ids in the current cycle of each format. */
  cycles: Partial<Record<AdKind, string[]>>;
}

export function readAdsSeen(saved: AdsSeen | undefined): AdsSeen {
  if (saved?.version === 1 && Array.isArray(saved.ids) && saved.ids.every((id) => typeof id === "string")
      && saved.cycles && typeof saved.cycles === "object"
      && Object.values(saved.cycles).every((cycle) => Array.isArray(cycle) && cycle.every((id) => typeof id === "string"))) return saved;
  return { version: 1, ids: [], cycles: {} };
}
