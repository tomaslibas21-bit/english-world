import type { WebGLRenderer } from "three";
import { radio } from "../../radio";
import { useStore } from "../../state/store";
import { L } from "../../ui/i18n";
import { audio } from "../audio";
import { MODE_SAMPLES } from "../soundscape";
import type { ModeHost } from "../kit/host";
import type { GameMode, ModeInput } from "../kit/modes";
import { WaveFilm } from "./film";
import { HALL } from "./hall";
import { reducedMotion } from "../quality";
import { CINEMA_SEAT, CINEMA_SEAT_PROMPT, CINEMA_TICKETS, FILM_SECONDS, exposure, filmRect } from "./program";
import { Dialogue, type Delivery } from "./speech";
import { Score } from "./score";
import { cinemaOpening, useCinema } from "./state";

const SEAT_REACH = 1.8;

export class CinemaMode implements GameMode {
  readonly id = "cinema";
  readonly cleanScreen = "menu";
  readonly indoorPrompt = true;
  readonly conversation = { situation: CINEMA_TICKETS.situation, label: L("Žiūrėti filmuką") };
  private film?: WaveFilm;
  private speech?: Dialogue;
  private music?: Score;
  private delivery?: Delivery;
  private elapsed = 0;
  private lastExposure = -1;
  private lastOverrun = 0;
  private lastSize = "";
  private strokes = 0;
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
    this.film = new WaveFilm();
    this.speech = new Dialogue(this.film.coach.actor);
    // Cinema overrides the shared host’s entered() to suppress room music.
    // Warm its own five effects before the first ticket lands.
    audio.preload(MODE_SAMPLES.cinema);
    this.music = new Score();
    this.elapsed = this.strokes = this.lastOverrun = 0;
    this.lastExposure = -1;
    this.lastSize = "";
    this.delivery = undefined;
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
    if (!this.film || !this.speech || !this.music) return;
    if (document.hidden) { this.silence(); return; }
    const state = useCinema.getState();
    const reduced = reducedMotion();
    if (!state.paused) {
      this.elapsed = this.speech.advance(this.elapsed + (this.lastExposure < 0 ? 0 : dt));
      if (this.elapsed >= FILM_SECONDS) { this.exit(); return; }
      this.delivery = this.speech.delivery(this.elapsed);
      const paddle = this.elapsed >= 30 && this.elapsed < 32.5;
      const progress = this.delivery?.progress ?? (this.elapsed - 30) / 2;
      const strokes = paddle ? Math.min(3, Math.floor(3*progress + .65)) : 0;
      this.music.play(this.elapsed, strokes > this.strokes ? (strokes === 2 ? -1 : 1) : 0);
      this.strokes = strokes;
    }
    const time = exposure(this.elapsed, reduced);
    const { ipa, ltNatural } = useStore.getState().settings;
    const reading = ipa || ltNatural;
    const size = [width,height,renderer.getPixelRatio(),reading,reduced].join("/");
    const resized = size !== this.lastSize;
    const rect = !resized && state.rect ? state.rect : (HALL.rect ?? filmRect)(width,height,reading);
    const cardTime = time < 5.5 || (time >= 73 && time < 75.5) || time >= 79.5 ? time : null;
    const caption = this.speech.caption(this.elapsed, state.paused);
    if (state.cardTime !== cardTime || state.rect !== rect || state.caption !== caption) {
      useCinema.setState({ cardTime, rect, caption });
    }
    // When the clip outruns its slot the scenery holds, but its mouth
    // and the last paddle stroke continue to follow the recording.
    const overrun = reduced ? 0 : exposure(this.speech.overrun, false);
    if (time !== this.lastExposure || overrun !== this.lastOverrun || resized) {
      this.lastOverrun = overrun;
      this.film.pose(time, rect.aspect, reduced ? undefined : this.delivery);
      const film = this.film;
      if (HALL.draw) HALL.draw({ renderer, width, height, rect, time: this.elapsed, still: reduced, film: (r, alone) => film.draw(renderer, width, height, r, alone) });
      else film.draw(renderer, width, height, rect);
      this.lastSize = size;
      this.lastExposure = time;
    }
  }

  silence() {
    this.speech?.interrupt();
    this.music?.silence();
  }

  private onVisibility = () => { if (document.hidden) this.silence(); };

  action(name: string) {
    if (!this.active || name !== "pause") return;
    const paused = !useCinema.getState().paused;
    if (paused) this.silence();
    useCinema.setState({ paused, caption: this.speech?.caption(this.elapsed, paused) ?? null });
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
    this.speech?.dispose(); this.speech = undefined;
    this.music = undefined;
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
