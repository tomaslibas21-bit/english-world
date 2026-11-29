import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { audioKey } from "@/audio-key";
import { npcVoice } from "@/content/voices";
import { GLOBAL } from "@/content/global";
import { NPCS } from "@/content/npcs";
import { SITUATION_BY_ID } from "@/content/situations";
import { buildNlu, Conversation } from "@/convo/dialogue";
import { setVariety } from "@/convo/compose";

const grammars = new Map<string, Conversation["nlu"]>();
function parse(situation: string, phrase: string, intent: string) {
  let nlu = grammars.get(situation);
  if (!nlu) {
    nlu = buildNlu(SITUATION_BY_ID[situation], GLOBAL, NPCS);
    grammars.set(situation, nlu);
  }
  return nlu.parse(phrase, [intent], [intent]).best?.segments[0];
}

describe("authored answers found by play-through", () => {
  it.each([
    ["p24-flood", "Le llamo para avisar de una filtración.", "flood", {}],
    ["p24-flood", "Ya he puesto toallas en el suelo.", "towels_done", {}],
    ["s33-small-talk", "¡Necesito un jersey!", "wx_extra", {}],
    ["s35-gym", "¡Ya está! ¡Lo he conseguido!", "rep_done_ctx", {}],
    ["s35-gym", "¡Genial, gracias por preguntar!", "g_howareyou_answer", {}],
    ["s63-party", "Soy de El Salvador.", "from_ans", { country: "el_salvador" }],
    ["s63-party", "Soy del Salvador.", "from_ans", { country: "el_salvador" }],
    ["s63-party", "Soy de Jamaica.", "from_ans", { country: "jamaica" }],
    ["s63-party", "¿Me das un agua de jamaica?", "drink_ans", { drink: "agua_jamaica" }],
    ["s65b-baggage", "He hecho escala en Toronto.", "flight", { via: "toronto" }],
    ["s65b-baggage", "¿Hay que pulsar el botón?", "q_button", {}],
    ["s65b-baggage", "Mis medicinas están dentro.", "contents", {}],
    ["s65b-baggage", "Llevo 2.000 dólares en efectivo.", "declare_cash", { number: 2000 }],
    ["s72-cafe", "Quédate con el cambio.", "keep_change", {}],
    ["s73-restaurant", "Todavía estoy mirando la carta.", "need_time", {}],
    ["s74-clothes", "Se destiñeron en la lavadora.", "problem", {}],
    ["s77-salon", "Esto es para ti.", "keep_change", {}],
    ["s77-salon", "¿Puedo pedir mi próxima cita?", "book_when", {}],
    ["s78-bank", "Las dos, por favor.", "both_ctx", {}],
    ["s79-post", "No estaba en casa y me han dejado un aviso.", "pickup", {}],
    ["s79-post", "Ya he firmado.", "signed", {}],
    ["s79-post", "No, lo he perdido.", "no_notice", {}],
    ["s79-post", "No me han dejado ningún aviso.", "no_notice", {}],
    ["s89-video-call", "Te hemos perdido un momento.", "tell_freeze", {}],
    ["s91a-lost-wallet", "Se me ha perdido la cartera.", "lost", { item: "wallet" }],
    ["s91b-police", "Alguien me ha robado la cartera.", "report", { item: "wallet" }],
    ["s91b-police", "Alguien se ha chocado conmigo.", "happened", {}],
    ["x01-surf", "Un paddle surf por dos horas, por favor.", "want_rent", { gear: "paddle" }],
    ["x01-surf", "¿Cómo llego allí?", "pe_how", {}],
    ["x01-surf", "¿Es peligroso allí?", "pe_safe", {}],
  ] as const)("%s accepts %s", (situation, phrase, intent, slots) => {
    expect(parse(situation, phrase, intent)).toMatchObject({ intent, slots });
  });

  it("keeps Jamaica distinct from the hibiscus drink in dialogue substitutions", () => {
    const conversation = new Conversation(SITUATION_BY_ID["s63-party"], {
      global: GLOBAL, npcs: NPCS, player: { name: "Ryan", surname: "", gender: "m" }, visits: 0, seed: 1,
    });
    expect(conversation.look("jamaica")?.en).toBe("Jamaica");
    expect(conversation.look("agua_jamaica")?.attrs?.nat).toBe("hibiscus water");
  });

  it("corrects Jamaica with existing recorded country reactions in every variety", () => {
    const manifest = JSON.parse(readFileSync(new URL("../../public/audio-es/manifest.json", import.meta.url), "utf8"));
    try {
      for (const variety of ["default", "neutral", "spain"] as const) {
        setVariety(variety);
        const conversation = new Conversation(SITUATION_BY_ID["s63-party"], {
          global: GLOBAL, npcs: NPCS, player: { name: "Ryan", surname: "Miller", gender: "m" }, visits: 0, seed: 1,
        });
        conversation.start();
        conversation.s.country = "canada";
        const output = conversation.input("No, de Jamaica.");
        const reaction = output.lines.find((line) => line.lineId === "country_react");
        expect(reaction?.sentence.en).toContain("Jamaica");
        expect(manifest[audioKey(npcVoice(NPCS[reaction!.npc]), 1, reaction!.sentence.say)]).toBeDefined();
      }
    } finally { setVariety("default"); }
  });
});
