import { GLOBAL } from "../content/global";
import type { SentSrc, SituationDef } from "../content/types";
import { compose, type Sentence } from "../convo/compose";
import { normalizeLearnerName } from "./learnerName";

const markers = { name: "ZzxFirstName", surname: "ZzxLastName" };
const marker = /ZzxFirstName|ZzxLastName/g;
const hasName = (s: SentSrc) => /\{\$(?:name|surname)\}/.test(s.en + s.lt + s.nat + (s.say ?? ""));
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const namePattern = "([\\p{L}\\p{M}]+(?:['’ʼ\\p{Pd}\\s]+[\\p{L}\\p{M}]+)*)";
type Bindings = Map<string, string>;

/** Compose with markers so the saved text can identify its original name, even after a profile change. */
export function savedNameTemplates(sit: SituationDef, hintId?: string): Sentence[] {
  const hints = [...Object.values(sit.hints), ...Object.values(GLOBAL.hints)].flatMap((group) =>
    group.items.filter((item) => hintId === undefined || item.id === hintId).map((item) => ({
      source: item.s, X: group.examples?.[0] ?? (group.slot ? sit.entities?.[group.slot]?.[0]?.id : undefined),
    })));
  const lines = hintId === undefined
    ? [...Object.values(sit.lines), ...Object.values(GLOBAL.lines)].flat().map((source) => ({ source, X: undefined }))
    : [];
  const opts = { look: (id: string) => Object.values(sit.entities ?? {}).flat().find((entity) => entity.id === id) };
  const templates: Sentence[] = [];
  for (const { source, X } of [...hints, ...lines]) {
    if (!hasName(source)) continue;
    for (const formal of [true, false]) for (const addressee of ["m", "f"] as const) for (const speaker of ["m", "f"] as const) {
      try {
        templates.push(compose(source, { ...markers, X }, { ...opts, formal, addressee, speaker }));
      } catch { /* Unavailable bindings cannot identify a historic line. */ }
    }
  }
  return templates;
}

/** Match the entire authored frame and change only the text captured by its name slots. */
export function repairNameField(text: string, frame: string, bindings: Bindings, flags = "u"): string | undefined {
  const pieces = frame.split(marker);
  const keys = [...frame.matchAll(marker)].map((m) => m[0]);
  if (!keys.length) return text === frame ? text : undefined;
  const pattern = pieces.map(escape).join(namePattern);
  const parsed = new RegExp(`^${pattern}$`, flags + "d").exec(text);
  if (!parsed) return undefined;
  const names = parsed.slice(1);
  for (const [i, key] of keys.entries()) {
    const identity = names[i].normalize("NFC").toLowerCase().replace(/\s+/g, " ");
    const previous = bindings.get(key);
    if (previous && previous !== identity) return undefined;
    bindings.set(key, identity);
  }
  // Preserve even the casing of the surrounding words on a previously saved tapped unit.
  const spans = parsed.indices!.slice(1).reverse();
  for (let i = 0; i < spans.length; i++) {
    const [start, end] = spans[i]!;
    text = text.slice(0, start) + normalizeLearnerName(text.slice(start, end)) + text.slice(end);
  }
  return text;
}

export function repairSavedNamePair(en: string, lt: string, frame: { en: string; nat: string }, bindings: Bindings = new Map()) {
  const target = repairNameField(en, frame.en, bindings);
  const helper = repairNameField(lt, frame.nat, bindings);
  return target === undefined || helper === undefined || !bindings.size ? undefined : { en: target, lt: helper };
}

/** A name-only caption cannot distinguish a standalone name from a vocabulary card. */
export function hasNameContext(frame: string): boolean {
  return /\p{L}/u.test(frame.replace(marker, ""));
}
