// node --import tsx tools/gloss-audit.ts [--out directory] (VITE_EDITION=es is optional in the PC repo).
// Run both towns into the same directory to refresh the combined SUMMARY.md.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createServer, parseSync, type Plugin } from "vite";
import { GLOSS_ALLOW } from "../src/content/gloss-allow";

type Town = "MH" | "PC";
type Layer = "MH-lt" | "PC-en" | "PC-lt";
const flagNames = ["count", "long", "long_chunk", "dash_content"] as const;
type Flag = typeof flagNames[number];
type Format = "sentence" | "entity" | "table" | "ad" | "phrase" | "paired" | "translation";
type RecordValue = Record<string, unknown>;

interface Row {
  town: Town;
  layer: Layer;
  file: string;
  id: string;
  format: Format;
  targetChunks: string[];
  glossChunks: string[];
  nat: string;
  authoredNat?: string;
  live: boolean;
}
interface Line extends Row {
  key: string;
  change: "unchanged" | "new" | "changed";
  inScope: boolean;
  flags: Flag[];
}
interface Baseline {
  comment: string;
  flagged: string[];
  countBaseline: string[];
}

const root = fileURLToPath(new URL("..", import.meta.url));
const pairedWorkspace = /^wt-(mh|pc)$/.test(path.basename(path.resolve(root)));
const inventoryDir = pairedWorkspace ? path.resolve(root, "../inventory") : path.join(root, "inventory");
const baselinePath = path.join(root, "tests/gloss-literal.baseline.json");
const liveSituation = /(?:^|[.\[])p(?:25|26|27|28b?|29|30)(?:-|$)/;
const liveReturningHint = /(?:^|\.)return_(?:car|kitchen|review|heat)\./;
const ignoredBranches = new Set(["regional", "attrs", "expect", "expects", "grammar", "intents", "patterns", "sims", "tests"]);
const streetFile = /\/street\.ts$/;
const translationFiles = /\/(?:ambient|radioSpots|reacts|rides|street|texts)\.ts$/;
const asRecord = (value: unknown): RecordValue =>
  value && typeof value === "object" ? value as RecordValue : {};
const hasText = (value: unknown): value is string => typeof value === "string";
const readJson = (file: string): unknown => JSON.parse(readFileSync(file, "utf8"));
const digest = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 24);
const isLive = (file: string, id: string) => liveSituation.test(path.basename(file)) || liveSituation.test(id) ||
  file.endsWith("/returning.ts") && liveReturningHint.test(id);
const chunks = (s: string) => s.split(/\|(?![^{}]*\})/u).map((chunk) => chunk.trim());
const learnerChoice = /\{m:([^{}|]*)\|f:([^{}]*)\}/gu;
const speakerChoice = /\{(?:sm|nm):([^{}|]*)\|(?:sf|nf):([^{}]*)\}/gu;
const registerChoice = /\{j:([^{}|]*)\|t:([^{}]*)\}/gu;

function resolveChoices(text: string, learner: string, speaker: string, register: string) {
  return text.replace(learnerChoice, learner).replace(speakerChoice, speaker).replace(registerChoice, register);
}

function words(text: string) {
  return text.replace(/\{[^{}]*\}/gu, " slot ")
    .normalize("NFC").replaceAll("’", "'").toLowerCase()
    .match(/[\p{L}\p{N}]+(?:['-][\p{L}\p{N}]+)*/gu) ?? [];
}

const stopEn = new Set("a an the do does did to of on in at for".split(" "));
const stopEs = new Set("a de del al el la los las un una unos unas que se lo en por para con".split(" "));
const be = new Set(["is", "are", "was", "were", "am", "be", "been", "being"]);
const ingNouns = new Set(["anything", "everything", "nothing", "something", "thing", "morning", "evening", "ring", "king", "spring", "ceiling"]);
const weatherOrTime = /^(?:rain(?:ing|s|ed)?|snow(?:ing|s|ed)?|sunny|cloudy|hot|cold|warm|late|early|dark|night|noon|midnight|time|\d+)$/;

function permitsDash(word: string, previous: string | undefined, next: string | undefined, after: string | undefined, town: Town, before: readonly string[] = []) {
  if (town === "PC") return stopEs.has(word) ||
    /^(?:estoy|está|estás|estamos|están|estáis)$/.test(word) && (
      /(?:[aá]ndo|i[eé]ndo|y[eé]ndo)(?:me|te|se|nos|l[aeo]s?)?$/.test(next ?? "") ||
      /^(?:el|la|los|las)$/.test(next ?? "") && before.some((token) => /(?:ando|iendo|yendo)$/.test(token))
    );
  if (stopEn.has(word)) return true;
  if (be.has(word)) return !!next?.endsWith("ing") && !ingNouns.has(next);
  if (word === "that") return !!previous && /^(?:say|says|said|think|thinks|thought|know|knows|knew|hope|believe|heard|told|see|saw)$/.test(previous);
  if (word === "there") return !!next && be.has(next);
  if (word === "it") return !!next && (be.has(next) ? weatherOrTime.test(after ?? "") : /^(?:rain|snow)(?:s|ed|ing)?$/.test(next));
  return false;
}

export function glossFlags(line: Row): Flag[] {
  if (line.format === "translation") return [];
  const flags = new Set<Flag>();
  if (line.targetChunks.length !== line.glossChunks.length) flags.add("count");
  const source = [...line.targetChunks, ...line.glossChunks].join(" ");
  const choices = (pattern: RegExp) => source.search(pattern) < 0 ? ["$1"] : ["$1", "$2"];
  const variants = choices(learnerChoice).flatMap((learner) => choices(speakerChoice)
    .flatMap((speaker) => choices(registerChoice).map((register) => [learner, speaker, register] as const)));
  for (const variant of variants) {
    const tokens = line.targetChunks.map((chunk) => words(resolveChoices(chunk, ...variant)));
    const lengths = tokens.filter((column) => !GLOSS_ALLOW.has(column.join(" "))).map((column) => column.length);
    if (lengths.reduce((sum, n) => sum + n, 0) > 2 * lengths.length) flags.add("long");
    if (lengths.some((n) => n >= 3)) flags.add("long_chunk");
    const flat = tokens.flat();
    let offset = 0;
    for (const [index, column] of tokens.entries()) {
      const gloss = resolveChoices(line.glossChunks[index] ?? "", ...variant);
      if (gloss.trim() === "—" && column.some((word, i) =>
        !permitsDash(word, flat[offset + i - 1], flat[offset + i + 1], flat[offset + i + 2], line.town, flat.slice(0, offset + i)))) flags.add("dash_content");
      offset += column.length;
    }
  }
  return flagNames.filter((flag) => flags.has(flag));
}

function files(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? files(file) : [file];
  }).sort();
}

function makeRow(
  layer: Layer, file: string, id: string, target: string | string[], gloss: string | string[], nat: string,
  format: Format = "sentence",
): Row {
  return {
    town: layer === "MH-lt" ? "MH" : "PC", layer, file, id, format,
    targetChunks: typeof target === "string" ? chunks(target) : target,
    glossChunks: typeof gloss === "string" ? chunks(gloss) : gloss,
    nat, live: isLive(file, id),
  };
}

// Capture the authored components of template rows. Personal names, quantities and other play-state
// substitutions reuse those templates and entity forms, and do not create more authored rows.
function entityRows(layer: Layer, file: string, id: string, entity: RecordValue, helper = entity): Row[] {
  const a = asRecord(entity.attrs), h = helper === entity ? a : helper;
  const forms = (target: unknown, gloss: unknown, nat: unknown, suffix: string) => {
    if (!hasText(target) || !hasText(gloss)) return [];
    const head = chunks(gloss).map((column) => column.split("/")[0]);
    return [makeRow(layer, file, id + suffix, target, head, hasText(nat) ? nat.split("/")[0] : head.join(" "), "entity")];
  };
  return [
    ...forms(entity.en, helper.lt, h.nat, ""),
    ...forms(entity.pl, helper.ltPl ?? helper.lt, h.natPl, ".plural"),
    ...forms(entity.enF ?? entity.en, helper.ltF, h.natF, ".feminine"),
    ...forms(entity.plF ?? entity.pl, helper.ltPlF, h.natPlF, ".feminine.plural"),
    ...forms(a.neutral, h.neutralLt ?? helper.lt, h.nat, ".neutral"),
    ...forms(a.neutralPl, h.neutralLtPl ?? helper.ltPl ?? helper.lt, h.natPl, ".neutral.plural"),
    ...forms(a.spain, h.spainLt ?? h.neutralLt ?? helper.lt, h.nat, ".spain"),
    ...forms(a.spainPl, h.spainLtPl ?? h.neutralLtPl ?? helper.ltPl ?? helper.lt, h.natPl, ".spain.plural"),
  ];
}

function runtimeRows(value: unknown, id: string, file: string, layer: Layer, rows: Row[], seen: WeakSet<object>) {
  if (!value || typeof value !== "object" || seen.has(value)) return;
  seen.add(value);
  const row = asRecord(value);
  if (hasText(row.en) && hasText(row.lt) && (row.g === "m" || row.g === "f")) {
    rows.push(...entityRows(layer, file, id, row));
    return;
  }

  if (hasText(row.en) && hasText(row.lt) && (hasText(row.nat) || !translationFiles.test(file) && row.lt.includes(" | "))) {
    rows.push(makeRow(layer, file, id, row.en, row.lt, hasText(row.nat) ? row.nat : ""));
  } else if (hasText(row.nat) && Array.isArray(row.units) && row.units.length) {
    const units = row.units.map(asRecord);
    if (units.every((unit) => hasText(unit.en) && hasText(unit.lt))) {
      rows.push(makeRow(layer, file, id, units.map((u) => String(u.en)), units.map((u) => String(u.lt)), row.nat, "paired"));
    }
  } else if (hasText(row.en) && hasText(row.lt) && streetFile.test(file) && hasText(asRecord(row.gloss).en) && hasText(asRecord(row.gloss).lt)) {
    // A street line with its interlinear row (b36): the row is a sentence like a conversation line's.
    const gloss = asRecord(row.gloss);
    seen.add(gloss);
    rows.push(makeRow(layer, file, id, String(gloss.en), String(gloss.lt), row.lt));
    for (const variant of ["neutral", "spain"]) {
      if (!hasText(row[variant]) || row[variant] === row.en) continue;
      const regional = asRecord(asRecord(row.regional)[variant]);
      rows.push(hasText(regional.en) && hasText(regional.lt) && hasText(regional.nat)
        ? makeRow(layer, file, id + "." + variant, regional.en, regional.lt, regional.nat)
        : makeRow(layer, file, id + "." + variant, [row[variant]], [], row.lt, "translation"));
    }
  } else if (hasText(row.en) && hasText(row.lt) && (translationFiles.test(file) || file.endsWith("/gofish.ts") && hasText(row.ltGen))) {
    const paired = file.endsWith("/gofish.ts");
    rows.push(makeRow(layer, file, id, [row.en], paired ? [row.lt] : [], row.lt, paired ? "paired" : "translation"));
    for (const variant of ["neutral", "spain"]) {
      if (hasText(row[variant])) rows.push(makeRow(layer, file, id + "." + variant, [row[variant]], [], row.lt, "translation"));
    }
  }

  if (Array.isArray(value)) {
    for (const [index, item] of value.entries()) {
      const marker = asRecord(item).id;
      runtimeRows(item, id + "[" + (hasText(marker) ? marker + ":" : "") + index + "]", file, layer, rows, seen);
    }
    return;
  }
  for (const [key, child] of Object.entries(row)) {
    if (ignoredBranches.has(key)) continue;
    const at = id ? id + "." + key : key;
    runtimeRows(child, at, file, layer, rows, seen);
  }
}

function literal(node: unknown): string | undefined {
  const n = asRecord(node);
  if (n.type === "Literal" && hasText(n.value)) return n.value;
  if (n.type === "TemplateLiteral" && Array.isArray(n.expressions) && !n.expressions.length && Array.isArray(n.quasis)) {
    const value = asRecord(asRecord(n.quasis[0]).value).cooked;
    if (hasText(value)) return value;
  }
}

/** Some handlers build a sentence only after a user action. Catch literal DSL calls a module walk can't see. */
function literalCalls(source: string, file: string, layer: Layer, rendered: ReadonlySet<string>) {
  if (!/\bt\s*\(/.test(source)) return [];
  const found: Row[] = [];
  function visit(node: unknown, insideFunction = false) {
    if (!node || typeof node !== "object") return;
    const n = asRecord(node);
    if (insideFunction && n.type === "CallExpression" && asRecord(n.callee).name === "t" && Array.isArray(n.arguments)) {
      const [target, gloss, nat] = n.arguments.map(literal);
      if (target !== undefined && gloss !== undefined) {
        const start = Number(n.start);
        const line = source.slice(0, start).split("\n").length;
        const column = start - source.lastIndexOf("\n", start);
        const row = makeRow(layer, file, `t@${line}:${column}`, target, gloss, nat ?? "");
        if (!rendered.has(JSON.stringify(wording(row)))) found.push(row);
      }
    }
    const inFunction = insideFunction || /Function/.test(String(n.type));
    for (const child of Object.values(n)) visit(child, inFunction);
  }
  visit(parseSync(file, source).program);
  return found;
}

function wording(row: Row) {
  return [row.layer, row.targetChunks, row.glossChunks, row.nat] as const;
}

async function collectModules(repo: string, layer: Layer) {
  const es = layer !== "MH-lt";
  const src = path.join(repo, "src");
  const primary = es ? path.join(src, "editions/es/content") : path.join(src, "content");
  const lt = path.join(src, "editions/es-lt/content");
  const relative = (file: string) => path.relative(repo, file);
  const selected = new Map<string, string>();
  for (const directory of [path.join(src, "content"), primary, ...(layer === "PC-lt" ? [lt] : [])]) {
    for (const file of files(directory)) {
      const local = path.relative(directory, file);
      if (!local.endsWith(".ts") || local.endsWith(".gen.ts") || local === "situations/index.ts" ||
          es && directory !== primary && directory !== lt && local.startsWith("situations/")) continue;
      selected.set(local, file);
    }
  }
  const plugins: Plugin[] = [];
  if (es) {
    const { editionOverlay } = await import(pathToFileURL(path.join(repo, "tools/edition-overlay.mjs")).href) as {
      editionOverlay(edition: string, page: object, learner: string): Plugin;
    };
    plugins.push(editionOverlay("es", {}, layer === "PC-lt" ? "lt" : ""));
  }
  const server = await createServer({
    root: repo, configFile: false, envFile: false, logLevel: "error", plugins,
    resolve: { alias: { "@": src } },
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, ws: false, watch: null },
  });
  const rows: Row[] = [];
  const entities = new Map<string, RecordValue>();
  const seen = new WeakSet<object>();
  try {
    // PC's Lithuanian situation loader applies each table to the imported definitions in-place.
    const index = path.join(lt, "situations/index.ts");
    if (layer === "PC-lt" && existsSync(index)) await server.ssrLoadModule("/" + relative(index));
    const sources = new Set(selected.values());
    const loaded = new Set<string>();
    const graph = server.environments.ssr.moduleGraph;
    async function walkModule(file: string) {
      if (!sources.has(file) || loaded.has(file)) return;
      loaded.add(file);
      const rel = relative(file);
      const module = await server.ssrLoadModule("/" + rel).catch((cause: unknown) => {
        throw new Error("Could not load " + rel + " for " + layer, { cause });
      });
      // Walk imports before wrappers that re-export their content, so shared objects keep their source file.
      for (const dependency of graph.getModuleById(file)?.importedModules ?? []) {
        if (dependency.file) await walkModule(dependency.file);
      }
      const definition = asRecord(module.default);
      if (hasText(definition.id) && definition.lines) {
        for (const [group, list] of Object.entries(asRecord(definition.entities))) {
          if (!Array.isArray(list)) continue;
          for (const item of list) {
            const entity = asRecord(item);
            if (hasText(entity.id)) entities.set(definition.id + "/" + group + "/" + entity.id, entity);
          }
        }
      }
      runtimeRows(definition.lines ? definition : module, "", rel, layer, rows, seen);
    }
    for (const file of sources) await walkModule(file);
    if (layer !== "PC-lt") {
      const rendered = new Set(rows.map((row) => JSON.stringify(wording(row))));
      for (const file of sources) rows.push(...literalCalls(readFileSync(file, "utf8"), relative(file), layer, rendered));
    }
  } finally {
    await server.close();
  }
  return { rows, entities };
}

function jsonRows(repo: string, town: Town, entities: Map<string, RecordValue>) {
  const rows: Row[] = [];
  const layer = town === "MH" ? "MH-lt" : "PC-en";
  const dirs = town === "MH" ? ["src/content", "src/generated"] : ["src/editions", "src/generated"];
  for (const file of dirs.flatMap((dir) => files(path.join(repo, dir)))) {
    if (!file.endsWith(".json")) continue;
    const rel = path.relative(repo, file);
    const name = path.basename(file);
    if (rel.includes("/es-lt/tables/")) {
      const table = asRecord(readJson(file));
      for (const [id, value] of Object.entries(asRecord(table.sent))) {
        const [target] = id.split("␟");
        const { gloss, nat } = asRecord(value);
        if (hasText(gloss)) rows.push(makeRow("PC-lt", rel, id, target, gloss, hasText(nat) ? nat : "", "table"));
      }
      for (const [id, value] of Object.entries(asRecord(table.entity))) {
        const source = entities.get(path.basename(name, ".json") + "/" + id);
        if (source) rows.push(...entityRows("PC-lt", rel, id, source, asRecord(value)));
      }
      continue;
    }

    const isAd = /^ads-(?:mh|pc)\.json$/.test(name);
    const isDeck = /^phrase-game\./.test(name);
    const jsonLayer = rel.includes("/es-lt/") || name.includes(".pc-lt.") ? "PC-lt" : layer;
    const data = readJson(file);
    function visit(value: unknown, id: string, layers: Layer[]) {
      if (!value || typeof value !== "object") return;
      if (Array.isArray(value)) {
        for (const [index, item] of value.entries()) {
          const { id: itemId, courses } = asRecord(item);
          const active = isAd && town === "PC" && Array.isArray(courses)
            ? layers.filter((l) => courses.includes(l === "PC-en" ? "sme" : "sm")) : layers;
          visit(item, id ? id + "[" + (itemId ?? index) + "]" : String(itemId ?? index), active);
        }
        return;
      }
      const { en, es, lt, nat, natEn, natLt, f, p, units, target, helper, u } = asRecord(value);
      for (const l of layers) {
        if (isAd && hasText(es) && hasText(en) && hasText(lt)) {
          const gloss = l === "PC-en" ? en : lt;
          const natural = l === "PC-en" ? natEn : natLt;
          rows.push({ ...makeRow(l, rel, id, es, gloss, hasText(natural) ? natural : chunks(gloss).join(" "), "ad"),
            authoredNat: hasText(natural) ? natural : "" });
        } else if (hasText(en) && hasText(lt) && (hasText(nat) || isAd || name === "scene-intros.json")) {
          rows.push({ ...makeRow(l, rel, id, en, lt, hasText(nat) ? nat : isAd ? chunks(lt).join(" ") : "", isAd ? "ad" : "sentence"),
            ...(isAd ? { authoredNat: hasText(nat) ? nat : "" } : {}) });
        } else if (isDeck && hasText(f) && hasText(p)) {
          // Gloss pairs are independent of the recorded natural prompt and karaoke word timings.
          const pairs = Array.isArray(u) ? u as [string, string][] : [[f, p]];
          rows.push(makeRow(l, rel, id, pairs.map(([es]) => es), pairs.map(([, gloss]) => gloss), p, "phrase"));
        } else if ((hasText(target) && hasText(helper) && Array.isArray(units)) || Array.isArray(u)) {
          const pairs = (Array.isArray(u) ? u : units) as unknown[];
          if (pairs.length && pairs.every((pair) => Array.isArray(pair) && hasText(pair[0]) && hasText(pair[1]))) {
            const columns = pairs as [string, string][];
            rows.push(makeRow(l, rel, id, columns.map(([t]) => t), columns.map(([, g]) => g), String(helper ?? lt ?? ""), "paired"));
          }
        }
      }
      for (const [key, child] of Object.entries(asRecord(value))) visit(child, id ? id + "." + key : key, layers);
    }
    visit(data, "", isAd && town === "PC" ? ["PC-en", "PC-lt"] : [jsonLayer]);
  }
  return rows;
}

async function collect(repo: string, town: Town) {
  const primary = await collectModules(repo, town === "MH" ? "MH-lt" : "PC-en");
  const json = jsonRows(repo, town, primary.entities);
  if (town === "MH") return [...primary.rows, ...json];

  const lt = await collectModules(repo, "PC-lt");
  // The tables own their rows. Add rendered rows from stand-alone overlays and the runtime's
  // fallbacks where no table row supplies the displayed wording.
  const tableRows = new Set(json.filter((row) => row.layer === "PC-lt").map((row) => JSON.stringify(wording(row))));
  const fallback = lt.rows.filter((row) => !tableRows.has(JSON.stringify(wording(row))));
  return [...primary.rows, ...json, ...fallback];
}

export function compare(current: Row[], base: Row[]): Line[] {
  const identity = (row: Row) => JSON.stringify([row.layer, row.file, row.id]);
  const local = (row: Row) => JSON.stringify([row.file, wording(row)]);
  const exact = (row: Row) => JSON.stringify([identity(row), wording(row)]);
  const used = new Set<Row>();
  const matched = new Set<Row>();
  // Match exact rows first, then moved/reindexed rows within the same file.
  // A copy in a new file is new content, including p25–p30 scene intros and learner tables.
  for (const signature of [exact, local]) {
    const candidates = new Map<string, Row[]>();
    for (const row of base) {
      if (used.has(row)) continue;
      const key = signature(row);
      const bucket = candidates.get(key) ?? [];
      bucket.push(row);
      candidates.set(key, bucket);
    }
    for (const row of current) {
      if (matched.has(row)) continue;
      const found = candidates.get(signature(row))?.pop();
      if (!found) continue;
      used.add(found);
      matched.add(row);
    }
  }
  const previous = new Set(base.map(identity));
  const previousTargets = new Set(base.map((row) => JSON.stringify([row.layer, row.file, row.targetChunks])));
  const copies = new Map<string, number>();
  return current.map((row): Line => {
    const signature = local(row);
    const copy = (copies.get(signature) ?? 0) + 1;
    copies.set(signature, copy);
    const change = matched.has(row) ? "unchanged" : previous.has(identity(row)) ||
      previousTargets.has(JSON.stringify([row.layer, row.file, row.targetChunks])) ? "changed" : "new";
    const live = row.live && change === "unchanged" && previous.has(identity(row));
    return { ...row, live, change, inScope: change !== "unchanged",
      key: digest([signature, copy]), flags: live ? [] : glossFlags(row) };
  }).sort((a, b) => a.layer.localeCompare(b.layer) || a.file.localeCompare(b.file) || a.id.localeCompare(b.id));
}

function collectBase(repo: string, town: Town, mergeBase: boolean) {
  const live = town === "MH" ? "origin/main" : "origin/spanish-edition";
  const revision = mergeBase ? execFileSync("git", ["merge-base", live, "HEAD"], { cwd: repo, encoding: "utf8" }).trim() : live;
  const parent = pairedWorkspace ? path.resolve(repo, "../tmp") : os.tmpdir();
  mkdirSync(parent, { recursive: true });
  const snapshot = mkdtempSync(path.join(parent, "gloss-base-"));
  try {
    const paths = ["src", "package.json"];
    if (town === "PC") paths.push("tools/edition-overlay.mjs");
    const archive = execFileSync("git", ["archive", revision, ...paths], { cwd: repo, maxBuffer: 64 * 1024 * 1024 });
    execFileSync("tar", ["-xf", "-", "-C", snapshot], { input: archive });
    symlinkSync(path.join(repo, "node_modules"), path.join(snapshot, "node_modules"), "dir");
    return snapshot;
  } catch (error) {
    rmSync(snapshot, { recursive: true, force: true });
    throw error;
  }
}

/** Signals for reviewing aligned literal glosses. A multiword chunk can still be idiomatic. */
export function naturalSignals(row: Pick<Row, "glossChunks">): string[] {
  return [
    ...(row.glossChunks.some((chunk) => /^—/u.test(chunk.trim())) ? ["dash"] : []),
    ...(row.glossChunks.some((chunk) => /[\p{L}\p{N}][-‑][\p{L}\p{N}]/u.test(chunk)) ? ["hyphen"] : []),
    ...(row.glossChunks.some((chunk) => words(chunk).length > 1) ? ["multi-word"] : []),
  ];
}

function naturalException(line: Row) {
  // Sponsor sign-offs are complete localized names rather than interlinear text.
  if (line.format === "ad" && line.id.endsWith(".signature") && line.targetChunks.length === 1) return true;
  // The complete “Na, šypsokis!” is the natural Lithuanian ad headline.
  return line.layer === "MH-lt" && line.format === "ad" && line.id === "mh-ad-068.headline";
}

function conventionalHyphens(line: Pick<Row, "glossChunks">) {
  const hyphenated = line.glossChunks.flatMap((chunk) => words(chunk.replaceAll("‑", "-"))).filter((word) => word.includes("-"));
  // English compound words, number spellings and a work's title keep their real hyphen.
  // The Lithuanian skater's ta-dam keeps the hyphen of the interjection.
  return hyphenated.every((word) => /^(?:push-up|brand-name|three-cornered|twenty-(?:one|two|three|four|five|six|seven|eight|nine)|ta-dam)$/.test(word));
}

function naturalComparison(text: string): string {
  return text.normalize("NFC").toLowerCase().replace(/(?<=[\p{L}\p{N}])[-‑](?=[\p{L}\p{N}])/gu, "−")
    .replace(/[\p{P}\s]+/gu, " ").trim();
}

/** A copied gloss is only a reading when it can already be read as a natural sentence. */
export function copiesLiteralGloss(line: Pick<Row, "glossChunks" | "nat">): boolean {
  const gloss = line.glossChunks.join(" ");
  if (naturalComparison(line.nat) !== naturalComparison(gloss)) return false;
  const signals = naturalSignals(line);
  return (signals.includes("dash") && /—/u.test(line.nat)) ||
    (signals.includes("hyphen") && !conventionalHyphens(line));
}

function stats(lines: Line[]) {
  const scoped = lines.filter((line) => line.inScope);
  const flagged = (rows: Line[]) => rows.filter((line) => line.flags.length).length;
  const percent = (count: number, total: number) => total ? (100 * count / total).toFixed(1) + "%" : "—";
  return [lines.length, lines.filter((line) => line.live).length, scoped.length, flagged(lines),
    ...flagNames.map((flag) => {
      const all = lines.filter((line) => line.flags.includes(flag));
      return all.length + " / " + all.filter((line) => line.inScope).length;
    }),
    percent(flagged(lines), lines.length), flagged(scoped), percent(flagged(scoped), scoped.length)];
}

function describe(line: Line) {
  return line.layer + " " + line.file + " #" + line.id;
}

function summary(lines: Line[]) {
  const byFile = new Map<string, Line[]>();
  const byLayer = new Map<Layer, Line[]>();
  for (const line of lines) {
    const name = line.layer + " | " + line.file;
    if (!byFile.has(name)) byFile.set(name, []);
    if (!byLayer.has(line.layer)) byLayer.set(line.layer, []);
    byFile.get(name)!.push(line);
    byLayer.get(line.layer)!.push(line);
  }
  const headers = "Lines | Live | In scope | Flagged | count | long | long_chunk | dash_content | All flagged % | Scope flagged | Scope flagged %";
  const divider = " | ".concat(Array(11).fill("---:").join(" | "), " |");
  const table = (entries: [string, Line[]][], prefix: string) => [
    "| " + prefix + " | " + headers + " |",
    "| " + prefix.split(" | ").map(() => "---").join(" | ") + divider,
    ...entries.map(([name, rows]) => "| " + name + " | " + stats(rows).join(" | ") + " |"),
  ];
  const worst = [...byFile].sort((a, b) =>
    b[1].filter((line) => line.inScope && line.flags.length).length -
    a[1].filter((line) => line.inScope && line.flags.length).length || a[0].localeCompare(b[0])).slice(0, 10);
  const mismatches = lines.filter((line) => line.flags.includes("count"));
  return [
    "# b33 gloss inventory",
    "",
    "Maple Harbor is compared with `origin/main`. Puerto Colibrí is compared with `origin/spanish-edition`. Scope covers new or changed rows in each file and layer, including new p25–p30 scene intros and learner tables. Only unchanged original p25–p30 rows are marked live. Identical wording moved within one file is matched once against the base; a copy in a new file remains in scope.",
    "",
    "A row is flagged if it triggers at least one heuristic. Each per-flag column gives all matches / in-scope matches. Translation-only rows from street dialogue, radio spots, reactions, texts and related content count toward the inventory with zero gloss columns.",
    "",
    "The inventory covers authored templates and entity forms, including module-generated rows, literal handler calls, saved phrase-deck pairs, ads, scene intros and the PC learner tables. Conversation FM's packed turns carry a sentence translation. Runtime player names, amounts and other substitutions reuse the audited templates. Course books, stories and Radio/Karaoke song glosses load from course endpoints and have no complete corpus in the game checkout. User-created cards depend on local play state.",
    "",
    "## Totals", "",
    ...table([...byLayer], "Layer"),
    ...(byLayer.has("PC-en") && byLayer.has("PC-lt") ? [
      "", ...table([["PC (both layers)", lines.filter((line) => line.town === "PC")]], "Town"),
    ] : []),
    "",
    "## Ten files with the most flagged in-scope rows", "",
    ...table(worst, "Layer | File"),
    "",
    "## By file and layer", "",
    ...table([...byFile], "Layer | File"),
    "",
    "## Column-count mismatches", "",
    "The literal-gloss baseline is empty. Every in-scope column-count mismatch fails lint. Recognized expressions, fused forms, compounds and names are registered in `src/content/gloss-allow.ts`.",
    "",
    ...mismatches.map((line) => {
      const id = line.id.split("␟")[0].replaceAll("`", "'");
      return "- " + line.layer + " `" + line.file + "` — `" + id + "` (" +
        line.targetChunks.length + " target / " + line.glossChunks.length + " gloss, " +
        (line.inScope ? "in scope" : line.live ? "live" : "unchanged") + ", key `" + line.key + "`)";
    }),
    ...(mismatches.length ? [] : ["No column-count mismatches."]),
    "",
  ].join("\n");
}

function writeJson(file: string, value: unknown) {
  writeFileSync(file, JSON.stringify(value, null, 2) + "\n");
}

async function main() {
  const args = process.argv.slice(2);
  const town = process.env.VITE_EDITION === "es" || process.env.EDITION === "es" ||
    existsSync(path.join(root, "src/editions/es/edition.ts")) ? "PC" : "MH";
  const natAudit = args.includes("--nat-audit") || args.includes("--nat-lint");
  const base = collectBase(root, town, natAudit);
  let lines: Line[];
  try {
    lines = compare(await collect(root, town), await collect(base, town));
  } finally {
    rmSync(base, { recursive: true, force: true });
  }

  const scope = lines.filter((line) => line.inScope);
  if (natAudit) {
    const rows = scope.filter((line) => ["sentence", "table", "paired", "phrase", "ad"].includes(line.format)
      // PC's gym imports this module for its keys. The s35 situation supplies the actual utterances.
      && !(line.town === "PC" && line.file.endsWith("/gym-lines.ts")));
    const candidates = rows.flatMap((line) => {
      const signals = naturalSignals(line);
      const gloss = line.glossChunks.join(" ");
      const written = (line.authoredNat ?? line.nat).trim();
      const same = naturalComparison(written) === naturalComparison(gloss);
      if (!written) return [{ ...line, signals, reason: "missing" }];
      return same ? [{ ...line, signals, reason: "matches gloss" }] : [];
    });
    if (args.includes("--nat-lint")) {
      const failures = candidates.filter((line) => {
        if (!line.signals.length || naturalException(line)) return false;
        if (line.reason === "missing") return true;
        return copiesLiteralGloss({ ...line, nat: line.authoredNat ?? line.nat });
      });
      if (failures.length) throw new Error("Missing natural translations:\n" + failures.map(describe).join("\n"));
      console.log(town + " natural-translation lint checked " + rows.length + " in-scope rows");
      return;
    }
    const out = args.includes("--out") ? path.resolve(args[args.indexOf("--out") + 1]) : inventoryDir;
    mkdirSync(out, { recursive: true });
    writeJson(path.join(out, town + "-nat-candidates.json"), candidates);
    writeJson(path.join(out, town + "-lines.json"), lines);
    console.log(town + ": " + rows.length + " in-scope gloss rows, " + candidates.length + " for review");
    return;
  }
  if (args.includes("--write-baseline")) {
    const baseline: Baseline = {
      comment: "The flagged row keys and countBaseline should both shrink to [] after the b33 gloss pass.",
      flagged: scope.flatMap((line) => line.flags.filter((flag) => flag !== "count").map((flag) => line.key + "/" + flag)),
      countBaseline: scope.filter((line) => line.flags.includes("count")).map((line) => line.key),
    };
    writeJson(baselinePath, baseline);
  }
  if (args.includes("--lint")) {
    const baseline = readJson(baselinePath) as Baseline;
    const flagged = new Set(baseline.flagged);
    const countBaseline = new Set(baseline.countBaseline);
    const failures = scope.flatMap((line) => {
      const flags = line.flags.filter((flag) => flag === "count" ? !countBaseline.has(line.key)
        : !flagged.has(line.key + "/" + flag));
      return flags.length ? [describe(line) + " — " + flags.join(", ")] : [];
    });
    // A street line must keep its word-by-word gloss row, including the regional variants.
    for (const line of lines) {
      if (line.format === "translation" && streetFile.test(line.file)) {
        failures.push(describe(line) + " — street line without a gloss row");
      }
    }
    if (failures.length) throw new Error("Gloss regressions:\n" + failures.join("\n"));
    console.log(town + " gloss lint checked " + scope.length + " in-scope rows");
    return;
  }

  const out = args.includes("--out") ? path.resolve(args[args.indexOf("--out") + 1]) : inventoryDir;
  mkdirSync(out, { recursive: true });
  writeJson(path.join(out, town + "-lines.json"), lines);
  const combined = (["MH", "PC"] as const).flatMap((edition) => {
    const file = path.join(out, edition + "-lines.json");
    return edition === town ? lines : existsSync(file) ? readJson(file) as Line[] : [];
  });
  writeFileSync(path.join(out, "SUMMARY.md"), summary(combined));
  console.log(town + ": " + lines.length + " rows, " + scope.length + " in scope");
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((error: unknown) => { console.error(error); process.exitCode = 1; });
}
