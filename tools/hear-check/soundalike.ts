import path from "node:path";
import { offeredWordsSoundAlike } from "../../src/convo/offeredAnswer";
import { levenshtein } from "../../src/convo/normalize";
import { output, readIfPresent, readJson, root, spanish, town, writeJson, type LearnerLine, type Transcript } from "./paths";

const all = process.argv.includes("--all");
const reportList = process.argv.find((arg) => arg.startsWith("--list="))?.slice("--list=".length);
const list = readJson<LearnerLine[]>(reportList ?? path.join(output, `${town}-${all ? "all-" : ""}list.json`));
const options = new Set(list.map(({ text }) => text.toLowerCase()));
type Judged = { lines: { audioKey: string; results: { before: string; after: string }[] }[] };
const broken = new Set<string>();
for (const name of ["whisper", "chrome"]) {
  const report = readIfPresent<Judged>(path.join(output, `${town}-${name}.json`), { lines: [] });
  for (const line of report.lines) {
    if (line.results.some(({ after }) => after === "different" || after === "rejected")) broken.add(line.audioKey);
  }
}

const dictionary = spanish ? {} : readJson<Record<string, string[]>>(path.join(root, "tools/data/cmudict.json"));
const stripStress = (phones: string) => phones.replace(/[012]/g, "");
const initialStop = /^(?:p|b|t|d|k|g) (?=(?:r|l) )/;
const index = new Map<string, string[]>();
for (const [word, pronunciations] of Object.entries(dictionary)) {
  if (!/^[a-z]{3,}$/.test(word)) continue;
  for (const value of pronunciations) {
    const phones = stripStress(value);
    const bucket = index.get(phones);
    if (bucket) bucket.push(word);
    else index.set(phones, [word]);
  }
}

function english(word: string): string[] {
  const source = dictionary[word] ?? (word.endsWith("'s") ? dictionary[word.slice(0, -2)]?.map((p) => p + " z") : []) ?? [];
  const exact = new Set<string>(), alternate = new Set<string>();
  for (const value of source) {
    const phones = stripStress(value);
    for (const candidate of index.get(phones) ?? []) exact.add(candidate);
    if (initialStop.test(phones)) {
      for (const candidate of index.get(phones.replace(initialStop, "")) ?? []) alternate.add(candidate);
      for (const stop of ["p", "b", "t", "d", "k", "g"]) {
        for (const candidate of index.get(stop + phones.slice(1)) ?? []) alternate.add(candidate);
      }
    }
  }
  const sorted = (set: Set<string>) => [...set]
    .filter((candidate) => candidate !== word && levenshtein(word.replace(/'/g, ""), candidate) <= 2)
    .sort((a, b) => levenshtein(a, word) - levenshtein(b, word) || a.localeCompare(b));
  const homophones = sorted(exact).slice(0, 1);
  return [...homophones, ...sorted(alternate).filter((candidate) => !homophones.includes(candidate)).slice(0, 2)];
}

function mexicanSpanish(word: string): string[] {
  return [...new Set([
    word.replace(/s$/, ""),
    word.replace(/[bv]/, (letter) => letter === "b" ? "v" : "b"),
    word.replace(/ll|y/, (letters) => letters === "ll" ? "y" : "ll"),
  ])].filter((candidate) => candidate !== word && offeredWordsSoundAlike(candidate, word, true));
}

const neighbors = new Map<string, string[]>();
const result = new Map<string, Transcript>();
for (const { audioKey, text } of list) {
  if (broken.has(audioKey)) continue;
  const tokens = [...text.matchAll(/[\p{L}]{2,}(?:['’][\p{L}]+)?/gu)];
  for (const token of tokens) {
    const word = token[0].toLowerCase().replace(/’/g, "'");
    if (!neighbors.has(word)) neighbors.set(word, spanish ? mexicanSpanish(word) : english(word));
    for (const candidate of neighbors.get(word) ?? []) {
      const heard = text.slice(0, token.index) + candidate + text.slice(token.index + token[0].length);
      if (options.has(heard.toLowerCase())) continue; // an authored answer elsewhere is poor synthetic evidence
      result.set(audioKey + "|" + heard, { audioKey, text: heard });
    }
  }
  if (!spanish && /^pride['’]s a heavy coat, and i wore it too long\.?$/i.test(text)) {
    const heard = "rides at heavy coat and I wore it too long";
    result.set(audioKey + "|" + heard, { audioKey, text: heard });
  }
}
const file = path.join(output, `${town}-soundalike-transcripts.json`);
writeJson(file, [...result.values()]);
console.log(`${town}: ${result.size} variants for ${new Set([...result.values()].map((row) => row.audioKey)).size} clip keys → ${file}`);
