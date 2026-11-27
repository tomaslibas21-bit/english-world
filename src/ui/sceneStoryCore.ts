// The scene card's story (b20, 27 Nov 2026): the intro in Spanish, the language being learned, sentence by sentence, with the
// learner's language under each chunk, read aloud like a short audiobook: the target language, the learner's
// language, or both (each sentence in the target, then in the learner's language, as Book FM's "both" does).
// Words: src/editions/es/content/scene-intros.json (English layer) and src/editions/es-lt/content/scene-intros.json
// (Lithuanian layer): the same Spanish, each with its learner's gloss (drafted by Sol, checked by Claude;
// ~/claude-work/b20/WORDS.md). The voices are the narrators' own ids (no character's): narrators(), keyed like every clip
// (audioKey(voice, 1, text)); a clip that is not there yet is skipped, and the card still reads.
import type { SentSrc } from "../content/types";
import { compose, type Sentence } from "../convo/compose";
import { genderChoice } from "../convo/lt-morph";
import { coachVoice } from "../content/voices";
import { EDITION } from "../edition";

/** One sentence of a scene: the target with " | " chunks (`en`), the gloss under it (`lt`), the natural line (`nat`),
 *  and the spoken forms where the written ones have digits (`say`, `natSay`). */
export type StoryLine = SentSrc & { natSay?: string };
export type StoryMode = "target" | "native" | "both";

/** The narrators: calm, warm, and no character's voice (casting: ~/claude-work/b20/RESULT.md). The Spanish one is in
 *  the learner's chosen Spanish, like every voice (es_narr Mexican, esn_narr neutral, esp_narr Spain's); the learner's
 *  language: en_narr or lt_narr. */
export const narrators = () => ({ target: `${coachVoice("f").split("_")[0]}_narr`, native: `${EDITION.helper.split("-")[0]}_narr` });

let table: Record<string, StoryLine[]> | null = null;
let loading: Promise<Record<string, StoryLine[]>> | null = null;

/** The scenes' words, loaded once with the first conversation that shows its card (a chunk of its own). */
export function loadStories(): Promise<Record<string, StoryLine[]>> {
  if (table) return Promise.resolve(table);
  return (loading ??= import("../content/scene-intros.json").then((m) => (table = (m.default ?? m) as Record<string, StoryLine[]>)));
}
export const storiesLoaded = () => table;

/** A story line as the interlinear shows it, in the learner's gender. */
export function storySentence(l: StoryLine, gender: "m" | "f"): Sentence {
  return compose(l, {}, { look: () => undefined, addressee: gender });
}

/** What the narrator says for a line in a language: the spoken form where there is one, in the learner's gender. */
export function storyText(l: StoryLine, lang: "target" | "native", gender: "m" | "f"): string {
  const s = lang === "target" ? l.say ?? l.en.split(" | ").map((u) => u.trim()).join(" ") : l.natSay ?? l.nat;
  return genderChoice(s, gender).trim();
}

export interface StoryStep { line: number; lang: "target" | "native"; voice: string; text: string }

/** The order the story is read in: every line in one language, or each line in the target then the learner's. */
export function storySteps(lines: StoryLine[], mode: StoryMode, gender: "m" | "f", from = 0): StoryStep[] {
  const steps: StoryStep[] = [];
  const voice = narrators();
  lines.forEach((l, line) => {
    if (line < from) return;
    const langs: ("target" | "native")[] = mode === "both" ? ["target", "native"] : [mode];
    for (const lang of langs) steps.push({ line, lang, voice: voice[lang], text: storyText(l, lang, gender) });
  });
  return steps;
}

export interface StoryAudio {
  play(voice: string, speed: number, text: string, opts: { slow?: boolean; recordingOnly?: boolean; optional?: boolean; signal?: AbortSignal }): Promise<boolean>;
  hasClip(voice: string, speed: number, text: string): boolean;
  stop(): void;
}

/** Plays a story's steps one after another; `stop()` ends it at once (the clip too). */
export class StoryPlayer {
  private ctrl: AbortController | null = null;
  constructor(private out: StoryAudio, private onStep: (step: StoryStep | null) => void) {}
  get playing() { return !!this.ctrl; }
  async play(steps: StoryStep[], slow: boolean) {
    this.stop();
    const ctrl = (this.ctrl = new AbortController());
    for (const step of steps) {
      if (ctrl.signal.aborted) return;
      // a missing clip is skipped, never read by the device's voice (which may not speak Lithuanian)
      if (!this.out.hasClip(step.voice, 1, step.text)) continue;
      this.onStep(step);
      await this.out.play(step.voice, 1, step.text, { slow, recordingOnly: true, optional: true, signal: ctrl.signal });
    }
    if (this.ctrl === ctrl) { this.ctrl = null; this.onStep(null); }
  }
  stop() {
    const ctrl = this.ctrl;
    if (!ctrl) return;
    this.ctrl = null;
    ctrl.abort();
    this.out.stop();
    this.onStep(null);
  }
}

/** Whether any of a story can be heard in this mode (the listening buttons hide until the clips exist). */
export function storyAudible(out: Pick<StoryAudio, "hasClip">, lines: StoryLine[], mode: StoryMode, gender: "m" | "f"): boolean {
  return storySteps(lines, mode, gender).some((s) => out.hasClip(s.voice, 1, s.text));
}
