import path from "node:path";
import { surfaceTokens } from "../../src/convo/normalize";
import { specificKey, specificOfferedAnswer } from "../../src/convo/specificForms";
import { assess } from "./matcher";
import { output, readIfPresent, readJson, root, spanish, town, writeJson, type LearnerLine } from "./paths";

const report = readJson<{ lines: (LearnerLine & { results: { heard: string; afterForms: string; substitution?: { from: string; to: string; phonemeDistance: number; source: string } }[] })[] }>(path.join(output, `${town}-soundalike.json`));
const content = path.join(root, "src/content");
const kit = readJson<Record<string, Record<string, string[]>>>(path.join(content, "kit-hear-forms.json"));
const caveFile = path.join(content, "cave-hear-forms.json");
const cave = readIfPresent<Record<string, string[]>>(caveFile, {});
const surf = readJson<Record<string, string[]>>(path.join(content, "surf-hear-forms.json"));
const billiards = readJson<Record<string, string>>(path.join(content, "billiards-hear-forms.json"));
const manifestFile = path.join(root, "tools/hear-check/forms.json");
const manifest = readJson<Record<string, unknown>[]>(manifestFile);
const seen = new Set<string>();
const ambiguousWords = new Set<string>();
let added = 0;
for (const row of report.lines) {
  if (!row.inScope || !row.context || !("matcher" in row.context)) continue;
  for (const result of row.results) {
    if (town === "pc" && row.context.matcher === "cave") continue;
    if (!["rejected", "different"].includes(result.afterForms) || !result.substitution) continue;
    const unique = JSON.stringify([row.situation, row.text, result.heard]);
    if (seen.has(unique)) continue;
    seen.add(unique);
    if (assess(row, { audioKey: row.audioKey, text: result.heard }, { rule: true, forms: true }).outcome === "accepted") continue;
    const options = row.context.options.map(({ text }) => ({ en: text, nat: "", say: text, units: [], repairable: true }));
    const proposed = { [row.situation]: { [specificKey(row.text)]: [specificKey(result.heard)] } };
    if (!specificOfferedAnswer(row.situation, result.heard, options, spanish, proposed)) continue;
    let variants: string[] | undefined;
    let option = row.context.options.find(({ text }) => text === row.text)?.id;
    if (row.context.matcher === "kit" && option) variants = (kit[row.situation] ??= {})[option] ??= [];
    else if (row.context.matcher === "cave") variants = cave[surfaceTokens(row.text).join(" ")] ??= [];
    else if (row.context.matcher === "surf") variants = surf[row.text] ??= [];
    else if (row.context.matcher === "billiards") {
      const { from, to, phonemeDistance } = result.substitution;
      // Structured calls permit exact homophones, preserving the called ball and pocket.
      if (phonemeDistance !== 0 || ambiguousWords.has(to)) continue;
      if (billiards[to] && billiards[to] !== from) { delete billiards[to]; ambiguousWords.add(to); continue; }
      if (billiards[to] === from) continue;
      billiards[to] = from;
      option = "call:*";
    }
    if (variants) {
      const heard = row.context.matcher === "cave" ? surfaceTokens(result.heard).join(" ") : result.heard;
      if (variants.includes(heard)) continue;
      variants.push(heard);
    } else if (row.context.matcher !== "billiards") continue;
    manifest.push({ situation: row.situation, option, form: result.heard,
      evidence: `Scoped ${row.context.matcher} dictionary form: ${result.substitution.from} → ${result.substitution.to}; phoneme distance ${result.substitution.phonemeDistance}.` });
    added++;
  }
}
writeJson(path.join(content, "kit-hear-forms.json"), kit);
if (town === "mh") writeJson(caveFile, cave);
writeJson(path.join(content, "surf-hear-forms.json"), surf);
writeJson(path.join(content, "billiards-hear-forms.json"), billiards);
writeJson(manifestFile, manifest);
console.log(JSON.stringify({ town, added, billiards, ambiguousWords: [...ambiguousWords] }));
