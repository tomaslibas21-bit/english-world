// The scene cards' narration (b20, 27 Nov 2026): every sentence of src/content/scene-intros.json said by the
// English narrator, and its natural Lithuanian line by the Lithuanian one, in both learner genders where a line
// differs. tools/voice-batch.ts records them with `--scenes` (its own work folder voicing-scenes/); the game plays
// them from the scene card (src/ui/sceneStoryCore.ts: NARRATOR, storySteps).
// Casting (owner, 27 Nov 2026): the two coach voices, which belong to no character: Iapetus (also English Master's
// book narrator) reads the English, Erinome the Lithuanian.
import STORIES from "../src/content/scene-intros.json";
import { audioKey } from "../src/audio-key";
import { genderChoice } from "../src/convo/lt-morph";
import { NARRATOR, storyText, type StoryLine } from "../src/ui/sceneStoryCore";
import type { Role } from "./casting";

export const NARRATORS: Record<"narr_en" | "narr_lt", Role & { lang: "en" | "lt" }> = {
  narr_en: { voice: "Iapetus", lang: "en", note: "the scene cards' English narrator",
    style: "a calm, warm audiobook narrator setting the scene for a learner; unhurried and clear, natural American English" },
  narr_lt: { voice: "Erinome", lang: "lt", note: "the scene cards' Lithuanian narrator",
    style: "a calm, warm audiobook narrator setting the scene; native Lithuanian, unhurried and clear" },
};

export interface SceneUtt { key: string; voice: string; speed: number; say: string; who: "narr_en" | "narr_lt"; where: string; lang: "en" | "lt" }

/** Every clip the scene cards can play, once each (a sentence two scenes share is one clip). */
export function sceneUtts(): SceneUtt[] {
  const out = new Map<string, SceneUtt>();
  for (const [sit, lines] of Object.entries(STORIES as Record<string, StoryLine[]>)) lines.forEach((l, i) => {
    for (const lang of ["target", "native"] as const) for (const g of ["m", "f"] as const) {
      const voice = NARRATOR[lang], who = lang === "target" ? "narr_en" : "narr_lt";
      const say = genderChoice(storyText(l, lang, g), g);
      const key = audioKey(voice, 1, say);
      if (!out.has(key)) out.set(key, { key, voice, speed: 1, say, who, where: `scene:${sit}:${i}`, lang: NARRATORS[who].lang });
    }
  });
  return [...out.values()];
}
