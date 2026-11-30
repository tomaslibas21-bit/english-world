import { describe, expect, it } from "vitest";
import { transcriptScrollTop, transcriptTailSpace } from "../src/ui/conversationScroll";

describe("conversation transcript scrolling", () => {
  it("starts an overflowing partner turn at the top", () => {
    expect(transcriptScrollTop(140, 600, { top: 380, height: 210 })).toBe(380);
  });

  it("keeps the entire partner turn and as much of the last 32px as fits", () => {
    expect(transcriptScrollTop(160, 580, { top: 400, height: 140 })).toBe(380);
    expect(transcriptScrollTop(180, 620, { top: 400, height: 140 })).toBe(368);
    expect(transcriptScrollTop(140, 580, { top: 400, height: 140 })).toBe(400);
  });

  it("clamps short turns to the scrollable range", () => {
    expect(transcriptScrollTop(200, 540, { top: 450, height: 80 })).toBe(340);
    expect(transcriptScrollTop(200, 150, { top: 8, height: 120 })).toBe(0);
    expect(transcriptScrollTop(160, 300, { top: 8, height: 100 })).toBe(0);
  });

  it("finds the new start when options shrink the panel or glosses increase turn height", () => {
    expect(transcriptScrollTop(220, 560, { top: 380, height: 140 })).toBe(340);
    expect(transcriptScrollTop(100, 560, { top: 380, height: 140 })).toBe(380);
    expect(transcriptScrollTop(220, 710, { top: 450, height: 250 })).toBe(450);
  });

  it("rounds toward the beginning so fractional offsets leave the first pixel visible", () => {
    expect(transcriptScrollTop(100, 520, { top: 220.7, height: 250 })).toBe(220);
  });

  it("keeps both edges visible when a fitting turn has fractional bounds", () => {
    const top = transcriptScrollTop(301, 710, { top: 400.6, height: 284.5625 });
    expect(400.6 - top).toBeGreaterThanOrEqual(0);
    expect(400.6 + 284.5625 - top).toBeLessThanOrEqual(301);
  });

  it("reduces the scroll target when the panel grows after the partner turn arrives", () => {
    const turn = { top: 285.078125, height: 357.75 };
    expect(transcriptScrollTop(152, 1000, turn)).toBe(285);
    const top = transcriptScrollTop(374, 1000, turn);
    expect(top).toBe(269);
    expect(turn.top - top).toBeLessThanOrEqual(Math.min(32, 374 - turn.height));
    expect(turn.top + turn.height - top).toBeLessThanOrEqual(374);
  });

  it("continues scrolling to the bottom for learner lines", () => {
    expect(transcriptScrollTop(200, 540)).toBe(340);
    expect(transcriptScrollTop(200, 180)).toBe(0);
  });

  it("anchors the speaker label when the whole previous bubble cannot fit in landscape", () => {
    const turn = { top: 300, height: 209 };
    const previous = { top: 215, height: 75 };
    const tail = transcriptTailSpace(274, turn, previous);
    expect(tail).toBe(65);
    expect(transcriptScrollTop(274, 517 + tail, turn, previous)).toBe(300);
  });

  it("shows a complete previous bubble with a clean top when both bubbles fit", () => {
    const turn = { top: 300, height: 120 };
    const previous = { top: 215, height: 75 };
    const tail = transcriptTailSpace(274, turn, previous);
    expect(tail).toBe(69);
    expect(transcriptScrollTop(274, 428 + tail, turn, previous)).toBe(215);
  });
});
