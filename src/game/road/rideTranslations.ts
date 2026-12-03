import { contextPair, contextTokens } from "../../content/phrase-context-key";
import type { Choice, Phrase, Pool } from "./words";
import mh from "../../content/phrases/ride-translations.mh.json";

const deck = mh;
// Only reviewed lesson and card pairs enter the translation decks.
const words = new Map((deck?.words ?? []).map(({ target, helper, en, nat, units }) => [
  contextPair(target, helper),
  { en, nat, units: units.map(([en, lt, flag]) => ({ en, lt, ...(flag ? { flag } : {}) })) },
] as const));
// A newly saved card can use the corrected gloss. Give it the same reviewed units on re-entry.
for (const sentence of words.values()) {
  const key = contextPair(sentence.en, sentence.nat);
  if (!words.has(key)) words.set(key, sentence);
}
const phrases = new Set(deck?.phrases ?? []);

const phraseUnits = new Map((deck?.phraseEdits ?? []).map(({ id, units }) => [id, units] as const));

export function reviewedRidePhrase(phrase: Phrase): Phrase | undefined {
  if (!phrases.has(phrase.id)) return;
  const units = phraseUnits.get(phrase.id);
  return units ? { ...phrase, units: units.map(([en, lt]) => ({ en, lt })) } : phrase;
}

export function reviewedRideWords(pool: Pool): Pool {
  const review = <T extends Choice>(choices: readonly T[]) => choices.flatMap((word) => {
    const sentence = words.get(contextPair(word.en, word.lt));
    if (!sentence) return [];
    const say = word.clip?.say ?? sentence.en;
    if (contextTokens(say).join(" ") !== contextTokens(sentence.en).join(" ")) return [];
    const lt = sentence.nat.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
    return [{ ...word, lt, hearLt: lt, sentence: { ...sentence, say } }];
  });
  return { ...pool, words: review(pool.words), borrowed: review(pool.borrowed ?? []), reserve: review(pool.reserve ?? []) };
}
