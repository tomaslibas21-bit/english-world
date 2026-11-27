export type RoadTier = "rich" | "lite";

type TierEnvironment = {
  quality: "high" | "low"; finePointer: boolean; wide: boolean; cores: number; reducedMotion: boolean;
};

export function roadTier(env: TierEnvironment): RoadTier {
  return env.quality === "high" && env.finePointer && env.wide && env.cores >= 4 ? "rich" : "lite";
}

export function roadSceneryRows(tier: RoadTier) {
  return tier === "rich" ? 2 : 1;
}

/** The environment shared by the outdoor arcade scenes. */
export function outdoorTier(quality: TierEnvironment["quality"]): RoadTier {
  return roadTier({
    quality, finePointer: !!globalThis.matchMedia?.("(pointer: fine)").matches,
    wide: (globalThis.innerWidth ?? 0) >= 900 && (globalThis.innerHeight ?? 0) >= 560,
    cores: globalThis.navigator?.hardwareConcurrency ?? 0,
    reducedMotion: !!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  });
}
