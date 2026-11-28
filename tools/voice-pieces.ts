// The piece-by-piece check of voice clips (docs/VOICING-PLAN.md, "Repeats"): Gemini sometimes starts a line again
// ("Would you like your… would you like your receipt printed or emailed?") or says a piece of it twice, and a
// recognizer that hears the whole clip tends to smooth that away (Whisper wrote the receipt line once and scored it 1).
// So every clip is also cut at its inner pauses and each piece is recognized on its own (tools/voice-pieces.py,
// Parakeet), and the words heard are counted against the words of the line: a run of words heard more often than the
// line says it is a repeat. Shared by tools/voice-batch.ts (Maple Harbor) and tools/es-voices/voice-batch-es.ts
// (Puerto Colibrí); each passes its own way of writing a line as spoken (numbers as digits, fillers left out).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

/** What tools/voice-pieces.py heard in one clip. */
export interface Heard {
  key: string;
  sec: number;
  /** inner pauses, ms from the clip's start */
  pauses: [number, number][];
  /** the whole clip's transcript, and its words with their start times (s) */
  whole: string;
  words: [string, number][];
  /** each piece between two pauses: from, to (ms), transcript */
  pieces: [number, number, string][];
  /** which recognizer heard it; "none": only the pauses and the stripe */
  engine?: "parakeet" | "whisper" | "none";
  /** the clip's longest stretch that sounds like an earlier one: its length, its length counted by how much the
   *  sound changes in it ("moving" ms), how alike, and where both times start (ms) */
  stripe?: { ms: number; moving: number; sim: number; at: [number, number] };
}

export interface Verdict {
  /** words heard more often than the line says them, e.g. "would you like your" (whole, pieces or both) */
  again?: string;
  /** where `again` was heard: "whole", "pieces" or "both" */
  where?: "whole" | "pieces" | "both";
  /** the clip's sound comes twice (a stripe of SOUNDS_TWICE moving ms or more) though the line repeats no word */
  twice?: boolean;
  /** letters heard beyond the line's own, the larger of the two hearings */
  extra: number;
  /** the pieces' transcripts, joined with " | " */
  heard: string;
}

export type Spoken = (s: string) => string;

/** A line's words as a recognizer would write them: `spoken` makes numbers digits and drops fillers; apostrophes
 *  and accents don't count. */
export function wordsOf(s: string, spoken: Spoken): string[] {
  return spoken(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/['’]/g, "").split(/[^a-z0-9]+/).filter(Boolean);
}

/** A word of the line that the recognizer wrote as two ("Halfway?" as "Half way?", "Anytime." as "Any time.") is that
 *  one word: otherwise its half counts as one more "half" beside the line's own "eight and a half". */
export function asWritten(said: string[], heard: string[]): string[] {
  const have = new Set(said), pair = new Set(said.slice(1).map((w, i) => `${said[i]} ${w}`));
  const out: string[] = [];
  for (let i = 0; i < heard.length; i++) {
    const a = heard[i], b = heard[i + 1];
    if (b !== undefined && have.has(a + b) && !pair.has(`${a} ${b}`)) { out.push(a + b); i++; } else out.push(a);
  }
  return out;
}

/** A number said in pieces is one word: "98. 98" and "35, 47" are 9898 and 3547, as the line's own "ninety-eight
 *  ninety-eight" is. */
export function digitRuns(words: string[]): string[] {
  return words.reduce<string[]>((out, w) => { if (/^\d+$/.test(w) && out.length && /^\d+$/.test(out[out.length - 1])) out[out.length - 1] += w; else out.push(w); return out; }, []);
}

/** A number heard with a piece of it twice ("thirty-five thirty-five forty-seven" for 3547 is 353547): one of the
 *  line's numbers with a run of its digits repeated. Returns "3547 as 353547". */
export function numberAgain(said: string[], heard: string[]): string | undefined {
  const numbers = said.filter((w) => /^\d+$/.test(w)), have = new Set(said);
  for (const e of heard) {
    if (!/^\d+$/.test(e) || have.has(e)) continue;
    for (const d of numbers) {
      if (e.length <= d.length || e.length > 2 * d.length) continue;
      // two digits or more: one digit more is how a number is grouped ("one hundred | one forty-nine" is 100 149)
      for (let i = 2; i <= d.length; i++) for (let j = 0; j <= i - 2; j++) if (d.slice(0, i) + d.slice(j, i) + d.slice(i) === e) return `${d} as ${e}`;
    }
  }
  return undefined;
}

function counts(words: string[], n: number): Map<string, number> {
  const m = new Map<string, number>();
  for (let i = 0; i + n <= words.length; i++) { const g = words.slice(i, i + n).join(" "); m.set(g, (m.get(g) ?? 0) + 1); }
  return m;
}

/** The longest run of words (up to 5) heard more often than the line says it; one word counts only when it comes
 *  twice in a row ("up up and down"). Undefined when nothing is heard again. */
export function heardAgain(said: string[], heard: string[], also: string[] = []): string | undefined {
  // A repeat repeats the line: a recognizer writes a breath or a noise as a word of its own ("Yeah. | Yeah.", "Ha
  // ha" in a Spanish clip), and those are no part of the line said twice. And it is pure extra: without one of its
  // two times what was heard is that many words nearer the line. "¿Chile abanero? Mi ceviche no lleva chile
  // abanero." for a line that says "chile habanero" twice is no repeat, nor is "a la una… a la cinco" for "a la
  // una… a las cinco" or "de la tarde, de la andén" for "de la tarde, del andén". (One word twice in a row needs no
  // such proof, and can't always give it: where a piece went unheard the second "okay" stands in for a lost word.)
  const have = new Set(said), base = wordDistance(heard, said);
  const extra = (i: number, n: number) => wordDistance([...heard.slice(0, i), ...heard.slice(i + n)], said) === base - n;
  for (let n = Math.min(5, Math.floor(heard.length / 2)); n >= 2; n--) {
    const want = counts(said, n), too = counts(also, n), got = counts(heard, n);
    for (let i = 0; i + n <= heard.length; i++) {
      const run = heard.slice(i, i + n), g = run.join(" "), c = got.get(g)!;
      if (c > 1 && c > (want.get(g) ?? 0) && c > (too.get(g) ?? 0) && run.some((w) => have.has(w)) && extra(i, n)) return g;
    }
  }
  const twice = (ws: string[], w: string) => ws.filter((x, i) => x === w && ws[i + 1] === w).length;
  for (let i = 0; i + 1 < heard.length; i++) if (heard[i] === heard[i + 1] && have.has(heard[i]) && twice(heard, heard[i]) > Math.max(twice(said, heard[i]), twice(also, heard[i]))) return `${heard[i]} ${heard[i]}`;
  return undefined;
}

/** How many words must be added, dropped or changed to make one list of words the other. */
function wordDistance(a: string[], b: string[]): number {
  let row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

/** A line begun, broken off and begun again, where the first attempt's last word came out cut ("They're 34 na…
 *  They're 3499", "I'm look… I'm looking for a dress", "A big… a bagel as well"): a word comes again within five
 *  words, and the words from its first time up to its second are all extra: without them what was heard is as many
 *  words nearer the line. Returns "word … word". */
export function startedAgain(said: string[], heard: string[], also: string[] = []): string | undefined {
  const base = wordDistance(heard, said), count = (ws: string[], w: string) => ws.filter((x) => x === w).length;
  for (let p = 0; p < heard.length; p++)
    for (let q = p + 1; q <= Math.min(heard.length - 1, p + 5); q++)
      if (heard[p] === heard[q] && said.includes(heard[p]) && count(heard, heard[p]) > count(also, heard[p]) && base - wordDistance([...heard.slice(0, p), ...heard.slice(q)], said) === q - p) return `${heard[p]} … ${heard[q]}`;
  return undefined;
}

/** How many of the line's words are missing from what was heard (in order; a number said in pieces counts as one:
 *  "35, 47" is 3547). A cut must not raise this: "I can come down to eight. It hurts" has lost "thousand", though
 *  letter by letter it is still 0.9 like its line. */
export function wordsLost(said: string, heard: string, spoken: Spoken): number {
  const a = digitRuns(wordsOf(said, spoken)), b = digitRuns(wordsOf(heard, spoken));
  let row = new Array<number>(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    const next = [0];
    for (let j = 1; j <= b.length; j++) next[j] = a[i - 1] === b[j - 1] ? row[j - 1] + 1 : Math.max(row[j], next[j - 1]);
    row = next;
  }
  return a.length - row[b.length];
}

/** wordsLost on the line as spoken (numbers as digits) plus on its plain words: "Six. Oh." must not pass for "60". */
export const lostEitherWay = (said: string, heard: string, spoken: Spoken) => wordsLost(said, heard, spoken) + wordsLost(said, heard, (x) => x.toLowerCase());

/** One of the line's words heard once more than the line says it, anywhere ("Good, thank you. Good.", "No, nothing.
 *  No."): a word of three letters or more, or the last word heard, that is pure extra: without it what was heard is
 *  one word nearer the line. */
export function wordAgain(said: string[], heard: string[], also: string[] = []): string | undefined {
  const base = wordDistance(heard, said), count = (ws: string[], w: string) => ws.filter((x) => x === w).length;
  for (let i = 0; i < heard.length; i++) {
    const w = heard[i];
    if ((w.length >= 3 || i === heard.length - 1) && count(heard, w) > Math.max(count(said, w), count(also, w)) && count(said, w) > 0 && wordDistance([...heard.slice(0, i), ...heard.slice(i + 1)], said) === base - 1) return `${w} (once more)`;
  }
  return undefined;
}

/** A word begun and begun again ("reg- regular", "Fry, fries please"): a heard word of two letters or more that the
 *  line doesn't have, right before a word of the line that begins the same way (two letters), and pure extra. */
export function falseStart(said: string[], heard: string[]): string | undefined {
  const have = new Set(said), base = wordDistance(heard, said);
  for (let i = 0; i + 1 < heard.length; i++) {
    const a = heard[i], b = heard[i + 1];
    if (a.length >= 2 && b.length >= a.length && a !== b && b.slice(0, 2) === a.slice(0, 2) && !have.has(a) && have.has(b)
      && wordDistance([...heard.slice(0, i), ...heard.slice(i + 1)], said) === base - 1) return `${a}- ${b}`;
  }
  return undefined;
}

/** Words with every run said twice in a row left once ("okay okay that comes to" → "okay that comes to"). Whisper
 *  writes a short piece's words two or three times now and then; with `onceInARow` a repeat counts only when it
 *  reaches across two pieces, and the line's own words are folded the same way. */
export function onceInARow(words: string[]): string[] {
  const w = [...words];
  for (let changed = true; changed;) {
    changed = false;
    for (let n = Math.min(6, Math.floor(w.length / 2)); n >= 1 && !changed; n--)
      for (let i = 0; i + 2 * n <= w.length; i++) if (w.slice(i, i + n).join(" ") === w.slice(i + n, i + 2 * n).join(" ")) { w.splice(i, n); changed = true; break; }
  }
  return w;
}

/** A pause shorter than this may be a stop's closure inside a word ("si-x", "bi-g"). */
export const SPLIT_PAUSE = 180;
/** The pieces' transcripts, with a word that a stop's closure split in two heard once: when two pieces are parted by
 *  less than SPLIT_PAUSE ms and the first ends with the word the second begins with ("That'll be ninety six. | Six
 *  twenty five."), the second loses it; when the first ends with only the beginning of that word ("Muy bien, en |
 *  Entonces…"), the first loses it. A word said twice has a real pause between its two times, or is heard twice in
 *  the whole clip too. */
export function unsplit(h: Heard): string[] {
  const plain = (w: string) => w.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
  const texts = h.pieces.map((p) => p[2]);
  for (let i = 0; i + 1 < texts.length; i++) {
    const at = h.pieces[i + 1][0], pause = h.pauses.find(([a, b]) => a <= at && at <= b);
    if (pause && pause[1] - pause[0] >= SPLIT_PAUSE) continue;
    const first = texts[i].trim().split(/\s+/), rest = texts[i + 1].trim().split(/\s+/);
    const a = plain(first[first.length - 1] ?? ""), b = plain(rest[0] ?? "");
    if (!a || !b) continue;
    if (a === b) texts[i + 1] = rest.slice(1).join(" ");
    // "Muy bien, en | Entonces quinientos pesos.": the piece before the closure holds only the word's beginning
    else if (a.length >= 2 && b.length > a.length && b.slice(0, 2) === a.slice(0, 2)) texts[i] = first.slice(0, -1).join(" ");
  }
  return texts;
}

/** The same closures, on the pieces' words: a piece cut at a stop's closure is cut inside a word, and the recognizer
 *  finishes each side as it can. Two more things it writes there are no repeat. A number's end, heard again as a
 *  number of its own: "Todo junto son 170. | 70 pesos." is "ciento seten | ta pesos". And an ending of its own
 *  making: "Usted dijo que no. | que era una mochila negra." is "Usted dijo qu | e era una mochila negra": the first
 *  piece then ends with the word the second begins with and goes on with words that are neither the line's nor the
 *  second piece's. A line begun again goes on the same way both times ("I'm look | I'm looking for a dress"), and
 *  stays. */
export function closures(h: Heard, pieces: string[][], said: string[]): string[][] {
  const out = pieces.map((p) => [...p]), have = new Set(said);
  for (let i = 0; i + 1 < out.length && i + 1 < h.pieces.length; i++) {
    const at = h.pieces[i + 1][0], pause = h.pauses.find(([a, b]) => a <= at && at <= b);
    if (pause && pause[1] - pause[0] >= SPLIT_PAUSE) continue;
    const first = out[i], rest = out[i + 1];
    if (!first.length || !rest.length) continue;
    const a = first[first.length - 1], b = rest[0];
    if (/^\d+$/.test(a) && /^\d+$/.test(b) && a.length > b.length && a.endsWith(b)) { rest.shift(); continue; }
    const p = first.lastIndexOf(b);
    if (p < 0 || p === first.length - 1 || first.length - p > 4) continue;
    const alike = (x: string, y: string | undefined) => y !== undefined && x.slice(0, 2) === y.slice(0, 2);
    if (!first.slice(p + 1).some((w, k) => have.has(w) || alike(w, rest[k + 1]))) out[i] = first.slice(0, p);
  }
  return out;
}

/** Sounds that are no words ("¡Ja!", "Mmm,", "Ah,", "Oh,"): a recognizer leaves them out or writes them as it likes
 *  ("Ha ha.", "Mm.", "Uh", "Yeah."). "Ha" is one where the edition's spoken form leaves it out (an English laugh; in
 *  Spanish "ha dicho" is a verb), and an "oh" that the spoken form makes a digit is a zero. */
export const INTERJECTION = /^(a+h+|a+y+|e+h+|o+h+|u+y+|u+h+|u+m+|h?m+|(ja)+|je+|ejem|huh|ugh|aw+|ooh|phew|psst|sh+)$/;
const LAUGH = /^(ha+h?|(ha)+)$/;
const plainWords = (s: string) => wordsOf(s, (x) => x.toLowerCase());
const isInterjection = (w: string, spoken: Spoken) => (INTERJECTION.test(w) && !/\d/.test(spoken(w))) || (LAUGH.test(w) && !spoken(w).trim());

/** Has a cut taken out an interjection of the line? "¡Ja! Ya ha aprendido." is heard as "Ha ha. | Ya ha aprendido.",
 *  and without the laugh it still says every word, is as like its line and has nothing heard again: only the place
 *  tells. Where the line opens with an interjection and a cut begins in the clip's first 400 ms, the clip must still
 *  begin with a sound that is no word of the line (a piece without words, or "Ah", "Uh", "Yeah."); the same at the
 *  end; and with an interjection inside the line some such sound, or an interjection written out, must be left
 *  anywhere. `after` is the pieces'
 *  transcripts of the cut clip. Returns the interjection that is gone. */
export function interjectionLost(said: string, cuts: [number, number][], msBefore: number, after: string[], spoken: Spoken): string | undefined {
  const line = plainWords(said);
  const is = (w: string) => isInterjection(w, spoken);
  if (!cuts.length || !line.some(is)) return undefined;
  const words = new Set(wordsOf(said, spoken).filter((w) => !is(w)));
  const pieces = after.map(plainWords);
  const sound = (w: string | undefined) => w === undefined || !words.has(w);
  const first = pieces[0] ?? [], last = pieces[pieces.length - 1] ?? [];
  if (is(line[0]) && cuts.some(([a]) => a < 400) && !sound(first[0])) return line[0];
  if (line.length > 1 && is(line[line.length - 1]) && cuts.some(([, b]) => b > msBefore - 400) && !sound(last[last.length - 1])) return line[line.length - 1];
  const inside = line.slice(1, -1).find(is);
  if (inside && !pieces.some((p) => p.every((w) => !words.has(w))) && !pieces.flat().some((w) => !words.has(w) && (INTERJECTION.test(w) || LAUGH.test(w)))) return inside;
  return undefined;
}

// ---------------------------------------------------------------- words the voice added
/** Interjections and fillers a voice adds to a line now and then (b31, 28 Nov 2026): „¡Órale! Bienvenido a La Ola.“
 *  for „¡Hola! Bienvenido a La Ola.“, "Oh, no problem." for "No problem!". Such a clip stays as like its line as ever
 *  (one short word in a long line keeps it above 0.85), and the spoken forms leave most of these words out on purpose
 *  (a recognizer writes a line's own "¡Ay!" as it likes), so they have a rule of their own (`addedWords`). Each word
 *  is written one way (`canon`: okay is ok, ooh is oh). `sounds`: the ones that are a sound rather than a word, which
 *  two recognizers may write differently ("¡Ay!" / "Ah"). */
export const ADDED_WORDS: Record<"en" | "es", { words: string[]; canon: Record<string, string>; sounds: string[] }> = {
  es: {
    words: ["ay", "ah", "oh", "uy", "eh", "uh", "um", "mmm", "ey", "ja", "uf", "bah", "aja", "ok", "va", "pues", "bueno", "oye", "oiga", "mira", "vale", "orale", "andale", "hijole", "este", "sale", "vaya", "guau", "ups", "epa", "ea", "brr"],
    canon: { ayy: "ay", ahh: "ah", ohh: "oh", huy: "uy", hey: "ey", jaja: "ja", jajaja: "ja", uff: "uf", mm: "mmm", hmm: "mmm", okey: "ok", okay: "ok" },
    sounds: ["ay", "ah", "oh", "uy", "eh", "uh", "um", "mmm", "ey", "ja", "uf", "bah", "aja", "ea"],
  },
  en: {
    words: ["oh", "ah", "uh", "um", "mm", "er", "erm", "huh", "hey", "ok", "well", "so", "wow", "whoa", "yeah", "yep", "yay", "oops", "oof", "aw", "gee", "ha", "ugh", "eh", "phew", "brr", "ouch", "alright"],
    canon: { okay: "ok", ooh: "oh", ohh: "oh", ahh: "ah", whew: "phew", mmm: "mm", hmm: "mm", hmmm: "mm", hm: "mm", haha: "ha", yup: "yep" },
    sounds: ["oh", "ah", "uh", "um", "mm", "er", "erm", "huh", "aw", "ha", "ugh", "eh", "phew"],
  },
};

/** A text's words for the added-word rule: lower case, no accents or apostrophes, "all right" as alright, each
 *  interjection written one way. */
export function addedWordsOf(s: string, lang: "en" | "es"): string[] {
  const { canon } = ADDED_WORDS[lang];
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['’]/g, "").replace(/\ball right\b/g, "alright")
    .split(/[^a-z0-9]+/).filter(Boolean).map((w) => canon[w] ?? w);
}

/** Two words a recognizer may write for the same sound: one begins the other ("a" / "ah", "buen" / "bueno", "sorry" /
 *  "so"), or they are a letter apart once a silent h, b/v, y/i, ll/y and z/s don't count ("hoy" / "uy", "mire" /
 *  "mira", "ya" / "ja", "hoy" / "oye"). */
export function soundAlike(a: string, b: string): boolean {
  const k = (w: string) => w.replace(/^h/, "").replace(/v/g, "b").replace(/y/g, "i").replace(/z/g, "s").replace(/ll/g, "i");
  const x = k(a), y = k(b);
  if (a.startsWith(b) || b.startsWith(a) || (x && y && (x.startsWith(y) || y.startsWith(x)))) return true;
  if (Math.abs(x.length - y.length) > 1) return false;
  const row = Array.from({ length: y.length + 1 }, (_, j) => j);
  for (let i = 1; i <= x.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= y.length; j++) { const t = row[j]; row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (x[i - 1] === y[j - 1] ? 0 : 1)); prev = t; }
  }
  return row[y.length] <= 1;
}

/** Number words (and the "y" / "and" inside a number): a recognizer often writes the number in digits instead. */
const NUMBER_WORDS: Record<"en" | "es", Set<string>> = {
  es: new Set("cero uno una un dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte veintiuno veintiun veintidos veintitres veinticuatro veinticinco veintiseis veintisiete veintiocho veintinueve treinta cuarenta cincuenta sesenta setenta ochenta noventa cien ciento doscientos doscientas trescientos trescientas cuatrocientos cuatrocientas quinientos quinientas seiscientos seiscientas setecientos setecientas ochocientos ochocientas novecientos novecientas mil millon millones y".split(" ")),
  en: new Set("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million and".split(" ")),
};

/** The English article said as a schwa, which a recognizer writes as a sound ("A green tea, please." heard "Uh, green
 *  tea, please."). */
const SCHWA = new Set(["uh", "ah", "eh", "er", "um"]);

/** The interjections and fillers one recognizer heard that the line doesn't say (`ADDED_WORDS`), each as often as it
 *  is heard beyond the line. Not counted: a word written for one of the line's own words that the hearing lacks and
 *  that sounds like it ("¿A cómo está…?" heard "Ah, ¿cómo está…?", "Buen intento" heard "Bueno, intento", "A green
 *  tea" heard "Uh, green tea"), and an
 *  interjection written for another of the line's ("¡Ah, Croacia!" heard "Oh, Croacia": recognizers write sounds as
 *  they like). A word put in place of one of the line's words that sounds nothing like it is counted ("¡Órale!" for
 *  "¡Hola!"). */
export function addedWords(said: string, heard: string, lang: "en" | "es"): string[] {
  const { words } = ADDED_WORDS[lang];
  const list = new Set(words);
  const count = (ws: string[]) => ws.reduce((m, w) => m.set(w, (m.get(w) ?? 0) + 1), new Map<string, number>());
  const s = count(addedWordsOf(said, lang)), h = count(addedWordsOf(heard, lang));
  // a number the recognizer wrote in digits leaves its words "missing" ("cincuenta y siete" as 57,500): then those
  // words explain no interjection ("¿57,500 pesos? ¡Uy! Yo pensaba…": the "y" of the number is no "uy")
  const inDigits = /\d/.test(heard);
  const numberWord = (w: string) => inDigits && (NUMBER_WORDS[lang].has(w) || /^\d+$/.test(w));
  const missing: string[] = [];
  for (const [w, n] of s) if (!numberWord(w)) for (let i = h.get(w) ?? 0; i < n; i++) missing.push(w);
  const added: string[] = [];
  for (const [w, n] of h) {
    if (!list.has(w)) continue;
    for (let i = s.get(w) ?? 0; i < n; i++) {
      const j = missing.findIndex((m) => soundAlike(m, w) || (lang === "en" && m === "a" && SCHWA.has(w)) || list.has(m) || INTERJECTION.test(m) || /^a{2,}$/.test(m) || LAUGH.test(m));
      if (j >= 0) missing.splice(j, 1); else added.push(w);
    }
  }
  return added;
}

/** An added word both recognizers heard: Whisper (`whisper`, the whole clip) and Parakeet (`parakeet`: its whole
 *  clip and/or its pieces). Either hearing alone is no proof (Whisper writes "Okay. Okay." for one "Okay", Parakeet
 *  writes a breath as "Yeah"). The same word, or a sound both wrote as some sound ("¡Ay!" / "Ah"), counts. Each of
 *  Parakeet's hearings is a whole one: its pieces joined, not a piece alone (a piece lacks most of the line's words, and
 *  those would pass for sound-alikes). Returns Whisper's words, or [] when the clip says its line. */
export function addedByBoth(said: string, whisper: string, parakeet: string[], lang: "en" | "es"): string[] {
  const sounds = new Set(ADDED_WORDS[lang].sounds);
  const w = addedWords(said, whisper, lang);
  if (!w.length) return [];
  const p = new Set(parakeet.flatMap((t) => addedWords(said, t, lang)));
  const both = w.filter((x) => p.has(x));
  if (both.length) return [...new Set(both)];
  const ws = w.filter((x) => sounds.has(x));
  return ws.length && [...p].some((x) => sounds.has(x)) ? [...new Set(ws)] : [];
}

/** A stripe this long (moving ms) is a phrase said twice: clean clips whose line repeats nothing stay under it but
 *  for 1 or 2 in 100 (measured on Maple Harbor's 39,325 clips, 15 Nov 2026). Spanish, with its open syllables, sounds
 *  more like itself: Puerto Colibrí's 141,331 clips reach 450 one time in 20, so its edition sets 560 (1 in 100). */
export const SOUNDS_TWICE = 450;

/** The line says something twice itself ("seven thousand … seven thousand", "thirty-five point five", "7788"): its
 *  sound may well come twice. Counted on the line as written, before its numbers become digits. */
export function repeatsItself(said: string): boolean {
  const seen = new Set<string>();
  for (const w of said.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['’]/g, "").split(/[^a-z0-9]+/).filter(Boolean)) {
    if (/^\d+$/.test(w)) { if (new Set(w).size < w.length) return true; }
    if (w.length >= 3 || /\d/.test(w)) { if (seen.has(w)) return true; seen.add(w); }
  }
  return false;
}

/** The verdict on one clip: is a piece of the line heard again, in the whole clip's transcript or in its pieces', or
 *  does its sound come twice? Whisper's hearing is folded (see onceInARow). */
export function judgePieces(said: string, h: Heard, spoken: Spoken, soundsTwice = SOUNDS_TWICE): Verdict {
  const fold = h.engine === "whisper";
  const f = (ws: string[]) => (fold ? onceInARow(ws) : ws);
  const want = digitRuns(f(wordsOf(said, spoken)));
  const whole = asWritten(want, digitRuns(f(wordsOf(h.whole, spoken))));
  // A laugh or a hum in a piece of its own is the line's interjection, not its "ha" said again ("¡Ja! Ya ha
  // aprendido." heard as "Ha ha. | Ya ha aprendido."), where the spoken form leaves the interjection out of the line
  // (an English "Oh," stays a word of its line, and "Oh. | Oh. | The total is…" is a repeat).
  const laughs = plainWords(said).some((w) => isInterjection(w, spoken) && !want.includes(w));
  const heardPieces = unsplit(h).map((text) => digitRuns(f(wordsOf(text, spoken)))).map((ws) => (laughs && ws.every((w) => INTERJECTION.test(w) || LAUGH.test(w)) ? [] : ws));
  const pieces = asWritten(want, digitRuns(closures(h, heardPieces, want).flat()));
  const rules = (ws: string[], also?: string[]) => heardAgain(want, ws, also) ?? startedAgain(want, ws, also) ?? wordAgain(want, ws, also) ?? numberAgain(want, ws) ?? falseStart(want, ws);
  // A number or a time of the line that the recognizer wrote in words ("Aquí tiene. | Ocho mil dosciententa y seis
  // pesos. | Y su comprobante.", "a las cinco y | Cuarto de la tarde.") brings the words of the number with it: its
  // "y" and "cuarto" are then no repeat of the line's other "y" and "cuarto". Where what was heard has a word that
  // only the line in words has, or lacks one of the line's numbers, a run is heard again only when it is heard more
  // often than the line in words has it.
  const inWords = f(wordsOf(said, (x) => x.toLowerCase())), digits = new Set(want), onlyInWords = new Set(inWords.filter((w) => !digits.has(w)));
  const numbers = want.filter((w) => /^\d+$/.test(w));
  const any = (ws: string[]) => rules(ws, ws.some((w) => onlyInWords.has(w)) || numbers.some((d) => !ws.includes(d)) ? inWords : undefined);
  const a = any(whole), b = any(pieces);
  const len = (ws: string[]) => ws.join("").length;
  const v: Verdict = { extra: Math.max(len(whole), len(pieces)) - len(want), heard: h.pieces.map((p) => p[2]).join(" | ") };
  if (h.engine !== "none" && (a || b)) { v.again = a ?? b; v.where = a && b ? "both" : a ? "whole" : "pieces"; }
  if ((h.stripe?.moving ?? 0) >= soundsTwice && !repeatsItself(said)) v.twice = true;
  return v;
}

// ---------------------------------------------------------------- hearing (Parakeet, tools/voice-pieces.py)
const HERE = import.meta.dirname;

/** Runs tools/voice-pieces.py over clips ({key, path}) and returns what it heard, by key. `cache`: a .jsonl file the
 *  script appends to and skips the keys of, so a long run can be stopped and started again. */
export async function hearPieces(jobs: { key: string; path: string }[], opts: { cache?: string; procs?: number; engine?: "parakeet" | "whisper" | "none"; lang?: "en" | "es"; log?: (s: string) => void } = {}): Promise<Map<string, Heard>> {
  if (!jobs.length) return new Map();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "voice-pieces-"));
  const jobsFile = path.join(tmp, "jobs.jsonl");
  const out = opts.cache ?? path.join(tmp, "heard.jsonl");
  fs.writeFileSync(jobsFile, jobs.map((j) => JSON.stringify(j)).join("\n") + "\n");
  await new Promise<void>((resolve, reject) => {
    const p = spawn("python3", [path.join(HERE, "voice-pieces.py"), jobsFile, out, `--engine=${opts.engine ?? "parakeet"}`, `--lang=${opts.lang ?? "en"}`, ...(opts.procs ? [`--procs=${opts.procs}`] : [])], { stdio: ["ignore", "pipe", "inherit"] });
    p.stdout.on("data", (d) => opts.log?.(String(d)));
    p.on("error", reject);
    p.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`tools/voice-pieces.py ended with ${code} (what it needs is at the top of that file)`))));
  });
  const heard = readHeard(out);
  if (!opts.cache) fs.rmSync(tmp, { recursive: true, force: true });
  const missing = jobs.filter((j) => !heard.has(j.key));
  if (missing.length) throw new Error(`${missing.length} clips were not heard piece by piece (${missing[0].key}…)`);
  return heard;
}

export function readHeard(file: string): Map<string, Heard> {
  const m = new Map<string, Heard>();
  if (fs.existsSync(file)) for (const row of fs.readFileSync(file, "utf8").split("\n")) if (row.trim()) { const h = JSON.parse(row) as Heard; m.set(h.key, h); }
  return m;
}

// ---------------------------------------------------------------- repeats in clips already made, and cutting them
/** How an edition writes and compares its lines: its language, the spoken form, and how alike a line and a
 *  transcript are (0…1). */
export interface Edition { lang: "en" | "es"; spoken: Spoken; alike: (said: string, heard: string) => number; soundsTwice?: number }
export interface Clip { key: string; path: string; said: string }
export interface Found extends Verdict { key: string; said: string; sec: number; whole: string; stripe?: Heard["stripe"]; alike: number; lost: number; lostInPieces: number }

/** Hears clips piece by piece and returns the ones where a piece of the line comes again (words heard again, or the
 *  sound twice). */
export async function findRepeats(clips: Clip[], ed: Edition, opts: Parameters<typeof hearPieces>[1] = {}): Promise<{ found: Found[]; all: Map<string, Found> }> {
  const heard = await hearPieces(clips, { lang: ed.lang, ...opts });
  const all = new Map<string, Found>();
  for (const c of clips) { const h = heard.get(c.key)!; all.set(c.key, { key: c.key, said: c.said, sec: h.sec, whole: h.whole, stripe: h.stripe, alike: +ed.alike(c.said, h.whole).toFixed(3), lost: lostEitherWay(c.said, h.whole, ed.spoken), lostInPieces: lostEitherWay(c.said, h.pieces.map((x) => x[2]).join(" "), ed.spoken), ...judgePieces(c.said, h, ed.spoken, ed.soundsTwice) }); }
  return { found: [...all.values()].filter((f) => f.again || f.twice), all };
}

export interface CutResult { key: string; ok: boolean; cuts: [number, number][]; secBefore: number; sec: number; heard: string; why?: string }

/** After a cut the clip must be as like its line as before it (less this much), and at least ALIKE_AFTER_CUT. */
export const ALIKE_AFTER_CUT = 0.9, ALIKE_LOST = 0.03;
/** … and not shorter than this share of the line's usual length (Clip.usual), when that is known. */
export const SHORT_AFTER_CUT = 0.75;

/** Cuts the restart out of each clip (tools/voice-cut.py: the first attempt and the pause after it go, the complete
 *  attempt stays) into `outDir`, and hears every result again: a cut is kept only when the clip then says its line
 *  once (nothing heard again, the sound not twice), is as like the line as it was before, has lost none of the
 *  words heard in it before (in the whole clip's transcript and in its pieces') nor an interjection of the line
 *  (interjectionLost), and isn't too short for it. A clip whose cut doesn't hold gets the next-best cut, three in all; then its file is removed: that line needs
 *  a new take. */
export async function cutRepeats(clips: (Clip & { usual?: number })[], ed: Edition, outDir: string, opts: { engine?: "parakeet" | "whisper"; kbps?: number; log?: (s: string) => void } = {}): Promise<CutResult[]> {
  if (!clips.length) return [];
  fs.mkdirSync(outDir, { recursive: true });
  const before = (await findRepeats(clips, ed, { engine: opts.engine, log: opts.log })).all;
  const results = new Map<string, CutResult>();
  let left = clips;
  for (let pick = 1; pick <= 3 && left.length; pick++) {
    const jobs = path.join(outDir, "cut-jobs.jsonl"), log = path.join(outDir, "cuts.jsonl");
    fs.writeFileSync(jobs, left.map((c) => JSON.stringify({ key: c.key, path: c.path })).join("\n") + "\n");
    fs.rmSync(log, { force: true });
    await new Promise<void>((resolve, reject) => {
      const proc = spawn("python3", [path.join(HERE, "voice-cut.py"), jobs, outDir, `--kbps=${opts.kbps ?? 64}`, `--pick=${pick}`], { stdio: ["ignore", "pipe", "inherit"] });
      proc.stdout.on("data", (d) => opts.log?.(String(d)));
      proc.on("error", reject);
      proc.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`tools/voice-cut.py ended with ${code}`))));
    });
    const rows = new Map(fs.readFileSync(log, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as { key: string; cuts: [number, number][]; sec_before: number; sec: number }).map((r) => [r.key, r]));
    const made = left.filter((c) => rows.get(c.key)?.cuts.length).map((c) => ({ ...c, path: path.join(outDir, c.key + ".mp3") }));
    const { all } = await findRepeats(made, ed, { engine: opts.engine, log: opts.log });
    const again: typeof clips = [];
    for (const c of left) {
      const r = rows.get(c.key), f = all.get(c.key), was = before.get(c.key)!;
      const why = !r?.cuts.length ? (pick === 1 ? "no two onsets that sound alike" : results.get(c.key)!.why)
        : f!.again ? `still heard again: ${f!.again}` : f!.twice ? "the sound still comes twice"
        : f!.alike < Math.max(ALIKE_AFTER_CUT, was.alike - ALIKE_LOST) ? `after the cut it says "${f!.whole}" (${f!.alike}, before ${was.alike})`
        : f!.lost > was.lost ? `the cut lost a word: "${f!.whole}"`
        : f!.lostInPieces > was.lostInPieces ? `the cut lost a word: "${f!.heard}"`
        : interjectionLost(c.said, r.cuts, r.sec_before * 1000, f!.heard.split(" | "), ed.spoken) ? `the cut took out the line's "${interjectionLost(c.said, r.cuts, r.sec_before * 1000, f!.heard.split(" | "), ed.spoken)}": "${f!.heard}"`
        : c.usual && r.sec < SHORT_AFTER_CUT * c.usual ? `after the cut it is ${r.sec} s, short for a line of about ${c.usual.toFixed(1)} s` : undefined;
      if (why && r?.cuts.length) fs.rmSync(path.join(outDir, c.key + ".mp3"), { force: true });
      results.set(c.key, { key: c.key, ok: !why, cuts: r?.cuts ?? [], secBefore: r?.sec_before ?? was.sec, sec: r?.sec ?? was.sec, heard: f?.heard ?? was.heard, ...(why ? { why } : {}) });
      if (why && r?.cuts.length) again.push(c);
    }
    left = again;
  }
  fs.rmSync(path.join(outDir, "cut-jobs.jsonl"), { force: true });
  fs.rmSync(path.join(outDir, "cuts.jsonl"), { force: true });
  return clips.map((c) => results.get(c.key)!);
}
