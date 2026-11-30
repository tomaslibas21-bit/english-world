import { SITUATION_BY_ID } from "../../src/content/situations";
import { sameNegation } from "../../src/convo/offeredAnswer";
import { bestReading, polarityChoices } from "../../src/convo/readings";
import { surfaceTokens, levenshtein } from "../../src/convo/normalize";
import { learnerTurn, readLearnerTurn } from "../../src/game/kit/learnerTurn";
import { currentKitAccept, hearSpecial } from "./kit";
import { auditedForms, withoutKitForms } from "./forms";
import { quantities } from "./numeric";
import { intendedModels } from "./target";
import { optionsAt, restore } from "./conversation";
import { spanish, type LearnerLine, type Transcript } from "./paths";
import type { Parse } from "../../src/convo/nlu";

export type Outcome = "accepted" | "different" | "rejected" | "unverified";
interface Stage { rule: boolean; forms: boolean }
interface Assessment { outcome: Outcome; expected?: string; heard?: string; reason?: string }
const slots = (value: Record<string, unknown>) => Object.entries(value).filter(([key]) => !key.startsWith("__")).sort(([a], [b]) => a.localeCompare(b));
const signature = (parse: Parse) => JSON.stringify([parse.yn ?? null, parse.segments.map((segment) => [segment.intent, slots(segment.slots)])]);
const moments = new Map<string, ReturnType<typeof restore>>();
const normalized = (text: string) => surfaceTokens(text).join(" ");

export function assess(row: LearnerLine, transcript: Transcript, stage: Stage): Assessment {
  const { context } = row;
  if (transcript.error) return { outcome: "unverified", reason: transcript.error };
  if (!context) return { outcome: "unverified", reason: "No replayable conversation moment" };
  const readings = [transcript.text, ...(transcript.alternatives ?? [])];
  // A different literal offered choice is still different when both choices share an intent.
  const literal = normalized(transcript.text);
  const anotherLiteral = literal !== normalized(row.text) && row.options.some((option) => normalized(option) === literal);
  if ("matcher" in context) {
    if (context.matcher !== "kit") return { outcome: anotherLiteral ? "different" : hearSpecial(context, row, readings, stage.forms) };
    const options = context.options.map(({ id, text }) => ({ key: id, sentence: { en: text } }));
    const accept = currentKitAccept(row, context);
    const matcher = learnerTurn(options, stage.forms ? accept : withoutKitForms(row.situation, accept), row.situation, stage.forms);
    const expected = matcher.read(row.text, false).answer?.key;
    const heard = readLearnerTurn(matcher.read, readings, stage.rule)?.key;
    return { outcome: !expected ? "unverified" : anotherLiteral ? "different" : !heard ? "rejected" : heard === expected ? "accepted" : "different", expected, heard };
  }
  const sit = SITUATION_BY_ID[row.situation];
  const momentId = JSON.stringify([sit.id, stage.forms, context.seed, context.visits, context.sim, context.gender, context.prefix]);
  let conv = moments.get(momentId);
  if (!conv) {
    conv = restore(sit, context, stage.forms);
    moments.set(momentId, conv);
  }
  if (polarityChoices(transcript.text, readings.slice(1)).length) return { outcome: "rejected", reason: "Recognition alternatives disagree on negation" };
  const chosen = readings.length === 1 ? transcript.text : bestReading(conv.nlu, conv.expectedIntents(), transcript.text, readings.slice(1));
  const candidates = (stage.rule || stage.forms) && sameNegation(readings) ? optionsAt(conv, context.gender, [chosen, ...readings.filter((text) => text !== chosen).slice(0, 3)], context.chosen) : undefined;
  const read = (text: string, offered?: typeof candidates) => {
    if (conv.awaitingSoundConfirmation) {
      const out = restore(sit, context, stage.forms).input(text, offered, spanish, stage.rule);
      return { parse: out.understood && !out.checking && !out.checkNo ? out.parse : undefined, text };
    }
    const { res, fix, text: matched } = conv.matchInput(text, offered, spanish, stage.rule);
    return { parse: res.ok && !fix ? res.best : undefined, text: matched };
  };
  const expected = read(row.text).parse;
  if (!expected) return { outcome: "unverified", reason: "The authored answer is not understood at this replayed moment" };
  const intended = () => intendedModels(row, candidates ?? optionsAt(conv, context.gender, [row.text, row.say], context.chosen), stage.forms);
  if (anotherLiteral && !intended().some(({ en }) => normalized(en) === literal)) {
    return { outcome: "different", reason: "The transcript is another offered choice" };
  }
  const heard = read(chosen, candidates);
  const expectedSignature = signature(expected);
  if (!heard.parse) return { outcome: "rejected", expected: expectedSignature };
  const heardSignature = signature(heard.parse);
  if (expectedSignature !== heardSignature) {
    const numeric = quantities(row.text);
    const heardNumbers = quantities(chosen);
    const captureSignature = (parse: Parse) => JSON.stringify([parse.yn ?? null, parse.segments.map((segment) => [segment.intent,
      slots(segment.slots).filter(([, value]) => typeof value !== "number" || !numeric.includes(value))])]);
    if (!numeric.length || JSON.stringify(numeric) !== JSON.stringify(heardNumbers) || captureSignature(expected) !== captureSignature(heard.parse)) {
      return { outcome: "different", expected: expectedSignature, heard: heardSignature };
    }
    const transition = (text: string) => {
      const trial = restore(sit, context, stage.forms);
      const out = trial.input(text, candidates, spanish, stage.rule);
      return JSON.stringify([trial.s, trial.step, trial.pending?.id, trial.completed, trial.ended, out.events,
        out.lines.map((line) => [line.npc, line.lineId, line.sentence.en])]);
    };
    if (transition(row.text) !== transition(chosen)) return { outcome: "different", expected: expectedSignature, heard: heardSignature,
      reason: "Equivalent quantities produced different conversation transitions" };
  }
  if (heard.text !== chosen && normalized(heard.text) !== normalized(row.text) && !intended().some(({ en }) => normalized(en) === normalized(heard.text))) {
    return { outcome: "different", expected: expectedSignature, heard: heardSignature, reason: `Repair selected another offered wording: ${heard.text}` };
  }
  return { outcome: "accepted", expected: expectedSignature, heard: heardSignature };
}

