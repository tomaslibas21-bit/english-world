// Which small game is drawn by which scene, and in which room. A scene is fetched when its game is offered or begins, and
// thrown away with its room.
import type { PlayId, Scene, Stage } from "./types";

export const GAMES: Record<PlayId, { room: string; make: (s: Stage) => Promise<Scene> }> = {
  barista: { room: "sunny-cup", make: async (s) => (await import("./barista")).baristaScene(s) as Scene },
  karaoke: { room: "sunny-cup", make: async (s) => (await import("./karaoke")).karaokeScene(s) as Scene },
  billiards: { room: "pool-hall", make: async (s) => (await import("./billiards")).billiardsScene(s) as Scene },
  arcade: { room: "pool-hall", make: async (s) => (await import("./arcade")).arcadeScene(s) as Scene },
};
