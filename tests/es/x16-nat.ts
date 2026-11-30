// Enumerate the sentences the live surfaces receive, rather than inspecting only raw `nat` keys.
import { loadSituation } from "../../src/content/situations/catalog";
import { STREET_MOMENTS } from "../../src/content/street";
import { compose, placeholders, setVariety, variety, type Sentence, type Variety } from "../../src/convo/compose";
import { entityLookup, modelAnswers, exampleVars } from "../../src/convo/suggest";
import { resolveStreetLine, type Gender } from "../../src/game/street/lines";
import type { StreetLine } from "../../src/game/street/types";
import { loadStories, storySentence } from "../../src/ui/sceneStoryCore";

export interface NatCase {
  where: string; surface: "npc" | "model" | "street" | "intro";
  variety: Variety; gender: Gender; sentence: Sentence;
}

export async function x16NatCases(): Promise<NatCase[]> {
  const sit = (await loadSituation("x16-cocos"))!, stories = (await loadStories())[sit.id];
  const street = STREET_MOMENTS.find(m => m.id === "r_cocos")!;
  const streetLines: { where: string; line: StreetLine }[] = [];
  const walk = (value: unknown, where: string) => {
    if (!value || typeof value !== "object") return;
    if ("en" in value && "lt" in value && typeof value.en === "string" && typeof value.lt === "string") {
      streetLines.push({ where, line: value as StreetLine }); return;
    }
    for (const [key, child] of Object.entries(value)) walk(child, `${where}.${key}`);
  };
  for (const visit of ["first", "second", "familiar"] as const) walk(street[visit], `r_cocos.${visit}`);
  const rows: NatCase[] = [], previous = variety();
  try {
    for (const accent of ["default", "neutral", "spain"] as const) for (const gender of ["m", "f"] as const) {
      setVariety(accent);
      const add = (surface: NatCase["surface"], where: string, sentence: Sentence) => rows.push({ surface, where, variety: accent, gender, sentence });
      for (const [id, variants] of Object.entries(sit.lines)) variants.forEach((source, i) => {
        // All declared whole-peso amounts, including change up to 100 pesos.
        let bindings: Record<string, unknown>[] = [{}];
        for (const name of placeholders(source).values) {
          const domain = sit.domains?.[name];
          if (!domain) throw new Error(`x16 ${id}: no complete domain for ${name}`);
          bindings = bindings.flatMap(vars => domain().map(value => ({ ...vars, [name]: value })));
        }
        for (const vars of bindings) add("npc", `${id}.${i}${JSON.stringify(vars)}`,
          compose(source, vars, { look: entityLookup(sit), formal: true, speaker: "m", addressee: gender }));
      });
      for (const [id, group] of Object.entries(sit.hints)) {
        const models = modelAnswers(sit, group, undefined, { formal: true, gender, npcGender: "m", vars: exampleVars() }, Infinity);
        if (models.length !== group.items.length) throw new Error(`x16 ${id}: an answer model was skipped`);
        models.forEach((sentence, i) => add("model", `hint.${id}.${group.items[i].id}`, sentence));
      }
      streetLines.forEach(({ where, line }) => add("street", where, resolveStreetLine(line, gender, "m", accent)));
      stories.forEach((line, i) => add("intro", `intro.${i + 1}`, storySentence(line, gender)));
    }
  } finally { setVariety(previous); }
  return rows;
}
