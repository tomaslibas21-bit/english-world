import "../gate-selection.test";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { audioKey } from "../../src/audio-key";
import { ROUTE } from "../../src/content/route";
import { audioDir } from "../../src/content/voices";
import { loadPhrasePool } from "../../src/game/road/phrasePool";
import { pickPrompt, type GateAnswer } from "../../src/game/road/review";
import { allowedGap, allowedWord, courtesyWord, everyday, family, frameOf, lemma, normalized, phraseStart, sameMeaning, samePhraseMeaning, sameShape, trivialPhrase, wordCount } from "../../src/game/road/selection";
import { EDITION } from "../../src/edition";
import { kindOf } from "../../src/game/road/wordKinds";
import { loadPool, wordPrompts, type Choice } from "../../src/game/road/words";
import { emptyProgress, sitProgress } from "../../src/state/progress";

const manifest = JSON.parse(readFileSync(new URL(`../../public/${audioDir()}manifest.json`, import.meta.url), "utf8")) as Record<string, number>;
const has = (voice: string, speed: number, say: string) => !!manifest[audioKey(voice, speed, say)];
const route = [...ROUTE].sort((a, b) => a.chapter - b.chapter || a.order - b.order || a.id.localeCompare(b.id));
const dump = (label: string, history: readonly GateAnswer[]) => {
  if (process.env.GATE_SELECTION_DUMP !== "1") return;
  const gates = history.map(({ prompt, correct }) => ({
    prompt: prompt.phrase?.p ?? prompt.gap?.sentence.en ?? prompt.word.en,
    gloss: prompt.word.lt, options: prompt.options, right: prompt.right, correct, practice: prompt.practice,
  }));
  process.stdout.write(`${label} ${JSON.stringify(gates)}\n`);
};
const seeded = (seed: number) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;

describe("gate selection", () => {
  it("blocks place names and context glosses from isolated choices", () => {
    for (const en of ["De Monterrey", "De Londres", "De Cancún", "Puerto Colibrí", "de houston", "de oaxaca", "de cancun", "en tulum"]) {
      expect(allowedWord({ en, lt: en })).toBe(false);
    }
    expect(allowedWord({ en: "Chica.", lt: "mažas", family: "size" })).toBe(false);
    expect(allowedWord({ en: "Café.", lt: "Rudos spalvos", family: "color" })).toBe(false);
    expect(allowedWord({ en: "Café.", lt: "coffee", family: "food" })).toBe(true);
    const equivalents = EDITION.helper === "lt" ? [["puiku", "nuostabu"], ["taip", "aišku"], ["ačiū", "labai ačiū"]]
      : [["great", "awesome"], ["all right", "of course"], ["thanks", "thank you"]];
    for (const [a, b] of equivalents) expect(sameMeaning(a, b)).toBe(true);
  });
  it.each([0, 3, 12, 30, route.length])("fills 60 seeded 30-gate runs after %i finished conversations", async (completed) => {
    const progress = emptyProgress();
    for (const { id } of route.slice(0, completed)) progress.sits[id] = { ...sitProgress(progress, id), completions: 1 };
    const source = await loadPool(progress, [], has, true);
    const pool = wordPrompts(source);
    for (const prompt of [...pool.listen, ...pool.reserve ?? []]) {
      for (const [label, source] of prompt.optionWords ?? []) {
        expect([normalized(source.en), normalized(label)]).not.toEqual(["chica", "mažas"]);
        expect([normalized(source.en), normalized(label)]).not.toEqual(["café", "rudos spalvos"]);
      }
    }
    const glosses = new Map<string, Set<string>>();
    const byEnglish = new Map<string, Choice[]>();
    for (const entry of [...source.words, ...source.borrowed ?? [], ...source.reserve ?? [], ...source.gapChoices ?? []]) {
      const head = lemma(entry), form = normalized(entry.en);
      const known = glosses.get(head) ?? new Set<string>();
      known.add(entry.lt);
      if (entry.hearLt) known.add(entry.hearLt);
      glosses.set(head, known);
      const matches = byEnglish.get(form) ?? [];
      matches.push(entry);
      byEnglish.set(form, matches);
    }
    process.stdout.write(`${EDITION.helper} words ${completed} finished: ${pool.listen.length} learnable, ${pool.gaps.length} gaps, ${pool.reserve.length} reserve\n`);
    for (let seed = 0; seed < 60; seed++) {
      const rng = seeded(seed), history: GateAnswer[] = [];
      for (let i = 0; i < 30; i++) {
        const prompt = pickPrompt(pool, [], [], history, 30 - i, rng);
        expect(prompt, `seed ${seed}, gate ${i + 1}`).toBeDefined();
        if (!prompt || prompt.phrase) throw new Error("Expected a words gate");
        const { word, gap, options, right } = prompt;
        const previous = history.at(-1)?.prompt, retry = prompt.practice?.endsWith("Retry");
        expect(new Set(options.map(normalized)).size).toBe(3);
        expect(allowedWord(word, word.lt, !!gap)).toBe(true);
        if (!retry) {
          const pattern = history.filter(({ prompt: other }) => family(other.word) === family(word));
          expect(new Set(pattern.map(({ prompt }) => lemma(prompt.word))).size, `gate ${i + 1}, ${word.en}, family ${family(word)}`).toBeLessThan(2);
          expect(history.slice(-2).some(({ prompt: other }) => family(other.word) === family(word))).toBe(false);
          if (family(word) === "color") expect(pattern.length).toBeLessThan(3);
          if (!gap && frameOf(word)) expect(history.filter(({ prompt: other }) => !other.gap && frameOf(other.word) === frameOf(word)).length).toBeLessThan(3);
          expect(history.some(({ prompt: other }) => lemma(other.word) === lemma(word)), `seed ${seed}, gate ${i + 1}, ${word.en} (${prompt.practice})`).toBe(false);
          expect(history.some(({ prompt: other }) => normalized(other.word.lt) === normalized(word.lt))).toBe(false);
          if (previous) expect(options.map(normalized)).not.toContain(normalized(previous.options[previous.right]));
          if (!gap && courtesyWord(word)) {
            expect(i).toBeLessThan(6);
            expect(history.filter(({ prompt: other }) => !other.gap && courtesyWord(other.word)).length).toBeLessThan(2);
          }
          if (i >= 3) expect([word, ...history.slice(-3).map(({ prompt: other }) => other.word)].some((item) => wordCount(item.en) > 1),
            `seed ${seed}, gate ${i + 1}, ${word.en} (${prompt.practice})`).toBe(true);
        }
        if (gap) {
          expect(i).toBeGreaterThanOrEqual(7);
          expect(allowedGap(gap)).toBe(true);
          if (!retry) expect(history.some(({ prompt: other }) => normalized(other.gap?.full.en ?? "") === normalized(gap.full.en))).toBe(false);
          for (const option of options.filter((_, lane) => lane !== right)) {
            expect(normalized(gap.full.en).split(" ")).not.toContain(normalized(option));
            const role = word.gapKind?.role ?? kindOf(word.en, true)?.role;
            const records = byEnglish.get(normalized(option));
            expect(records?.some((entry) => (entry.gapKind?.role ?? kindOf(entry.en, true)?.role) === role
              && !sameMeaning(entry.lt, word.lt))).toBe(true);
          }
        } else {
          for (const option of options.filter((_, lane) => lane !== right)) {
            expect(sameMeaning(word.lt, option)).toBe(false);
            const a = ` ${normalized(option)} `, b = ` ${normalized(word.lt)} `;
            expect(a.includes(b) || b.includes(a)).toBe(false);
            expect([...glosses.get(lemma(word)) ?? []].some((gloss) => sameMeaning(gloss, option))).toBe(false);
          }
          expect(options.every((a) => options.every((b) => sameShape(a, b)))).toBe(true);
        }
        history.push({ prompt, correct: rng() > 0.12 });
      }
      if (seed === 0) dump(`Words after ${completed} conversations`, history);
    }
  }, 90_000);

  it("fills 60 seeded phrase runs with fresh boards and progressively longer lines", async () => {
    const pool = await loadPhrasePool();
    process.stdout.write(`${EDITION.helper} phrases: ${pool.phrases?.length} kept\n`);
    for (let seed = 0; seed < 60; seed++) {
      const rng = seeded(seed), history: GateAnswer[] = [];
      for (let i = 0; i < 30; i++) {
        const prompt = pickPrompt(pool, [], [], history, 30 - i, rng);
        expect(prompt?.phrase, `seed ${seed}, gate ${i + 1}`).toBeDefined();
        if (!prompt?.phrase) throw new Error("Expected a phrase gate");
        const { phrase } = prompt;
        const retry = prompt.practice?.endsWith("Retry");
        expect(new Set(prompt.options.map(normalized)).size).toBe(3);
        for (const other of prompt.optionPhrases!.values()) if (other !== phrase) {
          expect(Math.abs(phrase.words.length - other.words.length)).toBeLessThanOrEqual(1);
          expect(samePhraseMeaning(phrase, other)).toBe(false);
        }
        if (!retry) {
          const previousBoards = history.slice(-2).flatMap(({ prompt }) => prompt.options.map(normalized));
          expect(prompt.options.every((text) => !previousBoards.includes(normalized(text)))).toBe(true);
          const past = history.map(({ prompt }) => prompt.phrase!);
          expect(past.filter((p) => p.topic === phrase.topic).length).toBeLessThan(3);
          expect(past.slice(-2).filter((p) => p.topic === phrase.topic).length).toBeLessThan(2);
          expect(past.filter((p) => phraseStart(p) === phraseStart(phrase)).length).toBeLessThan(2);
          if (past.length) expect(phraseStart(phrase)).not.toBe(phraseStart(past.at(-1)!));
          if (trivialPhrase(phrase)) {
            expect(i).toBeLessThan(5);
            expect(past.some(trivialPhrase)).toBe(false);
          }
          if (i < 5) expect(wordCount(phrase.f)).toBeLessThanOrEqual(4);
          if (i >= 8) expect([...past.slice(-3), phrase].some((p) => p.words.length >= 6 && p.words.length <= 7)).toBe(true);
        }
        history.push({ prompt, correct: rng() > 0.15 });
      }
      // Scheduled book retries take precedence over the everyday cadence.
      const forcedBookRetries = history.filter(({ prompt }) => prompt.practice?.endsWith("Retry") && !everyday(prompt.phrase!)).length;
      expect(history.filter(({ prompt }) => everyday(prompt.phrase!)).length + forcedBookRetries).toBeGreaterThanOrEqual(20);
      if (seed === 0) dump("Phrases", history);
    }
  }, 90_000);
});
