import { describe, expect, it } from "vitest";
import { readLearnerTurn } from "../src/game/kit/learnerTurn";
import { SITUATION_BY_ID } from "../src/content/situations";
import { offeredAnswer, type OfferedAnswer } from "../src/convo/offeredAnswer";
import { optionsAt, restore } from "../tools/hear-check/conversation";
import { spanish } from "../tools/hear-check/edition";

const option = (en: string, repairable = true): OfferedAnswer => ({ en, nat: "", say: en, units: [], repairable });
const match = (heard: string, options: OfferedAnswer[], es = false) => offeredAnswer(heard, options, () => true, es)?.en;

describe("conservative repair of offered answers", () => {
  it.skipIf(spanish)("accepts the owner's Chrome transcript at P30's responsibility turn", () => {
    const sit = SITUATION_BY_ID["p30-start-over"];
    const context = {
      sim: 0, seed: 1, gender: "m" as const,
      prefix: ["Hi Dan. Can we talk?", "I'm truly sorry for what I said at your barbecue."],
    };
    const heard = "rides at heavy coat and I wore it too long";
    const intents = sit.intents!;
    const why = intents.why_silent;
    const original = {
      ...sit, id: sit.id + "-without-asr-form",
      intents: { ...intents, why_silent: { ...why, patterns: why.patterns.filter((pattern) => !/^(?:rides at|brides a) heavy coat/.test(pattern)) } },
    };
    const conv = restore(original, context);
    expect(conv.effectiveStep()?.id).toBe("responsibility");
    const options = optionsAt(conv, "m", [heard]);
    expect(match(heard, options)).toBe("Pride's a heavy coat, and I wore it too long.");
    expect(restore(original, context).input(heard).understood).toBe(false);
    const out = conv.input(heard, options);
    expect(out.understood).toBe(true);
    expect(out.parse?.segments.map((segment) => segment.intent)).toContain("why_silent");
    expect(out.heard).toBe(heard);
    expect(conv.s.whyAnswered).toBe(true);
    expect(restore(sit, context).input(heard).parse?.segments[0]?.intent).toBe("why_silent");
    expect(restore(sit, context).input("rides at heavy coat").parse?.segments[0]?.intent).toBe("why_silent");
    expect(restore(sit, context).input("brides a heavy coat").parse?.segments[0]?.intent).toBe("why_silent");
  });

  it("uses exact CMU homophones when a sound key loses short words", () => {
    expect(match("eye saw your ad on Saturday.", [option("I saw your ad on Saturday.")])).toBe("I saw your ad on Saturday.");
    expect(match("Can yew help me with the door?", [option("Can you help me with the door?")])).toBe("Can you help me with the door?");
    expect(match("Please turn write at the next corner.", [option("Please turn right at the next corner.")])).toBe("Please turn right at the next corner.");
    expect(match("I can see four red lights today.", [option("I can see for red lights today.")])).toBeUndefined();
  });
  it.skipIf(spanish)("keeps a parsed free value strict until a scoped offered form applies", () => {
    const sit = SITUATION_BY_ID["p25-used-car"];
    const context = { sim: 0, seed: 1, gender: "m" as const, prefix: ["Hi! I'm here about the car."] };
    const heard = "How many miles does it halve?";
    const conv = restore(sit, context, false);
    const options = optionsAt(conv, "m", [heard]);
    const out = conv.input(heard, options);
    expect(out.parse?.segments.map((part) => part.intent)).not.toEqual(["q_mileage"]);
    expect(restore(sit, context, true).input(heard, options).parse?.segments.map((part) => part.intent)).toEqual(["q_mileage"]);
    expect(restore(sit, context, false).input(heard).parse?.segments.map((part) => part.intent)).not.toEqual(["q_mileage"]);
  });

  it("keeps distinct options that differ in one content word", () => {
    const late = option("I should have called you on the late train.");
    const last = option("I should have called you on the last train.");
    expect(match(last.en, [late, last])).toBeUndefined();
    expect(match("I should have called you on the light train.", [late, last])).toBeUndefined();
  });

  it("does not repair a phonetic tie or substitute an unavailable content word", () => {
    const pack = option("I should have picked the blue pack today.");
    const bag = option("I should have picked the blue bag today.");
    expect(match("I should have picked the blue back today.", [pack, bag])).toBeUndefined();
    expect(match("I should have picked the blue chair today.", [pack])).toBeUndefined();
  });

  it("never inserts, removes or moves a negation", () => {
    expect(match("I can pick up the blue coat today.", [option("I can't pick up the blue coat today.")])).toBeUndefined();
    expect(match("I will ever pick up the blue coat.", [option("I will never pick up the blue coat.")])).toBeUndefined();
    expect(match("Nos vamos a subir en el camión.", [option("No vamos a subir en el camión.")], true)).toBeUndefined();
    expect(match("Llevamos nada de ropa para el viaje.", [option("Llevamos nadas de ropa para el viaje.")], true)).toBeUndefined();
  });

  it("keeps open answers and short cues strict", () => {
    const heard = "I should have picked the blue back today.";
    expect(match(heard, [])).toBeUndefined();
    expect(match(heard, [option("I should have picked the blue pack today.", false)])).toBeUndefined();
    expect(match("a big back", [option("a big pack")])).toBeUndefined();
  });

  it("gives a literal reading priority and skips conflicts between inferred readings", () => {
    const primary = { key: "primary" };
    const alternative = { key: "alternative" };
    const read = (heard: string, repair?: boolean) => ({
      answer: heard === "exact" ? alternative : repair ? (heard === "inferred" ? primary : alternative) : undefined,
    });
    expect(readLearnerTurn(read, ["inferred", "exact"])).toBe(alternative);
    expect(readLearnerTurn(read, ["inferred", "another inference"])).toBeUndefined();
    expect(readLearnerTurn(read, ["inferred", "inferred with no"])).toBeUndefined();
  });

  it.each([
    ["Para mañana necesito tre boleto de ida.", "Para mañana necesito tres boletos de ida.", false],
    ["Para mañana necesito los boleto de ida.", "Para mañana necesito los boletos de ida.", true],
    ["En la tarde bamos a comprar los boletos.", "En la tarde vamos a comprar los boletos.", true],
    ["Mi hermana se yama Ana y vive aquí.", "Mi hermana se llama Ana y vive aquí.", true],
  ])("checks Mexican Spanish speech sounds in %s", (heard, text, accepted) => {
    expect(match(heard, [option(text)], true)).toBe(accepted ? text : undefined);
  });
});
