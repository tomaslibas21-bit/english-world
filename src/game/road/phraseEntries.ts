import type { PhraseReviewEntry } from "../../ui/kit/phraseLine";
import type { GateFeedback } from "./store";
import { wordKey } from "./wordKinds";
import { phraseSentence, type GateWord, type Phrase, type Prompt, type Word } from "./words";

type EntryWord = Omit<GateWord, "situation"> & Partial<Pick<Word, "sentence" | "clip" | "situation">>;

function gateWordEntry({ en, lt, clip, sentence, situation }: EntryWord, title: string): PhraseReviewEntry {
  const authoredGloss = sentence && (sentence.nat || sentence.units.map(({ lt }) => lt).join(" "));
  const aligned = sentence && wordKey(sentence.en) === wordKey(en) && wordKey(authoredGloss ?? "") === wordKey(lt);
  return {
    sentence: aligned ? sentence : { en, nat: lt, say: clip?.say || en, units: [] },
    situationId: situation ?? "",
    sourceLabel: situation ? undefined : title,
  };
}

export function gatePhraseEntry(phrase: Phrase, title: string, situation = ""): PhraseReviewEntry {
  return gateWordEntry({ en: phrase.f, lt: phrase.p, sentence: phraseSentence(phrase), situation }, title);
}

export function gateAnswerEntry(prompt: Prompt, title: string): PhraseReviewEntry {
  if (prompt.phrase) return gatePhraseEntry(prompt.phrase, title, prompt.word.situation);
  const { word } = prompt;
  return prompt.gap ? gapWordEntry(word, word.en, title) : gateWordEntry(word, title);
}

function gapWordEntry({ lt, situation }: EntryWord, label: string, title: string): PhraseReviewEntry {
  // A gap's recording may be the full example. The card uses the isolated text.
  return gateWordEntry({ en: label, lt, situation }, title);
}

export function gateGapEntry(prompt: Prompt): PhraseReviewEntry | undefined {
  return prompt.gap && { sentence: prompt.gap.full, situationId: prompt.word.situation };
}

export function gateOptions(prompt: Prompt, title: string): PhraseReviewEntry[] {
  return prompt.options.flatMap((label, lane) => {
    const phrase = prompt.phrase && prompt.optionPhrases?.get(label);
    if (phrase) return [gatePhraseEntry(phrase, title)];
    const word = lane === prompt.right ? prompt.word : prompt.optionWords?.get(label);
    return word ? [prompt.gap ? gapWordEntry(word, label, title) : gateWordEntry(word, title)] : [];
  });
}

export function gateFeedback(prompt: Prompt, title: string, correct: boolean): GateFeedback {
  return {
    correct, entry: gateAnswerEntry(prompt, title), saveWord: !prompt.phrase,
    options: prompt.phrase ? undefined : gateOptions(prompt, title), gapEntry: gateGapEntry(prompt),
  };
}
