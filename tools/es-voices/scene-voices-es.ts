// Puerto Colibrí's scene cards' narration (b20, 27 Nov 2026): every Spanish sentence of the scene intros in the
// Mexican set (es_narr) and the neutral one (esn_narr; Spain's learners hear the neutral narrator, owner 27 Nov), and
// each natural line in the learner's language: English for the SME layer (en_narr, from
// src/editions/es/content/scene-intros.json), Lithuanian for the SM layer (lt_narr, from
// src/editions/es-lt/content/scene-intros.json). Both learner genders where a line differs. voice-batch-es.ts records
// them with `--scenes` (its own work folder, ~/puerto-colibri-voicing-scenes). The game plays them from the scene
// card (src/ui/sceneStoryCore.ts: narrators(), storySteps).
// Casting (owner, 27 Nov 2026): no character's voice. The Mexican Spanish is Sulafat (recast after sample s1), the neutral
// es-419-podcaster-2 (the female coach, and the SME course's own card narrator) with the neutral direction; English and
// Lithuanian are Iapetus (English Master's book narrator). No Puerto Colibrí character uses any of them.
import fs from "node:fs";
import path from "node:path";
import { audioKey } from "../../src/audio-key";
import { ACCENTS } from "./casting-es";

const ROOT = path.resolve(import.meta.dirname, "../..");
type StoryLine = { en: string; lt: string; nat: string; say?: string; natSay?: string };
const read = (rel: string): Record<string, StoryLine[]> => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));

const STYLE = "a calm, warm audiobook narrator setting the scene for a learner; unhurried and clear";
export const SCENE_NARRATORS = {
  // recast 27 Nov (sample s1: es-419-podcaster-2 was heard as Spain in 2 of 4): Sulafat, female and warm, no Puerto
  // Colibrí character's voice, heard as Mexican in 6 of 6 of the p1 casting sample with the Mexican direction (strength 3.3,
  // native, naturalness 5); the direction is worded like the characters' own
  es_narr: { gv: "Sulafat", lang: "es", accent: "mx", style: `a warm, friendly storyteller setting the scene for a learner; calm and unhurried pace; ${ACCENTS.mx}, with Mexican intonation` },
  esn_narr: { gv: "es-419-podcaster-2", lang: "es", accent: "neutral", style: `${STYLE}, ${ACCENTS.neutral}` },
  en_narr: { gv: "Iapetus", lang: "en", accent: "mx", style: `${STYLE}, natural American English` },
  lt_narr: { gv: "Iapetus", lang: "lt", accent: "mx", style: "a calm, warm audiobook narrator setting the scene; native Lithuanian, unhurried and clear" },
} as const;
export type SceneVoice = keyof typeof SCENE_NARRATORS;

export interface SceneUttEs { key: string; voice: SceneVoice; say: string; sit: string; where: string }

const gender = (s: string, g: "m" | "f") => s.replace(/\{m:([^|}]*)\|f:([^}]*)\}/g, (_m, a, b) => (g === "m" ? a : b));
const joined = (s: string) => s.split(" | ").map((u) => u.trim()).join(" ");

/** Every clip the scene cards can play, once each. */
export function sceneUttsEs(): SceneUttEs[] {
  const out = new Map<string, SceneUttEs>();
  const add = (voice: SceneVoice, text: string, sit: string, i: number) => {
    for (const g of ["m", "f"] as const) {
      const say = gender(text, g).trim();
      const key = audioKey(voice, 1, say);
      if (!out.has(key)) out.set(key, { key, voice, say, sit, where: `scene:${sit}:${i}` });
    }
  };
  const en = read("src/editions/es/content/scene-intros.json"), lt = read("src/editions/es-lt/content/scene-intros.json");
  for (const [sit, lines] of Object.entries(en)) lines.forEach((l, i) => {
    const target = l.say ?? joined(l.en);
    add("es_narr", target, sit, i);
    add("esn_narr", target, sit, i);
    add("en_narr", l.natSay ?? l.nat, sit, i);
    const t = lt[sit]?.[i];
    if (t) add("lt_narr", t.natSay ?? t.nat, sit, i);
  });
  return [...out.values()];
}
