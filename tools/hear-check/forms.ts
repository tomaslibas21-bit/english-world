import type { SituationDef } from "../../src/content/types";
import FORMS from "./forms.json";

export interface AuditedForm {
  situation: string;
  intent?: string;
  offered?: string;
  pattern?: string;
  entity?: string;
  option?: string;
  form?: string;
  evidence: string;
}
export const auditedForms = FORMS as AuditedForm[];
const originals = new WeakMap<SituationDef, SituationDef>();

/** Reproduce the authored grammar before this hear-check's specific recognition forms. */
export function withoutAuditedForms(sit: SituationDef): SituationDef {
  const previous = originals.get(sit);
  if (previous) return previous;
  const own = auditedForms.filter((entry) => entry.situation === sit.id);
  const intents = Object.fromEntries(Object.entries(sit.intents ?? {}).map(([id, intent]) => [id, {
    ...intent, patterns: intent.patterns.filter((pattern) => !own.some((entry) => entry.pattern === pattern)),
  }]));
  const entities = Object.fromEntries(Object.entries(sit.entities ?? {}).map(([id, list]) => [id, list.map((entity) => ({
    ...entity, forms: entity.forms?.filter((form) => !own.some((entry) => entry.entity === entity.id && entry.form === form)),
  }))]));
  const result = { ...sit, intents, entities };
  originals.set(sit, result);
  return result;
}

export function withoutKitForms(situation: string, accept: Readonly<Record<string, readonly string[]>>) {
  return Object.fromEntries(Object.entries(accept).map(([id, phrases]) => [id, phrases.filter((phrase) =>
    !auditedForms.some((entry) => entry.situation === situation && entry.option === id && entry.form === phrase))]));
}
