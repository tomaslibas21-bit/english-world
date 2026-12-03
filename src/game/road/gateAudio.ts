import { useStore } from "../../state/store";
import { audio, type GateClip } from "../audio";
import { type FaceMode } from "../kit/boardFaces";
import { karaoke, readingTimings, WRONG_PHRASE_DELAY } from "./karaoke";
import { CueClock, GateFeedback, phraseCue, readingCue, wordCue } from "./pacer";
import type { GateAnswer } from "./review";
import type { Clip, Phrase, Prompt } from "./words";
import { gateWordEntry, resolvedGateWord } from "./phraseEntries";
import { gateRecording } from "./phrasePool";

function wordPlayback(clip: Clip, role: "cue" | "feedback") {
  const { voice, speed, say } = clip;
  const slow = !!useStore.getState().settings.slowVoice;
  const duration = audio.clipDuration(voice, speed, say);
  return new CueClock(wordCue(say, duration, slow), audio.playGateClip(clip, role, slow));
}

export function preloadGatePrompts(...prompts: (Prompt | undefined)[]) {
  const cues: GateClip[] = [], feedback: GateClip[] = [];
  for (const prompt of prompts) {
    if (!prompt) continue;
    if (prompt.phrase) { cues.push(prompt.phrase.pClip); feedback.push(prompt.phrase.fClip); }
    else if (prompt.gap) feedback.push(prompt.gap.clip);
    else {
      cues.push(prompt.word.clip); // A correction can reuse the cue.
      const display = prompt.word.sentence?.en ?? prompt.word.en;
      const alternate = gateRecording(prompt.word.clip.say, display.split(/\s+/));
      if (alternate) feedback.push(alternate.fClip);
    }
  }
  audio.preloadGateClips([...cues, ...feedback]);
}

type Picker = (history: readonly GateAnswer[], remaining: number) => Prompt | undefined;

/** Keep a short lookahead with the existing adaptive picker. Warm either immediate outcome,
 *  then one more gate on the correct path. A miss still gets its scheduled comeback. */
export function preloadGateRun(pick: Picker, first: Prompt, remaining: number): Picker {
  // The answer path identifies the boards because each predicted board is reused when that path is taken.
  let warmedPath = "";
  let current: Prompt | undefined = first;
  let planned = new Map<string, Prompt | undefined>();
  const warm = (path: string, history: readonly GateAnswer[], prompt: Prompt, left: number) => {
    const next = new Map<string, Prompt | undefined>();
    const predict = (key: string, answers: readonly GateAnswer[], slots: number) => {
      const board = slots > 0 ? (planned.has(key) ? planned.get(key) : pick(answers, slots)) : undefined;
      if (slots > 0) next.set(key, board);
      return board;
    };
    const right = [...history, { prompt, correct: true }];
    const following = predict(path + "1", right, left - 1);
    const afterMiss = predict(path + "0", [...history, { prompt, correct: false }], left - 1);
    const third = following && predict(path + "11", [...right, { prompt: following, correct: true }], left - 2);
    planned = next;
    preloadGatePrompts(prompt, following, afterMiss, third);
  };
  warm(warmedPath, [], first, remaining);
  return (history, left) => {
    if (left <= 0) return;
    const path = history.map(({ correct }) => correct ? "1" : "0").join("");
    if (path === warmedPath) return current;
    current = planned.has(path) ? planned.get(path) : pick(history, left);
    warmedPath = path;
    if (current) warm(path, history, current, left);
    return current;
  };
}

export function startCue(prompt: Prompt) {
  if (prompt.phrase) return new CueClock(phraseCue(prompt.phrase.p), audio.playGateClip(prompt.phrase.pClip, "cue"));
  if (prompt.gap) return new CueClock(readingCue(prompt.gap.full.en));
  return wordPlayback(prompt.word.clip, "cue");
}

export function gateFeedback(mode: FaceMode, prompt: Prompt, correct: boolean, situation: string, correcting: () => void) {
  if (prompt.phrase) {
    const phrase = prompt.phrase;
    const { sentence } = gateWordEntry(resolvedGateWord(prompt));
    return new GateFeedback(correct, () => {
      if (!correct) correcting();
      karaoke[mode].show(phrase, sentence, undefined, (file) => audio.playGateClip(file, "feedback"));
      // Karaoke keeps its own fallback clock when the recording is unavailable.
      return new CueClock(phrase.t?.at(-1)?.[1] ?? readingCue(phrase.f), karaoke[mode].playback());
    }, correct ? 0 : WRONG_PHRASE_DELAY, 0);
  }
  if (prompt.gap) return new GateFeedback(correct, () => wordPlayback(prompt.gap!.clip, "feedback"), 0, 0.5);
  if (!correct) return new GateFeedback(false, () => wordPlayback(prompt.word.clip, "feedback"));
  const { word } = prompt;
  const { voice, speed, say } = word.clip;
  const slow = !!useStore.getState().settings.slowVoice;
  const { sentence, situationId } = gateWordEntry(resolvedGateWord(prompt));
  const words = sentence.en.split(/\s+/);
  const recorded = !slow ? gateRecording(say, words) : undefined;
  const duration = recorded?.t.at(-1)?.[1] ?? wordCue(say, audio.clipDuration(voice, speed, say), slow);
  const phrase: Phrase = {
    id: word.en, f: sentence.en, p: sentence.nat, words, t: recorded?.t ?? readingTimings(words, duration),
    fClip: "", pClip: "", topic: "", src: situationId,
  };
  return new GateFeedback(true, () => {
    karaoke[mode].show(phrase, sentence, undefined, () => audio.playGateClip(recorded?.fClip ?? word.clip, "feedback", slow));
    return new CueClock(duration, karaoke[mode].playback());
  });
}
