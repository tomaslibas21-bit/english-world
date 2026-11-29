import { describe, expect, it } from "vitest";
import { partnerTranscriptHeight } from "../src/ui/conversationSplit";
import { transcriptScrollTop } from "../src/ui/conversationScroll";

const phone = {
  panelHeight: 633, viewportHeight: 844, headerHeight: 100, inputHeight: 110,
  turnHeight: 284.5625, transcriptPadding: 16, normalHeight: 152,
};

describe("portrait conversation split", () => {
  it.each([
    { ...phone, panelHeight: 534, viewportHeight: 667, turnHeight: 209.375, normalHeight: 123 },
    phone,
    { ...phone, panelHeight: 700, viewportHeight: 932, normalHeight: 168 },
  ])("fits the whole newest turn at viewport height $viewportHeight", (size) => {
    const height = partnerTranscriptHeight(size);
    expect(height).toBeGreaterThanOrEqual(size.turnHeight + size.transcriptPadding);
    expect(height).toBeLessThanOrEqual(size.panelHeight * 0.55);
    expect(size.panelHeight - size.headerHeight - height).toBeGreaterThanOrEqual(size.inputHeight + 72);
  });

  it("keeps the ordinary split when a short turn already fits", () => {
    expect(partnerTranscriptHeight({ ...phone, turnHeight: 100 })).toBe(phone.normalHeight);
  });

  it("caps a tall turn at 55% of the panel, with its top anchored and its end scrollable", () => {
    const height = partnerTranscriptHeight({ ...phone, turnHeight: 450 });
    expect(height).toBe(348);
    expect(transcriptScrollTop(height, 1000, { top: 530, height: 450 })).toBe(530);
  });

  it("caps the transcript at 45% of viewport height in a tall panel", () => {
    expect(partnerTranscriptHeight({
      ...phone, panelHeight: 800, viewportHeight: 844, turnHeight: 600,
    })).toBe(379);
  });

  it("reserves the mic and answer space when headers or the typing bar grow", () => {
    expect(partnerTranscriptHeight({ ...phone, headerHeight: 180, inputHeight: 180 })).toBe(201);
    expect(partnerTranscriptHeight({ ...phone, headerHeight: 600 })).toBe(0);
  });

  it("grows again for glosses and releases space when they are removed", () => {
    expect(partnerTranscriptHeight({ ...phone, turnHeight: 180 })).toBe(196);
    expect(partnerTranscriptHeight(phone)).toBe(301);
  });

  it("rounds content upward and caps downward so fractional pixels cannot clip a fitting turn", () => {
    expect(partnerTranscriptHeight({ ...phone, turnHeight: 208.2, transcriptPadding: 15.5 })).toBe(224);
    expect(partnerTranscriptHeight({ ...phone, panelHeight: 633.9, turnHeight: 600 })).toBe(348);
  });
});
