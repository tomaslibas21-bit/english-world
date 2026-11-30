import { splitUnits, variety, type Sentence, type Unit } from "../../convo/compose";
import { ambientVoice, VOICES_V2 } from "../../content/voices";
import type { ByCast, StreetGloss, StreetLine } from "./types";

export type Gender = "m" | "f";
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
export function resolveStreetLine(line: StreetLine, learner: Gender, speaker: Gender, spanish = variety()): Sentence {
  const region = spanish === "spain" && line.spain ? "spain"
    : spanish !== "default" && line.neutral ? "neutral" : undefined;
  const text = (region && line[region]) || line.en;
  const regional = region && line.regional?.[region];
  const en = streetText(text, learner, speaker);
  const gloss = text === line.en ? line.gloss : regional || undefined;
  return { units: alignedUnits(gloss, en, learner, speaker), en, say: en, nat: streetText(regional ? regional.nat : line.lt, learner, speaker) };
}

/** An authored interlinear row must contain every word of the selected recording. */
function alignedUnits(gloss: StreetGloss | undefined, target: string, learner: Gender, speaker: Gender): Unit[] {
  if (!gloss) return [];
  const en = splitUnits(gloss.en).map((unit) => streetText(unit, learner, speaker));
  const lt = splitUnits(gloss.lt).map((unit) => streetText(unit, learner, speaker));
  if (en.length !== lt.length || en.join(" ") !== target) return [];
  return en.map((unit, i) => ({ en: unit, lt: lt[i] }));
}

export function streetUnits(line: StreetLine, learner: Gender, speaker: Gender): Unit[] {
  return alignedUnits(line.gloss, streetText(line.en, learner, speaker), learner, speaker);
}

export function streetVoice(gender: Gender, voice?: string, v2 = VOICES_V2, hasRecording?: (id: string) => boolean) {
  const passerby = ambientVoice(gender, v2);
  if (!voice || !v2) return passerby;
  // Dedicated street voices share the passers-by's edition and accent prefix.
  const dedicated = passerby.replace(/amb_[fm]$/, voice);
  return hasRecording && !hasRecording(dedicated) && hasRecording(passerby) ? passerby : dedicated;
}

export function streetSpeechTexts(line: StreetLine, learner: Gender, speaker: Gender) {
  return [line.en, line.neutral, line.spain].flatMap((text) => text ? [streetText(text, learner, speaker)] : []);
}
