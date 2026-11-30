// Offline bounded play-through. For PC load the edition hook after tsx and run once per learner.
import { existsSync, readFileSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { EDITION } from "../src/edition";
import { GLOBAL } from "../src/content/global";
import { NPCS } from "../src/content/npcs";
import { SITUATIONS } from "../src/content/situations";
import { audioDir, coachVoice, npcVoice } from "../src/content/voices";
import { audioKey, withoutAddressedNames } from "../src/audio-key";
import { buildNlu, Conversation, type ConvOptions, type TurnOut } from "../src/convo/dialogue";
import { compose, setVariety, type Sentence } from "../src/convo/compose";
import { ipaForSentence } from "../src/convo/ipa";
import { spokenNumbers } from "../src/convo/sayAlign";
import { answerFrames, exampleVars, modelAnswers } from "../src/convo/suggest";
import type { SituationDef } from "../src/content/types";
import { DEFAULT_AUTO, playSim } from "./sim-play";
import { memoizeParse, type ParseCache } from "./replay-nlu";
import { extraContent, formalAddress, learnerCoverage } from "./playthrough-content";

const root = path.resolve(import.meta.dirname, "..");
const town = EDITION.id === "es" ? "pc" : "mh";
const args = process.argv.slice(2);
const flag = (name: string) => args.find((arg) => arg.startsWith(`--${name}=`))?.split("=").slice(1).join("=");
const only = args.filter((arg) => !arg.startsWith("--"));
const scope = SITUATIONS.filter((sit) => only.length ? only.some((id) => sit.id.startsWith(id)) : /^(p2[4-9]|p30|s(?:3[1-5]|[6-9]\d)|x\d)/.test(sit.id));
const lan = flag("lan") ?? path.resolve(root, "../../lan");
type Variety = Parameters<typeof setVariety>[0];
const varietyArgs = (flag("variety") ?? "default").split(",") as Variety[];
if (varietyArgs.some((v) => !["default", "neutral", "spain"].includes(v))) throw new Error("Unexpected variety");
if (varietyArgs.length > 1 && flag("out") && !flag("out")!.includes("{variety}")) {
  throw new Error("Use {variety} in --out when checking several varieties");
}
const maxStates = Number(flag("states") ?? 240);
const maxDepth = Number(flag("depth") ?? 40);
const seeds = Number(flag("seeds") ?? 4);
const simSeeds = Number(flag("sim-seeds") ?? 4);
const probeLimit = Number(flag("probes") ?? 16);
const read = (file: string) => existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
const manifest = read(path.join(root, "public", audioDir(), "manifest.json"));
const lanMap = read(path.join(lan, `map-${town}.json`));
const repaired = path.join(lan, "b7-repaired", town);
const repairedKeys = new Set(existsSync(repaired) ? readdirSync(repaired).filter((file) => file.endsWith(".mp3")).map((file) => file.slice(0, -4)) : []);
// Variety changes the wording and voices, while the recognizer uses the same grammar
// and target lexicon. An iterator per variety lets the walks reuse parses for each situation.
const parseCache = new Map<string, ParseCache>();
const audits = varietyArgs.map((v) => audit(v));
for (let pending = audits.length; pending > 0;) {
  pending = 0;
  for (const it of audits) if (!(await it.next()).done) pending++;
  parseCache.clear();
}

async function* audit(variety: Variety) {
  const output = flag("out")?.replace("{variety}", variety) ?? `playthrough-${town}-${EDITION.helper}-${variety}.json`;
  const checkpoint = output + ".partial";
  const old = args.includes("--resume") && existsSync(checkpoint) ? read(checkpoint) : null;
  const previous = new Map<string, Counts>((old?.counts ?? []).map((count: Counts) => [count.id, count]));
  const inspectedBefore: number = old?.inspected ?? 0;
  const clips = new Map<string, Clip>();
  const findings = new Map<string, Finding>();
  for (const c of (old?.clips ?? []) as Clip[]) clips.set(JSON.stringify([c.where, c.key, c.shown]), c);
  for (const f of (old?.findings ?? []) as Finding[]) findings.set(JSON.stringify([f.kind, f.where, f.detail]), f);
  const inspected = new Set<string>();
  const wordChecks = new Map<string, boolean>();
  const clipSources = new Map<string, string[]>();
  type Finding = { kind: string; where: string; detail: string; trace?: string[] };
  type Clip = { key: string; voice: string; speed: number; say: string; shown: string; source: string; where: string; found: string[] };
  const report = (kind: string, where: string, detail: string, trace?: string[]) => {
    const key = JSON.stringify([kind, where, detail]);
    if (!findings.has(key)) findings.set(key, { kind, where, detail, trace });
  };
  const names = [EDITION.simPlayer.name, EDITION.simPlayer.surname];
  const normalized = (text: string) => text.toLowerCase().replace(/’/g, "'").match(/[\p{L}\d']+/gu)?.join(" ") ?? "";
  function sameWords(shown: string, say: string) {
    const expand = (text: string) => text.replace(/\bJAV\b/g, "Jungtinėse Amerikos Valstijose").replaceAll("&", "and");
    const source = expand(shown).split(/\s+/);
    const said = spokenNumbers(source, say);
    const display = source.flatMap((word, i) => said[i] ?? word).join(" ");
    return normalized(display) === normalized(say);
  }

  function clip(where: string, voice: string, speed: number, say: string, shown = say, addressNames: string[] = []) {
    if (!normalized(say)) {
      if (normalized(shown)) report("empty-spoken-text", where, shown);
      return;
    }
    const exact = audioKey(voice, speed, say);
    const withoutName = withoutAddressedNames(say, addressNames);
    const alternative = withoutName && audioKey(voice, speed, withoutName);
    const sources = (key: string) => {
      const cached = clipSources.get(key);
      if (cached) return cached;
      const found = [
        ...(Object.hasOwn(manifest, key) ? ["manifest"] : []),
        ...(typeof lanMap[key] === "string" && existsSync(lanMap[key]) ? ["LAN map"] : []),
        ...(repairedKeys.has(key) ? ["LAN repaired"] : []),
      ];
      clipSources.set(key, found);
      return found;
    };
    const exactSources = sources(exact);
    const key = !exactSources.length && alternative && sources(alternative).length ? alternative : exact;
    const spoken = key === alternative ? withoutName! : say;
    const found = key === exact ? exactSources : sources(key);
    const id = JSON.stringify([where, key, shown]);
    if (!clips.has(id)) clips.set(id, { key, voice, speed, say: spoken, shown, source: say, where, found });
    if (!sameWords(shown, say)) {
      report("display-vs-spoken-source", where, `${key} | ${shown} ⟂ ${say}`);
    }
  }

  function sentence(where: string, s: Sentence) {
    const id = JSON.stringify([where, s.units, s.say]);
    if (inspected.has(id)) return;
    inspected.add(id);
    const units = s.units.length ? s.units.map((u) => u.en) : s.en.split(/\s+/);
    if (!units.length || s.units.some((u) => /[\p{L}\d]/u.test(u.en) && !u.lt?.trim())) report("missing-gloss", where, s.en);
    if (!s.units.length && s.en.trim()) report("translation-only", where, s.en);
    try {
      const ipa = ipaForSentence(units, s.say);
      for (const [i, unit] of units.entries()) {
        if (/[\p{L}\d]/u.test(unit) && !ipa[i]) report("empty-IPA-unit", where, unit);
        for (const word of unit.split(/\s+|[—–]|-(?=\p{L})/u)) {
          if (!/\p{L}/u.test(word) || /\d/.test(word)) continue;
          let missing = wordChecks.get(word);
          if (missing === undefined) {
            missing = !ipaForSentence([word])[0]?.trim();
            wordChecks.set(word, missing);
          }
          if (missing) report("empty-IPA-word", where, word);
        }
      }
    } catch (error) { report("IPA-throws", where, `${s.en}: ${String(error)}`); }
  }

  function makeObserver(sit: SituationDef) {
    const variants = new Set<string>();
    return (conv: Conversation, out: TurnOut) => {
      for (const line of out.lines) {
        const srcs = sit.lines[line.lineId] ?? GLOBAL.lines[line.lineId] ?? [];
        const npc = NPCS[line.npc];
        const gender = conv.opt.player.gender;
        const bindings = JSON.stringify([line.lineId, line.npc, gender, line.vars]);
        const observe = (i: number, s: Sentence) => {
          const where = `${sit.id}:NPC:${line.lineId}[${i}]`;
          sentence(where, s);
          clip(where, npcVoice(npc), npc?.speed ?? 1, s.say, s.en, names);
        };
        observe(line.variant, line.sentence);
        if (variants.has(bindings)) continue;
        variants.add(bindings);
        for (const [i, src] of srcs.entries()) if (i !== line.variant) {
          try {
            observe(i, compose(src, line.vars, { look: conv.look, addressee: gender, speaker: npc?.gender, formal: formalAddress(npc) }));
          } catch (error) { report("variant-throws", `${sit.id}:${line.lineId}[${i}]`, String(error)); }
        }
      }
    };
  }

  const offeredCache = new Map<string, Map<string, boolean>>();
  function options(conv: Conversation): Map<string, boolean> {
    const sit = conv.sit;
    const { hints, suggest } = conv.support();
    const group = (id: string) => sit.hints[id] ?? GLOBAL.hints[id];
    const gender = conv.opt.player.gender;
    const npc = NPCS[conv.lastLines.at(-1)?.npc ?? conv.speakerId];
    const signature = JSON.stringify([suggest, hints, gender, npc?.id]);
    const cached = offeredCache.get(signature);
    if (cached) return cached;
    const answers = new Map<string, boolean>();
    const opts = { formal: formalAddress(npc), gender, npcGender: npc?.gender ?? "f", vars: exampleVars() } as const;
    const add = (id: string, s: Sentence) => {
      const where = `${sit.id}:option:${id}`;
      sentence(where, s);
      clip(where, coachVoice(gender), 1, s.say, s.en, names);
      answers.set(s.en, true);
    };
    for (const sg of suggest) {
      const own = sg.hint && group(sg.hint) ? sg.hint : undefined;
      const chips = !sg.options ? [] : typeof sg.options === "string" ? (sit.entities?.[sg.options] ?? []).map((e) => e.id) : sg.options;
      const more = hints.filter((id) => id !== "g_clarify" && id !== own && group(id));
      for (const chip of [undefined, ...new Set(chips)]) {
        const primary = own ? modelAnswers(sit, group(own), chip, opts, 3) : [];
        if (own && primary.length) {
          for (const s of primary) add(own, s);
          continue;
        }
        const seen = new Set<string>();
        for (const id of more) for (const s of modelAnswers(sit, group(id), undefined, opts, 3)) {
          if (seen.size < 3 && !seen.has(s.en)) { seen.add(s.en); add(id, s); }
        }
        if (!seen.size) for (const id of [...(own ? [own] : []), ...more]) {
          for (const { s } of answerFrames(sit, group(id), id === own ? chip : undefined, opts, 3)) {
            if (seen.size < 3 && !seen.has(s.en)) { seen.add(s.en); sentence(`${sit.id}:frame:${id}`, s); }
          }
        }
      }
    }
    // The additional phrases panel also renders each full example with a speaker button.
    for (const id of new Set([...hints, "g_clarify"])) {
      const g = group(id);
      if (!g) continue;
      for (const entity of [undefined, ...(g.slot ? sit.entities?.[g.slot] ?? [] : []).map((e) => e.id)]) {
        for (const s of modelAnswers(sit, g, entity, opts, g.items.length)) add(id, s);
      }
    }
    offeredCache.set(signature, answers);
    return answers;
  }

  const waiting = (c: Conversation) => c.pending?.id ?? c.effectiveStep()?.id ?? c.step ?? "(none)";
  function digest(c: Conversation) {
    return JSON.stringify([c.step, c.pending?.id, c.expectedIntents(), c.s, c.said, c.speakerId, c.completed, c.ended, c.memoryOut, [...c.twists], c.awaitingSoundConfirmation]);
  }
  type Replay = { sit: SituationDef; opt: ConvOptions };
  const silence = "␀silence";
  const input = (conv: Conversation, say: string) => say === silence ? conv.silence() : conv.input(say);
  type Node = { trace: string[]; config: Replay; to: Set<string>; complete: boolean; at: string; cut?: boolean };
  type Counts = { id: string; sims: number; simFailures: number; seeds: number; states: number; options: number; probes: number; complete: number; exits: number; cap: number; dead: number };
  const counts: Counts[] = [];
  for (const sit of scope) {
    const saved = previous.get(sit.id);
    if (saved) { counts.push(saved); yield; continue; }
    setVariety(variety);
    const stats: Counts = { id: sit.id, sims: 0, simFailures: 0, seeds, states: 0, options: 0, probes: 0, complete: 0, exits: 0, cap: 0, dead: 0 };
    counts.push(stats);
    const observe = makeObserver(sit);
    offeredCache.clear();
    let parsed = parseCache.get(sit.id);
    if (!parsed) parseCache.set(sit.id, parsed = new Map());
    const nlu = memoizeParse(buildNlu(sit, GLOBAL, NPCS), parsed);
    const sharedNlu: NonNullable<ConvOptions["sharedNlu"]> = new Map([[sit.id, nlu]]);
    console.error("Starting", sit.id);
    const tests = sit.tests?.filter((test) => test.intent !== "none") ?? [];
    const auto = (sit.sims ?? []).map((sim) => sim.auto ?? {});
    const anchors = new Map<string, { trace: string[]; config: Replay }>();
    const partialMatch = (need: unknown, actual: unknown): boolean =>
      need !== null && typeof need === "object"
        ? actual !== null && typeof actual === "object" && Object.entries(need).every(([key, value]) =>
          partialMatch(value, (actual as Record<string, unknown>)[key]))
        : Object.is(need, actual);
    const knownProgress = new Set<string>();
    for (const sim of sit.sims ?? []) for (let seed = 1; seed <= simSeeds; seed++)
      for (const datePartner of sit.id === "s84-date" ? ["sam", "emma"] : [undefined]) {
      stats.sims++;
      const gender = seed % 2 ? "m" : "f";
      let trace: string[] = [];
      try {
        const run = playSim(sit, sim, seed, { gender, sharedNlu, datePartner,
          onTurn: (conv, t, out) => {
            if (t) trace.push(t.say);
            observe(conv, out);
            if (!conv.ended) {
              options(conv);
              const anchor = JSON.stringify([waiting(conv), gender, datePartner, conv.speakerId, conv.support().suggest]);
              if (!anchors.has(anchor)) anchors.set(anchor, { trace: trace.slice(), config: { sit: conv.sit, opt: conv.opt } });
            }
            if (t?.moved && out.understood) knownProgress.add(t.waiting);
          },
        });
        const expectedState = sim.expect.state;
        if (run.conv.completed !== (sim.expect.complete ?? true) || run.openAtCompletion.length ||
            (expectedState && !partialMatch(expectedState, run.conv.s))) {
          stats.simFailures++;
          report("script-result", sit.id, `${sim.name} | seed ${seed} | ${waiting(run.conv)} | checklist ${run.openAtCompletion.join(", ")}${expectedState && !partialMatch(expectedState, run.conv.s) ? " | state differs" : ""}`, trace);
        }
        if (run.unused) report("script-unused", sit.id, `${sim.name} | ${run.firstUnused}`, trace);
      } catch (error) {
        stats.simFailures++;
        report("script-throws", sit.id, `${sim.name} | ${String(error)}`, trace);
      }
    }
    for (let seed = 1; seed <= seeds; seed++) {
      const gender = seed % 2 ? "m" : "f";
      const opt: ConvOptions = {
        global: GLOBAL, npcs: NPCS, player: { ...EDITION.simPlayer, gender, datePartner: seed % 4 < 2 ? "sam" : "emma" },
        visits: (seed - 1) % 3, seed, sharedNlu, memory: {},
      };
      const initial = { sit, opt };
      function replay(trace: string[], config = initial) {
        const conv = new Conversation(config.sit, config.opt);
        const start = conv.start();
        for (const say of trace) input(conv, say);
        return { conv, start };
      }
      const nodes = new Map<string, Node>();
      const queue: string[] = [];
      const enqueue = (conv: Conversation, trace: string[], config: Replay, anchor = false) => {
        const key = JSON.stringify([config.opt.player.gender, config.opt.player.datePartner, digest(conv)]);
        if (nodes.has(key)) return key;
        if (conv.completed) stats.complete++;
        if (conv.ended && !conv.completed) stats.exits++;
        const cut = !anchor && !conv.ended && (queue.length >= maxStates || trace.length >= maxDepth);
        if (cut) stats.cap++;
        nodes.set(key, { trace, config, to: new Set(), complete: conv.completed, at: waiting(conv), cut });
        if (!cut && !conv.ended) queue.push(key);
        return key;
      };
      try {
        const { conv, start } = replay([]);
        observe(conv, start);
        enqueue(conv, [], initial);
        for (const { trace, config } of anchors.values()) {
          if (config.opt.player.gender !== gender) continue;
          enqueue(replay(trace, config).conv, trace, config, true);
        }
      } catch (error) { report("start-throws", sit.id, `seed ${seed} | ${String(error)}`); }
      for (const key of queue) {
        const node = nodes.get(key)!;
        stats.states++;
        try {
          const { conv } = replay(node.trace, node.config);
          const offered = options(conv);
          const expected = conv.expectedIntents();
          const at = waiting(conv);
          const hasYes = !!(conv.pending?.yes || conv.effectiveStep()?.yes);
          const hasNo = !!(conv.pending?.no || conv.effectiveStep()?.no);
          const supplemental = tests.filter((test) => expected.includes(test.intent) && (!test.step || test.step === at)).map((test) => test.say);
          const candidates = new Map(offered);
          for (const say of [...new Set(supplemental)].slice(0, probeLimit)) if (!candidates.has(say)) candidates.set(say, false);
          for (const defaults of auto) if (defaults[at] && !candidates.has(defaults[at])) candidates.set(defaults[at], false);
          if (!conv.pending && conv.effectiveStep()?.onSilence) candidates.set(silence, false);
          if (hasYes || conv.awaitingSoundConfirmation) candidates.set("Sí.", false);
          if (hasNo || conv.awaitingSoundConfirmation) candidates.set("No.", false);
          if (DEFAULT_AUTO[at]) candidates.set(DEFAULT_AUTO[at], false);
          let accepted = 0, progressed = 0;
          for (const [say, shown] of candidates) {
            const trace = [...node.trace, say];
            if (shown) stats.options++; else stats.probes++;
            try {
              const next = replay(node.trace, node.config).conv;
              const out = input(next, say);
              if (!out) continue;
              observe(next, out);
              if (out.understood) accepted++;
              else if (shown && !out.prefix && !out.checking) report("option-rejected", `${sit.id}:${at}`, say, trace);
              if (digest(next) !== digest(conv) && (out.understood || out.checking || next.ended)) {
                progressed++;
                node.to.add(enqueue(next, trace, node.config));
              }
            } catch (error) { report("turn-throws", `${sit.id}:${at}`, `${say} | ${String(error)}`, trace); }
          }
          if (!node.complete && !accepted && !knownProgress.has(at)) report("no-accepted-probe", `${sit.id}:${at}`, JSON.stringify(expected), node.trace);
          if (!node.complete && !progressed && !knownProgress.has(at)) report("no-progress-probe", `${sit.id}:${at}`, JSON.stringify(expected), node.trace);
        } catch (error) { report("state-throws", `${sit.id}:${node.at}`, String(error), node.trace); }
      }
      const reachable = new Set([...nodes].filter(([, node]) => node.complete || node.cut).map(([id]) => id));
      let changed = true;
      while (changed) {
        changed = false;
        for (const [id, node] of nodes) if (!reachable.has(id) && [...node.to].some((to) => reachable.has(to))) {
          reachable.add(id);
          changed = true;
        }
      }
      for (const id of queue) {
        const node = nodes.get(id)!;
        if (reachable.has(id) || knownProgress.has(node.at)) continue;
        stats.dead++;
        report("no-completion-in-graph", `${sit.id}:${node.at}`, `seed ${seed}`, node.trace);
      }
    }
    console.error(sit.id, JSON.stringify(stats));
    if (args.includes("--checkpoint")) save(checkpoint);
    yield;
  }
  setVariety(variety);
  for (const [where, detail] of await learnerCoverage(scope)) report("LT-table", where, detail);
  console.error("Auditing street, ads, scenes, and kit lines");
  if (!args.includes("--no-extra")) await extraContent({ scope, variety, sentence, clip, report });
  function save(file: string) {
    const result = { town, learner: EDITION.helper, variety, inventory: { manifest: Object.keys(manifest).length, lanMap: Object.keys(lanMap).length, repaired: repairedKeys.size }, counts, inspected: inspectedBefore + inspected.size, findings: [...findings.values()], clips: [...clips.values()] };
    writeFileSync(file + ".tmp", JSON.stringify(result));
    renameSync(file + ".tmp", file);
  }
  save(output);
}
