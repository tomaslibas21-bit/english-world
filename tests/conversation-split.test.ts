import { describe, expect, it } from "vitest";
import { choiceTranscriptHeight, partnerConversationSplit } from "../src/ui/conversationSplit";
import { transcriptScrollTop } from "../src/ui/conversationScroll";

const phone = {
  viewportHeight: 667, panelTop: 133.4, panelBottom: 0, headerHeight: 100, headingHeight: 57,
  inputHeight: 67, turnHeight: 284.5625, transcriptPadding: 16, portrait: true,
};

describe("conversation reading space", () => {
  it("moves the small phone panel upward until the last gloss row fits", () => {
    const split = partnerConversationSplit(phone);
    expect(split).toEqual({ panelTop: 89, transcriptHeight: 301 });
    expect(phone.viewportHeight - split.panelTop - split.transcriptHeight - phone.headerHeight
      - phone.headingHeight - phone.inputHeight).toBeGreaterThanOrEqual(52);
  });

  it.each([844, 932])("keeps a full turn and the scene when a %dpx viewport already has room", (viewportHeight) => {
    const size = { ...phone, viewportHeight, panelTop: viewportHeight === 844 ? 211 : 230 };
    const split = partnerConversationSplit(size);
    expect(split.panelTop).toBe(size.panelTop);
    expect(split.transcriptHeight).toBeGreaterThanOrEqual(size.turnHeight + size.transcriptPadding);
  });

  it.each([844, 932])("can also expand the taller %dpx phone upward for a longer turn", (viewportHeight) => {
    const size = { ...phone, viewportHeight, panelTop: viewportHeight * 0.25, turnHeight: viewportHeight * 0.5 };
    const split = partnerConversationSplit(size);
    expect(split.panelTop).toBeGreaterThanOrEqual(90);
    expect(split.panelTop).toBeLessThan(size.panelTop);
    expect(split.transcriptHeight).toBeGreaterThanOrEqual(size.turnHeight + size.transcriptPadding);
  });

  it("caps an oversized turn after using all available phone height and leaves its top visible", () => {
    const split = partnerConversationSplit({ ...phone, turnHeight: 600 });
    expect(split).toEqual({ panelTop: 64, transcriptHeight: 326 });
    expect(transcriptScrollTop(split.transcriptHeight, 1400, { top: 650, height: 600 })).toBe(650);
  });

  it("preserves the expanded height and panel position when glosses are turned off and restored", () => {
    const expanded = partnerConversationSplit(phone);
    const previous = { previousHeight: expanded.transcriptHeight, previousTop: expanded.panelTop };
    const plain = partnerConversationSplit({ ...phone, ...previous, turnHeight: 120 });
    expect(plain).toEqual(expanded);
    expect(partnerConversationSplit({ ...phone, ...previous })).toEqual(expanded);
  });

  it("returns a stable split when measuring the same content again after expansion", () => {
    const expanded = partnerConversationSplit(phone);
    let result = expanded;
    for (let i = 0; i < 10; i++) {
      result = partnerConversationSplit({ ...phone, previousHeight: result.transcriptHeight, previousTop: result.panelTop });
      expect(result).toEqual(expanded);
    }
  });

  it("allocates the full desktop turn and keeps room for its pinned heading, mic and choices", () => {
    const desktop = { ...phone, viewportHeight: 800, panelTop: 14, panelBottom: 14,
      headerHeight: 107, inputHeight: 110, turnHeight: 313.21875, transcriptPadding: 24, portrait: false };
    const split = partnerConversationSplit(desktop);
    expect(split).toEqual({ panelTop: 14, transcriptHeight: 338 });
    expect(800 - 28 - 107 - 57 - 110 - split.transcriptHeight).toBeGreaterThanOrEqual(96);
  });

  it("reserves extra microphone error guidance when it is needed", () => {
    const split = partnerConversationSplit({ ...phone, inputHeight: 180 });
    expect(split.panelTop).toBe(64);
    expect(split.transcriptHeight).toBe(213);
  });

  it("uses the keyboard viewport above the typing form for the partner question", () => {
    const split = partnerConversationSplit({
      ...phone, viewportHeight: 844, panelTop: 211, panelBottom: 334,
      headingHeight: 0, inputHeight: 120, turnHeight: 800,
      keyboardOpen: true, typing: true, expanded: true,
    });
    expect(split).toEqual({ panelTop: 0, transcriptHeight: 289 });
    expect(844 - 334 - split.panelTop - phone.headerHeight - split.transcriptHeight).toBe(121);
  });

  it("keeps the scene strip after switching from a desktop placement to portrait", () => {
    expect(partnerConversationSplit({ ...phone, panelTop: 14 }).panelTop).toBe(64);
  });

  it("rounds the fitting turn upward so fractional layout bounds leave its last row visible", () => {
    const size = { ...phone, viewportHeight: 844, panelTop: 211, turnHeight: 208.2, transcriptPadding: 15.5 };
    const split = partnerConversationSplit(size);
    expect(split.transcriptHeight).toBe(224);
    const top = transcriptScrollTop(split.transcriptHeight, 710, { top: 400.6, height: size.turnHeight });
    expect(400.6 - top).toBeGreaterThanOrEqual(0);
    expect(400.6 + size.turnHeight - top).toBeLessThanOrEqual(split.transcriptHeight);
  });

  it("uses the 64px scene strip before capping the short-phone date turn", () => {
    const split = partnerConversationSplit({ ...phone, turnHeight: 357.75 });
    expect(split).toEqual({ panelTop: 64, transcriptHeight: 326 });
    expect(transcriptScrollTop(split.transcriptHeight, 900, { top: 400, height: 357.75 })).toBe(400);
  });

  it("opens enough choice space for a complete model with IPA, gloss and controls", () => {
    const height = choiceTranscriptHeight(603, 100, 57, 67, 100, 8, 326);
    expect(height).toBe(194);
    expect(603 - 100 - height - 57 - 67 - 1 - 8).toBeGreaterThanOrEqual(100 + 44 + 32);
    expect(choiceTranscriptHeight(633, 100, 57, 67, 70, 8, 226)).toBe(226);
  });

  it("keeps the partner bubble’s text control reachable when replies need all remaining space", () => {
    expect(choiceTranscriptHeight(603, 100, 57, 67, 400, 8, 326)).toBe(44);
  });
});
