import { describe, expect, it } from "vitest";
import { endsSentence, lastPartnerSentence, hiddenSentences, lithuanianCountForm, replyScrollTop, replyTailSpace, replyTarget,
  snapCompleteRows } from "../src/ui/conversationRows";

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

  it("ends a folded phone excerpt at the last complete sentence, however far up", () => {
    const result = snapCompleteRows(300, [
      { top: 4, bottom: 70, sentenceEnd: true }, { top: 78, bottom: 150 }, { top: 158, bottom: 230 }, { top: 238, bottom: 310 },
    ], 44, false, Number.POSITIVE_INFINITY);
    expect(result.sentenceEndIndex).toBe(0);
    expect(result.bottom).toBe(70);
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

  it("prefers a complete sentence within 40px of the available portrait preview", () => {
    const boxes = [{ top: 4, bottom: 70 }, { top: 78, bottom: 128, sentenceEnd: true },
      { top: 136, bottom: 154 }, { top: 162, bottom: 230 }];
    const preferred = snapCompleteRows(210, boxes, 44, false, 40);
    expect(preferred.bottom).toBe(128);
    expect(preferred.sentenceEndIndex).toBe(1);
    expect(snapCompleteRows(210, boxes).bottom).toBe(154);
  });

  it("keeps word rows when the sentence ending is farther than 40px away", () => {
    const result = snapCompleteRows(210, [{ top: 4, bottom: 120, sentenceEnd: true },
      { top: 128, bottom: 154 }, { top: 162, bottom: 230 }], 44, false, 40);
    expect(result.bottom).toBe(154);
    expect(result.sentenceEndIndex).toBeUndefined();
  });

  it.each(["cat.", "¿Listo?", "Great!", "‘Yes.’"])("recognizes sentence ending %s", (word) => {
    expect(endsSentence(word)).toBe(true);
  });

  it.each(["Mr.", "Sr.", "Dr.", "Wait...", "Lou,", "word"])("does not use %s as a sentence ending", (word) => {
    expect(endsSentence(word)).toBe(false);
  });

  it("removes the blank band above the last reply and keeps the earlier-replies cue clear", () => {
    const rows = [{ top: -54, bottom: 46 }, { top: 54, bottom: 154 }];
    expect(replyScrollTop(160, 194, rows)).toBe(212); // last reply starts at 32 + 4.
    expect(replyScrollTop(160, 212, rows.map((r) => ({ top: r.top - 18, bottom: r.bottom - 18 })))).toBe(212);
    expect(replyScrollTop(160, 4, [{ top: -4, bottom: 96 }, { top: 104, bottom: 204 }])).toBe(0);
    expect(replyScrollTop(332, 100, [{ top: -20, bottom: 220 }, { top: 228, bottom: 328 }])).toBe(292);
  });

  it("adds only the tail needed to align a reply at the end and stays stable when measured again", () => {
    const rows = [{ top: 120, bottom: 212 }, { top: 220, bottom: 320 }];
    expect(replyTailSpace(192, 356, 28, rows)).toBe(48); // the last reply starts 32 + 4 below the top.
    expect(replyTailSpace(192, 404, 28, rows, 48)).toBe(48);
    expect(replyTailSpace(192, 300, 28, [{ top: 140, bottom: 212 }])).toBe(0); // nothing cut at the natural end
  });

  it("keeps the controls after the last reply in view instead of a tail that would push them out", () => {
    // 100px of other tasks and "Daugiau frazių" follow the last reply: the list simply ends with them.
    expect(replyTailSpace(192, 420, 28, [{ top: 120, bottom: 212 }, { top: 220, bottom: 320 }])).toBe(0);
  });

  it("never scrolls back from the end of the list or past it", () => {
    const rows = [{ top: -54, bottom: 46 }, { top: 54, bottom: 154 }];
    expect(replyScrollTop(160, 300, rows, 32, 300)).toBe(300);
    expect(replyScrollTop(160, 194, rows, 32, 200)).toBe(200); // the end is nearer than the first reply's top
    expect(replyScrollTop(160, 194, rows, 32, 400)).toBe(212);
  });

  it("keeps a partially visible tall reply in view instead of jumping to the controls below it", () => {
    const rows = [{ top: -4, bottom: 220 }, { top: 222, bottom: 380 }];
    expect(replyScrollTop(160, 40, rows, 32, 500)).toBe(40);
  });

  it("lets a reply too tall for the space below the cue take the top", () => {
    expect(replyTarget(1, { top: 0, bottom: 142 }, 169)).toBe(4);
    expect(replyTarget(1, { top: 0, bottom: 100 }, 169)).toBe(36);
    expect(replyTarget(0, { top: 0, bottom: 100 }, 169)).toBe(4);
    expect(replyScrollTop(169, 71, [{ top: -34, bottom: 36 }, { top: 36, bottom: 108 }, { top: 108, bottom: 250 }]))
      .toBe(71 + 36 - 36); // the middle reply already rests below the cue
    expect(replyScrollTop(169, 160, [{ top: -50, bottom: 22 }, { top: 22, bottom: 164 }])).toBe(178);
  });

  it("does not offer more replies when the ones above were scrolled past at the end", () => {
    expect(snapCompleteRows(137, [{ top: -13, bottom: 76 }], 44, false, 0, true)).toMatchObject({ more: false, bottom: 137 });
    expect(snapCompleteRows(137, [{ top: -13, bottom: 76 }])).toMatchObject({ more: true });
  });

  it.each([[1, "one"], [2, "few"], [9, "few"], [10, "many"], [11, "many"], [12, "many"], [19, "many"], [20, "many"],
    [21, "one"], [22, "few"], [111, "many"]] as const)("uses the Lithuanian count form for %i", (n, form) => {
    expect(lithuanianCountForm(n)).toBe(form);
  });

  it("counts the sentences with hidden words, including an unpunctuated line", () => {
    const unit = (word: string, hidden = false) => ({ word, hidden });
    expect(hiddenSentences([[unit("Phew!"), unit("Thanks"), unit("for"), unit("waiting.", true)],
      [unit("I'm", true), unit("Sam", true)], [unit("Nice.", true)]])).toBe(3);
    expect(hiddenSentences([[unit("Hi."), unit("Come"), unit("in.")]])).toBe(0);
  });
});

it("retains the complete final question with its IPA source and gloss columns", () => {
  const sentence = { en: "Welcome! What would you like?", say: "Welcome! What would you like?", nat: "A natural translation",
    units: [{ en: "Welcome!", lt: "Sveiki!" }, { en: "What", lt: "Ko" }, { en: "would you like?", lt: "norėtumėte?" }] };
  expect(lastPartnerSentence(sentence)).toEqual({ en: "What would you like?", say: "What would you like?", nat: "",
    units: sentence.units.slice(1) });
});

it("keeps the question when a courtesy follows, and the final request without a question mark", () => {
  const spoken = (...words: string[]) => lastPartnerSentence({
    en: words.join(" "), say: words.join(" "), nat: "", units: words.map((en) => ({ en, lt: "" })),
  }).en;
  expect(spoken("Welcome.", "How", "long?", "Take your time.")).toBe("How long? Take your time.");
  expect(spoken("Buenas.", "¿Me permite", "su pasaporte?")).toBe("¿Me permite su pasaporte?");
  expect(spoken("Next!", "Hello.", "Your passport,", "please.")).toBe("Your passport, please.");
});
