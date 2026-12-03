import HOMOPHONES from "./homophones.json";
import type { Sentence } from "./compose";
import { foldAccents, NEGATION_TOKENS, tokenizeInput } from "./normalize";
import { soundKey } from "./soundalike";
import { pickSuggestions, rankAnswers } from "./suggest";

export type PickedChoice = { slot: string; option: string; hintId: string; intent?: string };
export type OfferedAnswer = Sentence & { repairable: boolean; picked?: PickedChoice };

const NEGATIVE = new Set([...NEGATION_TOKENS, "not", "no", "never", "nunca", "nada", "ni", "jamas", "nadie", "tampoco", "cannot"]);
const negative = (word: string) => NEGATIVE.has(foldAccents(word)) || word.endsWith("n't") || /^(?:is|are|was|were|do|does|did|has|have|had|ca|could|wo|would|sha|should|must|need|might|ai)n'?t$/.test(word);
const NUMBER_WORDS = new Set([
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez",
]);
const number = (word: string) => /\p{N}/u.test(word) || NUMBER_WORDS.has(word);
const words = (text: string) => text.toLowerCase().normalize("NFC").replace(/[’‘ʼ]/g, "'").match(/[\p{L}\p{N}]+(?:'[\p{L}]+)*/gu) ?? [];

/** Uncertain polarity across the recognizer's readings keeps the usual confirmation behavior. */
export function sameNegation(readings: readonly string[]): boolean {
  const signature = (text: string) => words(text).filter(negative).join(" ");
  const first = signature(readings[0] ?? "");
  return readings.every((reading) => signature(reading) === first);
}

export function spanishSoundKey(word: string): string {
  return foldAccents(word.replace(/ñ/g, "\0")).replace(/\0/g, "ñ")
    .replace(/h/g, "").replace(/v/g, "b").replace(/ll/g, "y")
    .replace(/c(?=[ei])/g, "s").replace(/z/g, "s").replace(/s$/, "");
}

/** Compare one changed word, retaining the information lost by the rough sound keys where possible. */
export function offeredWordsSoundAlike(heard: string, model: string, spanish: boolean): boolean {
  if (negative(heard) || negative(model) || number(heard) || number(model)) return false;
  if (spanish) {
    const key = spanishSoundKey(model);
    return key.length >= 2 && spanishSoundKey(heard) === key;
  }
  // Exact CMU homophones retain evidence lost by short or differently spelled sound keys.
  if ((HOMOPHONES as Record<string, string[]>)[model]?.includes?.(heard)) return true;
  // An unstressed article can be segmented with a stop by the recognizer.
  if (model === "a" && /^a[dt]$/.test(heard)) return true;
  const h = foldAccents(heard).replace(/'/g, ""), m = foldAccents(model).replace(/'/g, "");
  const hk = soundKey(h), mk = soundKey(m);
  if (hk.length >= 2 && hk === mk) return true;
  // A stop can be lost before the liquid in an initial cluster: "pride's" → "rides".
  return h.length >= 4 && (m.replace(/^[pbtdkg](?=[rl])/, "") === h || h.replace(/^[pbtdkg](?=[rl])/, "") === m);
}

function differences(heard: string[], model: string[]): number {
  if (heard.length !== model.length) return Infinity;
  return heard.reduce((count, word, i) => count + Number(word !== model[i]), 0);
}

/** The same ranked option the pick list would put first, with ordered phonetic evidence and room
 *  between it and every other offered wording. A set of one still needs nearly all its words. */
export function offeredAnswer(
  heard: string, candidates: readonly OfferedAnswer[], understands: (en: string) => boolean, spanish: boolean,
): OfferedAnswer | undefined {
  const heardWords = words(heard);
  if (heardWords.length < 4) return;
  const possible = candidates.flatMap((candidate) => {
    if (!candidate.repairable) return [];
    const model = words(candidate.en);
    const changed = differences(heardWords, model);
    if (changed < 1 || changed > 2 || changed > model.length / 4) return [];
    if (!heardWords.every((word, i) => word === model[i] || offeredWordsSoundAlike(word, model[i], spanish))) return [];
    return [{ candidate, model, changed }];
  });
  if (possible.length !== 1) return;
  const [{ candidate: target, model, changed }] = possible;
  const literal = new Set(tokenizeInput(heard).variants.map((variant) => variant.join(" ")));
  if (candidates.some(({ en }) => tokenizeInput(en).variants.some((variant) => literal.has(variant.join(" "))))) return;
  for (const other of candidates) {
    const otherWords = words(other.en);
    if (differences(otherWords, model) === 0) continue;
    if (differences(heardWords, otherWords) <= changed) return;
  }
  const ranked = rankAnswers([heard], [...candidates]);
  const [first] = pickSuggestions(ranked, understands, 1);
  if (!first || ranked[0] !== first || first.s.en !== target.en) return;
  const second = ranked.find(({ s }) => differences(words(s.en), model) !== 0);
  if (second && first.score - second.score < 0.10) return;
  return target;
}
