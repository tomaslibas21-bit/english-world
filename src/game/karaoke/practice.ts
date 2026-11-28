import type { SongLine } from "../../radio/songs";
import { KARAOKE_LONG_GAP, karaokeWordTiming } from "../../radio/lyrics";

export type KaraokePracticeMode = "along" | "echo" | "word";
export interface WordGap {
  word: number;
  unit: number;
  prefix: string;
  answer: string;
  suffix: string;
}

// The little words of the two sung languages (articles, pronouns, prepositions, joiners, helpers, interjections):
// a line with a fuller word hides that one instead (owner, 27 Nov 2026: no trivial prompts).
const LITTLE_WORDS = new Set((
  "a an the i you he she it we they me him her us them my your his its our their this that these those "
  + "am is are was were be been do does did have has had can will would to of in on at by for from with as "
  + "and or but so if not no yes oh ah hey yeah ok okay just too very "
  + "i'm i'll i've i'd you're you'll you've it's that's he's she's we're we'll they're there's don't can't isn't "
  + "el la los las un una unos unas lo le les me te se nos mi mis tu tus su sus yo tú él ella usted "
  + "de del al en con por para sin que y e o u ni si sí no pero es son soy eres está están hay ya muy más "
  + "qué ay eh este esta ese esa esto eso"
).split(" "));
const isLittleWord = (word: string) => {
  const key = word.normalize("NFC").toLowerCase().replace(/’/g, "'");
  return key.length < 3 || LITTLE_WORDS.has(key);
};

/** One repeatable single-word unit. The source text and every unit must agree with the word clock. */
export function wordGap(line: SongLine): WordGap | null {
  if (line.part === "translation" || line.wt.length < 3 || !karaokeWordTiming(line)) return null;
  const tokenKey = (text: string) => text.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const occurrences = new Map<string, number>();
  for (const token of line.wt) { const key = tokenKey(token); occurrences.set(key, (occurrences.get(key) ?? 0) + 1); }
  const choices: WordGap[] = [];
  let from = 0;
  for (let unit = 0; unit < line.u.length; unit++) {
    const [text, , count] = line.u[unit];
    if (!Number.isInteger(count) || count < 1 || from + count > line.wt.length ||
      line.wt.slice(from, from + count).join(" ") !== text.trim()) return null;
    if (count === 1 && occurrences.get(tokenKey(line.wt[from])) === 1) {
      const match = /^([^\p{L}\p{N}]*)([\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*)([^\p{L}\p{N}]*)$/u.exec(line.wt[from]);
      if (match) choices.push({ word: from, unit, prefix: match[1], answer: match[2], suffix: match[3] });
    }
    from += count;
  }
  if (from !== line.wt.length || !choices.length) return null;
  // A word worth recalling comes first: "and", "I", "the", «y», «la», «que» are left as gaps only when a line has nothing else.
  const telling = choices.filter(({ answer }) => !isLittleWord(answer));
  const pool = telling.length ? telling : choices;
  let seed = 2166136261;
  for (const char of `${line.i}:${line.src}`) seed = Math.imul(seed ^ char.codePointAt(0)!, 16777619) >>> 0;
  return pool[seed % pool.length];
}

export function lineGap(line: SongLine, row: number, practice: PracticeSnapshot | undefined, seconds: number) {
  const gap = practice?.mode === "word" ? wordGap(line) : null;
  return gap ? { gap, hidden: seconds < line.e && !practice?.revealed?.includes(row) } : undefined;
}

const speechWords = (text: string) => text.normalize("NFC").toLowerCase().replace(/[’‘]/g, "'").match(/[\p{L}\p{N}]+(?:'[\p{L}\p{N}]+)*/gu) ?? [];
/** Pick one alternative's ordered matches. A single spoken repetition never lights two target repetitions. */
export function heardWordMatches(target: readonly string[], alternatives: readonly string[]): number[] {
  const tokens = target.flatMap((text, word) => speechWords(text).map((token) => ({ token, word }))).slice(0, 96);
  let best: number[] = [];
  for (const alternative of alternatives.slice(0, 8)) {
    const heard = speechWords(alternative).slice(0, 128);
    const lengths = Array.from({ length: tokens.length + 1 }, () => new Uint8Array(heard.length + 1));
    for (let i = tokens.length - 1; i >= 0; i--) for (let j = heard.length - 1; j >= 0; j--)
      lengths[i][j] = tokens[i].token === heard[j] ? 1 + lengths[i + 1][j + 1] : Math.max(lengths[i + 1][j], lengths[i][j + 1]);
    const matched = new Set<number>();
    for (let i = 0, j = 0; i < tokens.length && j < heard.length;) {
      if (tokens[i].token === heard[j]) { matched.add(i); i++; j++; }
      else if (lengths[i + 1][j] > lengths[i][j + 1]) i++;
      else j++;
    }
    const words = target.flatMap((_, word) => {
      const indices = tokens.flatMap((token, index) => token.word === word ? [index] : []);
      return indices.length && indices.every((index) => matched.has(index)) ? [word] : [];
    });
    if (words.length > best.length) best = words;
  }
  return best;
}
export interface EchoCall {
  start: number;
  targetStart: number;
  end: number;
  /** Target rows in the flattened radio timeline. Helper singing is in the same call. */
  rows: number[];
}
export interface PracticeSnapshot {
  mode: KaraokePracticeMode;
  turn: EchoCall | null;
  remaining: number;
  completed: number;
  total: number;
  /** Flattened target rows revealed in this pass. Contains no answer text. */
  revealed?: readonly number[];
}

export function echoGap(call: EchoCall, rate = 1) {
  return Math.max(2.2, Math.min(10, (call.end - call.targetStart) * 1.15 / rate + 0.8));
}

/** Group overlaps before inserting silence, including a bilingual call's helper lead-in. */
export function echoCalls(lines: readonly SongLine[]): EchoCall[] {
  const calls: EchoCall[] = [];
  lines.forEach((line, row) => {
    if (line.part === "translation") return;
    const helper = lines[row - 1];
    const start = helper?.part === "translation" && helper.i === line.i ? helper.s : line.s;
    const previous = calls.at(-1);
    if (previous && start < previous.end) {
      previous.end = Math.max(previous.end, line.e);
      previous.rows.push(row);
    } else calls.push({ start, targetStart: line.s, end: line.e, rows: [row] });
  });
  return calls;
}

const CLAP_WINDOW = 0.3;
const GAP_COUNT_IN = 1.2;
const CLAP_TAIL = 0.12;
const VOCAL_MARGIN = 0.025;
const CLAP_SOUND_TTL_MS = 150;
const BEAT_EPSILON = 1e-6;
const MARK_BEFORE = 0.09;
const MARK_AFTER = 0.18;
const CUMBIA_BEAT = 0.65; // SG01's recorded opening, about 92 BPM.

// Transients in the SG01 recording. The singer takes the first two beats of each pattern.
const CUMBIA_PICKUP = 6.51;
const CUMBIA_OPENING_MARKS = [5.85, 6.17] as const;
const CUMBIA_BREAK_START = 13;
const CUMBIA_EXCHANGES = [[15.55, 16.19, 16.83, 17.48], [25.46, 26.10, 26.73, 27.37]] as const;

interface ClapBeat {
  key: number | string;
  beat: number;
  opens: number;
  closes: number;
  leadAt?: number;
}

interface Phrase {
  row: number;
  start: number;
  end: number;
  section: number;
  sectionEntry: boolean;
  words: SongLine["w"];
}

export interface KaraokeCues {
  phrase?: Phrase;
  next?: Phrase;
  previous?: Phrase;
  clap: "rest" | "call" | "ready" | "now" | "hit";
  clapLead: number;
  mark: number;
  pickup: number;
  openingAccent: number;
  dots: number;
  lit: number;
}

function singingPhrases(lines: readonly SongLine[]): Phrase[] {
  const sorted = lines.map((line, row) => {
    const words = karaokeWordTiming(line) ? line.w : [];
    return { row, start: words[0]?.[0] ?? line.s, end: words.at(-1)?.[1] ?? line.e, words };
  }).sort((a, b) => a.start - b.start);
  let section = 0, end = -Infinity;
  return sorted.map((phrase, index) => {
    const authored = lines[phrase.row].sec;
    const previousSection = section;
    section = authored ?? (index > 0 && phrase.start - end > KARAOKE_LONG_GAP ? section + 1 : section);
    end = Math.max(end, phrase.end);
    return { ...phrase, section, sectionEntry: index === 0 || section !== previousSection };
  });
}

/** Media seconds decide sung ends. Only the quiet turn uses elapsed wall time. */
export class KaraokePractice {
  readonly calls: EchoCall[];
  readonly total: number;
  private completed = new Set<number>();
  private coverage = new Map<number, number>();
  private cursor = 0;
  private turn: EchoCall | null = null;
  private left = 0;
  private previous?: PracticeSnapshot;
  private revealed: readonly number[] = [];
  private phrases: Phrase[];
  private clapBeats: ClapBeat[];
  private marks: number[] = [];
  private vocals: [start: number, end: number][] = [];
  private clapped = new Set<number | string>();
  private clapAt = -Infinity;
  private clapSoundUntil = -Infinity;
  private cumbia: boolean;
  private instrumentalEnd = 0;

  constructor(private lines: readonly SongLine[], readonly mode: KaraokePracticeMode, songId?: string) {
    this.calls = echoCalls(lines);
    this.phrases = singingPhrases(lines);
    const first = this.phrases[0];
    this.cumbia = songId === "SG01" && Math.abs((first?.start ?? 0) - 6.79) < 0.05;
    this.clapBeats = this.phrases.filter((phrase) => phrase.sectionEntry)
      .map((phrase) => this.cumbia && phrase === first
        ? { key: phrase.section, beat: CUMBIA_PICKUP, opens: CUMBIA_PICKUP - 0.22, closes: phrase.start - CLAP_TAIL - VOCAL_MARGIN }
        : { key: phrase.section, beat: phrase.start, opens: phrase.start - CLAP_WINDOW, closes: phrase.start + CLAP_WINDOW });
    const reentry = this.cumbia ? this.phrases.find(({ start }) => Math.abs(start - 33.45) < 0.05) : undefined;
    if (reentry && !this.phrases.some(({ start, end }) => start < reentry.start && end > CUMBIA_BREAK_START + 0.05)) {
      this.instrumentalEnd = reentry.start - GAP_COUNT_IN;
      for (const [firstMark, secondMark, firstBeat, secondBeat] of CUMBIA_EXCHANGES) {
        this.marks.push(firstMark, secondMark);
        this.clapBeats.push(
          { key: String(firstBeat), beat: firstBeat, opens: firstBeat - 0.2, closes: firstBeat + 0.2, leadAt: secondMark + MARK_AFTER },
          { key: String(secondBeat), beat: secondBeat, opens: secondBeat - 0.2, closes: secondBeat + 0.2, leadAt: firstBeat + 0.2 },
        );
      }
      this.clapBeats.sort((a, b) => a.beat - b.beat);
    }
    const words = this.phrases.flatMap(({ start, end, words }) => words.length ? [...words] : [[start, end]])
      .sort((a, b) => a[0] - b[0]);
    for (const [start, end] of words) {
      const last = this.vocals.at(-1);
      if (last && start <= last[1]) last[1] = Math.max(last[1], end);
      else this.vocals.push([start, end]);
    }
    this.total = new Set(lines.flatMap((line, row) => line.part === "translation" ? [] : [line.i ?? row])).size;
  }

  cues(seconds: number, rate: number): KaraokeCues {
    const nextIndex = this.phrases.findIndex((phrase) => phrase.start > seconds);
    const next = this.phrases[nextIndex];
    const started = nextIndex < 0 ? this.phrases.length : nextIndex;
    let previous = this.phrases[started - 1];
    let phrase: Phrase | undefined;
    // Pick the same most recently started audible row even if the rows overlap.
    if (previous?.end > seconds) phrase = previous;
    else {
      for (let i = started - 2; i >= 0; i--) {
        const earlier = this.phrases[i];
        if (earlier.end > seconds) { phrase = earlier; break; }
        if (earlier.end > previous.end) previous = earlier;
      }
    }
    const until = next ? (next.start - seconds) / rate : Infinity;
    const opening = started === 0 && next && (this.cumbia ? seconds >= CUMBIA_OPENING_MARKS[0] : until <= 1);
    const dots = !next || phrase ? 0 : started === 0 ? (opening ? 2 : 0)
      : next.start - previous.end > KARAOKE_LONG_GAP ? 3 : 0;
    const lit = dots === 2 ? (this.cumbia ? (seconds < CUMBIA_OPENING_MARKS[1] ? 1 : 2) : until > 0.5 ? 1 : 2)
      : dots === 3 && until <= GAP_COUNT_IN ? Math.max(1, Math.min(3, Math.ceil((GAP_COUNT_IN - until) / 0.4))) : 0;
    const openingAccent = dots !== 2 ? 0 : this.cumbia ? +(seconds - CUMBIA_OPENING_MARKS[lit - 1] < 0.15)
      : +(lit === 1 ? until > 0.85 : until > 0.35);
    const entry = this.clapEntry(seconds);
    const leadAt = entry ? entry.leadAt ?? entry.beat - GAP_COUNT_IN * rate : Infinity;
    const markAt = this.marks.find((beat) => seconds > beat - MARK_BEFORE && seconds < beat + MARK_AFTER);
    const mark = markAt === undefined ? 0 : 1 - Math.abs(seconds - markAt) / (seconds < markAt ? MARK_BEFORE : MARK_AFTER);
    const clap = seconds >= this.clapAt && seconds - this.clapAt <= 0.25 * rate ? "hit"
      : mark > 0 ? "call"
      : entry && seconds >= entry.opens - BEAT_EPSILON ? "now"
      : seconds >= leadAt ? "ready" : "rest";
    const clapLead = clap === "now" || clap === "hit" ? 1 : clap === "ready" && entry
      ? (seconds - leadAt) / (entry.opens - leadAt) : 0;
    let pickup = 0;
    if (started === 0 && next && seconds > 0.045) {
      // Stay on the recording's downbeats after a seek. Other songs use the first vocal as their visual cue.
      const beat = this.cumbia ? (seconds - 0.02) / CUMBIA_BEAT : (next.start - seconds) / 0.5;
      pickup = 0.22 + 0.66 * Math.cos(Math.PI * beat) ** 2;
    } else if (seconds >= CUMBIA_BREAK_START && seconds < this.instrumentalEnd) {
      const anchor = seconds < 23.53 ? CUMBIA_EXCHANGES[0][0] : CUMBIA_EXCHANGES[1][0];
      const beat = (seconds - anchor) / 0.64;
      pickup = 0.08 + 0.24 * Math.cos(Math.PI * beat) ** 2;
    }
    return { phrase, next, previous, clap, clapLead, mark, pickup, openingAccent, dots, lit };
  }

  private clapEntry(seconds: number) {
    return this.clapBeats.find(({ key, closes }) => !this.clapped.has(key) && seconds <= closes + BEAT_EPSILON);
  }

  clap(seconds: number, now = performance.now()) {
    const entry = this.clapEntry(seconds);
    if (!entry || seconds < entry.opens - BEAT_EPSILON) return false;
    this.clapped.add(entry.key);
    this.clapAt = seconds;
    this.clapSoundUntil = now + CLAP_SOUND_TTL_MS;
    return true;
  }

  /** Emit once, allowing for both languages' voiced words when their clocks overlap. */
  takeClapSound(seconds: number, rate: number, now = performance.now()) {
    if (now >= this.clapSoundUntil) { this.clapSoundUntil = -Infinity; return false; }
    if (seconds < this.clapAt) return false;
    const next = this.vocals.find(([, end]) => end + VOCAL_MARGIN > seconds);
    if (next && seconds + CLAP_TAIL * rate > next[0] - VOCAL_MARGIN) return false;
    this.clapSoundUntil = -Infinity;
    return true;
  }

  cancelClap() { this.clapAt = this.clapSoundUntil = -Infinity; }

  snapshot(): PracticeSnapshot {
    const remaining = Math.ceil(Math.max(0, this.left - 1e-9) * 10) / 10;
    const completed = this.completed.size;
    if (this.previous?.turn === this.turn && this.previous.remaining === remaining && this.previous.completed === completed
      && this.previous.revealed === this.revealed) return this.previous;
    return this.previous = { mode: this.mode, turn: this.turn, remaining, completed, total: this.total, revealed: this.revealed };
  }

  /** Return the next boundary at which the shared output must pause. */
  advance(from: number, to: number, rate = 1): number | null {
    if (!Number.isFinite(from) || !Number.isFinite(to) || to < from || this.turn) return null;
    const call = this.mode === "echo" ? this.calls[this.cursor] : undefined;
    const boundary = call && from <= call.end && to >= call.end ? call.end : null;
    const end = boundary ?? to;
    this.lines.forEach((line, row) => {
      if (line.part === "translation") return;
      if (from <= line.e && end >= line.e) this.reveal(row);
      const id = line.i ?? row;
      if (this.completed.has(id) || end < line.s || from >= line.e) return;
      const covered = this.coverage.get(id);
      if (from <= line.s + 0.001 || (covered !== undefined && from <= covered + 0.001)) {
        const through = Math.max(covered ?? line.s, Math.min(end, line.e));
        this.coverage.set(id, through);
        if (through >= line.e) this.completed.add(id);
      }
    });
    if (boundary !== null && call) {
      this.turn = call;
      this.left = echoGap(call, rate);
      this.cursor++;
    }
    return boundary;
  }

  elapse(seconds: number) {
    if (this.turn) this.left = Math.max(0, this.left - Math.max(0, seconds));
    return this.turn !== null && this.left <= 0;
  }

  continue() { this.turn = null; this.left = 0; }

  reveal(row: number) {
    if (this.mode !== "word" || this.revealed.includes(row) || !this.lines[row] || !wordGap(this.lines[row])) return;
    this.revealed = [...this.revealed, row];
  }

  /** A seek has no audible coverage and cannot complete the rows it jumps over. */
  seek(seconds: number) {
    this.continue();
    this.cancelClap();
    this.coverage.clear();
    this.revealed = [];
    const next = this.calls.findIndex((call) => call.end > seconds);
    this.cursor = next < 0 ? this.calls.length : next;
  }

  replayAt(seconds: number): EchoCall | undefined {
    if (this.turn) return this.turn;
    return this.calls.find((call) => seconds >= call.start && seconds <= call.end)
      ?? this.calls.findLast((call) => seconds >= call.start) ?? this.calls[0];
  }
}
