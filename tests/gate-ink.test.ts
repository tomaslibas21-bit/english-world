import { readFileSync } from "node:fs";
import { parse } from "postcss";
import { afterEach, describe, expect, it, vi } from "vitest";
import { audio, type FilePlayback } from "../src/game/audio";
import { startCue } from "../src/game/road/gateAudio";
import { karaokeWords, readingTimings } from "../src/game/road/karaoke";
import { CueClock } from "../src/game/road/pacer";
import type { Phrase, Prompt } from "../src/game/road/words";
import { followGateInk } from "../src/ui/kit/GateInk";

const phrase: Phrase = {
  id: "ink-test", f: "¿Dónde está el mar?", p: "Kur yra jūra?", topic: "sea",
  words: ["¿Dónde", "está", "el", "mar?"], t: [[.2, .5], [.6, .8], [.8, 1], [1.1, 1.4]],
  fClip: "target.mp3", pClip: "cue.mp3", src: "",
};
const prompt: Prompt = { phrase, word: { en: phrase.f, lt: phrase.p, situation: "" }, options: [phrase.f], right: 0 };
const css = readFileSync(new URL("../src/ui/kit/wordGates.css", import.meta.url), "utf8");

function inkNode() {
  const tokens = new Set<string>();
  return { classList: {
    contains: (name: string) => tokens.has(name),
    add: (name: string) => { tokens.add(name); },
    remove: (name: string) => { tokens.delete(name); },
    toggle: (name: string, on: boolean) => { if (on) tokens.add(name); else tokens.delete(name); return on; },
  } };
}

function ink() {
  const words = phrase.words.map(inkNode);
  const root = { ...inkNode(), querySelectorAll: () => words } as unknown as HTMLElement;
  const motion = Object.assign(new EventTarget(), { matches: false });
  return { root, words, motion, lit: () => words.filter((word) => word.classList.contains("lit")).length };
}

afterEach(() => vi.restoreAllMocks());

describe("gate phrase ink", () => {
  it.each([20, 30, 60, 120])("starts each word within one %i Hz frame of its voice timestamp", (hz) => {
    const frame = 1 / hz;
    const lateness: number[] = [];
    for (const startsAt of [.137, .713, 1.123]) {
      const playback = { status: "loading" as FilePlayback["status"], currentTime: 0, stop() {} };
      vi.spyOn(audio, "playGateClip").mockReturnValue(playback);
      const cue = startCue(prompt);
      expect(audio.playGateClip).toHaveBeenLastCalledWith(phrase.pClip, "cue");
      const view = ink();
      const stop = followGateInk(view.root, phrase.t, cue, false, view.motion as MediaQueryList);
      const writtenAt: number[] = [];
      expect(view.lit()).toBe(0);
      for (let tick = 1; tick <= Math.ceil((startsAt + 1.5) * hz); tick++) {
        const now = tick / hz;
        playback.status = now >= startsAt ? "playing" : "loading";
        playback.currentTime = Math.max(0, now - startsAt);
        cue.step(frame);
        if (now < startsAt) expect(view.lit()).toBe(0);
        view.words.forEach((word, i) => {
          if (word.classList.contains("lit") && writtenAt[i] === undefined) writtenAt[i] = now;
        });
      }
      expect(writtenAt).toHaveLength(phrase.words.length);
      writtenAt.forEach((at, i) => {
        const late = at - startsAt - phrase.t[i][0];
        expect(late).toBeGreaterThanOrEqual(-1e-9);
        expect(late).toBeLessThanOrEqual(frame + 1e-9);
        lateness.push(late);
      });
      stop();
    }
    process.stdout.write(`Gate ink ${hz} Hz: worst voice-to-word delay ${(Math.max(...lateness) * 1000).toFixed(2)} ms (one frame ${(frame * 1000).toFixed(2)} ms)\n`);
  });

  it("settles at the cue end, then rests 270 ms before a 220 ms fade; silent answers rest 710 ms", () => {
    const playback = { status: "playing" as FilePlayback["status"], currentTime: 1.3, stop() {} };
    const cue = new CueClock(1.4, playback);
    const view = ink();
    const stop = followGateInk(view.root, phrase.t, cue, true, view.motion as MediaQueryList);
    cue.step(1.3);
    expect(view.root.classList.contains("settled")).toBe(false);
    playback.status = "ended";
    cue.step(.1);
    expect(view.lit()).toBe(phrase.words.length);
    expect(view.root.classList.contains("settled")).toBe(true);
    const fade = css.match(/\.road-karaoke-panel:has\(\.gate-ink\.settled\)[^{}]*\{\s*animation: gate-ink-leave (\d+)ms (\d+)ms/);
    expect(fade?.slice(1).map(Number)).toEqual([220, 270]);
    expect(css).toMatch(/:has\(\.road-karaoke\.fading\)[^{}]*,\s*\.road-karaoke-panel:has\(\.gate-ink\.settled\)/);
    expect(css).toMatch(/:has\(\.gate-ink\[data-silent-answer\]\)[^{}]*\{ animation-delay: 710ms; \}/);
    stop();
  });

  it("writes every word immediately with reduced motion, including while the voice loads", () => {
    const cue = new CueClock(1.4, { status: "loading", currentTime: 0, stop() {} });
    const view = ink();
    view.motion.matches = true;
    const stop = followGateInk(view.root, phrase.t, cue, false, view.motion as MediaQueryList);
    expect(view.lit()).toBe(phrase.words.length);
    cue.step(.5);
    expect(view.lit()).toBe(phrase.words.length);
    view.motion.matches = false;
    view.motion.dispatchEvent(new Event("change"));
    expect(view.lit()).toBe(0);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*[^{}]*\{ transition: none;/);
    expect(css).toMatch(/:has\(\.road-karaoke\.fading, \.gate-ink\.settled\)[^{}]*\{ animation: none; \}/);
    stop();
  });

  it("uses a reading pace without timestamps", () => {
    const t = readingTimings(["Mucho", "gusto."], 1.2);
    expect(karaokeWords(t, .59).lit).toBe(1);
    expect(karaokeWords(t, .61).lit).toBe(2);
  });
});


it("keeps landscape GateInk beside the meters and the instruction clear of its measured PC bounds", () => {
  const road = parse(readFileSync(new URL("../src/ui/road.css", import.meta.url), "utf8"));
  const rules: Record<string, Record<string, string>> = {};
  road.walkAtRules("media", media => {
    if (media.params !== "(orientation: landscape) and (max-height: 520px)") return;
    media.walkRules(rule => {
      const values = rules[rule.selector] ??= {};
      rule.walkDecls(declaration => { values[declaration.prop] = declaration.value; });
    });
  });
  const cue = rules[".road-overlay .road-cue"], hint = rules[".road-overlay .road-hint"];
  // The cue's relative positioning incorrectly made the instruction a narrow column over the ink.
  expect(cue.position).toBe("static");
  expect(cue["max-width"]).toBe("50%");
  expect(cue.padding).toBe("0 7px");
  expect(hint.position).toBe("absolute");
  const [percent, subtract] = /calc\(([\d.]+)% - ([\d.]+)px\)/.exec(hint["max-width"])!.slice(1).map(Number);
  // PC-LT 844×390 review: ink [430,7,281,45.31], cue x=422/w=390, header x=32/w=780.
  const inkLeft = 430, headerLeft = 32, headerWidth = 780;
  const hintRight = headerLeft + parseFloat(hint.left) + headerWidth * percent / 100 - subtract;
  expect(inkLeft - hintRight).toBeGreaterThanOrEqual(6);
});
