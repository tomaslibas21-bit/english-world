import type { WebGLRenderer } from "three";
import { radio } from "../../radio";
import { useStore } from "../../state/store";
import { L } from "../../ui/i18n";
import { audio } from "../audio";
import type { ModeHost } from "../kit/host";
import type { GameMode, ModeInput } from "../kit/modes";
import { HarborFilm } from "./film";
import { reducedMotion } from "../quality";
import { ACCENTS, BEATS, CINEMA_SEAT, CINEMA_SEAT_PROMPT, CINEMA_TICKETS, FILM_FPS, FILM_SECONDS, HANDOFFS, SCORE_PULSE,
  exposure, filmRect, scoreNote } from "./program";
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
  private lastBeat = -1;
  private lastSize = "";
  private hold?: typeof HANDOFFS[number];
  private release?: typeof HANDOFFS[number];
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
    if (!state.paused && !this.hold && this.lastExposure >= 0) {
      if (this.release) {
        this.elapsed = storyboard ? this.release.after : before + Math.max(dt, 1 / FILM_FPS);
        this.release = undefined;
      } else {
        this.elapsed += dt;
      }
      if (state.playAlong) {
        this.hold = HANDOFFS.find(beat => before < beat.hold && this.elapsed >= beat.hold);
        if (this.hold) this.elapsed = this.hold.hold;
      }
    }
    if (this.elapsed >= FILM_SECONDS) { this.exit(); return; }

    const { shot, time } = exposure(this.elapsed, storyboard);
    if (this.hold) this.silence();
    else if (!state.paused) this.score(before, shot, state.playAlong);
    const size = width + "/" + height + "/" + renderer.getPixelRatio();
    const rect = state.rect && this.lastSize === size ? state.rect : filmRect(width, height);
    const fade = Math.max(0, (Math.floor(this.elapsed * 60) / 60 - BEATS.fade) / (FILM_SECONDS - BEATS.fade));
    if (state.title !== (shot === 0) || state.rect !== rect || state.fade !== fade) {
      useCinema.setState({ title: shot === 0, rect, fade });
    }
    const resized = this.lastSize !== size;
    if (this.lastExposure !== time || resized) {
      if (this.lastExposure !== time) this.film.pose(time, shot, Math.max(0, time - this.lastExposure));
      this.film.draw(renderer, width, height, rect);
      this.lastSize = size; this.lastExposure = time;
    }
    if (this.hold && (!state.target || resized)) {
      useCinema.setState({ target: { id: this.hold.id, ...this.film.target(rect) } });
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
    this.beatCut?.(); this.beatCut = undefined;
    for (const { cut } of this.accents) cut();
    this.accents.length = 0;
  }

  private onVisibility = () => { if (document.hidden) this.silence(); };

  action(name: string, value?: string | boolean) {
    if (!this.active) return;
    const { paused, playAlong } = useCinema.getState();
    if (name === "pause") {
      this.silence();
      useCinema.setState({ paused: !paused });
    } else if (name === "play-along") {
      if (playAlong) { this.hold = undefined; this.release = undefined; }
      useCinema.setState({ playAlong: !playAlong, target: null });
    } else if (name === "sandwich" && !paused && this.hold && this.hold.id === value) {
      this.release = this.hold;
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
