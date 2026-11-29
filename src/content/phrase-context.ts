import type { Sentence } from "../convo/compose";
import { EDITION } from "../edition";
import en from "../editions/es/content/phrases/context-tags.pc-en.json";
import lt from "../editions/es/content/phrases/context-tags.pc-lt.json";

export type ContextKind = "lit" | "usual";
export type ContextTag = { needsContext: true; kind: ContextKind; hint?: string };
export type ContextDecision = ContextTag | { base: string } | { drop: true };
export type ContextIndex = {
  byKey: Record<string, ContextDecision>;
  byPair: Record<string, string>;
  byText?: Record<string, string | null>;
};

import { contextPair, contextTextPair } from "./phrase-context-key";

const index: ContextIndex = EDITION.id === "es" ? (EDITION.helper === "lt" ? lt : en) as ContextIndex : { byKey: {}, byPair: {} };

export function phraseContext(target: string, shown: string, key?: string): ContextDecision | undefined {
  if (key && Object.hasOwn(index.byKey, key)) return index.byKey[key];
  const pairKey = index.byPair[contextPair(target, shown)];
  if (!pairKey) return;
  const exact = index.byText?.[contextTextPair(target, shown)];
  return exact === null ? undefined : index.byKey[exact ?? pairKey];
}

export function dropsPhrase(target: string, shown: string): boolean {
  const decision = phraseContext(target, shown);
  return !!decision && "drop" in decision;
}

/** The gloss a game can safely show on its own, or null when the item needs its conversation. */
export function standaloneGloss(target: string, shown: string, key?: string): string | null {
  const decision = phraseContext(target, shown, key);
  return decision ? "base" in decision ? decision.base : null : shown;
}

/** Use with fixed sets of pairs, before drawing prompts or distractors. */
export function standalonePairs<T extends { en: string; lt: string }>(pairs: readonly T[]): T[] {
  return pairs.flatMap((pair) => {
    const lt = standaloneGloss(pair.en, pair.lt);
    return lt === null ? [] : [lt === pair.lt ? pair : { ...pair, lt }];
  });
}

export function standaloneSentence(sentence: Sentence): Sentence | null {
  const nat = standaloneGloss(sentence.en, sentence.nat);
  if (nat === null) return null;
  if (nat === sentence.nat) return sentence;
  return { ...sentence, nat, units: [{ en: sentence.en, lt: nat }] };
}
