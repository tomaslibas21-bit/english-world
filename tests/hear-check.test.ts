import { describe, expect, it } from "vitest";
import { assess } from "../tools/hear-check/matcher";
import { audioKey } from "../src/audio-key";
import { coachVoice } from "../src/content/voices";
import type { LearnerLine } from "../tools/hear-check/paths";

const row: LearnerLine = {
  town: "mh", situation: "s72-cafe", id: "kit:bs_a_price_5:bs_a_price_5", text: "That'll be ten dollars.",
  say: "That'll be ten dollars.", audioKey: "test", clip: null, options: ["That'll be ten dollars."], inScope: true,
  context: { matcher: "kit", options: [{ id: "bs_a_price_5", text: "That'll be ten dollars." }] },
};

describe("hear-check reports separate rule and form stages", () => {
  it("replays a price form against the game's current accepts", () => {
    const transcript = { audioKey: "test", text: "That'll be $10." };
    expect(assess(row, transcript, { rule: false, forms: false }).outcome).toBe("rejected");
    expect(assess(row, transcript, { rule: true, forms: false }).outcome).toBe("rejected");
    expect(assess(row, transcript, { rule: true, forms: true }).outcome).toBe("accepted");
  });
  it("keeps a different amount rejected", () => {
    expect(assess(row, { audioKey: "test", text: "That'll be $11." }, { rule: true, forms: true }).outcome).toBe("rejected");
  });
});


describe("scoped readings in special game matchers", () => {
  it.each([
    ["Light dances on wet stone.", "Light dances on whetstone."],
    ["There is a path for you here.", "There's a path for you here."],
  ])("tracks the forms stage for %s", (expected, heard) => {
    const line: LearnerLine = { town: "mh", situation: "x08-old-oak", id: "test:glyph", audioKey: "test", clip: null,
      text: expected, say: expected, options: [expected], inScope: true,
      context: { matcher: "cave", options: [{ id: "test", text: expected }] } };
    expect(assess(line, { audioKey: "test", text: heard }, { rule: true, forms: false }).outcome).toBe("rejected");
    expect(assess(line, { audioKey: "test", text: heard }, { rule: true, forms: true }).outcome).toBe("accepted");
    expect(assess(line, { audioKey: "test", text: "never " + heard }, { rule: true, forms: true }).outcome).toBe("rejected");
  });
  it("accepts nineball while preserving the called ball and pocket", () => {
    const expected = "Nine ball, near right corner.";
    const line: LearnerLine = { town: "mh", situation: "x01-pool-hall", id: "test:call", audioKey: "test", clip: null,
      text: expected, say: expected, options: [expected], inScope: true,
      context: { matcher: "billiards", options: [{ id: "9:nr", text: expected }] } };
    expect(assess(line, { audioKey: "test", text: "Nineball, near right corner." }, { rule: true, forms: false }).outcome).toBe("rejected");
    expect(assess(line, { audioKey: "test", text: "Nineball, near right corner." }, { rule: true, forms: true }).outcome).toBe("accepted");
    expect(assess(line, { audioKey: "test", text: "Nineball, near left corner." }, { rule: true, forms: true }).outcome).not.toBe("accepted");
  });
  it("scopes 2050 to the offered twenty-fifty fare", () => {
    const expected = "That's twenty fifty.";
    const line: LearnerLine = { ...row, situation: "s66-taxi", id: "kit:tx_r3_a_fare:tx_r3_a_fare", text: expected, say: expected,
      options: [expected], context: { matcher: "kit", options: [{ id: "tx_r3_a_fare", text: expected }] } };
    expect(assess(line, { audioKey: "test", text: "That's 2050." }, { rule: true, forms: false }).outcome).toBe("rejected");
    expect(assess(line, { audioKey: "test", text: "That's 2050." }, { rule: true, forms: true }).outcome).toBe("accepted");
    expect(assess(line, { audioKey: "test", text: "That's 2051." }, { rule: true, forms: true }).outcome).not.toBe("accepted");
  });

});


describe("offered forms are separate from the general rule", () => {
  it("replays a scoped form with the general rule disabled", () => {
    const expected = "Hi! I'm here about the car.";
    const line: LearnerLine = { ...row, situation: "p25-used-car", id: "test:offered", text: expected, say: expected,
      options: [expected], context: { sim: 0, seed: 1, gender: "m", prefix: [] } };
    const transcript = { audioKey: "test", text: "Hi! I'm here about the carr." };
    expect(assess(line, transcript, { rule: false, forms: false }).outcome).not.toBe("accepted");
    expect(assess(line, transcript, { rule: false, forms: true }).outcome).toBe("accepted");
  });
});


describe("billiards homophones keep the command structure", () => {
  it("maps only the number slot and leaves the preposition to intact", () => {
    const expected = "Two ball, near right corner.";
    const line: LearnerLine = { ...row, situation: "x01-pool-hall", text: expected, say: expected, options: [expected],
      context: { matcher: "billiards", options: [{ id: "2:nr", text: expected }] } };
    expect(assess(line, { audioKey: "test", text: "two ball to near right corner" }, { rule: true, forms: true }).outcome).toBe("accepted");
    expect(assess(line, { audioKey: "test", text: "to bawl near write corner" }, { rule: true, forms: true }).outcome).toBe("accepted");
    expect(assess(line, { audioKey: "test", text: "four ball near right corner" }, { rule: true, forms: true }).outcome).not.toBe("accepted");
    expect(assess(line, { audioKey: "test", text: "no to bawl near write corner" }, { rule: true, forms: true }).outcome).not.toBe("accepted");
  });
});


describe("displayed and spoken models", () => {
  it("accepts the same recorded offer in words and digits without accepting another amount", () => {
    const expected = "I was thinking more along the lines of seven.";
    const line: LearnerLine = { ...row, situation: "p25-used-car", id: "test:spoken-offer", text: expected, say: expected,
      audioKey: audioKey(coachVoice("m", true), 1, expected),
      options: ["I was thinking more along the lines of $7,000."],
      context: { sim: 1, seed: 1, gender: "m", prefix: ["Hi! I'm here about the car.", "How many miles does it have?",
        "No, that's all, thanks.", "Can I take it around the block?", "It drives really nicely.", "Okay… let's talk.",
        "That's a bit more than I was hoping to spend. Is there any flexibility on the price?"] } };
    expect(assess(line, { audioKey: line.audioKey, text: "I was thinking mor along the lines of seven." }, { rule: true, forms: true }).outcome).toBe("accepted");
    expect(assess(line, { audioKey: line.audioKey, text: "I was thinking more along the lines of eight." }, { rule: true, forms: true }).outcome).not.toBe("accepted");
  });
});
