import { afterEach, describe, expect, it, vi } from "vitest";
import { KaraokePractice, echoCalls, echoGap } from "../src/game/karaoke/practice";
import { KaraokeSession } from "../src/radio/karaokeSession";
import { withSungTranslations } from "../src/radio/lyrics";
import type { SongLine } from "../src/radio/songs";
import type { RadioOutput } from "../src/radio/output";

const row = (i: number, s: number, e: number): SongLine => ({
  i, s, e, sec: i, src: "Say it", lt: "Pasakyk", u: [["Say", "Pasakyk", 1], ["it", "tai", 1]], wt: ["Say", "it"], w: [[s, (s + e) / 2], [(s + e) / 2, e]],
});
const lines = [row(0, 1, 2), row(1, 3, 4)];
async function fixture(mode: "along" | "echo" = "echo", duration = 6, data = lines) {
  let at = 0;
  const output: RadioOutput = {
    play: vi.fn(async (_url, offset) => { at = offset; return true; }), pause: vi.fn(), position: () => at,
    duration: () => duration, setVolume() {}, unlock() {}, onEnded: null, onStopped: null,
  };
  const close = vi.fn();
  const session = new KaraokeSession({
    config: { index: "/songs/index.json", files: null, recordings: null }, output,
    song: () => ({ id: "G01", t: "Home", tl: "Namo", c: "g", n: 1, tp: "", g: "", d: duration, a: "/G01.mp3" }),
    token: () => null, fetchJson: async () => ({ L: data }), level: () => 1, held: false, resumeDelay: 700, close,
  });
  await session.start("G01", mode);
  return { session, output, close, at: (value: number) => { at = value; },
    step(to: number, elapsed = 0.05) { at = to; session.tick(elapsed); } };
}
afterEach(() => { vi.useRealTimers(); });

describe("silent Echo turns", () => {
  it("uses the course's duration/rate rule with both clamps and groups overlapping calls", () => {
    expect(echoGap({ start: 0, targetStart: 0, end: 0.1, rows: [0] })).toBe(2.2);
    expect(echoGap({ start: 0, targetStart: 0, end: 30, rows: [0] })).toBe(10);
    expect(echoGap({ start: 0, targetStart: 0, end: 3, rows: [0] }, 0.8)).toBeCloseTo(5.1125);
    const calls = echoCalls([row(0, 1, 3), row(1, 2.8, 4), row(2, 4, 5)]);
    expect(calls.map((call) => call.rows)).toEqual([[0, 1], [2]]);
    expect(calls[0].end).toBe(4);
  });

  it("waits for actual sung ends, holds the completed call and resumes at that exact media position", async () => {
    const f = await fixture();
    f.step(1.7);
    expect(f.session.store.getState().practice?.turn).toBeNull();
    f.step(2.02);
    expect(f.session.store.getState()).toMatchObject({ status: "paused", practice: { completed: 1, turn: { end: 2 }, remaining: 2.2 } });
    expect(f.session.position()).toBe(2);
    const calls = vi.mocked(f.output.play).mock.calls.length;
    f.session.tick(1);
    expect(f.session.store.getState().practice?.remaining).toBe(1.2);
    expect(f.output.play).toHaveBeenCalledTimes(calls);
    await f.session.continueTurn();
    expect(vi.mocked(f.output.play).mock.lastCall?.[1]).toBe(2);
    expect(f.session.store.getState().status).toBe("playing");
    f.session.close();
  });

  it("freezes the gap on pause, holds and reading, then resumes without counting a replay twice", async () => {
    vi.useFakeTimers();
    const f = await fixture();
    f.step(2);
    f.session.pause(); f.session.tick(9);
    expect(f.session.store.getState()).toMatchObject({ turnPaused: true, practice: { remaining: 2.2 } });
    await f.session.resume(); f.session.tick(0.5);
    expect(f.session.store.getState().practice?.remaining).toBe(1.7);
    f.session.setHeld(true); f.session.tick(9);
    expect(f.session.store.getState().practice?.remaining).toBe(1.7);
    f.session.setHeld(false); f.session.tick(1);
    expect(f.session.store.getState().practice?.remaining).toBe(1.7);
    await vi.advanceTimersByTimeAsync(700);
    f.session.setReading(true); f.session.tick(9);
    expect(f.session.store.getState().practice?.remaining).toBe(1.7);
    await f.session.setReading(false);
    await f.session.replayLine();
    expect(vi.mocked(f.output.play).mock.lastCall?.[1]).toBe(1);
    f.step(2);
    expect(f.session.store.getState().practice?.completed).toBe(1);
    f.session.close();
    await vi.advanceTimersByTimeAsync(10000);
    expect(f.close).toHaveBeenCalledOnce();
  });

  it("gives the last line its full turn even when ended fires at its last word", async () => {
    const f = await fixture("echo", 4);
    f.step(2); await f.session.continueTurn();
    f.at(4);
    f.output.onEnded!();
    expect(f.session.store.getState()).toMatchObject({ status: "paused", practice: { completed: 2, turn: { end: 4 } } });
    f.session.tick(2.3);
    expect(f.session.store.getState().curtain).toBe("holding");
    f.session.tick(1.4);
    expect(f.session.store.getState()).toMatchObject({ status: "ended", practice: { turn: null, completed: 2 } });
    f.session.close();
  });

  it("finishes after a final turn triggered by the frame loop before the ended event", async () => {
    const f = await fixture("echo", 4);
    f.step(2); await f.session.continueTurn();
    f.step(4);
    expect(f.session.store.getState().practice?.turn?.end).toBe(4);
    await f.session.continueTurn();
    f.session.tick(1.4);
    expect(f.session.store.getState().status).toBe("ended");
    f.session.close();
  });

  it("keeps the final curtain quiet after a skipped Echo and cancels a hidden turn's auto-resume", async () => {
    const f = await fixture();
    f.step(2); await f.session.continueTurn();
    f.step(4);
    f.session.interrupt(); f.session.tick(30);
    expect(f.session.store.getState().practice?.remaining).toBe(2.2);
    await f.session.resume();
    const plays = vi.mocked(f.output.play).mock.calls.length;
    await f.session.continueTurn();
    expect(f.session.curtainRow).toBe(1);
    f.session.setHeld(true); f.session.tick(10);
    expect(f.session.curtainSeconds).toBe(0);
    f.session.setHeld(false); f.session.tick(1.4);
    expect(f.session.store.getState().status).toBe("ended");
    expect(f.output.play).toHaveBeenCalledTimes(plays);
    f.session.close();
  });

  it("cues the actual helper words and leaves a long gap quiet until the visual count-in", () => {
    const bilingual = withSungTranslations([{ ...row(0, 3, 4), lt: "Say it", en: { s: 1, e: 2, w: [[1, 1.5], [1.5, 2]] } }, row(1, 12, 13)]);
    const practice = new KaraokePractice(bilingual, "echo");
    expect(practice.cues(0.1, 1)).toMatchObject({ dots: 2, lit: 1, next: { row: 0 } });
    expect(practice.cues(0.6, 1)).toMatchObject({ dots: 2, lit: 2 });
    expect(practice.cues(1.1, 1)).toMatchObject({ dots: 0, phrase: { row: 0 } });
    expect(practice.cues(4.1, 1)).toMatchObject({ dots: 3, lit: 0 });
    expect(practice.cues(10.82, 1)).toMatchObject({ dots: 3, lit: 1 });
    expect(practice.cues(11.86, 1)).toMatchObject({ dots: 3, lit: 3 });
  });

  it.each([-0.3, 0.3])("accepts a clap at %s seconds once per section and leaves the tally alone", (offset) => {
    const practice = new KaraokePractice([row(0, 1, 2), { ...row(1, 3, 4), sec: 0 }, row(2, 9, 10)], "along");
    expect(practice.clap(0.699)).toBe(false);
    expect(practice.clap(1 + offset)).toBe(true);
    expect(practice.cues(1 + offset + 0.15, 1).clap).toBe("hit");
    expect(practice.clap(3)).toBe(false);
    expect(practice.clap(9)).toBe(true);
    expect(practice.snapshot().completed).toBe(0);
  });

  it("offers zero timing cues during a private hold, in an Echo turn or while reading", async () => {
    const f = await fixture();
    f.step(0.9);
    expect(f.session.cues()?.clap).toBe("now");
    f.session.setReading(true);
    expect(f.session.cues()).toBeUndefined();
    expect(f.session.clap()).toBe(false);
    await f.session.setReading(false);
    f.step(2);
    f.session.setHeld(true);
    expect(f.session.cues()).toBeUndefined();
    expect(f.session.clap()).toBe(false);
    f.session.close();
  });

  it("fills the lead ring to the beat window and keeps the opportunity after an early tap", () => {
    const practice = new KaraokePractice([row(0, 6.79, 8)], "along");
    expect(practice.cues(5.58, 1)).toMatchObject({ clap: "rest", clapLead: 0 });
    expect(practice.clap(5.8)).toBe(false);
    expect(practice.cues(6.04, 1).clapLead).toBeCloseTo(0.5);
    expect(practice.cues(6.49, 1)).toMatchObject({ clap: "now", clapLead: 1 });
    expect(practice.clap(6.49)).toBe(true);
    expect(practice.takeClapSound(6.49, 1)).toBe(true);
    expect(practice.takeClapSound(6.5, 1)).toBe(false);
  });

  it("marks time only after the opening plays, then counts two pickups into 6.79 seconds", () => {
    const practice = new KaraokePractice([row(0, 6.79, 8)], "along", "SG01");
    expect(practice.cues(0, 1).pickup).toBe(0);
    expect(practice.cues(0.65, 1).pickup).toBeGreaterThan(practice.cues(0.325, 1).pickup + 0.5);
    expect(practice.cues(1.3, 0.8).pickup).toBeCloseTo(practice.cues(0.65, 1).pickup);
    expect(practice.cues(5.85, 1)).toMatchObject({ dots: 2, lit: 1, openingAccent: 1 });
    expect(practice.cues(6.3, 1)).toMatchObject({ dots: 2, lit: 2 });
    expect(practice.cues(6.51, 1)).toMatchObject({ dots: 2, lit: 2, clap: "now", phrase: undefined });
    expect(practice.cues(6.79, 1)).toMatchObject({ dots: 0, pickup: 0, clap: "rest", phrase: { start: 6.79 } });
  });

  it("responds visually at once, then fits only one sound between both languages' voiced words", () => {
    const helper = { ...row(0, 1, 2), part: "translation" as const, w: [[1, 1.45], [1.9, 2]] as SongLine["w"] };
    const target = row(0, 1.3, 1.6);
    const practice = new KaraokePractice([helper, target], "along");
    expect(practice.clap(1.29, 100)).toBe(true);
    expect(practice.cues(1.29, 1).clap).toBe("hit");
    expect(practice.takeClapSound(1.33, 1, 140)).toBe(false);
    expect(practice.takeClapSound(1.63, 1, 440)).toBe(false);
    expect(practice.clap(1.2)).toBe(false);
  });

  it("emits a queued sound only once and expires it in 150 ms even at slower speed", () => {
    const lines = [row(0, 1, 1.1), { ...row(1, 1.6, 2), sec: 0 }];
    const catchable = new KaraokePractice(lines, "along");
    expect(catchable.clap(1.01, 0)).toBe(true);
    expect(catchable.takeClapSound(1.12, 0.8, 137.5)).toBe(false);
    expect(catchable.takeClapSound(1.128, 0.8, 147.5)).toBe(true);
    expect(catchable.takeClapSound(1.129, 0.8, 148.75)).toBe(false);
    const expired = new KaraokePractice(lines, "along");
    expect(expired.clap(1.01, 0)).toBe(true);
    expect(expired.takeClapSound(1.13, 0.8, 150)).toBe(false);
  });

  it("scores SG01's pickup and two independent two-beat answers without changing lyric progress", () => {
    const song = [row(0, 6.79, 10.41), { ...row(1, 11.27, 13), sec: 0 }, row(2, 33.45, 36.03)];
    const practice = new KaraokePractice(song, "along", "SG01");
    expect(practice.clap(6.51, 0)).toBe(true);
    expect(practice.takeClapSound(6.51, 1, 0)).toBe(true);
    for (const [first, second, ...answers] of [[15.55, 16.19, 16.83, 17.48], [25.46, 26.10, 26.73, 27.37]]) {
      for (const mark of [first, second]) {
        expect(practice.cues(mark, 0.8)).toMatchObject({ clap: "call", mark: 1 });
        expect(practice.clap(mark)).toBe(false);
      }
      expect(practice.cues(answers[0] - 0.25, 1).clap).toBe("ready");
      for (const beat of answers) {
        expect(practice.cues(beat, 1).clap).toBe("now");
        expect(practice.clap(beat)).toBe(true);
        expect(practice.clap(beat + 0.01)).toBe(false);
        expect(practice.takeClapSound(beat, 1)).toBe(true);
      }
    }
    expect(practice.cues(19.39, 1).pickup).toBeGreaterThan(practice.cues(19.71, 1).pickup + 0.2);
    expect(practice.cues(32.5, 1).pickup).toBe(0);
    expect(practice.cues(33.45, 1).phrase?.start).toBe(33.45);
    expect(practice.snapshot().completed).toBe(0);
    const listener = new KaraokePractice(song, "along", "SG01");
    expect(listener.clap(17.48)).toBe(true); // The second answer stays available if the first one passes.
    expect(listener.advance(0, 36.03)).toBeNull();
    expect(listener.snapshot().completed).toBe(3);
  });

  it("drops a pending sound at an Echo boundary, private hold or seek", async () => {
    const echo = await fixture();
    echo.step(1.02);
    expect(echo.session.clap()).toBe(true);
    echo.step(2.03);
    expect(echo.session.takeClapSound()).toBe(false);
    await echo.session.continueTurn();
    echo.step(2.5);
    expect(echo.session.takeClapSound()).toBe(false);
    echo.session.close();

    const along = await fixture("along");
    along.step(1.02);
    expect(along.session.clap()).toBe(true);
    along.session.setHeld(true);
    expect(along.session.takeClapSound()).toBe(false);
    along.session.setHeld(false);
    await along.session.seek(2.3);
    await along.session.resume();
    expect(along.session.takeClapSound()).toBe(false);
    along.session.close();
  });

  it("counts continuous target rows once and gives seeks and previews no credit", async () => {
    const f = await fixture("along");
    f.step(2);
    expect(f.session.store.getState().practice?.completed).toBe(1);
    await f.session.replayLine(); f.step(2);
    expect(f.session.store.getState().practice?.completed).toBe(1);
    await f.session.seek(3.8); f.step(4.1);
    expect(f.session.store.getState().practice?.completed).toBe(1);
    await f.session.seek(3); f.step(4.1);
    expect(f.session.store.getState().practice?.completed).toBe(2);
    f.session.close();
  });

  it("keeps partial audible coverage across a pause and honors an explicit pause while reading", async () => {
    const f = await fixture("along");
    f.step(1.4); f.session.pause();
    await f.session.resume(); f.step(2);
    expect(f.session.store.getState().practice?.completed).toBe(1);
    f.session.setReading(true);
    f.session.pause();
    const plays = vi.mocked(f.output.play).mock.calls.length;
    await f.session.setReading(false);
    expect(f.output.play).toHaveBeenCalledTimes(plays);
    expect(f.session.store.getState().status).toBe("paused");
    f.session.close();
  });

  it("measures quiet turns in wall time while excluding time spent paused or hidden", async () => {
    vi.useFakeTimers();
    const f = await fixture();
    f.step(2);
    await vi.advanceTimersByTimeAsync(1000);
    f.session.tick();
    expect(f.session.store.getState().practice?.remaining).toBe(1.2);
    f.session.interrupt();
    await vi.advanceTimersByTimeAsync(30000);
    await f.session.resume();
    f.session.tick();
    expect(f.session.store.getState().practice?.remaining).toBe(1.2);
    f.session.close();
  });

  it("plays a bilingual helper before its target, holds overlaps together and counts only target rows", () => {
    const bilingual = withSungTranslations([{ ...row(0, 3, 4), lt: "Say it", en: { s: 1, e: 2, w: [[1, 1.5], [1.5, 2]] } }, row(1, 3.9, 5)]);
    const practice = new KaraokePractice(bilingual, "echo");
    expect(practice.calls).toEqual([{ start: 1, targetStart: 3, end: 5, rows: [1, 2] }]);
    expect(practice.advance(0, 4)).toBeNull();
    expect(practice.snapshot()).toMatchObject({ completed: 1, total: 2 });
    expect(practice.advance(4, 5)).toBe(5);
    expect(practice.snapshot().completed).toBe(2);
    expect(practice.replayAt(5)?.start).toBe(1);
  });
});
