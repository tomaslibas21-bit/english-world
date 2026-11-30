import path from "node:path";
import { surfaceTokens, levenshtein } from "../../src/convo/normalize";
import { auditedForms } from "./forms";
import { assess, type Outcome } from "./matcher";
import { output, readIfPresent, readJson, town, writeJson, type LearnerLine, type Transcript } from "./paths";
const normalized = (text: string) => surfaceTokens(text).join(" ");
type Assessment = ReturnType<typeof assess>;

const recognizer = process.argv[2];
if (!["whisper", "soundalike"].includes(recognizer)) throw new Error("Usage: judge.ts whisper|soundalike [LIST.json] [TRANSCRIPTS.json] [--rule-off] [--forms-off] [--out=FILE]");
const rule = !process.argv.includes("--rule-off");
const forms = !process.argv.includes("--forms-off");
const positional = process.argv.slice(3).filter((arg) => !arg.startsWith("--"));
let list = readJson<LearnerLine[]>(positional[0] ?? path.join(output, `${town}-${process.argv.includes("--all") ? "all-" : ""}list.json`));
const onlyKeys = process.argv.find((arg) => arg.startsWith("--keys="))?.slice("--keys=".length).split(",");
if (onlyKeys) list = list.filter((row) => onlyKeys.includes(row.audioKey));
const defaultTranscripts = `${town}-${recognizer === "whisper" ? "whisper-clean" : recognizer}-transcripts.json`;
const transcripts = readJson<Transcript[]>(positional[1] ?? path.join(output, defaultTranscripts));
const entries = new Map<string, Transcript[]>();
for (const transcript of transcripts) {
  const bucket = entries.get(transcript.audioKey) ?? [];
  bucket.push(transcript); entries.set(transcript.audioKey, bucket);
}
const classifications = readIfPresent<{ failures: { audioKey: string; expected: string; category: string; evidence: string }[] }>(path.join(output, `${town}-whisper-classifications.json`), { failures: [] });
const cache = new Map<string, Assessment[]>();
const lines = list.map((row, index) => {
  if (process.argv.includes("--progress") && index % 100 === 0) process.stderr.write(`${town} ${recognizer}: ${index}/${list.length} rows\n`);
  const results = (entries.get(row.audioKey) ?? []).map((transcript) => {
    const key = JSON.stringify([row.situation, row.text, row.context, row.options, transcript.text, transcript.alternatives, transcript.error]);
    let checks = cache.get(key);
    if (!checks) {
      const before = assess(row, transcript, { rule: false, forms: false });
      const afterRule = rule ? assess(row, transcript, { rule: true, forms: false }) : before;
      const hasForms = auditedForms.some((entry) => entry.situation === row.situation);
      const afterForms = forms && hasForms ? assess(row, transcript, { rule, forms: true }) : afterRule;
      checks = [before, afterRule, afterForms]; cache.set(key, checks);
    }
    const classification = classifications.failures.find((item) => item.audioKey === row.audioKey && normalized(item.expected) === normalized(row.text));
    return { heard: transcript.text, before: checks[0].outcome, afterRule: checks[1].outcome,
      afterForms: checks[2].outcome, after: checks[2].outcome, distance: levenshtein(normalized(row.text), normalized(transcript.text)),
      details: checks[2], ...(classification ? { category: classification.category, evidence: classification.evidence } : {}),
      ...(transcript.substitution ? { substitution: transcript.substitution } : {}),
      ...(transcript.error ? { error: transcript.error } : {}) };
  });
  return { ...row, results };
});
const failed = (outcome: Outcome) => outcome === "different" || outcome === "rejected";
function summarize(inScope: boolean) {
  const selected = lines.filter((row) => row.inScope === inScope);
  const tested = selected.filter((row) => row.results.some((result) => result.before !== "unverified"));
  const failures = (stage: "before" | "afterRule" | "afterForms") => tested.filter((row) => row.results.some((result) => failed(result[stage]))).length;
  const variants = tested.flatMap((row) => row.results.filter((result) => result.before !== "unverified"));
  const examples = tested.flatMap((row) => row.results.filter((result) => failed(result.after)).map((result) => ({
    situation: row.situation, id: row.id, audioKey: row.audioKey, text: row.text, ...result,
  }))).sort((a, b) => Number(b.after === "different") - Number(a.after === "different") || b.distance - a.distance);
  const unique = [...new Map(examples.map((example) => [JSON.stringify([example.situation, example.text, example.heard]), example])).values()];
  const lineGroups = new Map<string, typeof tested>();
  for (const row of tested) {
    const id = JSON.stringify([row.situation, normalized(row.text)]);
    const group = lineGroups.get(id) ?? [];
    group.push(row); lineGroups.set(id, group);
  }
  const learnerFailures = (stage: "before" | "afterRule" | "afterForms") => [...lineGroups.values()]
    .filter((group) => group.some((row) => row.results.some((result) => failed(result[stage])))).length;
  return { learnerLinesTested: lineGroups.size, learnerFailuresBefore: learnerFailures("before"),
    learnerFailuresAfterRule: learnerFailures("afterRule"), learnerFailuresAfterForms: learnerFailures("afterForms"),
    listed: selected.length, localClips: new Set(selected.filter((row) => row.clip).map((row) => row.audioKey)).size,
    recorded: new Set(selected.filter((row) => row.results.some((result) => !result.error)).map((row) => row.audioKey)).size,
    tested: tested.length, variants: variants.length, before: failures("before"), afterRule: failures("afterRule"), afterForms: failures("afterForms"), after: failures("afterForms"),
    failedVariantsBefore: variants.filter((v) => failed(v.before)).length, failedVariantsAfterRule: variants.filter((v) => failed(v.afterRule)).length,
    failedVariantsAfter: variants.filter((v) => failed(v.after)).length, unverified: selected.filter((row) => row.results.length && row.results.every((r) => r.before === "unverified")).length,
    untested: selected.filter((row) => !row.results.length).length, worst: unique.slice(0, 20) };
}
const summary = { inScope: summarize(true), older: summarize(false) };
const destination = process.argv.find((arg) => arg.startsWith("--out="))?.slice("--out=".length);
const file = destination ?? path.join(output, `${town}-${recognizer}${!rule ? "-rule-off" : ""}${!forms ? "-forms-off" : ""}.json`);
writeJson(file, { town, recognizer, rule, forms, summary, lines });
console.log(JSON.stringify({ town, recognizer, file, ...summary }, null, 2));
