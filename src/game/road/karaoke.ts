import type { Sentence } from "../../convo/compose";
import { EDITION } from "../../edition";
import { audio, type FilePlayback } from "../audio";
import { readingCue } from "./pacer";
import { ridePhraseParts } from "./ridePhraseText";
import type { Phrase } from "./words";

const STALL_MS = 1500, FADE_MS = 600;
export const WRONG_PHRASE_DELAY = 0.7;

// With no matching word recording, give longer units their share of the cue.
export function readingTimings(words: readonly string[], duration: number): Phrase["t"] {
  const length = words.join(" ").length || 1;
  let offset = 0;
  return words.map((word) => {
    const start = duration * offset / length;
    offset += word.length + 1;
    return [start, duration * Math.min(length, offset) / length];
  });
}

export function karaokeWords(timings: Phrase["t"], time: number, reduced = false) {
  if (reduced) return { lit: timings.length, current: -1 };
  let lit = 0, current = -1;
  for (const [i, [start, end]] of timings.entries()) {
    if (time < start) break;
    lit = i + 1;
    if (time < end) current = i;
  }
  return { lit, current };
}

type Line = {
  phrase: Phrase; timings: Phrase["t"]; sentence: Sentence; clip: FilePlayback; time: number; lastMove: number;
  fallbackAt?: number; fadeAt?: number; onClear?: () => void;
};

class Karaoke {
  private node?: HTMLDivElement;
  private spans: HTMLSpanElement[] = [];
  private line?: Line;
  private listeners = new Set<() => void>();
  private frame = 0;
  private nextPrompt?: string;
  private lit = 0;
  private current = -1;
  private motion?: MediaQueryList;

  get visible() { return this.line !== undefined; }
  playback(): FilePlayback | undefined {
    const line = this.line;
    if (!line) return;
    const player = this;
    // This is the clock of the whole presentation, including the load fallback and the final rest.
    const began = performance.now();
    return {
      get status() { return player.line === line ? "playing" : "ended"; },
      get currentTime() { return (performance.now() - began) / 1000; },
      stop() {},
    };
  }
  snapshot = () => this.line;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  attach = (node: HTMLDivElement | null) => {
    this.node = node ?? undefined;
    this.motion ??= globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
    this.spans = [];
    this.mountLine();
  };

  private mountLine() {
    if (!this.node) return;
    const phrase = this.line?.phrase;
    this.node.hidden = !phrase;
    this.node.classList.toggle("fading", this.line?.fadeAt !== undefined);
    this.spans = (phrase && ridePhraseParts(phrase.words))?.map((word, i) => {
      const span = document.createElement("span");
      span.className = "karaoke-word";
      span.textContent = word;
      span.classList.toggle("lit", !!this.motion?.matches || i < this.lit);
      span.classList.toggle("current", i === this.current);
      return span;
    }) ?? [];
    const units = this.line?.sentence.units ?? [];
    const counts = units.map(({ en }) => en.trim().split(/\s+/).length);
    if (!units.length || counts.reduce((total, count) => total + count, 0) !== this.spans.length) {
      this.node.replaceChildren(...this.spans.flatMap((span, i) => i ? [" ", span] : [span]));
      return;
    }
    const glosses = ridePhraseParts(units.map(({ lt }) => lt));
    let start = 0;
    this.node.replaceChildren(...glosses.map((text, i) => {
      const unit = document.createElement("span");
      unit.className = "karaoke-unit";
      const words = document.createElement("span");
      words.append(...this.spans.slice(start, start + counts[i]).flatMap((span, j) => j ? [" ", span] : [span]));
      start += counts[i];
      const gloss = document.createElement("small");
      gloss.className = "karaoke-gloss";
      gloss.lang = EDITION.helper;
      gloss.textContent = text;
      unit.append(words, gloss);
      return unit;
    }));
  }

  show(phrase: Phrase, sentence: Sentence, onClear?: () => void, play = (file: string) => audio.playFile(file)) {
    this.stop();
    const timings = phrase.t?.length === phrase.words.length ? phrase.t : readingTimings(phrase.words, readingCue(phrase.f));
    const line: Line = this.line = { phrase, timings, sentence, clip: play(phrase.fClip), time: 0, lastMove: performance.now(), onClear };
    this.mountLine();
    this.listeners.forEach((listener) => listener());
    const tick = (now: number) => {
      if (this.line !== line) return;
      this.update(line, now);
      if (this.line === line) this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  prompt(file: string, replay = false) {
    if (this.line && !replay) {
      if (this.line.fadeAt === undefined) this.nextPrompt = file;
      else audio.playFile(file);
    } else {
      if (this.line) this.stop();
      audio.playFile(file);
    }
  }

  stop() {
    const wasVisible = this.visible;
    const line = this.line;
    if (line) {
      line.clip.stop();
      cancelAnimationFrame(this.frame);
    }
    this.line = undefined;
    this.nextPrompt = undefined;
    this.lit = 0;
    this.current = -1;
    if (this.node) this.node.hidden = true;
    if (wasVisible) this.listeners.forEach((listener) => listener());
    line?.onClear?.();
  }

  private update(line: Line, now: number) {
    const end = line.timings.at(-1)?.[1] ?? 0;
    const { clip } = line;
    if (line.fallbackAt !== undefined) line.time = (now - line.fallbackAt) / 1000;
    else {
      if (clip.managedLoad && clip.status === "loading") line.lastMove = now;
      if (clip.currentTime > line.time && clip.status !== "loading") {
        line.time = clip.currentTime;
        line.lastMove = now;
      }
      const stalled = (clip.status === "loading" || clip.status === "playing") && now - line.lastMove >= STALL_MS;
      const tooShort = clip.status === "ended" && line.time + 0.06 < end;
      if (clip.status === "unavailable" || tooShort || stalled) {
        line.fallbackAt = now - line.time * 1000;
        clip.stop();
      }
    }
    const ended = line.fallbackAt === undefined ? clip.status === "ended" : line.time >= end;
    const time = ended ? end : line.fallbackAt === undefined && clip.status === "loading" ? -1 : line.time;
    const { lit, current } = karaokeWords(line.timings, time, this.motion?.matches);
    if (current !== this.current) {
      this.spans[this.current]?.classList.remove("current");
      this.spans[current]?.classList.add("current");
      this.current = current;
    }
    while (this.lit < lit) this.spans[this.lit++]?.classList.add("lit");
    if (ended && line.fadeAt === undefined) {
      line.fadeAt = now;
      this.node?.classList.add("fading");
      if (this.nextPrompt) {
        audio.playFile(this.nextPrompt);
        this.nextPrompt = undefined;
      }
    }
    if (line.fadeAt !== undefined && now - line.fadeAt >= FADE_MS) this.stop();
  }

  debug() {
    return { text: this.line?.phrase.f ?? "", current: this.current,
      lit: this.line?.phrase.words.slice(0, this.lit) ?? [], visible: !!this.line };
  }
}

export const karaoke = { road: new Karaoke(), sea: new Karaoke() };
