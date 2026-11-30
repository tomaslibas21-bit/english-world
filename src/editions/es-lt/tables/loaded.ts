// The learner's tables the game has (phone loading, 16 Nov 2026): the town-wide one from the start, each conversation's
// when the conversation's file loads (content/situations/meta.gen.ts LOAD), and every table's texts by their English
// (value-text.gen.json, for convo/target.ts) with the first conversation. Tools and tests import
// content/situations/index.ts, which puts every table here at once (as before: all of them at start).
import SHARED_JSON from "./_shared.json";

export const SHARED = SHARED_JSON as unknown as LearnerTable;
/** The tables loaded so far, by conversation id ("_shared": the town-wide one). */
export const LOADED: Record<string, LearnerTable> = { _shared: SHARED };

/** The conversations the learner's table is already put in (once each: index.ts, content/situations/meta.gen.ts). */
export const learnerApplied = new WeakSet<object>();

/** Every Lithuanian text the tables have, by its English: the conversations' own first (in the tables' order), then
 *  the town-wide one. tools/gen-meta.ts writes it to value-text.gen.json. */
export function mergeValueText(tables: Record<string, LearnerTable>): Map<string, string> {
  const out = new Map<string, string>();
  for (const [id, t] of Object.entries(tables)) if (id !== "_shared") for (const [k, v] of Object.entries(t.text)) if (!out.has(k)) out.set(k, v);
  for (const [k, v] of Object.entries(tables._shared?.text ?? {})) if (!out.has(k)) out.set(k, v);
  return out;
}

let valueText: Map<string, string> | null = null;
let valueTextLoad: Promise<void> | null = null;
export const getValueText = () => valueText;
export function setValueText(m: Map<string, string>) { valueText = m; }
/** Loads value-text.gen.json (once). */
export function loadValueText(): Promise<void> {
  if (valueText) return Promise.resolve();
  return (valueTextLoad ??= import("./value-text.gen.json").then(
    (m) => { valueText ??= new Map(Object.entries(m.default as Record<string, string>)); },
    (err) => { valueTextLoad = null; throw err; },
  ));
}

// The learner-language text in Puerto Colibrí's content (docs/es/LEARNER-LT.md). The Spanish edition writes it in
// English (the field names are Maple Harbor's, where it is Lithuanian: SentSrc.lt is the word-by-word gloss, .nat the
// natural sentence, .flags the notes on units; an entity's lt/ltPl/ltF/ltPlF its forms, attrs.nat its natural phrase;
// HintGroup/Suggestion/MissionItem/Tip .lt, StepDef.label, HintItem.note, goal, intro, title.lt, topic.lt, a merge's
// split/minimal). learnerItems() lists it for the translators; applyLearner() puts a translation table in its place.

/** One piece of learner text. "sent": a sentence (Spanish `es`, `gloss` unit by unit, `nat`, notes on units);
 *  "entity": an entity's forms; "text": a label, goal, note or tip. */
export interface LearnerItem {
  kind: "sent" | "entity" | "text";
  /** sent: the Spanish units; entity: the Spanish singular units. */
  es?: string;
  esPl?: string;
  gloss?: string;
  nat?: string;
  flags?: Record<string, string>;
  /** entity: "type/id" */
  key?: string;
  fields?: Record<string, string>;
  /** text */
  en?: string;
  where?: string;
}

/** The translation of a sentence. */
export interface SentLt { gloss: string; nat: string; flags?: Record<string, string> }
/** The translation of an entity: Lithuanian case forms per unit ("latė/latės/latei/latę/late/latėje"), gender. */
export interface EntityLt { lt: string; ltPl?: string; ltF?: string; ltPlF?: string; g: "m" | "f"; gF?: "m" | "f"; nat?: string; natPl?: string; natF?: string; natPlF?: string; plOnly?: boolean; neutralLt?: string; neutralLtPl?: string; spainLt?: string; spainLtPl?: string; note?: string }
/** A conversation's table (src/editions/es-lt/tables/<sit>.json). */
export interface LearnerTable { sent: Record<string, SentLt>; entity: Record<string, EntityLt>; text: Record<string, string> }

export const sentKey = (es: string, gloss: string, nat: string) => `${es}␟${gloss}␟${nat}`;

const TEXT_KEYS = new Set(["lt", "note", "noteSpain", "label", "goal", "intro", "split", "minimal", "role", "scene"]);
const SKIP = new Set(["regional", "intents", "tests", "sims", "grammar", "domains", "entities", "handlers", "patterns", "examples", "expects", "attrs", "neutral", "spain"]);
const isSent = (o: any) => o && typeof o === "object" && typeof o.en === "string" && typeof o.lt === "string" && typeof o.nat === "string";

type Visit = { sent(o: any, where: string): void; text(o: any, key: string, where: string): void };

function walk(o: any, where: string, v: Visit, seen: WeakSet<object>) {
  if (!o || typeof o !== "object" || seen.has(o)) return;
  seen.add(o);
  if (Array.isArray(o)) { o.forEach((x, i) => walk(x, `${where}[${i}]`, v, seen)); return; }
  if (isSent(o)) {
    v.sent(o, where);
    for (const tw of ["neutral", "spain"]) if (isSent(o[tw])) v.sent(o[tw], where + "." + tw);
    return;
  }
  for (const [k, x] of Object.entries(o)) {
    if (SKIP.has(k)) continue;
    const at = where ? where + "." + k : k;
    if (typeof x === "string") {
      if (where.startsWith("merges.") && o.developerOnly === true && (k === "split" || k === "minimal")) continue;
      if (TEXT_KEYS.has(k) && /[A-Za-z]/.test(x)) v.text(o, k, at);
      continue;
    }
    if (k === "scene" && x && typeof x === "object" && "byCast" in x && x.byCast) {
      for (const [id, scene] of Object.entries(x.byCast)) {
        if (typeof scene === "string" && /[A-Za-z]/.test(scene)) v.text(x.byCast, id, `${at}.byCast.${id}`);
      }
      continue;
    }
    walk(x, at, v, seen);
  }
}

const ENTITY_FIELDS = ["lt", "ltPl", "ltF", "ltPlF"] as const;
/** Learner text in an entity's attrs: its natural name, and the gloss of the neutral / Spain noun where that noun has
 *  other units than the Mexican one ("cuenta | corriente" for "cuenta | de | débito"), and its note (`note`: what a
 *  word the gloss can only repeat is, "cenote: a natural pool…"). */
const ATTR_FIELDS = ["nat", "natPl", "natF", "natPlF", "neutralLt", "neutralLtPl", "spainLt", "spainLtPl", "note"] as const;

/** Every piece of learner text in a conversation (or any content object), deduplicated. */
export function learnerItems(def: any): LearnerItem[] {
  const out: LearnerItem[] = [];
  const sents = new Set<string>(), texts = new Set<string>();
  for (const [type, list] of Object.entries<any[]>(def.entities ?? {})) for (const e of list) {
    const fields: Record<string, string> = {};
    for (const f of ENTITY_FIELDS) if (typeof e[f] === "string") fields[f] = e[f];
    for (const f of ATTR_FIELDS) if (typeof e.attrs?.[f] === "string") fields[f] = e.attrs[f];
    out.push({ kind: "entity", key: `${type}/${e.id}`, es: e.en, ...(e.pl ? { esPl: e.pl } : {}), fields, ...(e.enF ? { where: `feminine Spanish: ${e.enF}` } : {}) });
  }
  walk(def, "", {
    sent(o, where) {
      const k = sentKey(o.en, o.lt, o.nat);
      if (sents.has(k)) return;
      sents.add(k);
      out.push({ kind: "sent", es: o.en, gloss: o.lt, nat: o.nat, ...(o.flags && Object.keys(o.flags).length ? { flags: { ...o.flags } } : {}), where });
    },
    text(o, key, where) {
      const s = o[key];
      if (texts.has(s)) return;
      texts.add(s);
      out.push({ kind: "text", en: s, where, ...(key === "lt" && typeof o.en === "string" ? { es: o.en } : {}) });
    },
  }, new WeakSet());
  return out;
}

/** Puts a conversation's (or shared content's) Lithuanian in place of its English, in place. Returns what it found no
 *  translation for (the checker's list). */
export function applyLearner(def: any, table: LearnerTable): string[] {
  const missing: string[] = [];
  for (const [type, list] of Object.entries<any[]>(def.entities ?? {})) for (const e of list) {
    const t = table.entity[`${type}/${e.id}`];
    if (!t) { missing.push(`entity ${type}/${e.id}`); continue; }
    for (const f of ENTITY_FIELDS) if (t[f] !== undefined) e[f] = t[f]; else if (f !== "lt") delete e[f];
    // the Lithuanian gender has its own field: `g` / `gF` are the Spanish ones (un/una, the agreement)
    e.ltG = t.g;
    // a noun Lithuanian has only in the plural (marškiniai, kelnės, kopėčios): its plural forms, plural agreement
    if (t.plOnly) e.ltPlOnly = true;
    if (t.gF) e.ltGF = t.gF;
    e.attrs = { ...(e.attrs ?? {}) };
    for (const f of ATTR_FIELDS) if (t[f] !== undefined) e.attrs[f] = t[f]; else if (f === "nat" || f === "natPl" || f === "note") delete e.attrs[f];
  }
  walk(def, "", {
    sent(o) {
      const t = table.sent[sentKey(o.en, o.lt, o.nat)];
      if (!t) { missing.push(`sent ${o.en}`); return; }
      o.lt = t.gloss;
      o.nat = t.nat;
      if (o.flags) o.flags = t.flags ?? {};
    },
    text(o, key, where) {
      // A checklist can use a different grammatical form from a hint with the same English wording.
      const t = (where.startsWith("mission[") ? table.text[`mission␟${o[key]}`] : undefined) ?? table.text[o[key]];
      if (t === undefined) { missing.push(`text ${o[key]}`); return; }
      o[key] = t;
    },
  }, new WeakSet());
  return missing;
}

/** A runtime string (a suggestion built in a handler) in the learner's language: the table's, or as it is. */
export function learnerText(tables: LearnerTable[], s: string): string {
  for (const t of tables) if (t.text[s] !== undefined) return t.text[s];
  return s;
}
