import { useStore } from "../../state/store";
import { NPCS } from "../../content/npcs";
import { loadSituation } from "../../content/situations/catalog";
import { npcVoice } from "../../content/voices";
import { compose, type Sentence } from "../../convo/compose";
import { audio, type VisualVoiceSample } from "../audio";
import type { GameCharacter } from "../characters";
import { performanceFor } from "./takes";
import { FILM_FPS } from "./program";

export const CUES = [
  { at: 7, end: 9.25, key: "sg_board_ask" },
  { at: 10.25, end: 12.5, key: "sg_board_yes" },
  { at: 13.5, end: 16.25, key: "invite" },
  { at: 16.625, end: 19.95, key: "sg_too_small" },
  { at: 20.3, end: 22.5, key: "sg_coming" },
  { at: 26, end: 28.5, key: "sg_again_q" },
  { at: 30, end: 32.5, key: "sg_paddle_now" },
  { at: 36, end: 38.6, key: "sg_again_q" },
  { at: 40.2, end: 42.5, key: "sg_now_up" },
  { at: 45.7, end: 48.25, key: "sg_you_ok" },
  { at: 56, end: 58.55, key: "sg_this_one" },
  { at: 70, end: 72.95, key: "sg_again_q" },
] as const;
export const MAX_HOLD = 0.6;

// Load through the lesson catalogue so both the accent twins and the reviewed
// helper table arrive together, without constructing a surf session.
export async function script() {
  const lesson = await loadSituation("x01-surf");
  if (!lesson) return [];
  const voice = npcVoice(NPCS.surf);
  return CUES.map(({ key }, i) => {
    const sentence = compose(lesson.lines[key][0], {}, { look: () => undefined, formal: false });
    return { sentence, voice, speed: NPCS.surf.speed ?? 1, text: sentence.say, acted: performanceFor(voice, i) };
  });
}

export type Delivery = { mouth: number; round: number; progress: number };
export class Dialogue {
  private lines: Awaited<ReturnType<typeof script>> = [];
  private sample: VisualVoiceSample = { level: null, vowel: null, quiet: 0, time: null };
  private current?: ReturnType<Dialogue["begin"]>;
  private disposed = false;
  private extra = 0;
  private replay = false;
  private index = -1;
  get overrun() { return this.extra; }
  constructor(private actor: GameCharacter) {
    void script().then(lines => {
      if (this.disposed) return;
      this.lines = lines;
      audio.preloadGateClips(lines.flatMap(l => l.acted ? [l.acted.file] : []));
      return audio.prefetch(lines.filter(l => !l.acted));
    }).catch(() => { /* An offline projector still plays the visual story. */ });
  }

  private begin(index: number, lesson = false) {
    const { voice, speed, text, acted } = this.lines[index];
    const slow = useStore.getState().settings.slowVoice;
    const rate = slow ? .82 : 1;
    if (acted && !lesson) {
      // The named-clip player handles the course token, decoding and slow speech.
      const clip = audio.volume > 0 ? audio.playGateClip(acted.file, "cue", slow) : undefined;
      if (clip?.status !== "unavailable") return {
        clip, acted, duration: acted.seconds / rate,
        get pending() { return clip?.status === "loading" || clip?.status === "playing"; },
        stop: () => clip?.stop(),
      };
    }
    const visual = { actor: this.actor, line: index };
    const duration = (audio.clipDuration(voice, speed, text) ?? Math.max(1, text.length * 0.07)) / rate;
    const controller = new AbortController();
    const take = { visual, duration, pending: true, played: false, stop: () => controller.abort() };
    const finish = (played: boolean) => { take.pending = false; take.played = played; };
    void audio.play(voice, speed, text, { slow, optional: true, visual, signal: controller.signal }).then(finish, () => finish(false));
    return take;
  }

  // A slow or late take may hold its last exposure. Charge only actual
  // overrun, never the whole frame or the player's time spent on pause.
  advance(t: number) {
    if (this.replay) {
      this.replay = false;
      t = CUES[this.index].at;
    }
    const index = CUES.findLastIndex(cue => cue.at <= t);
    if (index !== this.index) {
      this.stop();
      this.index = index;
      this.extra = 0;
    }
    const cue = CUES[index];
    if (!cue) return t;
    if (t < cue.end && this.lines[index] && !this.current) this.current = this.begin(index);
    // Give a missing or stalled file a short grace period, then use the
    // lesson. Never restart a sentence that already reached the speaker.
    const clip = this.current && "clip" in this.current ? this.current.clip : undefined;
    if (clip && !clip.currentTime && (clip.status === "unavailable" ||
        (clip.status === "loading" && t - cue.at > .25))) {
      clip.stop();
      this.current = this.begin(index, true);
    }
    if (t >= cue.end && this.current) {
      const hold = this.current.pending ? Math.min(MAX_HOLD - this.extra, t - cue.end + 0.001) : 0;
      this.extra += hold;
      t -= hold;
      if (t >= cue.end) this.stop();
    }
    return t;
  }

  caption(t: number, paused: boolean): Sentence | null {
    return paused || t < CUES[this.index]?.end ? this.lines[this.index]?.sentence ?? null : null;
  }

  delivery(t: number): Delivery | undefined {
    const take = this.current;
    if (!take) return;
    if ("acted" in take) {
      const time = take.clip?.currentTime ?? t - CUES[this.index].at;
      const progress = take.clip?.status === "ended" ? 1 : Math.min(1, time / (take.clip?.duration ?? take.duration));
      const frame = Math.floor(progress * take.acted.seconds * FILM_FPS);
      const shape = progress < 1 && take.clip?.status !== "loading" ? parseInt(take.acted.shapes[frame] ?? "0", 32) : 0;
      return { progress, mouth: (shape >> 2) / 7, round: (shape & 3) / 3 };
    }
    const state = audio.readVisualEnvelope(take.visual, this.sample);
    const live = state === "playing";
    // HTML media needs the same envelope warm-up as an NPC in town.
    if (live && this.sample.level === null) audio.level();
    const time = live ? audio.visualElapsed(take.visual) : t - CUES[this.index].at;
    const progress = Math.min(1, time / take.duration);
    const fallback = Math.sin(progress * Math.PI * Math.max(3, Math.round(take.duration * 4))) ** 2;
    const silent = state === "loading" || take.played || (!live && progress >= 1);
    return { progress: take.played ? 1 : progress, mouth: silent ? 0 : Math.min(1, (this.sample.level ?? fallback) * 1.35),
      round: this.sample.vowel ?? 0.35 + 0.3 * Math.cos(time * 16) };
  }

  interrupt() {
    if (this.current) this.replay = true;
    this.stop();
  }
  private stop() {
    this.current?.stop();
    this.current = undefined;
  }
  dispose() {
    this.disposed = true;
    this.stop();
  }
}
