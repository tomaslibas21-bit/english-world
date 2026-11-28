import { poolCallCaption } from "../pool/caption";
import { showNpcCaption } from "../kit/npcCaption";
import type { WebGLRenderer } from "three";
import { radio } from "../../radio";
import { useStore } from "../../state/store";
import { L } from "../../ui/i18n";
import { audio } from "../audio";
import type { ModeHost } from "../kit/host";
import type { GameMode, ModeInput } from "../kit/modes";
import { poolCalls } from "../pool/calls";
import { HarborFilm } from "./film";
import { reducedMotion } from "../quality";
import { ACCENTS, BEATS, CATCH_TOLERANCE, CINEMA_SEAT, CINEMA_SEAT_PROMPT, CINEMA_TICKETS, FILM_FPS, FILM_SECONDS, HANDOFFS, PICKUP, REACH_SETTLE, SCORE_PULSE,
  exposure, filmRect, scoreNote, type CatchSide, type HandoffPose } from "./program";
import { cinemaOpening, useCinema } from "./state";

const SEAT_REACH = 1.8;

export class CinemaMode implements GameMode {
  readonly id = "cinema";
  readonly cleanScreen = "menu";
  readonly indoorPrompt = true;
  readonly conversation = { situation: CINEMA_TICKETS.situation, label: L("Žiūrėti filmuką") };
  private film?: HarborFilm;
  private elapsed = 0;
  private lastExposure = -1;
  private lastAim = 0;
  private weightFrom = 0;
  private reachElapsed = REACH_SETTLE;
  private lastBeat = -1;
  private lastSize = "";
  private hold?: typeof HANDOFFS[number];
  private release?: typeof HANDOFFS[number];
  private nextSide: CatchSide = Math.random() < 0.5 ? -1 : 1;
  private handoff: HandoffPose = { side: 0, aim: 0 };
  private call?: Promise<boolean>;
  private beatCut?: () => void;
  private accents: { until: number; cut: () => void }[] = [];
  private duckUntil = 0;
  private seatHeight?: number;

  constructor(private host: ModeHost, private museum: () => boolean) {}
  get active() { return !!this.film; }
  available() {
    const { conv } = useStore.getState();
    return this.museum() && conv.active && conv.sitId === this.conversation.situation && conv.completed && conv.phase === "ended";
  }
  prompt(x: number, z: number) {
    if (this.active || !this.museum()) return null;
    const distance = Math.hypot(x - CINEMA_SEAT.x, z - CINEMA_SEAT.z);
    return distance < SEAT_REACH ? { distance, kind: "cinema" as const, label: CINEMA_SEAT_PROMPT.label, hint: L(CINEMA_SEAT_PROMPT.lt) } : null;
  }
  start() {
    if (this.active || !this.museum() || !this.host.canStart(true) || this.host.rides.riding) return false;
    this.film = new HarborFilm();
    this.elapsed = 0; this.lastExposure = this.lastBeat = -1; this.lastSize = "";
    this.hold = undefined; this.release = undefined; this.duckUntil = 0;
    this.handoff = { side: this.nextSide, aim: 0, weight: 0 };
    this.nextSide = this.nextSide === -1 ? 1 : -1;
    this.lastAim = 0;
    this.weightFrom = 0; this.reachElapsed = REACH_SETTLE;
    document.addEventListener?.("visibilitychange", this.onVisibility);
    this.host.prepare();
    this.host.place(CINEMA_SEAT.x, CINEMA_SEAT.z, CINEMA_SEAT.heading);
    const player = this.host.player();
    this.seatHeight = player.seatY; player.seatY = 0.455; player.setAnim("sit");
    radio.hold("cinema", true); audio.hush("cinema", true, true);
    useCinema.setState({ ...cinemaOpening, justWatched: false });
    useStore.getState().setHud({ prompt: null, zoneBanner: null });
    this.host.entered(this.id);
    return true;
  }
  project(renderer: WebGLRenderer, width: number, height: number, dt: number) {
    if (!this.film) return;
    if (document.hidden) { this.silence(); return; }
    const state = useCinema.getState();
    const before = this.elapsed;
    const storyboard = reducedMotion();
    let newHold = false;
    if (!state.paused && !this.hold && this.lastExposure >= 0) {
      if (this.release) {
        this.elapsed = this.release.hold + 1 / FILM_FPS;
        if (this.release.id !== "share") {
          const { hz, length, level } = PICKUP;
          const cut = audio.pluck(hz, length, level);
          if (cut) this.accents.push({ until: this.elapsed + length, cut });
        }
        this.release = undefined;
      } else {
        this.elapsed += dt;
      }
      if (state.playAlong) {
        this.hold = HANDOFFS.find(beat => before < beat.hold && this.elapsed >= beat.hold);
        if (this.hold) {
          this.elapsed = this.hold.hold;
          newHold = true;
        }
      }
    }
    if (this.elapsed >= FILM_SECONDS) { this.exit(); return; }

    const { shot, time } = exposure(this.elapsed, storyboard, this.handoff.acknowledged);
    if (newHold) {
      this.silence();
      if (this.hold?.id === "catch") {
        const finishCaption = showNpcCaption(poolCallCaption(this.handoff.side < 0 ? "left" : "right"));
        const call = audio.playPoolCall(this.directionSample, useStore.getState().settings.slowVoice);
        this.call = call;
        void call.then((played) => { if (played) finishCaption?.(); }).finally(() => { if (this.call === call) this.call = undefined; });
      }
    } else if (!this.hold && !state.paused) this.score(before, shot, state.playAlong);
    const size = width + "/" + height + "/" + renderer.getPixelRatio();
    const rect = state.rect && this.lastSize === size ? state.rect : filmRect(width, height);
    const fade = Math.max(0, (Math.floor(this.elapsed * 60) / 60 - BEATS.fade) / (FILM_SECONDS - BEATS.fade));
    if (state.title !== (shot === 0) || state.rect !== rect || state.fade !== fade) {
      useCinema.setState({ title: shot === 0, rect, fade });
    }
    const resized = this.lastSize !== size;
    const steered = this.lastAim !== this.handoff.aim;
    const weighted = !state.paused && this.advanceReach(dt, storyboard);
    const exposed = this.lastExposure !== time;
    if (exposed || steered || weighted) {
      this.film.pose(time, shot, Math.max(0, time - this.lastExposure), this.handoff);
      this.lastAim = this.handoff.aim;
    }
    if (exposed || steered || weighted || resized) {
      this.film.draw(renderer, width, height, rect);
      this.lastSize = size; this.lastExposure = time;
    }
    if (this.hold && (newHold || !state.target || steered || resized)) {
      const { side, aim } = this.handoff;
      const target = this.film.target(rect);
      useCinema.setState({ target: { id: this.hold.id, x: target.x, y: target.y,
        ...(this.hold.id === "catch" && side && { catch: { side, aim, ready: this.aligned, travel: target.travel } }) } });
    }
  }

  private score(before: number, shot: number, playAlong: boolean) {
    let crossed = false;
    if (this.accents.length) this.accents = this.accents.filter(note => note.until > before);
    for (const cue of ACCENTS) {
      if (before >= cue.at || this.elapsed < cue.at) continue;
      crossed = true;
      this.duckUntil = Math.max(this.duckUntil, cue.at + cue.duck);
      const recorded = "sample" in cue ? audio.sampleShot(cue.sample) : undefined;
      if (recorded) this.accents.push({ until: this.elapsed + 1.6, cut: recorded });
      const notes = !recorded && "fallback" in cue ? [cue.fallback] : cue.notes;
      for (const note of notes) {
        const cut = audio.pluck(note.hz, note.length, note.level, note.delay);
        if (cut) this.accents.push({ until: this.elapsed + note.length + note.delay, cut });
      }
    }
    const beat = Math.floor(this.elapsed / SCORE_PULSE);
    const anticipating = playAlong && HANDOFFS.some(beat => this.elapsed >= beat.hold - 0.22 && this.elapsed < beat.action);
    if (!crossed && !anticipating && beat === this.lastBeat) return;
    this.beatCut?.(); this.beatCut = undefined;
    this.lastBeat = beat;
    if (crossed || this.elapsed < this.duckUntil || anticipating) return;
    const note = scoreNote(beat, shot);
    if (note) this.beatCut = audio.pluck(note.hz, note.length, note.level);
  }

  silence() {
    if (this.call) { audio.stop(); this.call = undefined; }
    this.beatCut?.(); this.beatCut = undefined;
    for (const { cut } of this.accents) cut();
    this.accents.length = 0;
  }

  private onVisibility = () => { if (document.hidden) this.silence(); };

  private get aligned() { return Math.abs(this.handoff.aim - this.handoff.side) <= CATCH_TOLERANCE; }
  private get directionSample() { return poolCalls[this.handoff.side < 0 ? "left" : "right"].sample; }

  private advanceReach(dt: number, storyboard: boolean) {
    if (this.reachElapsed >= REACH_SETTLE) return false;
    this.reachElapsed = storyboard ? REACH_SETTLE : Math.min(REACH_SETTLE, this.reachElapsed + dt);
    // Three 24 fps exposures settle the stance while the film clock is held.
    const u = Math.min(1, Math.floor((this.reachElapsed + 1e-9) * FILM_FPS) / (REACH_SETTLE * FILM_FPS));
    const weight = this.weightFrom + (this.handoff.aim - this.weightFrom) * u * u * (3 - 2 * u);
    if (weight === this.handoff.weight) return false;
    this.handoff.weight = weight;
    return true;
  }

  action(name: string, value?: string | boolean) {
    if (!this.active) return;
    const { paused, playAlong } = useCinema.getState();
    if (name === "pause") {
      this.silence();
      useCinema.setState({ paused: !paused });
    } else if (name === "play-along") {
      if (playAlong) {
        if (this.hold) { this.silence(); this.hold = undefined; }
      } else if (this.elapsed < BEATS.catchReady) {
        audio.preload([this.directionSample]);
      }
      useCinema.setState({ playAlong: !playAlong, target: null });
    } else if (!paused && this.hold?.id === "catch" && name === "aim" && typeof value === "string") {
      const aim = value === "left" ? this.handoff.aim - 0.25 : value === "right" ? this.handoff.aim + 0.25 : Number(value);
      if (!Number.isFinite(aim)) return;
      const next = Math.max(-1, Math.min(1, aim));
      if (next !== this.handoff.aim) {
        this.weightFrom = this.handoff.weight ?? 0;
        this.reachElapsed = 0;
        this.handoff.aim = next;
      }
    } else if (!paused && this.hold && (name === "sandwich" || name === "tap-sandwich") && this.hold.id === value) {
      if (this.hold.id === "catch" && name === "sandwich" && !this.aligned) return;
      this.release = this.hold;
      this.handoff.acknowledged = this.hold.id;
      this.hold = undefined;
      useCinema.setState({ target: null });
    }
  }
  input(input: ModeInput) {
    if (input.kind !== "key" || input.key !== "escape") return false;
    if (!input.repeat) this.exit();
    return true;
  }
  update() {} // The projector uses visible wall time and draws in place of the museum.
  tick() {
    if (!useCinema.getState().justWatched) return;
    const { x, z } = this.host.player().root.position;
    if (!this.museum() || Math.hypot(x - CINEMA_SEAT.x, z - CINEMA_SEAT.z) >= SEAT_REACH) {
      useCinema.setState({ justWatched: false });
    }
  }
  exit() {
    if (!this.film) return;
    this.silence();
    document.removeEventListener?.("visibilitychange", this.onVisibility);
    this.film.dispose(); this.film = undefined;
    this.hold = undefined;
    const player = this.host.player();
    player.seatY = this.seatHeight; player.setAnim("idle");
    this.host.place(CINEMA_SEAT.approachX, CINEMA_SEAT.z, CINEMA_SEAT.heading);
    audio.hush("cinema", false); radio.release("cinema");
    // Restore the task at the aisle even though the nearby seat offers another showing.
    useCinema.setState({ ...cinemaOpening, justWatched: true });
    this.host.left(this.id);
  }
  dispose() { this.exit(); useCinema.setState({ justWatched: false }); }
}
