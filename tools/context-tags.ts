/**
 * Audit standalone phrase pairs and regenerate the reviewed context registries.
 * From either b32 worktree: node --import tsx tools/context-tags.ts --write
 * Add --report to the audit to write current pool counts without overwriting the review inputs.
 * npx tsx tools/context-tags.ts --edition mh|pc-en|pc-lt
 * Optional --progress <game save JSON>, --cards <game cards JSON>, --course <course checkout>.
 * The default PC run uses Mexican Spanish. --variety neutral|spain audits the other live word pool.
 */
import { contextPair, contextTokens } from "../src/content/phrase-context-key";
import { clockHint, writeContextTags, writeTagList } from "./write-context-tags";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Sentence, Unit } from "../src/convo/compose";
import type { EntityDef, SentSrc, SituationDef } from "../src/content/types";
import type { CardInput } from "../src/state/cards";
import type { Progress } from "../src/state/progress";
import type { Phrase, Prompt } from "../src/game/road/words";

type Variety = "default" | "neutral" | "spain";
type Options = { edition: Edition; variety: Variety; scope?: "content"; course?: string; progress?: string; cards?: string };
type NpcAddress = { informal?: boolean; informalSpain?: boolean };
type PhrasebookEntry = Progress["phrases"][string];
type CaveData = {
  TREE_SIT: string;
  CHAMBERS: { id: string; stones: { id: string }[] }[];
  firstLine: (id: string) => string;
  stoneGroup: (id: string) => string;
  pickPhrases: (book: PhrasebookEntry[], starters: { en: string; lt: string }[], count: number,
    has: (en: string) => boolean) => { en: string; lt: string; sitId?: string }[];
};
type GoFishWord = { id: string; en: string; lt: string };
type StoneLine = { s: Sentence; en: string; lt: string; id: string };
type SlateCave = { treeSituation: string; chambers: { id: string; stones: { id: string }[] }[] };
const local = <T>(path: string): Promise<T> => import(path);
type Edition = "mh" | "pc-en" | "pc-lt";
type Evidence = { src: string; units: readonly Unit[]; fragment?: boolean; note?: string };
type Item = { target: string; shown: string; surfaces: Set<string>; ids: Set<string>; evidence: Evidence[]; signatures: Set<string> };
type Finding = { score: number; reason: string; gloss: string; draft: string };
type Scored = Item & Finding & { key: string };
type CourseLine = { en?: string; es?: string; n?: number; i?: number; sentence_id?: string; units?: string[][] };
type CourseDocument = { sentences?: CourseLine[]; paragraphs?: { sentences?: CourseLine[] }[] };
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const order = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const pair = (target: string, shown: string) => JSON.stringify([target, shown]);
const tokens = contextTokens;
const norm = (s: string) => tokens(s).join(" ");
const bare = (s: string) => s.trim().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
const read = <T>(file: string): T => JSON.parse(readFileSync(file, "utf8"));
const asUnits = (pairs: string[][] = []) => pairs.map(([en, lt]) => ({ en, lt: lt ?? "" }));
const zero: Finding = { score: 0, reason: "", gloss: "", draft: "" };

function args(argv: string[]): Options {
  const values: Record<string, string> = {};
  for (let i = 0; i < argv.length; i += 2) {
    if (!/^--(?:edition|course|progress|cards|variety)$/.test(argv[i]) || !argv[i + 1] || argv[i + 1].startsWith("--")) {
      throw new Error("Usage: npx tsx tools/context-tags.ts --edition mh|pc-en|pc-lt [--course PATH] [--progress JSON] [--cards JSON] [--variety neutral|spain]");
    }
    values[argv[i].slice(2)] = argv[i + 1];
  }
  if (!["mh", "pc-en", "pc-lt"].includes(values.edition)) throw new Error("Choose --edition mh, pc-en or pc-lt.");
  if (values.variety && !["default", "neutral", "spain"].includes(values.variety)) throw new Error("Unknown Spanish variety.");
  return { edition: values.edition as Edition, variety: (values.variety ?? "default") as Variety,
    course: values.course, progress: values.progress, cards: values.cards };
}

function hint(text: string, target: string) {
  const end = target.match(/[.!?…]+(?=[”"’')\]]*$)/u)?.[0] ?? "";
  return text.replace(/^[¿¡“”„"\s]+|[.!?…“”„"\s]+$/gu, "").toLowerCase() + end;
}

function fixedFindings(edition: Edition, target: string, shown: string): Finding {
  const en = norm(target), lt = norm(shown);
  const finding = (score: number, gloss: string, reason: string): Finding => ({ score, gloss, reason, draft: hint(gloss, target) });
  if (edition === "mh") {
    const nouns: Record<string, [string, string]> = {
      hotel: ["viešbutis", "viešbu"], hand: ["ranka", "rank"], bus: ["autobusas", "autobus"],
      train: ["traukinys", "traukin"], street: ["gatvė", "gatv"], gate: ["vartai", "vart"],
      day: ["diena", "dien"], room: ["kambarys", "kambar"], table: ["stalas", "stal"],
      flight: ["skrydis", "skryd"], floor: ["aukštas", "aukšt"], way: ["kelias", "keli"],
      size: ["dydis", "dyd"], color: ["spalva", "spalv"], date: ["data", "dat"], one: ["kuris", ""],
    };
    const head = en.match(/^(which|what) (\w+)$/)?.[2];
    const noun = head && nouns[head];
    if (noun && /^(?:kurio|kuriai|kuriam|kurį|kurią|kuriame|kurioje|kuriuo|kuria|kuriais|kuriuose|kurių|kokio|kokiu|kokią|kokį|kokiame|kokioje)(?: |$)/.test(lt)
      && (!noun[1] || lt.split(" ")[1]?.startsWith(noun[1]))) {
      const pronoun = /(?:a|ė)$/.test(noun[0]) ? "kuri" : noun[0] === "vartai" ? "kurie" : "kuris";
      return finding(3, head === "one" ? pronoun : `${pronoun} ${noun[0]}`, "isolated question inherits Lithuanian case");
    }
    const pronouns: Record<string, string> = { which: "kuris", what: "kas", who: "kas", this: "šis", that: "tas",
      it: "tai", you: "tu / jūs", me: "mane", him: "jį", her: "ją", us: "mus", them: "juos" };
    if (pronouns[en] && /^(?:kuriame|kurioje|kuriuo|kame|kuo|kam|ko|kieno|šiuo|šiame|tame|juo|jame|jomis|jumyse|tavyje|savyje)$/.test(lt)) {
      return finding(3, pronouns[en], "isolated pronoun inherits dialogue case");
    }
  }
  if (edition === "pc-en") {
    if (en === "a qué hora" && lt === "what time") {
      return finding(1, "at what time", "time preposition is implicit in idiomatic English");
    }
    const prep = en.match(/^(en|con|para|desde|hasta) (qué|quién|quiénes|cuál|cuáles)(?: (hotel|idioma|reuniones|función|lugar))?$/);
    const initial = lt.match(/^(which|what|who|whom)(?: |$)/)?.[1];
    const english: Record<string, string> = { en: "in", con: "with", para: "for", desde: "from", hasta: "until" };
    const nouns: Record<string, string> = { hotel: "hotel", idioma: "language", reuniones: "meetings", función: "show", lugar: "place" };
    if (prep && initial && !lt.split(" ").some((word) => ["in", "at", "on", "to", "of", "with", "for", "by", "from", "until", "about", "through"].includes(word))) {
      const noun = nouns[prep[3]] ?? (lt === "which one" ? "one" : "");
      return finding(3, [english[prep[1]], initial === "who" ? "whom" : initial, noun].filter(Boolean).join(" "),
        "Spanish preposition omitted in isolated question");
    }
    if (en === "de cuál" && lt === "which one") {
      return finding(3, "from which one", "Spanish preposition omitted in isolated question");
    }
  }
  if (edition !== "mh") {
    const es = edition === "pc-lt";
    const exact: [RegExp, RegExp, string, string][] = [
      [/^dónde está$/, /^(?:kur j[ūu]s|kur tu|where are (?:you|they))$/, es ? "kur yra" : "where is", "isolated verb changes person or number"],
      [/^qué pasa$/, /^(?:kas nutiko|what happened)$/, es ? "kas vyksta" : "what is happening", "present rendered as past"],
      [/^y esta$/, /^(?:o šitas|and this one)$/, es ? "o šita" : "and this one", "feminine demonstrative rendered masculine"],
      [/^apenas$/, /^(?:ką tik|just)$/, es ? "vos / vos tik" : "barely / as soon as", "isolated adverb has context-specific sense"],
      [/^cómo no$/, /^(?:žinoma|of course|sure)$/, es ? "kaipgi ne" : "how could I not", "fixed expression; literal reading differs"],
    ];
    for (const [foreign, helper, gloss, why] of exact) if (foreign.test(en) && helper.test(lt) && !(en === "y esta" && !es)) {
      return finding(en === "qué pasa" || en === "y esta" || en === "dónde está" ? 3 : 2, gloss, why);
    }
  }
  return zero;
}

function difference(edition: Edition, text: string, units: readonly Unit[]) {
  const ignored = new Set((edition === "pc-en"
    ? "a an the i you he she it we they me my do does did is are am was were be been to"
    : "aš tu jis ji mes jūs jie jos tai ar gi na juk esu esi yra esame esate buvo būti").split(" "));
  const meaningful = (s: string) => tokens(s).filter((word) => !ignored.has(word));
  const reference = meaningful(units.map(({ lt }) => lt).join(" "));
  const shown = meaningful(text);
  const missing = [...reference];
  const added: string[] = [];
  for (const token of shown) {
    const at = missing.indexOf(token);
    if (at >= 0) missing.splice(at, 1);
    else added.push(token);
  }
  return { reference, shown, missing, added };
}

function sourceGloss(e: Evidence) {
  return e.units.map(({ lt }) => lt).filter((lt) => !!lt && !lt.trim().startsWith("—")).join(" ");
}

function scorer(edition: Edition, lex: Map<string, string>, cases: Map<string, string>, notes: Record<string, string>) {
  const normalizedNotes = Object.fromEntries(Object.entries(notes).map(([k, v]) => [norm(k), v]));
  const pronoun: Record<string, string> = {
    manęs: "aš", man: "aš", mane: "aš", manimi: "aš", tavęs: "tu", tau: "tu", tave: "tu", tavimi: "tu",
    jūsų: "jūs", jums: "jūs", jus: "jūs", jumis: "jūs", kuriame: "kuris", kurioje: "kuri", kuriuo: "kuris",
    kurią: "kuri", kurį: "kuris", ko: "kas", kam: "kas", kuo: "kas",
  };
  const shortNounCases = new Map<string, Set<string>>();
  for (const [key, base] of cases) {
    const [, inflected] = JSON.parse(key) as [string, string];
    const list = shortNounCases.get(inflected) ?? new Set<string>();
    list.add(base);
    shortNounCases.set(inflected, list);
  }
  const equivalentCase = (a: string, b: string) =>
    [...(shortNounCases.get(a) ?? []), pronoun[a] ?? a].some((base) =>
      (shortNounCases.get(b)?.has(base) || base === (pronoun[b] ?? b)));
  const evidential = (item: Item, ev: Evidence): Finding => {
    const { target, shown } = item, tn = norm(target), sn = norm(shown);
    const g = sourceGloss(ev), gn = norm(g);
    const allGloss = ev.units.map(({ lt }) => lt || "—").join(" | ");
    const use = (score: number, reason: string, draft = g, gloss = allGloss): Finding =>
      ({ score, reason, gloss, draft: norm(draft) && norm(draft) !== sn ? hint(draft, target) : "" });
    const note = [ev.note, ...ev.units.map(({ flag }) => flag), normalizedNotes[tn]].filter(Boolean).join(" ");
    const literal = (note.match(/(?:pažodžiui|pažod\.|literally|lit\.)\s*:?\s*[„“"]([^"“”\n]+)/iu)?.[1]
      ?? note.match(/(?:pažodžiui|pažod\.|literally|lit\.)\s*:\s*([^)"”\n]+)/iu)?.[1])
      ?.split(/,\s+(?:kaip|bet|as|but)\b/iu)[0].trim();
    if (literal && norm(literal) !== sn) return use(2, "authored literal gloss note", literal, literal);
    const fullLex = lex.get(tn);
    const unitLex = ev.units.map(({ en, lt }) => lex.get(norm(en)) ?? lt);
    const lexical = !!fullLex || ev.units.some(({ en }) => lex.has(norm(en)));
    const chosenGloss = fullLex || (lexical ? unitLex.filter((s) => s && !s.startsWith("—")).join(" ") : g);
    const nBase = cases.get(pair(tn, sn));
    if (nBase && nBase !== sn && (ev.fragment || tokens(target).length <= 2) && !/^(?:in|at|on|to|from|for|of|with|by|about|after|en|a|de|del|al|con|por|para|desde|hasta|sin|sobre) /.test(tn)
      && !ev.units.some(({ en }) => /^(?:no|not|without|sin)$/.test(norm(en)))) {
      return use(3, "isolated noun uses sentence case", nBase, nBase);
    }
    if (edition === "pc-en" && ev.fragment && tokens(target).length <= 2
      && /^(?:en|de|a|con|por|para|desde|hasta|sin|sobre) /.test(tn)
      && gn && gn !== sn && difference(edition, shown, ev.units).missing.length) {
      return use(2, "isolated prepositional unit loses part of its gloss");
    }
    if (lexical) {
      const caution = /^(?:thank you|thanks|please|good morning|good night|buenos días|buenas tardes|buenas noches|por favor|muchas gracias|gracias|de nada)$/.test(tn);
      return use(caution ? 1 : 2, "lexical expression in merge map", chosenGloss, chosenGloss || allGloss);
    }
    if (!g || gn === sn) return zero;
    const { reference, missing, added } = difference(edition, shown, ev.units);
    if (!missing.length && !added.length) return zero;
    if (edition !== "pc-en" && nBase !== sn && missing.length === 1 && added.length === 1 && equivalentCase(missing[0], added[0])) {
      return use(ev.fragment || tokens(target).length <= 2 ? 2 : 1, "same noun or pronoun changes case");
    }
    const neg = (words: string[]) => words.some((word) =>
      /^(?:not|no|never|nothing|none|ne|nieko|niekas|niekada|nėra)$/.test(word) || word.endsWith("n't"));
    if (reference.length <= 4 && neg(missing) && !neg(tokens(shown)) && added.length + missing.length <= 3) {
      return use(2, "negative word disappears in the shown gloss");
    }
    if (ev.units.length < 2 || reference.length === 0) return zero;
    const looksLikeGap = ev.units.some(({ lt }) => lt.trim().startsWith("—"));
    if (missing.length && !added.length) return use(1, "content word omitted from natural gloss");
    if (added.length && !missing.length) return use(1, "extra content in natural gloss");
    if (reference.length <= 4 && added.length && missing.length && (looksLikeGap || reference.length - missing.length > 0)) {
      return use(1, "short natural gloss shifts wording");
    }
    return zero;
  };
  return (item: Item): Finding => {
    if (edition === "mh") {
      const target = norm(item.target), shown = norm(item.shown);
      if ((target === "good" && shown === "gerai") || (target === "to go" && shown === "eiti")) return zero;
      if (target === "to go" && shown === "išsinešti") {
        return { score: 2, reason: "takeaway changes ordinary meaning", gloss: "eiti", draft: hint("eiti", item.target) };
      }
    }
    let selected = fixedFindings(edition, item.target, item.shown);
    for (const evidence of item.evidence) {
      const candidate = evidential(item, evidence);
      if (candidate.score > selected.score || candidate.score === selected.score && candidate.draft && !selected.draft) selected = candidate;
    }
    return selected;
  };
}

/** Match only a complete source or a contiguous run of aligned units, never a loose substring. */
function courseEvidence(course: string, phrase: Phrase, cache: Map<string, CourseLine[]>): Evidence[] {
  const [id, line] = phrase.src.split("#");
  if (!id || !/^[\w.-]+$/.test(id)) return [];
  if (!cache.has(id)) {
    const paths = [
      join(course, "public/stories/data", id + ".json"),
      join(course, "public/knygos/data", id + ".json"),
      join(course, "public/books/data", id.replace(/^BOOK-/, "") + ".json"),
      join(course, "public/songs/data", id + ".json"),
    ];
    const documents = paths.filter(existsSync).map((path) => read<CourseDocument>(path));
    cache.set(id, documents.flatMap((doc) => [
      ...(doc.sentences ?? []), ...(doc.paragraphs ?? []).flatMap((p) => p.sentences ?? []),
    ]));
  }
  const lines = cache.get(id)!;
  const target = norm(phrase.f);
  const number = Number(line?.match(/\d+/)?.[0]);
  const hits: { units: Unit[]; exact: boolean; numbered: boolean }[] = [];
  for (const row of lines) {
    const units = asUnits(row.units);
    if (!units.length) continue;
    const numbered = number === Number(row.sentence_id ?? row.n ?? (row.i === undefined ? NaN : row.i + 1));
    if (norm(row.es ?? row.en ?? "") === target) {
      hits.push({ units, exact: true, numbered });
      continue;
    }
    for (let start = 0; start < units.length; start++) {
      let joined = "";
      for (let end = start; end < units.length; end++) {
        joined = [joined, norm(units[end].en)].filter(Boolean).join(" ");
        if (joined === target) hits.push({ units: units.slice(start, end + 1), exact: false, numbered });
        if (joined === target || !target.startsWith(joined + " ")) break;
      }
    }
  }
  const rank = (hit: (typeof hits)[number]) => Number(hit.numbered) * 2 + Number(hit.exact);
  const best = Math.max(-1, ...hits.map(rank));
  const seen = new Set<string>();
  return hits.filter((hit) => rank(hit) === best).flatMap(({ units, exact }) => {
    const key = JSON.stringify(units);
    if (seen.has(key)) return [];
    seen.add(key);
    return [{ src: phrase.src, units, fragment: !exact }];
  });
}

function marshal(item: Scored) {
  return [item.score, item.key, [...item.surfaces].sort(order).join(","), item.target, item.shown, item.gloss,
    item.reason, item.draft, [...new Set(item.evidence.map(({ src }) => src))].sort(order).join("; ")]
    .map((v) => String(v).replace(/[\t\r\n]+/g, " ")).join("\t");
}

export async function auditContext(opts: Options) {
  const { edition, variety } = opts, pc = edition !== "mh";
  if (pc && !existsSync(join(root, "tools/edition-hook.mjs"))) throw new Error("Run the PC edition in the Puerto Colibrí checkout.");
  if (!pc && !existsSync(join(root, "src/content/phrases/phrase-game.mh.json"))) throw new Error("Run mh in the Maple Harbor checkout.");
  if (!pc && variety !== "default") throw new Error("Spanish variety applies to Puerto Colibrí.");
  if (!process.env.VITEST) {
    process.env.EDITION = process.env.VITE_EDITION = pc ? "es" : "en";
    process.env.LEARNER = process.env.VITE_LEARNER = edition === "pc-lt" ? "lt" : "";
    if (pc) await local("./edition-hook.mjs");
  }
  const [editionModule, { SITUATIONS, loadSituation }, { ROUTE }, { NPCS }, composeModule,
    { audioDir, coachVoice }, { audioKey }, { emptyProgress, sitProgress }, cards, { loadPool, wordPrompts },
    { loadPhrasePool, phrasePrompt }, selection, { MERGES }, { WORD_NOTES, WORD_NOTE_ALIASES }, { parseForms, CASES }] = await Promise.all([
    pc ? local<{ EDITION: { id: string; helper: string; simPlayer: { name: string; surname: string } } }>("../src/edition") : undefined,
    import("../src/content/situations/catalog"), import("../src/content/route"),
    import("../src/content/npcs"), import("../src/convo/compose") as Promise<typeof import("../src/convo/compose") & {
      setVariety?: (v: Variety) => void; addressInformal?: (npc: NpcAddress | undefined, v?: Variety) => boolean;
    }>, import("../src/content/voices"),
    import("../src/audio-key"), import("../src/state/progress"), import("../src/state/cards"),
    import("../src/game/road/words"), import("../src/game/road/phrasePool"), import("../src/game/road/selection"),
    import("../src/content/merges"), pc ? local<{ WORD_NOTES: Record<string, string>; WORD_NOTE_ALIASES: Record<string, string> }>("../src/content/word-notes")
      : { WORD_NOTES: {}, WORD_NOTE_ALIASES: {} } as { WORD_NOTES: Record<string, string>; WORD_NOTE_ALIASES: Record<string, string> },
    import("../src/convo/lt-morph"),
  ]);
  const EDITION = editionModule?.EDITION ?? { id: "en", helper: "lt", simPlayer: { name: "Tomas", surname: "Mikalauskas" } };
  const { compose } = composeModule;
  const addressInformal = composeModule.addressInformal ?? ((npc: NpcAddress | undefined) => !!npc?.informal);
  if (EDITION.id !== (pc ? "es" : "en") || EDITION.helper !== (edition === "pc-en" ? "en" : "lt")) {
    throw new Error("The game loaded the wrong edition/helper overlay.");
  }
  composeModule.setVariety?.(variety);
  const manifestPath = join("public", audioDir(), "manifest.json");
  const manifest = read<Record<string, number>>(join(root, manifestPath));
  const clipCache = new Map<string, boolean>();
  const hasClip = (voice: string, speed: number, say: string) => {
    const key = JSON.stringify([voice, speed, say]);
    let result = clipCache.get(key);
    if (result === undefined) {
      result = !!manifest[audioKey(voice, speed, say)];
      clipCache.set(key, result);
    }
    return result;
  };
  const courseNames = { mh: "fluent-steps", "pc-en": "spanish-master-english", "pc-lt": "spanish-master" };
  const course = opts.course ? resolve(opts.course) : join(homedir(), "claude-work", courseNames[edition]);
  if (opts.course && !existsSync(course)) throw new Error(`Course checkout does not exist: ${course}`);
  const definitions = await Promise.all(SITUATIONS.map(async ({ id }) => {
    const def = await loadSituation(id);
    if (!def) throw new Error(`Missing catalog definition: ${id}`);
    return def;
  }));
  console.error(`[${edition}] Loaded ${definitions.length} conversation definitions`);
  const byId = new Map(definitions.map((def) => [def.id, def]));
  const items = new Map<string, Item>();
  const provenance = new Map<string, Evidence[]>();
  const provenanceEvidence = new Set<string>();
  const evidenceSignatures = new WeakMap<Evidence, string>();
  const signatureOf = (ev: Evidence) => {
    let key = evidenceSignatures.get(ev);
    if (!key) { key = JSON.stringify(ev); evidenceSignatures.set(ev, key); }
    return key;
  };
  const indexEvidence = (target: string, ev: Evidence) => {
    const key = norm(target);
    if (!key) return;
    const signature = key + "\t" + signatureOf(ev);
    if (provenanceEvidence.has(signature)) return;
    provenanceEvidence.add(signature);
    const existing = provenance.get(key) ?? [];
    existing.push(ev);
    provenance.set(key, existing);
  };
  const add = (surfaces: string[], target: string, shown: string, evidence: Evidence[], id?: string) => {
    target = target.trim();
    shown = shown.trim();
    if (!norm(target) || !shown || cards.isDashGloss(shown)) return;
    const key = pair(target, shown);
    const item = items.get(key) ?? { target, shown, surfaces: new Set<string>(), ids: new Set<string>(), evidence: [], signatures: new Set<string>() };
    for (const surface of surfaces) item.surfaces.add(surface);
    if (id) item.ids.add(id);
    for (const ev of evidence) {
      const signature = signatureOf(ev);
      if (!item.signatures.has(signature)) { item.signatures.add(signature); item.evidence.push(ev); }
    }
    items.set(key, item);
  };
  const addCard = (input: CardInput | null, evidence: Evidence[], surfaces: string[] = []) => {
    if (input) add(["cards", "saved-export", ...surfaces], input.en, input.lt, evidence);
  };
  const addSentence = (s: Sentence, situation: string, src: string, note?: string) => {
    if (!norm(s.en) || /[…{}]/.test(s.en) || /\s[.,!?]/.test(s.say) || s.units.some(({ en }) => !en)) return;
    const ev = { src, units: s.units, note };
    indexEvidence(s.en, ev);
    addCard(cards.sentenceInput(s, situation), [ev]);
    for (const [at, unit] of s.units.entries()) {
      const evidence = { src, units: [unit], fragment: s.units.length > 1, note: s.units.length === 1 ? note : undefined };
      indexEvidence(unit.en, evidence);
      // Popovers can preserve names; normal text uses unitInput's default capitalization rule.
      addCard(cards.unitInput(s, at, situation), [evidence]);
    }
  };
  const cases = new Map<string, string>();
  const recordCases = (entity: EntityDef) => {
    if (EDITION.helper !== "lt") return;
    const entries = [[entity.en, entity.lt], [entity.en, entity.ltF], [entity.pl, entity.ltPl], [entity.pl, entity.ltPlF]];
    for (const [target, helper] of entries) {
      if (!target || !helper) continue;
      const t = target.split(/\s+\|\s+/), h = helper.split(/\s+\|\s+/).map(parseForms);
      const record = (foreign: string, forms: string[]) => {
        for (const form of forms) if (norm(form) && norm(forms[0])) cases.set(pair(norm(foreign), norm(form)), norm(forms[0]));
      };
      record(target, CASES.map((_, i) => h.map((part) => part[i]).join(" ")));
      if (t.length === h.length) t.forEach((unit, i) => record(unit, h[i]));
    }
  };
  let skippedComposition = 0;
  for (const def of definitions) {
    const entities = Object.values(def.entities ?? {}).flat();
    const lookup = new Map(entities.map((entity) => [entity.id, entity]));
    for (const entity of entities) recordCases(entity);
    const npc = NPCS[def.npc], other = npc?.gender ?? "f";
    const render = (source: SentSrc, src: string, learner: boolean, vars: Record<string, unknown>, note?: string) => {
      for (const gender of ["f", "m"] as const) {
        try {
          const s = compose(source, { name: EDITION.simPlayer.name, surname: EDITION.simPlayer.surname, ...vars }, {
            look: (id) => lookup.get(id), speaker: learner ? gender : other, addressee: learner ? other : gender,
            formal: !addressInformal(npc, variety),
          });
          addSentence(s, def.id, src, note);
        } catch {
          skippedComposition++;
        }
      }
    };
    for (const [id, lines] of Object.entries(def.lines)) {
      lines.forEach((line, i) => render(line, `${def.id}#${id}[${i + 1}]`, false, {}));
    }
    for (const [id, group] of Object.entries(def.hints)) {
      for (const item of group.items) {
        const src = `${def.id}#${id}.${item.id}`;
        const note = variety === "spain" ? ("noteSpain" in item && typeof item.noteSpain === "string" ? item.noteSpain : item.note) : item.note;
        const choices = group.slot ? def.entities?.[group.slot] ?? [] : [];
        if (!choices.length) render(item.s, src, true, {}, note);
        else for (const e of choices) if (!item.only || item.only(e)) render(item.s, src, true, { X: e.id }, note);
      }
    }
  }

  console.error(`[${edition}] Indexed ${items.size} authored card pairs`);
  const phrasePool = (await loadPhrasePool()).phrases ?? [];
  const { postedId, boardPhrase } = await import("../src/game/noticeboard/posting");
  const { standaloneGloss, standalonePairs } = await import("../src/content/phrase-context");
  const fastProblems = new Map<string, string>();
  const checkFast = (surface: string, target: string, shown: string, key?: string) => {
    if (standaloneGloss(target, shown, key) !== shown) fastProblems.set(pair(target, shown), surface);
  };
  const dailyIds = new Set<string>(Array.from({ length: 366 }, (_, day) => postedId(new Date(Date.UTC(2026, 0, day + 1)).toISOString().slice(0, 10))));
  const rawDeck = pc
    ? await (await local<{ loadPcPhraseDeck: () => Promise<Phrase[]> }>("../src/editions/es/content/phrases/deck")).loadPcPhraseDeck()
    : (await local<{ default: { items: Phrase[] } }>("../src/content/phrases/phrase-game.mh.json")).default.items;
  const phraseBoards = phrasePool.filter((p) => {
    const prompt = phrasePrompt(p, phrasePool, () => 0.5);
    if (!prompt) return false;
    for (const item of (prompt.phrase ? prompt.optionPhrases?.values() : undefined) ?? []) checkFast("phrase gate", item.f, item.p, item.id);
    return true;
  });
  const phraseCounts = { allowed: phrasePool.length, all: new Set(phraseBoards.map((p) => pair(p.f, p.p))).size,
    opening: new Set(phraseBoards.filter((p) => selection.selectionRules([]).phrase(p)).map((p) => pair(p.f, p.p))).size,
    middle: new Set(phraseBoards.filter((p) => !selection.trivialPhrase(p)).map((p) => pair(p.f, p.p))).size,
    openLength: new Set(phraseBoards.filter((p) => !selection.trivialPhrase(p) && (p.words.length === 6 || p.words.length === 7))
      .map((p) => pair(p.f, p.p))).size };
  const storyCache = new Map<string, CourseLine[]>();
  let alignedDeck = 0;
  for (const phrase of phraseBoards) {
    const reference = courseEvidence(course, phrase, storyCache);
    if (reference.length) alignedDeck++;
    const source = reference.length ? reference : [{ src: phrase.src, units: [] }];
    const gameSurfaces = ["road", "sea", "cards", "saved-export", ...(dailyIds.has(phrase.id) ? ["noticeboard"] : [])];
    add(gameSurfaces, phrase.f, phrase.p, source, phrase.id);
  }
  // The daily strip bypasses allowedPhrase, but only its rotating IDs are visible.
  const noticeboardRows = rawDeck.filter((phrase) => dailyIds.has(phrase.id));
  for (const phrase of noticeboardRows) {
    const source = courseEvidence(course, phrase, storyCache);
    add(["noticeboard", "cards", "saved-export"], phrase.f, phrase.p,
      source.length ? source : [{ src: phrase.src, units: [] }], phrase.id);
  }

  type ExportRow = { id?: string; en: string; lt: string; u?: string[][] };
  type ExportDeck = { situations: Record<string, { id?: string; items: ExportRow[] }[]> };
  const exportNames = pc ? ["game-phrases-mx.json", "game-phrases-neutral.json", "game-phrases-spain.json"] : ["game-phrases.json"];
  const exportCounts: Record<string, number | null> = {};
  for (const file of exportNames) {
    const path = join(course, "public/course", file);
    if (!existsSync(path)) { exportCounts[file] = null; continue; }
    const seen = new Set<string>();
    for (const [sit, groups] of Object.entries(read<ExportDeck>(path).situations)) {
      for (const [gi, group] of groups.entries()) for (const [i, row] of group.items.entries()) {
        // The course's slugKey drops parenthetical text and normalizes apostrophes.
        const slug = row.en.toLowerCase().replace(/[‘’`]/g, "'").replace(/\([^)]*\)/g, " ")
          .replace(/[^\p{L}\p{N}']+/gu, " ").trim().replace(/\s+/g, "-");
        if (!slug || seen.has(pair(sit, slug))) continue;
        seen.add(pair(sit, slug));
        const src = `${sit}#${row.id ?? `course-${gi + 1}.${i + 1}`}@${file.replace(/^game-phrases-?|\.json$/g, "") || "mh"}`;
        add(["export"], row.en, row.lt, [{ src, units: asUnits(row.u) }]);
      }
    }
    exportCounts[file] = seen.size;
  }

  console.error(`[${edition}] Read the phrase deck and course cards`);
  const route = [...ROUTE].sort((a, b) => a.chapter - b.chapter || a.order - b.order || order(a.id, b.id));
  const fromProgress = opts.progress ? read<Progress>(resolve(opts.progress)) : undefined;
  const ownCards = opts.cards ? cards.parseCards(read<unknown>(resolve(opts.cards))) : [];
  for (const c of ownCards) addCard(c, [{ src: `${c.situationId || "save"}#${c.id}`, units: [] }]);
  const markFinished = (ids: typeof route) => {
    const progress = emptyProgress();
    ids.forEach(({ id }, index) => { progress.sits[id] = { ...sitProgress(progress, id), completions: 1, lastPlayed: index + 1 }; });
    return progress;
  };
  const evidenceFor = (target: string, shown: string, sit: string) => {
    const matching = (provenance.get(norm(target)) ?? []).filter((ev) => ev.src.startsWith(sit + "#"));
    const exact = matching.filter((ev) => norm(sourceGloss(ev)) === norm(shown));
    return exact.length ? exact : matching.length ? matching : [{ src: `${sit || "save"}#word-pool`, units: [] }];
  };
  const addGate = (p: Prompt) => {
    const { word } = p;
    const sentence = p.gap?.full;
    const ev = evidenceFor(word.en, word.lt, word.situation);
    if (sentence) {
      const id = evidenceFor(sentence.en, sentence.nat, word.situation)[0].src;
      add(pc ? ["road-gap", "sea-gap", "cards", "saved-export"] : ["road-gap", "sea-gap"], word.en, word.lt, ev);
      addCard(cards.sentenceInput(sentence, word.situation), [{ src: id, units: sentence.units }], ["road-gap", "sea-gap"]);
    } else {
      checkFast("listening answer", word.en, word.lt);
      add(["road", "sea", "cards", "saved-export"], word.en, word.lt, ev);
    }
    // Check every listening option. PC also exposes the option pairs as savable cards.
    if ("optionWords" in p && p.optionWords instanceof Map) {
      for (const [label, option] of p.optionWords) {
        if (!p.alternatives?.includes(label) && label !== p.options[p.right]) continue;
        const target = p.gap ? label : option.en, shown = option.lt;
        if (!p.gap) checkFast("listening option", target, shown);
        if (pc) add([p.gap ? "road-gap-choice" : "road-choice", p.gap ? "sea-gap-choice" : "sea-choice", "cards", "saved-export"],
          target, shown, evidenceFor(option.en, shown, option.situation ?? word.situation));
      }
    }
  };
  const snapshot = async (progress: Progress, selectedCards: typeof ownCards, includeGaps = true) => {
    const rawPool = await loadPool(progress, selectedCards, hasClip, true);
    if (process.env.CONTEXT_TAGS_TRACE) console.error("word sources", rawPool.words.length, rawPool.reserve?.length, rawPool.gaps.length);
    const pool = wordPrompts(includeGaps ? rawPool : { ...rawPool, gaps: [] });
    if (process.env.CONTEXT_TAGS_TRACE) console.error("word prompts", pool.listen.length, pool.reserve?.length, pool.gaps.length);
    const keep = (p: Prompt) => !!selection.wordChoice(p, undefined, () => 0.5);
    const primary = pool.listen.filter(keep), reserve = (pool.reserve ?? []).filter(keep);
    const gaps = pool.gaps.filter(keep);
    for (const p of new Set([...primary, ...reserve, ...gaps])) addGate(p);
    const wordPairs = (list: readonly Prompt[]) => new Set(list.map(({ word }) => pair(word.en, word.lt))).size;
    return { primary: wordPairs(primary), reserve: wordPairs(reserve), early: wordPairs([...primary, ...reserve]),
      gap: new Set(gaps.map((p) => JSON.stringify([p.gap!.full.en, p.gap!.sentence.en, p.options[p.right]]))).size,
      late: wordPairs([...primary, ...reserve]) + new Set(gaps.map((p) =>
        JSON.stringify([p.gap!.full.en, p.gap!.sentence.en, p.options[p.right]]))).size };
  };
  const counts: Record<string, Awaited<ReturnType<typeof snapshot>>> = {};
  counts.starter = await snapshot(emptyProgress(), []);
  if (!opts.scope) for (const chapter of new Set(route.map((entry) => entry.chapter))) {
    counts[`chapter-${chapter}`] = await snapshot(markFinished(route.filter((entry) => entry.chapter <= chapter)), []);
  }
  console.error(`[${edition}] Counted the fresh and chapter road/sea pools`);
  if (fromProgress || opts.cards) counts.save = await snapshot(fromProgress ?? emptyProgress(), ownCards);
  // Rotate the actual progress window past every route definition and exercise both profile genders.
  // These runs broaden the candidate set. They are not used as the per-chapter baseline.
  for (let start = 0; !opts.scope && start < route.length; start += 8) {
    const window = Array.from({ length: Math.min(12, route.length) }, (_, i) => route[(start + i) % route.length]);
    const progress = markFinished(window);
    if (start % 16) progress.profile = { ...EDITION.simPlayer, gender: "m", look: {} as NonNullable<Progress["profile"]>["look"], lookId: "" };
    await snapshot(progress, [], false);
  }

  console.error(`[${edition}] Audited rotating road/sea pools`);
  const board = new Set<string>();
  for (let day = 0; day < 14; day++) {
    const row = boardPhrase(rawDeck, new Date(Date.UTC(2026, 0, day + 1)).toISOString().slice(0, 10));
    if (!row) continue;
    board.add(row.id);
    checkFast("noticeboard", row.f, row.p, row.id);
  }
  const fixedCounts: Record<string, unknown> = { noticeboard: board.size };
  const addIsolated = (surface: string, s: Sentence, src: string, savable: boolean, target = s.en) => {
    const ev = { src, units: s.units };
    add([surface], target, s.nat, [ev]);
    if (savable) addCard(cards.sentenceInput(s, src.split("#")[0]), [ev]);
    const gloss = standaloneGloss(target, s.nat);
    return gloss === null ? undefined : pair(target, gloss);
  };
  const cafe = byId.get("s72-cafe");
  if (cafe) {
    const { baristaMenu } = await import("../src/game/barista/menu");
    fixedCounts.baristaTray = Object.fromEntries(Object.entries(baristaMenu(cafe)).map(([row, choices]) =>
      [row, new Set(choices.map(({ id, en, lt }) => {
        add(["barista-tray"], en, lt, [{ src: `${cafe.id}#tray.${row}.${id}`, units: [{ en, lt }] }]);
        return pair(en, lt);
      })).size]));
  }
  const gymEntry = (await import("../src/content/gym-entry")).GYM_ENTRY;
  const gymDef = byId.get(gymEntry.situation);
  const { GYM_LINES } = await import("../src/content/gym-lines");
  const { GYM_MOVES } = await import("../src/game/gym/round");
  const gym = new Set<string>();
  const gymNpc = NPCS[gymEntry.npc];
  for (const id of GYM_MOVES) {
    const key = `gy_${id}` as keyof typeof GYM_LINES;
    const line = gymDef?.lines[key]?.[0] ?? GYM_LINES[key]?.[0];
    if (!line) continue;
    const s = compose(line, {}, { look: () => undefined, addressee: "f", speaker: gymNpc?.gender ?? "f", formal: !addressInformal(gymNpc) });
    const candidate = addIsolated("gym", s, `${gymEntry.situation}#${key}[1]`, false);
    if (candidate) gym.add(candidate);
  }
  fixedCounts.gym = { annotated: gym.size, targetOnly: gym.size, audioOnly: gym.size };

  const { COMMANDS } = await import("../src/game/surf/logic");
  const surfDef = definitions.find((def) => !!def.lines.sg_lean_left);
  if (surfDef) {
    const commandSets = { beginner: new Set<string>(), advanced: new Set<string>(), approach: new Set<string>() };
    const surf = (key: string, bands: (keyof typeof commandSets)[]) => {
      const line = surfDef.lines[`sg_${key}`]?.[0];
      if (!line) return;
      const npc = NPCS[surfDef.npc];
      const s = compose(line, {}, { look: () => undefined, speaker: npc?.gender, addressee: "f", formal: !addressInformal(npc) });
      const id = addIsolated("surf", s, `${surfDef.id}#sg_${key}[1]`, true);
      if (id) for (const band of bands) commandSets[band].add(id);
    };
    for (const { cue, adv } of COMMANDS) surf(cue, adv ? ["advanced"] : ["beginner", "advanced"]);
    for (const cue of ["paddle", "paddle_hard", "paddle_more", "paddle_long", "wave_duck", "wait", "look_horizon",
      "not_this", "let_pass", "not_that", "this_one", "turn", "turn_shore", "paddle_now", "coming", "not_yet", "now_up"]) {
      surf(cue, ["approach"]);
    }
    fixedCounts.surf = Object.fromEntries(Object.entries(commandSets).map(([k, v]) => [k, v.size]));
  }

  const { BILLIARDS_SITUATION, BILLIARDS_LINES } = await import("../src/content/billiards-lines");
  const billiardsDef = byId.get(BILLIARDS_SITUATION);
  if (billiardsDef) {
    const balls = new Map<string, Sentence>(), pockets = new Map<string, Sentence>();
    const npc = NPCS[billiardsDef.npc];
    for (const key of Object.keys(BILLIARDS_LINES).filter((key) => /^bl_(?:b\d+|p_\w+)$/.test(key))) {
      const line = billiardsDef.lines[key]?.[0] ?? BILLIARDS_LINES[key][0];
      const s = compose(line, {}, { look: () => undefined, addressee: "f", speaker: npc?.gender, formal: !addressInformal(npc) });
      const pocket = key.startsWith("bl_p_");
      if (addIsolated("billiards-piece", s, `${billiardsDef.id}#${key}[1]`, pocket)) (pocket ? pockets : balls).set(key, s);
      if (pocket) add(["billiards-tray"], s.en.replace(/\.$/, ""), s.nat.replace(/\.$/, ""), [{ src: `${billiardsDef.id}#${key}[1]`, units: s.units }]);
    }
    const callPairs = new Set<string>();
    for (const [ball, b] of balls) for (const [pocket, p] of pockets) {
      const s = { en: b.en + " " + p.en, nat: b.nat + " " + p.nat, say: b.say + " " + p.say, units: [...b.units, ...p.units] };
      const id = addIsolated("billiards-call", s, `${billiardsDef.id}#${ball}+${pocket}`, true);
      if (id) callPairs.add(id);
    }
    fixedCounts.billiards = { balls: balls.size, pockets: pockets.size, calls: callPairs.size };
  }

  if (pc) {
    const [{ LOTERIA_DECK, LOTERIA_SITUATION, LOTERIA_CALLER }, cave, { GLOBAL }] = await Promise.all([
      local<{ LOTERIA_DECK: { id: string; verse: boolean }[]; LOTERIA_SITUATION: string; LOTERIA_CALLER: string }>(
        "../src/editions/es/content/loteria"), local<CaveData>("../src/game/cave/plan"), import("../src/content/global"),
    ]);
    const { poolCalls } = await local<{ poolCalls: Record<string, { text: string; en: string; lt: string }> }>("../src/game/pool/calls");
    const poolDirections = new Set<string>(), poolFeedback = new Set<string>();
    for (const [id, call] of Object.entries(poolCalls)) {
      const shown = edition === "pc-en" ? call.en : call.lt;
      add(["pool"], call.text, shown, [{ src: `x09-alberca#pool.${id}`, units: [] }]);
      const gloss = standaloneGloss(call.text, shown);
      if (gloss !== null) (/^(left|right|forward|back)$/.test(id) ? poolDirections : poolFeedback).add(pair(call.text, gloss));
    }
    fixedCounts.pool = { directions: poolDirections.size, other: poolFeedback.size };
    const deckPairs = new Set<string>();
    const verses = new Set<string>();
    const def = byId.get(LOTERIA_SITUATION)!;
    const npc = NPCS[LOTERIA_CALLER];
    for (const card of LOTERIA_DECK) {
      let usableName = false;
      for (const prefix of card.verse ? ["lt_c_", "lt_v_"] : ["lt_c_"]) {
        const key = prefix + card.id;
        const line = def.lines[key]?.[0];
        if (!line) throw new Error(`Missing Lotería line ${key}`);
        const s = compose(line, {}, { look: () => undefined, addressee: "f", speaker: npc?.gender ?? "f", formal: !addressInformal(npc) });
        const id = addIsolated(prefix === "lt_c_" ? "loteria" : "loteria-verse", s, `${def.id}#${key}[1]`, true);
        if (prefix === "lt_c_") { usableName = !!id; if (id) deckPairs.add(id); }
        else if (id && usableName) verses.add(id);
      }
    }
    fixedCounts.loteria = { glow: deckPairs.size, plain: deckPairs.size, earThenReveal: deckPairs.size, verse: verses.size, onBoard: 16 };
    const caveDef = byId.get(cave.TREE_SIT)!;
    const stoneCounts: Record<string, { first: number; replay: number; recorded: number }> = {};
    const voice = coachVoice(fromProgress?.profile?.gender ?? "f");
    const starters: { en: string; lt: string }[] = [];
    const sources = new Map<string, string>();
    for (const g of ["g_greet", "g_social", "g_yesno", "g_howareyou", "g_clarify"]) for (const it of GLOBAL.hints[g]?.items ?? []) {
      try {
        const s = compose(it.s, { name: fromProgress?.profile?.name || "Tomas" }, { look: () => undefined, formal: false });
        starters.push({ en: s.en, lt: s.nat });
        sources.set(pair(s.en, s.nat), `global#${g}.${it.id}`);
      } catch { /* Same optional source behavior as CaveQuest.starters. */ }
    }
    const stoneTotal = cave.CHAMBERS.reduce((n, c) => n + c.stones.length, 0);
    const book = Object.values(fromProgress?.phrases ?? {}).filter((line) => line.sitId !== cave.TREE_SIT);
    const spare = cave.pickPhrases(standalonePairs(book), standalonePairs(starters), stoneTotal + 6, (en) => hasClip(voice, 1, en));
    const texts = cave.pickPhrases(standalonePairs(book), standalonePairs(starters), stoneTotal + 6, () => true);
    const fallback = spare.length ? spare : texts;
    const authored = cave.CHAMBERS.map((chamber) => {
      const group = cave.stoneGroup(chamber.id);
      return (caveDef.hints[group]?.items ?? []).map((it) => {
        const s = compose(it.s, {}, { look: () => undefined, formal: false });
        return { ...it, s, src: `${caveDef.id}#${group}.${it.id}`, recorded: hasClip(voice, 1, s.en) };
      });
    });
    const preferRecorded = spare.length > 0 || authored.flat().some((p) => p.recorded);
    const fallbackNeeded = new Set<string>();
    for (const [index, chamber] of cave.CHAMBERS.entries()) {
      const lines = authored[index];
      const available = lines.filter((p) => (!preferRecorded || p.recorded) && standaloneGloss(p.s.en, p.s.nat) !== null);
      const firstIds = new Set(chamber.stones.map((stone) => cave.firstLine(stone.id)));
      const first = available.filter((p) => firstIds.has(p.id));
      if (first.length < chamber.stones.length || available.length < chamber.stones.length) fallbackNeeded.add(chamber.id);
      for (const p of lines) addIsolated(available.includes(p) ? "stones" : "stones-choice", p.s, p.src, available.includes(p));
      stoneCounts[chamber.id] = { first: new Set(first.map((p) => pair(p.s.en, p.s.nat))).size,
        replay: new Set(available.map((p) => pair(p.s.en, p.s.nat))).size, recorded: lines.filter((p) => p.recorded).length };
    }
    for (const p of new Map([...fallback, ...texts, ...starters].map((p) => [pair(p.en, p.lt), p])).values()) {
      const src = sources.get(pair(p.en, p.lt)) ?? evidenceFor(p.en, p.lt, "sitId" in p && typeof p.sitId === "string" ? p.sitId : "")[0].src;
      const possibleAnswer = fallbackNeeded.size > 0 && fallback.some((line) => line.en === p.en && line.lt === p.lt);
      const ev = [{ src, units: [] }];
      add(possibleAnswer ? ["stones", "stones-choice", "cards", "saved-export"] : ["stones-choice"], p.en, p.lt, ev);
    }
    fixedCounts.stones = { chambers: stoneCounts, fallback: fallback.length, fallbackFor: [...fallbackNeeded] };
  } else {
    const [{ GOFISH_DECKS, goFishWordSentence }, { SLATE_CAVE }, { createStoneLibrary, firstLine }] = await Promise.all([
      local<{ GOFISH_DECKS: { id: string; words: GoFishWord[] }[]; goFishWordSentence: (word: GoFishWord) => Sentence }>(
        "../src/content/gofish"), local<{ SLATE_CAVE: SlateCave }>("../src/game/world/slateCave"),
      local<{ createStoneLibrary: (sit: string, chambers: SlateCave["chambers"]) => () => Promise<StoneLine[][]>;
        firstLine: (id: string) => string }>("../src/game/cave/stonePhrases"),
    ]);
    fixedCounts.gofish = Object.fromEntries(GOFISH_DECKS.map(({ id, words }) => [id, new Set(words.flatMap((word) => {
      const s = goFishWordSentence(word);
      return addIsolated("gofish", s, `s85-dinner#gofish.${word.id}`, true) ?? [];
    })).size]));
    const library = await createStoneLibrary(SLATE_CAVE.treeSituation, SLATE_CAVE.chambers)();
    fixedCounts.stones = Object.fromEntries(library.map((lines, index) => {
      const chamber = SLATE_CAVE.chambers[index];
      const firstIds = new Set(chamber.stones.map(({ id }) => firstLine(id)));
      const replay = new Set(lines.flatMap(({ s, en, id }) => addIsolated("stones", s, `${SLATE_CAVE.treeSituation}#p_${chamber.id}.${id}`, true, en) ?? []));
      const first = new Set(lines.filter(({ id }) => firstIds.has(id)).map(({ en, lt }) => pair(en, lt)));
      return [chamber.id, { first: first.size, replay: replay.size }];
    }));
  }

  console.error(`[${edition}] Scoring ${items.size} distinct pairs`);
  const lex = new Map<string, string>();
  for (const [target, { reason, split }] of Object.entries(MERGES)) {
    if (reason !== "lexical_expression") continue;
    // Use only the explicit word glosses preceding the prose explanation.
    const segments = split.split(/\s+\+\s+/);
    const translations = segments.map((segment) =>
      segment.match(/→\s*([\p{L}—]+(?:[’'][\p{L}]+)?(?:\s+[\p{L}’']+)*)/u)?.[1]
        ?.split(/\s+(?:is|are|gives|means|reads|would|loses|names|klaus|duoda|reiškia)\b/u)[0]);
    const draft = translations.length > 1 && translations.every(Boolean)
      ? translations.filter((s) => s !== "—").join(" ") : "";
    lex.set(norm(target), draft);
  }
  const wordNotes = { ...WORD_NOTES };
  for (const [alias, key] of Object.entries(WORD_NOTE_ALIASES)) if (WORD_NOTES[key]) wordNotes[alias] = WORD_NOTES[key];
  const score = scorer(edition, lex, cases, wordNotes);
  const scored: Scored[] = [];
  const usedIds = new Map<string, number>();
  for (const item of items.values()) for (const id of item.ids) usedIds.set(id, (usedIds.get(id) ?? 0) + 1);
  for (const [k, item] of items) {
    const finding = score(item);
    const clock = edition === "pc-lt" && clockHint(item.target, item.shown);
    const result = clock && finding.score < 2
      ? { score: 2, reason: "24-hour gloss", gloss: clock, draft: clock } : finding;
    const id = [...item.ids].sort(order).find((id) => usedIds.get(id) === 1);
    const key = id ?? `${edition}:pair:${createHash("sha256").update(k).digest("hex").slice(0, 20)}`;
    scored.push({ ...item, ...result, key });
  }
  const hits = scored.filter(({ score }) => score >= 1).sort((a, b) =>
    b.score - a.score || Number(!a.surfaces.has("road")) - Number(!b.surfaces.has("road"))
    || Number(!a.draft) - Number(!b.draft) || order(a.target, b.target) || order(a.shown, b.shown));
  const checkedBySurface: Record<string, number> = {};
  for (const item of scored) for (const surface of item.surfaces) checkedBySurface[surface] = (checkedBySurface[surface] ?? 0) + 1;
  const summary = {
    edition, variety, manifest: manifestPath, courseAvailable: existsSync(course), definitions: definitions.length,
    roadAndSea: { phrases: phraseCounts, words: counts }, other: fixedCounts, courseCards: exportCounts,
    checked: scored.length, checkedBySurface, alignedDeck, skippedComposition,
    scores: Object.fromEntries([0, 1, 2, 3].map((n) => [n, scored.filter(({ score }) => score === n).length])),
    draftsMissing: hits.filter(({ draft }) => !draft).length,
  };
  return { scored, hits, summary, fastProblems: [...fastProblems] };
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv.includes("--write")) {
    const reviewRoot = join(dirname(root), "wt-mh");
    const pcRoot = join(dirname(root), "wt-pc");
    if (root !== pcRoot) {
      const child = spawnSync(process.execPath, ["--import", "tsx", "tools/context-tags.ts", "--write"], {
        cwd: pcRoot, stdio: "inherit",
      });
      if (child.status !== 0) throw child.error ?? new Error("The Puerto Colibrí context generator failed.");
      return;
    }
    const editions: Edition[] = ["mh", "pc-en", "pc-lt"];
    const audit = await auditContext({ edition: "pc-lt", variety: "default", scope: "content" });
    const reports = Object.fromEntries(editions.map((edition) => {
      const checkout = edition === "mh" ? reviewRoot : join(dirname(root), "wt-pc");
      return [edition, writeContextTags(checkout, edition, contextPair, tokens,
        edition === "pc-lt" ? audit.scored : undefined)];
    }));
    writeTagList(reviewRoot, reports);
    return;
  }
  const opts = args(argv.filter((arg) => arg !== "--report"));
  const { edition, variety } = opts;
  const { hits, summary } = await auditContext(opts);
  const out = join(root, ".b32");
  mkdirSync(out, { recursive: true });
  const suffix = variety === "default" ? edition : `${edition}-${variety}`;
  if (!argv.includes("--report")) writeFileSync(join(out, `candidates-${suffix}.tsv`),
    [["score", "key", "surfaces", "target", "shown", "gloss", "reason", "draft_hint", "src"].join("\t"), ...hits.map(marshal)].join("\n") + "\n");
  writeFileSync(join(out, `counts-${suffix}-current.json`), JSON.stringify(summary, null, 2) + "\n");
  console.log(JSON.stringify(summary, null, 2));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
}
