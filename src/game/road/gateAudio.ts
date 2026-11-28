import { useStore } from "../../state/store";
import { audio } from "../audio";
import { type FaceMode } from "../kit/boardFaces";
import { karaoke, WRONG_PHRASE_DELAY } from "./karaoke";
import { CueClock, GateFeedback, phraseCue, readingCue, wordCue } from "./pacer";
import type { Clip, Prompt } from "./words";
import { captionGateWord } from "./gateCaption";

function wordPlayback({ voice, speed, say, male }: Clip, prompt: Prompt) {
  const slow = !!useStore.getState().settings.slowVoice;
  const duration = audio.clipDuration(voice, speed, say);
  const estimate = wordCue(say, duration, slow);
  const finishCaption = captionGateWord(prompt, estimate);
  const owner = new AbortController();
  let status: "loading" | "ended" | "unavailable" = "loading";
  void audio.play(voice, speed, say, { male, slow, optional: true, recordingOnly: true, signal: owner.signal }).then((completed) => {
    if (completed) finishCaption?.();
    status = completed ? "ended" : "unavailable";
  });
  return new CueClock(estimate, {
    get status() { return status === "loading" && audio.getState() === "playing" ? "playing" : status; },
    get currentTime() { return audio.visualElapsed(); },
    duration: duration === null ? undefined : estimate,
    stop() { owner.abort(); },
  });
}

export function startCue(prompt: Prompt) {
  if (prompt.phrase) return new CueClock(phraseCue(prompt.phrase.p), audio.playFile(prompt.phrase.pClip));
  if (prompt.gap) return new CueClock(readingCue(prompt.gap.full.en));
  return wordPlayback(prompt.word.clip, prompt);
}

export function gateFeedback(mode: FaceMode, prompt: Prompt, correct: boolean, correcting: () => void) {
  if (prompt.phrase) {
    const phrase = prompt.phrase;
    return new GateFeedback(correct, () => {
      if (!correct) correcting();
      karaoke[mode].show(phrase, !correct);
      // Karaoke keeps its own fallback clock when the recording is unavailable.
      return new CueClock(phrase.t.at(-1)![1], karaoke[mode].playback());
    }, correct ? 0 : WRONG_PHRASE_DELAY);
  }
  if (prompt.gap) return new GateFeedback(correct, () => wordPlayback(prompt.gap!.clip, prompt));
  return new GateFeedback(correct, correct ? undefined : () => wordPlayback(prompt.word.clip, prompt));
}
