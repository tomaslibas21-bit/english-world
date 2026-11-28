import path from "node:path";
import { SITUATION_BY_ID } from "../../src/content/situations";
import { sameNegation } from "../../src/convo/offeredAnswer";
import { bestReading, polarityChoices } from "../../src/convo/readings";
import { surfaceTokens, levenshtein } from "../../src/convo/normalize";
import { learnerTurn, readLearnerTurn } from "../../src/game/kit/learnerTurn";
import { hearSpecial } from "./kit";
import { optionsAt, restore } from "./conversation";
import { output, readJson, spanish, town, writeJson, type LearnerLine, type Transcript } from "./paths";
import type { Parse } from "../../src/convo/nlu";

type Outcome = "accepted" | "different" | "rejected" | "unverified";
type Result = { heard: string; before: Outcome; after: Outcome; distance: number; error?: string };
type Example = Result & Pick<LearnerLine, "situation" | "id" | "text" | "audioKey" | "inScope">;
const rawSlots = (slots: Record<string, unknown>) => Object.entries(slots).filter(([key]) => !key.startsWith("__")).sort(([a], [b]) => a.localeCompare(b));
const signature = (parse: Parse) => JSON.stringify([parse.yn ?? null, parse.segments.map((segment) => [segment.intent, rawSlots(segment.slots)])]);
const moments = new Map<string, ReturnType<typeof restore>>();
const normalized = (s: string) => surfaceTokens(s).join(" ");

function outcome(row: LearnerLine, transcript: Transcript, repair: boolean): Outcome {
  const { context } = row;
  if (!context) return "unverified";
  const readings = [transcript.text, ...(transcript.alternatives ?? [])];
  if ("matcher" in context) {
    if (context.matcher !== "kit") return hearSpecial(context, row, readings);
    const options = context.options.map(({ id, text }) => ({ key: id, sentence: { en: text } }));
    const matcher = learnerTurn(options, context.accept ?? {});
    const expected = matcher.read(row.text, false).answer?.key;
    const heard = readLearnerTurn(matcher.read, readings, repair)?.key;
    return !expected ? "unverified" : !heard ? "rejected" : heard === expected ? "accepted" : "different";
  }
  const sit = SITUATION_BY_ID[row.situation];
  const momentId = JSON.stringify([sit.id, context.seed, context.visits, context.sim, context.gender, context.prefix]);
  let conv = moments.get(momentId);
  if (!conv) {
    conv = restore(sit, context);
    moments.set(momentId, conv);
  }
  if (polarityChoices(transcript.text, readings.slice(1)).length) return "rejected";
  const chosen = readings.length === 1 ? transcript.text : bestReading(conv.nlu, conv.expectedIntents(), transcript.text, readings.slice(1));
  const candidates = repair && sameNegation(readings) ? optionsAt(conv, context.gender, [chosen, ...readings.filter((text) => text !== chosen).slice(0, 3)], context.chosen) : undefined;
  const read = (text: string, offered?: typeof candidates) => {
    if (conv.awaitingSoundConfirmation) {
      const out = restore(sit, context).input(text, offered, spanish);
      return out.understood && !out.checking && !out.checkNo ? out.parse : undefined;
    }
    const { res, fix } = conv.matchInput(text, offered, spanish);
    return res.ok && !fix ? res.best : undefined;
  };
  const expected = read(row.text);
  if (!expected) return "unverified";
  const heard = read(chosen, candidates);
  if (!heard) return "rejected";
  if (signature(expected) !== signature(heard)) return "different";
  return "accepted";
}

const recognizer = process.argv[2];
if (!["whisper", "soundalike", "chrome"].includes(recognizer)) {
  console.error("Usage: judge.ts whisper|soundalike|chrome [LIST.json] [TRANSCRIPTS.json]");
  process.exit(2);
}
const all = process.argv.includes("--all");
const rule = !process.argv.includes("--rule-off");
const positional = process.argv.slice(3).filter((arg) => !arg.startsWith("--"));
const list = readJson<LearnerLine[]>(positional[0] ?? path.join(output, `${town}-${all ? "all-" : ""}list.json`));
const transcripts = readJson<Transcript[]>(positional[1] ?? path.join(output, `${town}-${recognizer}-transcripts.json`));
const entries = new Map<string, Transcript[]>();
for (const transcript of transcripts) {
  const current = entries.get(transcript.audioKey) ?? [];
  current.push(transcript);
  entries.set(transcript.audioKey, current);
}
const cache = new Map<string, Pick<Result, "before" | "after">>();
const lines = list.map((row) => {
  const results: Result[] = (entries.get(row.audioKey) ?? []).map((transcript) => {
    const key = JSON.stringify([row.situation, row.text, row.context, transcript.text, transcript.alternatives, transcript.error]);
    let match = cache.get(key);
    if (!match) {
      const before = transcript.error ? "unverified" : outcome(row, transcript, false);
      match = { before, after: !rule || before === "accepted" || transcript.error ? before : outcome(row, transcript, true) };
      cache.set(key, match);
    }
    const distance = levenshtein(normalized(row.text), normalized(transcript.text));
    return { heard: transcript.text, ...match, distance, ...(transcript.error ? { error: transcript.error } : {}) };
  });
  return { ...row, results };
});

function summarize(scope: boolean) {
  const selected = lines.filter(({ inScope }) => inScope === scope);
  let tested = 0, before = 0, after = 0, variants = 0, failedVariantsBefore = 0, failedVariantsAfter = 0, unverified = 0;
  const examples: Example[] = [];
  const failed = (value: Outcome) => value === "different" || value === "rejected";
  for (const { results, situation, id, text, audioKey, inScope } of selected) {
    const checks = results.filter((result) => result.before !== "unverified");
    if (!checks.length) {
      if (results.length) unverified++;
      continue;
    }
    tested++;
    variants += checks.length;
    failedVariantsBefore += checks.filter((result) => failed(result.before)).length;
    failedVariantsAfter += checks.filter((result) => failed(result.after)).length;
    if (checks.some((result) => failed(result.before))) before++;
    if (checks.some((result) => failed(result.after))) after++;
    for (const check of checks) if (failed(check.after)) examples.push({ ...check, situation, id, text, audioKey, inScope });
  }
  examples.sort((a, b) => Number(b.after === "different") - Number(a.after === "different") || b.distance - a.distance);
  const uniqueExamples = [...new Map(examples.map((example) => [JSON.stringify([example.situation, example.text, example.heard]), example])).values()];
  return { listed: selected.length, localClips: new Set(selected.filter((row) => row.clip).map((row) => row.audioKey)).size,
    missing: selected.filter((row) => !row.clip).length,
    remoteOnly: selected.filter((row) => row.missing === "remote-only").length,
    recorded: new Set(selected.filter((row) => row.clip && row.results.some((result) => !result.error)).map((row) => row.audioKey)).size,
    tested, variants, before, after, failedVariantsBefore, failedVariantsAfter, unverified, worst: uniqueExamples.slice(0, 20) };
}
const summary = { inScope: summarize(true), older: summarize(false) };
const file = path.join(output, `${town}-${recognizer}${rule ? "" : "-rule-off"}.json`);
writeJson(file, { town, recognizer, rule, summary, lines });
console.log(JSON.stringify({ town, recognizer, file, ...summary }, null, 2));
