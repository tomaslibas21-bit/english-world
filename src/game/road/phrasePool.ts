import { loadPcPhraseDeck } from "../../editions/es/content/phrases/deck";
import { allowedPhrase, normalized, phraseOptionRank, samePhraseMeaning } from "./selection";
import { shufflePrompt, type Phrase, type Prompt, type PromptPool } from "./words";

export function phrasePrompt(phrase: Phrase, pool: readonly Phrase[], rng: () => number, recent = new Set<string>(),
  protectedAnswers = new Set<string>()): Prompt | undefined {
  const answer = normalized(phrase.f);
  if (!allowedPhrase(phrase) || recent.has(answer)) return;
  const ranked = pool.filter((other) => allowedPhrase(other)
    && Math.abs(other.words.length - phrase.words.length) <= 1
    && !samePhraseMeaning(other, phrase)
    && !recent.has(normalized(other.f)) && !protectedAnswers.has(normalized(other.f)))
    .map((other) => ({ other, rank: phraseOptionRank(phrase, other) + rng() }))
    .sort((a, b) => a.rank - b.rank);
  const options = [phrase.f];
  const optionPhrases = new Map([[phrase.f, phrase]]);
  const seen = new Set([answer]);
  for (const { other } of ranked) {
    const key = normalized(other.f);
    if (seen.has(key)) continue;
    seen.add(key);
    options.push(other.f);
    optionPhrases.set(other.f, other);
    if (options.length === 3) return shufflePrompt({
      phrase, word: { en: phrase.f, lt: phrase.p, situation: "" }, options, optionPhrases, right: 0,
    }, rng);
  }
}

export async function loadPhrasePool(): Promise<PromptPool> {
  const items = await loadPcPhraseDeck();
  const phrases: Phrase[] = items.map<Phrase>((item) => ({ ...item, t: item.t.map(([start, end]) => [start, end]) })).filter(allowedPhrase);
  return { listen: [], gaps: [], phrases };
}
