/**
 * Audit standalone phrase pairs and regenerate the reviewed context registries.
 * From either b32 worktree: node --import tsx tools/context-tags.ts --write
 * Add --report to the audit to write current pool counts without overwriting the review inputs.
 * Review follow-up: node --import tsx tools/context-tags.ts --review mh|pc-en|pc-lt
 * PC review runs use wt-pc as cwd and this script by absolute path. Outputs use this checkout's .b32.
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
import { fileURLToPath, pathToFileURL } from "node:url";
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
  (process.argv.includes("--review") ? prepareReview(process.argv[process.argv.indexOf("--review") + 1] as Edition) : main()).catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
}


// Review work uses the existing audit as input and reads both game checkouts.
// All review artifacts are written below the current checkout's .b32 directory.
type Candidate = { score: string; key: string; surfaces: string; target: string; shown: string; gloss: string;
  reason: string; draft_hint: string; src: string };
type LemmaEvidence = { target: string; shown: string; base: string; slot: string; sit: string; plural: boolean;
  female: boolean; unit: boolean; case: string; declined: boolean; gender?: string };
type ReviewBundle = { edition: Edition; candidates: Candidate[]; entities: LemmaEvidence[];
  singleCards: { target: string; shown: string; src: string }[];
  gates: { key: string; hear: string | null; kind: string; allowed: boolean }[];
  observed?: { target: string; source: string; shown: string }[]; properNames?: string[];
  deck: { id: string; f: string; p: string; gloss: string; signal: string; draft: string }[] };
function readTsv(path: string): Candidate[] {
  const [header, ...lines] = readFileSync(path, "utf8").trimEnd().split("\n");
  const columns = header.split("\t");
  return lines.map((line) => Object.fromEntries(line.split("\t").map((value, i) => [columns[i], value])) as Candidate);
}
async function prepareReview(edition: Edition) {
  if (!["mh", "pc-en", "pc-lt"].includes(edition)) throw new Error("Use --review mh|pc-en|pc-lt");
  if (process.argv.includes("--cached")) {
    await Promise.resolve();
    writeReviewFiles(read<ReviewBundle>(join(root, ".b32", `review-evidence-${edition}.json`)));
    return;
  }
  const game = edition === "mh" ? root : resolve(root, "../wt-pc");
  process.env.EDITION = process.env.VITE_EDITION = edition === "mh" ? "en" : "es";
  process.env.LEARNER = process.env.VITE_LEARNER = edition === "pc-lt" ? "lt" : "";
  if (edition !== "mh") await import(pathToFileURL(join(game, "tools/edition-hook.mjs")).href);
  const source = <T>(file: string): Promise<T> => import(pathToFileURL(join(game, "src", file)).href);
  const [{ SITUATIONS }, { compose }, { NPCS }, morphology, cards, forms, kinds, selection] = await Promise.all([
    source<{ SITUATIONS: SituationDef[] }>("content/situations/index.ts"), source<typeof import("../src/convo/compose")>("convo/compose.ts"),
    source<typeof import("../src/content/npcs")>("content/npcs.ts"), source<typeof import("../src/convo/lt-morph")>("convo/lt-morph.ts"),
    source<typeof import("../src/state/cards")>("state/cards.ts"), source<typeof import("../src/game/road/wordForms")>("game/road/wordForms.ts"),
    source<typeof import("../src/game/road/wordKinds")>("game/road/wordKinds.ts"), source<typeof import("../src/game/road/selection")>("game/road/selection.ts"),
  ]);
  const candidates = readTsv(join(game, ".b32", `candidates-${edition}.tsv`));
  const properNames = new Set<string>(Object.values(NPCS).flatMap((npc) => npc.name.split(/\s+/)));
  const entities: LemmaEvidence[] = [], singles = new Map<string, { target: string; shown: string; src: string }>();
  const byId = new Map(SITUATIONS.map((sit) => [sit.id, sit]));
  const formMap = new Map(SITUATIONS.map((sit) => [sit.id, new forms.RoadWordForms(Object.values(sit.entities ?? {}).flat(), [])]));
  for (const sit of SITUATIONS) {
    for (const [slot, list] of Object.entries(sit.entities ?? {})) for (const e of list) {
      for (const spec of [e.lt, e.ltF, e.ltPl, e.ltPlF]) if (spec) {
        for (const form of spec.split(/\s*\|\s*/).flatMap(morphology.parseForms)) {
          for (const name of form.match(/\p{Lu}[\p{L}\p{N}'’-]*(?:\s+\p{Lu}[\p{L}\p{N}'’-]*)*/gu) ?? []) properNames.add(name);
        }
      }
      for (const [target, helper, plural, female] of [
        [e.en, e.lt, false, false], [e.en, e.ltF, false, true], [e.pl, e.ltPl, true, false], [e.pl, e.ltPlF, true, true],
      ] as const) {
        if (!target || !helper || edition === "pc-en") continue;
        const targets = target.split(/\s*\|\s*/), helpers = helper.split(/\s*\|\s*/);
        if (targets.length !== helpers.length) continue;
        const baseHelpers = (female ? e.ltF ?? e.lt : e.lt).split(/\s*\|\s*/).map((v) => morphology.parseForms(v)[0]);
        const unitForms = helpers.map(morphology.parseForms);
        const record = (t: string, hs: string[], base: string, unit: boolean) => {
          if (tokens(t).length !== 1) return;
          for (const [i, h] of hs.entries()) entities.push({ target: t, shown: h, base, slot, sit: sit.id, plural, female, unit, case: morphology.CASES[i], declined: helper.includes("/") });
        };
        if (targets.length === 1) record(target, morphology.CASES.map((_, i) => unitForms.map((u) => u[i]).join(" ")),
          baseHelpers.join(" "), false);
        else targets.forEach((t, i) => record(t, unitForms[i], baseHelpers[i] ?? unitForms[i][0], true));
      }
    }
    const lookup = new Map(Object.values(sit.entities ?? {}).flat().map((e) => [e.id, e]));
    const npc = NPCS[sit.npc];
    const render = (s: SentSrc, src: string, learner: boolean, vars = {}) => {
      for (const gender of ["f", "m"] as const) {
        try {
          const sentence = compose(s, { name: "Tomas", surname: "Mikalauskas", ...vars }, { look: (id) => lookup.get(id),
            speaker: learner ? gender : npc?.gender ?? "f", addressee: learner ? npc?.gender ?? "f" : gender, formal: !npc?.informal });
          if (/[{}…]/.test(sentence.en) || sentence.units.some((u) => !u.en)) continue;
          for (let i = 0; i < sentence.units.length; i++) {
            const input = cards.unitInput(sentence, i, sit.id);
            if (input && tokens(input.en).length === 1) singles.set(pair(input.en, input.lt),
              { target: input.en, shown: input.lt, src });
          }
        } catch { /* Value-dependent lines need a concrete game save. */ }
      }
    };
    for (const [key, lines] of Object.entries(sit.lines)) lines.forEach((line, i) => render(line, `${sit.id}#${key}[${i + 1}]`, false));
    for (const [key, group] of Object.entries(sit.hints)) for (const item of group.items) {
      const available = group.slot ? sit.entities?.[group.slot] ?? [] : [];
      if (!available.length) render(item.s, `${sit.id}#${key}.${item.id}`, true);
      else for (const e of available) if (!item.only || item.only(e)) render(item.s, `${sit.id}#${key}.${item.id}`, true, { X: e.id });
    }
  }
  const gates = candidates.filter((r) => tokens(r.target).length === 1).map((r) => {
    const id = r.src.split("#")[0], sit = byId.get(id);
    const marked = sit ? kinds.entityKinds(sit).get(norm(r.target)) : undefined;
    const kind = kinds.hearKind(r.target, r.shown, kinds.kindOf(r.target, false, sit ? kinds.entityKinds(sit) : undefined));
    const wordForms = formMap.get(id);
    const hear = wordForms?.hear(r.target, r.shown, kind, true) ?? null;
    const proper = marked?.proper || wordForms?.isName(r.target);
    const allowed = !!kind && selection.allowedWord({ en: r.target, lt: r.shown, kind,
      proper, family: marked?.topic, lemma: marked?.lemma }, hear ?? r.shown);
    return { key: r.key, hear, kind: kind?.role ?? "unknown", allowed };
  });
  const deckFile = edition === "mh" ? "content/phrases/phrase-game.mh.json" : `editions/es/content/phrases/phrase-game.${edition}.json`;
  const deck = read<{ items: Phrase[] }>(join(game, "src", deckFile)).items;
  const course = join(homedir(), "claude-work", edition === "mh" ? "fluent-steps" : edition === "pc-en" ? "spanish-master-english" : "spanish-master");
  const cache = new Map<string, CourseLine[]>();
  const observed = await observeReviewGates(game, source);
  const bundle: ReviewBundle = { edition, candidates, entities, singleCards: [...singles.values()], gates, observed, properNames: [...properNames],
    deck: deck.map((p) => {
      const row = candidates.find((r) => r.target === p.f && r.shown === p.p);
      const ev = courseEvidence(course, p, cache);
      return { id: p.id, f: p.f, p: p.p, gloss: ev[0]?.units.map((u) => u.lt).join(" | ") ?? "",
        signal: row?.reason ?? "", draft: row?.draft_hint ?? "" };
    }) };
  if (process.argv.includes("--cache")) writeFileSync(join(root, ".b32", `review-evidence-${edition}.json`), JSON.stringify(bundle));
  writeReviewFiles(bundle);
}

type LemmaRow = { key: string; surfaces: string; target: string; shown: string; base: string; pos: string;
  confidence: "high" | "low"; note: string };
type ReviewRow = { class: "fair" | "context"; key: string; surfaces: string; target: string; shown: string;
  draft_hint: string; why: string };
const dictionarySingular: Record<string, string> = {
  "vaistai nuo rėmens": "vaistas nuo rėmens", krapai: "krapas", čiobreliai: "čiobrelis", šokiai: "šokis", "vaizdo žaidimai": "vaizdo žaidimas",
  statybos: "statyba", atlyginimai: "atlyginimas", pardavimai: "pardavimas", pleistrai: "pleistras", kiaušiniai: "kiaušinis", užkandžiai: "užkandis", daržovės: "daržovė", skausmai: "skausmas",
  suaugusieji: "suaugusysis", suaugę: "suaugęs", mėsainiai: "mėsainis", saldainiai: "saldainis", kortelės: "kortelė",
  vaikai: "vaikas", laiškiniai: "laiškinis", "laiškiniai česnakai": "laiškinis česnakas", sausainiai: "sausainis",
  kruasanai: "kruasanas", suknelės: "suknelė", laiškai: "laiškas", gėlės: "gėlė", draugai: "draugas",
  bulvytės: "bulvytė", vaisiai: "vaisius", žaidimai: "žaidimas", dovanos: "dovana", anūkai: "anūkas",
  sąskaitos: "sąskaita", striukės: "striukė", raktai: "raktas", latės: "latė", pastilės: "pastilė", vaistai: "vaistas",
  susitikimai: "susitikimas", filmai: "filmas", skaičiai: "skaičius", "pokalbiai akis į akį": "pokalbis akis į akį",
  svogūnai: "svogūnas", tėvai: "tėvas", petražolės: "petražolė", pipirai: "pipiras", nuotraukos: "nuotrauka",
  augalai: "augalas", bulvės: "bulvė", pristatymai: "pristatymas", prioritetai: "prioritetas", čekiai: "čekis",
  giminaičiai: "giminaitis", ataskaitos: "ataskaita", šalikai: "šalikas", sėklos: "sėkla", senjorai: "senjoras",
  batai: "batas", įgūdžiai: "įgūdis", skaidrės: "skaidrė", sportbačiai: "sportbatis", studentai: "studentas",
  rankšluosčiai: "rankšluostis", furgonėliai: "furgonėlis", vitaminai: "vitaminas", pasivaikščiojimai: "pasivaikščiojimas",
  kelionės: "kelionė", makaronai: "makaronas", paltai: "paltas", drabužiai: "drabužis", avokadai: "avokadas",
  vandenys: "vanduo", maišeliai: "maišelis", pakeliai: "pakelis", buteliai: "butelis", visureigiai: "visureigis",
  telefonai: "telefonas", "čili pipirai": "čili pipiras", "šokoladiniai saldainiai": "šokoladinis saldainis",
  šokoladukai: "šokoladukas", "saldžios bandelės": "saldi bandelė", daiktai: "daiktas", butai: "butas", dantys: "dantis",
  spurgos: "spurga", žvaigždės: "žvaigždė", pupelės: "pupelė", krekeriai: "krekeris", katės: "katė",
  "vidutinės klasės automobiliai": "vidutinės klasės automobilis", laimai: "laimas", lagaminai: "lagaminas", mangai: "mangas",
  obuoliai: "obuolys", "traškūs blynų vyniotiniai": "traškus blynų vyniotinis", apelsinai: "apelsinas", kepiniai: "kepinys",
  "įdarytos tortilijos": "įdaryta tortilija", "tortilijos su kiaušiniu": "tortilija su kiaušiniu", papajos: "papaja",
  pomidorai: "pomidoras", įkandimai: "įkandimas", pitajos: "pitaja", ananasai: "ananasas", bananai: "bananas",
  planai: "planas", svetainės: "svetainė", kvitai: "kvitas", ištekliai: "išteklius", "gazuoti gėrimai": "gazuotas gėrimas",
  griuvėsiai: "griuvėsis", "pūstos tortilijos": "pūsta tortilija", basutės: "basutė", žygiai: "žygis", skrybėlės: "skrybėlė",
  sumuštiniai: "sumuštinis", lentos: "lenta", takai: "takas", tortilijos: "tortilija", kostiumėliai: "kostiumėlis",
  baladės: "baladė", prekystaliai: "prekystalis", "vaistai nuo peršalimo": "vaistas nuo peršalimo",
};
const pluralOnly = new Set("kelnės|durys|kopėčios|šachmatai|pusryčiai|sultys|džinsai|marškinėliai|marškiniai|šortai|grynieji|ryžiai|ledai|salotos|jūros gėrybės|finansai".split("|"));
const adjectiveBase: Record<string, string> = {
  juodoji: "juodas", juodieji: "juodas", žalioji: "žalias", žalios: "žalias", žalia: "žalias", raudona: "raudonas",
  raudonasis: "raudonas", raudoni: "raudonas", baltasis: "baltas", balta: "baltas", mėlyna: "mėlynas", geltona: "geltonas",
  atviros: "atviras", dietinė: "dietinis", socialinė: "socialinis", rami: "ramus", gera: "geras", vaikiška: "vaikiškas",
  einamoji: "einamasis", taupomoji: "taupomasis", cinamoninė: "cinamoninis", klasikinė: "klasikinis", dvivietė: "dvivietis",
  vienvietė: "vienvietis", filtruota: "filtruotas", elektroninė: "elektroninis", česnakinė: "česnakinis", ledinė: "ledinis",
  šalta: "šaltas", mėnesinė: "mėnesinis", paprasta: "paprastas", reguliarūs: "reguliarus", keptos: "keptas",
  rūkyta: "rūkytas", skaudanti: "skaudantis", varvanti: "varvantis", užgulta: "užgultas", tualetinis: "tualetinis",
  kompiuteriniai: "kompiuterinis", aiškesni: "aiškesnis", trumpesni: "trumpesnis", archeologinė: "archeologinis",
  gaivūs: "gaivus", gaivus: "gaivus", saldūs: "saldus", kepta: "keptas", žmogiškieji: "žmogiškasis",
  "ant grotelių keptos": "ant grotelių keptas", "ant grotelių kepta": "ant grotelių keptas", "kepta duobėje": "keptas duobėje",
};
const adjectiveWords = new Set("black white red blue green gray grey yellow orange pink purple brown beige small big large medium new old good open closed single double social electronic classical Italian regular checking savings friendly hot iced still sparkling whole skim plastic soft compact local vegetarian clear shorter clearer cold light normal chico chica pequeño pequeña grande mediano mediana nuevo nueva rojo roja tinto negra negro blanco blanca verde azul amarillo amarilla abierta abierto tranquilo tranquila entera natural mineral fría frío caliente cortas claras fresca frescas dulce dulces oral humanos arqueológica italiana vegetariana rojos frescas fritas next upset medium-rare medium-well well-done cinnamon garlic grilled roasted smoked stuffy sore runny drip diet child video".toLowerCase().split(" "));
const pronounForms: Record<string, string> = {
  manęs: "aš", man: "aš", mane: "aš", manimi: "aš", manyje: "aš", tavęs: "tu", tau: "tu", tave: "tu", tavimi: "tu", tavyje: "tu",
  jo: "jis", jam: "jis", jį: "jis", juo: "jis", jame: "jis", jos: "ji", jai: "ji", ją: "ji", ja: "ji", joje: "ji",
  mūsų: "mes", mums: "mes", mus: "mes", mumis: "mes", mumyse: "mes", jūsų: "jūs", jums: "jūs", jus: "jūs", jumis: "jūs", jumyse: "jūs",
  jų: "jie", jiems: "jie", juos: "jie", jais: "jie", juose: "jie", joms: "jos", jas: "jos", jomis: "jos", jose: "jos",
  šio: "šis", šiam: "šis", šį: "šis", šiuo: "šis", šiame: "šis", šios: "ši", šiai: "ši", šią: "ši", šia: "ši", šioje: "ši",
  to: "tas", tam: "tas", tą: "tas", tuo: "tas", tame: "tas", tos: "ta", tai: "ta", tų: "tie", tiems: "tie", tuos: "tie", tais: "tie",
  ko: "kas", kam: "kas", ką: "kas", kuo: "kas", kame: "kas", kurio: "kuris", kuriam: "kuris", kurį: "kuris", kuriuo: "kuris", kuriame: "kuris",
  kuriai: "kuri", kurią: "kuri", kuria: "kuri", kurioje: "kuri", kažko: "kažkas", kažkam: "kažkas", kažką: "kažkas", kažkuo: "kažkas",
};
const pronounTargets = new Set("i me you he him she her we us they them it this that these those who what which something myself yourself himself herself itself ourselves themselves yo tú usted ustedes él ella nosotros nosotras ellos ellas esto eso este esta ese esa quién qué cuál alguno alguna alguien algo lo la le se me te nos les".split(" "));
const properHintNames = new Map<string, string>();
const oneWord = (text: string) => !/\s/.test(text.trim()) && tokens(text).length > 0;
const fastSurface = (surfaces: string) => surfaces.split(",").some((s) => /^(?:road|sea)(?:-|$)|^(?:gofish|loteria|loteria-verse|stones|gym|surf|pool|billiards-|barista-tray)/.test(s));
const withoutMarks = (text: string) => text.replace(/^[„“”"¿¡]+|[„“”".!?,:;]+$/gu, "").trim();
function shortHint(text: string, target: string) {
  const proper = new Map<string, string>();
  for (const captured of text.match(/\b(?:[A-Z][\p{L}'’-]*)(?:\s+[A-Z][\p{L}'’-]*)*/gu) ?? []) {
    const word = captured.replace(/^(?:Aš|Kalba|Vardu|Pavarde|Skambina|Siuntinys|Užsakymas|Jis|Under)\s+/u, "");
    if (/^(?:I|I'm|I'll|I'd|I've|The|A|An|To|Of|In|At|On|For|With|From|And|But|It|This|That|What|Which|Who|Where|When|How|Why|Yes|No|My|Your|You|We|They|He|She|Man|Jūs|Tu|Tai|Ar|Kas|Ką|Kur|Kaip|Labas|Gerai|Žinoma|Prašom|Nėra|Aš|Su|Į|Iš|Be|Tik|Štai|Gal|O|Ne)$/u.test(word)) continue;
    if (/(?:Puerto|Colibrí|Miller|Ryan|Tomas|Maple|Harbor|Sunny|Cup|Apple|Google|Pay|Brotecito|Jorge|Karla|Montes|Paty|Sofía|Yucatán|Ernesto|Gilberto|Pancho|JAV|CURP)/u.test(word)) proper.set(word.toLowerCase(), word);
  }
  let result = withoutMarks(text).replace(/[„“”"]/g, "").replace(/\s*\([^)]*\)?/g, "").replace(/\s+/g, " ").toLowerCase();
  for (const [word, spelling] of properHintNames) {
    if (/^(?:aš|tu|jis|ji|mes|jūs|tai|kalba|vardu|pavarde|nakties|skambina|siuntinys|užsakymas|naujas|išsaugoti|under|don|flat white)$/.test(word)) continue;
    // Codes and IT are not permission to capitalize ordinary pronouns/contractions.
    if (/^\p{Lu}{1,3}$/u.test(spelling) && !new RegExp(`(?<![\\p{L}])${spelling}(?![\\p{L}])`, "u").test(text)) continue;
    result = result.replace(new RegExp(`(?<![\\p{L}])${word.replace(/[.*+?^$()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "gu"), spelling);
  }
  for (const [word, spelling] of proper) result = result.replaceAll(word, spelling);

  const punctuation = target.match(/[.!?…]+(?=["”’')\]]*$)/u)?.[0] ?? "";
  return result.replace(/[.!?…]+$/g, "") + punctuation;
}
function dictionaryLemma(row: Candidate, bundle: ReviewBundle, index: Map<string, LemmaEvidence[]>): LemmaRow | null {
  if (bundle.edition === "pc-en" || !oneWord(row.target)) return null;
  const t = norm(row.target), shown = norm(row.shown), firstSit = row.src.split("#")[0];
  if (t === "good" && shown === "gerai" || t === "green" && shown.startsWith("laiškin")) return null;
  let choices = index.get(pair(t, shown)) ?? [];
  const localChoices = choices.filter((e) => e.sit === firstSit);
  if (localChoices.length) choices = localChoices;
  const nominative = choices.some((e) => !e.unit && e.declined && e.case === "nom" && norm(e.shown) === shown);
  if (nominative) return null;
  choices = choices.filter((e) => e.case !== "nom" && norm(e.base) !== shown);
  const pronoun = pronounTargets.has(t) ? pronounForms[shown] : undefined;
  if (!choices.length && !pronoun && row.reason !== "isolated noun uses sentence case") return null;
  // Clock-hour ordinals and a lexicalized noun's modifier need expression review.
  if (/^(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)$/.test(t)) return null;
  const authoredBase = norm(row.draft_hint);
  const chosen = choices.find((e) => norm(e.base) === authoredBase && !e.plural)
    ?? choices.find((e) => !e.plural && !e.female && !e.unit) ?? choices.find((e) => !e.plural) ?? choices[0];
  let base = pronoun ?? chosen?.base ?? withoutMarks(row.draft_hint);
  if (!base || /[()|]/.test(base)) return null;
  let pos = pronoun ? "pronoun" : adjectiveWords.has(t) || !chosen?.unit && /^(?:color|size|material|temp|doneness)$/.test(chosen?.slot ?? "") || adjectiveBase[norm(base)] ? "adjective" : "noun";
  if (/^(?:vaikas|česnakas|peršalimas|visureigis|vienatūris|saldainis|saldumynas)$/.test(norm(base))
    || /(?:dydis|muzika|automobilis)$/.test(norm(base))) pos = "noun";
  if (t === "tomorrow") { base = "rytojus"; pos = "noun"; }
  if (t === "mañana" && shown.startsWith("rytoj")) { base = "rytojus"; pos = "noun"; }
  const previous = base;
  base = dictionarySingular[norm(base)] ?? base;
  if (/^(?:xl|l|m|s) dydis$/i.test(base)) base = base.split(" ")[0].toUpperCase() + " dydis";
  // Grammatical Spanish feminine agreement alone does not make the Lithuanian
  // dictionary adjective feminine (leche entera -> nenugriebtas [pienas]).
  const feminineTarget = bundle.edition === "pc-lt" && /^(?:embarazada|embarazadas|soltera|solteras|cansada|cansadas|enferma|enfermas)$/.test(t);
  if (pos === "adjective") {
    if (t === "claras") base = "aiškus";
    if (t === "cortas") base = "trumpas";
    base = adjectiveBase[norm(base)] ?? base;
    if (feminineTarget && /as$/.test(base)) base = base.slice(0, -2) + "a";
    else if (feminineTarget && /is$/.test(base)) base = base.slice(0, -2) + "ė";
    else if (feminineTarget && /us$/.test(base)) base = base.slice(0, -2) + "i";
  }
  if (norm(base) === shown) return null;
  const distinct = new Set(choices.map((e) => norm(e.base)));
  if (pos === "adjective" && /^(?:atviras|atvira|gaivus|gaivi|keptas|kepta)$/.test(shown) && norm(base) !== shown) return null;
  const genderAmbiguous = pos === "adjective" && !feminineTarget || chosen?.slot.startsWith("job") && distinct.size > 1;
  const confidence = !chosen && !pronoun || chosen?.unit || chosen?.slot.startsWith("job") && distinct.size > 1 ? "low" : "high";
  const gate = bundle.gates.find((g) => g.key === row.key);
  const normalization = !!gate?.allowed && norm(gate.hear ?? "") === norm(base) && norm(base) !== shown;
  const observed = bundle.observed?.some((o) => norm(o.target) === t && norm(o.source) === shown && (norm(o.shown) === norm(base) || t === "tomorrow" && norm(o.shown) === "rytoj"));
  let status = observed ? `road/sea already base ${t === "tomorrow" ? "rytoj (adverb); noun lemma rytojus" : base}` : normalization ? `source hearLt restores ${base}; not observed baseline` : gate?.hear === null ? "road/sea listening suppresses source unit"
    : bundle.edition === "pc-lt" ? "PC hearLt unchanged; extracted units skipped" : gate && !gate.allowed ? "road/sea selection rejects source" : "road/sea base not verified";
  if (observed && /(^|,)(road|sea)(,|$)/.test(row.surfaces)) status += "; oblique also reachable";
  const notes = [status];
  if (/^(?:claras|cortas)$/.test(t)) notes.push("comparative borrowed from adjacent más");
  if (pluralOnly.has(norm(base))) notes.push("plural-only in this sense");
  else if (norm(previous) !== norm(base) && pos === "noun") notes.push("dictionary singular");
  if (genderAmbiguous) notes.push(pos === "adjective" ? "gender ambiguous; masculine default" : "gender ambiguous in source");
  if (feminineTarget && pos === "adjective") notes.push("target feminine person");
  else if (bundle.edition === "pc-lt" && pos === "adjective" && /(?:a|as)$/.test(t)) notes.push("Spanish feminine agreement; masculine lemma");
  if (chosen?.unit) notes.push("compound-unit meaning; verify alone");
  if (pronoun && /^(?:me|him|her|us|them|lo|la|le|se|te|nos|les)$/.test(t)) notes.push("target object form; replacement needs review");
  return { key: row.key, surfaces: row.surfaces, target: row.target, shown: row.shown, base, pos, confidence,
    note: notes.join("; ") + `; ${row.src.split("; ")[0]}` };
}

const tuWords: Record<string, string> = {
  įnešite: "įneši", išsinešite: "išsineši", pažįstate: "pažįsti", juokaujate: "juokauji", paragavote: "paragavai", klausėte: "klausei", ketinate: "ketini", įsivaizduojate: "įsivaizduoji", netenkate: "netenki", veikiate: "veiki", sukate: "suki", pereinate: "pereini", paskambinote: "paskambinai", padirbėjote: "padirbėjai", skambinate: "skambini", neinate: "neini",
  priimate: "priimi", atsiimate: "atsiimi", įsikuriate: "įsikuri", atrodote: "atrodai", mėgstate: "mėgsti",
  ieškote: "ieškai", radote: "radai", atskridote: "atskridai", laukėte: "laukei", skyrėte: "skyrei", atsikraustėte: "atsikraustei",
  lankėtės: "lankeisi", vėluojate: "vėluoji", važiuojate: "važiuoji", siųnčiate: "siunti", siunčiate: "siunti",
  vežate: "veži", vartojate: "vartoji", kosite: "kosi", sutinkate: "sutinki", grąžinate: "grąžini", girdite: "girdi",
  gersite: "gersi", parduodate: "parduodi", paruošiate: "paruoši", palikote: "palikai", užsukote: "užsukai",
  jūs: "tu", jūsų: "tavo", jums: "tau", jus: "tave", jumis: "tavimi", jumyse: "tavyje",
  esate: "esi", buvote: "buvai", būsite: "būsi", būtumėte: "būtum", galite: "gali", galėtumėte: "galėtum",
  turite: "turi", turėjote: "turėjai", norite: "nori", norėtumėte: "norėtum", žinote: "žinai", nežinote: "nežinai",
  dirbate: "dirbi", gyvenate: "gyveni", kalbate: "kalbi", atvykote: "atvykai", vykstate: "vyksti", skrendate: "skrendi",
  sakote: "sakai", sakėte: "sakei", supratote: "supratai", suprantate: "supranti", matote: "matai", matėte: "matei",
  skaitote: "skaitai", žiūrite: "žiūri", valgote: "valgai", geriate: "geri", valgėte: "valgei", gėrėte: "gėrei",
  manote: "manai", laikotės: "laikaisi", jaučiatės: "jautiesi", ruošiatės: "ruošiesi", grįžote: "grįžai",
  einate: "eini", atėjote: "atėjai", pirkote: "pirkai", pirkotei: "pirkai", pamatėte: "pamatei", davėte: "davei",
  atleiskite: "atleisk", prašote: "prašai", prašom: "prašom", laikykitės: "laikykis", sėskite: "sėsk", sėskitės: "sėskis",
  prisėskite: "prisėsk", atneškite: "atnešk", padėkite: "padėk", padėkitei: "padėk", pasakykite: "pasakyk",
  duokite: "duok", imkite: "imk", eikite: "eik", ateikite: "ateik", nueikite: "nueik", užeikite: "užeik",
  palaukite: "palauk", parodykite: "parodyk", perskaitykite: "perskaityk", klausykite: "klausyk", klausykitės: "klausykis",
  atsiųskite: "atsiųsk", skambinkite: "skambink", nesijaudinkite: "nesijaudink", nesijaudinkit: "nesijaudink",
  atsisėskite: "atsisėsk", nusiimkite: "nusiimk", pasirašykite: "pasirašyk", patikrinkite: "patikrink", pažiūrėkite: "pažiūrėk",
};
function naturalReviewHint(text: string, target: string, edition: Edition) {
  const clean = text.replace(/\s*\((?:lit\.|pažod\.|pažodžiui)[^)]*\)?/giu, "");
  const pluralAddress = /\b(?:ustedes|vosotros|vosotras)\b|\b\p{L}+(?:áis|éis)\b|\bse les ofrece\b/iu.test(target);
  const tu = edition === "pc-en" || pluralAddress ? clean : clean.replace(/\p{L}+/gu, (word) => {
    const lower = word.toLowerCase();
    const fixed = tuWords[lower];
    if (fixed) return fixed;
    if (/kite$/.test(lower)) return lower.slice(0, -3);
    if (/kitės$/.test(lower)) return lower.slice(0, -5) + "kis";
    if (/tumėte$/.test(lower)) return lower.slice(0, -3);
    if (/site$/.test(lower)) return lower.slice(0, -2);
    if (/jote$/.test(lower)) return lower.slice(0, -4) + "jai";
    if (/jėtės$/.test(lower)) return lower.slice(0, -5) + "jaisi";
    return word;
  });
  const draft = shortHint(tu, target).replace(/\b(?:to-the-right|to-the-left|see-you-later|should-we-meet|we'll-see-each-other|we-see-each-other|another-time|it's-nothing|I-load)\b/gi,
    (compound) => compound.replaceAll("-", " "));

  return edition === "pc-en" ? draft.replace(/(?<!\p{L})i(?!\p{L})/gu, "I").replace(/(?<!\p{L})i(['’])/gu, "I$1") : draft;
}
function expressionReview(row: Candidate, edition: Edition): ReviewRow {
  const t = norm(row.target), h = norm(row.shown), lt = edition !== "pc-en";
  const result = (classification: "fair" | "context", why: string, literal?: string): ReviewRow => ({
    class: classification, key: row.key, surfaces: row.surfaces, target: row.target, shown: row.shown,
    draft_hint: literal === "DROP?" ? literal : naturalReviewHint(literal ?? row.shown, row.target, edition), why,
  });
  rememberProperNames(row.target, row.shown);
  properHintNames.delete("flat white");
  const override = manualDecisions.get(pair(row.target, row.shown));
  if (override) return result(override[0], override[2], override[1]);
  const context = (why: string, literal: string) => result("context", why, literal);
  const fair = (why = "Usual idiomatic equivalent", literal?: string) => result("fair", why, literal);
  if (row.reason === "isolated question inherits Lithuanian case") {
    return context("Question inherits sentence case", row.draft_hint);
  }
  if (row.reason === "Spanish preposition omitted in isolated question") {
    return context("Preposition or extra action changes meaning", row.draft_hint);
  }
  if (edition === "mh") {
    if (t === "have a seat" && h === "prisėsti") return context("Imperative becomes infinitive", "prisėsk");
    if (t.endsWith("got it") && /užsirašiau/.test(h)) return context("Understanding becomes recording information", row.shown.replace(/užsirašiau/giu, "supratau"));
    if (/^(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)$/.test(t) && (row.reason === "isolated noun uses sentence case" || /^(?:pirm|antr|treč|ketvirt|penkt|šešt|septint|aštunt|devint|dešimt)/.test(h) && !/^(?:dešimt|vienuolika|dvylika)$/.test(h))) {
      const numbers: Record<string, string> = { one: "vienas", two: "du", three: "trys", four: "keturi", five: "penki", six: "šeši", seven: "septyni", eight: "aštuoni", nine: "devyni", ten: "dešimt", eleven: "vienuolika", twelve: "dvylika" };
      return context("Cardinal inherits clock-hour ordinal", numbers[t]);
    }
    if (t === "got it" && /(?:užsiraš|atspėj)/.test(h)) return context("Adds recording or guessing action", "supratau");
    if (t === "got it" && h === "supratote" && !row.target.endsWith("?")) return context("Changes grammatical person", "supratau");
    if (t === "green" && h.startsWith("laiškin")) return context("Compound meaning lost without noun", "žalias");
    if (t === "a bit" && h === "nė kiek") return context("Adds negative polarity", "truputį");
    if (t === "get started" && /ruoš/.test(h)) return context("Adds preparation action", "pradėti");
    if (t === "is fine" && h === "irgi") return context("Drops predicate meaning", "tinka");
    if (t === "how much" && h === "kokia") return context("Quantity becomes qualitative pronoun", "kiek");
    if (t === "right now" && h === "kol kas") return context("Now becomes for now", "dabar pat");
    if (t === "at all" && h === "ne") return context("Negation replaces the intensifier", "visai");
    if (t === "to go" && /^(?:keliauti|nueiti|nuvažiuoti|nuvykti|važiuoti)$/.test(h)) return fair("Established movement sense");
    if (t === "to go" && row.target !== "to-go" && !/^(?:išsinešti|eiti)$/.test(h)) return context("Supplies sentence-specific action", "eiti");
    if (t === "warmed up" && /pašildytą/.test(h)) return context("Participle inherits object case", "pašildytas");
    if (t === "ice cold" && h === "lediniai") return context("Adjective inherits plural referent", "ledinis");
    if (t === "let me get" && h === "atnešiu") return context("Adds bringing action", "leisk man paimti");
    if (t === "nothing right now" && /neskait/.test(h)) return context("Adds reading action", "dabar nieko");
    if (t === "see you out here" && /bang/.test(h)) return context("Adds waves as location", "pasimatysime čia lauke");
    if (t === "a cat is fine" && /laikyti/.test(h)) return context("Adds permission to keep cat", "katė tinka");
    if (t === "solid food is fine" && /vežtis/.test(h)) return context("Adds transport permission", "kietas maistas tinka");
    if (t === "no lights at all" && /nedega/.test(h)) return context("Adds a lighting predicate", "visai jokių šviesų");
    if (t === "yes two is fine" && /valand/.test(h)) return context("Supplies time and ordinal", "taip, du tinka");
    if (t === "it's to go" && /išsinešiu/.test(h)) return context("Changes subject to speaker", "tai išsinešti");
    if (t === "no" && h === "be") return context("Negation becomes a preposition", "ne");
    if (t === "sorry not in lithuanian" && /neturime/.test(h)) return context("Adds availability predicate", "atsiprašau, ne lietuviškai");
    if (t === "i'm learning the ropes") return fair("Usual figurative meaning", "mokausi naudotis virvėmis");
    if (/^my (?:aunt|brother|cousin|dad|daughter|family|friend|friends|grandchildren|kids|mom|parents|relatives|sister|son|uncle)$/.test(t)) return fair("Nominative phrase already matches target");
    if (row.reason === "isolated noun uses sentence case" && !oneWord(row.target)) {
      const names: Record<string, string> = { "snip style": "kirpykla „Snip & Style“" };
      return context("Phrase inherits noun case", names[t] ?? row.draft_hint ?? "DROP?");
    }
    if (t === "how much are they" || t === "how much is it") return fair("Usual price question");
  }
  if (edition !== "mh") {
    if (/^a las siete(?: por favor)?$/.test(t) && /(?:a\.?m\.?|ryto)/.test(h)) return context("Adds morning as time", lt ? "septintą, prašau" : "at seven, please");
    if (t === "a las cinco y cuarto" && /17[.:]15/.test(h)) return context("Adds afternoon as time", "penkiolika minučių po penkių");
    if (t === "ya es hora de irnos oye qué tal tu primer día" && /(?:go home|namo)/.test(h)) return context("Adds home as destination", lt ? "jau laikas mums išeiti. klausyk, kaip tavo pirmoji diena" : "it's time for us to leave. hey, how was your first day");
    if (t === "con un aproximado está bien" && /sumos/.test(h)) return context("Adds amount as estimated quantity", "užtenka apytikrio įvertinimo");
    if (/^no hay problema qué les? traigo entonces$/.test(t) && /norėtumėte/.test(h)) return context("Bringing becomes replacement preference", /les/.test(t) ? "jokių problemų! ką tada jums atnešti" : "jokių problemų! ką tada tau atnešti");
    if (/\ba las (?:una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)\b/.test(t) && !/\b(?:de|por) la (?:mañana|tarde|noche)\b/.test(t)) {
      const hours: Record<string, string> = { "13": "1", "14": "2", "15": "3", "16": "4", "17": "5", "18": "6", "19": "7", "20": "8", "21": "9", "22": "10", "23": "11" };
      if (lt && /\b(?:1[3-9]|2[0-3])(?:[.:]\d\d)?\s*val/.test(h)) return context("Adds afternoon as time", row.shown.replace(/\b(1[3-9]|2[0-3])(?=(?:[.:]\d\d)?\s*val)/g, (hour) => hours[hour]));
      if (!lt && /\b[ap]\.?m\.?/.test(h)) return context("Adds time of day", row.shown.replace(/\s*[ap]\.?m\.?/gi, ""));
    }
    if (t === "a la clínica por favor" && /(?:family|šeimos)/.test(h)) return context("Adds family as clinic type", lt ? "į kliniką, prašau" : "to the clinic, please");
    if (t === "muéstremela por favor") return context("Drops the feminine object pronoun", lt ? "parodyk man ją, prašau" : "show it to me, please");
    if (t === "por supuesto pregunte" && /go ahead/.test(h)) return context("Drops asking action", "of course, ask");
    if (t === "nada más usted" && /tonight/.test(h)) return context("Adds time of evening", "just you");
    if (t === "cualquiera está bien" && /ranka/.test(h)) return context("Adds arm as referent", "tinka bet kuri");
    if (t === "de nuevo" && h === "back") return context("Adds returning action", "again");
    if (t === "nos vemos" && /^(?:susitikime|do we meet)$/.test(h)) return context("Statement becomes meeting invitation", lt ? "pasimatysime" : "we'll see each other");
    if (t === "está bien" && h === "ar gerai" && !row.target.startsWith("¿")) return context("Statement becomes question", "gerai");
    if (t === "le habla" && /skambina/.test(h)) return context("Speaking becomes calling", "tau kalba");
    if (t === "dale es tuya" && /pirmyn/.test(h)) return context("Encouragement replaces literal command", "duok jam / jai. ji tavo");
    if (t === "fíjese que no" && h === "deja ne") return context("Adds regret; drops attention request", "atkreipk dėmesį, kad ne");
    if (t === "otra vez" && /(?:want|nor|dar kartą žais|vėl žais)/.test(h)) return context("Adds offer to play again", lt ? "dar kartą" : "again");
    if (t === "qué bonito" && /(?:he|jis|koks mielas)/.test(h)) return context("Adds referent or changes quality", lt ? "kaip gražu" : "how beautiful");
    if (t === "un cuarto" && /(?:kilo|kilogram)/.test(h)) return context("Adds a unit of weight", lt ? "ketvirtis" : "a quarter");
    if (t === "con gusto" && /(?:nešu|atneš|i'll bring|bringing)/.test(h)) return context("Agreement becomes an action promise", lt ? "su malonumu" : "with pleasure");
    if (t === "dale" && /(?:pirmyn|varyk|go ahead)/.test(h)) return context("Encouragement replaces literal command", lt ? "duok jam / jai" : "give it to him / her");
    if (t === "dale" && h === "duok") return context("Object pronoun disappears", "duok jam / jai");
    if (t === "qué pasa" && h === "kas nutiko") return context("Present becomes past", "kas vyksta");
    if (t === "y esta" && h === "o šitas") return context("Feminine becomes masculine", "o šita");
    if (t === "solo se oye el viento" && /all he hears/.test(h)) return context("Adds masculine experiencer", "only the wind can be heard");
    if (t === "era mejor llamar") return context("Past becomes counterfactual advice", lt ? "buvo geriau paskambinti" : "it was better to call");
    if (t === "puedes venir" && /(?:could|galėtum)/.test(h)) return context("Ability becomes softened request", lt ? "gali ateiti" : row.target.startsWith("¿") ? "can you come" : "you can come");
    if (t === "qué hago" && /(?:should|man daryti)/.test(h)) return context("Adds obligation or advice", lt ? "ką darau" : "what do I do");
    if (t === "otro cafecito" && /(?:more coffee|dar kavos)/.test(h)) return context("Drops another and diminutive", lt ? "dar viena kavutė" : "another little coffee");
    if (t === "conectarte" && /prisijungei/.test(h)) return context("Infinitive becomes finite past", "prisijungti");
    if (t === "ayuda" && h === "padėsite") return context("Present becomes future", "padeda");
    if (t === "cargo" && h === "įpilti") return context("First person becomes infinitive", "įpilu");
    if (t === "bajan" && /išlipu/.test(h)) return context("Plural becomes first person", "išlipa");
    if (t === "bajan" && /getting off please/.test(h)) return context("Adds passenger request", "they are getting off");
    if (t === "lo que" && /^(?:ką tik|nei|bet kas|kiek)$/.test(h)) return context("Chunk loses its relative meaning", "tai, kas");
    if (t === "de nuevo" && h === "sugrįžę") return context("Adds returning action", "iš naujo");
    if (t === "lo de siempre" && h === "kaip visada") return context("Thing becomes manner", "tai, kas įprasta");
    if (t === "cada uno" && /^(?:kiekviena|kiekvieną)$/.test(h)) return context("Changes gender or case", "kiekvienas");
    if (row.reason === "isolated noun uses sentence case" && !oneWord(row.target)) {
      const places: Record<string, string> = { "ciudad de méxico": "Meksiko miestas", "costa rica": "Kosta Rika", "el salvador": "Salvadoras", "estados unidos": "Jungtinės Valstijos", "los ángeles": "Los Andželas", "nueva york": "Niujorkas", "nueva zelanda": "Naujoji Zelandija", "puerto rico": "Puerto Rikas", "república checa": "Čekija", "república dominicana": "Dominikos Respublika" };
      const literal = places[t] ?? (t === "tikin xic" ? "lapuose kepta žuvis" : row.draft_hint);
      if (places[t]) properHintNames.set(literal.toLowerCase(), literal);
      return context("Phrase inherits noun case", literal || "DROP?");
    }
    if (t === "a nombre de" && h === "vardais") return context("Singular becomes plural", "kieno nors vardu");
    if (t === "a la izquierda" && /nuo$/.test(h)) return context("Adds a relational preposition", "į kairę");
    if (t === "sin prisa" && /^neskub/.test(h)) return context("Adverbial becomes imperative", "be skubos");
    if (t === "está bien" && /^(?:is it okay|is that okay)$/.test(h) && !row.target.startsWith("¿")) return context("Statement becomes question", "it's okay");
    if (t === "qué tal" && /^(?:how was|how's|how about|how)$/.test(h)) return context("Question chunk borrows missing predicate", lt ? "kaip sekasi" : "how is it going");
    if (t === "nos vemos" && h === "should we meet") return context("Statement becomes meeting suggestion", "we'll see each other");
    if (t === "sería todo" && h === "would that be all" && !row.target.startsWith("¿")) return context("Statement becomes question", "that would be all");
    if (t === "sería todo" && /^(?:ar tai viskas|ar tai būtų viskas)$/.test(h) && !row.target.startsWith("¿")) return context("Statement becomes question", "tai būtų viskas");
    if (t === "está bien gracias" && /^i'm fine/.test(h)) return context("Third person becomes speaker", "it's okay, thanks");
    if (t === "lo que usted guste" && h === "kiek norite") return context("Choice becomes quantity", "ko tik nori");
    if (t === "no sé cuál es" && /CURP/i.test(row.shown)) return context("Adds possessive and code identity", lt ? "nežinau, kuris tai" : "I don't know which one it is");
    if (t === "listo ya está" || t === "hecho ya está") {
      if (/atjungiau/.test(h)) return context("Adds completed disconnection", "baigta, jau viskas");
    }
    if (t === "juntos por favor" && /sėdėtume/.test(h)) return context("Adds seating action", "kartu, prašau");
    if (t === "nada más usted" && /šį vakarą/.test(h)) return context("Adds time of evening", "tik tu");
    if (t === "nada más yo" && /(?:ačiū|thanks)/.test(h)) return context("Adds thanks", lt ? "tik aš" : "just me");
    if (t === "no está bien así" && /(?:she|netrukdo)/.test(h)) return context("Adds referent or different predicate", lt ? "ne, taip gerai" : "no, it's fine as it is");
    if (t === "es para llevar" && h === "išsinešiu") return context("Changes subject to speaker", "tai išsinešti");
    if (t === "aquí tienes la tarjeta" && /my card/.test(h)) return context("Adds possessive", "here's the card");
    if (t === "cualquiera está bien" && /arm/.test(h)) return context("Adds arm as referent", "either one is fine");
    if (t === "para hoy por favor" && /ripe/.test(h)) return context("Adds ripeness", "for today, please");
    if (t === "por correo por favor" && /(?:el paštu|email)/.test(h)) return context("Specifies electronic mail", lt ? "paštu, prašau" : "by mail, please");
    if (t === "es necesario por favor" && /i need you/.test(h)) return context("Necessity becomes speaker request", "it's necessary, please");
    if (t === "con tijera por favor" && /^scissors/.test(h)) return context("Drops with", "with scissors, please");
    if (t === "caballeros pobres" && /(?:pudingus|pudingų)$/.test(h)) return context("Dessert name inherits sentence case", "duonos pudingai");
    if (t === "me alegro" && /^(?:great|puiku)$/.test(h)) return context("Drops speaker's feeling", lt ? "džiaugiuosi" : "I'm glad");
    if (t === "nombre de pila" && h === "vardu") return context("Noun becomes instrumental", "vardas");
    if (t === "presta" && h === "paskolinsite" || t === "prestas" && h === "paskolinsi") return context("Present becomes future", "paskolini");
    if (t === "ofrezco" && h === "atsiprašau") return context("Offer becomes apology", "siūlau");
    if (t === "quedó" && h === "sutvarkyta") return context("Adds repair completion", "liko");
    if (t === "se le ofrece" || t === "se les ofrece") return context("Passive offer becomes personal request", lt ? t === "se les ofrece" ? "jums siūloma" : "tau siūloma" : "it is offered to you");
    if (t === "un poco usted y un poco yo" && /nusileis/.test(h)) return context("Adds a yielding action", "šiek tiek tu ir šiek tiek aš");
    if (t === "se le" && h === "jums") return context("Clitics need their governing verb", "DROP?");
    if (t === "de atrás" && h === "galinėje") return context("Attribute inherits noun case", "galinis");
    if (t === "por favor" && h === "please" && lt) return context("Helper is in English", "prašau");
    if (t === "a lo mejor" && /\(/.test(row.shown)) return fair("Usual idiom; literal note truncated", lt ? "geriausiu atveju" : "at best");
    if (t === "a lo mejor alguien lo encontró" && lt) return context("Object rendered as subject pronoun", "gal kas nors jį rado");
    if (t === "a lo mejor lo dejó en su casa" && lt) return context("Object rendered as subject pronoun", "gal palikai jį namie");
    if (/^se te fue la ola$/.test(t)) return fair("Usual figurative meaning");
    if (t === "la rompiste" && /sudraskei/.test(h)) return context("Damage action changes", "tu ją sulaužei");
    if (t === "escala" && /kitame mieste/.test(h)) return context("Adds city transfer", "persėdimas");
    if (t === "hizo escala" && /kitame mieste/.test(h)) return context("Adds city transfer", "ar persėdai");
    if (t === "conoces estados unidos" && /buv/.test(h)) return context("Knowing becomes having visited", "ar pažįsti JAV");
    if (t === "ánimo ahorita nos vemos" && /būsiu/.test(h)) return context("Meeting becomes arrival promise", "drąsiau, tuoj pasimatysime");
    if (t === "tú tampoco" && /nepasikeitei/.test(h)) return context("Adds unchanged appearance", "tu irgi ne");
    if (t === "soy" || t === "tiene" || t === "qué" || t === "con" || t === "de" || t === "duelen" || t === "presta" || t === "prestas" || t === "la") return fair("Unit note belongs to whole expression");
    if (/\bsala\b/.test(t) && /vart/.test(h)) {
      if (/vuelo|abordaje|abordamos|seguridad/.test(t)) return fair("Airport sense explicit in target");
      const number = t.match(/\b[247]\b/)?.[0] ?? "";
      const ordinal: Record<string, string> = { "2": "antroji", "4": "ketvirtoji", "7": "septintoji" };
      if (oneWord(row.target)) return context("Room becomes boarding gate", "salė");
      if (/^dónde está/.test(t)) return context("Room becomes boarding gate", `kur yra ${ordinal[number]} salė`);
      if (t === "es la sala 4" || t === "esta es la sala 4") return context("Room becomes boarding gate", row.target.startsWith("¿") ? "ar tai ketvirtoji salė" : "tai ketvirtoji salė");
      if (t === "sí ahora es la sala 7") return context("Room becomes boarding gate", "taip, dabar septintoji salė");
      if (t === "no ahora estamos en la sala 7") return context("Room becomes boarding gate", "ne, dabar esame septintojoje salėje");
      if (t === "la sala 7 está aquí adelante a la izquierda") return context("Room becomes boarding gate", "septintoji salė yra čia priekyje, kairėje");
      if (t === "los baños están aquí a la derecha junto a la sala 3") return context("Room becomes boarding gate", "tualetai yra čia dešinėje, šalia trečiosios salės");
      if (t === "estoy en la sala correcta") return context("Room becomes boarding gate", "ar esu tinkamoje salėje");
      if (t === "es la sala 4") return context("Room becomes boarding gate", "ar tai ketvirtoji salė");
      if (t === "hay una cafetería enfrente de la sala 2") return context("Room becomes boarding gate", "priešais antrąją salę yra kavinė");
      return context("Room needs an airport referent", "DROP?");
    }
    if (/\bsemáforo\b/.test(t) && /mygtuk/.test(h)) return context("Signal becomes two colored buttons", "čia nebėra šviesoforo. Jei neturi ko deklaruoti, gali eiti tiesiai");
    if (t === "tiene razón le falta vida") return context("Adds flavor as referent", "tu teisus, jam trūksta gyvybės");
    if (t === "tengo una lista de doce cosas pero ya me duelen los pies") return context("Have becomes completed writing action", "turiu dvylikos dalykų sąrašą, bet jau skauda pėdas");
  }
  if (/[—–]/.test(row.shown) && /(?<!\p{L})(?:į|prie|su|be)\s+[—–]/u.test(row.shown)) {
    return fair("Formatting marker; meaning stays intact", row.shown.replace(/([įpriesub])\s+[—–]\s+/gu, "$1 "));
  }
  const full = fullSentenceReview(row, edition);
  if (full) return result("context", full[1], full[0]);
  const literal: Record<string, [string, string]> = {
    "ponerse las pilas": ["įsidėti baterijas", "to put batteries in"], "caballeros pobres": ["vargšai riteriai", "poor gentlemen"],
    "no inventes": ["neišsigalvok", "don't make things up"], "ojo": ["akis", "eye"],
    "se me olvidó": ["man pasimiršo", "it slipped my mind"], "a qué te dedicas": ["kam save skiri", "what do you devote yourself to"],
    "fíjese que": ["atkreipk dėmesį, kad", "notice that"], "te animas": ["ar save padrąsini", "do you encourage yourself"],
    "cómo no": ["kaipgi ne", "how could I not"], "no alcanza": ["nepasiekia", "it doesn't reach"],
    "agujas": ["adatos", "needles"], "una disculpa": ["atsiprašymas", "an apology"],
  };
  if (literal[t]) return fair("Established sense or idiom", literal[t][lt ? 0 : 1]);
  if (row.reason === "isolated noun uses sentence case" && oneWord(row.target)) return fair("Already nominative or agreement form");
  if (row.reason === "same noun or pronoun changes case") return fair("Natural case or agreement");
  if (row.reason === "negative word disappears in the shown gloss") return fair("Negation preserved naturally");
  return fair(row.reason === "authored literal gloss note" ? "Established sense or idiom" : "Usual idiomatic equivalent");
}
function writeReviewFiles(bundle: ReviewBundle) {
  const out = join(root, ".b32"), index = new Map<string, LemmaEvidence[]>();
  properHintNames.clear();
  for (const name of bundle.properNames ?? []) properHintNames.set(name.toLowerCase(), name);
  for (const e of bundle.entities) {
    if (/^\p{Lu}/u.test(e.base)) properHintNames.set(e.base.toLowerCase(), e.base);
    const k = pair(norm(e.target), norm(e.shown)), entries = index.get(k) ?? [];
    if (!entries.some((other) => JSON.stringify(other) === JSON.stringify(e))) entries.push(e);
    index.set(k, entries);
  }
  manualDecisions.clear();
  for (const row of bundle.deck) {
    const decision = deckDecisions[bundle.edition][Number(row.id.slice(-3))];
    if (decision) manualDecisions.set(pair(row.f, row.p), decision);
  }
  const candidates = new Map(bundle.candidates.map((r) => [pair(r.target, r.shown), r]));
  for (const single of bundle.singleCards) {
    const key = pair(single.target, single.shown);
    if (candidates.has(key)) continue;
    candidates.set(key, { score: "0", key: `${bundle.edition}:pair:${createHash("sha256").update(key).digest("hex").slice(0, 20)}`,
      surfaces: "cards,saved-export", target: single.target, shown: single.shown, gloss: single.shown, reason: "", draft_hint: "", src: single.src });
  }
  for (const row of bundle.deck) {
    const decision = deckDecisions[bundle.edition][Number(row.id.slice(-3))];
    if (!candidates.has(pair(row.f, row.p)) && decision) candidates.set(pair(row.f, row.p), {
      score: "0", key: row.id, target: row.f, shown: row.p, surfaces: "road,sea,cards,saved-export",
      reason: decision[2], gloss: row.gloss, draft_hint: decision[1], src: "deck#" + row.id,
    });
  }
  const lemmas: LemmaRow[] = [], reviews: ReviewRow[] = [];
  for (const row of candidates.values()) {
    const lemma = dictionaryLemma(row, bundle, index);
    if (lemma) { lemmas.push(lemma); continue; }
    const decision = expressionReview(row, bundle.edition);
    if (Number(row.score) >= 2 || decision.class === "context") reviews.push(decision);
  }
  const decks = bundle.deck.filter((r) => r.signal || deckDecisions[bundle.edition][Number(r.id.slice(-3))]
    || extraDeckSignals[bundle.edition].includes(Number(r.id.slice(-3)))).map((row) => {
      const decision = deckDecisions[bundle.edition][Number(row.id.slice(-3))];
      const candidate = candidates.get(pair(row.f, row.p));
      return { id: row.id, f: row.f, p: row.p, gloss: row.gloss,
        draft_hint: decision ? naturalReviewHint(decision[1], row.f, bundle.edition) : candidate
          ? expressionReview(candidate, bundle.edition).draft_hint : naturalReviewHint(row.p, row.f, bundle.edition),
        why: decision?.[2] ?? (row.signal ? row.signal.split(" ").slice(0, 6).join(" ") : "Lexical sense or natural grammatical rendering") };
    });
  const covered = new Set([...lemmas, ...reviews].map((r) => pair(r.target, r.shown)));
  if (covered.size !== lemmas.length + reviews.length) throw new Error("Review outputs overlap or contain duplicates");
  for (const row of bundle.candidates) if (Number(row.score) >= 2 && !covered.has(pair(row.target, row.shown))) throw new Error(`Unreviewed score >= 2: ${row.key}`);
  for (const row of [...reviews, ...decks]) if (!row.draft_hint || row.why.split(/\s+/).length > 6) throw new Error("Missing literal or long review reason");
  if (new Set(decks.map((r) => r.id)).size !== decks.length) throw new Error("Duplicate deck row");
  lemmas.sort((a, b) => order(a.target, b.target) || order(a.shown, b.shown));
  reviews.sort((a, b) => order(a.class === "context" ? "0" : "1", b.class === "context" ? "0" : "1") || order(a.target, b.target) || order(a.shown, b.shown));
  const write = (name: string, fields: string[], rows: unknown[]) => writeFileSync(join(out, name), fields.join("\t") + "\n" + rows.map((value) => {
    const r = value as Record<string, unknown>;
    return fields.map((field) => String(r[field] ?? "").replace(/[\t\r\n]+/g, " ")).join("\t");
  }).join("\n") + (rows.length ? "\n" : ""));
  if (lemmas.length || bundle.edition !== "pc-en") write(`lemmas-${bundle.edition}.tsv`, ["key", "surfaces", "target", "shown", "base", "pos", "confidence", "note"], lemmas);
  write(`review-${bundle.edition}.tsv`, ["class", "key", "surfaces", "target", "shown", "draft_hint", "why"], reviews);
  write(`deck-${bundle.edition}.tsv`, ["id", "f", "p", "gloss", "draft_hint", "why"], decks);
  const count = (rows: { surfaces: string }[]) => ({ rows: rows.length, fast: rows.filter((r) => fastSurface(r.surfaces)).length,
    standaloneFast: rows.filter((r) => fastSurface(r.surfaces.split(",").filter((s) => !/^(?:road|sea)-gap/.test(s)).join(","))).length });
  const summary = { edition: bundle.edition, lemmas: { ...count(lemmas), high: lemmas.filter((r) => r.confidence === "high").length,
    highFast: lemmas.filter((r) => r.confidence === "high" && fastSurface(r.surfaces)).length,
    low: lemmas.filter((r) => r.confidence === "low").length,
    lowFast: lemmas.filter((r) => r.confidence === "low" && fastSurface(r.surfaces)).length, alreadyBase: lemmas.filter((r) => r.note.startsWith("road/sea already base")).length,
    sourceNormalizationOnly: lemmas.filter((r) => r.note.startsWith("source hearLt restores")).length },
    review: { fair: count(reviews.filter((r) => r.class === "fair")), context: count(reviews.filter((r) => r.class === "context")),
      drop: reviews.filter((r) => r.draft_hint === "DROP?").length }, deck: { rows: decks.length, fast: decks.length,
      fair: decks.filter((r) => expressionReview(candidates.get(pair(r.f, r.p)) ?? { score: "0", key: r.id, surfaces: "road,sea", target: r.f, shown: r.p, gloss: r.gloss, draft_hint: r.draft_hint, reason: "", src: "" }, bundle.edition).class === "fair").length,
      context: decks.filter((r) => expressionReview(candidates.get(pair(r.f, r.p)) ?? { score: "0", key: r.id, surfaces: "road,sea", target: r.f, shown: r.p, gloss: r.gloss, draft_hint: r.draft_hint, reason: "", src: "" }, bundle.edition).class === "context").length } };
  writeFileSync(join(out, `review-counts-${bundle.edition}.json`), JSON.stringify(summary, null, 2) + "\n");
  console.log(JSON.stringify(summary));
}

const deckDecisions: Record<Edition, Record<number, ["fair" | "context", string, string]>> = {
  mh: {
    4: ["fair", "kuriuo laiku", "Usual ordinal time question"],
    95: ["fair", "turėjau perskaityti visą žinutę", "Established past obligation rendering"],
    103: ["fair", "esu gavęs knygą", "Have got expresses possession"],
    3: ["context", "ar galiu pabandyti", "Try narrows to tasting"],
    7: ["context", "vyksti į jūrą", "Travel narrows to sailing"],
    43: ["context", "ko norisi", "Adds conditional mood"],
    50: ["fair", "kaip gali būti tikras", "Lithuanian requires adjective gender"],
    55: ["fair", "jokių gerų žinių", "Usual elliptical question"],
    56: ["context", "kaip žinome, kad paruošta", "Present becomes future"],
    63: ["context", "tu tuo netiki", "Drops object pronoun"],
    66: ["context", "saulė leidosi, kai nusileidome", "Landing narrows to disembarking"],
    70: ["context", "ar tikrai nori, kad ateičiau", "Adds also and changes movement"],
    75: ["context", "džiaugiausi", "State becomes change of feeling"],
    84: ["context", "man buvo šalta", "Feeling becomes change of state"],
    87: ["fair", "prašau, nedaryk to", "Usual elliptical prohibition"],
    93: ["context", "galime tai padaryti", "Drops action and object"],
    94: ["fair", "buvau piktas", "Lithuanian requires adjective gender"],
    96: ["context", "matau namą", "Adds demonstrative"],
    127: ["context", "atsiprašau, kad tau nepasakiau", "Drops recipient"],
    144: ["fair", "ji irgi turi puodelį kavos", "Natural possessive construction"],
    147: ["context", "prašom, padaryk", "Drops action"],
    148: ["context", "stovyklaujame čia pat", "Present becomes future"],
    160: ["context", "koks vardas, prašau", "Adds recording action and case"],
    171: ["context", "ar manei, kad bijojau", "Changes tense and state"],
    176: ["context", "paskambinsiu tau apie vidurdienį", "Drops recipient"],
    185: ["context", "ar turėtume pasiimti ko nors atsigerti", "Advice becomes future question"],
  },
  "pc-en": {
    7: ["fair", "should I change your room", "Deliberative question supplies modal"],
    15: ["fair", "spoke to them about the sea", "English supplies licensed third-person subject"],
    22: ["context", "I work there in the afternoons", "Afternoons become evenings"],
    57: ["context", "what do I give them to eat", "Adds obligation"],
    58: ["context", "it was better to call", "Past becomes counterfactual advice"],
    74: ["context", "well then, what will I eat", "Adds obligation"],
    108: ["fair", "not that one", "Usual elliptical negative answer"],
    115: ["context", "that one, yes", "Adds approval predicate"],
    122: ["context", "only the wind can be heard", "Adds masculine experiencer"],
    134: ["context", "that really is true", "Adds part as referent"],
    183: ["fair", "it's just that I can't sleep", "Established explanatory construction"],
  },
  "pc-lt": {
    44: ["fair", "ar verti kaltę man", "Usual blame idiom"],
    111: ["fair", "man pasimiršo lagaminas", "Usual forgetting construction"],
    192: ["context", "bet kitą kėdę renkuosi aš", "Present becomes future"],
    1: ["context", "ar yra autobusas", "Adds local service and location"],
    22: ["context", "ten dirbu popietėmis", "Afternoons become evenings"],
    27: ["context", "grįžk rytoj", "Drops returning meaning"],
    31: ["context", "maistas dar neparuoštas", "Food narrows to lunch"],
    33: ["context", "o šita", "Feminine becomes masculine"],
    37: ["context", "kas vyksta", "Present becomes past"],
    39: ["context", "o kaip žinoti, kuris tai", "Adds a group of options"],
    57: ["context", "ką jiems duodu valgyti", "Present becomes future"],
    58: ["context", "buvo geriau paskambinti", "Past becomes counterfactual advice"],
    59: ["context", "o naktį išeini vienas", "Going out becomes walking"],
    97: ["context", "aš to nedėvėsiu", "Adds emphatic certainty"],
    104: ["context", "aš neinu", "Travel mode supplied by context"],
    108: ["context", "ta – ne", "Pronoun inherits object case"],
    112: ["context", "ji man pasakė, kad ne", "Telling becomes replying"],
    115: ["context", "tas – taip", "Adds approval predicate"],
    144: ["context", "jo dukra nesutiko", "Adds agreement partner"],
    151: ["context", "metas pirkti kitą", "Another becomes new"],
    171: ["context", "buvo karštas, paprastas ir labai geras", "Adds food and tastiness"],
    195: ["context", "yra akmenų, smėlio ir milžiniškas dangus", "Adds around and only"],
  },
};
const extraDeckSignals: Record<Edition, number[]> = {
  mh: [3, 7, 8, 18, 20, 33, 38, 40, 42, 50, 53, 58, 61, 64, 66, 73, 75, 77, 78, 79, 81, 83, 84, 85, 89, 94, 102, 105, 110, 119, 122, 124, 125, 129, 133, 135, 136, 137, 139, 142, 143, 150, 151, 153, 157, 158, 159, 161, 163, 164, 165, 167, 178, 180, 185, 187, 190, 192, 193, 194, 195, 197],
  "pc-en": [9, 11, 12, 13, 16, 19, 22, 29, 32, 42, 49, 60, 69, 76, 81, 83, 85, 88, 93, 99, 102, 107, 111, 117, 119, 120, 123, 124, 132, 137, 140, 143, 146, 150, 155, 167, 170, 171, 172, 174, 175, 177, 179, 181, 182, 188, 193, 195, 199, 200],
  "pc-lt": [1, 9, 11, 12, 13, 16, 19, 22, 27, 29, 31, 32, 33, 37, 39, 42, 49, 57, 58, 59, 60, 69, 76, 81, 83, 85, 88, 93, 97, 99, 102, 104, 107, 108, 112, 115, 117, 119, 120, 123, 124, 132, 137, 140, 143, 144, 146, 150, 151, 155, 167, 170, 171, 172, 174, 175, 177, 179, 181, 182, 188, 193, 195, 199, 200],
};
const manualDecisions = new Map<string, ["fair" | "context", string, string]>();

function fullSentenceReview(row: Candidate, edition: Edition): [string, string] | null {
  const t = norm(row.target), h = norm(row.shown), lt = edition !== "pc-en";
  const exact: Partial<Record<Edition, Record<string, [string, string]>>> = {
    mh: {
      "and is that for here or to go": ["o čia ar išsinešti", "Adds drinking action"],
      "is that for here or to go": ["čia ar išsinešti", "Adds drinking action"],
      "coming right up it'll be ready at the end of the counter": ["tuoj bus. Bus paruošta prekystalio gale", "Readiness becomes collection instruction"],
      "could you give me an example like how much": ["gal gali pateikti pavyzdį, tarkim, kiek", "Adds putting action"],
      "i see you're welcome here": ["suprantu. Čia esi laukiamas", "Welcome becomes pleasure at visit"],
      "of course go ahead and tap here": ["žinoma, paliesk čia", "Adds card as object"],
      "of course just tap it here": ["žinoma, tiesiog bakstelėk jį čia", "Adds card as object"],
      "of course i can do that": ["žinoma, galiu tai padaryti", "Drops action and object"],
      "of course what's going on": ["žinoma. Kas vyksta", "Present becomes past"],
      "got it i'll call you if it turns up": ["supratau. Jei jis atsiras, paskambinsiu tau", "Understanding becomes recording information"],
      "here you go try these": ["prašom. Išbandyk šituos", "Try narrows to trying clothes"],
      "here you go try this one": ["prašom. Išbandyk šitą", "Singular becomes plural clothing"],
    },
    "pc-en": {
      "a veces guardan las cosas que encuentran": ["sometimes they keep things they find", "Finding becomes leaving behind"],
      "a ver póngalo en la báscula": ["let's see, put it on the scale", "Imperative becomes inclusive suggestion"],
      "ay otra vez hablé muy rápido perdón ahora sí despacito": ["oh, did I speak too quickly again? Sorry! Slowly this time", "Past becomes present"],
      "claro que sí lo hacemos": ["of course. We'll do it", "We becomes I"],
      "corro y cocino claro pero en mi casa nada más como quesadillas": ["I run and cook, of course. But at home I only eat quesadillas", "Only becomes mostly"],
      "el lavado y el secado son cincuenta pesos más cada uno": ["washing and drying are fifty pesos extra each", "Each becomes either alternative"],
      "está bien es solo tierra luego la limpio": ["it's okay, it's just dirt. I'll clean it later", "Cleaning becomes unspecified action"],
      "está bien de qué ciudad venía": ["that's okay. Which city were you coming from", "Adds flying"],
      "hasta el mediodía está bien": ["until noon is fine", "Drops until"],
      "gracias otra vez por tu tiempo": ["thanks again for your time", "Adds making time"],
      "no perdón nomás efectivo": ["no, sorry, cash only", "Drops initial refusal"],
      "no está bien así": ["no, it's fine as it is", "Adds gendered referent"],
    },
    "pc-lt": {
      "al contrario y otra vez una disculpa por todas las molestias": ["priešingai. Ir dar kartą atsiprašau už visus nepatogumus", "Adds speaker's obligation to thank"],
      "claro que sí lo hacemos": ["žinoma. Mes tai padarysime", "We becomes I"],
      "corro y cocino claro pero en mi casa nada más como quesadillas": ["bėgioju ir gaminu, žinoma. Bet namie valgau tik kesadilijas", "Only becomes mostly"],
      "no perdón nomás efectivo": ["ne, atsiprašau, tik grynaisiais", "Drops initial refusal"],
      "no está bien así": ["ne, taip gerai", "Adds feminine referent and predicate"],
      "y me prestas una identificación": ["ir ar paskolinsi asmens dokumentą", "Lending becomes showing"],
      "me ayuda a llenar esta solicitud luego firma aquí": ["ar padėsi man užpildyti šią paraišką? Tada pasirašyk čia", "Helping becomes doing entire task"],
      "a veces guardan las cosas que encuentran": ["kartais jie saugo rastus daiktus", "Finding becomes leaving behind"],
      "ánimo ahorita nos vemos": ["drąsiau, tuoj pasimatysime", "Meeting becomes arrival promise"],
      "está bien lo podemos hablar más adelante": ["gerai, galime apie tai pakalbėti vėliau", "Drops ability"],
      "ya está no le debo nada": ["viskas, nieko tau nesu skolinga", "Adds more"],
      "ya sé hago lo que puedo": ["žinau, darau, ką galiu", "Doing becomes trying"],
      "aquí estamos para lo que necesite": ["esame čia, jei ko prireiktų", "Availability becomes invitation to visit"],
      "ay perdón fue algo muy chiquito nada más la familia": ["oi, atleisk. Tai buvo mažas renginys, tik šeima", "Adds wedding as referent"],
      "ja no te guardes nada eh está bien tu plato": ["cha, nieko nenutylėk, gerai? Tavo patiekalas", "Command becomes observation"],
      "oye yo nada más te hago preguntas te toca": ["klausyk, aš tau tik užduodu klausimus. Tavo eilė", "Only questions becomes only speaker"],
    },
  };
  const matched = exact[edition]?.[t];
  if (matched) return matched;
  if (edition === "mh") {
    if (t.startsWith("got it i'll text you") && /^užsirašiau/.test(h)) return ["supratau! Parašysiu tau žinutę, kad turėtum ir mano numerį", "Recording replaces understanding"];
    if (t === "a small dog is fine too" && /galima/.test(h)) return ["mažas šuo irgi tinka", "Adds permission"];
  } else {
    if (t.startsWith("qué tal en ") && /\bprie\b/.test(h)) {
      const location: Record<string, string> = { café: "kavinėje", kiosco: "pavėsinėje", malecón: "krantinėje", mercado: "turguje", iglesia: "bažnyčioje", taquería: "takų užkandinėje" };
      const place = Object.entries(location).find(([es]) => t.endsWith(es))?.[1];
      if (place) return ["o gal " + place, "Inside becomes beside"];
    }
    if (t.startsWith("muy bien a ver una pregunta") && /testas/.test(h)) return [row.shown.replace(/Mažas testas/giu, "klausimas"), "Question becomes test"];

    if (t === "por qué le interesa trabajar en línea clara" && lt) return ["kodėl tau įdomu dirbti „Línea Clara“", "Interest becomes wish"];
    if (t === "lo que usted guste mucha gente deja un diez por ciento" && lt && /kiek/.test(h)) return ["kaip nori. Daugelis palieka dešimt procentų", "Choice becomes quantity"];
    if (t.startsWith("otra vez por aquí adónde va ahora") && lt && /norite/.test(h)) return ["vėl čia? Kur dabar eini", "Adds desire"];
  }
  return null;
}

function rememberProperNames(target: string, shown: string) {
  for (const text of [target, shown]) {
    for (const found of text.matchAll(/„([^“]+)“/gu)) {
      if (/\p{Lu}/u.test(found[1])) properHintNames.set(found[1].toLowerCase(), found[1]);
    }
  }
  for (const name of ["Harbor Road", "Main Street", "Oak Avenue", "Snip & Style", "Sunny Cup", "The Pier", "Union Station", "Niujorkas", "Lietuvą", "Benui", "Benas", "Beno", "Keite", "Gilbertai", "Panchai", "Marcos", "Wi-Fi"]) properHintNames.set(name.toLowerCase(), name);
}

async function observeReviewGates(game: string, source: <T>(file: string) => Promise<T>) {
  const [{ loadPool, wordPrompts }, { emptyProgress, sitProgress }, { ROUTE }, { audioDir }, { audioKey }] = await Promise.all([
    source<typeof import("../src/game/road/words")>("game/road/words.ts"), source<typeof import("../src/state/progress")>("state/progress.ts"),
    source<typeof import("../src/content/route")>("content/route.ts"), source<typeof import("../src/content/voices")>("content/voices.ts"),
    source<typeof import("../src/audio-key")>("audio-key.ts"),
  ]);
  const manifest = read<Record<string, number>>(join(game, "public", audioDir(), "manifest.json"));
  const clips = new Map<string, boolean>();
  const hasClip = (voice: string, speed: number, say: string) => {
    const k = JSON.stringify([voice, speed, say]);
    if (!clips.has(k)) clips.set(k, !!manifest[audioKey(voice, speed, say)]);
    return clips.get(k)!;
  };
  const route = [...ROUTE].sort((a, b) => a.chapter - b.chapter || a.order - b.order || order(a.id, b.id));
  const observations = new Map<string, { target: string; source: string; shown: string }>();
  for (const chapter of [0, ...new Set(route.map((r) => r.chapter))]) {
    const progress = emptyProgress();
    route.filter((r) => r.chapter <= chapter).forEach((r, i) => {
      progress.sits[r.id] = { ...sitProgress(progress, r.id), completions: 1, lastPlayed: i + 1 };
    });
    const raw = await loadPool(progress, [], hasClip, true);
    const prompts = wordPrompts({ ...raw, gaps: [] });
    const visible = new Set([...prompts.listen, ...(prompts.reserve ?? [])].map((p) => pair(norm(p.word.en), norm(p.word.lt))));
    for (const word of [...raw.words, ...(raw.reserve ?? [])]) {
      if (!word.hearLt || norm(word.hearLt) === norm(word.lt)) continue;
      if (!visible.has(pair(norm(word.en), norm(word.hearLt)))) continue;
      const observation = { target: word.en, source: word.lt, shown: word.hearLt };
      observations.set(JSON.stringify(observation), observation);
    }
  }
  return [...observations.values()];
}
