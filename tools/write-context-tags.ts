import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { contextTextPair } from "../src/content/phrase-context-key";
import cocosContext from "./context-reviewed/x16-cocos.json";
import type { ContextDecision, ContextIndex, ContextKind } from "../src/content/phrase-context";

type Edition = "mh" | "pc-en" | "pc-lt";
type Pair = { target: string; shown: string };
type Row = Pair & { key: string };
type Lemma = Row & { base: string; pos: string; confidence: "high" | "low" };
type Decision = Row & { action: "tag" | "keep" | "drop" | "base"; kind: ContextKind; hint: string };
type Entry = Row & { decision: ContextDecision };
const editions = ["mh", "pc-en", "pc-lt"] as const;

// These dialogue translations supply a referent, unit, or sense absent from the isolated line.
const contextBoundReplies: Record<Edition, readonly (readonly [string, string])[]> = {
  mh: [
    ["you too", "man irgi"],
    ["you too", "tave irgi"],
    ["it's free", "rinkinys nemokamas"],
  ],
  "pc-en": [
    ["de tela", "soft-sided"],
    ["de piel", "leather"],
    ["para comer", "somewhere to eat"],
    ["a cuál", "to what"],
    ["qué tiene", "what's on it"],
    ["de magna", "regular"],
    ["de premium", "premium"],
    ["de crédito", "credit"],
    ["de débito", "debit"],
  ],
  "pc-lt": [
    ["de tela", "medžiaginis"],
    ["de piel", "odinis"],
    ["para comer", "kur pavalgyti"],
    ["un cuarto", "ketvirtį kilogramo"],
    ["a cuál", "kokiems"],
    ["cuál", "kokių"],
    ["de cuál", "kurio"],
    ["qué tiene", "o kas ant jo"],
    ["de magna", "paprasto benzino"],
    ["de premium", "premium benzino"],
    ["de crédito", "kredito"],
    ["de débito", "debeto"],
    ["cuánto tarda", "kiek laiko važiuoti"],
    ["está amueblado", "ar butas su baldais"],
    ["los extrañé", "pasiilgau jūsų abiejų"],
    ["adelante", "kalbėk"],
    ["adelante", "prašom, kalbėkite"],
    ["qué rápido", "greitai sugrįžai"],
    ["placer", "poilsiui"],
  ],
};

function tsv<T>(path: string): T[] {
  if (!existsSync(path)) return [];
  const [heading, ...rows] = readFileSync(path, "utf8").trimEnd().split("\n");
  const keys = heading.split("\t");
  return rows.map((row) => Object.fromEntries(row.split("\t").map((value, i) => [keys[i], value])) as T);
}

const corrections: Record<string, string> = {
  "To the the family clinic, please.": "To the family clinic, please.",
  "Gal jis palikote namie!": "Gal palikote jį namie!",
  "Gal kas nors jis rado.": "Gal kas nors jį rado.",
};

const plural: Record<string, string> = {
  adults: "suaugusieji", allergies: "alergijos", burgers: "mėsainiai", cards: "kortelės", chives: "laiškiniai česnakai",
  children: "vaikai", chocolates: "saldainiai", clothes: "drabužiai", coats: "paltai", cookies: "sausainiai", croissants: "kruasanai",
  dresses: "suknelės", eggs: "kiaušiniai", flowers: "gėlės", friends: "draugai", fries: "bulvytės",
  gifts: "dovanos", grandchildren: "anūkai", invoices: "sąskaitos", jackets: "striukės", keys: "raktai", kids: "vaikai",
  lattes: "latės", movies: "filmai", onions: "svogūnai", parents: "tėvai", photos: "nuotraukos",
  plants: "augalai", potatoes: "bulvės", receipts: "čekiai", relatives: "giminaičiai", scarves: "šalikai",
  seeds: "sėklos", seniors: "senjorai", shoes: "batai", snacks: "užkandžiai", sneakers: "sportbačiai",
  students: "studentai", sweaters: "megztiniai", towels: "rankšluosčiai", vegetables: "daržovės", vitamins: "vitaminai",
  pasta: "makaronai", medicine: "vaistai",
  adultos: "suaugusieji", aguacates: "avokadai", amigos: "draugai", antigripales: "vaistai nuo peršalimo",
  cafés: "kavos", camionetas: "visureigiai", cebollas: "svogūnai", celulares: "telefonai", conchas: "saldžios bandelės",
  cosas: "daiktai", cuernitos: "kruasanai", curitas: "pleistrai", donas: "spurgos", dulces: "saldainiai",
  estrellas: "žvaigždės", estudiantes: "studentai", flores: "gėlės", fotos: "nuotraukos", frijoles: "pupelės",
  gatos: "katės", hijos: "vaikai", huevos: "kiaušiniai", intermedios: "vidutinės klasės automobiliai",
  jitomates: "pomidorai", lechugas: "salotų galvutės", limones: "laimai", llaves: "raktai", maletas: "lagaminai",
  mangos: "mangai", manzanas: "obuoliai", marquesitas: "traškūs blynų vyniotiniai", minivans: "vienatūriai",
  naranjas: "apelsinai", niños: "vaikai", panuchos: "įdarytos tortilijos", papadzules: "tortilijos su kiaušiniu",
  papas: "bulvės", papayas: "papajos", papás: "tėvai", pitayas: "pitajos", piñas: "ananasai",
  plátanos: "bananai", puestos: "prekystaliai", recibos: "kvitai", refrescos: "gazuoti gėrimai",
  regalos: "dovanos", ruinas: "griuvėsiai", salbutes: "pūstos tortilijos", sandalias: "basutės",
  seguros: "draudimai", sombreros: "skrybėlės", sándwiches: "sumuštiniai", tacos: "takai",
  tarjetas: "kortelės", toallas: "rankšluosčiai", ventas: "pardavimai", vestidos: "suknelės",
  videojuegos: "vaizdo žaidimai",
};
const pluralVariants: Record<string, string> = {
  "chocolates|šokoladinis saldainis": "šokoladiniai saldainiai", "chocolates|šokoladukas": "šokoladukai",
  "galletas|krekeris": "krekeriai", "galletas|sausainis": "sausainiai", "tenis|sportbatis": "sportbačiai",
};
// These targets are Spanish verbs even though their sentence glosses name the hobbies.
// Match reviewed verbs explicitly so nouns such as azúcar, celular, and chofer retain their bases.
const spanishInfinitives: Record<string, string> = {
  leer: "skaityti", bailar: "šokti", viajar: "keliauti", nadar: "plaukti", pescar: "žvejoti", pintar: "tapyti",
  cantar: "dainuoti", caminar: "vaikščioti", cocinar: "gaminti maistą", correr: "bėgioti", dibujar: "piešti",
  escribir: "rašyti", hornear: "kepti", tejer: "megzti", bucear: "nardyti", acampar: "stovyklauti",
};
const pronounBase: Partial<Record<string, string>> = {
  i: "aš", me: "aš", te: "tu", nos: "mes", este: "šis", esta: "ši", ese: "tas", esa: "ta",
  esto: "tai", eso: "tai", él: "jis", ella: "ji", ellos: "jie", ellas: "jos",
  him: "jis", her: "ji", us: "mes", something: "kažkas",
};
// A clitic's full pronoun depends on its referent or whether it is reflexive.
const ambiguousPronouns = new Set(["le", "les", "lo", "la", "los", "las", "se", "it"]);

function lemmaDecision(row: Lemma, edition: Edition, tokens: (s: string) => string[]): ContextDecision {
  if (row.confidence === "low") return { needsContext: true, kind: "lit" };
  const target = tokens(row.target).join(" ");
  if (row.pos === "pronoun") {
    const reflexive = /^(?:savęs|save|savimi|sau)$/iu.test(row.shown);
    const wrongNumber = /^(?:them|they)$/.test(target) && !/^(?:jie|jos)$/.test(row.base);
    const hint = ambiguousPronouns.has(target) || reflexive || wrongNumber ? undefined : pronounBase[target] ?? row.base;
    return { needsContext: true, kind: "lit", ...(hint ? { hint } : {}) };
  }
  const shown = tokens(row.shown).join(" ");
  if (edition === "pc-lt" && spanishInfinitives[target]) return { base: spanishInfinitives[target] };
  if (edition === "pc-lt" && target === "gobierno") return { base: "vyriausybė" };
  if (edition === "mh" && target === "dancing") return { base: "šokiai" };
  if ((target === "calm" || target === "tranquilo") && shown === "ramiai") return { base: "ramiai" };
  if (edition === "mh" && target === "downtown" && shown === "centre") return { base: "centre" };
  const base = target === "tomorrow" ? "rytoj" : pluralVariants[target + "|" + row.base] ?? plural[target] ?? row.base;
  return { base };
}

export function clockHint(target: string, shown: string): string | undefined {
  const hours = ["una", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce"];
  const mentions = new Set([...target.toLowerCase().matchAll(/\bla(?:s)? (una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|[1-9]|1[0-2])\b/gu)]
    .map((m) => Number(m[1]) || hours.indexOf(m[1]) + 1));
  if (!mentions.size) return;
  if ((target.match(/[\p{L}\p{N}]+/gu)?.length ?? 0) >= 8 &&
    /\b(?:de la (?:tarde|noche)|por la (?:tarde|noche)|mediodía|medianoche)\b|(?:popiet|po pietų|vakare|šįvakar|naktį)/iu.test(target + " " + shown)) return;
  const hint = shown.replace(/\b(1[3-9]|2[0-4])(?=(?:[.:]\d{2})?\s+(?:val\.|(?:iki|ar)\s+\d{1,2}(?:[.:]\d{2})?\s+val\.))/gu,
    (text) => mentions.has(Number(text) - 12) ? String(Number(text) - 12) : text);
  return hint !== shown ? hint[0].toLowerCase() + hint.slice(1) : undefined;
}

export function writeContextTags(root: string, edition: Edition, contextPair: (target: string, shown: string) => string,
  tokens: (s: string) => string[], audit?: Row[]) {
  const workspace = dirname(root), reviewDir = join(workspace, "wt-mh", ".b32");
  const file = join(workspace, "decisions", "context.json");
  const decisions: Record<Edition, { rows: Decision[] }> = JSON.parse(readFileSync(file, "utf8"));
  const pairOf = (row: Pair) => contextPair(row.target, row.shown);
  const entries: Entry[] = [];
  const reviewed = new Set<string>();
  const explicit = new Set<string>();
  const kept = new Set<string>();
  function review(row: Pair) {
    reviewed.add(pairOf(row));
    if (corrections[row.shown]) reviewed.add(contextPair(row.target, corrections[row.shown]));
  }
  for (const row of tsv<Row & { class: string }>(join(reviewDir, `review-${edition}.tsv`))) {
    if (row.class === "fair") review(row);
  }
  const deckReviewed = new Set(tsv<{ f: string; p: string }>(join(reviewDir, `deck-${edition}.tsv`))
    .map(({ f, p }) => contextPair(f, p)));
  for (const pair of deckReviewed) reviewed.add(pair);

  for (const row of decisions[edition].rows) {
    const fixed = corrections[row.shown] ? { ...row, shown: corrections[row.shown] } : row;
    explicit.add(pairOf(row));
    explicit.add(pairOf(fixed));
    if (row.action === "keep") {
      kept.add(pairOf(row));
      review(row);
    }
    else if (row.action === "base") {
      entries.push({ ...fixed, decision: { base: row.hint } });
    } else {
      entries.push({ ...fixed, decision: row.action === "drop" ? { drop: true } : {
        needsContext: true, kind: row.kind, hint: row.hint,
      } });
    }
  }
  for (const row of tsv<Lemma>(join(reviewDir, `lemmas-${edition}.tsv`))) {
    if (!explicit.has(pairOf(row))) entries.push({ ...row, decision: lemmaDecision(row, edition, tokens) });
  }

  const folder = edition === "mh" ? "src/content/phrases" : "src/editions/es/content/phrases";
  if (edition === "pc-lt") {
    // The requested dentist correction supplies an equivalent natural translation.
    review({
      target: "Sí, una historia clínica. Llegue diez minutos antes, por favor.",
      shown: "Taip, paciento anketa. Prašau atvykti dešimt minučių anksčiau.",
    });
    const candidates = tsv<Row>(join(root, ".b32", "candidates-pc-lt.tsv"));
    for (const row of [...candidates, ...(audit ?? [])]) {
      if (explicit.has(pairOf(row)) || deckReviewed.has(pairOf(row))) continue;
      const hint = clockHint(row.target, row.shown);
      if (!hint) continue;
      const key = row.key || `${edition}:pair:${createHash("sha256").update(JSON.stringify([row.target, row.shown])).digest("hex").slice(0, 20)}`;
      entries.push({ ...row, key, decision: { needsContext: true, kind: "lit", hint } });
      explicit.add(pairOf(row));
    }
    // In Lithuanian, ne- carries the negation on the verb itself.
    review({ target: "No me incliné a tiempo.", shown: "Nepasilenkiau laiku." });
    review({ target: "No te inclinaste a tiempo.", shown: "Nepasilenkei laiku." });
    // The accidental se needs its verb, although te is glossed as tau in the surf line.
    entries.push({
      key: "pc-lt:pair:6416e1e09bae54dc3443", target: "se te", shown: "tau",
      decision: { needsContext: true, kind: "lit" },
    });
  }

  if (edition !== "mh") for (const row of cocosContext[edition] as Entry[]) {
    entries.push(row);
    explicit.add(pairOf(row));
  }

  for (const [target, shown] of contextBoundReplies[edition]) {
    const pair = contextPair(target, shown);
    if (explicit.has(pair)) continue;
    const key = `${edition}:pair:${createHash("sha256").update(pair).digest("hex").slice(0, 20)}`;
    entries.push({ target, shown, key, decision: { needsContext: true, kind: "lit" } });
  }

  const index: ContextIndex = { byKey: {}, byPair: {} };
  const pairs = new Map<string, Entry>();
  for (const entry of entries) {
    const pair = pairOf(entry);
    index.byKey[entry.key] = entry.decision;
    const prior = pairs.get(pair);
    // Differently capitalized review rows can carry different confidence. Use the safer decision
    // when looking up an unkeyed pair, as in a saved card or a fast-game prompt.
    if (!prior || "base" in prior.decision && !("base" in entry.decision)) {
      pairs.set(pair, entry);
      index.byPair[pair] = entry.key;
    }
    if (!kept.has(pair)) reviewed.delete(pair);
  }
  // Recognize the pre-fix clinic spelling in legacy saves and exports.
  for (const row of decisions[edition].rows) {
    if (row.action !== "keep" && corrections[row.shown]) {
      index.byPair[pairOf(row)] = row.key;
      reviewed.delete(pairOf(row));
    }
  }
  const byText: NonNullable<ContextIndex["byText"]> = {};
  for (const entry of entries) {
    const defaultKey = index.byPair[pairOf(entry)];
    if (JSON.stringify(entry.decision) !== JSON.stringify(index.byKey[defaultKey])) {
      byText[contextTextPair(entry.target, entry.shown)] = entry.key;
    }
  }
  for (const row of decisions[edition].rows) {
    if (row.action === "keep" && index.byPair[pairOf(row)]) {
      byText[contextTextPair(row.target, row.shown)] = null;
    }
  }
  index.byText = byText;
  function write(path: string, value: unknown) {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, JSON.stringify(value, null, 2) + "\n");
  }
  write(join(root, folder, `context-tags.${edition}.json`), index);
  write(join(root, "tools", "context-reviewed", `${edition}.json`), [...reviewed].sort());
  const rows = [...pairs.values()];
  const counts = {
    lit: rows.filter(({ decision }) => "kind" in decision && decision.kind === "lit").length,
    usual: rows.filter(({ decision }) => "kind" in decision && decision.kind === "usual").length,
    base: rows.filter(({ decision }) => "base" in decision).length,
    dropped: rows.filter(({ decision }) => "drop" in decision).length,
    reviewedFine: reviewed.size,
  };
  console.log(edition, counts);
  return { counts, rows: entries };
}

export function writeTagList(root: string, reports: Partial<Record<Edition, ReturnType<typeof writeContextTags>>>) {
  const line = (s: string) => s.replace(/\|/g, "\\|").replace(/[\r\n]+/g, " ");
  const titles = { mh: "Maple Harbor", "pc-en": "Puerto Colibrí · English helper", "pc-lt": "Puerto Colibrí · Lithuanian helper" };
  const out = ["# Phrase context decisions", "", "Each row is a reviewed spelling. Counts group identical normalized pairs. Base rows use the hint as the fast-game translation.", ""];
  for (const edition of editions) {
    const report = reports[edition];
    if (!report) continue;
    const { counts, rows } = report;
    out.push(`## ${titles[edition]}`, "",
      `${counts.lit} lit · ${counts.usual} usual · ${counts.base} base · ${counts.dropped} dropped · ${counts.reviewedFine} reviewed fine`, "",
      "| target | shown translation | hint | kept/skipped/dropped/base |", "| --- | --- | --- | --- |");
    const rank = ({ decision }: Entry) => "drop" in decision ? 2 : "base" in decision ? 1 : 0;
    for (const { target, shown, decision } of [...rows].sort((a, b) => rank(a) - rank(b) || a.target.localeCompare(b.target) || a.shown.localeCompare(b.shown))) {
      const hint = "base" in decision ? decision.base : "hint" in decision ? decision.hint ?? "" : "";
      const action = "base" in decision ? "base" : "drop" in decision ? "dropped" : "skipped";
      out.push(`| ${line(target)} | ${line(shown)} | ${line(hint)} | ${action} |`);
    }
    out.push("");
  }
  writeFileSync(join(root, ".b32", "TAG-LIST.md"), out.join("\n"));
}
