import { contextPair, contextTokens } from "../../content/phrase-context-key";
import type { Choice, Pool } from "./words";
import { EDITION } from "../../edition";
import en from "../../editions/es/content/phrases/ride-translations.pc-en.json";
import lt from "../../editions/es/content/phrases/ride-translations.pc-lt.json";

const spanishDeck = EDITION.helper === "lt" ? lt : en;
const deck = EDITION.id === "es" ? spanishDeck : undefined;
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

export function reviewedRidePhrase(id: string) {
  return !deck || phrases.has(id);
}

export function reviewedRideWords(pool: Pool): Pool {
  if (!deck) return pool;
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
