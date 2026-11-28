import { EDITION } from "../../edition";
import { offeredAnswer, sameNegation } from "../../convo/offeredAnswer";
import { foldAccents, tokenizeInput } from "../../convo/normalize";
import type { Verdict } from "../../convo/speech";
import { compareRepeat } from "../../convo/suggest";

/** Match complete utterances for an authored learner turn, including short or numeric alternatives. */
export function learnerTurn<T extends { key: string; sentence: { en: string } }>(options: T[], accept: Readonly<Record<string, readonly string[]>>) {
  // Fold accents before the language pack can use them to mark verb forms.
  const variantsOf = (text: string) => tokenizeInput(foldAccents(text)).variants.filter((tokens) => tokens.length);
  const entries = options.flatMap((option) => [option.sentence.en, ...(accept[option.key] ?? [])]
    .map((phrase) => ({ option, phrase, variants: variantsOf(phrase) })));
  const phrases = [...new Set(entries.map(({ phrase }) => phrase))];
  const offered = entries.map(({ option, phrase }) => ({
    en: phrase, say: phrase, nat: "", units: [], repairable: phrase === option.sentence.en,
  }));
  function read(text: string, repair = true): { answer: T | undefined; verdict: Verdict } {
    const heard = variantsOf(text);
    let answer: T | undefined;
    let prefix = false;
    for (const { option, variants } of entries) for (const expected of variants) for (const words of heard) {
      if (words.length > expected.length || !words.every((word, i) => word === expected[i])) continue;
      if (words.length === expected.length) answer ??= option;
      else prefix = true;
    }
    if (!answer && !prefix && repair) {
      const target = offeredAnswer(text, offered, () => true, EDITION.id === "es");
      if (target) answer = options.find((option) => option.sentence.en === target.en);
    }
    return { answer, verdict: answer ? (prefix ? "open" : "complete") : prefix ? "prefix" : "none" };
  }
  return { phrases, read };
}

export function bestAnswer<T>(options: T[], phrase: (option: T) => string, heard: string[]) {
  let best: { option: T; score: number } | null = null;
  for (const text of heard) for (const option of options) {
    const score = compareRepeat(phrase(option), text).score;
    if (!best || score > best.score) best = { option, score };
  }
  return best;
}

export function surfAnswer<T>(options: T[], phrase: (option: T) => string, heard: string[]): T | undefined {
  const top = bestAnswer(options, phrase, heard);
  return top && top.score >= (options.length === 1 ? 0.6 : 0.75) ? top.option : undefined;
}

/** Recognized alternatives keep priority over an inferred reading. */
export function readLearnerTurn<T extends { key: string }>(
  read: (text: string, repair?: boolean) => { answer: T | undefined },
  readings: string[],
  repair = true,
): T | undefined {
  for (const text of readings) {
    const exact = read(text, false).answer;
    if (exact) return exact;
  }
  if (!repair || !sameNegation(readings)) return;
  const fixes = readings.flatMap((text) => {
    const answer = read(text, true).answer;
    return answer ? [answer] : [];
  });
  if (fixes.every((answer) => answer.key === fixes[0].key)) return fixes[0];
}
