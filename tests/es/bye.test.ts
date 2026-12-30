// "¡Que tenga buen día!": México says it without "un"; the neutral text and Spain with it (the owner, 14 Nov 2026); the learner's goodbye is understood either way, in every Spanish (s72's NLU tests; the owner, 14 Nov 2026).
import { describe, expect, it } from "vitest";
import { SITUATIONS, SITUATION_BY_ID } from "@/content/situations";
import { GLOBAL, GLOBAL_LINES } from "@/content/global";
import { NPCS } from "@/content/npcs";
import { Conversation } from "@/convo/dialogue";
import { setKnownNames } from "@/convo/slots";

describe("¡Que tenga (un) buen día!", () => {
  it("the neutral goodbye (and so Spain's) says „un buen día“, México's doesn't", () => {
    const line = (GLOBAL_LINES.g_bye_day as any[])[0];
    expect(line.neutral.en).toMatch(/\bun \| buen día/);
    expect(line.en).not.toMatch(/\bun \| buen día/);
    const s72 = SITUATIONS.find((s) => s.id === "s72-cafe")!;
    expect(JSON.stringify(s72.lines)).toContain("¡Que | tengas | un | buen día!");
  });

  it("during dinner at s73-restaurant, „¡Que tenga buen día!“ keeps the meal going until the bill", () => {
    setKnownNames(["Miller"]);
    const base = SITUATION_BY_ID["s73-restaurant"];
    const sit = {
      ...base,
      init: (c: any) => {
        base.init?.(c);
        Object.assign(c.s, { wrongTwist: false, soupTwist: false, facturaTwist: false, waitTwist: false, askSeat: false, askDessert: false, askBox: false });
      },
    };
    const conv = new Conversation(sit, { global: GLOBAL, npcs: NPCS, player: { name: "Miller", surname: "", gender: "m" }, visits: 1, seed: 3, memory: {} });
    conv.start();
    for (const turn of ["Mesa para uno.", "Una horchata, por favor.", "Quiero el pollo pibil.", "¡Que tenga buen día!"]) {
      conv.input(turn);
    }
    expect(conv.ended).toBe(false);
    expect((conv as any).s.paid).toBeFalsy();
    for (const turn of ["Todo muy rico, gracias.", "La cuenta, por favor.", "Con tarjeta.", "El quince por ciento."]) {
      conv.input(turn);
    }
    expect((conv as any).s.paid).toBe(true);
    expect(conv.completed).toBe(true);
  });
});
