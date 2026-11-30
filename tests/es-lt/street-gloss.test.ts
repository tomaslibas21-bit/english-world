// Every Puerto Colibrí street line has its word-by-word Lithuanian gloss row (b36, 29 Nov 2026), from
// src/editions/es-lt/tables/street.json by the English row: the caption and the saved street phrase show
// the interlinear row like a conversation line. A street line without one fails here.
import { describe, expect, it } from "vitest";
import { STREET_CHATTER, STREET_MOMENTS } from "@/content/street";
import { resolveStreetLine, streetText } from "@/game/street/lines";
import type { StreetLine } from "@/game/street/types";
import { STREET_CHATTER as ES_CHATTER, STREET_MOMENTS as ES_MOMENTS } from "../../src/editions/es/content/street";
import streetTable from "../../src/editions/es-lt/tables/street.json";

type Found = { where: string; line: StreetLine };

/** Every authored line (by-cast variants included), with where it sits. */
function streetLines(value: unknown, where = ""): Found[] {
  if (!value || typeof value !== "object") return [];
  if (Array.isArray(value)) return value.flatMap((item, i) => streetLines(item, `${where}[${i}]`));
  const o = value as Record<string, unknown>;
  if (typeof o.en === "string" && typeof o.lt === "string") return [{ where, line: o as unknown as StreetLine }];
  return Object.entries(o).flatMap(([key, child]) => key === "cast" ? [] : streetLines(child, where ? `${where}.${key}` : key));
}

const all = [
  ...STREET_MOMENTS.flatMap((moment) => streetLines(moment, moment.id)),
  ...STREET_CHATTER.flatMap((chatter) => streetLines(chatter.lines, `chatter/${chatter.id}`)),
];
const varieties = ["default", "neutral", "spain"] as const;
const genders = ["m", "f"] as const;
const unpiped = (text: string) => text.split(" | ").join(" ");
const balanced = (unit: string) => (unit.match(/\{/g) ?? []).length === (unit.match(/\}/g) ?? []).length;

describe("street gloss rows (Lithuanian layer)", () => {
  it("finds the street lines", () => {
    expect(all.length).toBeGreaterThan(600);
  });

  it("gives every street line a gloss row", () => {
    expect(all.filter(({ line }) => !line.gloss).map(({ where, line }) => `${where}: ${line.en}`)).toEqual([]);
  });

  it("cuts the very same words into units, as many gloss units as target units", () => {
    const bad = all.flatMap(({ where, line }) => {
      if (!line.gloss) return [];
      const target = line.gloss.en.split(" | "), gloss = line.gloss.lt.split(" | ");
      const problems = [
        unpiped(line.gloss.en) !== line.en && "target words differ",
        target.length !== gloss.length && `${target.length} target units, ${gloss.length} gloss units`,
        [...target, ...gloss].some((unit) => !unit.trim() || unit !== unit.trim()) && "empty or padded unit",
        [...target, ...gloss].some((unit) => !balanced(unit)) && "a gender switch crosses a unit",
      ].filter(Boolean);
      return problems.length ? [`${where}: ${line.en} — ${problems.join(", ")}`] : [];
    });
    expect(bad).toEqual([]);
  });

  it("keeps no Lithuanian gloss row under an English row nothing uses any more", () => {
    const used = new Set([...ES_MOMENTS, ...ES_CHATTER.map((chatter) => chatter.lines)].flatMap((item) => streetLines(item))
      .flatMap(({ line }) => line.gloss ? [line.gloss.lt] : []));
    expect(Object.keys(streetTable.text).filter((key) => key.includes(" | ") && !used.has(key))).toEqual([]);
  });

  it("glosses in Lithuanian, not in English", () => {
    const english = /\b(?:the|and|you|your|please|thanks|I'm|it's|don't|I-have|to-you)\b/;
    const glosses = all.flatMap(({ where, line }) => [line.gloss, ...Object.values(line.regional ?? {})]
      .flatMap((gloss) => gloss && english.test(gloss.lt) ? [`${where}: ${gloss.lt}`] : []));
    expect(glosses).toEqual([]);
  });

  it("resolves the interlinear units for every variety, learner gender and speaker gender", () => {
    const bad = all.flatMap(({ where, line }) => genders.flatMap((learner) => genders.flatMap((speaker) => varieties.flatMap((variety) => {
      const sentence = resolveStreetLine(line, learner, speaker, variety);
      const target = (variety === "spain" ? line.spain ?? line.neutral : variety === "neutral" ? line.neutral : undefined) ?? line.en;
      const ok = sentence.units.length > 0 && sentence.units.map((unit) => unit.en).join(" ") === sentence.en &&
        sentence.en === streetText(target, learner, speaker) && sentence.units.every((unit) => unit.lt.trim());
      return ok ? [] : [`${where} (${variety}, ${learner}/${speaker}): ${target}`];
    }))));
    expect(bad).toEqual([]);
  });
});
