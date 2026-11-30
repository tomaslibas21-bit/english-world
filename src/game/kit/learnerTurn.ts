import KIT_HEAR_FORMS from "../../content/kit-hear-forms.json";
import SURF_HEAR_FORMS from "../../content/surf-hear-forms.json";
import { offeredAnswer, sameNegation } from "../../convo/offeredAnswer";
import { surfaceTokens, tokenizeInput } from "../../convo/normalize";
import type { Verdict } from "../../convo/speech";
import { compareRepeat } from "../../convo/suggest";

export function bestAnswer<T>(options: T[], phrase: (option: T) => string, heard: string[]) {
  let best: { option: T; score: number } | null = null;
  for (const text of heard) for (const option of options) {
    const score = compareRepeat(phrase(option), text).score;
    if (!best || score > best.score) best = { option, score };
  }
  return best;
}

/** Match complete utterances for an authored learner turn, including short or numeric alternatives. */
export function learnerTurn<T extends { key: string; sentence: { en: string } }>(options: T[], accept: Readonly<Record<string, readonly string[]>>, scope?: string, forms = true) {
  const entries = options.flatMap((option) => [option.sentence.en, ...(accept[option.key] ?? []), ...(forms && scope ? ((KIT_HEAR_FORMS as Record<string, Record<string, string[]>>)[scope]?.[option.key] ?? []).filter((alias) => sameNegation([alias, option.sentence.en])) : [])]
    .map((phrase) => ({ option, phrase, variants: tokenizeInput(phrase).variants.filter((tokens) => tokens.length) })));
  const phrases = [...new Set(entries.map(({ phrase }) => phrase))];
  const literalEntries = options.map((option) => ({ option, variants: tokenizeInput(option.sentence.en).variants.filter((tokens) => tokens.length) }));
  // The pick list contains offered options; accepted aliases belong to those same options.
  const offered = options.map(({ sentence }) => ({
    en: sentence.en, say: sentence.en, nat: "", units: [], repairable: true,
  }));
  function read(text: string, repair = true): { answer: T | undefined; verdict: Verdict } {
    const heard = tokenizeInput(text).variants.filter((tokens) => tokens.length);
    let answer = literalEntries.find(({ variants }) => variants.some((expected) =>
      heard.some((words) => words.length === expected.length && words.every((word, i) => word === expected[i]))))?.option;
    let prefix = false;
    for (const { option, variants } of entries) for (const expected of variants) for (const words of heard) {
      if (words.length > expected.length || !words.every((word, i) => word === expected[i])) continue;
      if (words.length === expected.length) answer ??= option;
      else prefix = true;
    }
    if (!answer && !prefix && repair) {
      const target = offeredAnswer(text, offered, () => true, false);
      if (target) answer = options.find((option) => option.sentence.en === target.en);
    }
    return { answer, verdict: answer ? (prefix ? "open" : "complete") : prefix ? "prefix" : "none" };
  }
  return { phrases, read };
}

export function surfAnswer<T>(options: T[], phrase: (option: T) => string, heard: string[], forms = true): T | undefined {
  const normal = (text: string) => surfaceTokens(text).join(" ");
  const literal = options.find((option) => heard.some((text) => normal(text) === normal(phrase(option))));
  if (literal) return literal;
  if (forms) {
    const aliases = SURF_HEAR_FORMS as Record<string, string[]>;
    const candidates = options.filter((option) => Object.entries(aliases).some(([model, variants]) =>
      normal(model) === normal(phrase(option)) && heard.some((text) => sameNegation([text, model]) && variants.some((variant) => normal(variant) === normal(text)))));
    if (candidates.length === 1) return candidates[0];
  }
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
