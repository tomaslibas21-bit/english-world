// What the realistic look (src/game/real, made for two games: tools/real/lay.mjs) asks about the game it is in. This one is Maple Harbor, English for Lithuanian speakers.
export interface Edition { id: "en" | "es"; target: string; helper: string; brand: string; town: string }
export const EDITION: Edition = { id: "en", target: "en-US", helper: "lt", brand: "English World", town: "Maple Harbor" };
