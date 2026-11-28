import { describe, expect, it } from "vitest";
import { GLOBAL } from "@/content/global";
import { NPCS } from "@/content/npcs";
import { date } from "@/content/situations/s84-date";
import { Conversation } from "@/convo/dialogue";
import { setKnownNames } from "@/convo/slots";
import { playSim } from "../../tools/sim-play";

setKnownNames(["Tomas", "Mikalauskas"]);
const auto = date.sims![0].auto!;
const sharedNlu = new Map();

function arrive(id: string, s: Record<string, unknown> = {}, answers = auto) {
  const sit = { ...date, init: (c: Parameters<NonNullable<typeof date.init>>[0]) => { date.init!(c); Object.assign(c.s, s); } };
  const conv = new Conversation(sit, { global: GLOBAL, npcs: NPCS, player: { name: "Tomas", surname: "Mikalauskas", gender: "m" }, visits: 0, seed: 3, sharedNlu });
  conv.start();
  for (let guard = 0; (conv.pending?.id ?? conv.step) !== id && guard < 45 && !conv.ended; guard++) {
    const current = conv.pending?.id ?? conv.step ?? "";
    expect(answers[current], current).toBeTruthy();
    conv.input(answers[current]);
  }
  expect(conv.pending?.id ?? conv.step).toBe(id);
  return conv;
}

describe("Puerto Colibrí's longer first date", () => {
  it("always includes drinks, three distinct topics, the lightning round, one mishap and two spicy questions", { timeout: 30_000 }, () => {
    for (const seed of [1, 3, 7, 12]) {
      const run = playSim(date, { name: "Full evening", turns: [], auto, expect: { complete: true } }, seed);
      const steps = run.turns.map((t) => t.waiting);
      expect(run.conv.completed).toBe(true);
      expect(steps).toEqual(expect.arrayContaining(["drinks", "drinks_toast", "food_order", "qf", "qf2", "lightning_place", "looking_for", "looking_vulnerable", "dessert", "check_reach"]));
      expect(steps.filter((s) => /^topic_\w+$/.test(s) && !s.endsWith("_back"))).toHaveLength(3);
      expect(steps.filter((s) => /^lightning_/.test(s))).toHaveLength(2);
      expect(steps.filter((s) => /^qf/.test(s))).toHaveLength(2);
      expect(run.conv.s.abuelaBeats.length).toBeGreaterThanOrEqual(4);
      expect(run.conv.s.abuelaBeats.length).toBeLessThanOrEqual(6);
      expect(steps.filter((s) => /^spicy_/.test(s))).toHaveLength(2);
      expect(steps.filter((s) => /^mishap_(salsa|mananitas|abuela_call)$/.test(s))).toHaveLength(1);
    }
  });

  it("uses the no-alcohol reaction with a soft drink and only earns one spark for asking back", () => {
    const conv = arrive("drinks");
    const out = conv.input("Una limonada sin alcohol. ¿Y tú?");
    expect(conv.s).toMatchObject({ drink: "lemonade", noAlcohol: true, spark: 1 });
    expect(out.lines.map((l) => l.lineId)).toContain("pc_drinks_company");
    expect(out.lines.map((l) => l.lineId)).not.toContain("pc_drinks_toast");
  });

  it("lets the partner rescue a silent pause without awarding spark", () => {
    const conv = arrive("awkward_pause");
    const before = conv.s.spark;
    expect(conv.silence()?.lines[0].lineId).toBe("pc_pause_self");
    expect(conv.s.spark).toBe(before);
    expect(conv.step).toMatch(/^spicy_/);
  });

  it("admits how the partner feels only once when the learner asks back first", () => {
    const conv = arrive("looking_for");
    const before = conv.s.spark;
    expect(conv.input("¿Y tú?").lines.map((l) => l.lineId)).toContain("pc_intent_admit");
    expect(conv.step).toBe("looking_for");
    expect(conv.input("Quiero ver qué pasa. ¿Y tú?").lines.map((l) => l.lineId)).not.toContain("pc_intent_admit");
    expect(conv.s).toMatchObject({ lookingFor: "see", spark: before + 1 });
  });

  it("takes an alternate day in the same reply as accepting the cumbia invitation", () => {
    const conv = arrive("again", { spark: 8, busySat: false });
    conv.input("Me encantaría. ¿El sábado?");
    expect(conv.s).toMatchObject({ day: "saturday", dayAgreed: true, abuelaPayoff: true });
    expect(conv.pending?.id).toBe("closing");
  });

  it("holds the different-things ending for a coffee-specific answer", () => {
    const conv = arrive("ending_coffee", { spark: 12 }, { ...auto, looking_for: "Nada serio" });
    expect(conv.step).toBe("ending_coffee");
    const reply = conv.input("Sí.");
    expect(reply.lines.map((l) => l.lineId)).not.toContain("pc_end_coffee_yes");
    expect(conv.s.againOk).toBeFalsy();
    expect(conv.input("Sí, un café suena bien.").lines.map((l) => l.lineId)).toContain("pc_end_coffee_yes");
    expect(conv.step).toBe("day");
  });
});
