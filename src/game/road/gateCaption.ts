import { plainCaptionSentence, showNpcCaption } from "../kit/npcCaption";
import { resolvedGateWord } from "./phraseEntries";
import type { Phrase, Prompt } from "./words";

export function captionGateWord(prompt: Prompt, seconds?: number) {
  const word = resolvedGateWord(prompt);
  return showNpcCaption({ key: word.en, situationId: word.situation, sentence: word.sentence! }, seconds);
}

export function captionGatePhrase(phrase: Phrase, situationId: string) {
  return showNpcCaption({
    key: phrase.id, situationId, sentence: plainCaptionSentence(phrase.f, phrase.p),
  }, phrase.t.at(-1)?.[1]);
}
