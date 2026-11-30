import { readFileSync } from "node:fs";
import path from "node:path";
import { surfaceTokens, levenshtein } from "../../src/convo/normalize";
import { output, readIfPresent, readJson, root, spanish, town, writeJson, type LearnerLine, type Transcript } from "./paths";

const all = process.argv.includes("--all");
const reportList = process.argv.find((arg) => arg.startsWith("--list="))?.slice("--list=".length);
const list = readJson<LearnerLine[]>(reportList ?? path.join(output, `${town}-${all ? "all-" : ""}list.json`));
const dictionary = readJson<Record<string, string[]>>(path.join(root, "tools/data/cmudict.json"));
const wordTokens = (text: string) => text.toLowerCase().replace(/’/g, "'").match(/[\p{L}]+(?:'[\p{L}]+)*/gu) ?? [];
const negatives = new Set(["no", "not", "never", "nunca", "nada", "ni", "nadie", "jamás", "jamas", "tampoco", "cannot"]);
const negative = (word: string) => negatives.has(word) || word.endsWith("n't");
const vocabulary = new Set(list.flatMap(({ text }) => wordTokens(text)));
const systemWords = new Set(readFileSync("/usr/share/dict/words", "utf8").split(/\r?\n/).filter((word) => /^[a-z]+$/.test(word)));
// CMU includes surnames and recognition-like phonetic spellings. Require an ordinary lexical root
// as well. Inflections and possessives stay eligible when their root is a dictionary word.
function englishWord(word: string): boolean {
  if (systemWords.has(word)) return true;
  if (word.endsWith("'s") && systemWords.has(word.slice(0, -2))) return true;
  const roots = [word.replace(/s$/, ""), word.replace(/es$/, ""), word.replace(/ies$/, "y"),
    word.replace(/ed$/, ""), word.replace(/d$/, ""), word.replace(/ing$/, ""), word.replace(/ing$/, "e")];
  return roots.some((base) => base !== word && base.length >= 2 && systemWords.has(base));
}

const phoneIndex = new Map<string, Set<string>>();
const alphabet = new Set<string>();
const phonesOf = (word: string) => dictionary[word] ?? [];
for (const [word, pronunciations] of Object.entries(dictionary)) {
  if (!/^[a-z]+(?:'s)?$/.test(word) || !englishWord(word) || negative(word)) continue;
  for (const pronunciation of pronunciations) {
    const phones = pronunciation.replace(/[012]/g, "").split(" ");
    phones.forEach((phone) => alphabet.add(phone));
    const key = phones.join(" ");
    let bucket = phoneIndex.get(key);
    if (!bucket) phoneIndex.set(key, bucket = new Set());
    bucket.add(word);
  }
}

function english(word: string) {
  const candidates = new Map<string, { word: string; phones: number; source: string }>();
  const pronunciations = phonesOf(word).length ? phonesOf(word) : word.endsWith("'s") ?
    phonesOf(word.slice(0, -2)).map((p) => p + " z") : [];
  const add = (phones: string[], distance: number) => {
    for (const candidate of phoneIndex.get(phones.join(" ")) ?? []) {
      if (candidate === word || negative(candidate)) continue;
      const old = candidates.get(candidate);
      if (!old || distance < old.phones) candidates.set(candidate, { word: candidate, phones: distance, source: "CMU + Webster lexical root" });
    }
  };
  for (const pronunciation of pronunciations) {
    const phones = pronunciation.replace(/[012]/g, "").split(" ");
    add(phones, 0);
    if (phones.length < 3) continue;
    for (let i = 0; i < phones.length; i++) {
      add(phones.filter((_, index) => i !== index), 1);
      for (const phone of alphabet) add(phones.map((value, index) => index === i ? phone : value), 1);
    }
    for (let i = 0; i <= phones.length; i++) for (const phone of alphabet) add([...phones.slice(0, i), phone, ...phones.slice(i)], 1);
  }
  const ordered = [...candidates.values()].sort((a, b) => a.phones - b.phones ||
    Number(vocabulary.has(b.word)) - Number(vocabulary.has(a.word)) ||
    levenshtein(word, a.word) - levenshtein(word, b.word) || a.word.localeCompare(b.word));
  const plain = word.replace(/'/g, "");
  const cluster = ordered.filter((entry) => {
    const candidate = entry.word.replace(/'/g, "");
    return entry.phones === 1 && /^[pbtdkg][rl]/.test(plain) &&
      (candidate === plain.slice(1) || candidate.slice(1) === plain.slice(1));
  });
  return [...new Map([...ordered.filter((entry) => entry.phones === 0).slice(0, 3),
    ...(process.argv.includes("--broad-neighbours") ? ordered.filter((entry) => entry.phones === 1).slice(0, 2) : []), ...cluster].map((entry) => [entry.word, entry])).values()];
}

// These are real Spanish words. Keep a finite, reviewable lexicon for the Mexican spelling
// confusions instead of manufacturing strings by changing b/v, ll/y or a final s.
const spanishPairs = [
  ["hola", "ola"], ["tubo", "tuvo"], ["vaca", "baca"], ["vacas", "bacas"], ["vaya", "valla", "baya"], ["vayas", "vallas", "bayas"],
  ["haya", "halla", "aya"], ["hayas", "hallas", "ayas"], ["calló", "cayó"], ["callo", "cayo"],
  ["callos", "cayos"], ["gallo", "gayo"], ["gallos", "gayos"], ["casa", "caza"], ["casas", "cazas"],
  ["cocer", "coser"], ["ciento", "siento"], ["cien", "sien"], ["sede", "cede"],
  ["hecho", "echo"], ["hecha", "echa"], ["hechos", "echos"], ["hechas", "echas"],
  ["hora", "ora"], ["horas", "oras"], ["hasta", "asta"], ["honda", "onda"],
  ["bello", "vello"], ["bienes", "vienes"], ["botar", "votar"], ["bota", "vota"],
  ["barón", "varón"], ["rebelar", "revelar"], ["sabia", "savia"], ["hierba", "hierva"],
];
const pairWords = new Set(spanishPairs.flat());
function mexicanSpanish(word: string) {
  const candidates = new Set(spanishPairs.filter((pair) => pair.includes(word)).flat().filter((candidate) => pairWords.has(candidate)));
  // A dropped /s/ is a plausible transcription only when the result is itself an authored word.
  const singular = word.replace(/s$/, "");
  if (singular !== word && vocabulary.has(singular)) candidates.add(singular);
  return [...candidates].filter((candidate) => candidate !== word && !negative(candidate)).map((candidate) => ({
    word: candidate, phones: candidate === singular ? 1 : 0,
    source: candidate === singular ? "Spanish authored word, final /s/ deletion" : "Spanish lexical homophone pair",
  }));
}

type Judged = { lines: { audioKey: string; results: { after: string }[] }[] };
const broken = new Set<string>();
const report = readIfPresent<Judged>(path.join(output, `${town}-whisper.json`), { lines: [] });
for (const line of report.lines) if (line.results.some(({ after }) => after === "different" || after === "rejected")) broken.add(line.audioKey);
const neighbors = new Map<string, ReturnType<typeof english>>();
const result = new Map<string, Transcript & { substitution: { from: string; to: string; phonemeDistance: number; source: string } }>();
for (const { audioKey, text, options } of list) {
  const normalized = (value: string) => surfaceTokens(value).join(" ");
  const others = new Set(options.filter((option) => normalized(option) !== normalized(text)).map(normalized));
  if (broken.has(audioKey)) continue;
  for (const token of text.matchAll(/[\p{L}]+(?:['’][\p{L}]+)*/gu)) {
    const word = token[0].toLowerCase().replace(/’/g, "'");
    if (negative(word)) continue;
    if (!neighbors.has(word)) neighbors.set(word, spanish ? mexicanSpanish(word) : english(word));
    for (const candidate of neighbors.get(word) ?? []) {
      const heard = text.slice(0, token.index) + candidate.word + text.slice(token.index + token[0].length);
      if (others.has(normalized(heard))) continue;
      result.set(audioKey + "|" + heard, { audioKey, text: heard,
        substitution: { from: word, to: candidate.word, phonemeDistance: candidate.phones, source: candidate.source } });
    }
  }
}
const file = process.argv.find(arg => arg.startsWith("--out="))?.slice(6) ?? path.join(output, `${town}-soundalike-transcripts.json`);
writeJson(file, [...result.values()]);
console.log(`${town}: ${result.size} real-word variants for ${new Set([...result.values()].map((row) => row.audioKey)).size} clip keys → ${file}`);
