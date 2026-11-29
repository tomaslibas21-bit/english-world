import { splitUnits, type Sentence, type Unit } from "../../convo/compose";
import { ambientVoice, VOICES_V2 } from "../../content/voices";
import type { ByCast, StreetLine } from "./types";

export type Gender = "m" | "f";
export type StreetVariety = "mexico" | "neutral" | "spain";

export const STREET_GENDER = /\{(m|nm):([^{}|]*)\|(f|nf):([^{}|]*)\}/g;

export function streetText(text: string, learner: Gender, speaker: Gender) {
  return text.replace(STREET_GENDER, (match, a, male, b, female) => {
    if ((a === "m") !== (b === "f")) return match;
    return (a === "m" ? learner : speaker) === "m" ? male : female;
  });
}

export function byCast<T>(value: ByCast<T> | undefined, id: string): T | undefined {
  return value && typeof value === "object" && "byCast" in value ? value.byCast[id] : value;
}

/** The kit reads sentence.say for its existing clip lookup, and sentence.nat for the translation. */
export function resolveStreetLine(line: StreetLine, learner: Gender, speaker: Gender, variety?: StreetVariety): Sentence {
  const text = variety === "spain" ? line.spain ?? line.neutral ?? line.en : variety === "neutral" ? line.neutral ?? line.en : line.en;
  const en = streetText(text, learner, speaker);
  return { units: text === line.en ? streetUnits(line, learner, speaker) : [], en, say: en, nat: streetText(line.lt, learner, speaker) };
}

/** The line's interlinear row (the same units as a conversation line): `gloss.en` is `en` cut into units with " | ",
 *  `gloss.lt` the word-by-word gloss of each unit. Empty when the line has none or the two don't fit together. */
export function streetUnits(line: StreetLine, learner: Gender, speaker: Gender): Unit[] {
  if (!line.gloss) return [];
  const en = splitUnits(line.gloss.en).map((unit) => streetText(unit, learner, speaker));
  const lt = splitUnits(line.gloss.lt).map((unit) => streetText(unit, learner, speaker));
  if (en.length !== lt.length || en.join(" ") !== streetText(line.en, learner, speaker)) return [];
  return en.map((unit, i) => ({ en: unit, lt: lt[i] }));
}

export function streetVoice(gender: Gender, voice?: string, v2 = VOICES_V2) {
  return voice && v2 ? `g_${voice}` : ambientVoice(gender, v2);
}
