/** Collect only scoped, unambiguous closed-line forms; open slots stay untouched. */
import path from "node:path";
import { SITUATION_BY_ID } from "../../src/content/situations";
import { specificKey, specificOfferedAnswer, type OfferedForms } from "../../src/convo/specificForms";
import { optionsAt, restore } from "./conversation";
import { intendedModels } from "./target";
import { output, readJson, root, spanish, town, writeJson, type LearnerLine } from "./paths";

const report = readJson<{ lines: (LearnerLine & { results: { heard: string; afterForms: string; substitution?: { from: string; to: string; phonemeDistance: number; source: string } }[] })[] }>(path.join(output, `${town}-soundalike.json`));
const forms = readJson<OfferedForms>(path.join(root, "src/content/offered-hear-forms.json"));
const manifestFile = path.join(root, "tools/hear-check/forms.json");
const manifest = readJson<Record<string, unknown>[]>(manifestFile);
const dryRun = process.argv.includes("--dry-run");
const moments = new Map<string, ReturnType<typeof restore>>();
const seen = new Set<string>();
const skipped: unknown[] = [];
let added = 0;
for (const row of report.lines) {
  if (!row.inScope || !row.context || "matcher" in row.context) continue;
  for (const result of row.results) {
    if (!["rejected", "different"].includes(result.afterForms) || !result.substitution) continue;
    const key = JSON.stringify([row.situation, row.text, result.heard, row.context]);
    if (seen.has(key)) continue;
    seen.add(key);
    if (!dryRun && forms[row.situation]?.[specificKey(row.text)]?.includes(specificKey(result.heard))) continue;
    const contextKey = JSON.stringify([row.situation, row.context]);
    let conv = moments.get(contextKey);
    if (!conv) { conv = restore(SITUATION_BY_ID[row.situation], row.context); moments.set(contextKey, conv); }
    const candidates = optionsAt(conv, row.context.gender, [result.heard], row.context.chosen);
    const models = intendedModels(row, candidates, true).filter((candidate) => candidate.repairable);
    if (models.length !== 1) {
      skipped.push({ situation: row.situation, expected: row.text, heard: result.heard, category: "d", reason: "Open, unavailable, or ambiguous intended offered model." });
      continue;
    }
    const model = conv.matchInput(models[0].en, undefined, spanish, false).res;
    if (!model.ok || !model.best || (!model.best.yn && !model.best.segments.some((part) => !conv.nlu.isCatchAll(part.intent)))) {
      skipped.push({ situation: row.situation, expected: row.text, heard: result.heard,
        category: "d", reason: "The intended model has no closed parse; its open catch-all remains strict." });
      continue;
    }
    const modelKey = specificKey(models[0].en), heardKey = specificKey(result.heard);
    const proposed = { [row.situation]: { [modelKey]: [heardKey] } };
    const target = specificOfferedAnswer(row.situation, result.heard, candidates, spanish, proposed);
    if (!target || specificKey(target.en) !== modelKey) {
      skipped.push({ situation: row.situation, expected: row.text, heard: result.heard,
        category: "d", reason: "Not a closed offered line, another literal choice, or phonetic ambiguity with an offered choice." });
      continue;
    }
    const group = forms[row.situation] ??= {};
    const variants = group[modelKey] ??= [];
    if (variants.includes(heardKey)) continue;
    variants.push(heardKey);
    manifest.push({ situation: row.situation, offered: models[0].en, form: result.heard,
      evidence: `Scoped dictionary form: ${result.substitution.from} → ${result.substitution.to}; phoneme distance ${result.substitution.phonemeDistance}; ${result.substitution.source}.` });
    added++;
  }
}
if (!dryRun) {
  writeJson(path.join(root, "src/content/offered-hear-forms.json"), forms);
  writeJson(manifestFile, manifest);
}
writeJson(path.join(output, `${town}-soundalike-protected.json`), skipped);
console.log(JSON.stringify({ town, dryRun, added, protected: skipped.length, situations: Object.keys(forms).length }));
