import { STREET_WORDS } from "../street/words";
import { plainCaptionSentence, showNpcCaption } from "./npcCaption";

export function showTownCaption({ en, lt }: { en: string; lt: string }, playback: Promise<boolean>, source?: string) {
  const finish = showNpcCaption({
    key: source ?? en, sentence: plainCaptionSentence(en, lt), situationId: "street", townSpeech: true, sourceLabel: STREET_WORDS.overheard,
  });
  void playback.then((played) => { if (played) finish?.(); }, () => {});
}
