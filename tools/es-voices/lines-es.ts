// Every line Puerto Colibrí can speak, for its Gemini voices (tools/es-voices/voice-batch-es.ts, docs/es/VOICES.md).
// It is tools/enumerate.ts's list made for Spanish, which that file (shared with Maple Harbor and its fingerprint)
// leaves as it is:
//  • three voice sets: Mexican (es_…, the default), neutral Latin American (esn_…) and Spain (esp_…). The selected
//    variety picks the line's wording and the voice ids in src/editions/es/content/voices.ts;
//  • both learner genders: Spanish shows the learner's gender in what people say to them ("¿Está listo?" /
//    "¿Está lista?"), so every line is made for a male and a female learner;
//  • the example answers in the coach voice of the learner's own gender ({m:…|f:…} in a hint is the learner, who
//    hears es_coach_f or es_coach_m), with the register and the gender of the people in that conversation;
//  • street moments, saved street phrases and overheard chatter;
//  • speakers a conversation switches to (c.speaker("aduana") in s65b) and their global lines.
// What the conversations really say comes first (runs-es.ts: random runs, the sims, and probes where a conversation
// has more than one speaker), played once and made in both Spanishes; it shows each line's speakers, the item lists
// it is said with and how its items are bound (one or two: "los papadzules"). Then every line's text is made with
// what that showed:
//  • a line in the voice of everyone heard saying it (a line held by whoever has the floor was asked again where each
//    other person has it: Luis's side answers at the table); one nobody was heard saying, in the voice of whoever
//    says the lines around it, or of everyone in the conversation;
//  • an item line with the item lists it was heard with (all lists when it never was: reported), and each item bound
//    as the line binds the items of its kind: the quantity heard with them, else as most of the conversation's item
//    lines bind that kind, else two for an item that is always plural (attrs.plural / attrs.many, as the conversations
//    bind them: B(), taskVar(), tv(), bind()) and one for the rest;
//  • a value line with the values reach-es.ts lets through; a line with two items, or an item and a value, with the
//    bindings reach-es.ts BINDINGS reads in its code (else only as heard: warned about).
// Each line also records the conversations it is said in, for the setting's direction (casting-es.ts SCENES), and how
// the list found it (`why`: "heard", or the kind of line and what was not heard: who? list? qty?), for the checks.
// Run with the edition overlay: EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/es-voices/…
import { eveningHints, eveningLines } from "../../src/editions/es/content/situations/s84/words";
import { SITUATIONS } from "../../src/content/situations";
import { GLOBAL } from "../../src/content/global";
import { LOTERIA_SITUATION } from "../../src/editions/es/content/loteria";
import { BARISTA_CONVERSATION } from "../../src/content/barista";
import { isBaristaCoachLine } from "../../src/content/barista-lines";
import { NPCS, type NpcDef } from "../../src/content/npcs";
import { AMBIENT_LINES, STAFF_LINES, VENDOR_LINES } from "../../src/content/ambient";
import { RIDE_OWNERS, RIDE_SHOUTS } from "../../src/content/rides";
import { STREET_CHATTER, STREET_MOMENTS } from "../../src/content/street";
import { ambientVoice, coachVoice, coachVoices, npcVoice, rideVoice, shoutVoice } from "../../src/content/voices";
import { withoutAddressedNames } from "../../src/audio-key";
import { addressInformal, compose, placeholders, setVariety, type Sentence } from "../../src/convo/compose";
import { soundKey } from "../../src/convo/soundalike";
import { EDITION } from "../../src/edition";
import type { EntityDef, SituationDef } from "../../src/content/types";
import { hintBinding } from "../../src/convo/target";
import { byCast, resolveStreetLine, streetVoice, type Gender } from "../../src/game/street/lines";
import { poolCalls } from "../../src/game/pool/calls";
import type { StreetLine } from "../../src/game/street/types";
import { lookFor, observe, usesPartner, type Heard, type ObserveStats } from "./runs-es";
import { PHOTO_WALK_SITUATION } from "../../src/content/photo-walk-lines";
import { BILLIARDS_SITUATION, GROUP_KEYS, REPLY_KEYS } from "../../src/content/billiards-lines";
import { BINDINGS, LISTS, codeSpeakers, idOf, reachFilter, reachOf, unspoken } from "./reach-es";
import { sceneSit } from "./casting-es";
import { itemsFor, mentioned, referenced } from "../line-reach";
import type { Unreached } from "../enumerate";

/** The learner the tools play: lines that address them by name are voiced without the name (as the game does). */
const NAMES = [EDITION.simPlayer.name, EDITION.simPlayer.surname];
const NAMES_RE = new RegExp(`\\b(${NAMES.join("|")})\\b`);
const GENDERS = ["m", "f"] as const;
const VARIETIES = ["default", "neutral", "spain"] as const;
const billiardsLearnerLines = new Set<string>([...GROUP_KEYS, ...REPLY_KEYS]);
const modeCoachLine = (sit: string, lid: string) => unspoken(sit, lid) ||
  (sit === PHOTO_WALK_SITUATION && lid.startsWith("pw_a_")) ||
  (sit === BARISTA_CONVERSATION.situation && isBaristaCoachLine(lid)) ||
  (sit === BILLIARDS_SITUATION && billiardsLearnerLines.has(lid));

export interface EsUtt {
  voice: string; speed: number;
  /** What is said (the clip's text) and what the line shows (digits, "$85.50"). */
  say: string; shown: string;
  /** Where it was first found ("s72-cafe:greet[0]", "s72-cafe:sim", "global:…", "ambient"). */
  where: string;
  /** The conversations it is said in (none for global lines found outside one, and for passers-by). */
  sits: string[];
  /** In the neutral Latin American set (an esn_ voice). */
  neutral?: boolean;
  /** In Spain's set (an esp_ voice). */
  spain?: boolean;
  /** How the list found it: "heard" (a run, a sim or a probe said it), or the kind of line it was made from ("line",
   *  "item", "value", "pair", "hint", "soundcheck", "global", "ambient") and what of it nobody was heard saying:
   *  "who?" (the speaker), "list?" (the item list), "qty?" (one or two of this kind of item); "pl": an item bound in the
   *  plural; "+probe" / "+code": a speaker heard only in a probe, or only read in the code. */
  why?: string;
}
export interface LinesResult { utts: EsUtt[]; errors: string[]; warnings: string[]; stats: Record<string, ObserveStats>; unreached?: Unreached[]; unfilled?: string[] }

/** An item always said in the plural ("los papadzules", "los pantalones"): the conversations bind it with qty 2. */
const pluralItem = (e: EntityDef | undefined) => !!(e?.attrs?.plural || e?.attrs?.many);
/** What the runs showed about one line: who said it (and how they were heard: run, sim, probe), with which item lists,
 *  and how many of each kind of item ("<placeholder>|sg" / "|pl"). */
interface Said { by: Set<string>; how: Map<string, Set<string>>; lists: Map<string, Set<string>>; ids: Map<string, Set<string>>; qty: Map<string, Set<number>> }

/** `part` [k, n]: only every n-th conversation from the k-th (town-wide lines in part 0), for workers running side by
 *  side; their lists merge into the whole one (mergeUtts). */
/** `legacy`: the list as it was made before the 25 Nov 2026 cleanup (heard item lines with every item of their lists,
 *  lines no code names voiced too), for the comparison in tests/es/voice-list.test.ts. */
export function enumerateEs(opts: { fuzzRuns?: number; only?: string[]; part?: [number, number]; probes?: boolean; log?: (s: string) => void; legacy?: boolean } = {}): LinesResult {
  if (EDITION.id !== "es") throw new Error("the Spanish lines need the Spanish edition: EDITION=es npx tsx --import ./tools/edition-hook.mjs …");
  const out = new Map<string, EsUtt>();
  const errors: string[] = [], warnings: string[] = [];
  // the reachability check before voicing (18 Nov 2026): lines no run, sim or probe reached; item lines left unfilled
  const unreached: Unreached[] = [], unfilled: string[] = [];
  const stats: Record<string, ObserveStats> = {};
  const addUtterance = (voice: string, speed: number, say: string, shown: string, where: string, sit: string | undefined, why: string): EsUtt => {
    const k = `${voice}|${speed}|${say}`;
    let u = out.get(k);
    if (!u) out.set(k, (u = { voice, speed, say, shown, where, sits: [], ...(voice.startsWith("esn_") ? { neutral: true } : voice.startsWith("esp_") ? { spain: true } : {}), why }));
    else {
      u.why = betterWhy(u.why, why);
      if (where.startsWith("s84-date:evening:") && !u.where.startsWith("s84-date:evening:")) u.where = where;
    }
    if (sit && !u.sits.includes(sit)) u.sits.push(sit);
    return u;
  };
  const add = (voice: string, speed: number, s: Sentence, where: string, sit: string | undefined, why: string, example = false): EsUtt | undefined => {
    if (!s.say.trim()) return;
    if (/\s[.,!?]/.test(s.say)) return; // a value was missing ("Me llamo .")
    const alt = withoutAddressedNames(s.say, NAMES);
    const say = alt ?? s.say;
    // the learner's name is part of the line: the browser voice says it; but a hint example's name is the fixed example
    // learner's (src/convo/suggest.ts exampleVars, 17 Nov 2026), recorded like any other line
    if (!example && alt === null && NAMES_RE.test(say)) return;
    return addUtterance(voice, speed, say, s.en, where, sit, why);
  };
  if ((!opts.only?.length || opts.only.includes("street")) && (!opts.part || opts.part[0] === 0)) {
    // Insert street clips first so a shared coach or passer-by clip keeps its street provenance.
    for (const variety of VARIETIES) {
      setVariety(variety);
      addStreetUtterances((voice, { say, en }, where) => addUtterance(voice, 1, say, en, where, undefined, "street"));
    }
    setVariety("default");
  }
  if (opts.only?.length === 1 && opts.only[0] === "street") {
    return { utts: [...out.values()], errors, warnings, stats, unreached, unfilled };
  }
  const sits = SITUATIONS.filter((s, i) => (!opts.only?.length || opts.only.some((o) => s.id.startsWith(o))) && (!opts.part || i % opts.part[1] === opts.part[0]));
  const speakersSeen = new Set<string>();
  const sitsOf = new Map<string, Set<string>>(); // npc id → the conversations they speak in
  // npc id → the conversations where they can say the global lines (g_ack, g_repeat…: said by whoever holds the floor
  // when the learner speaks): they held it at a learner's turn, or were heard saying one, or were never heard at all.
  // p26's recorded message (harbor_bot) speaks only between Jorge's and Brenda's lines, never holds it: none for it.
  const globalIn = new Map<string, Set<string>>();
  const addTo = <T,>(m: Map<string, Set<T>>, k: string, v: T) => { let s = m.get(k); if (!s) m.set(k, (s = new Set())); s.add(v); };

  for (const sit of sits) {
    if (sit.id === "x09-alberca") {
      // PoolMode.showCall uses the kid's NPC voice, speed, and the literal call text. The edition hook swaps in the es
      // npcVoice (with its variety argument); tsc sees the base signature, hence the cast.
      for (const call of ["left", "right", "forward", "back", "no"] as const) {
        const { speaker, text } = poolCalls[call];
        const kid = NPCS[speaker];
        for (const variety of VARIETIES) {
          addUtterance((npcVoice as unknown as (n: typeof kid, v2: boolean, v: typeof variety) => string)(kid, true, variety), kid.speed ?? 1, text, text, `${sit.id}:pool:${call}`, sit.id, "mode");
        }
      }
    }
    const date = sit.id === "s84-date";
    const lineWhere = (id: string, rest: string) =>
      date && Object.hasOwn(eveningLines, id) ? `${sit.id}:evening:${id}${rest}` : `${sit.id}:${id}${rest}`;
    const look = lookFor(sit);
    const cast = [sit.npc, ...(sit.npcs || [])].filter((id) => NPCS[id]);
    const listOf = new Map<string, string>();
    for (const [ln, list] of Object.entries(sit.entities || {})) for (const e of list) listOf.set(e.id, ln);
    // 0. what the game says (runs-es.ts), made at once in both Spanishes: the same line, vars and learner
    const said = new Map<string, Said>();
    const saidOf = (lid: string) => { let s = said.get(lid); if (!s) said.set(lid, (s = { by: new Set(), how: new Map(), lists: new Map(), ids: new Map(), qty: new Map() })); return s; };
    // s84: the date is the learner's choice (Santiago or Camila), and the one chosen says every line
    const anyone = usesPartner(sit) ? cast.map((id) => NPCS[id]) : null;
    const heardBy = new Set<string>();
    const heard = (h: Heard) => {
      if (h.input !== null) addTo(globalIn, h.floor, sit.id);
      if (GLOBAL.lines[h.line.lineId] && !sit.lines[h.line.lineId]) addTo(globalIn, h.line.npc, sit.id);
      heardBy.add(h.line.npc);
      if (anyone?.some((n) => n.id === h.line.npc)) {
        for (const other of anyone) if (other.id !== h.line.npc) say(h, other);
      }
      say(h, NPCS[h.line.npc]);
    };
    const say = (h: Heard, n: NpcDef) => {
      const src = (sit.lines[h.line.lineId] ?? GLOBAL.lines[h.line.lineId])?.[h.line.variant];
      const where = date && Object.hasOwn(eveningLines, h.line.lineId) ? lineWhere(h.line.lineId, `[${h.line.variant}]`)
        : `${sit.id}:${h.how === "run" ? "fuzz" : h.how}`;
      const own = n.id === h.line.npc;
      // the sentence the conversation made, and (for the other date) the same line, vars and learner in their voice
      const opts = { look, addressee: h.gender, speaker: n.gender ?? "f", formal: !addressInformal(n) };
      // a part of the conversation with a setting of its own (casting-es.ts LINE_SCENES: x01-surf's surf commands)
      const at = sceneSit(sit.id, h.line.lineId);
      if (modeCoachLine(sit.id, h.line.lineId)) return;
      if (own) add(npcVoice(n), n.speed ?? 1, h.line.sentence, where, at, "heard");
      else if (src) { try { add(npcVoice(n), n.speed ?? 1, compose(src, h.line.vars, opts), where, at, "heard"); } catch { /* skip */ } }
      if (src) for (const v of ["neutral", "spain"] as const) {
        setVariety(v);
        try { add(npcVoice(n), n.speed ?? 1, compose(src, h.line.vars, { ...opts, formal: !addressInformal(n) }), where, at, "heard"); }
        catch { /* the twin doesn't take these vars */ }
        finally { setVariety("default"); }
      }
      if (!own) return;
      const s = saidOf(h.line.lineId);
      s.by.add(h.line.npc);
      addTo(s.how, h.line.npc, h.how);
      speakersSeen.add(h.line.npc);
      addTo(sitsOf, h.line.npc, sit.id);
      for (const [ph, v] of Object.entries(h.line.vars ?? {})) {
        const id = idOf(v);
        const ln = id ? listOf.get(id) : undefined;
        if (!ln) continue;
        addTo(s.lists, ph, ln);
        addTo(s.ids, ph, id!);
        const qty = typeof v === "object" && v ? Number((v as { qty?: number }).qty ?? 1) : 1;
        addTo(s.qty, `${ph}|${pluralItem(look(id!)) ? "pl" : "sg"}`, qty);
      }
    };
    const res = observe(sit, { fuzzRuns: opts.fuzzRuns ?? 120, probes: opts.probes, onLine: heard });
    errors.push(...res.errors);
    stats[sit.id] = res.stats;
    for (const id of cast) { speakersSeen.add(id); addTo(sitsOf, id, sit.id); if (!heardBy.has(id)) addTo(globalIn, id, sit.id); }
    const people = cast.map((id) => NPCS[id]);
    // a line nobody was heard saying belongs to whoever says the lines around it (the lines come grouped by speaker:
    // Agente Medina's customs lines after Itzel's), when both neighbours agree on one person; else to everyone here
    const ids = Object.keys(sit.lines);
    const single = (lid: string | undefined) => (lid && said.get(lid)?.by.size === 1 ? [...said.get(lid)!.by][0] : undefined);
    const near = (i: number, step: number) => { for (let j = i + step; j >= 0 && j < ids.length; j += step) if (said.has(ids[j])) return single(ids[j]); return undefined; };
    const code = codeSpeakers(sit);
    const guessed = new Map<string, string>();
    ids.forEach((lid, i) => { if (!said.has(lid)) { const a = near(i, -1), b = near(i, 1); if (a && a === b) guessed.set(lid, a); } });

    // how this conversation binds items of each kind in the lines heard (s32 binds its produce in the plural: "¿Cuántos
    // aguacates?"): the quantity most of its item lines use, for an item line never heard with that kind
    const kindQty = new Map<string, number>();
    for (const kind of ["sg", "pl"]) {
      const votes = new Map<number, number>();
      for (const sd of said.values()) for (const [k, qs] of sd.qty) if (k.endsWith(`|${kind}`)) for (const q of qs) votes.set(q, (votes.get(q) ?? 0) + 1);
      const best = [...votes].sort((a, b) => b[1] - a[1])[0];
      kindQty.set(kind, best ? best[0] : kind === "pl" ? 2 : 1);
    }
    // 1. every line variant, with what the runs showed: its speakers, item lists, quantities and values
    const plan: { lid: string; i: number; binds: { b: Record<string, unknown>; why: string }[]; speakers: NpcDef[]; who: string; tag: Map<string, string> }[] = [];
    for (const [lid, variants] of Object.entries(sit.lines)) {
      if (modeCoachLine(sit.id, lid)) continue;
      const s = said.get(lid);
      // a line no run, sim or probe said and no code names (as a string, or by a part it is put together from:
      // line-reach.ts mentioned) is never said (25 Nov 2026, as tools/enumerate.ts): reported below, not voiced
      if (!opts.legacy && !s && !code.get(lid)?.size && !mentioned(sit, lid)) continue;
      // everyone heard saying it, and everyone the code makes say it (reach-es.ts codeSpeakers); else a guess
      const known = new Set([...(s?.by ?? []), ...(code.get(lid) ?? [])]);
      const speakers = anyone ?? (known.size ? [...known].map((id) => NPCS[id]).filter(Boolean) : guessed.has(lid) ? [NPCS[guessed.get(lid)!]] : people);
      const who = known.size || anyone || people.length === 1 ? "" : "who?";
      // how each speaker came in, for the comparison with the old list: heard only in a probe, or only from the code
      const tag = new Map(speakers.map((n) => {
        const how = s?.how.get(n.id);
        return [n.id, how?.has("run") || how?.has("sim") ? "" : how?.has("probe") ? "+probe" : code.get(lid)?.has(n.id) ? "+code" : ""];
      }));
      const reach = reachFilter(sit, lid);
      const pairs = BINDINGS[`${sit.id}:${lid}`] as ((s: SituationDef) => Record<string, unknown>[]) | undefined;
      variants.forEach((src, i) => {
        const ph = placeholders(src);
        const binds: { b: Record<string, unknown>; why: string }[] = [];
        // a value with no list of its own: the fixed values its calls give (reach-es.ts reachOf), if they all do
        const fixed = reachOf(sit).get(lid);
        const domOf = (v: string): unknown[] | undefined => (sit.domains?.[v] ? sit.domains[v]() : fixed?.how === "fixed" ? fixed.values?.[v] : undefined);
        const valuesListed = ph.values.every((v) => domOf(v));
        // a BINDINGS entry that no longer binds every placeholder (the line changed since it was read) is not used
        const need = [...ph.entities, ...ph.values];
        const listed = pairs?.(sit) ?? [];
        const stale = pairs && !(listed.length && listed.every((b) => need.every((n) => n in b)));
        if (stale) warnings.push(`${sit.id}:${lid}: reach-es.ts BINDINGS doesn't bind ${need.filter((n) => !listed.length || listed.some((b) => !(n in b))).join(", ")} (the line changed?): made without it`);
        if (pairs && !stale) {
          for (const b of listed) binds.push({ b, why: "pair" });
        } else if (!ph.entities.length && !ph.values.length) binds.push({ b: {}, why: "line" });
        else if (!ph.entities.length && valuesListed) {
          // only the values the line can really be said with (reach-es.ts: fixed values from its calls, rules)
          let combos: Record<string, unknown>[] = [{}];
          for (const v of ph.values) {
            const dom = domOf(v)!;
            const next: Record<string, unknown>[] = [];
            for (const c of combos) for (const d of dom) next.push({ ...c, [v]: d });
            combos = reach ? next : next.slice(0, 800);
          }
          // a rule that keeps none of the values reads the line as it was (its values renamed?): every value stays
          const kept = reach ? combos.filter(reach) : combos;
          if (reach && combos.length && !kept.length) warnings.push(`${sit.id}:${lid}: reach-es.ts keeps none of its values (the line changed?): every value kept`);
          for (const b of (kept.length ? kept : combos).slice(0, 800)) binds.push({ b, why: "value" });
        } else if (ph.entities.length === 1 && !ph.values.length) {
          // the item lists it was heard with (else every list), each item bound as the line binds items of its kind
          const P = ph.entities[0];
          const read = LISTS[`${sit.id}:${lid}`];
          const lists = read ? new Set([...read, ...(s?.lists.get(P) ?? [])]) : s?.lists.get(P);
          // a line nothing heard (18 Nov 2026): the items its code says it with (../line-reach.ts), instead of every
          // item of every list; read nowhere, every list as before, and reported (its item comes from the state:
          // c.s.win2, retDay(c)…; "g_soundcheck" says whatever item the learner named)
          // 25 Nov 2026 (as tools/enumerate.ts for Maple Harbor): a heard line keeps the items of the lists it was heard
          // with, narrowed to the items its own code says it with when that reading explains every item it was heard
          // with (s87's ask_years_field2: customer_service only, not every field); the reading only narrows
          const own = opts.legacy ? (lists || lid === "g_soundcheck" ? undefined : itemsFor(sit, lid, P))
            : lid === "g_soundcheck" || (read && !s?.lists.get(P)) ? undefined : itemsFor(sit, lid, P);
          const ownIds = own ? new Set(own.map((e) => e.id)) : null;
          const heardIds = s?.ids.get(P) ?? new Set<string>();
          const narrow = !opts.legacy && !!ownIds && !read && [...heardIds].every((id) => ownIds.has(id));
          const allowed = (e: EntityDef, ln: string) => (lists ? lists.has(ln) && (!narrow || ownIds!.has(e.id) || heardIds.has(e.id))
            : ownIds ? ownIds.has(e.id) : true);
          if (!ownIds && !lists && lid !== "g_soundcheck") unfilled.push(`${sit.id}:${lid}`);
          // a line and its "_pl" twin heard with the two kinds apart (one for the always-plural items, the other for
          // the rest: s74's sayN, s73's veg_no) keep them apart
          const kinds = (l: string) => new Set(["sg", "pl"].filter((k) => said.get(l)?.qty.has(`${P}|${k}`)));
          const mine = kinds(lid), theirs = kinds(lid.endsWith("_pl") ? lid.slice(0, -3) : `${lid}_pl`);
          const apart = mine.size > 0 && theirs.size > 0 && [...mine].every((k) => !theirs.has(k));
          for (const [ln, list] of Object.entries(sit.entities || {})) {
            for (const e of list) {
              if (!allowed(e, ln)) continue;
              const kind = pluralItem(e) ? "pl" : "sg";
              if (apart && !mine.has(kind)) continue;
              const qs = s?.qty.get(`${P}|${kind}`);
              const flags = [...(lists ? [] : ["list?"]), ...(qs ? [] : ["qty?"])];
              for (const q of qs ?? [kindQty.get(kind)!]) {
                const b = { [P]: q === 1 ? e.id : { id: e.id, qty: q } };
                if (!reach || reach(b)) binds.push({ b, why: ["item", ...(q > 1 ? ["pl"] : []), ...flags].join(" ") });
              }
            }
          }
        } else if (i === 0 || !variants.slice(0, i).some((v) => sameShape(v, src))) {
          warnings.push(`${sit.id}:${lid}: ${ph.entities.length > 1 ? `${ph.entities.length} items` : ph.entities.length ? "an item and a value" : "a value with no list"} (${[...ph.entities, ...ph.values.map((v) => "$" + v)].join(", ")}): voiced only as heard (${s ? "heard" : "never heard"}); a reach-es.ts BINDINGS entry would list every binding`);
        }
        plan.push({ lid, i, binds, speakers, who, tag });
      });
    }
    for (const lid of Object.keys(sit.lines)) if (!said.has(lid) && !modeCoachLine(sit.id, lid)) unreached.push({ sit: sit.id, line: lid, named: opts.legacy ? referenced(sit, lid) : mentioned(sit, lid) });
    for (const variety of VARIETIES) {
      setVariety(variety); // the text (neutral or Spain twins) and the voice ids (es_ / esn_ / esp_) of this Spanish
      for (const { lid, i, binds, speakers, who, tag } of plan) {
        const src = sit.lines[lid][i];
        for (const { b, why } of binds) for (const n of speakers) for (const g of GENDERS) {
          try { add(npcVoice(n), n.speed ?? 1, compose(src, b, { look, addressee: g, speaker: n.gender, formal: !addressInformal(n) }), lineWhere(lid, `[${i}]`), sceneSit(sit.id, lid), [why, who, tag.get(n.id)].filter(Boolean).join(" ")); }
          catch { /* this entity doesn't fit this line */ }
        }
      }
      // 2. the example answers: the coach of the learner's gender, the register and gender of whom they speak to
      const registers = [...new Set(people.map((n) => !addressInformal(n)))];
      const npcGenders = [...new Set(people.map((n) => n.gender))];
      for (const [gid, g] of Object.entries(sit.hints)) {
        const hintWhere = date && Object.hasOwn(eveningHints, gid) ? `${sit.id}:evening:hint` : `${sit.id}:hint`;
        const ents = g.slot ? sit.entities?.[g.slot] ?? [] : [];
        // the group's own list first, as the game's hints look an item up (suggest.ts groupLookup: s84's „café“)
        const own = g.slot ? sit.entities?.[g.slot] : undefined;
        const glook: typeof look = own ? (id) => own.find((e) => e.id === id) ?? look(id) : look;
        for (const it of g.items) {
          const pool = ents.filter((e) => !it.only || it.only(e));
          // as the game binds the item in a hint (target.ts hintBinding: an always-plural item with two)
          const binds = pool.length ? pool.map((e) => ({ X: hintBinding(e, e.id) })) : [{}];
          for (const b of binds) for (const formal of registers) for (const learner of GENDERS) for (const sp of npcGenders) {
            try { add(coachVoice(learner), 1, compose(it.s, { ...b, name: NAMES[0], surname: NAMES[1], letters: NAMES[1] }, { look: glook, addressee: learner, speaker: sp, formal }), `${hintWhere}:${gid}.${it.id}`, sit.id, "hint", true); } catch { /* skip */ }
          }
        }
      }
      // 2b. The kit uses coach voices for examples, including lotería card names read back by the learner and the pool calls.
      for (const [lid, variants] of Object.entries(sit.lines)) {
        const billiardsCall = sit.id === BILLIARDS_SITUATION && /^(bl_b\d+|bl_p_[a-z]+)$/.test(lid);
        if (!modeCoachLine(sit.id, lid) && !(sit.id === LOTERIA_SITUATION && lid.startsWith("lt_c_")) && !billiardsCall) continue;
        variants.forEach((src, i) => {
          for (const n of people) for (const learner of GENDERS) {
            try { add(coachVoice(learner), 1, compose(src, {}, { look, addressee: n.gender, speaker: learner, formal: !addressInformal(n) }), `${sit.id}:${lid}[${i}]`, sit.id, "hint", true); } catch { /* skip */ }
          }
        });
      }
      // 3. "Perdón, ¿un latte?" (convo/soundalike.ts) for every name a learner can say, in this conversation's voices
      const checks = GLOBAL.lines.g_soundcheck ?? [];
      for (const list of Object.values(sit.entities || {})) for (const e of list) {
        const names = [e.en.split(" | ").join(" "), ...(e.forms ?? [])];
        if (!names.some((nm) => soundKey(nm).length >= 2 && nm.replace(/[^a-záéíóúüñ]/gi, "").length >= 4)) continue;
        for (const n of people) for (const g of GENDERS) checks.forEach((src, ci) => {
          try { add(npcVoice(n), n.speed ?? 1, compose(src, { X: e.id }, { look, addressee: g, speaker: n.gender, formal: !addressInformal(n) }), `${sit.id}:soundcheck:${e.id}[${ci}]`, sit.id, "soundcheck"); } catch { /* skip */ }
        });
      }
    }
    setVariety("default");
    const st = res.stats;
    opts.log?.(`${sit.id}: ${out.size} lines so far (${st.runs} runs, ${st.sims} sims${st.probes ? `, ${st.probes} probes where ${st.floors.join(" / ")} hold the floor` : ""})`);
  }
  for (const variety of VARIETIES) {
    setVariety(variety);
    // 4. the global lines in the voice of everyone who can hold the floor in a conversation (globalIn)
    for (const id of speakersSeen) {
      const n = NPCS[id];
      if (!n || !globalIn.get(id)?.size) continue;
      for (const [lid, variants] of Object.entries(GLOBAL.lines)) variants.forEach((src, i) => {
        const ph = placeholders(src);
        if (ph.entities.length || ph.values.length) return;
        for (const g of GENDERS) {
          try {
            // said wherever this person speaks
            const u = add(npcVoice(n), n.speed ?? 1, compose(src, {}, { look: () => undefined, addressee: g, speaker: n.gender, formal: !addressInformal(n) }), `global:${lid}[${i}]`, undefined, "global");
            if (u) for (const sid of globalIn.get(id) ?? []) if (!u.sits.includes(sid)) u.sits.push(sid);
          } catch { /* skip */ }
        }
      });
    }
    // the global example answers (asking to repeat, to slow down…)
    for (const [gid, g] of Object.entries(GLOBAL.hints)) for (const it of g.items) for (const formal of [true, false]) for (const learner of GENDERS) for (const sp of GENDERS) {
      try { add(coachVoice(learner), 1, compose(it.s, {}, { look: () => undefined, addressee: learner, speaker: sp, formal }), `global:hint:${gid}.${it.id}`, undefined, "global-hint"); } catch { /* skip */ }
    }
    // passers-by in the town
    if (!opts.only?.length && (!opts.part || opts.part[0] === 0)) for (const l of AMBIENT_LINES) for (const g of GENDERS) add(ambientVoice(g), 1, { say: l.en, en: l.en } as Sentence, "ambient", undefined, "ambient");
    // the tianguis' vendors and the rooms' staff with one line to say (content/ambient.ts), in the same voices
    if (!opts.only?.length && (!opts.part || opts.part[0] === 0)) for (const l of [...VENDOR_LINES, ...Object.values(STAFF_LINES)]) for (const g of GENDERS) add(ambientVoice(g), 1, { say: l.en, en: l.en } as Sentence, "ambient:staff", undefined, "ambient");
    // the convertibles' owners, each in a voice of their own, and what passers-by call after a car that went by too
    // close, in two voices a gender (`--only=rides` lists these alone)
    if ((!opts.only?.length || opts.only.includes("rides")) && (!opts.part || opts.part[0] === 0)) {
      for (const cast of Object.values(RIDE_OWNERS)) for (const o of cast) for (const l of [...o.take, ...o.back]) add(rideVoice(o.id, o.female), 1, { say: l.en, en: l.en } as Sentence, "rides", "rides", "rides");
      for (const l of RIDE_SHOUTS) for (const female of [true, false]) for (const n of [0, 1]) add(shoutVoice(female, n), 1, { say: l.en, en: l.en } as Sentence, "rides:shout", "rides:shout", "rides");
    }
  }
  setVariety("default");
  return { utts: [...out.values()], errors, warnings: [...new Set(warnings)], stats, unreached, unfilled };
}

/** The street engine already has the exact text it looks up at speed 1, in the current variety. */
function addStreetUtterances(add: (voice: string, sentence: Sentence, where: string) => void) {
  const coaches = coachVoices();
  const say = (line: StreetLine, learner: Gender, speaker: Gender, where: string, voices: readonly string[]) => {
    const sentence = resolveStreetLine(line, learner, speaker);
    if (/[a-z0-9]/i.test(sentence.say)) for (const voice of voices) add(voice, sentence, where);
  };

  for (const moment of STREET_MOMENTS) {
    const scripts = moment.kind === "arc" ? ["first"] as const : ["first", "second", "familiar"] as const;
    for (const name of scripts) {
      const script = moment[name];
      if (!script) continue;
      const where = `street/${moment.id}/${name}`;
      for (const cast of moment.cast) for (const learner of GENDERS) {
        const town = [streetVoice(cast.gender, cast.voice)];
        const away = byCast(script.away, cast.id);
        const card = byCast(script.card, cast.id);
        if (away) say(away, learner, cast.gender, where, town);
        // Saved phrases can be replayed in either coach voice if the profile's gender changes.
        if (card) say(card, learner, cast.gender, where, coaches);
        for (const turn of [script, script.then]) {
          if (!turn) continue;
          const answerVoices = !card && turn === (script.then ?? script) ? coaches : [coachVoice(learner)];
          for (const line of byCast(turn.open, cast.id) ?? []) say(line, learner, cast.gender, where, town);
          for (const choice of turn.choices) {
            say(byCast(choice.say, cast.id)!, learner, cast.gender, where, answerVoices);
            for (const line of byCast(choice.reply ?? turn.reply, cast.id) ?? []) say(line, learner, cast.gender, where, town);
          }
        }
      }
    }
  }

  for (const chatter of STREET_CHATTER) for (const line of chatter.lines) for (const speaker of GENDERS) for (const learner of GENDERS) {
    say(line, learner, speaker, `street/chatter/${chatter.id}`, [ambientVoice(speaker)]);
  }
}

/** Two variants with the same placeholders (one warning per line). */
const sameShape = (a: Parameters<typeof placeholders>[0], b: Parameters<typeof placeholders>[0]) => JSON.stringify(placeholders(a)) === JSON.stringify(placeholders(b));

/** Heard beats made; among made ones, fewer guesses. */
export function betterWhy(a: string | undefined, b: string | undefined): string | undefined {
  if (a === "heard" || b === "heard") return "heard";
  if (!a) return b;
  if (!b) return a;
  const doubts = (w: string) => (w.match(/\?/g) ?? []).length;
  return doubts(b) < doubts(a) ? b : a;
}

/** The workers' lists as one: a line found by several keeps every conversation it is said in. */
export function mergeUtts(parts: EsUtt[][]): EsUtt[] {
  const out = new Map<string, EsUtt>();
  for (const list of parts) for (const u of list) {
    const k = `${u.voice}|${u.speed}|${u.say}`;
    const have = out.get(k);
    if (!have) { out.set(k, { ...u, sits: [...u.sits] }); continue; }
    for (const s of u.sits) if (!have.sits.includes(s)) have.sits.push(s);
    have.why = betterWhy(have.why, u.why);
  }
  return [...out.values()];
}
