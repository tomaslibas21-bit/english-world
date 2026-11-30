import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { audioKey } from "../../src/audio-key";
import { batchVoicePrice, capCheck, estimatePrice, request, sceneLines, type Line } from "./voice-batch-es";

const b48 = path.resolve(import.meta.dirname, "../../..");
const work = path.join(b48, "pc-voicing");
const requestDir = path.join(work, "requests");
const batchName = "001-b48-retakes";
const keepFirstKeys = new Set(["b41a20951cb4", "4973b33b0a66", "efc9151ab5ba"]);
assert.equal(process.env.PC_VOICING, work, "Set PC_VOICING to b48/pc-voicing.");
assert.equal(process.env.PC_CAP, "0.10", "Set PC_CAP to 0.10.");

const read = <T>(file: string): T => JSON.parse(fs.readFileSync(file, "utf8"));
const priorWork = (round: string) => path.join(b48, "..", round, "pc-voicing");
const priorLines = (round: string, file: string) => read<Line[]>(path.join(priorWork(round), "requests", file));
const historical = (round: string) => read<Record<string, { tokens: number }>>(path.join(priorWork(round), "recorded.json"));

const directions: Record<string, string> = {
  dc8b4290f0cb: "Pronounce the country name Kenia distinctly, with clear syllables Ke-nia. Include the full final sentence.",
  "073892641292": "Start audibly and clearly with Está, then say bien.",
  "17a873bd6961": "Start clearly with Son, then say cuarenta y cinco pesos.",
  fb57fedfacde: "Start immediately with Falta. Use a natural pause between the two sentences.",
  e330b6841584: "Say pesos exactly as written, with no diminutive ending.",
  d2e135eb848e: "Articulate the final n of Sin distinctly before lima so both words are clearly audible.",
};
const spelledKeys = ["1018d2e2d452", "152760a42820", "74e0d7211c59", "cffde05f5f06", "07005c7fe0d7", "b41a20951cb4"];
const b37Keys = [...spelledKeys, "dc8b4290f0cb", "4973b33b0a66"];
const b37New = new Set(read<string[]>(path.join(b48, "../b37/voice-prep/pc-new-keys.json")));
const b37Lines = priorLines("b37", "011-b37-new.lines.json");
const b37Usage = historical("b37");
const b40Lines = [...priorLines("b40", "008-x16-chat.lines.json"), ...priorLines("b40", "009-x16-polo-help.lines.json")];
const b40Narrators = priorLines("b40", "010-x16-narration.lines.json");
const b40Usage = historical("b40");
const currentNarration = sceneLines().filter((line) => line.where === "scene:x16-cocos:2");
const coconut = read<{ key: string; expected: string; voice: string; decision: "retake" | "needs voice" }[]>(
  path.join(priorWork("b40"), "x16-needs-retake.json"),
);
assert.equal(coconut.length, 10);
assert.equal(coconut.filter((entry) => entry.decision === "retake").length, 6);

function sessionLine(line: Line, tokens: number, round?: string) {
  assert.equal(audioKey(line.voice, line.speed, line.say), line.key, `Key mismatch: ${line.key}`);
  assert(Number.isInteger(tokens) && tokens > 0, `No historical token count: ${line.key}`);
  const spelling = spelledKeys.includes(line.key);
  const keepFirstTake = keepFirstKeys.has(line.key);
  assert(!keepFirstTake || round, `No first take to keep: ${line.key}`);
  const takeCount = keepFirstTake ? 0 : spelling ? 2 : 3;
  const delivery = spelling
    ? "After the written introduction, read every written letter name separately in order, with a clear, steady pace and a brief, even gap between names. Include repeated letters. Speak the written letter names and keep the names separate even if the letters would form a word."
    : (directions[line.key] ?? "Read the full invitation as one natural sentence.");
  const style = `${line.style}; Say exactly the written words once, in order, from the first word to the last. Do not add, drop or replace words, fillers, or interjections. ${delivery}`;
  return {
    line: { ...line, lang: line.lang ?? "es", style },
    spelling,
    keepFirstTake,
    takeIds: Array.from({ length: takeCount }, (_, i) => `${line.key}_t${i + 1}`),
    baselineAudioTokens: tokens,
    firstTake: round ? path.join(priorWork(round), "audio-es", `${line.key}.mp3`) : null,
  };
}

const targets = b37Keys.map((key) => {
  assert(b37New.has(key), `Missing from b37 new keys: ${key}`);
  const line = b37Lines.find((item) => item.key === key);
  assert(line, `Missing original b37 request: ${key}`);
  return sessionLine(line, b37Usage[key].tokens, "b37");
});
for (const { key, expected, voice, decision } of coconut) {
  const old = decision === "retake";
  const line = (old ? b40Lines : currentNarration).find((item) => item.key === key);
  assert(line && line.say === expected && line.voice === voice, `Coconut source mismatch: ${key}`);
  const tokens = old
    ? b40Usage[key].tokens
    : Math.max(...b40Narrators.filter((item) => item.voice === voice).map((item) => b40Usage[item.key].tokens));
  targets.push(sessionLine(line, tokens, old ? "b40" : undefined));
}
assert.equal(new Set(targets.map(({ line }) => line.key)).size, 18);

const manifest = targets.map(({ line, spelling, firstTake, keepFirstTake, takeIds }) => ({
  key: line.key, expected: line.say, shown: line.shown, language: line.lang, voice: line.voice,
  spelling, firstTake, keepFirstTake, takeIds,
}));
const lines = targets.flatMap(({ line, baselineAudioTokens, takeIds }) => takeIds.map((key, i) => ({
  ...line, key, gameKey: line.key, take: i + 1, baselineAudioTokens,
})));

const sidecar = JSON.stringify(lines, null, 2) + "\n";
const payload = lines.map((line) => JSON.stringify({ key: line.key, request: request(line.text, line.gv, line.style) })).join("\n") + "\n";
const plan = JSON.stringify(manifest, null, 2) + "\n";
const files = new Map([
  [path.join(requestDir, `${batchName}.jsonl`), payload],
  [path.join(requestDir, `${batchName}.lines.json`), sidecar],
  [path.join(work, "take-plan.json"), plan],
]);
const standard = estimatePrice(lines).price;
const priorAudioTokens = lines.reduce((sum, line) => sum + line.baselineAudioTokens, 0);
const promptTokens = lines.reduce((sum, line) => sum + Math.ceil((line.text.length + line.style.length) / 4 + 12), 0);
const historicalEstimate = batchVoicePrice(promptTokens, priorAudioTokens);
const kept = manifest.filter((line) => line.keepFirstTake).length;
console.log(`${targets.length} keys, ${kept} keep their first take, ${lines.length} requests in ${batchName}.jsonl.`);
console.log("Batch tool estimate $%s. Prior-usage estimate $%s (%d audio tokens plus estimated prompt tokens).",
  standard.toFixed(4), historicalEstimate.toFixed(4), priorAudioTokens);

const jobsFile = path.join(work, "jobs.json");
const jobs = fs.existsSync(jobsFile) ? read<{ file: string; count: number; batch?: string }[]>(jobsFile) : [];
const expectedJob = path.join("requests", `${batchName}.jsonl`);
if (process.argv[2] === "check") {
  assert.deepEqual(fs.readdirSync(requestDir).filter((name) => name.endsWith(".jsonl")), [`${batchName}.jsonl`]);
  for (const [file, contents] of files) assert(fs.readFileSync(file, "utf8") === contents, `Prepared file changed: ${file}`);
  assert(jobs.length <= 1 && jobs.every((job) => job.file === expectedJob && job.count === lines.length && job.batch),
    "Staging has an unexpected batch job.");
  const estimate = Math.max(standard, historicalEstimate);
  if (estimate > Number(process.env.PC_CAP)) {
    console.error(`Refusing Gemini run: estimated $${estimate.toFixed(4)} exceeds the $0.10 cap.`);
    process.exit(2);
  }
  capCheck(jobs.length ? 0 : estimate, "b48 voice batch");
} else {
  assert.equal(process.argv[2], "prepare", "Use prepare or check.");
  assert.equal(jobs.length, 0, "The prepared files cannot be replaced after submission.");
  fs.mkdirSync(requestDir, { recursive: true, mode: 0o700 });
  for (const [file, contents] of files) {
    fs.writeFileSync(file + ".tmp", contents, { mode: 0o600 });
    fs.renameSync(file + ".tmp", file);
  }
}
