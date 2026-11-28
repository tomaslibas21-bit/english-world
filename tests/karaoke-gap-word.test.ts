import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { KaraokePractice, lineGap, wordGap, type KaraokePracticeMode } from "../src/game/karaoke/practice";
import { buildTimeline, withSungTranslations } from "../src/radio/lyrics";
import { KaraokeSession, type KaraokeState } from "../src/radio/karaokeSession";
import type { RadioOutput } from "../src/radio/output";
import type { SongLine } from "../src/radio/songs";
import { KaraokeLyricLine, KaraokeNextLine, KaraokeStage, karaokeDialogKeys } from "../src/ui/KaraokeStage";
import { EDITION } from "../src/edition";
import { KARAOKE_UI } from "../src/content/karaokeCopy";

const line: SongLine = {
  i: 0, s: 1, e: 4, src: "Hear the “night,”", lt: "Išgirsk naktį.",
  wt: ["Hear", "the", "“night,”"], w: [[1, 1.5], [1.5, 2], [2, 4]],
  u: [["Hear the", "Išgirsk", 2], ["“night,”", "naktį", 1]],
};
const next = { ...line, i: 1, s: 6, e: 9, w: line.w.map(([s, e]) => [s + 5, e + 5]) as SongLine["w"] };
const take = (lines: SongLine[] = [line, next]): KaraokeState => ({
  status: "paused", held: false, issue: null, song: null, timeline: buildTimeline(lines),
  practice: new KaraokePractice(lines, "word").snapshot(),
});
const renderStage = (state: KaraokeState, seconds = 2.5) => renderToStaticMarkup(createElement(KaraokeStage, {
  take: state, session: { position: () => seconds, cues: () => undefined, curtainRow: -1 } as KaraokeSession,
}));

describe("Fill in a word", () => {
  it("chooses one aligned single-word unit repeatably, preserving its punctuation", () => {
    const gap = wordGap(line)!;
    expect(gap).toEqual({ word: 2, unit: 1, prefix: "“", answer: "night", suffix: ",”" });
    expect(wordGap(structuredClone(line))).toEqual(gap);
    const many = { ...line, src: "Hear every night", wt: ["Hear", "every", "night"], u: [["Hear", "Išgirsk", 1], ["every", "kiekvieną", 1], ["night", "naktį", 1]] as SongLine["u"] };
    expect(new Set(Array.from({ length: 12 }, () => wordGap(many)!.word)).size).toBe(1);
    expect(wordGap(many)?.word).toBeGreaterThanOrEqual(0);
    expect(wordGap(many)?.word).toBeLessThan(3);
  });

  it("hides a telling word, and a little word only when the line has nothing else", () => {
    const row = (src: string, glosses: string[]): SongLine => {
      const wt = src.split(" ");
      return { ...line, src, wt, w: wt.map((_, i) => [1 + i * 0.5, 1.5 + i * 0.5]) as SongLine["w"], e: 1.5 + wt.length * 0.5,
        u: wt.map((word, i) => [word, glosses[i] ?? "x", 1]) as SongLine["u"] };
    };
    // every id gives the same kind of answer: never "And", "I", "the", «y», «la», «que»
    for (let i = 0; i < 24; i++) {
      expect(["walked", "harbor"]).toContain(wordGap({ ...row("And I walked to the harbor", []), i })?.answer);
      expect(["abuela", "canta", "cocina"]).toContain(wordGap({ ...row("Y la abuela canta en la cocina", []), i })?.answer);
      expect(wordGap({ ...row("It's my first night,", []), i })?.answer).toMatch(/^(first|night)$/);
    }
    // nothing else to hide: the little word stays a gap, so the line still takes part
    expect(wordGap(row("And I do", []))?.answer).toMatch(/^(And|I|do)$/);
    expect(wordGap(row("Y yo no", []))?.answer).toMatch(/^(Y|yo|no)$/);
  });

  it("excludes repeated answers across case and punctuation, including repeats inside other units", () => {
    const mixed: SongLine = { ...line, src: "Night, night BRIGHT!", wt: ["Night,", "night", "BRIGHT!"],
      u: [["Night, night", "Naktis", 2], ["BRIGHT!", "šviesu", 1]] };
    expect(wordGap(mixed)?.answer).toBe("BRIGHT");
    const repeats: SongLine = { ...line, src: "Every evening, every (EVENING!)", wt: ["Every", "evening,", "every", "(EVENING!)"],
      w: [[1, 1.5], [1.5, 2], [2, 3], [3, 4]], u: [["Every", "Kiekvieną", 1], ["evening,", "vakarą", 1], ["every", "kiekvieną", 1], ["(EVENING!)", "vakarą", 1]] };
    expect(wordGap(repeats)).toBeNull();
    expect(renderStage(take([repeats, next]), 2)).not.toContain("karaoke-blank");
    expect(renderStage(take([repeats, next]), 7)).toContain("karaoke-blank");
    const repeatInPhrase = { ...line, src: "night and NIGHT!", wt: ["night", "and", "NIGHT!"], u: [["night and", "naktis ir", 2], ["NIGHT!", "naktis", 1]] as SongLine["u"] };
    expect(wordGap(repeatInPhrase)).toBeNull();
  });

  it("leaves short, helper, partial, mismatched and multiword-only rows intact", () => {
    const invalid: SongLine[] = [
      { ...line, part: "translation" }, { ...line, wt: ["Hear", "night"] }, { ...line, w: line.w.slice(1) },
      { ...line, w: [[1, 1.5], [1.5, 2], [2, 10]] },
      { ...line, u: [["Hear the", "Išgirsk", 2], ["different", "kita", 1]] },
      { ...line, u: [[line.src, line.lt, 3]] }, { ...line, u: [[line.src, line.lt, 0]] },
      { ...line, u: [...line.u, ["", "", 1]] },
    ];
    for (const row of invalid) expect(wordGap(row)).toBeNull();
    const html = renderStage(take([{ ...line, u: [[line.src, line.lt, 3]] }]));
    expect(html).not.toContain("karaoke-blank");
    expect(html).toContain("night,");
    expect(html).not.toContain(KARAOKE_UI.reveal);
    for (const mode of ["along", "echo"] as const) expect(lineGap(line, 0, { ...take().practice!, mode }, 2)).toBeUndefined();
  });

  it("reserves the same slot and hides the answer from DOM, accessible text, glosses and translation", () => {
    const gap = wordGap(line)!;
    const render = (hidden: boolean) => renderToStaticMarkup(createElement(KaraokeLyricLine, {
      line, word: 2, meaning: true, gap: { gap, hidden },
    }));
    const blank = render(true), revealed = render(false);
    for (const answer of ["night", "naktį", line.src, line.lt]) expect(blank).not.toContain(answer);
    expect(blank).toContain(KARAOKE_UI.missing);
    expect(blank).toContain(`lang="${EDITION.helper}">${KARAOKE_UI.missing}`);
    expect(blank).toContain('style="width:5ch"');
    expect(revealed).toContain('style="width:5ch"');
    expect(blank).toContain("“"); expect(blank).toContain(",”");
    expect(revealed).toContain("night"); expect(revealed).toContain("naktį");
    expect(revealed).toContain("karaoke-natural");
    expect(blank).not.toContain("visibility:hidden");
  });

  it("suppresses unrevealed target and helper previews, keeps shown previews English, and shows a helper when sung", () => {
    const state = take();
    const preview = renderToStaticMarkup(createElement(KaraokeNextLine, { take: state, row: 1, seconds: 0 }));
    expect(preview).toBe("");
    const shown = renderToStaticMarkup(createElement(KaraokeNextLine, { take: { ...state, practice: { ...state.practice!, revealed: [1] } }, row: 1, seconds: 0 }));
    expect(shown).toContain("night"); expect(shown).not.toContain(KARAOKE_UI.missing);
    const bilingual = withSungTranslations([{ ...line, s: 3, e: 6, w: line.w.map(([s, e]) => [s + 2, e + 2]) as SongLine["w"],
      lt: "The answer is night", en: { s: 1, e: 2.5 } }]);
    const sb = take(bilingual);
    expect(renderToStaticMarkup(createElement(KaraokeNextLine, { take: sb, row: 0, seconds: 0 }))).toBe("");
    expect(renderStage(sb, 1.5)).toContain("The answer is night");
    const hidden = renderStage(state);
    expect(hidden).not.toContain("karaoke-next");
    expect(hidden).not.toContain("night");
    expect(hidden).not.toContain(KARAOKE_UI.showMeaning);
    expect(hidden).toContain(KARAOKE_UI.reveal);
  });

  it("reveals by tap or sung end with the same tally, resets on replay and never counts a reveal or seek", async () => {
    let at = 0;
    const output: RadioOutput = {
      play: vi.fn(async (_url, offset) => { at = offset; return true; }), pause() {}, position: () => at,
      duration: () => 12, setVolume() {}, unlock() {}, onEnded: null, onStopped: null,
    };
    const session = new KaraokeSession({
      config: { index: "/index.json", files: null, recordings: null }, output,
      song: () => ({ id: "G01", t: "Home", tl: "", c: "g", n: 1, g: "", tp: "", d: 12, a: "/G01.mp3" }),
      token: () => null, fetchJson: async () => ({ L: [line, next] }), level: () => 1, held: false, resumeDelay: 700, close() {},
    });
    await session.start("G01", "word");
    expect(session.store.getState().practice?.revealed).toEqual([]);
    at = 2.5; session.tick(); session.revealWord();
    expect(session.store.getState().practice).toMatchObject({ revealed: [0], completed: 0 });
    expect(renderStage(session.store.getState())).toContain("night");
    const stable = session.store.getState().practice;
    session.revealWord(); expect(session.store.getState().practice).toBe(stable);
    at = 4; session.tick();
    expect(session.store.getState().practice?.completed).toBe(1);
    await session.replayLine();
    expect(lineGap(line, 0, session.store.getState().practice, session.position())?.hidden).toBe(true);
    at = 4; session.tick();
    expect(session.store.getState().practice).toMatchObject({ completed: 1, revealed: [0] });
    expect(renderStage(session.store.getState(), 4)).not.toContain("karaoke-blank");
    await session.seek(8); at = 9; session.tick();
    expect(session.store.getState().practice).toMatchObject({ completed: 1, revealed: [1] });
    expect(lineGap(next, 1, session.store.getState().practice, 9)?.hidden).toBe(false);
    session.close();
    expect(session.store.getState().practice).toBeUndefined();
  });

  it("auto-reveals at the line end even when its final timed word ended earlier", () => {
    const early = { ...line, w: [[1, 1.5], [1.5, 2], [2, 3]] as SongLine["w"] };
    for (const mode of ["along", "word"] as KaraokePracticeMode[]) {
      const practice = new KaraokePractice([early], mode);
      practice.advance(0, 3.5);
      expect(lineGap(early, 0, practice.snapshot(), 3.5)?.hidden).toBe(mode === "word" ? true : undefined);
      practice.advance(3.5, 4);
      expect(practice.snapshot().completed).toBe(1);
      if (mode === "word") expect(practice.snapshot().revealed).toEqual([0]);
    }
  });

  it("allows the next native Tab after Reveal focuses the readable sentence, while trapping the dialog edges", () => {
    const first = { focus: vi.fn() }, last = { focus: vi.fn() }, sentence = {};
    const preventDefault = vi.fn();
    const currentTarget = { querySelectorAll: () => [first, last], contains: (node: unknown) => node === sentence };
    const event = { key: "Tab", shiftKey: false, stopPropagation() {}, preventDefault, currentTarget };
    const document = { activeElement: sentence };
    vi.stubGlobal("document", document);
    try {
      karaokeDialogKeys(event as never, () => {});
      expect(preventDefault).not.toHaveBeenCalled();
      document.activeElement = last;
      karaokeDialogKeys(event as never, () => {});
      expect(preventDefault).toHaveBeenCalledOnce();
      expect(first.focus).toHaveBeenCalledOnce();
    } finally { vi.unstubAllGlobals(); }
  });
});
