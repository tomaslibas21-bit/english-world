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
import type { ActingFeedback, ActingTarget, ActorTalk } from "../talkNatural/binding";
import type { Vector3 } from "three";

export interface KitLine { key: string; sentence: Sentence; pieces?: Sentence[]; source?: Omit<CaptionLine, "key" | "sentence"> }
type SpeechMatcher = ReturnType<typeof learnerTurn<KitLine>>;
export interface KitMic {
  status: "off" | "starting" | "listening" | "unclear";
  heard: string;
}

export class ModeDialogue {
  private playback: { key: string; left: number; audible: boolean; waiting: boolean; completed: boolean; restart(replay?: boolean): void; finish(ok: boolean): void } | null = null;
  private turn: { options: KitLine[]; speech: SpeechMatcher; finish(line: KitLine | null): void; retries: number; choosing?: boolean } | null = null;
  private attempt: ReturnType<typeof createSpeechAttempt> | null = null;
  private retryIn = 0;
  private paused = false;
  private micHeld = false;
  private generation = 0;
  private acting?: ActorTalk;
  micOn = true;

  constructor(private ui: {
    say(line: KitLine | null): void;
    answer?(line: KitLine): void;
    choices(lines: KitLine[]): void;
    mic(state: KitMic): void;
    acting?(): ActorTalk | undefined;
    actor?(waiting: boolean, line?: KitLine): ActingTarget | undefined;
    /** A mouth for a speaker the acting has no rig for (the cenote guide in the water): the line's seconds. */
    animate?(seconds: number): void;
    /** Use only installed browser voices for speech synthesis. */
    speechFallback?: boolean;
    /** Give an unrecorded learner line time for browser speech. */
    allowBrowserVoice?: boolean;
    optionalVoice?: boolean;
    framePlayback?: boolean;
    /** Advance on the frame clock when there is no installed recording. */
    recordingOnly?: boolean;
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

  attend(waiting: boolean, target = waiting ? this.ui.actor?.(true) : undefined) {
    (target ? this.presentation() : this.acting)?.listen(target, waiting);
  }
  feedback(kind: ActingFeedback) { this.acting?.react(kind); }
  glance(point: Vector3) { this.acting?.glance(point); }
  releaseActor(seconds?: number) { this.acting?.release(seconds); }

  private resolve(situation: string, npcId: string, key: string, fallback: Record<string, SentSrc[]> | undefined, learner: boolean): KitLine | null {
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

  private play(line: KitLine, voice: string, speed: number, male: boolean, learner = false, onVoiced?: (ok: boolean) => void, replay = false, passingSeconds?: number, captionLine = line) {
    const { slowVoice: slow, volume } = useStore.getState().settings;
    const text = line.sentence.say;
    const { clip, est: estimate } = this.estimatePlayback(text, voice, speed, slow, learner);
    // Muted dialogue uses its reading time and never waits for browser audio.
    const audible = volume !== 0 && (clip != null || (!this.ui.recordingOnly && text !== `[${line.key}]`));
    const est = clip == null ? passingSeconds ?? estimate : estimate;
    const actor = learner ? undefined : this.ui.actor?.(false, line);
    const presentation = (actor ? this.presentation() : this.acting)?.kitPlayback(actor, line.key, text, est, learner, audible, replay);
    return new Promise<boolean>((finish) => {
      const frameEstimate = this.ui.framePlayback && clip == null ? Math.max(est, text.length * (slow ? 0.09 : 0.07)) : est;
      const duration = passingSeconds ?? (audible ? frameEstimate + 2 : frameEstimate);
      let heard = false;
      let playbackId = 0;
      let finishCaption: ReturnType<typeof showNpcCaption>;
      const playing = {
        key: line.key, left: duration, audible, waiting: false, completed: false,
        restart: (again = replay) => {
          const id = ++playbackId;
          const captionSeconds = captionLine.pieces?.reduce((total, sentence) =>
            total + this.estimatePlayback(sentence.say, voice, speed, slow, false).est, 0) ?? est;
          // Publish at line start, including muted, missing and rejected clips.
          if (!learner) finishCaption = this.caption(captionLine, captionSeconds);
          playing.audible = audible;
          playing.left = duration;
          playing.completed = false;
          playing.waiting = audible && passingSeconds !== undefined;
          const visual = presentation?.restart(again);
          if (!learner && !visual) this.ui.animate?.(est);
          const { optionalVoice, recordingOnly, speechFallback } = this.ui;
          const unavailable = () => {
            if (this.playback !== playing || id !== playbackId) return;
            finishCaption?.();
            playing.audible = false;
            playing.waiting = false;
          };
          if (audible) void audio.play(voice, speed, text, {
            slow, male, ...(this.ui.rideHandoff ? { rideHandoff: true } : {}), localVoiceOnly: speechFallback, visual, optional: playing.waiting || optionalVoice || recordingOnly, recordingOnly,
          }).then((ok) => {
            if (this.playback !== playing || id !== playbackId) return;
            if (playing.waiting) {
              playing.waiting = false;
              if (!ok) { unavailable(); return; }
            } else if (!ok) { unavailable(); if (!optionalVoice) return; }
            heard = ok;
            if (this.ui.framePlayback) playing.completed = true;
            else this.endPlayback(true);
          }, unavailable);
        },
        finish: (ok: boolean) => {
          presentation?.finish();
          if (ok) finishCaption?.();
          onVoiced?.(heard);
          finish(ok);
        },
      };
      this.playback = playing;
      playing.restart();
    });
  }

  async say(situation: string, npcId: string, key: string, fallback?: Record<string, SentSrc[]>, replay = false) {
    if (this.turn || this.playback) return null;
    const line = this.resolve(situation, npcId, key, fallback, false);
    if (!line) return null;
    const npc = NPCS[npcId];
    return this.sayLine(line, npcVoice(npc), npc.speed ?? 1, npc.gender === "m", replay);
  }

  async sayLine(line: KitLine, voice: string, speed: number, male: boolean, replay = false, passingSeconds?: number, learner = false) {
    if (this.turn || this.playback) return null;
    this.ui.say(line);
    return await this.play(line, voice, speed, male, learner, undefined, replay, passingSeconds) ? line : null;
  }

  /** Replay the visible line without advancing the dialogue or accepting mic input over the clip. */
  async replayLine(line: KitLine, voice: string, speed: number, male: boolean, learner = false) {
    if (this.paused) return;
    if (this.playback) {
      if (this.playback.key === line.key) this.playback.restart(true);
      return;
    }
    if (this.turn?.choosing) return;
    this.stopListening();
    if (await this.playPieces(line, voice, speed, male, learner, undefined, true)) this.listen();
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
    for (const sentence of line.pieces ?? [line.sentence]) {
      if (generation !== this.generation || !await this.play({ key: line.key, sentence }, voice, speed, male, learner, onVoiced, replay, undefined, line)) return false;
    }
    return true;
  }

  clearLine() {
    this.ui.say(null);
  }

  async expect(situation: string, npcId: string, keys: string[], fallback: Record<string, SentSrc[]> | undefined, accept: Readonly<Record<string, readonly string[]>> = {}) {
    if (this.turn || this.playback) return null;
    const options = keys.flatMap((key) => this.resolve(situation, npcId, key, fallback, true) ?? []);
    return this.expectLines(options, learnerTurn(options, accept));
  }

  expectLines(options: KitLine[], speech: SpeechMatcher) {
    if (this.turn || this.playback || !options.length) return Promise.resolve(null);
    return new Promise<KitLine | null>((finish) => {
      this.turn = { options, speech, finish, retries: 0 };
      this.attend(true);
      this.ui.choices(options);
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
    if (!turn || !line || turn.choosing || this.paused || this.playback) return;
    this.stopListening();
    this.attend(false);
    this.feedback("understood");
    this.ui.choices([]);
    this.ui.answer?.(line);
    if (spoken) {
      this.turn = null;
      turn.finish(line);
      return;
    }
    turn.choosing = true;
    const gender = useStore.getState().progress.profile?.gender;
    const voice = coachVoice(gender);
    const played = line.pieces ? this.playPieces(line, voice, 1, gender === "m", true) : this.play(line, voice, 1, gender === "m", true);
    void played.then((ok) => {
      if (this.turn !== turn) return;
      this.turn = null;
      turn.finish(ok ? line : null);
    });
  }

  skipTurn() {
    if (!this.playback && this.turn && !this.turn.choosing) {
      const turn = this.turn;
      this.turn = null;
      this.stopListening();
      this.attend(false);
      this.ui.choices([]);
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
    if (!turn || turn.choosing || this.playback || this.attempt?.running || this.paused || this.micHeld || !this.micOn || !speechSupported() || document.hidden) return;
    this.stopListening();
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
        if (answer) this.choose(answer.key, true);
        else {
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
    if (playing?.audible) audio.stop();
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
      if (this.ui.framePlayback || !playing.audible || audio.getState() !== "playing") playing.left -= dt;
      if (playing.completed || (!playing.waiting && playing.left <= 0)) this.endPlayback(true);
    }
    if (this.retryIn > 0 && (this.retryIn -= dt) <= 0) this.listen();
  }

  cancelTurn() {
    const turn = this.turn;
    this.turn = null;
    this.stopListening();
    this.attend(false);
    turn?.finish(null);
    this.ui.choices([]);
  }

  cancel() {
    this.releaseActor();
    this.micHeld = false;
    this.generation++;
    this.endPlayback(false);
    this.cancelTurn();
    this.clearLine();
    this.paused = false;
  }
}
