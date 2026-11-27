import { expect, it } from "vitest";
import { EDITION } from "../src/edition";
import { loadPhrasePool, phrasePrompt } from "../src/game/road/phrasePool";
import { pickPrompt, type GateAnswer } from "../src/game/road/review";
import { normalized } from "../src/game/road/selection";

it("leaves a topic slot for Hacía sol. to come back with fresh boards", async () => {
  const { phrases: items = [] } = await loadPhrasePool();
  const find = (id: string) => items.find((phrase) => phrase.id === `pc-${EDITION.helper}-${id}`)!;
  const first = find("009"), missed = find("013"), tempting = find("017"), filler = find("001");
  const pool = { listen: [], gaps: [], phrases: [tempting, ...items.filter((phrase) => phrase !== tempting)] };
  const reserved = new Set([first, missed, tempting, filler].map((phrase) => normalized(phrase.f)));
  const history: GateAnswer[] = [first, missed, filler].map((phrase) => ({
    prompt: phrasePrompt(phrase, items, () => 0, new Set(), reserved)!, correct: phrase !== missed,
  }));
  const fourth = pickPrompt(pool, [], [], history, 18, () => 0)!;
  expect(fourth.phrase?.topic).not.toBe(missed.topic);
  history.push({ prompt: fourth, correct: true });
  const comeback = pickPrompt(pool, [], [], history, 17, () => 0);
  expect(comeback?.phrase?.id).toBe(missed.id);
  expect(comeback?.practice).toBe("firstRetry");
  const recentBoards = history.slice(-2).flatMap(({ prompt }) => prompt.options.map(normalized));
  expect(comeback?.options.map(normalized).some((option) => recentBoards.includes(option))).toBe(false);
});
