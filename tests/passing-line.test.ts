import { describe, expect, it } from "vitest";
import { estimatedSpeech, PassingLine, readingHold } from "../src/game/life/passingLine";

describe("passing lines", () => {
  it("keeps five seconds after estimated speech and counts Unicode characters", () => {
    expect(readingHold("X")).toBe(5);
    expect(estimatedSpeech("👋")).toBeCloseTo(1.145);
    const line = new PassingLine("Hey!", "Labas!", 10);
    expect(line.end).toBeCloseTo(16.28);
    expect(line.expired(16.27)).toBe(false);
    expect(line.expired(16.29)).toBe(true);
  });

  it("counts translation characters only while displayed, extending long lines", () => {
    expect(readingHold("X".repeat(60))).toBeCloseTo(6.1);
    expect(readingHold("X".repeat(30), "Ą".repeat(40))).toBeCloseTo(6.7);
    const english = new PassingLine("X".repeat(30), "Ą".repeat(40), 0);
    const translated = new PassingLine(english.text, english.translation, 0, true);
    expect(translated.end - english.end).toBeCloseTo(1.7);
  });

  it("waits for actual playback, then starts the complete hold", async () => {
    let finish!: (completed: boolean) => void;
    const playback = new Promise<boolean>((resolve) => { finish = resolve; });
    const line = new PassingLine("Hey!", "Labas!", 0);
    line.trackVoice(playback, () => 20);
    expect(line.expired(100)).toBe(false);
    finish(true);
    await playback;
    expect(line.end).toBe(25);
  });

  it("falls back to the estimate on a missing clip and ignores late completions after dismissal", () => {
    const line = new PassingLine("Hey!", "Labas!", 0);
    line.waitForVoice();
    line.finishVoice(false, 0.1);
    expect(line.end).toBeCloseTo(6.28);
    line.dismiss();
    line.finishVoice(true, 100);
    expect(line.expired(0)).toBe(true);
  });

  it("pins and reveals on the first tap, and dismisses on the second", () => {
    for (const translated of [false, true]) {
      const line = new PassingLine("Hey!", "Labas!", 0, translated);
      expect(line.tap()).toBe("pin");
      expect(line.translated).toBe(true);
      expect(line.end).toBe(Infinity);
      line.finishVoice(true, 100);
      expect(line.expired(10000)).toBe(false);
      expect(line.tap()).toBe("dismiss");
      expect(line.expired(10000)).toBe(true);
    }
  });

  it("gives a queued line a full reading hold when it becomes visible", () => {
    const line = new PassingLine("Hey!", "Labas!", 0);
    line.show(60);
    expect(line.end).toBe(65);
  });
});
