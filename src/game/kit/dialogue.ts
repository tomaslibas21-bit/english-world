import { NPCS } from "../../content/npcs";
import type { SentSrc } from "../../content/types";
import { coachVoice, npcVoice } from "../../content/voices";
import type { Sentence } from "../../convo/compose";
import { createSpeechAttempt, speechSupported } from "../../convo/speech";
import { readLearnerTurn } from "./learnerTurn";
import { conversationLine, learnerTurn } from "./lines";
import { useStore } from "../../state/store";
import { audio } from "../audio";
import { showNpcCaption, type CaptionLine } from "./npcCaption";
import type { ActorTalk, ActingTarget } from "../talkNatural/binding";

export interface KitLine { key: string; sentence: Sentence; pieces?: Sentence[]; source?: Omit<CaptionLine, "key" | "sentence"> }
export interface KitMic {
  status: "off" | "starting" | "listening" | "unclear";
  heard: string;
}

type SpeechMatch = { key: string; sentence: { en: string }; line?: KitLine; name?: string };
type SpeechMatcher = ReturnType<typeof learnerTurn<SpeechMatch>>;
type SpokenNames = { names: readonly string[]; select(name: string): void; submit?(line: KitLine, name?: string): boolean };

export class ModeDialogue {
  private playback: { left: number; clip: boolean; completed: boolean; finish(ok: boolean): void } | null = null;
  private turn: { options: KitLine[]; speech: SpeechMatcher; spokenNames?: SpokenNames;
    finish(line: KitLine | null): void; retries: number; choosing?: boolean } | null = null;
  private attempt: ReturnType<typeof createSpeechAttempt> | null = null;
  private retryIn = 0;
  private paused = false;
  private micHeld = false;
  private generation = 0;
  private acting?: ActorTalk;
  micOn = true;

  constructor(private readonly ui: {
    say(line: KitLine | null): void;
    choices(lines: KitLine[]): void;
    mic(state: KitMic): void;
    answer?(line: KitLine): void;
    animate?(seconds: number): void;
    acting?(): ActorTalk | undefined;
    actor?(listening: boolean): ActingTarget | undefined;
    allowBrowserVoice?: boolean;
    optionalVoice?: boolean;
    framePlayback?: boolean;
    speechFallback?: boolean;
    rideHandoff?: boolean;
    caption?: () => KitLine["source"] | false;
  }) {}

  private presentation() {
    if (!this.acting) {
      this.acting = this.ui.acting?.();
      this.acting?.pause(this.paused);
    }
    return this.acting;
  }

  private showChoices(lines: KitLine[]) {
    if (this.acting) this.attend(lines.length > 0);
    this.ui.choices(lines);
  }

  attend(waiting: boolean) {
    const actor = waiting ? this.ui.actor?.(true) : undefined;
    if (actor) this.presentation()?.listen(actor, true);
    else this.acting?.listen(undefined, false);
  }

  feedback(kind: "understood" | "puzzled") { this.acting?.react(kind); }
  releaseActor() { this.acting?.release(); }

  private resolve(situation: string, npcId: string, key: string, fallback: Record<string, SentSrc[]>, learner: boolean): KitLine | null {
    const sentence = conversationLine(situation, npcId, key, fallback, learner);
    return sentence ? { key, sentence, source: { situationId: situation, speakerId: learner ? undefined : npcId } } : null;
  }

  get speaking() { return this.playback !== null; }

  estimateNpc(situation: string, npcId: string, key: string, fallback: Record<string, SentSrc[]>) {
    const line = this.resolve(situation, npcId, key, fallback, false);
    if (!line) return 0;
    const npc = NPCS[npcId];
    const slow = !!useStore.getState().settings.slowVoice;
    return this.estimatePlayback(line.sentence.say, npcVoice(npc), npc.speed ?? 1, slow, false).est;
  }

  private estimatePlayback(text: string, voice: string, speed: number, slow: boolean, learner: boolean) {
    const clip = audio.clipDuration(voice, speed, text);
    const est = clip == null ? (learner && !this.ui.allowBrowserVoice ? 0.5 : Math.min(4, 0.5 + text.length * 0.06)) : clip / (slow ? 0.82 : 1);
    return { clip, est };
  }

  private caption(line: KitLine, seconds: number) {
    const source = this.ui.caption?.();
    if (source === false) return;
    return showNpcCaption({ ...source, ...line.source, situationId: line.source?.situationId ?? source?.situationId ?? "", key: line.key, sentence: line.sentence }, seconds);
  }

  private play(line: KitLine, voice: string, speed: number, male: boolean, learner = false, onVoiced?: (ok: boolean) => void, replay = false, unvoicedSeconds?: number, composed = false) {
    const slow = !!useStore.getState().settings.slowVoice;
    const text = line.sentence.say;
    const { clip, est: estimate } = this.estimatePlayback(text, voice, speed, slow, learner);
    const voiced = clip != null || !!this.ui.allowBrowserVoice || !!this.ui.speechFallback;
    const est = !voiced ? unvoicedSeconds ?? estimate : estimate;
    // Publish the written line now, before any recording can load or fail.
    const finishCaption = !learner && !composed ? this.caption(line, est) : undefined;
    const actor = !learner ? this.ui.actor?.(false) : undefined;
    const acting = actor && this.presentation()?.speak(actor, line.key, text, est, voiced, replay);
    if (!learner && !acting) this.ui.animate?.(est);
    return new Promise<boolean>((finish) => {
      const frameEstimate = this.ui.framePlayback && clip == null ? Math.max(est, text.length * (slow ? 0.09 : 0.07)) : est;
      const left = unvoicedSeconds !== undefined ? voiced ? Infinity : unvoicedSeconds
        : clip == null && !this.ui.framePlayback ? frameEstimate : frameEstimate + 2;
      const playing = { left, clip: voiced, completed: false, finish: (ok: boolean) => {
        if (acting) acting.finished = true;
        if (ok) finishCaption?.();
        onVoiced?.(audible);
        finish(ok);
      } };
      let audible = false;
      this.playback = playing;
      const optional = unvoicedSeconds !== undefined || this.ui.optionalVoice;
      const unavailable = () => {
        if (this.playback !== playing) return;
        finishCaption?.();
        playing.clip = false;
        if (!Number.isFinite(playing.left)) playing.left = unvoicedSeconds ?? estimate;
      };
      if (voiced) void audio.play(voice, speed, text, { slow, male, ...(this.ui.rideHandoff ? { rideHandoff: true } : {}), localVoiceOnly: this.ui.speechFallback, optional, visual: acting?.owner }).then((ok) => {
        if (this.playback !== playing) return;
        if (!ok) { unavailable(); if (!optional) return; }
        audible = ok && useStore.getState().settings.volume > 0;
        if (this.ui.framePlayback) playing.completed = true;
        else this.endPlayback(true);
      }, unavailable);
    });
  }

  async say(situation: string, npcId: string, key: string, fallback: Record<string, SentSrc[]>) {
    if (this.turn || this.playback) return null;
    const line = this.resolve(situation, npcId, key, fallback, false);
    if (!line) return null;
    const npc = NPCS[npcId];
    return this.sayLine(line, npcVoice(npc), npc.speed ?? 1, npc.gender === "m");
  }

  async sayLine(line: KitLine, voice: string, speed: number, male: boolean, unvoicedSeconds?: number, learner = false) {
    if (this.turn || this.playback) return null;
    this.ui.say(line);
    return await this.play(line, voice, speed, male, learner, undefined, false, unvoicedSeconds) ? line : null;
  }

  async replayLine(line: KitLine, voice: string, speed: number, male: boolean, learner = false) {
    if (this.paused || this.playback || this.turn?.choosing) return;
    this.stopListening();
    const turn = this.turn;
    await this.play(line, voice, speed, male, learner, undefined, true);
    if (turn && this.turn === turn) this.listen();
  }

  /** Shows one composed call while its individual recording keys play in order. */
  async sayPieces(line: KitLine, voice: string, speed: number, male: boolean, replay = false) {
    if (this.turn || this.playback) return false;
    this.ui.say(line);
    let allAudible = true;
    const played = await this.playPieces(line, voice, speed, male, false, (ok) => { allAudible &&= ok; }, replay);
    return played && allAudible;
  }

  private async playPieces(line: KitLine, voice: string, speed: number, male: boolean, learner: boolean, onVoiced?: (ok: boolean) => void, replay = false) {
    const generation = this.generation;
    const pieces = line.pieces ?? [line.sentence];
    const slow = useStore.getState().settings.slowVoice;
    const finishCaption = learner ? undefined : this.caption(line, pieces.reduce((seconds, sentence) =>
      seconds + this.estimatePlayback(sentence.say, voice, speed, slow, false).est, 0));
    for (const sentence of pieces) {
      if (generation !== this.generation || !await this.play({ key: line.key, sentence }, voice, speed, male, learner, onVoiced, replay, undefined, true)) return false;
      replay = false;
    }
    finishCaption?.();
    return true;
  }

  clearLine() {
    this.ui.say(null);
  }

  async expect(situation: string, npcId: string, keys: string[], fallback: Record<string, SentSrc[]>,
    accept: Readonly<Record<string, readonly string[]>> = {}, spokenNames?: SpokenNames) {
    if (this.turn || this.playback) return null;
    const options = keys.flatMap((key) => this.resolve(situation, npcId, key, fallback, true) ?? []);
    const matches: SpeechMatch[] = options.map((line) => ({ ...line, line }));
    const namedAccept: Record<string, readonly string[]> = { ...accept };
    for (const name of spokenNames?.names ?? []) {
      matches.push({ key: name, sentence: { en: name }, name });
      for (const line of options) {
        const key = `${name}:${line.key}`;
        matches.push({ key, sentence: { en: `${name} ${line.sentence.en}` }, line, name });
        namedAccept[key] = (accept[line.key] ?? []).map((phrase) => `${name} ${phrase}`);
      }
    }
    return this.beginTurn(options, learnerTurn(matches, namedAccept, situation), spokenNames);
  }

  expectLines(options: KitLine[], speech: ReturnType<typeof learnerTurn<KitLine>>) {
    return this.beginTurn(options, {
      phrases: speech.phrases,
      read(text) {
        const { answer, verdict } = speech.read(text);
        return { answer: answer && { ...answer, line: answer }, verdict };
      },
    });
  }

  private beginTurn(options: KitLine[], speech: SpeechMatcher, spokenNames?: SpokenNames) {
    if (this.turn || this.playback || !options.length) return Promise.resolve(null);
    this.presentation();
    return new Promise<KitLine | null>((finish) => {
      this.turn = { options, speech, spokenNames, finish, retries: 0 };
      this.showChoices(options);
      this.listen();
    });
  }

  key(key: string) {
    // (a microphone that a silence or an error put out listens again; only one at work is switched off)
    if (key === "m" && this.turn) { this.setMic(!(this.micOn && (this.attempt || this.retryIn > 0))); return true; }
    const choice = /^\d$/.test(key) ? this.turn?.options[Number(key) - 1] : null;
    if (!choice) return false;
    this.choose(choice.key);
    return true;
  }

  choose(key: string, spoken = false) {
    const turn = this.turn, line = turn?.options.find((option) => option.key === key);
    if (!turn || !line || turn.choosing || this.paused || this.playback) return false;
    turn.choosing = true;
    this.stopListening();
    this.showChoices([]);
    this.feedback("understood");
    this.ui.answer?.(line);
    if (spoken) {
      this.turn = null;
      turn.finish(line);
      return true;
    }
    const gender = useStore.getState().progress.profile?.gender;
    const voice = coachVoice(gender);
    const played = line.pieces ? this.playPieces(line, voice, 1, gender === "m", true) : this.play(line, voice, 1, gender === "m", true);
    void played.then((ok) => {
      if (this.turn !== turn) return;
      this.turn = null;
      turn.finish(ok ? line : null);
    });
    return true;
  }

  skipTurn() {
    if (!this.playback && this.turn && !this.turn.choosing) {
      const turn = this.turn;
      this.turn = null;
      this.stopListening();
      this.showChoices([]);
      turn.finish(null);
    }
  }

  setMic(on: boolean) {
    this.micOn = on;
    if (on && this.turn) {
      this.turn.retries = 0;
      this.listen();
    } else this.stopListening();
  }

  /** Another cue in this mode temporarily owns speech input. */
  holdMic(held: boolean) {
    if (this.micHeld === held) return;
    this.micHeld = held;
    if (held) this.stopListening(); else this.listen();
  }

  private listen() {
    const turn = this.turn;
    if (!turn || turn.choosing || this.attempt || this.playback || this.paused || this.micHeld || !this.micOn ||
        !speechSupported() || document.hidden) return;
    this.retryIn = 0;
    const { phrases, read } = turn.speech;
    const attempt = createSpeechAttempt({
      phrases, preferLocal: useStore.getState().settings.onDevice,
      evaluate: (text) => read(text).verdict,
      onUpdate: ({ status, heard }) => {
        if (this.attempt !== attempt) return;
        if (status === "nothing" || status === "error" || status === "denied") { this.stopListening(); return; }
        this.ui.mic({ status: status === "starting" ? "starting" : status === "idle" ? "off" : "listening", heard });
      },
      onCommit: (text, alternatives) => {
        if (this.attempt !== attempt || this.turn !== turn) return;
        this.stopListening();
        const answer = readLearnerTurn(read, [text, ...alternatives]);
        if (answer) {
          if (answer.line && turn.spokenNames?.submit) {
            if (turn.spokenNames.submit(answer.line, answer.name)) return;
          } else {
            if (answer.name) turn.spokenNames?.select(answer.name);
            if (answer.line && this.choose(answer.line.key, true)) return;
          }
          turn.retries = 0;
          this.retryIn = 0.15;
        } else {
          this.feedback("puzzled");
          this.ui.mic({ status: "unclear", heard: text });
          if (++turn.retries < 3) this.retryIn = 1.3;
        }
      },
    });
    this.attempt = attempt;
    attempt.start();
  }

  private stopListening() {
    const attempt = this.attempt;
    this.attempt = null;
    attempt?.dispose();
    this.retryIn = 0;
    this.ui.mic({ status: "off", heard: "" });
  }

  private endPlayback(ok: boolean) {
    const playing = this.playback;
    this.playback = null;
    if (playing?.clip) audio.stop();
    playing?.finish(ok);
  }

  update(dt: number, paused: boolean) {
    if (paused !== this.paused) {
      this.paused = paused;
      this.acting?.pause(paused);
      if (paused) this.stopListening(); else this.listen();
    }
    if (paused) return;
    const playing = this.playback;
    // A mode clock can bound stalled audio and apply completions on its next frame.
    if (playing) {
      if (this.ui.framePlayback || !playing.clip || audio.getState() !== "playing") playing.left -= dt;
      if (playing.completed || playing.left <= 0) this.endPlayback(true);
    }
    if (this.retryIn > 0 && (this.retryIn -= dt) <= 0) this.listen();
  }

  cancel() {
    this.releaseActor();
    this.generation++;
    this.endPlayback(false);
    const turn = this.turn;
    this.turn = null;
    this.stopListening();
    turn?.finish(null);
    this.showChoices([]);
    this.clearLine();
    this.paused = false;
    this.micHeld = false;
  }
}
