import { GLOBAL } from "../../src/content/global";
import { NPCS } from "../../src/content/npcs";
import { loadSituation } from "../../src/content/situations/catalog";
import type { SituationDef } from "../../src/content/types";
import { Conversation } from "../../src/convo/dialogue";
import { answerCandidates, modelAnswers } from "../../src/convo/suggest";

const player = { name: "Test", surname: "Tester", gender: "f" } as const;

function atPrompt(sit: SituationDef, step: string, option: string, spanish: boolean, sharedNlu: Map<string, Conversation["nlu"]>) {
  const dialogue = new Conversation(sit, { global: GLOBAL, npcs: NPCS, player, visits: 0, seed: 1, sharedNlu });
  dialogue.start();
  dialogue.pending = null;
  if (sit.id === "s85-dinner") {
    dialogue.s.dietTwist = false;
    if (step === "coat") dialogue.input(spanish ? "Gracias por invitarme." : "Thanks for having me.");
  }
  if (sit.id === "s73-restaurant" && step === "serve_wrong") {
    const dish = option === "pasta" ? "lasagna" : option === "pibil" ? "cochinita" : option;
    Object.assign(dialogue.s, { seated: true, placed: true, wrongTwist: true, items: [{ cat: "main", id: dish, qty: 1 }] });
  }
  if (sit.id === "s74-clothes" && step === "r_reason") {
    dialogue.s.mode = "return";
    dialogue.s.ret = { item: { id: option, paid: 50 } };
  }
  if (sit.id === "s75-pharmacy" && (step === "dosage" || step === "pay")) {
    Object.assign(dialogue.s, { product: option, basket: [option], dosageGiven: step === "pay" });
  }
  dialogue["out"] = dialogue["newOut"]();
  if (sit.steps.some(candidate => candidate.id === step)) dialogue["ctx"]().ask(step);
  else dialogue.step = step;
  return dialogue;
}

export async function checkGenericSubmissions(rows: string[][], spanish: boolean) {
  const failures: string[] = [];
  const sharedNlu = new Map<string, Conversation["nlu"]>();
  let groups = 0;
  let submissions = 0;
  for (const [, scene, step, hint, entries] of rows) {
    const sit = await loadSituation(scene);
    const group = sit?.hints[hint] ?? GLOBAL.hints[hint];
    if (!sit || !group) throw new Error(`Missing choice group ${scene}/${step}/${hint}`);
    const slot = group.slot;
    if (!slot) continue;
    const opts = { gender: player.gender, npcGender: NPCS[sit.npc]?.gender ?? "f",
      formal: !NPCS[sit.npc]?.informal, vars: { name: player.name, surname: player.surname, letters: player.surname } } as const;
    const byReply = new Map<string, Set<string>>();
    for (const entry of entries.split(", ")) {
      const [option] = entry.split("=");
      for (const reply of modelAnswers(sit, group, option, opts, Infinity)) {
        const choices = byReply.get(reply.en) ?? new Set<string>();
        choices.add(option);
        byReply.set(reply.en, choices);
      }
    }
    // A reply offered for several choices needs the current choice for its reference.
    const generic = [...byReply].filter(([, choices]) => choices.size > 1);
    if (!generic.length) continue;
    groups++;
    for (const [reply, choices] of generic) {
      for (const option of choices) {
        submissions++;
        const label = `${scene}/${step}/${hint}/${option}, "${reply}"`;
        try {
          const dialogue = atPrompt(sit, step, option, spanish, sharedNlu);
          const candidates = answerCandidates(sit, [{ g: group, chosen: option, focused: true }], opts, [reply]);
          const result = dialogue.input(reply, undefined, spanish, true, candidates);
          const next = dialogue.pending?.id ?? dialogue.effectiveStep()?.id;
          const question = result.lines.at(-1)?.lineId;
          if (!result.understood || dialogue.said[slot] !== option || !question || !next) {
            failures.push(`${label}: recorded ${dialogue.said[slot]}, next ${next}, reply ${question}`);
            continue;
          }
          if (scene === "s85-dinner") {
            const expected = ["cake", "pie", "dessert"].includes(option) ? "gift_dessert"
              : option === "pan_dulce" ? "gift_pan" : `gift_${option}`;
            if (dialogue.s.gift !== option || !result.lines.some(line => line.lineId === expected)
              || next !== (step === "arrive" ? "coat" : "drink")) {
              failures.push(`${label}: gift ${dialogue.s.gift}, next ${next}, lines ${result.lines.map(line => line.lineId)}`);
            }
            continue;
          }
          // Check that binding the reference preserves the dialogue's ordinary follow-up.
          const ordinary = atPrompt(sit, step, option, spanish, sharedNlu);
          let ordinaryReply = scene === "s63-party" && hint === "job" ? `I'm a ${option}.` : reply;
          if (scene === "s74-clothes" && step === "tryon" && /^(How much |¿Cuánto cuesta)/.test(reply)) {
            const garment = sit.entities?.clothing?.find(entity => entity.id === option);
            if (!garment) throw new Error(`Missing garment ${option}`);
            const name = garment.en.replaceAll(" | ", " ");
            ordinaryReply = spanish ? `${reply.slice(0, -1)} ${name}?` : reply.replace(/(?:it|they)\?$/, `the ${name}?`);
            const quote = result.lines.find(line => line.lineId === "price_is" || line.lineId === "price_is_pl");
            if (dialogue.s.item?.id !== option || quote?.vars.price !== garment.attrs?.price) {
              failures.push(`${label}: expected garment ${option} at ${garment.attrs?.price}, got ${dialogue.s.item?.id} at ${quote?.vars.price}`);
            }
          }
          const response = ordinary.input(ordinaryReply);
          const ordinaryNext = ordinary.pending?.id ?? ordinary.effectiveStep()?.id;
          if (scene === "s75-pharmacy" && step === "pay" && /^How much (is|are) /.test(reply)) {
            if (next !== "pay" || !result.lines.some(line => ["price_is", "price_is_pl"].includes(line.lineId))) {
              failures.push(`${label}: expected the product price and payment question, got ${next}/${question}`);
            }
          } else if (next !== ordinaryNext || question !== response.lines.at(-1)?.lineId) {
            failures.push(`${label}: expected ${ordinaryNext}/${response.lines.at(-1)?.lineId}, got ${next}/${question}`);
          }
        } catch (error) {
          failures.push(`${label}: ${error}`);
        }
      }
    }
  }
  return { groups, submissions, failures };
}
