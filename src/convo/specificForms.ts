import HOMOPHONES from "./homophones.json";
import FORMS from "../content/offered-hear-forms.json";
import { tokenizeInput } from "./normalize";
import { offeredWordsSoundAlike, sameNegation, type OfferedAnswer } from "./offeredAnswer";

export type OfferedForms = Record<string, Record<string, string[]>>;
/** Preserve numeric separators; punctuation between words does not affect recognition. */
export function specificKey(text: string) {
  return (text.toLowerCase().normalize("NFC").replace(/[’‘ʼ]/g, "'")
    .match(/\d+(?:[.,]\d+)*|[\p{L}]+(?:'[\p{L}]+)*/gu) ?? []).join(" ");
}

/** A recorded, scoped mishearing of an exact offered line. It never supplies a free value. */
export function specificOfferedAnswer(
  situation: string, heard: string, offered: readonly OfferedAnswer[], spanish = false, table: OfferedForms = FORMS,
): OfferedAnswer | undefined {
  const forms = Object.hasOwn(table, situation) ? table[situation] : undefined;
  if (!forms) return;
  const key = specificKey(heard);
  const targets = offered.filter((candidate) => candidate.repairable &&
    forms[specificKey(candidate.en)]?.includes?.(key) && sameNegation([heard, candidate.en]));
  if (targets.length !== 1) return;
  const target = targets[0];
  const readings = tokenizeInput(heard).variants;
  const literal = new Set(readings.map((words) => words.join(" ")));
  if (offered.some((other) => other.en !== target.en && [other.en, other.say].some((line) => tokenizeInput(line).variants.some((words) => literal.has(words.join(" ")))))) return;
  const phoneLike = (a: string, b: string) => a === b || offeredWordsSoundAlike(a, b, spanish) ||
    (!spanish && (HOMOPHONES as Record<string, string[]>)[b]?.includes?.(a));
  if (offered.some((other) => other.en !== target.en &&
    [other.en, other.say].some((line) => tokenizeInput(line).variants.some((model) => readings.some((words) => model.length === words.length && words.every((word, i) => phoneLike(word, model[i]))))))) return;
  return target;
}
