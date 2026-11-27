import { cardKey, type Card } from "../../state/cards";
import { phrasePrompt } from "./phrasePool";
import { everyday, normalized, phraseStart, selectionRules, wordChoice } from "./selection";
import type { Phrase, Prompt, PromptPool } from "./words";

export type RecentMiss = { id: string; rights: number };
export type GateAnswer = { prompt: Prompt; correct: boolean };
export const promptId = ({ phrase, word }: Prompt) => phrase?.id ?? cardKey(word.en);

export function updateRecentMisses(recent: readonly RecentMiss[], history: readonly GateAnswer[]): RecentMiss[] {
  const outcomes = new Map<string, boolean>();
  for (const { prompt, correct } of history) {
    const id = promptId(prompt);
    // Any miss starts a new interval. A correct comeback in this run earns the score tag only.
    if (!correct) outcomes.delete(id); // keep the most recent miss at the end of the list
    outcomes.set(id, correct && outcomes.get(id) !== false);
  }
  const retained = recent.flatMap(({ id, rights }) => {
    const outcome = outcomes.get(id);
    const next = rights + Number(outcome === true);
    return outcome === false || next >= 2 ? [] : [{ id, rights: next }];
  });
  for (const [id, correct] of outcomes) if (!correct) retained.push({ id, rights: 0 });
  return retained.slice(-30);
}

/** Choose solely from the supplied pool and completed gates. Review slots accrue once per three gates. */
export function pickPrompt(pool: PromptPool, recent: readonly RecentMiss[], due: readonly Card[],
  history: readonly GateAnswer[], remaining: number, rng: () => number): Prompt | undefined {
  const index = history.length;
  const previous = history.at(-1)?.prompt;
  const lastAnswer = previous?.options[previous.right];
  const rules = selectionRules(history.map(({ prompt }) => prompt));
  const recentBoards = new Set(history.slice(-2).flatMap(({ prompt }) => prompt.options.map(normalized)));
  const seen = new Map<string, { answer: GateAnswer; index: number }>();
  for (const [at, answer] of history.entries()) {
    const id = promptId(answer.prompt);
    if (answer.prompt.practice !== "repeat") seen.set(id, { answer, index: at });
  }
  const pending = [...seen.values()].filter(({ answer }) => !answer.correct);
  const protection = new Set(pending.filter(({ answer, index: at }) => index - at <= 4 || answer.prompt.practice === "firstRetry")
    .flatMap(({ answer }) => answer.prompt.phrase ? [normalized(answer.prompt.phrase.f)] : []));
  const upcoming = pending.filter(({ answer, index: at }) => index - at <= 4
    && (!answer.prompt.practice || answer.prompt.practice === "review"));
  const first = upcoming.filter(({ index: at }) => index - at >= 2);
  const last = remaining <= 4 ? pending.filter(({ answer, index: at }) => index - at >= 2 && answer.prompt.practice === "firstRetry") : [];

  const render = (prompt: Prompt, practice: Prompt["practice"] = undefined, relax = 0) => {
    const retry = practice === "firstRetry" || practice === "lastRetry";
    if (prompt.phrase && pool.phrases) {
      if (!rules.phrase(prompt.phrase, retry)) return;
      if (retry && rules.preferEveryday && !everyday(prompt.phrase)) return;
      const found = phrasePrompt(prompt.phrase, pool.phrases, rng, recentBoards, protection);
      return found && { ...found, practice };
    }
    if (!rules.word(prompt, retry, relax)) return;
    const found = wordChoice(prompt, lastAnswer, rng);
    return found && { ...found, practice };
  };
  const retries = [
    ...first.filter((entry) => index - entry.index >= 4).map(({ answer }) => [answer.prompt, "firstRetry"] as const),
    ...last.map(({ answer }) => [answer.prompt, "lastRetry"] as const),
    ...first.filter((entry) => index - entry.index < 4).map(({ answer }) => [answer.prompt, "firstRetry"] as const),
  ];
  for (const [prompt, practice] of retries) {
    const replay = render(prompt, practice);
    if (replay) return replay;
  }

  const missedIds = new Set(recent.map(({ id }) => id));
  const dueKeys = new Set(due.map(({ en }) => cardKey(en)));
  const reviews = history.filter(({ prompt }) => prompt.practice === "review").length;
  const reviewDue = reviews < Math.floor((index + 1) / 3) && previous?.practice !== "review";
  const reviewOrder = reviews % 2 === 0 ? [missedIds, dueKeys] : [dueKeys, missedIds];
  const draw = <T,>(items: readonly T[], accept: (item: T) => Prompt | undefined) => {
    if (!items.length) return;
    const start = Math.floor(rng() * items.length);
    for (let i = 0; i < items.length; i++) {
      const chosen = accept(items[(start + i) % items.length]);
      if (chosen) return chosen;
    }
  };
  if (pool.phrases) {
    // An intervening gate must leave a topic and opening-pattern slot for the pending retry.
    const reserveTopic = new Set<string>(), reserveStart = new Set<string>();
    for (const { answer: { prompt } } of upcoming) if (prompt.phrase) {
      const missed = prompt.phrase, start = phraseStart(missed);
      const topicCount = history.filter(({ prompt }) => prompt.phrase?.topic === missed.topic).length;
      if (topicCount === 2) reserveTopic.add(missed.topic);
      if (history.filter(({ prompt }) => prompt.phrase && phraseStart(prompt.phrase) === start).length === 1) reserveStart.add(start);
    }
    const phrases = pool.phrases.filter((phrase) => rules.phrase(phrase) && !recentBoards.has(normalized(phrase.f))
      && !protection.has(normalized(phrase.f)) && !reserveTopic.has(phrase.topic) && !reserveStart.has(phraseStart(phrase)));
    const practiceKey = (phrase: Phrase, keys: ReadonlySet<string>) => keys.has(phrase.id) || keys.has(cardKey(phrase.f));
    const take = (phrase: Phrase, practice?: Prompt["practice"]) => {
      const prompt = phrasePrompt(phrase, pool.phrases!, rng, recentBoards, protection);
      return prompt && { ...prompt, practice };
    };
    const regular = phrases.filter((p) => reviewOrder.every((keys) => !practiceKey(p, keys)));
    const preferred = rules.preferEveryday ? regular.filter(everyday) : regular;
    if (reviewDue) for (const keys of reviewOrder) {
      const match = draw(phrases.filter((p) => practiceKey(p, keys) && (!rules.preferEveryday || everyday(p))), (p) => take(p, "review"));
      if (match) return match;
    }
    return draw(preferred, take) ?? draw(regular, take) ?? draw(phrases, take);
  }

  const primary = pool.listen;
  const gaps = index >= 7 ? pool.gaps : [];
  const reserve = pool.reserve ?? [];
  const candidates = [...gaps, ...primary, ...reserve];
  const isReview = (p: Prompt, keys: ReadonlySet<string>) => keys.has(promptId(p));
  if (reviewDue) for (const keys of reviewOrder) {
    const match = draw(candidates.filter((p) => !seen.has(promptId(p)) && isReview(p, keys)), (p) => render(p, "review"));
    if (match) return match;
  }

  const ordinary = (p: Prompt) => !seen.has(promptId(p)) && reviewOrder.every((keys) => !isReview(p, keys));
  for (let relax = 0; relax <= 4; relax++) {
    const fresh = (p: Prompt) => relax >= 4 ? !reviewOrder.some((keys) => isReview(p, keys)) : ordinary(p);
    const choose = (items: readonly Prompt[]) => draw(items, (p) =>
      fresh(p) ? render(p, seen.has(promptId(p)) ? "repeat" : undefined, relax) : undefined);
    const saved = primary.filter(({ word }) => "saved" in word && word.saved);
    const next = choose(gaps) ?? choose(saved) ?? choose(primary) ?? choose(reserve);
    if (next) return next;
    if (relax === 3) {
      const match = draw(candidates.filter((p) => !seen.has(promptId(p))), (p) => render(p, undefined, relax));
      if (match) return match;
    }
  }
}
