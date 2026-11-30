// Records the game's lines with Gemini voices (docs/VOICING-PLAN.md) through the Gemini Batch API: half the price of
// single requests, and Google works through each list on its own, usually within hours. The clips go to
// public/audio-v2/ with their own manifest; the game plays them once the v2 voices are on (src/content/voices.ts).
// The key is GEMINI_API_KEY in .env.local (git-ignored). It only ever goes into a request header; nothing prints it.
//   npx tsx tools/voice-batch.ts plan                         what would be recorded: clips, minutes, price (no key)
//   npx tsx tools/voice-batch.ts try "Hello!" --who=maggie    one clip right away, into voicing/try/ (--voice=, --style=)
//   npx tsx tools/voice-batch.ts prepare [--sample] [--size=4000] [--where=<prefix>] [--missing]   request files in voicing/requests/ (no key)
//   npx tsx tools/voice-batch.ts send [--kind=<suffix>]        uploads the prepared files and starts a batch for each
//   npx tsx tools/voice-batch.ts status                       each batch's state
//   npx tsx tools/voice-batch.ts fetch                        downloads finished batches and makes the clips
//   npx tsx tools/voice-batch.ts check                        Whisper listens to new clips, then each is heard again piece
//                                                             by piece for repeats (no key) → voicing/check.json
//   npx tsx tools/voice-batch.ts repeats --clips=<folder> [--keys=<file>] [--engine=parakeet|whisper|none] [--out=<file>]
//                                                             the piece-by-piece check over clips already made (all of
//                                                             the manifest's, or the listed keys): no key, nothing changed
//   npx tsx tools/voice-batch.ts cut --keys=<file> --clips=<folder> --to=<folder>     cuts the restart out of the listed clips;
//                                                             keeps the cuts that then say their line once (no key)
//   npx tsx tools/voice-batch.ts retake --keys=<file> --to=<folder>   new takes of the listed lines right away, each heard
//                                                             back before it is kept (key)
//   npx tsx tools/voice-batch.ts adopt --from=<folder>        a repair folder's lengths and repair versions into public/audio-v2/
//   npx tsx tools/voice-batch.ts redo [--below=0.8]           clips that failed the check go back to the next prepare
//   npx tsx tools/voice-batch.ts sheet                        a page to listen to the casting sample: voicing/sample/
//   npx tsx tools/voice-batch.ts upload [--parallel=4]        clips not on R2 yet → fluent-steps/game/audio-v2/
// --scenes (b20, 27 Nov 2026): the same commands for the scene cards' narration only (tools/scene-voices.ts), in a work
// folder of their own (voicing-scenes/): `prepare --scenes [--sample]`, `send --scenes`, … The check hears each
// clip in its own language (English or Lithuanian), and `upload --scenes` only ever writes new R2 objects
// (~/claude-work/b8/b8-voices/r2/r2_upload_new.py: each key must be missing, then it is put and read back).
// The list of lines is cached in voicing/lines.json until the content changes (--fresh makes it again).
// A clip is recorded again when its character's Gemini voice or style changes (voicing/recorded.json says which
// voice and style made each clip), at most 4 times.
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { execFile, spawn } from "node:child_process";
import { promisify } from "node:util";
import { createHash } from "node:crypto";
import { audioKey } from "../src/audio-key";
import { NPCS, COACH_VOICE } from "../src/content/npcs";
import { npcVoice } from "../src/content/voices";
import { AMBIENT_VOICES } from "../src/content/ambient";
import { levenshtein } from "../src/convo/normalize";
import { enumerateAll, reachReport, type Utt } from "./enumerate";
import { adUtterances } from "./ad-utterances";
import { roleFor, STREET, where } from "./casting";
import { SITUATIONS } from "../src/content/situations";
import { decodeAudio, encodeClip, geminiText, trimAndNormalize } from "./audio-util";
import { addedByBoth, cutRepeats, findRepeats, hearPieces, judgePieces, type Clip, type Edition, type Heard } from "./voice-pieces";
import { NARRATORS, sceneUtts } from "./scene-voices";

const ROOT = path.resolve(import.meta.dirname, "..");
/** The scene cards' narration alone (tools/scene-voices.ts), in its own work folder. */
const SCENES = process.argv.includes("--scenes");
const WORK = path.join(ROOT, SCENES ? "voicing-scenes" : "voicing");
// Stage fetched takes away from the installed manifest when comparing replacements.
const OUT = process.env.MH_VOICE_OUT ?? path.join(ROOT, "public/audio-v2");
const WAV = path.join(WORK, "wav16");
const MANIFEST = path.join(OUT, "manifest.json");
const RECORDED = path.join(WORK, "recorded.json");
const JOBS = path.join(WORK, "jobs.json");
const CHECK = path.join(WORK, "check.json");
const MODEL = "gemini-3.8-flash-tts";
const API = "https://generativelanguage.googleapis.com";
/** $ per 1M audio tokens; 25 tokens are one second of speech. The batch price doubles after 31 Dec 2026. */
const PRICE = { batch: 4.5, batchFrom2027: 9, tokensPerSecond: 25 };
const MAX_TRIES = 4;

const args = process.argv.slice(2);
const cmd = args[0];
const flag = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const has = (name: string) => args.includes(`--${name}`);

interface Line { key: string; voice: string; speed: number; say: string; text: string; gv: string; style: string; who: string; where: string; lang?: "en" | "lt" }
interface Recorded { gv: string; style: string; text: string; tries: number; ok: boolean; sec?: number; tokens?: number; why?: string }
interface Job { file: string; count: number; uploaded?: string; batch?: string; state?: string; stats?: unknown; results?: string; fetched?: boolean; created?: string }

const readJson = <T,>(f: string, fallback: T): T => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : fallback);
function writeJson(f: string, v: unknown) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f + ".tmp", JSON.stringify(v, null, f === MANIFEST ? undefined : 1));
  fs.renameSync(f + ".tmp", f);
}
const mp3Of = (key: string) => path.join(OUT, key + ".mp3");

// ---------------------------------------------------------------- the key and the API
function apiKey(): string {
  let k = process.env.GEMINI_API_KEY;
  const f = path.join(ROOT, ".env.local");
  if (!k && fs.existsSync(f)) {
    for (const row of fs.readFileSync(f, "utf8").split(/\r?\n/)) {
      const m = /^\s*(?:export\s+)?GEMINI_API_KEY\s*=\s*(.*)$/.exec(row);
      if (m) k = m[1].trim().replace(/^(['"])(.*)\1$/, "$2");
    }
  }
  if (!k) { console.error("No Gemini key: add a line GEMINI_API_KEY=… to .env.local in this folder."); process.exit(1); }
  return k;
}
let KEY = "";
async function api<T = any>(url: string, init: RequestInit = {}): Promise<T> {
  KEY ||= apiKey();
  const r = await fetch(url.startsWith("http") ? url : API + url, { ...init, headers: { "x-goog-api-key": KEY, "Content-Type": "application/json", ...(init.headers || {}) } });
  if (!r.ok) throw new Error(`${init.method ?? "GET"} ${url.split("?")[0]} → ${r.status}: ${(await r.text()).slice(0, 600)}`);
  return (await r.json()) as T;
}

/** How the voice is named in a request: Google's docs for gemini-3.8-flash-tts show `voiceConfig.voice`, older models
 *  `voiceConfig.prebuiltVoiceConfig.voiceName`. `try` finds out which one the API takes and keeps it here. */
const CONFIG = path.join(WORK, "config.json");
const voiceShape = (): "voice" | "prebuilt" => readJson<{ voiceShape?: "voice" | "prebuilt" }>(CONFIG, {}).voiceShape ?? "voice";

/** One request: the line as a verbatim transcript, the manner as speech_metadata.style (never read aloud). */
const request = (text: string, voice: string, style: string, shape = voiceShape()) => ({
  contents: [{ role: "user", parts: [{ text, speech_metadata: { style } }] }],
  generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: shape === "voice" ? { voice } : { prebuiltVoiceConfig: { voiceName: voice } } } },
});

// ---------------------------------------------------------------- the lines
function newestSource(): number {
  let t = 0;
  const adData = path.join(ROOT, "src/content/ads");
  const walk = (p: string) => {
    if (p === adData) return;
    const s = fs.statSync(p);
    if (s.isDirectory()) for (const f of fs.readdirSync(p)) walk(path.join(p, f));
    else t = Math.max(t, s.mtimeMs);
  };
  for (const p of ["src/content", "src/convo", "src/audio-key.ts", "src/game/street/lines.ts", "tools/enumerate.ts"]) walk(path.join(ROOT, p));
  return t;
}
function utterances(): Utt[] {
  const cache = path.join(WORK, "lines.json");
  if (!has("fresh") && fs.existsSync(cache) && fs.statSync(cache).mtimeMs > newestSource()) return readJson<Utt[]>(cache, []);
  const { utts, errors, unreached, unfilled } = enumerateAll({ v2: true, fuzzRuns: 120, log: (s) => process.stdout.write("\r" + s.padEnd(70)) });
  process.stdout.write("\n");
  // the reachability check before any voicing (18 Nov 2026): lines no simulated play reaches, item lines left unfilled
  writeJson(path.join(WORK, "reach.json"), { unreached, unfilled });
  console.log(reachReport(unreached, unfilled) + `\n(the list: ${path.join(WORK, "reach.json")})`);
  if (errors.length) { console.log(`${errors.length} handler errors while listing lines (fix them first):`); for (const e of errors.slice(0, 10)) console.log("  ! " + e); process.exit(1); }
  writeJson(cache, utts);
  return utts;
}
/** A shared clip may have another situation's provenance in the full, deduplicated cache. */
function utterancesAt(prefix: string): Utt[] {
  const situation = SITUATIONS.find(({ id }) => prefix === id || prefix.startsWith(id + ":"));
  const matches = new Map<string, Utt>();
  const collect = (u: Utt) => {
    if (!u.where.startsWith(prefix)) return;
    const key = audioKey(u.voice, u.speed, u.say);
    if (!matches.has(key)) matches.set(key, u);
  };
  const { utts, errors } = enumerateAll({ v2: true, only: situation ? [situation.id] : undefined, onUtterance: collect });
  for (const u of utts) collect(u);
  if (errors.length) throw new Error(`${errors.length} handler errors while listing lines:
${errors.slice(0, 10).join("\n")}`);
  // Sam and Emma play the same role throughout s84. A rare reply may only have been
  // observed with one of them during enumeration, but either partner can say it.
  const date = SITUATIONS.find(({ id }) => id === "s84-date");
  if (date && (date.id.startsWith(prefix) || prefix.startsWith(date.id + ":"))) {
    const cast = [date.npc, ...(date.npcs ?? [])].map((id) => {
      const npc = NPCS[id];
      return { voice: npcVoice(npc, true), speed: npc.speed ?? 1 };
    });
    const voices = new Set(cast.map(({ voice }) => voice));
    for (const utterance of [...matches.values()]) {
      if (!utterance.where.startsWith(date.id + ":") || !voices.has(utterance.voice)) continue;
      for (const actor of cast) collect({ ...utterance, ...actor });
    }
  }
  return [...matches.values()];
}

/** Lines Gemini refuses as written ("PROHIBITED_CONTENT", a false alarm on a name), sent with the name in quotes,
 *  which it doesn't read out. The clip keeps the line's own key. */
const SAY_AS: Record<string, string> = { "I'm looking for Threads.": "I'm looking for \"Threads\"." };

function dialogLine(u: Utt): Line | undefined {
  if (!/[a-z0-9]/i.test(u.say)) return;
  const r = roleFor(u.voice);
  if (!r) return;
  return { key: audioKey(u.voice, u.speed, u.say), voice: u.voice, speed: u.speed, say: u.say,
    text: geminiText(SAY_AS[u.say] ?? u.say), gv: r.voice, style: r.style, who: r.who, where: u.where };
}

function allLines(prefix?: string): Line[] {
  if (SCENES) return sceneUtts().filter((u) => !prefix || u.where.startsWith(prefix)).map((u) => ({ key: u.key, voice: u.voice, speed: u.speed, say: u.say, text: geminiText(u.say), gv: NARRATORS[u.who].voice, style: NARRATORS[u.who].style, who: u.who, where: u.where, lang: u.lang }));
  const out: Line[] = [];
  const nobody = new Set<string>();
  const dialog = (prefix ? utterancesAt(prefix) : utterances()).filter((line) => !line.where.startsWith("ads/"));
  for (const u of [...dialog, ...adUtterances().filter((line) => !prefix || line.where.startsWith(prefix))]) {
    if (!/[a-z0-9]/i.test(u.say)) continue; // nothing to say: the game plays nothing (src/game/audio.ts)
    const line = dialogLine(u);
    if (line) out.push(line);
    else nobody.add(u.voice);
  }
  if (nobody.size) { console.log(`no casting for: ${[...nobody].join(", ")}`); process.exit(1); }
  return out;
}

/** About how long a line takes: the same line's length in the game's current voices, or from its words. */
function estimateSeconds(lines: Line[]): Map<string, number> {
  const v1: Record<string, number> = readJson(path.join(ROOT, "public/audio/manifest.json"), {});
  const old = (l: Line) => (l.who === "coach_f" || l.who === "coach_m" ? COACH_VOICE : l.who === "amb_f" ? AMBIENT_VOICES.f : l.who === "amb_m" ? AMBIENT_VOICES.m : NPCS[l.who]?.voice);
  return new Map(lines.map((l) => [l.key, v1[audioKey(old(l) ?? "", l.speed, l.say)] ?? 0.42 * l.say.split(/\s+/).length + 0.4]));
}

// ---------------------------------------------------------------- plan
function plan() {
  const lines = allLines();
  const est = estimateSeconds(lines);
  const per = new Map<string, { n: number; s: number }>();
  for (const l of lines) { const p = per.get(l.who) ?? { n: 0, s: 0 }; p.n++; p.s += est.get(l.key)!; per.set(l.who, p); }
  const total = [...est.values()].reduce((a, b) => a + b, 0);
  const tokens = total * PRICE.tokensPerSecond;
  console.log(`${lines.length} clips, about ${Math.round(total / 60)} min of speech, ${(tokens / 1e6).toFixed(2)}M audio tokens`);
  console.log(`price in batch: about $${((tokens / 1e6) * PRICE.batch).toFixed(2)} until 31 Dec 2026, $${((tokens / 1e6) * PRICE.batchFrom2027).toFixed(2)} after`);
  const manifest: Record<string, number> = readJson(MANIFEST, {});
  const done = lines.filter((l) => manifest[l.key]).length;
  if (done) console.log(`already recorded: ${done}`);
  console.log("\nclips per voice:");
  for (const [who, p] of [...per].sort((a, b) => b[1].n - a[1].n)) console.log(`  ${who.padEnd(12)} ${String(p.n).padStart(5)} clips  ${(p.s / 60).toFixed(1).padStart(5)} min  ${roleFor("g_" + who)?.voice}`);
  const odd = lines.filter((l) => /[()*[\]_{}<>|~^\\]/.test(l.say));
  if (odd.length) { console.log(`\n${odd.length} lines with characters a voice might read out:`); for (const l of odd.slice(0, 15)) console.log(`  ${l.who}: ${l.say}`); }
}

// ---------------------------------------------------------------- prepare
function jobsList(): Job[] { return readJson<Job[]>(JOBS, []); }
function linesFile(requestFile: string) { return requestFile.replace(/\.jsonl$/, ".lines.json"); }

/** Three lines per voice for the casting sample: short, middle and long ones the character really says. */
function sampleOf(lines: Line[]): Line[] {
  const pick: Line[] = [];
  const byWho = new Map<string, Line[]>();
  for (const l of lines) { if (!byWho.has(l.who)) byWho.set(l.who, []); byWho.get(l.who)!.push(l); }
  const spread = (ls: Line[], n: number) => {
    const own = ls.filter((l) => !l.where.startsWith("global") && !l.where.endsWith(":fuzz") && !l.where.includes(":soundcheck:") && l.say.length >= 20 && l.say.length <= 150);
    const pool = (own.length >= n ? own : ls).slice().sort((a, b) => a.say.length - b.say.length || a.say.localeCompare(b.say));
    return [0.2, 0.6, 0.95].slice(0, n).map((q) => pool[Math.min(pool.length - 1, Math.floor(q * pool.length))]).filter((l, i, a) => l && a.indexOf(l) === i);
  };
  for (const [who, ls] of byWho) if (!who.startsWith("coach_")) pick.push(...spread(ls, who.startsWith("amb_") ? 2 : 3));
  // the two coach voices say the same three example answers, so they can be compared
  const f = byWho.get("coach_f") ?? [], m = new Map((byWho.get("coach_m") ?? []).map((l) => [l.say, l]));
  for (const l of spread(f.filter((x) => m.has(x.say)), 3)) pick.push(l, m.get(l.say)!);
  return pick;
}

function prepare() {
  const size = Number(flag("size") ?? 4000);
  const prefix = flag("where");
  const missing = has("missing");
  const lines = allLines(prefix);
  const manifest: Record<string, number> = readJson(MANIFEST, {});
  const recorded: Record<string, Recorded> = readJson(RECORDED, {});
  const jobs = jobsList();
  const reqDir = path.join(WORK, "requests");
  fs.mkdirSync(reqDir, { recursive: true });
  // request files that were never sent are replaced; lines in batches still running are not asked for again
  const sent = new Set(jobs.map((j) => j.file));
  for (const f of fs.readdirSync(reqDir).filter((name) => name.endsWith(".jsonl"))) {
    if (sent.has(path.join("requests", f))) continue;
    const metadata = path.join(reqDir, f.replace(/\.jsonl$/, ".lines.json"));
    if (prefix) {
      const existing = readJson<Line[]>(metadata, []);
      if (!existing.length || !existing.every((l) => l.where.startsWith(prefix))) continue;
    }
    fs.rmSync(path.join(reqDir, f));
    fs.rmSync(metadata, { force: true });
  }
  const waiting = new Set<string>();
  for (const j of jobs) if (!j.fetched && !/FAILED|CANCELLED|EXPIRED/.test(j.state ?? "")) for (const l of readJson<Line[]>(path.join(WORK, linesFile(j.file)), [])) waiting.add(l.key);
  const same = (r: Recorded | undefined, l: Line) => !!r && r.gv === l.gv && r.style === l.style && r.text === l.text;
  // --ads: only the in-town reading ads' clips (b24), for a worktree without the recorded clips on disk
  const scoped = lines.filter((l) => (!has("ads") || l.where.startsWith("ads/")) && (!missing || !Object.hasOwn(manifest, l.key)));
  const pool = has("sample") ? sampleOf(scoped) : scoped;
  const tired: Line[] = [];
  const need = pool.filter((l) => {
    if (waiting.has(l.key)) return false;
    const r = recorded[l.key];
    if (manifest[l.key] && fs.existsSync(mp3Of(l.key)) && same(r, l)) return false;
    if (same(r, l) && r!.tries >= MAX_TRIES) { tired.push(l); return false; }
    return true;
  });
  if (tired.length) console.log(`${tired.length} lines failed ${MAX_TRIES} times and are left for a person to look at (voicing/recorded.json)`);
  if (!need.length) { console.log("nothing to record"); return; }
  let n = Math.max(0, ...fs.readdirSync(reqDir).map((f) => Number(f.split("-")[0]) || 0), ...jobs.map((j) => Number(path.basename(j.file).split("-")[0]) || 0));
  const kind = has("sample") ? "sample" : "lines";
  const est = estimateSeconds(need);
  for (let i = 0; i < need.length; i += size) {
    const part = need.slice(i, i + size);
    const name = `${String(++n).padStart(3, "0")}-${kind}`;
    fs.writeFileSync(path.join(reqDir, name + ".jsonl"), part.map((l) => JSON.stringify({ key: l.key, request: request(l.text, l.gv, l.style) })).join("\n") + "\n");
    writeJson(path.join(reqDir, name + ".lines.json"), part);
  }
  const sec = need.reduce((a, l) => a + est.get(l.key)!, 0);
  console.log(`${need.length} lines in ${Math.ceil(need.length / size)} request file(s) in ${path.relative(ROOT, reqDir)}/, about ${Math.round(sec / 60)} min, about $${((sec * PRICE.tokensPerSecond / 1e6) * PRICE.batch).toFixed(2)} in batch`);
}

// ---------------------------------------------------------------- send, status
async function send() {
  const jobs = jobsList();
  const reqDir = path.join(WORK, "requests");
  const kind = flag("kind");
  const files = fs.existsSync(reqDir) ? fs.readdirSync(reqDir).filter((f) =>
    f.endsWith(".jsonl") && (!kind || f.replace(/^\d+-/, "").replace(/(?:-[ab])*\.jsonl$/, "") === kind)).sort() : [];
  const todo = files.map((f) => path.join("requests", f)).filter((f) => !jobs.some((j) => j.file === f));
  if (!todo.length) { console.log("nothing prepared to send (npx tsx tools/voice-batch.ts prepare)"); return; }
  KEY ||= apiKey();
  // Google lets only so much batch work run at once (Tier 2: 100,000 "active concurrent batch tokens" for this
  // model). A file it refuses waits while other batches run; a file refused with nothing running is split in two.
  const queue = [...todo];
  while (queue.length) {
    const file = queue.shift()!;
    try { await sendOne(file, jobs); } catch (e: any) {
      if (!/→ 429/.test(e.message) || !/concurrent|enqueued/i.test(e.message)) throw e;
      const running = jobs.some((j) => !j.fetched && /PENDING|RUNNING|QUEUED/.test(j.state ?? ""));
      const lines = readJson<Line[]>(path.join(WORK, linesFile(file)), []);
      if (running || lines.length < 200) { console.log(`no room for ${path.basename(file)} while other batches run: it waits (${queue.length + 1} files to send)`); return; }
      queue.unshift(...splitRequestFile(file));
      console.log(`${path.basename(file)} is too big to run alone: split in two`);
    }
  }
}

/** Splits a prepared, unsent request file into two halves (…-a, …-b) and returns them. */
function splitRequestFile(file: string): string[] {
  const rows = fs.readFileSync(path.join(WORK, file), "utf8").split("\n").filter(Boolean);
  const lines = readJson<Line[]>(path.join(WORK, linesFile(file)), []);
  const half = Math.ceil(rows.length / 2);
  const out: string[] = [];
  for (const [suffix, from, to] of [["a", 0, half], ["b", half, rows.length]] as const) {
    const f = file.replace(/\.jsonl$/, `-${suffix}.jsonl`);
    const keys = new Set(rows.slice(from, to).map((r) => JSON.parse(r).key));
    fs.writeFileSync(path.join(WORK, f), rows.slice(from, to).join("\n") + "\n");
    writeJson(path.join(WORK, linesFile(f)), lines.filter((l) => keys.has(l.key)));
    out.push(f);
  }
  fs.rmSync(path.join(WORK, file));
  fs.rmSync(path.join(WORK, linesFile(file)));
  return out;
}

async function sendOne(file: string, jobs: Job[]) {
  {
    const bytes = fs.readFileSync(path.join(WORK, file));
    const name = `maple-harbor-${path.basename(file, ".jsonl")}`;
    const start = await fetch(`${API}/upload/v1beta/files`, {
      method: "POST",
      headers: { "x-goog-api-key": KEY, "X-Goog-Upload-Protocol": "resumable", "X-Goog-Upload-Command": "start", "X-Goog-Upload-Header-Content-Length": String(bytes.length), "X-Goog-Upload-Header-Content-Type": "application/jsonl", "Content-Type": "application/json" },
      body: JSON.stringify({ file: { display_name: name } }),
    });
    const uploadUrl = start.headers.get("x-goog-upload-url");
    if (!start.ok || !uploadUrl) throw new Error(`upload start → ${start.status}: ${(await start.text()).slice(0, 400)}`);
    const up = await fetch(uploadUrl, { method: "POST", headers: { "X-Goog-Upload-Offset": "0", "X-Goog-Upload-Command": "upload, finalize" }, body: bytes });
    if (!up.ok) throw new Error(`upload → ${up.status}: ${(await up.text()).slice(0, 400)}`);
    const uploaded = (await up.json()).file?.name as string;
    const job: Job = { file, count: readJson<Line[]>(path.join(WORK, linesFile(file)), []).length, uploaded, created: new Date().toISOString() };
    const b = await api(`/v1beta/models/${MODEL}:batchGenerateContent`, { method: "POST", body: JSON.stringify({ batch: { display_name: name, input_config: { file_name: uploaded } } }) });
    job.batch = b.name;
    job.state = b.metadata?.state ?? b.state ?? "JOB_STATE_PENDING";
    jobs.push(job);
    writeJson(JOBS, jobs); // at once: starting a batch twice would record (and pay for) it twice
    console.log(`${file}: ${job.count} lines → ${job.batch} (${job.state})`);
  }
}

async function status(quiet = false): Promise<Job[]> {
  const jobs = jobsList();
  for (const j of jobs) {
    if (j.fetched || !j.batch) continue;
    const b = await api(`/v1beta/${j.batch}`);
    const md = b.metadata ?? {};
    j.state = md.state ?? b.state ?? j.state;
    j.stats = md.batchStats ?? b.batchStats ?? j.stats;
    j.results = b.response?.responsesFile ?? md.output?.responsesFile ?? b.output?.responsesFile ?? b.dest?.fileName ?? md.dest?.fileName ?? j.results;
  }
  writeJson(JOBS, jobs);
  if (!quiet) {
    for (const j of jobs) console.log(`${path.basename(j.file)}  ${j.batch ?? "not sent"}  ${j.fetched ? "fetched" : j.state}  ${j.stats ? JSON.stringify(j.stats) : ""}`);
    const reqDir = path.join(WORK, "requests");
    const unsent = (fs.existsSync(reqDir) ? fs.readdirSync(reqDir) : []).filter((f) => f.endsWith(".jsonl") && !jobs.some((j) => j.file === path.join("requests", f))).length;
    const running = jobs.filter((j) => !j.fetched && /PENDING|RUNNING|QUEUED/.test(j.state ?? "")).length;
    const toFetch = jobs.filter((j) => !j.fetched && /SUCCEEDED$/.test(j.state ?? "")).length;
    const failed = jobs.filter((j) => !j.fetched && /FAILED|CANCELLED|EXPIRED/.test(j.state ?? "")).length;
    console.log(`left: ${unsent} files to send, ${running} batches running, ${toFetch} to fetch, ${failed} failed`);
  }
  return jobs;
}

// ---------------------------------------------------------------- fetch
/** Runs `fn` over items with at most `n` at a time. */
async function pool<T>(items: AsyncIterable<T> | Iterable<T>, n: number, fn: (t: T) => Promise<void>) {
  const running = new Set<Promise<void>>();
  for await (const it of items as AsyncIterable<T>) {
    const p = fn(it).finally(() => running.delete(p));
    running.add(p);
    if (running.size >= n) await Promise.race(running);
  }
  await Promise.all(running);
}

/** Makes clips from one results file. Returns [made, problems]. */
async function makeClips(resultsFile: string, lines: Line[]): Promise<[number, number]> {
  const byKey = new Map(lines.map((l) => [l.key, l]));
  const manifest: Record<string, number> = readJson(MANIFEST, {});
  const recorded: Record<string, Recorded> = readJson(RECORDED, {});
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(WAV, { recursive: true });
  let made = 0, bad = 0, n = 0;
  const save = () => { writeJson(MANIFEST, manifest); writeJson(RECORDED, recorded); };
  // one row is one clip (about 200 KB); the reader pauses the file while rows wait
  const rows = readline.createInterface({ input: fs.createReadStream(resultsFile, { highWaterMark: 1 << 20 }), crlfDelay: Infinity });
  await pool(rows, 6, async (row) => {
    if (!row.trim()) return;
    const o = JSON.parse(row);
    const l = byKey.get(o.key);
    if (!l) return;
    const prev = recorded[l.key];
    const tries = (prev && prev.gv === l.gv && prev.style === l.style && prev.text === l.text ? prev.tries : 0) + 1;
    const fail = (why: string) => { bad++; recorded[l.key] = { gv: l.gv, style: l.style, text: l.text, tries, ok: false, why }; };
    try {
      const cand = o.response?.candidates?.[0];
      const parts = (cand?.content?.parts ?? []).filter((p: any) => p.inlineData?.data);
      if (!parts.length) return fail(o.error?.message ?? o.status?.message ?? `no audio (${cand?.finishReason ?? "no answer"})`);
      const chunks = parts.map((p: any) => decodeAudio(Buffer.from(p.inlineData.data, "base64"), p.inlineData.mimeType));
      const rate = chunks[0].rate;
      const all = new Float32Array(chunks.reduce((a: number, c: { samples: Float32Array }) => a + c.samples.length, 0));
      let at = 0;
      for (const c of chunks) { all.set(c.samples, at); at += c.samples.length; }
      const clip = trimAndNormalize(all, rate);
      const sec = +(clip.length / rate).toFixed(2);
      if (sec < 0.25) return fail("silent");
      const tmp = mp3Of(l.key) + `.${process.pid}.tmp`;
      await encodeClip(clip, rate, tmp, path.join(WAV, l.key + ".wav"));
      fs.renameSync(tmp, mp3Of(l.key));
      manifest[l.key] = sec;
      recorded[l.key] = { gv: l.gv, style: l.style, text: l.text, tries, ok: true, sec, tokens: o.response?.usageMetadata?.candidatesTokenCount };
      made++;
    } catch (e: any) { fail(e.message); }
    if (++n % 200 === 0) { save(); process.stdout.write(`\r  ${n} clips`); }
  });
  save();
  process.stdout.write("\n");
  return [made, bad];
}

async function fetchAll() {
  const jobs = await status(true);
  let any = false;
  for (const j of jobs) {
    // the docs name the states both JOB_STATE_… and BATCH_STATE_…
    if (j.fetched || !/SUCCEEDED$/.test(j.state ?? "")) continue;
    any = true;
    if (!j.results) { console.log(`${j.batch}: finished, but names no results file`); continue; }
    const local = path.join(WORK, "results", `${j.batch!.split("/").pop()}.jsonl`);
    if (!fs.existsSync(local)) {
      fs.mkdirSync(path.dirname(local), { recursive: true });
      KEY ||= apiKey();
      const r = await fetch(`${API}/download/v1beta/${j.results}:download?alt=media`, { headers: { "x-goog-api-key": KEY } });
      if (!r.ok || !r.body) throw new Error(`download ${j.results} → ${r.status}: ${(await r.text()).slice(0, 400)}`);
      await pipeline(Readable.fromWeb(r.body as any), fs.createWriteStream(local + ".tmp"));
      fs.renameSync(local + ".tmp", local);
    }
    console.log(`${path.basename(j.file)}: making clips from ${path.relative(ROOT, local)} (${(fs.statSync(local).size / 1048576).toFixed(0)} MB)`);
    const [made, bad] = await makeClips(local, readJson<Line[]>(path.join(WORK, linesFile(j.file)), []));
    j.fetched = true;
    writeJson(JOBS, jobs);
    console.log(`  ${made} clips made, ${bad} without a usable clip (they go into the next prepare)`);
  }
  if (!any) console.log("no finished batch to fetch yet (npx tsx tools/voice-batch.ts status)");
  const recorded: Record<string, Recorded> = readJson(RECORDED, {});
  const tokens = Object.values(recorded).reduce((a, r) => a + (r.tokens ?? 0), 0);
  if (tokens) console.log(`audio tokens so far: ${(tokens / 1e6).toFixed(2)}M ≈ $${((tokens / 1e6) * PRICE.batch).toFixed(2)} in batch`);
}

// ---------------------------------------------------------------- try
async function tryOne() {
  const text = args.slice(1).find((a) => !a.startsWith("--")) ?? "Hi there! What can I get started for you today?";
  const who = flag("who") ?? "coach_f";
  const role = roleFor("g_" + who);
  if (!role) { console.error(`no such character: ${who}`); process.exit(1); }
  const voice = flag("voice") ?? role.voice, style = flag("style") ?? role.style;
  const ask = (shape: "voice" | "prebuilt") => api(`/v1beta/models/${MODEL}:generateContent`, { method: "POST", body: JSON.stringify(request(geminiText(text), voice, style, shape)) });
  let r;
  try { r = await ask(voiceShape()); } catch (e: any) {
    // the other way of naming the voice; the one that works is kept for every later request
    if (!/→ 400/.test(e.message) || !/voice/i.test(e.message)) throw e;
    const other = voiceShape() === "voice" ? "prebuilt" : "voice";
    console.log(`the API wants the voice named the other way (${other}); keeping that`);
    r = await ask(other);
    writeJson(CONFIG, { ...readJson(CONFIG, {}), voiceShape: other });
  }
  const parts = (r.candidates?.[0]?.content?.parts ?? []).filter((p: any) => p.inlineData?.data);
  if (!parts.length) { console.log("no audio in the answer:", JSON.stringify(r).slice(0, 600)); process.exit(1); }
  const { samples, rate } = decodeAudio(Buffer.from(parts[0].inlineData.data, "base64"), parts[0].inlineData.mimeType);
  const clip = trimAndNormalize(samples, rate);
  const dir = path.join(WORK, "try");
  fs.mkdirSync(dir, { recursive: true });
  const base = path.join(dir, `${who}-${voice}-${Date.now()}`);
  await encodeClip(clip, rate, base + ".mp3", base + ".wav");
  console.log(`${path.relative(ROOT, base)}.mp3: ${(clip.length / rate).toFixed(2)} s, ${parts[0].inlineData.mimeType}, ${r.usageMetadata?.candidatesTokenCount ?? "?"} audio tokens (${voice}, "${style}")`);
}

// ---------------------------------------------------------------- check, redo
const UNITS: Record<string, number> = { zero: 0, oh: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const TIMES: Record<string, number> = { hundred: 100, thousand: 1000, million: 1e6 };
/** Numbers in words become digits, the way Whisper writes them: "nine hundred fifteen" → 915, and prices and times
 *  said in pieces run together: "twenty-seven sixty-four" → 2764, "thirty-seven oh nine" → 3709 (punctuation such as
 *  the dot in 42.1 doesn't count anyway). */
export function numbersToDigits(s: string): string {
  const words = s.toLowerCase().replace(/(\d),(\d)/g, "$1$2").replace(/\ban? (hundred|thousand|million)\b/g, "one $1").split(/[\s-]+/);
  const bare = (w: string) => w.replace(/[^a-z]/g, "");
  const isNum = (w: string, prevNum: boolean) => w in UNITS || w in TENS || ((w in TIMES || w === "point") && prevNum) ? (w !== "oh" || prevNum) : false;
  const out: string[] = [];
  for (let i = 0; i < words.length;) {
    if (!isNum(bare(words[i]), false)) { out.push(words[i]); i++; continue; }
    const groups: string[] = [];
    let total = 0, cur = 0, last = "";
    const flush = () => { groups.push(String(total + cur)); total = 0; cur = 0; };
    while (i < words.length && (isNum(bare(words[i]), true) || (bare(words[i]) === "and" && last === "times" && i + 1 < words.length && isNum(bare(words[i + 1]), true)))) {
      const w = bare(words[i]);
      if (w === "and") { i++; continue; } // "a hundred and one"
      if (w === "point") { flush(); last = "point"; } // "forty-two point one" → 42.1, written 421 without the dot
      else if (w in TIMES) { cur = (cur || 1) * TIMES[w]; if (TIMES[w] >= 1000) { total += cur; cur = 0; } last = "times"; }
      else if (w in TENS) { if (last === "unit" || last === "tens" || last === "teen") flush(); cur += TENS[w]; last = "tens"; }
      else { const v = UNITS[w]; if (last === "unit" || last === "teen" || (last === "tens" && (v >= 10 || v === 0))) flush(); cur += v; last = v >= 10 ? "teen" : "unit"; }
      i++;
    }
    flush();
    out.push(groups.join(""));
  }
  return out.join(" ");
}
const ORDINAL: Record<string, string> = { first: "one", second: "two", third: "three", fifth: "five", eighth: "eight", ninth: "nine", twelfth: "twelve" };
/** What a voice says and Whisper writes differently: "-4?" (minus four), "20s" (twenties), "June 4th" (fourth),
 *  "See ya!" (see you); a laugh ("Ha!") it leaves out. */
const spoken = (s: string) => s.toLowerCase().replace(/&/g, " and ")
  .replace(/(^|[\s(])[-−](?=\d)/g, "$1minus ")
  .replace(/\b(twent|thirt|fort|fift|sixt|sevent|eight|ninet)ies\b/g, "$1y s")
  .replace(/\b(twent|thirt|fort|fift|sixt|sevent|eight|ninet)ieth\b/g, "$1y")
  .replace(/\b(first|second|third|fifth|eighth|ninth|twelfth)\b/g, (w) => ORDINAL[w])
  .replace(/\b(four|six|seven|ten|eleven|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen)th\b/g, "$1")
  .replace(/(\d)(st|nd|rd|th)\b/g, "$1")
  .replace(/\bya\b/g, "you")
  .replace(/\b(ha|hah|haha)\b/g, " ");
/** Letters and digits only, numbers as digits, without the money words a voice and Whisper write differently. */
export const asHeard = (s: string) => numbersToDigits(spoken(s)).replace(/\b(dollars?|bucks|cents?|percent)\b/g, "");
const letters = (s: string) => asHeard(s).replace(/[^a-z0-9]/g, "").replace(/([a-z])\1{2,}/g, "$1$1");
/** Whisper sometimes repeats a sentence it heard once ("Take one. Take one. Take one."): a sentence that comes again
 *  right after itself counts once, on both sides. */
const onceEach = (s: string) => s.split(/(?<=[.!?])\s+/).filter((x, i, all) => i === 0 || letters(x) !== letters(all[i - 1])).join(" ");
/** How alike the line and what Whisper heard are, 0…1, letter by letter (punctuation, spaces and how a number is
 *  written don't count). */
export function likeness(said: string, heard: string): number {
  return Math.max(alike(letters(said), letters(heard)), alike(letters(onceEach(said)), letters(onceEach(heard))));
}
function alike(a: string, b: string): number {
  if (!a || !b) return a === b ? 1 : 0;
  return 1 - levenshtein(a, b) / Math.max(a.length, b.length);
}
/** Syllables, roughly: vowel groups (a silent final e doesn't count) and digits one each. A speaking pace by syllables
 *  isn't thrown off by numbers in words ("thirty-six thirty-eight") or long words the way a pace by words is. */
export function syllables(s: string): number {
  let n = 0;
  for (const w of s.toLowerCase().split(/[\s-]+/)) {
    const groups = (w.match(/[aeiouy]+/g) ?? []).length;
    const silentE = groups > 1 && /[^aeiouy]e[^a-z0-9]*$/.test(w) ? 1 : 0;
    n += (w.match(/\d/g)?.length ?? 0) + (/[a-z]/.test(w) ? Math.max(1, groups - silentE) : 0);
  }
  return n;
}
/** Every clip is about this much longer than its syllables alone (a one-word clip is about a second), and each comma,
 *  colon or stop inside the line adds about PAUSE. */
const CLIP_BASE = 0.45, PAUSE = 0.2;
const pauses = (s: string) => (s.trim().replace(/[\s.!?…"”’)]+$/, "").match(/[,;:.!?…—]+/g) ?? []).length;
/** Whisper heard a quarter more than the line or more (the line twice, a piece of it again, or words added). */
const heardMore = (said: string, heard: string) => letters(heard).length >= 1.25 * letters(said).length && letters(said).length > 0;
/** The clip says more than the line (Gemini sometimes says a line two or three times, or a piece of it again): Whisper
 *  heard more, and the clip's length fits what Whisper heard better than the line. Whisper alone isn't enough: it
 *  sometimes writes a sentence twice that the clip says once. `pace` is the character's usual seconds per syllable. */
export function saysMore(said: string, heard: string, sec: number, pace: number): boolean {
  if (!heardMore(said, heard)) return false;
  const speech = pace * syllables(said);
  const once = CLIP_BASE + PAUSE * pauses(said) + speech;
  const more = CLIP_BASE + PAUSE * pauses(heard) + (speech * letters(heard).length) / letters(said).length;
  return Math.abs(Math.log(sec / more)) < Math.abs(Math.log(sec / once));
}
/** A clip to record again for its length: it says more than the line (above), or it is far too long even without
 *  Whisper's word for it (a long silence, the line three times). */
export const tooLong = (said: string, heard: string | undefined, sec: number, pace: number) =>
  (heard !== undefined && saysMore(said, heard, sec, pace)) || sec > 2.2 * (CLIP_BASE + PAUSE * pauses(said) + pace * syllables(said)) + 0.5;
/** Each character's usual pace: seconds per syllable (beyond CLIP_BASE), the median of their clips of 4 syllables or
 *  more. */
export function paces(keys: string[], sec: Record<string, number>, said: Map<string, string>, whose: Map<string, string>): Map<string, number> {
  const byWho = new Map<string, number[]>();
  for (const k of keys) {
    const n = syllables(said.get(k) ?? "");
    if (!sec[k] || n < 4) continue;
    const w = whose.get(k) ?? "?";
    if (!byWho.has(w)) byWho.set(w, []);
    byWho.get(w)!.push((sec[k] - CLIP_BASE - PAUSE * pauses(said.get(k)!)) / n);
  }
  return new Map([...byWho].map(([w, xs]) => [w, xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)]]));
}
/** What a check result was made from: the line, the clip's length and, for a clip recorded again, which try it is (a
 *  new take can come out exactly as long as the old one). */
const madeFrom = (r: Recorded) => r.text + "|" + r.sec + (r.tries > 1 ? "|" + r.tries : "");

/** One clip's check: what Whisper heard and how alike it is to the line; `pieces`: what was heard piece by piece
 *  (tools/voice-pieces.ts) and, when a piece of the line comes again, `again` says which words (or that the sound
 *  comes twice). `odd`: why `redo` sends it back. */
interface Checked { heard: string; score: number; text: string; full?: boolean; odd?: "long" | "again" | "added"; pieces?: string; again?: string; added?: string }
/** The added-word rule (b31, 28 Nov 2026): an interjection or filler the line doesn't have ("Oh, no problem." for "No
 *  problem!", "Um, what do you need from me?"), heard by Whisper (`whisper`) and by Parakeet (`parakeet`: its whole
 *  clip and/or its pieces). The likeness score lets such a clip through (one short word in a line), so this rule looks
 *  at the plain words (tools/voice-pieces.ts addedWords). Returns the words, or "". */
export function addedInto(said: string, whisper: string, parakeet: string[]): string {
  return addedByBoth(said, whisper, parakeet, "en").join(" ");
}
/** The Whisper model the checks use. */
const whisperModel = () => process.env.WHISPER_MODEL ?? [WORK, path.join(ROOT, "voicing"), path.join(process.env.HOME ?? "", "english-world/voicing")]
  .map((d) => path.join(d, "models/ggml-large-v3-turbo-q5_0.bin")).find((f) => fs.existsSync(f)) ?? path.join(WORK, "models/ggml-large-v3-turbo-q5_0.bin");
/** Whisper (English, a 10-second window, niced) on WAV files: each one's transcript. */
async function whisperHear(files: string[]): Promise<Map<string, string>> {
  const model = whisperModel(), run = promisify(execFile), heard = new Map<string, string>();
  if (!fs.existsSync(model)) { console.error(`no Whisper model at ${model} (set WHISPER_MODEL)`); process.exit(1); }
  for (let i = 0; i < files.length; i += 200) {
    const part = files.slice(i, i + 200);
    await run("nice", ["-n", "10", "whisper-cli", "-m", model, "-l", "en", "-nt", "-np", "-otxt", "-t", "8", "-ac", "512", ...part], { maxBuffer: 64 << 20 });
    for (const f of part) {
      heard.set(f, fs.existsSync(f + ".txt") ? fs.readFileSync(f + ".txt", "utf8").replace(/\s+/g, " ").trim() : "");
      fs.rmSync(f + ".txt", { force: true });
    }
  }
  return heard;
}
/** The recognizer of the piece-by-piece check: Parakeet (VOICE_PIECES=whisper where it isn't installed). */
const PIECES_ENGINE = (process.env.VOICE_PIECES as "parakeet" | "whisper" | undefined) ?? "parakeet";
/** What goes into check.json from the piece-by-piece hearing. */
function piecesOf(said: string, h: Heard): { pieces: string; again?: string } {
  const v = judgePieces(said, h, asHeard);
  const again = v.again ?? (v.twice ? `the sound comes twice (${h.stripe!.at.map((t) => (t / 1000).toFixed(2)).join(" s and ")} s)` : undefined);
  return { pieces: v.heard, ...(again ? { again } : {}) };
}

async function check() {
  const model = whisperModel();
  if (!fs.existsSync(model)) { console.error(`no Whisper model at ${model} (set WHISPER_MODEL)`); process.exit(1); }
  const manifest: Record<string, number> = readJson(MANIFEST, {});
  const recorded: Record<string, Recorded> = readJson(RECORDED, {});
  const results: Record<string, Checked> = readJson(CHECK, {});
  const todo = Object.keys(manifest).filter((k) => recorded[k]?.ok && fs.existsSync(path.join(WAV, k + ".wav")) && results[k]?.text !== madeFrom(recorded[k]));
  console.log(`${todo.length} clips to check`);
  const run = promisify(execFile);
  const said = new Map<string, string>(), whose = new Map<string, string>(), langOf = new Map<string, string>();
  // the scene narration is English or Lithuanian: each clip is heard in its own language, and the comparison drops
  // diacritics (Whisper writes „ą“ or „a“), on both sides
  const plain = (t: string) => (SCENES ? t.normalize("NFD").replace(/[\u0300-\u036f]/g, "") : t);
  const like = (a: string, b: string) => likeness(plain(a), plain(b));
  for (const f of fs.existsSync(path.join(WORK, "requests")) ? fs.readdirSync(path.join(WORK, "requests")).filter((f) => f.endsWith(".lines.json")) : []) for (const l of readJson<Line[]>(path.join(WORK, "requests", f), [])) { said.set(l.key, l.say); langOf.set(l.key, l.lang ?? "en"); whose.set(l.key, l.who); }
  // earlier results scored again, in case the comparison has improved since
  for (const [k, r] of Object.entries(results)) if (said.has(k)) r.score = +like(said.get(k)!, r.heard).toFixed(3);
  let checked = 0;
  const listen = async (keys: string[], full: boolean, lang = "en") => {
    for (let i = 0; i < keys.length; i += 200) {
      const part = keys.slice(i, i + 200);
      await run("whisper-cli", ["-m", model, "-l", lang, "-nt", "-np", "-otxt", "-t", "8", ...(full ? [] : ["-ac", "512"]), ...part.map((k) => path.join(WAV, k + ".wav"))], { maxBuffer: 64 << 20 });
      for (const k of part) {
        const txt = path.join(WAV, k + ".wav.txt");
        const heard = fs.existsSync(txt) ? fs.readFileSync(txt, "utf8").replace(/\s+/g, " ").trim() : "";
        fs.rmSync(txt, { force: true });
        results[k] = { heard, score: +like(said.get(k) ?? recorded[k].text, heard).toFixed(3), text: madeFrom(recorded[k]), ...(full ? { full } : {}) };
      }
      writeJson(CHECK, results);
      checked += part.length;
      process.stdout.write(`\r  ${checked} heard`);
    }
  };
  const listenAll = async (keys: string[], full: boolean) => {
    for (const lang of [...new Set(keys.map((k) => langOf.get(k) ?? "en"))]) await listen(keys.filter((k) => (langOf.get(k) ?? "en") === lang), full, lang);
  };
  // most clips are short: Whisper first listens in a 10-second window instead of 30 for them, about twice as fast.
  // That window sometimes makes it repeat what it heard or lose words, so a clip that doesn't match, or where Whisper
  // heard more than the line, is heard again in full (once).
  await listenAll(todo.filter((k) => manifest[k] <= 9.5), false);
  await listenAll(todo.filter((k) => manifest[k] > 9.5), true);
  await listenAll(Object.keys(results).filter((k) => manifest[k] && recorded[k]?.ok && said.has(k) && !results[k].full && (results[k].score < 0.85 || heardMore(said.get(k)!, results[k].heard))), true);
  // Piece by piece: Whisper writes a restart once more often than not ("Would you like your… would you like your
  // receipt printed or emailed?" scored 1), so every clip is heard again cut at its pauses, and its sound is compared
  // with itself (tools/voice-pieces.ts). A take is heard once; a new take of the line is heard again.
  const unheard = Object.keys(results).filter((k) => manifest[k] && recorded[k]?.ok && results[k].text === madeFrom(recorded[k]) && results[k].pieces === undefined && fs.existsSync(path.join(WAV, k + ".wav")));
  if (unheard.length) {
    console.log(`\n${unheard.length} clips to hear piece by piece`);
    // Lithuanian (the scene narration) is heard by Whisper in Lithuanian; everything else as before
    const piecesIn = (ks: string[], lang: string) => hearPieces(ks.map((k) => ({ key: k, path: path.join(WAV, k + ".wav") })),
      { engine: lang === "en" ? PIECES_ENGINE : "whisper", lang: lang as "en", log: (t) => process.stdout.write(t) });
    const heard = new Map<string, Heard>();
    for (const lang of [...new Set(unheard.map((k) => langOf.get(k) ?? "en"))]) for (const [k, h] of await piecesIn(unheard.filter((k) => (langOf.get(k) ?? "en") === lang), lang)) heard.set(k, h);
    for (const k of unheard) Object.assign(results[k], piecesOf(said.get(k) ?? recorded[k].text, heard.get(k)!));
    writeJson(CHECK, results);
  }
  // A line said twice scores well (a repeated sentence counts once), so the clip's length decides (see saysMore).
  const pace = paces(Object.keys(results), manifest, said, whose);
  for (const [k, r] of Object.entries(results)) {
    // the added-word rule needs both hearings: Whisper's (r.heard) and Parakeet's pieces (English lines only)
    const added = manifest[k] && said.has(k) && r.pieces !== undefined && (langOf.get(k) ?? "en") === "en" ? addedInto(said.get(k)!, r.heard, [r.pieces.replace(/ \| /g, " ")]) : "";
    if (added) r.added = added; else delete r.added;
    if (manifest[k] && r.again) r.odd = "again";
    else if (r.added) r.odd = "added";
    else if (manifest[k] && said.has(k) && tooLong(said.get(k)!, r.heard, manifest[k], pace.get(whose.get(k) ?? "?") ?? 0.2)) r.odd = "long";
    else delete r.odd;
  }
  writeJson(CHECK, results);
  process.stdout.write("\n");
  const low = Object.entries(results).filter(([k, r]) => manifest[k] && r.score < 0.85).sort((a, b) => a[1].score - b[1].score);
  const odd = Object.entries(results).filter(([k, r]) => manifest[k] && r.odd);
  const again = odd.filter(([, r]) => r.odd === "again"), added = odd.filter(([, r]) => r.odd === "added");
  console.log(`${odd.length} clips that say more than the line (twice, a piece of it again, or a word added) or are far too long; ${again.length} of them heard piece by piece:`);
  for (const [k, r] of again.slice(0, 40)) console.log(`  ${k} ${r.again}\n       said:  ${said.get(k) ?? recorded[k]?.text}\n       heard: ${r.pieces}`);
  if (added.length) console.log(`${added.length} clips where the voice added a word to the line (both recognizers heard it):`);
  for (const [k, r] of added.slice(0, 40)) console.log(`  ${k} +${r.added}\n       said:  ${said.get(k) ?? recorded[k]?.text}\n       heard: ${r.heard}`);
  console.log(`${low.length} clips where Whisper heard something different (below 0.85):`);
  for (const [k, r] of low.slice(0, 40)) console.log(`  ${r.score.toFixed(2)} ${k}\n       said:  ${said.get(k) ?? recorded[k]?.text}\n       heard: ${r.heard}`);
}

function redo() {
  const below = Number(flag("below") ?? 0.8);
  const manifest: Record<string, number> = readJson(MANIFEST, {});
  const recorded: Record<string, Recorded> = readJson(RECORDED, {});
  const results: Record<string, { score: number; odd?: string }> = readJson(CHECK, {});
  const out = path.join(WORK, "rejected");
  fs.mkdirSync(out, { recursive: true });
  let n = 0, kept = 0;
  for (const [k, r] of Object.entries(results)) {
    if (!manifest[k] || (r.score >= below && !r.odd)) continue;
    // a line that has had all its tries keeps its last take: better than no clip (and Whisper mishears some names)
    if ((recorded[k]?.tries ?? 1) >= MAX_TRIES) { kept++; continue; }
    if (fs.existsSync(mp3Of(k))) fs.renameSync(mp3Of(k), path.join(out, `${k}.${recorded[k]?.tries ?? 1}.mp3`));
    delete manifest[k];
    n++;
  }
  writeJson(MANIFEST, manifest);
  console.log(`${n} clips taken out (kept in voicing/rejected/); the next prepare asks for them again`);
  if (kept) console.log(`${kept} flagged clips kept: their lines have had ${MAX_TRIES} tries (voicing/check.json)`);
}

// ---------------------------------------------------------------- repeats in clips already made
const EDITION_EN: Edition = { lang: "en", spoken: asHeard, alike: likeness };
const REPAIRS = path.join(OUT, "repair-versions.json");

/** The clips of a folder with their lines: the manifest's (or --keys=<file>: a JSON list, or an object's keys) that
 *  have a file there. A clip whose line isn't in today's list of lines has no text to compare and is counted apart. */
function clipsIn(folder: string): { clips: Clip[]; noLine: string[] } {
  const manifest: Record<string, number> = readJson(MANIFEST, {});
  const keysFile = flag("keys");
  const listed = keysFile ? JSON.parse(fs.readFileSync(keysFile, "utf8")) : undefined;
  const keys: string[] = listed ? (Array.isArray(listed) ? listed : Object.keys(listed)) : Object.keys(manifest);
  const say = new Map(allLines().map((l) => [l.key, l.say]));
  const clips: Clip[] = [], noLine: string[] = [];
  for (const k of keys) {
    const file = path.join(folder, k + ".mp3");
    if (!fs.existsSync(file)) continue;
    if (say.has(k)) clips.push({ key: k, path: file, said: say.get(k)! }); else noLine.push(k);
  }
  return { clips, noLine };
}

/** `repeats`: the piece-by-piece check over clips already made. Changes nothing; writes what it found to --out
 *  (default voicing/repeats.json) and keeps what it heard in <out>.heard.jsonl, so a stopped run goes on. */
async function repeats() {
  const folder = path.resolve(flag("clips") ?? OUT);
  const out = path.resolve(flag("out") ?? path.join(WORK, "repeats.json"));
  const { clips, noLine } = clipsIn(folder);
  console.log(`${clips.length} clips in ${folder}${noLine.length ? ` (${noLine.length} more have no line in today's list)` : ""}`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const { found } = await findRepeats(clips, EDITION_EN, { engine: (flag("engine") as "parakeet" | "whisper" | "none" | undefined) ?? PIECES_ENGINE, cache: out + ".heard.jsonl", log: (t) => process.stdout.write(t) });
  writeJson(out, Object.fromEntries(found.map((f) => [f.key, f])));
  console.log(`${found.length} clips where a piece of the line comes again → ${out}`);
  for (const f of found.slice(0, 40)) console.log(`  ${f.key} ${f.again ?? "the sound comes twice"}\n       said:  ${f.said}\n       heard: ${f.heard}`);
}

/** `cut --keys=<file> --clips=<folder> --to=<folder>`: cuts the restart out of each listed clip and keeps the cuts
 *  that then say their line once (heard again piece by piece). Into --to: the new clips, delta-manifest.json
 *  (key → seconds) and cut-report.json; the lines whose cut didn't hold are in it with the reason: record those
 *  again. Nothing else is touched (`adopt` takes the new lengths and repair versions into public/audio-v2/). */
async function cut() {
  const folder = path.resolve(flag("clips") ?? OUT), to = flag("to");
  if (!flag("keys") || !to) { console.error("cut needs --keys=<file> and --to=<folder>"); process.exit(1); }
  const { clips } = clipsIn(folder);
  // each line's usual length in its voice: a clip far shorter after the cut has lost more than a restart
  const every = allLines(), manifest: Record<string, number> = readJson(MANIFEST, {});
  const whose = new Map(every.map((l) => [l.key, l.who]));
  const pace = paces(Object.keys(manifest), manifest, new Map(every.map((l) => [l.key, l.say])), whose);
  const results = await cutRepeats(clips.map((c) => ({ ...c, usual: CLIP_BASE + PAUSE * pauses(c.said) + (pace.get(whose.get(c.key) ?? "?") ?? 0.2) * syllables(c.said) })), EDITION_EN, path.resolve(to), { engine: PIECES_ENGINE === "whisper" ? "whisper" : "parakeet", log: (t) => process.stdout.write(t) });
  const ok = results.filter((r) => r.ok);
  writeJson(path.join(to, "delta-manifest.json"), Object.fromEntries(ok.map((r) => [r.key, r.sec])));
  writeJson(path.join(to, "cut-report.json"), results);
  console.log(`${ok.length} of ${clips.length} clips cut and heard clean → ${to}; ${results.length - ok.length} need a new take (cut-report.json)`);
}

/** `retake --keys=<file> --to=<folder> [--tries=4]`: new takes of the listed lines (a list of keys, or {key: {voice,
 *  speed, say}} for a line today's list doesn't reach, taken when its text gives the key) right away (single requests, twice
 *  the batch price: meant for a few hundred lines), each heard back before it is kept: whole and piece by piece
 *  (tools/voice-pieces.ts), against the line and its usual length. A take that slips is recorded again, up to --tries
 *  times; what still fails is listed in retake-report.json and gets no clip. Into --to: the clips, wav16/ (what the
 *  check heard), rejected/ (the takes that slipped), delta-manifest.json, retake-report.json, ledger.jsonl. */
async function retake() {
  const to = flag("to");
  if (!flag("keys") || !to) { console.error("retake needs --keys=<file> and --to=<folder>"); process.exit(1); }
  const dir = path.resolve(to), tries = Number(flag("tries") ?? MAX_TRIES);
  const listed = JSON.parse(fs.readFileSync(flag("keys")!, "utf8"));
  const keys = new Set<string>(Array.isArray(listed) ? listed : Object.keys(listed));
  const every = allLines();
  const lines = every.filter((l) => keys.has(l.key));
  // A line the list doesn't reach (a slot value it never fills, "Potatoes? That's not in my chowder.") can be given
  // with its text: {"<key>": {"voice", "speed", "say"}}. It is taken only when that text is the clip's own (its
  // audioKey is the key), so a new take never says other words than the clip it replaces.
  const reached = new Set(lines.map((l) => l.key));
  if (!Array.isArray(listed)) for (const [k, g] of Object.entries<{ voice?: string; speed?: number; say?: string; where?: string }>(listed)) {
    if (reached.has(k) || !g?.say || !g.voice) continue;
    const r = roleFor(g.voice);
    if (!r || audioKey(g.voice, g.speed ?? 1, g.say) !== k) { console.log(`  ${k}: the given text is not this clip's (its key differs): skipped`); continue; }
    lines.push({ key: k, voice: g.voice, speed: g.speed ?? 1, say: g.say, text: geminiText(SAY_AS[g.say] ?? g.say), gv: r.voice, style: r.style, who: r.who, where: g.where ?? "given" });
  }
  if (lines.length < keys.size) console.log(`${keys.size - lines.length} listed keys have no line in today's list: no new take for them`);
  const manifest: Record<string, number> = readJson(MANIFEST, {});
  const pace = paces(Object.keys(manifest), manifest, new Map(every.map((l) => [l.key, l.say])), new Map(every.map((l) => [l.key, l.who])));
  for (const d of ["wav16", "rejected"]) fs.mkdirSync(path.join(dir, d), { recursive: true });
  const report: Record<string, { ok: boolean; tries: number; sec?: number; heard?: string; whisper?: string; why?: string }> = readJson(path.join(dir, "retake-report.json"), {});
  const delta: Record<string, number> = readJson(path.join(dir, "delta-manifest.json"), {});
  let left = lines.filter((l) => !report[l.key]?.ok), audioTokens = 0, textTokens = 0, requests = 0;
  console.log(`${left.length} lines to record again (${lines.length - left.length} already have a good new take in ${dir})`);
  for (let round = 1; round <= tries && left.length; round++) {
    const made = new Map<string, number>();
    await pool(left, Number(flag("parallel") ?? 4), async (l) => {
      try {
        const r = await api(`/v1beta/models/${MODEL}:generateContent`, { method: "POST", body: JSON.stringify(request(l.text, l.gv, l.style)) });
        requests++;
        audioTokens += r.usageMetadata?.candidatesTokenCount ?? 0;
        textTokens += r.usageMetadata?.promptTokenCount ?? 0;
        const parts = (r.candidates?.[0]?.content?.parts ?? []).filter((p: any) => p.inlineData?.data);
        if (!parts.length) { report[l.key] = { ok: false, tries: round, why: `no audio (${r.candidates?.[0]?.finishReason ?? "no answer"})` }; return; }
        const chunks = parts.map((p: any) => decodeAudio(Buffer.from(p.inlineData.data, "base64"), p.inlineData.mimeType));
        const all = new Float32Array(chunks.reduce((a: number, c: { samples: Float32Array }) => a + c.samples.length, 0));
        let at = 0;
        for (const c of chunks) { all.set(c.samples, at); at += c.samples.length; }
        const clip = trimAndNormalize(all, chunks[0].rate);
        await encodeClip(clip, chunks[0].rate, path.join(dir, l.key + ".mp3"), path.join(dir, "wav16", l.key + ".wav"));
        made.set(l.key, +(clip.length / chunks[0].rate).toFixed(2));
      } catch (e: any) { report[l.key] = { ok: false, tries: round, why: String(e.message).slice(0, 200) }; }
    });
    const takes = left.filter((l) => made.has(l.key));
    const { all } = await findRepeats(takes.map((l) => ({ key: l.key, path: path.join(dir, "wav16", l.key + ".wav"), said: l.say })), EDITION_EN, { engine: PIECES_ENGINE });
    // each take is heard by Whisper too, for the added-word rule (both recognizers must hear the word)
    const whisperHeard = await whisperHear(takes.map((l) => path.join(dir, "wav16", l.key + ".wav")));
    const again: Line[] = [];
    for (const l of left) {
      const f = all.get(l.key), sec = made.get(l.key);
      if (!f || sec === undefined) { again.push(l); continue; }
      const heardW = whisperHeard.get(path.join(dir, "wav16", l.key + ".wav")) ?? "";
      const added = addedInto(l.say, heardW, [f.whole, f.heard]);
      const why = f.again ? `heard again: ${f.again}` : f.twice ? "the sound comes twice" : added ? `added "${added}": "${heardW}"` : f.alike < 0.85 ? `heard "${f.whole}" (${f.alike})` : sec < 0.25 ? "silent" : tooLong(l.say, f.whole, sec, pace.get(l.who) ?? 0.2) ? `too long (${sec} s)` : undefined;
      report[l.key] = { ok: !why, tries: round, sec, heard: f.heard, whisper: heardW, ...(why ? { why } : {}) };
      if (why) { fs.renameSync(path.join(dir, l.key + ".mp3"), path.join(dir, "rejected", `${l.key}.${round}.mp3`)); again.push(l); } else delta[l.key] = sec;
    }
    writeJson(path.join(dir, "retake-report.json"), report);
    writeJson(path.join(dir, "delta-manifest.json"), delta);
    console.log(`round ${round}: ${left.length - again.length} good takes, ${again.length} to record again`);
    left = again;
  }
  const price = (audioTokens * PRICE.batch * 2 + textTokens * 0.5) / 1e6;
  fs.appendFileSync(path.join(dir, "ledger.jsonl"), JSON.stringify({ at: new Date().toISOString(), kind: "single", what: "retakes of lines that repeated", model: MODEL, requests, textTokens, audioTokens, price: +price.toFixed(6) }) + "\n");
  console.log(`${Object.keys(delta).length} new takes in ${dir}; ${left.length} lines still fail (retake-report.json); ${requests} requests, about $${price.toFixed(3)}`);
}

/** `adopt --from=<folder>`: the new clips of a repair folder (its delta-manifest.json) into the lists the game reads:
 *  each one's length in public/audio-v2/manifest.json and a repair version (a hash of the new file) in
 *  repair-versions.json, so no browser or edge plays its cached old take. The clips themselves go to R2 by hand. */
function adopt() {
  const from = flag("from");
  if (!from) { console.error("adopt needs --from=<folder with delta-manifest.json>"); process.exit(1); }
  const delta: Record<string, number> = readJson(path.join(from, "delta-manifest.json"), {});
  const manifest: Record<string, number> = readJson(MANIFEST, {});
  const repairs: Record<string, string> = readJson(REPAIRS, {});
  let n = 0;
  for (const [k, sec] of Object.entries(delta)) {
    const file = path.join(from, k + ".mp3");
    if (!fs.existsSync(file)) { console.log(`  no file for ${k}`); continue; }
    const had = k in manifest;
    manifest[k] = sec;
    if (had) repairs[k] = createHash("sha256").update(fs.readFileSync(file)).digest("hex").slice(0, 12);
    n++;
  }
  writeJson(MANIFEST, manifest);
  fs.writeFileSync(REPAIRS, JSON.stringify(repairs));
  console.log(`${n} clips adopted: lengths in ${path.relative(ROOT, MANIFEST)}, ${Object.keys(repairs).length} repair versions`);
}

// ---------------------------------------------------------------- the casting sample page
function sheet() {
  const dir = flag("out") ?? path.join(WORK, "sample");
  const manifest: Record<string, number> = readJson(MANIFEST, {});
  const reqDir = path.join(WORK, "requests");
  const lines = fs.readdirSync(reqDir).filter((f) => f.endsWith("-sample.lines.json")).flatMap((f) => readJson<Line[]>(path.join(reqDir, f), []));
  const latest = new Map(lines.map((l) => [l.key, l]));
  fs.mkdirSync(path.join(dir, "clips"), { recursive: true });
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const roles: { who: string; name: string; about: string }[] = [
    ...Object.values(NPCS).map((n) => ({ who: n.id, name: n.name, about: `${n.role.en} · ${where(n.id).join(", ")}` })),
    ...Object.entries(STREET).map(([who, { note }]) => ({ who, name: who, about: note })),
    { who: "coach_f", name: "Coach (female learner)", about: "the learner's example answers" },
    { who: "coach_m", name: "Coach (male learner)", about: "the learner's example answers" },
    ...Object.entries(NARRATORS).map(([who, n]) => ({ who, name: who === "narr_en" ? "Narrator (English)" : "Narrator (Lithuanian)", about: n.note })),
    { who: "amb_f", name: "Passer-by (f)", about: "the town" }, { who: "amb_m", name: "Passer-by (m)", about: "the town" },
  ];
  let html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Maple Harbor voices</title>
<style>:root{color-scheme:light dark;--bg:#faf7f0;--fg:#222;--mute:#666;--line:#e3ddd0}@media (prefers-color-scheme:dark){:root{--bg:#1c1b19;--fg:#eee;--mute:#aaa;--line:#3a3833}}
body{margin:0 auto;max-width:860px;padding:16px;background:var(--bg);color:var(--fg);font:16px/1.45 system-ui,sans-serif}h1{font-size:1.5em}
section{border-top:1px solid var(--line);padding:12px 0}h2{font-size:1.1em;margin:0}.about{color:var(--mute);font-size:.9em}
.clip{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:6px 0}.clip span{flex:1 1 280px}audio{height:32px;max-width:100%}</style>
<h1>Maple Harbor: voice casting sample</h1><p class="about">Each character's Gemini voice and how they speak. Say which voices to change (for example "Rosa: older, warmer").</p>`;
  let count = 0;
  for (const r of roles) {
    const role = roleFor("g_" + r.who);
    const mine = [...latest.values()].filter((l) => l.who === r.who && manifest[l.key]);
    if (!role || !mine.length) continue;
    html += `<section><h2>${esc(r.name)} — ${role.voice}</h2><div class="about">${esc(r.about)} · “${esc(role.style)}”</div>`;
    for (const l of mine) {
      fs.copyFileSync(mp3Of(l.key), path.join(dir, "clips", l.key + ".mp3"));
      html += `<div class="clip"><audio controls preload="none" src="clips/${l.key}.mp3"></audio><span>${esc(l.say)}</span></div>`;
      count++;
    }
    html += `</section>`;
  }
  fs.writeFileSync(path.join(dir, "index.html"), html);
  console.log(`${count} clips on ${path.join(dir, "index.html")}`);
}

// ---------------------------------------------------------------- upload to R2
async function upload() {
  if (SCENES) return uploadNew();
  const wrangler = process.env.WRANGLER ?? path.join(process.env.HOME ?? "", "fluent-steps/node_modules/.bin/wrangler");
  const manifest: Record<string, number> = readJson(MANIFEST, {});
  const doneFile = path.join(WORK, "uploaded.json");
  const done: Record<string, string> = readJson(doneFile, {});
  // a clip recorded again after its upload goes up again (before the switch no browser has it yet; after it, a
  // re-recorded clip also needs a repair version, see src/game/audio.ts)
  const md5 = (k: string) => createHash("md5").update(fs.readFileSync(mp3Of(k))).digest("hex");
  const todo = Object.keys(manifest).filter((k) => fs.existsSync(mp3Of(k)) && done[k] !== md5(k));
  console.log(`${todo.length} clips to upload`);
  const run = promisify(execFile);
  let n = 0, failed = 0;
  // Cloudflare's API takes about 4 requests a second per account; 4–6 uploads at a time stay under it
  await pool(todo, Number(flag("parallel") ?? 4), async (k) => {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        await run(wrangler, ["r2", "object", "put", `fluent-steps-audio/fluent-steps/game/audio-v2/${k}.mp3`, "--file", mp3Of(k), "--content-type", "audio/mpeg", "--remote"]);
        done[k] = md5(k);
        break;
      } catch { if (attempt === 2) failed++; }
    }
    if (++n % 100 === 0) { writeJson(doneFile, done); process.stdout.write(`\r  ${n}/${todo.length}`); }
  });
  writeJson(doneFile, done);
  console.log(`\nuploaded ${n - failed}, failed ${failed}`);
}

/** The scene narration's clips go up as NEW objects only: r2_upload_new.py checks that each key is missing on R2,
 *  puts it and reads it back (one wrangler at a time). A key already there is never written. */
async function uploadNew() {
  const manifest: Record<string, number> = readJson(MANIFEST, {});
  const keys = allLines().map((l) => l.key).filter((k) => manifest[k] && fs.existsSync(mp3Of(k)));
  const keysFile = path.join(WORK, "upload-keys.json"), report = path.join(WORK, "upload-report.json");
  writeJson(keysFile, keys);
  const script = process.env.R2_UPLOAD_NEW ?? path.join(process.env.HOME ?? "", "claude-work/b8/b8-voices/r2/r2_upload_new.py");
  console.log(`${keys.length} scene clips → fluent-steps-audio/fluent-steps/game/audio-v2/ (new objects only; report ${report})`);
  await new Promise<void>((done, fail) => spawn("python3", [script, "fluent-steps-audio/fluent-steps/game/audio-v2", OUT, keysFile, report], { stdio: "inherit" })
    .on("exit", (c) => (c === 0 ? done() : fail(new Error(`r2_upload_new.py exit ${c}`)))));
  const rep: Record<string, { status: string }> = readJson(report, {});
  const by = (st: string) => keys.filter((k) => rep[k]?.status === st).length;
  console.log(`read back identical ${by("read back identical")}, already there (not written) ${by("present: not written")}, other ${keys.length - by("read back identical") - by("present: not written")}`);
}

const commands: Record<string, () => unknown> = { plan, prepare, send, status: () => status(), fetch: fetchAll, try: tryOne, check, redo, repeats, cut, retake, adopt, sheet, upload };
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("voice-batch.ts")) {
  if (!commands[cmd]) { console.log("commands: " + Object.keys(commands).join(", ") + " (see the top of tools/voice-batch.ts)"); process.exit(1); }
  await commands[cmd]();
}
export { allLines, dialogLine, estimateSeconds, makeClips, PRICE, request, sampleOf };
