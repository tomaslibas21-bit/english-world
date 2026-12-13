// Course phrases for the road and the open water (owner, 14 Dec 2026): besides the 200 starter phrases, the phrase
// way draws on short phrases from the stories and book chapters the learner has finished in the course, the
// newest first. They are the course's own narration, cut into clips (english-world tools/course-phrases): a short
// phrase of a split sentence (Skaityk ispaniškai) or a short whole line (Spanish Master English, until its texts
// have phrase recordings), shown as a phrase of its own: capital first letter, no punctuation at its end, a
// question or exclamation only when it is whole.
//
// The decks are the course's, not the game's (this repository is public; the courses' are not): the course serves
// /game-phrases/<set>/index.json, the texts with phrases, and /game-phrases/<set>/<file id>.json, a text's phrases
// (a book chapter's in each edition: BK11-01.json, BK11-01.easy.json), in the format of the starter decks.
// The course's own save (fluentsteps.course.v1, the passport reads it too) says what was finished and when.
import { EDITION } from "../../edition";
import { COURSE_KEY, readCourse } from "../../passport/course";
import type { Phrase } from "./words";

export type CourseText = { key: string; section: "stories" | "knygos"; id: string; at: number };
export type IndexText = { id: string; section: "stories" | "books" | "knygos"; group: string; n: number };
type DeckItem = Omit<Phrase, "t"> & { t: readonly (readonly [number, number])[]; u?: readonly (readonly [string, string])[] };

/** Texts finished this recently are the drive's "recent" ones. */
export const RECENT_DAYS = 14;
export const MAX_RECENT_TEXTS = 8;
export const MAX_EARLIER_TEXTS = 6;
/** With this many course phrases, the starter deck only fills in (a random part of it). */
export const STARTER_WITH_COURSE = 60;
const EDITION_KEY = "fluentsteps.books.edition.v1";
const DAY = 86_400_000;

/** The texts the learner finished in the course (read to the end or listened through), newest first. */
export function finishedCourseTexts(items: Record<string, unknown>): CourseText[] {
  const out: CourseText[] = [];
  for (const [key, value] of Object.entries(items)) {
    const m = /^(stories|books):([A-Z0-9][A-Z0-9-]*)$/.exec(key);
    if (!m || !value || typeof value !== "object") continue;
    const v = value as { read?: unknown; heard?: unknown };
    const times = [v.read, v.heard].filter((t): t is number => typeof t === "number" && Number.isFinite(t) && t > 0);
    if (!times.length) continue;
    out.push({ key, section: m[1] === "books" ? "knygos" : "stories", id: m[2], at: Math.min(...times) });
  }
  return out.sort((a, b) => b.at - a.at || a.key.localeCompare(b.key));
}

/** A finished text's phrase file: a book chapter's in the edition the learner reads (the easier one unless they
 *  chose the author's), else in the other; undefined when the text has none. */
export function deckFileOf(text: CourseText, available: ReadonlySet<string>, edition: "easy" | "author"): string | undefined {
  if (text.section !== "knygos") return available.has(text.id) ? text.id : undefined;
  const easy = `${text.id}.easy`;
  return (edition === "author" ? [text.id, easy] : [easy, text.id]).find((id) => available.has(id));
}

/** The phrase files a drive draws on: the texts finished in the last two weeks (the newest eight) and up to six
 *  finished before, picked at random. */
export function chooseDeckFiles(texts: readonly CourseText[], available: ReadonlySet<string>, edition: "easy" | "author",
  now: number, rng: () => number): { recent: string[]; earlier: string[] } {
  const recent: string[] = [], older: string[] = [];
  for (const text of texts) {
    const file = deckFileOf(text, available, edition);
    if (!file || recent.includes(file) || older.includes(file)) continue;
    if (now - text.at <= RECENT_DAYS * DAY && recent.length < MAX_RECENT_TEXTS) recent.push(file);
    else older.push(file);
  }
  for (let i = older.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [older[i], older[j]] = [older[j], older[i]];
  }
  return { recent, earlier: older.slice(0, MAX_EARLIER_TEXTS) };
}

/** The drive's phrases: the course's, then the starter deck (all of it, or a random part when the course gives
 *  enough), without the same phrase twice. */
export function mixPhrases(starter: readonly Phrase[], course: readonly Phrase[], rng: () => number): Phrase[] {
  let fill = [...starter];
  if (course.length >= STARTER_WITH_COURSE) {
    for (let i = fill.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [fill[i], fill[j]] = [fill[j], fill[i]];
    }
    fill = fill.slice(0, STARTER_WITH_COURSE);
  }
  const seen = new Set<string>(), out: Phrase[] = [];
  for (const phrase of [...course, ...fill]) {
    const key = phrase.f.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, "");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(phrase);
  }
  return out;
}

export function phraseFromDeck(item: DeckItem): Phrase {
  return { ...item, t: item.t.map(([start, end]) => [start, end] as const), ...(item.u ? { u: item.u.map(([a, b]) => [a, b] as const) } : {}) } as Phrase;
}

/** This build's phrase set: Puerto Colibrí's for Lithuanian or English speakers, Maple Harbor's. */
export function courseSet(): string {
  return EDITION.id === "es" ? (EDITION.helper === "lt" ? "pc-lt" : "pc-en") : "mh";
}

function readStorage(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

let index: Promise<IndexText[]> | undefined;
const files = new Map<string, Promise<Phrase[]>>();

async function json(path: string, signal?: AbortSignal): Promise<unknown> {
  const res = await fetch(`/game-phrases/${path}`, { signal, mode: "same-origin" });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}

function loadIndex(): Promise<IndexText[]> {
  return index ??= json(`${courseSet()}/index.json`).then((data) => {
    const texts = (data as { texts?: unknown }).texts;
    return Array.isArray(texts) ? texts.filter((t): t is IndexText => !!t && typeof (t as IndexText).id === "string") : [];
  }).catch((error) => { index = undefined; throw error; });
}

function loadFile(file: string): Promise<Phrase[]> {
  let pending = files.get(file);
  if (!pending) {
    pending = json(`${courseSet()}/${file}.json`).then((data) => {
      const items = (data as { items?: unknown }).items;
      return Array.isArray(items) ? (items as DeckItem[]).map(phraseFromDeck) : [];
    }).catch((error) => { files.delete(file); throw error; });
    files.set(file, pending);
  }
  return pending;
}

/** The course phrases for one drive (none when the learner has finished nothing yet, or outside the course). */
export async function loadCoursePhrases(now = Date.now(), rng: () => number = Math.random): Promise<Phrase[]> {
  const texts = finishedCourseTexts(readCourse(readStorage(COURSE_KEY)));
  if (!texts.length) return [];
  const available = new Set((await loadIndex()).map((t) => t.id));
  const edition = readStorage(EDITION_KEY) === "author" ? "author" : "easy";
  const { recent, earlier } = chooseDeckFiles(texts, available, edition, now, rng);
  const loaded = await Promise.all([...recent, ...earlier].map((file) => loadFile(file).catch(() => [] as Phrase[])));
  return loaded.flat();
}
