import { readFileSync } from "node:fs";
import path from "node:path";
import { soundKey } from "../../src/convo/soundalike";
import { root, writeJson } from "./paths";

const cmu = JSON.parse(readFileSync(path.join(root, "tools/data/cmudict.json"), "utf8")) as Record<string, string[]>;
const words = new Set(readFileSync("/usr/share/dict/words", "utf8").split(/\r?\n/).filter((word) => /^[a-z]+$/.test(word)));
const contractions = new Set(["i'm", "i'd", "i'll", "i've", "we're", "we've", "we'd", "we'll", "you're", "you've", "you'd", "you'll", "they're", "they've", "they'd", "they'll", "it's", "that's", "there's", "she's", "he's", "what's", "who's", "where's", "how's"]);
const negative = (word: string) => ["no", "not", "never", "cannot"].includes(word) || word.endsWith("n't");
function real(word: string) {
  if (words.has(word) || contractions.has(word)) return true;
  return [word.replace(/'s$/, ""), word.replace(/s$/, ""), word.replace(/es$/, ""), word.replace(/ies$/, "y"), word.replace(/ed$/, ""), word.replace(/d$/, ""), word.replace(/ing$/, ""), word.replace(/ing$/, "e")]
    .some((base) => base !== word && base.length >= 2 && words.has(base));
}
const groups = new Map<string, Set<string>>();
for (const [word, pronunciations] of Object.entries(cmu)) {
  if (!/^[a-z]+(?:'[a-z]+)*$/.test(word) || !real(word) || negative(word)) continue;
  for (const pronunciation of pronunciations) {
    const key = pronunciation.replace(/[012]/g, "");
    if (!groups.has(key)) groups.set(key, new Set());
    groups.get(key)!.add(word);
  }
}
const result = new Map<string, Set<string>>();
for (const group of groups.values()) for (const word of group) for (const other of group) {
  if (other === word || (soundKey(word).length >= 2 && soundKey(other).length >= 2 && soundKey(word) === soundKey(other))) continue;
  if (!result.has(word)) result.set(word, new Set());
  result.get(word)!.add(other);
}
writeJson(path.join(root, "src/convo/homophones.json"), Object.fromEntries([...result].sort().map(([word, others]) => [word, [...others].sort()])));
console.log(`${result.size} CMU words with exact homophones covering short or mismatched sound keys`);
