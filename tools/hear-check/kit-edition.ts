import { saidBack } from "../../src/game/cave/saidBack";
import { FERN_RIDDLES } from "../../src/content/situations/x07-fern";
import { GOFISH_DECKS } from "../../src/content/gofish";
import { GOFISH_ACCEPT, GOFISH_LINES } from "../../src/content/gofish-lines";
import { SITUATION_BY_ID } from "../../src/content/situations";
import type { KitTurn } from "./kit";

export const taxiNpc = SITUATION_BY_ID["s66-taxi"].npc;
export const surf = { situation: "x04-surf", npc: "maren" };
export const billiards = {
  npc: "tina", group: ["h_solids", "h_stripes"], reply: ["h_gg", "h_fun"],
  accept: { h_solids: ["solids", "solid", "solid ones"], h_stripes: ["stripes", "striped", "striped ones"] },
};

export function extraKitTurns(): KitTurn[] {
  const base = { situation: "s85-dinner", npc: "dan", lines: GOFISH_LINES, accept: GOFISH_ACCEPT };
  return [
    ...GOFISH_DECKS.map((deck) => ({ ...base, moment: deck.id, keys: deck.words.map(({ id }) => "gf_ask_" + id) })),
    { ...base, moment: "draw", keys: ["gf_yes", "gf_nope"] },
    { ...base, moment: "pair", keys: ["gf_pair"] },
  ];
}

export const glyphs = { situation: "x08-old-oak", textIsPlayback: true, saidBack };
export const extraStarts = (situation: string) => situation === "x07-fern"
  ? FERN_RIDDLES.map((_, visits) => ({ seed: 0, visits, prefix: ["I'm ready."] })) : [];
