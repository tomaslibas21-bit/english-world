import { create } from "zustand";
import type { Sentence } from "../../convo/compose";
import { sentenceInput, useCards, type CardInput } from "../../state/cards";
import { useStore, type Settings } from "../../state/store";
import { estimatedSpeech, readingHold } from "../life/passingLine";

export type CaptionLine = Pick<CardInput, "situationId" | "sourceLabel" | "speakerId"> & {
  key: string;
  sentence: Sentence;
  streetMoment?: boolean;
  townSpeech?: boolean;
  listening?: boolean;
};

interface ActiveCaption {
  id: number;
  line: CaptionLine;
  mode: string | undefined;
  endsAt: number;
}

export const useNpcCaption = create<{ caption: ActiveCaption | null }>(() => ({ caption: null }));

export function captionDetails(settings: Pick<Settings, "lt" | "ipa">, revealed = false) {
  return { translation: settings.lt || revealed, ipa: settings.ipa };
}

export function captionHold(sentence: Sentence, translation: boolean) {
  return Math.round(readingHold(sentence.en, translation ? sentence.nat : "") * 1000);
}

let serial = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

function schedule(caption: ActiveCaption) {
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (useNpcCaption.getState().caption === caption) useNpcCaption.setState({ caption: null });
  }, Math.max(0, caption.endsAt - Date.now()));
}

/** Publish at playback start. Completion can extend the hold, including when the clip starts late. */
export function showNpcCaption(line: CaptionLine, seconds = estimatedSpeech(line.sentence.say)) {
  if (line.listening) {
    // A replay must not leave an earlier caption for the same cue visible.
    const active = useNpcCaption.getState().caption;
    if (active?.line.key === line.key && active.line.situationId === line.situationId) retireNpcCaption(active.id);
    return;
  }
  if (!line.sentence.en.trim()) return;
  const { hud, settings } = useStore.getState();
  const caption: ActiveCaption = {
    id: ++serial, line, mode: hud?.modeScreen?.id,
    endsAt: Date.now() + Math.max(0, seconds) * 1000 + captionHold(line.sentence, settings.lt),
  };
  useNpcCaption.setState({ caption });
  schedule(caption);
  return () => extend(caption);
}

export function retireNpcCaption(id: number) {
  if (useNpcCaption.getState().caption?.id !== id) return;
  clearTimeout(timer);
  useNpcCaption.setState({ caption: null });
}

export function extendNpcCaption(line: CaptionLine, reveal = false) {
  const caption = useNpcCaption.getState().caption;
  if (caption?.line === line) extend(caption, reveal);
}

function extend(caption: ActiveCaption, reveal = false) {
  if (useNpcCaption.getState().caption !== caption) return;
  const translation = captionDetails(useStore.getState().settings, reveal).translation;
  caption.endsAt = Math.max(caption.endsAt, Date.now() + captionHold(caption.line.sentence, translation));
  schedule(caption);
}

export function plainCaptionSentence(en: string, nat: string, say = en): Sentence {
  return { en, nat, say, units: [] };
}

export function saveNpcCaption({ key, sentence, situationId, speakerId, sourceLabel }: CaptionLine) {
  const input = sentenceInput(sentence, situationId);
  return useCards.getState().add({
    ...input,
    sentence: { ...input.sentence, lineId: key, units: sentence.units },
    speakerId, sourceLabel,
  });
}
