import { EDITION } from "../../edition";
import { foldAccents, tokenizeInput, tokenSimilarity, type Tokens } from "../../convo/normalize";
import { wholeSoundalike } from "../../convo/soundalike";
import type { Verdict } from "../../convo/speech";

export type SayItTarget = { phrases: string[]; lang?: string; evaluate(text: string): Verdict };
export type SayItBonus = SayItTarget & { available?(): boolean; onAward?(): void };

function cueForms(text: string): Tokens[] {
  if (EDITION.id === "es") return tokenizeInput(foldAccents(text)).variants.flatMap((words) => {
    const bare = words[0] === "mira" ? words.slice(1)
      : (words[0] === "eso" || words[0] === "esto") && words[1] === "es" ? words.slice(2)
      : words[0] === "es" ? words.slice(1) : words;
    const noArticle = /^(el|la|los|las|un|una|unos|unas)$/.test(bare[0]) ? bare.slice(1) : bare;
    return [words, bare, noArticle].filter((tokens) => tokens.length);
  });
  return tokenizeInput(text).variants.flatMap((words) => {
    const bare = words[0] === "it" && words[1] === "is" ? words.slice(2) : words;
    const noArticle = /^(a|an|the)$/.test(bare[0]) ? bare.slice(1) : bare;
    return [words, bare, noArticle];
  });
}

/** A whole word or phrase, allowing a spoken lead-in and the conversation's pronunciation variants. */
export function sayItWords(phrases: string[], otherAnswers: string[] = []): SayItTarget {
  const expected = phrases.flatMap(cueForms).filter((words) => words.length);
  const others = new Set(otherAnswers.flatMap(cueForms).map((words) => words.join(" ")));
  const same = (heard: Tokens, target: Tokens) => heard.every((word, i) => tokenSimilarity(word, target[i]) >= 0.9);
  return {
    phrases,
    evaluate(text) {
      const forms = cueForms(text);
      for (const heard of forms) {
        const phrase = heard.join(" ");
        if (others.has(phrase)) continue;
        if (expected.some((target) => (heard.length === target.length && same(heard, target))
          || wholeSoundalike(phrase, target.join(" ")))) return "complete";
      }
      return forms.some((heard) => expected.some((target) => heard.length < target.length && same(heard, target)))
        ? "prefix" : "none";
    },
  };
}
