import { TREE_SIT, saidBack } from "../../src/game/cave/plan";
import { GROUP_KEYS, GROUP_ANSWERS, REPLY_KEYS } from "../../src/editions/es/content/billiards-lines";
import { SITUATION_BY_ID } from "../../src/content/situations";
import { CENOTE_HINTS, CENOTE_TOUR_ACCEPT } from "../../src/editions/es/content/cenote-tour-lines";
import { LOTERIA_ACCEPT, LOTERIA_LINES } from "../../src/editions/es/content/loteria-lines";
import { LOTERIA_SITUATION, LOTERIA_CALLER } from "../../src/editions/es/content/loteria";
import type { KitTurn } from "./kit";

export const taxiNpc = SITUATION_BY_ID["s66-taxi"].npc;
export const surf = { situation: "x01-surf", npc: "surf" };
export const billiards = { npc: "memo", group: GROUP_KEYS, reply: REPLY_KEYS, accept: GROUP_ANSWERS };

export function extraKitTurns(): KitTurn[] {
  const situation = "x14-cenote";
  const npc = SITUATION_BY_ID[situation].npc;
  return [
    ...(["spot", "count"] as const).map((moment) => ({
      situation, npc, moment, keys: CENOTE_HINTS[moment].items.map(({ id }) => id), accept: CENOTE_TOUR_ACCEPT,
    })),
    { situation: LOTERIA_SITUATION, npc: LOTERIA_CALLER, moment: "claim", keys: ["lt_a_loteria"], lines: LOTERIA_LINES, accept: LOTERIA_ACCEPT },
    { situation: LOTERIA_SITUATION, npc: LOTERIA_CALLER, moment: "readback",
      keys: Object.keys(LOTERIA_LINES).filter((id) => id.startsWith("lt_c_")), lines: LOTERIA_LINES, accept: LOTERIA_ACCEPT },
  ];
}

export const glyphs = { situation: TREE_SIT, textIsPlayback: false, saidBack: (text: string, phrase: string, _forms = true) => saidBack(text, phrase) };
export const extraStarts = (_situation: string): { seed: number; visits: number; prefix: string[] }[] => [];
