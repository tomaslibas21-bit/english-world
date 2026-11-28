import { expect, it } from "vitest";
import { EDITION } from "../src/edition";
import { loadPhrasePool, phrasePrompt } from "../src/game/road/phrasePool";
import { pickPrompt, type GateAnswer } from "../src/game/road/review";

it("replays Hacía sol. two gates later even after filling its topic and running out of fresh choices", async () => {
  const { phrases: items = [] } = await loadPhrasePool();
  const find = (id: string) => items.find((phrase) => phrase.id === `pc-${EDITION.helper}-${id}`)!;
  const first = find("009"), missed = find("013"), between = find("017");
  expect([first.topic, between.topic]).toEqual([missed.topic, missed.topic]);
  const history: GateAnswer[] = [first, missed, between].map((phrase) => ({
    prompt: phrasePrompt(phrase, items, () => 0)!, correct: phrase !== missed,
  }));
  const full = pickPrompt({ listen: [], gaps: [], phrases: items }, [], [], history, 1, () => 0);
  expect(full?.phrase?.id).toBe(missed.id);
  expect(full?.practice).toBe("firstRetry");

  const comeback = pickPrompt({ listen: [], gaps: [], phrases: [] }, [], [], history, 1, () => 0);
  expect(comeback?.phrase?.id).toBe(missed.id);
  expect(comeback?.practice).toBe("firstRetry");
  expect(comeback?.options.toSorted()).toEqual(history[1].prompt.options.toSorted());
  expect(comeback?.options[comeback.right]).toBe(missed.f);
});
