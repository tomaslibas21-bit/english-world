import { cardKey, type Card } from "../../state/cards";
import { phrasePrompt } from "./phrasePool";
import { everyday, normalized, selectionRules, wordChoice } from "./selection";
import { shufflePrompt, type Phrase, type Prompt, type PromptPool } from "./words";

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

const RETRY_GAP = 2;

/** A missed gate owns the second following slot. One result per gate gives each miss a distinct slot. */
export function pickPrompt(pool: PromptPool, recent: readonly RecentMiss[], due: readonly Card[],
  history: readonly GateAnswer[], remaining: number, rng: () => number): Prompt | undefined {
  if (remaining <= 0) return;
  const index = history.length;
  const last = history.at(-1), previous = last?.prompt;
  const lastAnswer = previous?.options[previous.right];
  const recentBoards = new Set(history.slice(-2).flatMap(({ prompt }) => prompt.options.map(normalized)));
  const retry = history[index - RETRY_GAP];
  if (retry && !retry.correct) {
    const prompt = retry.prompt;
    const practice = prompt.practice === "firstRetry" || prompt.practice === "lastRetry" ? "lastRetry" : "firstRetry";
    let refreshed: Prompt | undefined;
    if (prompt.phrase && pool.phrases) {
      // The missed answer is due even though its old board is recent. Keep other options fresh when possible.
      recentBoards.delete(normalized(prompt.phrase.f));
      const protectedAnswers = last && !last.correct && last.prompt.phrase
        ? new Set([normalized(last.prompt.phrase.f)]) : undefined;
      refreshed = phrasePrompt(prompt.phrase, pool.phrases, rng, recentBoards, protectedAnswers);
    } else if (!prompt.phrase) refreshed = wordChoice(prompt, lastAnswer, rng);
    return { ...(refreshed ?? shufflePrompt(prompt, rng)), practice };
  }

  // Ordinary gates can make room for the upcoming retry, even when the fresh pool runs out.
  const waiting = last && !last.correct ? promptId(last.prompt) : undefined;
  const protectedAnswers = waiting !== undefined && previous?.phrase ? new Set([normalized(previous.phrase.f)]) : undefined;
  const rules = selectionRules(history.map(({ prompt }) => prompt));
  const seen = new Set<string>();
  for (const { prompt } of history) if (prompt.practice !== "repeat") seen.add(promptId(prompt));
  const render = (prompt: Prompt, practice: Prompt["practice"] = undefined, relax = 0) => {
    if (promptId(prompt) === waiting || !rules.word(prompt, false, relax)) return;
    const found = wordChoice(prompt, lastAnswer, rng);
    return found && { ...found, practice };
  };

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
  const previousSpacer = waiting === undefined ? undefined
    : history.findLast(({ prompt }) => promptId(prompt) !== waiting)?.prompt;
  if (pool.phrases) {
    const phrases = pool.phrases.filter((phrase) => rules.phrase(phrase) && !recentBoards.has(normalized(phrase.f))
      && phrase.id !== waiting);
    const practiceKey = (phrase: Phrase, keys: ReadonlySet<string>) => keys.has(phrase.id) || keys.has(cardKey(phrase.f));
    const take = (phrase: Phrase, practice?: Prompt["practice"]) => {
      const prompt = phrasePrompt(phrase, pool.phrases!, rng, recentBoards, protectedAnswers);
      return prompt && { ...prompt, practice };
    };
    const regular = phrases.filter((p) => reviewOrder.every((keys) => !practiceKey(p, keys)));
    const preferred = rules.preferEveryday ? regular.filter(everyday) : regular;
    if (reviewDue) for (const keys of reviewOrder) {
      const match = draw(phrases.filter((p) => practiceKey(p, keys) && (!rules.preferEveryday || everyday(p))), (p) => take(p, "review"));
      if (match) return match;
    }
    const next = draw(preferred, take) ?? draw(regular, take) ?? draw(phrases, take);
    if (next || waiting === undefined) return next;
    if (previousSpacer) return { ...shufflePrompt(previousSpacer, rng), practice: "repeat" };
    // A phrase board already knows the authored prompts for its other choices.
    const available = new Map(pool.phrases.map((phrase) => [phrase.id, phrase]));
    for (const phrase of previous?.phrase ? previous.optionPhrases?.values() ?? [] : []) available.set(phrase.id, phrase);
    const choices = [...available.values()];
    const spacer = draw(choices, (phrase) => phrase.id !== waiting
      ? phrasePrompt(phrase, choices, rng, undefined, protectedAnswers) ?? phrasePrompt(phrase, choices, rng) : undefined);
    return spacer && { ...spacer, practice: "repeat" };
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
  if (waiting !== undefined) {
    const spacer = previousSpacer ?? candidates.find((prompt) => promptId(prompt) !== waiting)
      ?? pool.gaps.find((prompt) => promptId(prompt) !== waiting);
    if (spacer) return { ...shufflePrompt(spacer, rng), practice: "repeat" };
  }
}
