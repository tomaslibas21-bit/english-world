import { describe, expect, it } from "vitest";
import { specificKey, specificOfferedAnswer, type OfferedForms } from "../../src/convo/specificForms";
import type { OfferedAnswer } from "../../src/convo/offeredAnswer";
import { learnerTurn } from "../../src/game/kit/learnerTurn";

const option = (en: string, repairable = true): OfferedAnswer => ({ en, say: en, nat: "", units: [], repairable });
const model = "I should have picked the blue pack today.";
const heard = "I should have picked the blue back today.";
const forms = (target: string, reading: string): OfferedForms => ({ test: { [specificKey(target)]: [specificKey(reading)] } });

describe("scoped offered-line forms", () => {
  it("uses the complete known reading only in its situation", () => {
    expect(specificOfferedAnswer("test", heard, [option(model)], false, forms(model, heard))?.en).toBe(model);
    expect(specificOfferedAnswer("elsewhere", heard, [option(model)], false, forms(model, heard))).toBeUndefined();
    expect(specificOfferedAnswer("test", "back", [option(model)], false, forms(model, heard))).toBeUndefined();
  });
  it("preserves open answers and uncertain choices", () => {
    expect(specificOfferedAnswer("test", heard, [option(model, false)], false, forms(model, heard))).toBeUndefined();
    const other = "I should have picked the blue bag today.";
    expect(specificOfferedAnswer("test", heard, [option(model), option(other)], false, forms(model, heard))).toBeUndefined();
    expect(specificOfferedAnswer("test", other, [option(model), option(other)], false, forms(model, other))).toBeUndefined();
  });
  it("allows a known normalization of its own literal model", () => {
    const target = "Listen before you cross.";
    const reading = "Listen before u cross.";
    expect(specificOfferedAnswer("test", reading, [option(target)], false, forms(target, reading))?.en).toBe(target);
  });
  it("does not choose between punctuation variants of a negative option", () => {
    const target = "No, coffee please.";
    const other = "No coffee, please.";
    const reading = "No, coffey please.";
    expect(specificOfferedAnswer("test", reading, [option(target), option(other, false)], false, forms(target, reading))).toBeUndefined();
  });
  it("rejects a negation change even if a bad form were entered", () => {
    const negative = "I will never pick the blue pack today.";
    const positive = "I will pick the blue pack today.";
    expect(specificOfferedAnswer("test", positive, [option(negative)], false, forms(negative, positive))).toBeUndefined();
    const changed = negative.replace("never", "not");
    expect(specificOfferedAnswer("test", changed, [option(negative)], false, forms(negative, changed))).toBeUndefined();
  });
  it("gives another literal kit option priority over an alias", () => {
    const turn = learnerTurn([{ key: "first", sentence: { en: "Sure, here you go." } },
      { key: "second", sentence: { en: "No, thanks." } }], { first: ["No, thanks."] });
    expect(turn.read("No, thanks.", false).answer?.key).toBe("second");
  });
  it("does not make an option's own short aliases compete with its model", () => {
    const turn = learnerTurn([{ key: "price", sentence: { en: "Son setenta y cinco pesos." } }], { price: ["setenta y cinco pesos", "setenta y cinco"] });
    expect(turn.read("Son setenta y cinco peso.").answer?.key).toBe("price");
  });
});
