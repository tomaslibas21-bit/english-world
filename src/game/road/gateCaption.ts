import { gateAnswerEntry, gateGapEntry, gatePhraseEntry } from "./phraseEntries";
import { showNpcCaption } from "../kit/npcCaption";
import type { Phrase, Prompt } from "./words";

export function captionGateWord(prompt: Prompt, seconds?: number, listening = false) {
  const entry = gateGapEntry(prompt) ?? gateAnswerEntry(prompt, "");
  return showNpcCaption({ ...entry, key: prompt.word.en, listening }, seconds);
}

export function captionGatePhrase(phrase: Phrase) {
  return showNpcCaption({ ...gatePhraseEntry(phrase, ""), key: phrase.id }, phrase.t.at(-1)?.[1]);
}
