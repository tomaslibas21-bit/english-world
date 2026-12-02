import { dueCards, useCards } from "../../state/cards";
import { useStore } from "../../state/store";
import { audio } from "../audio";
import { warmGateRecordings } from "./phrasePool";
import { keepPhrases, PhraseRun } from "../kit/phrases";
import { SayItRound, sayItWords } from "../kit/sayIt";
import { gatePhraseOptions, gateWordEntry, resolvedGateWord } from "./phraseEntries";
import { DRIVE_SECONDS, FIRST_GATE_SECONDS, roadCruise } from "./pacer";
import { pickPrompt, updateRecentMisses, type GateAnswer } from "./review";
import { recentMisses, type PlayWay } from "./save";
import { loadPool, wordPrompts, type Prompt, type PromptPool } from "./words";

export { DRIVE_SECONDS } from "./pacer";
export const FIRST_GATE = roadCruise(0) * FIRST_GATE_SECONDS;
export const SPEED_BONUS = 50;
export const gateWord = (prompt: Prompt) => prompt.gap ? prompt.options[prompt.right] : prompt.word.en;
export const gateSayItTarget = (prompt: Prompt) => sayItWords([gateWord(prompt)],
  prompt.gap || prompt.phrase ? prompt.options.filter((_, i) => i !== prompt.right) : []);

export async function loadWordPrompts(): Promise<PromptPool> {
  const { progress } = useStore.getState(), { cards } = useCards.getState();
  try {
    await audio.init();
    const [pool] = await Promise.all([
      loadPool(progress, cards, (...clip) => audio.hasClip(...clip), true, true),
      warmGateRecordings().catch(() => undefined),
    ]);
    return wordPrompts(pool);
  } catch {
    return { listen: [], gaps: [] };
  }
}

export function runPicker(pool: PromptPool, town: string, way: PlayWay) {
  const misses = recentMisses(useStore.getState().progress, town, way);
  const due = dueCards(useCards.getState().cards, Date.now());
  return (history: readonly GateAnswer[], remaining: number) => pickPrompt(pool, misses, due, history, remaining, Math.random);
}

export function rememberRun(town: string, way: PlayWay, history: readonly GateAnswer[]) {
  if (!history.length) return;
  useStore.getState().updateProgress((progress) => {
    const save = (progress.wordGames ??= {})[town] ??= {};
    (save.recentMisses ??= {})[way] = updateRecentMisses(recentMisses(progress, town, way), history);
  });
}

export class RunScore {
  elapsed = 0;
  private gatePoints = 0;
  speedBonus = 0;
  readonly sayIt = new SayItRound();
  get points() { return this.gatePoints + this.sayIt.count + this.speedBonus; }
  right = 0;
  total = 0;
  streak = 0;
  bestStreak = 0;
  readonly missed = new Map<string, Prompt>();
  readonly learned = new Map<string, Prompt>();
  readonly recovered = new Map<string, Prompt>();
  readonly history: GateAnswer[] = [];

  constructor(readonly duration = DRIVE_SECONDS, private readonly title = "", readonly review = new PhraseRun("")) {}

  show(prompt: Prompt) {
    if (!prompt.phrase) return;
    for (const { sentence, situationId, sourceLabel } of gatePhraseOptions(prompt, this.title)) this.review.add(sentence, situationId, sourceLabel);
  }

  advance(dt: number) {
    this.elapsed = Math.min(this.duration, this.elapsed + dt);
    // Avoid an extra frame due to accumulated floating-point error.
    if (this.duration - this.elapsed < 1e-8) this.elapsed = this.duration;
    return this.elapsed >= this.duration;
  }

  answer(prompt: Prompt, lane: number, word = resolvedGateWord(prompt), hurried = false) {
    const correct = lane === prompt.right;
    const id = `${prompt.word.situation}|${prompt.word.en.toLowerCase()}`;
    const { sentence, situationId, sourceLabel } = gateWordEntry(word, this.title);
    this.review.add(sentence, situationId, sourceLabel);
    this.history.push({ prompt, correct });
    this.total++;
    if (correct) {
      this.right++;
      this.streak++;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      this.gatePoints += 100 + 25 * (this.streak - 1);
      if (hurried) this.speedBonus += SPEED_BONUS;
      this.learned.set(id, prompt);
      if (prompt.practice === "firstRetry" || prompt.practice === "lastRetry") this.recovered.set(id, prompt);
    } else {
      this.streak = 0;
      if (this.missed.size < 3) this.missed.set(id, prompt);
    }
    return correct;
  }
}


export function keepRunPhrases(score: RunScore, title?: string) {
  const before = useCards.getState().cards.length;
  for (const prompt of score.learned.values()) {
    const { sentence, situationId, sourceLabel } = gateWordEntry(resolvedGateWord(prompt), title);
    keepPhrases(situationId, [sentence], sourceLabel);
  }
  return useCards.getState().cards.length - before;
}

export function practiceResult(score: RunScore, way: PlayWay, title?: string) {
  const missed = [...score.missed.values()];
  const recovered = [...score.recovered.values()];
  const phrases = way === "phrases" ? [...score.learned.values()] : undefined;
  const practiced = phrases ?? recovered.filter(({ word }) => !missed.some((other) =>
    word.en === other.word.en && word.situation === other.word.situation));
  const word = (prompt: Prompt) => prompt.word;
  const entry = (prompt: Prompt) => gateWordEntry(resolvedGateWord(prompt), title);
  return {
    missed: missed.map(word), recovered: recovered.map(word), phrases: phrases?.map(word), review: score.review.entries(),
    missedReview: missed.map(entry), practicedReview: practiced.map(entry),
  };
}
