import { isDashGloss } from "../../state/cards";
import type { ResolvedPhrase } from "../kit/phrases";
import { wordKey } from "./wordKinds";
import type { GateWord, Phrase, Prompt, Word } from "./words";

function pair(en: string, lt: string, say = en) {
  return { en, nat: lt, say, units: [] };
}

function phraseSentence(phrase: Phrase) {
  return { ...pair(phrase.f, phrase.p), units: [...(phrase.units ?? [])] };
}

function standaloneWordSentence({ en, lt, clip, sentence }: Word) {
  // A saved vocabulary unit may still carry the whole conversation turn as its source.
  if (!sentence || wordKey(sentence.en) !== wordKey(en)) return pair(en, lt, clip.say);
  const authoredGloss = sentence.nat || sentence.units.map(({ lt }) => lt).join(" ");
  if (wordKey(authoredGloss) === wordKey(lt)) return sentence;

  const end = sentence.en.match(/[.!?…]+$/u)?.[0] ?? "";
  const nat = (/^\p{Lu}/u.test(sentence.en) ? lt.charAt(0).toUpperCase() + lt.slice(1) : lt) + end;
  const last = sentence.units.at(-1);
  if (!last) return { ...sentence, nat };
  // In a normalized noun phrase, the possessive (or article dash) stays aligned.
  // Keep the units only when the unchanged prefix identifies the remaining gloss.
  const prefix = sentence.units.slice(0, -1);
  const prefixGloss = prefix.filter(({ lt }) => !isDashGloss(lt)).map(({ lt }) => lt).join(" ");
  const initial = prefixGloss ? prefixGloss + " " : "";
  const head = nat.slice(initial.length);
  if (!nat.toLowerCase().startsWith(initial.toLowerCase()) ||
      wordKey(head).split(" ").length !== wordKey(last.lt).split(" ").length) {
    return { ...sentence, nat, units: [] };
  }
  return { ...sentence, nat, units: [...prefix, { en: last.en, lt: head }] };
}

export function resolvedGateWord(prompt: Prompt): GateWord {
  const { en, lt, situation } = prompt.word;
  const sentence = prompt.phrase ? phraseSentence(prompt.phrase)
    : prompt.gap?.full ?? standaloneWordSentence(prompt.word);
  return { en, lt, situation, sentence };
}

export function gateWordEntry(word: GateWord, title?: string): ResolvedPhrase {
  return { sentence: word.sentence ?? pair(word.en, word.lt), situationId: word.situation, sourceLabel: word.situation ? undefined : title };
}

export function gatePhraseEntry(phrase: Phrase, title: string, situationId = ""): ResolvedPhrase {
  return { sentence: phraseSentence(phrase), situationId, sourceLabel: situationId ? undefined : title };
}

export function gatePhraseOptions(prompt: Prompt, title: string) {
  const { phrase: answer } = prompt;
  if (!answer || !prompt.optionPhrases) return [];
  const pairs = prompt.optionPhrases;
  return prompt.options.flatMap((target) => {
    const phrase = pairs.get(target);
    return phrase ? gatePhraseEntry(phrase, title, phrase.id === answer.id ? prompt.word.situation : "") : [];
  });
}
