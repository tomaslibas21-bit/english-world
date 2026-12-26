// Handoffs in Puerto Colibrí. The words are from the lessons, with no voice files needed.
// npx tsx tools/real/check_talk_cues.ts
import assert from "node:assert/strict";
import { Cues } from "../../src/game/real/talkcam";
import { EMPTY_CONV, useStore } from "../../src/state/store";

const { setConv } = useStore.getState();
function hand(say: string, answer?: string) {
  const cue = new Cues(), line = { who: "npc" as const, id: 1, sentence: { say, en: say, nat: "", units: [] } };
  setConv({ ...EMPTY_CONV, active: true, speaking: 1, transcript: [line] });
  cue.read(0.05, { talking: 1 });
  if (answer) {
    setConv({ speaking: null, transcript: [line, { who: "you", id: 2, text: answer, understood: true }] });
    cue.read(0.05, undefined);
  }
  return cue.hand && [cue.hand, cue.thing];
}

const got = [
  hand("Aquí tiene su café. El azúcar y la crema están junto a la cafetera."),
  hand("¡Claro! Aquí tiene un vaso de agua."),
  hand("¿Me da su receta?", "Aquí está."),
  hand("Aquí tiene su ticket."),
  hand("Aquí tiene su cambio."),
  hand("Aquí tiene su cafetería."),
  hand("¿Me da su receta?", "Aquí estará."),
];
assert.deepEqual(got, [["take", "cup"], ["take", "cup"], ["give", "paper"], ["take", "paper"], ["take", "cash"], null, null]);
