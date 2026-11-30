import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { audioKey } from "../../src/audio-key";
import { coachVoice } from "../../src/content/voices";
import { setVariety } from "../../src/convo/compose";
import { SITUATIONS } from "../../src/content/situations";
import type { SituationDef } from "../../src/content/types";
import { modelAnswers, exampleVars } from "../../src/convo/suggest";
import { NPCS } from "../../src/content/npcs";
import { extraStarts } from "./kit-edition";
import { visitKit } from "./kit";
import { playSim } from "../sim-play";
import { groupsAt, optionsAt, prepareNlu, restore, sharedNlu } from "./conversation";
import { formalFor } from "./edition";
import { genders, lan, output, readIfPresent, root, town, writeJson, type ConversationContext, type LearnerLine } from "./paths";

const args = process.argv.slice(2);
const all = args.includes("--all");
const includeUnrecorded = args.includes("--include-unrecorded");
const variety = args.find(arg => arg.startsWith("--variety="))?.slice(10) ?? "default";
if (variety !== "default" && variety !== "neutral" && variety !== "spain") throw new Error(`Unknown variety: ${variety}`);
setVariety(variety);
const quick = args.includes("--one-seed");
const only = args.find((arg) => arg.startsWith("--only="))?.slice("--only=".length).split(",");
const destination = args.find((arg) => arg.startsWith("--out="))?.slice("--out=".length);
const folder = town === "mh" ? "audio-v2" : "audio-es";
const live = town === "mh" ? "origin/main" : "origin/spanish-edition";
const added = new Set(execFileSync("git", ["--no-optional-locks", "diff", "--diff-filter=A", "--name-only", `${live}...HEAD`], { cwd: root, encoding: "utf8" }).trim().split("\n"));
const staging = args.find(arg => arg.startsWith("--staging="))?.slice(10);
const manifestPaths = [...(staging ? [path.resolve(staging)] : []), path.join(root, "public", folder), ...(
  town === "mh" ? ["b29-dist-mh", "b7-dist-mh", "dist-mh"] : ["b29-dist-pclt", "b29-dist-pcen", "b7-dist-pclt", "dist-pclt"]
).map((dist) => path.join(lan, dist, folder))];
const recorded = new Set(manifestPaths.flatMap((base) => Object.keys(readIfPresent(path.join(base, "manifest.json"), {}))));
const map = readIfPresent<Record<string, string>>(path.join(lan, `map-${town}.json`), {});
const rows = new Map<string, LearnerLine>();

function clipFor(key: string) {
  return [
    path.join(lan, "b7-repaired", town, key + ".mp3"),
    ...manifestPaths.map((base) => path.join(base, key + ".mp3")),
    map[key],
    path.join(lan, `cache-${town}`, key + ".mp3"),
  ].find((place) => place && path.isAbsolute(place) && existsSync(place)) ?? null;
}

function add(situation: string, id: string, text: string, say: string, context: LearnerLine["context"], options: string[],
  inScope: boolean, gender: ConversationContext["gender"], sim = false, pieces?: string[]) {
  const key = audioKey(coachVoice(gender, true), 1, say);
  const pieceKeys = pieces?.map((piece) => audioKey(coachVoice(gender, true), 1, piece));
  const parts = pieceKeys?.map(clipFor);
  const clipParts = parts?.every((place) => place !== null) ? parts as string[] : undefined;
  const clip = pieces ? clipParts?.[0] ?? null : clipFor(key);
  const known = pieceKeys ? pieceKeys.every((k) => recorded.has(k) || !!map[k]) : recorded.has(key) || !!map[key];
  if (!includeUnrecorded && !sim && !clip && !known) return;
  const unique = JSON.stringify([situation, id.startsWith("sim:") ? id : id.replace(/@.*$/, ""), key, options]);
  if (!rows.has(unique)) rows.set(unique, {
    town, situation, id, text, say, audioKey: key, clip, ...(clipParts ? { clipParts } : {}),
    ...(clip ? {} : { missing: known ? "remote-only" : "no-recording" }),
    options, inScope, context,
  });
}

function listConversation(sit: SituationDef, inScope: boolean) {
  prepareNlu(sit);
  const visited = new Set<string>();
  const moments: { id: string; context: ConversationContext; expected: string[]; options: string[] }[] = [];
  function visit(conv: ReturnType<typeof restore>, context: ConversationContext) {
    const npc = NPCS[conv.lastTurn.at(-1)?.npc ?? conv.speakerId];
    const moment = conv.pending?.id ?? conv.effectiveStep()?.id ?? "open";
    const groups = groupsAt(conv);
    const signature = JSON.stringify([context.gender, npc?.id, moment, conv.expectedIntents(), groups.map(({ id, g }) => [id, g.items.map((item) => item.id)])]);
    if (visited.has(signature)) return;
    visited.add(signature);
    const options = optionsAt(conv, context.gender, []).map((item) => item.en);
    moments.push({ id: moment, context, expected: conv.expectedIntents(), options });
    for (const { id, g } of groups) {
      const chips = conv.support().suggest.filter((suggestion) => suggestion.hint === id).flatMap(({ options }) =>
        Array.isArray(options) ? options : (sit.entities?.[options ?? ""] ?? []).map((e) => e.id));
      for (const choice of new Set([undefined, ...chips])) {
        const chosen = choice ? { [id]: choice } : undefined;
        const list = choice ? optionsAt(conv, context.gender, [], chosen).map((item) => item.en) : options;
        const models = modelAnswers(sit, g, choice, {
          formal: formalFor(npc), gender: context.gender, npcGender: npc?.gender ?? "f", vars: exampleVars(),
        }, Infinity);
        for (const [i, model] of models.entries()) add(sit.id, `hint:${moment}:${id}:${i + 1}${choice ? "@" + choice : ""}`,
          model.en, model.say, { ...context, chosen }, list, inScope, context.gender);
      }
    }
  }

  for (const gender of genders) {
    for (const [index, sim] of (sit.sims ?? []).entries()) {
      const seen = new Set<number>();
      for (const seed of new Set([sim.seed ?? 1, ...(quick ? [] : [0, 2, 3, 4, 5])])) {
        const prefix: string[] = [];
        playSim(sit, sim, seed, {
          gender, sharedNlu,
          beforeTurn(conv, turn) {
            const context = { sim: index, seed, gender, prefix: [...prefix] };
            visit(conv, context);
            if (!turn.auto && (!seen.has(turn.index) || seed === sim.seed)) {
              const options = optionsAt(conv, gender, [turn.say]);
              const say = options.find((option) => option.en === turn.say)?.say ?? turn.say;
              add(sit.id, `sim:${index + 1}:${turn.index + 1}`, turn.say, say, context, options.map((option) => option.en), inScope, gender, true);
              seen.add(turn.index);
            }
            prefix.push(turn.say);
          },
        });
      }
      for (const [i, say] of sim.turns.entries()) if (!seen.has(i)) add(sit.id,
        `sim:${index + 1}:${i + 1}`, say, say, null, [], inScope, gender, true);
    }
    for (const seed of [0, 1, 2]) {
      const context = { seed, gender, prefix: [] };
      visit(restore(sit, context), context);
    }
  }
  for (const gender of genders) for (const start of extraStarts(sit.id)) {
    const context = { ...start, gender };
    visit(restore(sit, context), context);
  }

}

const scope = (id: string) => [...added].some((file) => file.endsWith(`/situations/${id}.ts`)) || /^p(?:25|26|27|28|29|30)b?-/.test(id);
const kitOnly = args.includes("--kit-only");
const olderOnly = args.includes("--older-only");
const kitScope = (id: string) => scope(id) ||
  (id === "s83-invite-call" && added.has("src/game/phone/meeting.ts")) ||
  (id === "s66-taxi" && (added.has("src/game/taxi/mode.ts") || added.has("src/game/road/mode.ts"))) ||
  (id === "s72-cafe" && added.has("src/game/barista/mode.ts")) ||
  (id === "s85-dinner" && added.has("src/game/gofish/mode.ts")) ||
  (id === "x01-surf" && added.has("src/game/surf/mode.ts"));
if (!kitOnly) for (const sit of SITUATIONS) {
  if ((!only || only.includes(sit.id)) && (olderOnly ? !scope(sit.id) : all || !!only || scope(sit.id))) {
    const before = rows.size;
    listConversation(sit, !!only || scope(sit.id));
    console.error(sit.id + ": " + (rows.size - before));
  }
}
visitKit((id) => (!only || only.includes(id)) && (olderOnly ? !kitScope(id) : all || kitScope(id)),
  (situation, id, text, say, context, options, gender, pieces) =>
    add(situation, id, text, say, context, options, kitScope(situation), gender, false, pieces));
const list = [...rows.values()];
const file = destination ? path.resolve(destination) : path.join(output, `${town}-${kitOnly ? "kit-" : olderOnly ? "older-" : all ? "all-" : ""}list.json`);
writeJson(file, list);
console.error(`${town}: ${list.length} rows, ${new Set(list.filter((row) => row.clip).map((row) => row.audioKey)).size} local clips → ${file}`);
process.stdout.write(JSON.stringify(list) + "\n");
