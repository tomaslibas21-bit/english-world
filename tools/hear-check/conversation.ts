import { buildNlu, Conversation, type ConvOptions } from "../../src/convo/dialogue";
import { GLOBAL } from "../../src/content/global";
import { NPCS } from "../../src/content/npcs";
import type { SituationDef } from "../../src/content/types";
import { answerCandidates, playerVars } from "../../src/convo/suggest";
import type { ConversationContext } from "./paths";
import { auditedForms, withoutAuditedForms } from "./forms";
import { setKnownNames } from "../../src/convo/slots";
import { simPlayer, formalFor } from "./edition";

export const sharedNlu: NonNullable<ConvOptions["sharedNlu"]> = new Map();

/** Tools replay the same prefixes and alternatives across clips. Keep the grammar's own results
 *  and hand each caller a copy because the conversation annotates parsed slots. */
const baselineNlu: typeof sharedNlu = new Map();
const matches = new WeakMap<object, Map<string, ReturnType<Conversation["matchInput"]>>>();

export function prepareNlu(sit: SituationDef, cache = sharedNlu) {
  if (cache.has(sit.id)) return;
  const nlu = buildNlu(sit, GLOBAL, NPCS);
  const parse = nlu.parse.bind(nlu);
  const memo = new Map<string, ReturnType<typeof parse>>();
  nlu.parse = (text, expected, primary) => {
    const key = JSON.stringify([text, expected, primary]);
    let result = memo.get(key);
    if (!result) {
      result = parse(text, expected, primary);
      if (memo.size >= 32768) memo.clear();
      memo.set(key, result);
    }
    return structuredClone(result);
  };
  cache.set(sit.id, nlu);
}

export function restore(sit: SituationDef, context: ConversationContext, forms = true) {
  setKnownNames([simPlayer.name, simPlayer.surname]);
  const baseline = !forms && auditedForms.some((entry) => entry.situation === sit.id);
  if (baseline) sit = withoutAuditedForms(sit);
  const cache = baseline ? baselineNlu : sharedNlu;
  prepareNlu(sit, cache);
  const { sim, seed, gender, prefix } = context;
  const setup = sim === undefined ? undefined : sit.sims?.[sim]?.setup;
  const def = setup ? { ...sit, init: (c: Parameters<NonNullable<SituationDef["init"]>>[0]) => { sit.init?.(c); setup(c.s); } } : sit;
  const conv = new Conversation(def, {
    global: GLOBAL, npcs: NPCS, seed, sharedNlu: cache, visits: context.visits ?? seed % 3, player: { ...simPlayer, gender }, memory: {}, offeredForms: forms,
  });
  const match = conv.matchInput.bind(conv);
  let memo = matches.get(conv.nlu);
  if (!memo) matches.set(conv.nlu, memo = new Map());
  conv.matchInput = (text, offered, spanish, rule = true) => {
    if (conv.awaitingSoundConfirmation) return match(text, offered, spanish, rule);
    const primary = conv.pending ? [...(conv.pending.expects ?? []), ...Object.keys(conv.pending.on ?? {})] : [];
    const key = JSON.stringify([text, conv.expectedIntents(), primary, offered?.map(({ en, repairable }) => [en, repairable]), spanish, rule, forms]);
    let result = memo.get(key);
    if (!result) {
      result = match(text, offered, spanish, rule);
      if (memo.size >= 32768) memo.clear();
      memo.set(key, result);
    }
    return structuredClone(result);
  };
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
