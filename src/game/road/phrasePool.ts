import { loadCoursePhrases, mixPhrases } from "./coursePhrases";
import { reviewedRidePhrase } from "./rideTranslations";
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

let deck: Promise<Phrase[]> | undefined;
const recorded = new Map<string, Phrase>();
const recordingKey = (text: string) => text.normalize("NFC").trim().toLowerCase()
  .replace(/[’‘]/g, "'").replace(/^[¿¡]+|[.!?…]+$/g, "").trim();

async function loadRecordedDeck() {
  const items = await loadPcPhraseDeck();
  const phrases = items.map<Phrase>((item) => ({ ...item, t: item.t.map(([start, end]) => [start, end]) }));
  for (const phrase of phrases) {
    if (phrase.words.length > 1 && phrase.t.length === phrase.words.length) recorded.set(recordingKey(phrase.f), phrase);
  }
  return phrases.flatMap((phrase) => {
    const reviewed = reviewedRidePhrase(phrase);
    return reviewed && allowedPhrase(phrase) && allowedPhrase(reviewed) ? [reviewed] : [];
  });
}

export function warmGateRecordings() {
  return deck ??= loadRecordedDeck().catch((error) => {
    deck = undefined;
    throw error;
  });
}

export function gateRecording(spoken: string, words: readonly string[]) {
  const match = recorded.get(recordingKey(spoken));
  return match && match.words.length === words.length && recordingKey(match.f) === recordingKey(words.join(" ")) ? match : undefined;
}

/** The phrase way's pool: what the learner finished lately in the course (coursePhrases.ts), then the starter deck. */
export async function loadPhrasePool(): Promise<PromptPool> {
  const [starter, course] = await Promise.all([warmGateRecordings(), loadCoursePhrases().catch(() => [] as Phrase[])]);
  return { listen: [], gaps: [], phrases: mixPhrases(starter, course.filter((phrase) => allowedPhrase(phrase)), Math.random) };
}
