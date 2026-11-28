// Which line of a song shows at a moment, and how far the singing is in it. The clocks are the course's song
// player's (fluent-steps src/lib/songs/player-engine.ts, buildTimeline and the word sweep): a line comes in a little
// before its first word, stays until the next one, and leaves in a long break between lines and after the last one.
import type { SongLine } from "./songs";

/** A line comes in this long before it is sung (PRE), and no sooner than this after the line before (D). */
const PRE = 0.46, D = 0.62;
/** A word lights up this much before its start. */
const LEAD = 0.05;
/** A silence between lines longer than this is a break: the line leaves soon after its last word. */
export const KARAOKE_LONG_GAP = 5;
const GAP_OUT = 1.9;
/** The last line stays this long after its last word. */
const LAST_OUT = 2.1;

export interface Timeline {
  lines: SongLine[];
  /** when each line comes in, and when it goes */
  from: number[];
  to: number[];
}

/** A bilingual song's line is sung twice: first in the learner's language, then in the song's (`en` in the data).
 *  The first singing is part of the song, not a gloss, so it gets a row of its own before the line, as in the
 *  course's song player (player-engine.ts, englishPages): the words of `lt`, each lit at its own time. Where the
 *  data has no time for every word, the row shows for the singing's length with no word lit. */
export function withSungTranslations(lines: SongLine[]): SongLine[] {
  const rows: SongLine[] = [];
  for (const line of lines) {
    const en = line.en;
    const words = typeof line.lt === "string" ? line.lt.split(/\s+/).filter(Boolean) : [];
    if (en && Number.isFinite(en.s) && Number.isFinite(en.e) && en.s >= 0 && en.e > en.s && words.length) {
      const timed = Array.isArray(en.w) && en.w.length === words.length;
      rows.push({ s: en.s, e: en.e, src: line.lt, lt: "", u: words.map((w): [string, string, number] => [w, "", 1]), w: timed ? en.w! : [], wt: words, part: "translation", i: line.i, sec: line.sec });
    }
    rows.push(line);
  }
  return rows;
}

export function buildTimeline(lines: SongLine[]): Timeline {
  const n = lines.length, from = new Array<number>(n), to = new Array<number>(n);
  for (let i = 0; i < n; i++) from[i] = i === 0 ? lines[0].s - 1.05 : Math.max(lines[i].s - PRE, from[i - 1] + D);
  for (let i = 0; i < n; i++) {
    if (i === n - 1) to[i] = lines[i].e + LAST_OUT;
    else to[i] = lines[i + 1].s - lines[i].e > KARAOKE_LONG_GAP ? Math.min(lines[i].e + GAP_OUT, from[i + 1]) : from[i + 1];
  }
  return { lines, from, to };
}

/** The line on show at `t` seconds, or -1: before the first one, in a break, after the last. */
export function lineAt(tl: Timeline, t: number): number {
  const { from, to } = tl;
  let lo = 0, hi = from.length - 1, i = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (from[mid] <= t) { i = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return i >= 0 && t < to[i] ? i : -1;
}

/** How many of a line's words have begun at `t`. */
export function wordsBegun(line: SongLine, t: number): number {
  let n = 0;
  while (n < line.w.length && t >= line.w[n][0] - LEAD) n++;
  return n;
}

/** Where the singing is among a line's units at `t`: units before `now` are sung, `now` is being sung (-1 before the
 *  first word; the line's length once its last word has ended). A unit holds one or more words (its third field). */
export function unitAt(line: SongLine, t: number): number {
  const begun = wordsBegun(line, t);
  if (!begun) return -1;
  const last = line.w[line.w.length - 1];
  if (begun >= line.w.length && last && t >= last[1]) return line.u.length;
  let words = 0;
  for (let k = 0; k < line.u.length; k++) {
    words += Math.max(1, Number(line.u[k][2]) || 1);
    if (begun <= words) return k;
  }
  return line.u.length - 1;
}

/** "Lipkite! (šokite į vidų)" → "Lipkite!": the strip has room for the meaning, not for the literal one too. */
export function shortGloss(gloss: string): string {
  const whole = String(gloss || "").trim();
  return whole.replace(/\s*\([^)]*\)/g, "").replace(/\s{2,}/g, " ").trim() || whole;
}

/** The booth only bounces words when the entire row is aligned to its displayed text. */
export function karaokeWordTiming(line: SongLine): boolean {
  if (!line.w.length || line.w.length !== line.wt?.length || line.wt.join(" ").trim() !== line.src.trim()) return false;
  let previous = line.s;
  for (const pair of line.w) {
    if (!Array.isArray(pair) || !Number.isFinite(pair[0]) || !Number.isFinite(pair[1]) ||
      pair[0] < previous || pair[1] <= pair[0] || pair[0] < line.s - 0.05 || pair[1] > line.e + 0.05) return false;
    previous = pair[0];
  }
  return true;
}

/** A word's own end removes its underline, including a silence inside a line. */
export function karaokeWordAt(line: SongLine, seconds: number): number {
  if (!karaokeWordTiming(line)) return -1;
  return line.w.findIndex(([start, end]) => seconds >= start - LEAD && seconds < end);
}

/** A preview belongs to a visible line. A long instrumental break keeps the card clear. */
export function karaokeReading(timeline: Timeline, seconds: number) {
  const singing = timeline.lines.findLastIndex((line) => seconds >= line.s && seconds < line.e);
  const current = singing >= 0 ? singing : lineAt(timeline, seconds);
  return { current, next: current >= 0 && current + 1 < timeline.lines.length ? current + 1 : -1 };
}

/** Media order can differ from display order in a bilingual or overlapping call. */
export function karaokeLastRow(lines: readonly SongLine[]) {
  return lines.reduce((last, line, row) => last < 0 || line.e >= lines[last].e ? row : last, -1);
}
