import { audioKey } from "../../src/audio-key";
import { coachVoice } from "../../src/content/voices";
import { SITUATION_BY_ID } from "../../src/content/situations";
import { surfaceTokens } from "../../src/convo/normalize";
import type { OfferedAnswer } from "../../src/convo/offeredAnswer";
import { restore } from "./conversation";
import { spanish, type LearnerLine } from "./paths";

const normal = (text: string) => surfaceTokens(text).join(" ");
const traces = new Map<string, string | undefined>();
/** A sim's spoken form and a displayed model can be the same offered option. Require the exact
 *  recording key and the same literal game transition, rather than guessing from similar numbers. */
export function intendedModels(row: LearnerLine, candidates: readonly OfferedAnswer[], forms: boolean): OfferedAnswer[] {
  const exact = candidates.filter(({ en }) => en === row.text);
  const context = row.context;
  if (!context || "matcher" in context) return exact;
  const sameClip = candidates.filter(({ en, say }) => !exact.some((model) => model.en === en) && (normal(en) === normal(row.text) || audioKey(coachVoice(context.gender, true), 1, say) === row.audioKey));
  if (!sameClip.length) return exact;
  const trace = (text: string) => {
    const key = JSON.stringify([row.situation, context, forms, text]);
    if (traces.has(key)) return traces.get(key);
    const conv = restore(SITUATION_BY_ID[row.situation], context, forms);
    const out = conv.input(text, undefined, spanish, false);
    const parsed = out.parse;
    const value = out.understood && parsed && !out.checking ? JSON.stringify([
      parsed.yn ?? null, parsed.segments.map((part) => [part.intent, Object.entries(part.slots).filter(([name]) => !name.startsWith("__")).sort()]),
      conv.s, conv.said, conv.step, conv.pending?.id, conv.completed, conv.ended, out.events,
      out.lines.map((line) => [line.npc, line.lineId, line.sentence.en]),
    ]) : undefined;
    traces.set(key, value);
    return value;
  };
  const expected = trace(row.text);
  return [...exact, ...(expected ? sameClip.filter(({ en }) => trace(en) === expected) : [])];
}
