import { describe, expect, it } from "vitest";
import { snapCompleteRows } from "../src/ui/conversationRows";

describe("complete reading rows", () => {
  it("uses the tallest word + IPA + gloss stack on a wrapped line", () => {
    const result = snapCompleteRows(180, [
      { top: 8, bottom: 60 }, { top: 8, bottom: 74.75 },
      { top: 82.75, bottom: 149 }, { top: 82.75, bottom: 139 },
      { top: 157, bottom: 223 },
    ]);
    expect(result.rows).toHaveLength(3);
    expect(result.bottom).toBe(74.75);
    expect(result.complete).toBe(1);
    expect(result.bottom + 44).toBeLessThanOrEqual(180);
  });

  it("keeps a fully fitting turn including its last fractional gloss row", () => {
    const result = snapCompleteRows(226, [{ top: 8, bottom: 79 }, { top: 87, bottom: 217.375 }]);
    expect(result.more).toBe(false);
    expect(result.bottom).toBe(226);
    expect(result.complete).toBe(2);
  });

  it("never accepts a row even a fraction below the boundary", () => {
    const result = snapCompleteRows(200, [{ top: 4, bottom: 70.25 }, { top: 78, bottom: 156.125 }, { top: 164, bottom: 230 }]);
    expect(result.bottom).toBe(70.25); // 156.125 cannot fit above the 44px control.
  });

  it("replaces an incomplete reply with an explicit show-replies row", () => {
    const result = snapCompleteRows(52, [{ top: 4, bottom: 108 }, { top: 116, bottom: 220 }]);
    expect(result).toMatchObject({ top: 0, bottom: 0, complete: 0, more: true });
  });

  it("leaves complete replies followed by a more-replies row instead of a sliver", () => {
    const result = snapCompleteRows(215, [{ top: 4, bottom: 110 }, { top: 118, bottom: 224 }]);
    expect(result).toMatchObject({ bottom: 110, complete: 1, more: true });
  });

  it("hides an old reply's trailing gloss at the top after scrolling", () => {
    const result = snapCompleteRows(215, [{ top: -60, bottom: 46.25 }, { top: 54.25, bottom: 160.5 }]);
    expect(result).toMatchObject({ top: 47, bottom: 215, complete: 1, more: false });
  });

  it("offers expansion when only a trailing gloss is in view", () => {
    const result = snapCompleteRows(52, [{ top: -60, bottom: 44 }]);
    expect(result).toMatchObject({ bottom: 0, complete: 0, more: true });
  });

  it("reserves a reopen control while browsing, even at the transcript's end", () => {
    const result = snapCompleteRows(160, [{ top: 4, bottom: 68 }, { top: 76, bottom: 140 }], 44, true);
    expect(result).toMatchObject({ bottom: 68, complete: 1, more: true });
  });

  it("recomputes after gloss changes and never changes the measured viewport height", () => {
    const first = snapCompleteRows(200, [{ top: 4, bottom: 68 }, { top: 76, bottom: 140 }, { top: 148, bottom: 212 }]);
    const taller = snapCompleteRows(200, [{ top: 4, bottom: 88 }, { top: 96, bottom: 180 }, { top: 188, bottom: 272 }]);
    expect(first.bottom).toBe(140);
    expect(taller.bottom).toBe(88);
    expect(snapCompleteRows(200, first.rows)).toEqual(first);
  });

  it("handles an empty or zero-height viewport without a sliced row", () => {
    expect(snapCompleteRows(0, [{ top: 4, bottom: 68 }])).toMatchObject({ top: 0, bottom: 0, complete: 0 });
    expect(snapCompleteRows(52, [])).toMatchObject({ top: 0, bottom: 52, complete: 0, more: false });
  });
});
