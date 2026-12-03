import { dropsPhrase, standaloneGloss } from "../../content/phrase-context";
import { needsRoadContext, ROAD_COURTESY, ROAD_GLOSS_CLUSTERS, ROAD_NAMES, ROAD_PHRASE_EQUIVALENTS, ROAD_SKIP } from "../../content/road-vocabulary";
import { EDITION } from "../../edition";
import { kindOf, wordKey } from "./wordKinds";
import type { Choice, Gap, Phrase, Prompt } from "./words";

export const tokens = (text: string) => text.match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu) ?? [];
const normalizations = new Map<string, string>();
export function normalized(text: string) {
  let form = normalizations.get(text);
  if (form === undefined) {
    form = tokens(text).map(wordKey).join(" ");
    if (normalizations.size < 16_000) normalizations.set(text, form);
  }
  return form;
}
export const wordCount = (text: string) => normalized(text).split(" ").length;
const spanish = EDITION.id === "es";
export const courtesyWord = (word: Choice) => ROAD_COURTESY.has(normalized(word.en));
const filler = new Set("hi hey ha oh hmm well wow yay yes no yeah yep nope okay ok please sorry thanks".split(" "));
const trivialWords = new Set("yes no please thanks sorry okay ok".split(" "));
const contentRoles = new Set(["noun", "verb", "adjective", "adverb", "number", "ing form", "ed form", "infinitive", "gerund"]);
const spanishFrame = /^(es|mi|mis|el|la|los|las|un|una|unos|unas|de|del) (.+)$/;
const frameLabel: Readonly<Record<string, string>> = { mis: "mi", la: "el", los: "el", las: "el", una: "un", unos: "un", unas: "un", del: "de" };
const prefixes = /^(?:my|your|his|her|our|their|a|an|the|it's|i'm|you're|she's|he's|we're|they're) (.+)$/;
const familyAliases: Record<string, string> = {
  colour: "color", rel: "relative", dday: "day", wday: "day", weekday: "day", visitday: "day",
  starter: "food", main: "food", side: "food", dessert: "food", snack: "food", other_food: "food", ingredient: "food",
  job_m: "job", job_f: "job",
};
const calendar = /^(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|may|june|july|august|september|october|november|december)$/;
const withoutAccents = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "");
const places = [...ROAD_NAMES].map((name) => ` ${withoutAccents(name)} `);

/** The frame of a short line ("it's", "my", "the" …): at most three items of one frame per run (b16 language check). */
export const frameOf = (word: Choice) => {
  const text = normalized(word.en);
  const lead = (spanish ? text.match(spanishFrame)?.[1] : text.match(prefixes)?.[0].split(" ")[0]) ?? "";
  return spanish ? frameLabel[lead] ?? lead : lead;
};

export function lemma(word: Choice) {
  const en = normalized(word.en);
  return word.lemma ?? (spanish ? en.match(spanishFrame)?.[2] : en.match(prefixes)?.[1]) ?? en;
}

export function family(word: Choice) {
  const head = lemma(word);
  const kind = word.kind ?? word.gapKind ?? kindOf(head, true);
  if (kind?.role === "number" || kindOf(head, true)?.role === "number") return "number";
  if (calendar.test(head)) return "day";
  const topic = word.family ?? kind?.topic ?? kindOf(head, true)?.topic;
  return topic ? familyAliases[topic] ?? topic : head;
}

const detectedNames = new WeakMap<Choice, boolean>();
export function named(word: Choice) {
  const cached = detectedNames.get(word);
  if (cached !== undefined) return cached;
  const head = lemma(word);
  const text = spanish ? ` ${withoutAccents(normalized(word.en))} ` : "";
  const place = spanish && places.some((name) => text.includes(name));
  const proper = !calendar.test(head) && (place || word.proper === true || tokens(word.en).some((token, index) =>
    (!spanish && ROAD_NAMES.has(wordKey(token))) || (index > 0 && /^\p{Lu}/u.test(token) && !/^I(?:['’]|$)/.test(token))));
  detectedNames.set(word, proper);
  return proper;
}

export function allowedWord(word: Choice, gloss = word.lt, contextual = false) {
  const topic = word.family ?? word.kind?.topic ?? word.gapKind?.topic;
  return !named(word) && (!spanish || contextual || (
    !needsRoadContext(normalized(word.en), topic, wordKey(word.lt))
    && !needsRoadContext(normalized(word.en), topic, wordKey(gloss))))
    && !ROAD_SKIP.words.has(`${wordKey(word.en)}|${wordKey(word.lt)}`)
    && !ROAD_SKIP.words.has(`${wordKey(word.en)}|${wordKey(gloss)}`);
}

export function allowedGap(gap: Gap) {
  const { word, full } = gap, count = wordCount(full.en);
  return !dropsPhrase(word.en, word.lt) && !dropsPhrase(full.en, full.nat) && allowedWord(word, word.lt, true) && !(spanish ? ROAD_COURTESY : filler).has(wordKey(word.en)) && contentRoles.has(word.gapKind?.role ?? kindOf(word.en, true)?.role ?? "")
    && count >= 4 && count <= 10 && !/[.!?][\s"”]+[\p{L}\p{N}]/u.test(full.en);
}

const clusters = new Map<string, Set<string>>();
for (const cluster of ROAD_GLOSS_CLUSTERS) {
  for (const form of cluster) {
    const neighbors = clusters.get(form) ?? new Set<string>();
    for (const other of cluster) neighbors.add(other);
    clusters.set(form, neighbors);
  }
}

export function overlapsBoard(a: string, b: string) {
  const left = ` ${normalized(a)} `, right = ` ${normalized(b)} `;
  return left.includes(right) || right.includes(left);
}

export function sameMeaning(a: string, b: string) {
  const x = normalized(a), y = normalized(b);
  return x === y || !!clusters.get(x)?.has(y);
}

const leading = new Set(EDITION.helper === "en"
  ? "i you he she we they this that my your his her our their from with at to in by without on".split(" ")
  : "aš tu jis ji mes jūs jie jos tai čia ten mano tavo jo jos mūsų jūsų jų savo šis ši tas ta iš į su be už ant prie apie po ar ne".split(" "));
const shape = (text: string) => {
  const [first, ...rest] = normalized(text).split(" ");
  return rest.length && leading.has(first) ? first : "";
};
export const sameShape = (a: string, b: string) => shape(a) === shape(b) && Math.abs(wordCount(a) - wordCount(b)) <= 1;
export const phraseStart = (phrase: Phrase) => normalized(phrase.f).split(" ").slice(0, 2).join(" ");
export const everyday = (phrase: Phrase) => !/^(?:BOOK-|BK\d)/.test(phrase.src); // Maple Harbor BOOK-…, Puerto Colibrí BK01-…
export const trivialPhrase = (phrase: Phrase) => {
  const words = normalized(phrase.f).split(" ");
  if (spanish) return ROAD_COURTESY.has(words.join(" ")) || words.length <= 2 && words.every((word) => ROAD_COURTESY.has(word));
  return words.length <= 2 && (words.join(" ") === "i know" || words.every((word) => trivialWords.has(word)));
};
export const sentenceType = (text: string) => text.match(/[?!]+[^\p{L}\p{N}]*$/u)?.[0][0] ?? ".";

export function allowedPhrase(phrase: Phrase) {
  return !ROAD_SKIP.phrases.has(phrase.id) && standaloneGloss(phrase.f, phrase.p, phrase.id) !== null;
}

export function phraseOptionRank(phrase: Phrase, other: Phrase) {
  return Number(other.topic !== phrase.topic) * 4 + Number(sentenceType(other.f) !== sentenceType(phrase.f)) * 2
    + Math.abs(other.words.length - phrase.words.length);
}

export function samePhraseMeaning(a: Phrase, b: Phrase) {
  return sameMeaning(a.p, b.p) || (spanish && overlapsBoard(a.f, b.f)) || ROAD_PHRASE_EQUIVALENTS.some((group) => group.includes(a.id) && group.includes(b.id));
}

export function wordChoice(prompt: Prompt, previousAnswer: string | undefined, rng: () => number) {
  const answer = prompt.options[prompt.right];
  if (previousAnswer !== undefined && normalized(previousAnswer) === normalized(answer)) return;
  const choices = (prompt.alternatives ?? prompt.options.filter((_, i) => i !== prompt.right))
    .filter((text) => normalized(text) !== normalized(previousAnswer ?? ""));
  if (choices.length < 2) return;
  // The alternatives are ranked by plausibility before selection. Use the second tier when a board just showed.
  const first = choices.find((text, i) => choices.slice(i + 1).some((other) => sameShape(text, other)));
  const second = first && choices.find((text) => text !== first && sameShape(first, text));
  if (!first || !second) return;
  const options = [answer, first, second];
  for (let i = 2; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { ...prompt, options, right: options.indexOf(answer) };
}

export function selectionRules(history: readonly Prompt[]) {
  const index = history.length, last = history.at(-1);
  const usedLemma = new Set<string>(), usedGloss = new Set<string>(), usedLines = new Set<string>();
  const usedPhrases = new Set<string>(), usedPrompts = new Set<string>();
  const families = new Map<string, { count: number; last: number }>();
  const topics = new Map<string, number>(), prefixes = new Map<string, number>();
  const frames = new Map<string, number>();
  let manners = 0, trivial = 0, ordinary = 0, colors = 0;
  for (const [at, prompt] of history.entries()) {
    const { word, phrase, gap } = prompt;
    if (phrase) {
      usedPhrases.add(normalized(phrase.f));
      usedPrompts.add(normalized(phrase.p));
      topics.set(phrase.topic, (topics.get(phrase.topic) ?? 0) + 1);
      const prefix = phraseStart(phrase);
      prefixes.set(prefix, (prefixes.get(prefix) ?? 0) + 1);
      trivial += Number(trivialPhrase(phrase));
      ordinary += Number(everyday(phrase));
    } else {
      const newItem = !usedLemma.has(lemma(word));
      usedLemma.add(lemma(word));
      usedGloss.add(normalized(word.lt));
      if (gap) usedLines.add(normalized(gap.full.en));
      else manners += Number(courtesyWord(word));
      const key = family(word);
      if (key === "color") colors++;
      families.set(key, { count: (families.get(key)?.count ?? 0) + Number(newItem), last: at });
      if (!gap && frameOf(word)) frames.set(frameOf(word), (frames.get(frameOf(word)) ?? 0) + 1);
    }
  }
  const singleRun = history.slice(-3).length === 3 && history.slice(-3).every(({ word }) => wordCount(word.en) === 1);
  const recent = history.slice(Math.max(5, index - 3));
  const needLong = index >= 8 && !recent.some(({ phrase }) => phrase && phrase.words.length >= 6 && phrase.words.length <= 7);

  return {
    word(prompt: Prompt, retry = false, relax = 0) {
      const { word, gap } = prompt;
      if (gap ? index < 7 || !allowedGap(gap) : !allowedWord(word)) return false;
      if (last && (lemma(last.word) === lemma(word) || normalized(last.word.lt) === normalized(word.lt))) return false;
      if (!retry && relax < 4 && (usedLemma.has(lemma(word)) || usedGloss.has(normalized(word.lt))
        || gap && usedLines.has(normalized(gap.full.en)))) return false;
      if (gap && !retry && (usedLines.has(normalized(gap.full.en)) || usedLemma.has(lemma(word)))) return false;
      const key = family(word), pattern = families.get(key);
      if (spanish && key === "color" && colors >= 3) return false;
      if (pattern && (index - pattern.last < 3 || !retry && pattern.count >= (spanish || gap || relax < 2 ? 2 : 3))) return false;
      if (!gap && (spanish || relax < 3) && courtesyWord(word) && (index >= 6 || manners >= 2)) return false;
      if (!gap && (spanish || !retry && relax < 3) && frameOf(word) && (frames.get(frameOf(word)) ?? 0) >= 3) return false;
      return relax >= 1 || !singleRun || wordCount(word.en) > 1;
    },
    phrase(phrase: Phrase, retry = false) {
      if (!allowedPhrase(phrase) || (!retry && (usedPhrases.has(normalized(phrase.f)) || usedPrompts.has(normalized(phrase.p))))) return false;
      if ((topics.get(phrase.topic) ?? 0) >= 3 || history.slice(-2).filter((prompt) => prompt.phrase?.topic === phrase.topic).length === 2) return false;
      const prefix = phraseStart(phrase);
      if ((prefixes.get(prefix) ?? 0) >= 2 || (last?.phrase && phraseStart(last.phrase) === prefix)) return false;
      if (trivialPhrase(phrase) && (index >= 5 || trivial >= 1)) return false;
      return index < 5 ? phrase.words.length <= 4 : !needLong || (phrase.words.length >= 6 && phrase.words.length <= 7);
    },
    preferEveryday: ordinary < Math.ceil((index + 1) * 2 / 3),
  };
}
