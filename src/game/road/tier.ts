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
