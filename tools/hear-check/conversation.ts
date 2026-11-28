import { buildNlu, Conversation, type ConvOptions } from "../../src/convo/dialogue";
import { GLOBAL } from "../../src/content/global";
import { NPCS } from "../../src/content/npcs";
import type { SituationDef } from "../../src/content/types";
import { answerCandidates, playerVars } from "../../src/convo/suggest";
import type { ConversationContext } from "./paths";
import { simPlayer, formalFor } from "./edition";

export const sharedNlu: NonNullable<ConvOptions["sharedNlu"]> = new Map();

/** Tools replay the same prefixes and alternatives across clips. Keep the grammar's own results
 *  and hand each caller a copy because the conversation annotates parsed slots. */
export function prepareNlu(sit: SituationDef) {
  if (sharedNlu.has(sit.id)) return;
  const nlu = buildNlu(sit, GLOBAL, NPCS);
  const parse = nlu.parse.bind(nlu);
  const memo = new Map<string, ReturnType<typeof parse>>();
  nlu.parse = (text, expected, primary) => {
    const key = JSON.stringify([text, expected, primary]);
    let result = memo.get(key);
    if (!result) {
      result = parse(text, expected, primary);
      if (memo.size >= 4096) memo.clear();
      memo.set(key, result);
    }
    return structuredClone(result);
  };
  sharedNlu.set(sit.id, nlu);
}

export function restore(sit: SituationDef, context: ConversationContext) {
  prepareNlu(sit);
  const { sim, seed, gender, prefix } = context;
  const setup = sim === undefined ? undefined : sit.sims?.[sim]?.setup;
  const def = setup ? { ...sit, init: (c: Parameters<NonNullable<SituationDef["init"]>>[0]) => { sit.init?.(c); setup(c.s); } } : sit;
  const conv = new Conversation(def, {
    global: GLOBAL, npcs: NPCS, seed, sharedNlu, visits: context.visits ?? seed % 3, player: { ...simPlayer, gender }, memory: {},
  });
  conv.start();
  for (const text of prefix) conv.input(text);
  return conv;
}

export function groupsAt(conv: Conversation, chosen: Record<string, string> = {}) {
  const support = conv.support();
  const ids = new Set([...support.suggest.flatMap((s) => s.hint ? [s.hint] : []), ...support.hints]);
  return [...ids].flatMap((id) => {
    const g = conv.sit.hints[id] ?? GLOBAL.hints[id];
    return g ? [{ id, g, chosen: chosen[id] }] : [];
  });
}

export function optionsAt(conv: Conversation, gender: ConversationContext["gender"], heard: string[], chosen?: Record<string, string>) {
  const npc = NPCS[conv.lastTurn.at(-1)?.npc ?? conv.speakerId];
  return answerCandidates(conv.sit, groupsAt(conv, chosen), {
    formal: formalFor(npc), gender, npcGender: npc?.gender ?? "f",
    vars: playerVars(simPlayer, conv.said),
  }, heard);
}
