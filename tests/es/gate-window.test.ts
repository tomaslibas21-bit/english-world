import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { audioKey } from "../../src/audio-key";
import { audioDir } from "../../src/content/voices";
import { CHOOSE_WINDOW, CueClock, DRIVE_SECONDS, GateFeedback, GatePacer, phraseCue, readingCue, roadCruise, roadDesiredSpeed, wordCue } from "../../src/game/road/pacer";
import { EDITION } from "../../src/edition";
import { loadPhrasePool } from "../../src/game/road/phrasePool";
import { RoadCar } from "../../src/game/road/steering";
import { Track } from "../../src/game/road/track";
import { loadPool, starterIds } from "../../src/game/road/words";
import { SeaBoat } from "../../src/game/sea/boat";
import { BOOST_SPEED, FAST_SPEED, SEA_SECONDS } from "../../src/game/sea/course";
import { emptyProgress, sitProgress } from "../../src/state/progress";

const manifest = JSON.parse(readFileSync(new URL(`../../public/${audioDir()}manifest.json`, import.meta.url), "utf8")) as Record<string, number>;
const dt = 1 / 60;
const random = (seed: number) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;

class Playback {
  elapsed = 0;
  stopped = false;
  constructor(readonly actual: number, readonly delay: number, readonly metadataAt: number, readonly failure: "stall" | "missing" | "") {}
  get status() {
    if (this.stopped || this.failure === "missing") return "unavailable";
    if (this.elapsed < this.delay || this.failure === "stall") return "loading";
    return this.elapsed >= this.actual + this.delay ? "ended" : "playing";
  }
  get currentTime() { return this.status === "playing" ? this.elapsed - this.delay : 0; }
  get duration() { return this.elapsed >= this.metadataAt && this.failure === "" ? this.actual : undefined; }
  stop() { this.stopped = true; }
}

function figures(windows: number[], counts: number[]) {
  windows.sort((a, b) => a - b);
  const stats = [windows[0], windows[Math.floor(windows.length / 2)], windows[Math.floor(windows.length * 0.95)], windows.at(-1)!];
  return { stats, message: `${stats.map((value) => value.toFixed(3)).join(" / ")} s, ${Math.min(...counts)}–${Math.max(...counts)} gates/run` };
}

const scenarios = [["road", "words"], ["road", "phrases"], ["sea", "words"], ["sea", "phrases"]] as const;

async function simulate(game: typeof scenarios[number][0], way: typeof scenarios[number][1], legacy = false) {
  const progress = emptyProgress();
  for (const id of starterIds) progress.sits[id] = { ...sitProgress(progress, id), completions: 1 };
  const pool = await loadPool(progress, [], (...clip) => !!manifest[audioKey(...clip)]);
  const phrases = way === "phrases" ? (await loadPhrasePool()).phrases! : [];
  const words = pool.words.filter((word) => !word.inContext && !word.proper);
  const gaps = pool.gaps;
  const windows: number[] = [], counts: number[] = [];
  const track = new Track();
  // Build the real track once. Distances still cover all streamed pieces, using the streamed road geometry.
  if (game === "road") for (let i = 0; i < 100; i++) track.prepare(i);
  const duration = game === "road" ? DRIVE_SECONDS : SEA_SECONDS;
  const pace = game === "road" ? roadDesiredSpeed(roadCruise(DRIVE_SECONDS), 1, false, 0, true) : FAST_SPEED + BOOST_SPEED;
  for (let seed = 0; seed < 40; seed++) {
    const rng = random(seed + 81), road = game === "road";
    const car = new RoadCar(), boat = new SeaBoat(0, 0, Math.PI, pace);
    car.speed = pace;
    let time = 0, total = 0, lastGate = 0;
    const position = () => road ? car.s : boat.distance;
    while (time < duration) {
      const word = words[Math.floor(rng() * words.length)];
      const gap = way === "words" && total >= 7 && total % 3 !== 0 ? gaps[Math.floor(rng() * gaps.length)] : undefined;
      const slow = rng() < 0.4, unknown = rng() < 0.06;
      const issue = rng();
      const failure = issue < 0.035 ? "stall" : issue < 0.07 ? "missing" : "";
      const loading = rng() * 0.24;
      const phrase = phrases[Math.floor(rng() * phrases.length)];
      const actual = phrase ? Math.max(0.8, phraseCue(phrase.p) + (rng() - 0.5) * 0.7)
        : wordCue(word.clip.say, manifest[audioKey(word.clip.voice, word.clip.speed, word.clip.say)], slow);
      const estimate = phrase ? phraseCue(phrase.p)
        : wordCue(word.clip.say, unknown ? null : manifest[audioKey(word.clip.voice, word.clip.speed, word.clip.say)], slow);
      const reading = gap && readingCue(gap.full.en);
      const audio = new Playback(actual, loading, way === "phrases" ? rng() * 1.15 : unknown ? Infinity : 0, failure);
      const cue = new CueClock(reading || estimate, gap ? undefined : audio);
      const pacer = new GatePacer(position(), pace, cue);
      const realEnd = reading || (failure ? estimate : actual + loading);
      const replayAt = realEnd + 0.2 + rng() * 2.4;
      const oldGate = total === 0 ? (road ? 75 : 72) : lastGate + (road ? 172 - Math.min(20, total * 1.15) : 96);
      let playbackAge = 0, replayed = false, crossed = false;
      while (!crossed && playbackAge < 12) {
        time += dt;
        playbackAge += dt;
        audio.elapsed = playbackAge;
        if (cue.end !== undefined && !replayed && playbackAge >= replayAt) {
          // Replays have a separate clock. The initial cue clock stays completed.
          replayed = true;
          audio.elapsed = 0;
        }
        if (!legacy) car.boost = boat.boost = 1.2;
        pacer.step(dt, position());
        if (road) car.drive({ dt, time, x: total % 2 ? 0.4 : -0.4, y: 1, brake: false, blocked: false },
          DRIVE_SECONDS, track, undefined, legacy ? undefined : pacer);
        else boat.drive(dt, total % 2 ? 0.4 : -0.4, 1, legacy ? undefined : pacer);
        crossed = legacy ? position() >= oldGate : pacer.crossed(position());
      }
      expect(crossed).toBe(true);
      lastGate = oldGate;
      windows.push(playbackAge - realEnd);
      total++;
      const correct = rng() > 0.23;
      if (correct) { car.boost = 1.2; boat.boost = 1.2; }
      else { car.stumble(); boat.wobble = 1; }
      const correction = way === "phrases" || !correct || gap ? () => new CueClock(way === "phrases" ? actual : gap ? 2.4 : actual) : undefined;
      const feedback = new GateFeedback(correct, correction, !correct && way === "phrases" ? 0.7 : 0);
      const correctionClip = gap?.word.clip ?? word.clip;
      const oldGapCorrection = correct ? 0 : Math.min(1.8, (manifest[audioKey(correctionClip.voice, correctionClip.speed, correctionClip.say)] ?? 0.75) + 0.32);
      const oldGapDelay = gap ? Math.max(2.5, Math.min(4.8, oldGapCorrection
        + (manifest[audioKey(gap.clip.voice, gap.clip.speed, gap.clip.say)] ?? 2.5))) : undefined;
      const oldFeedback = oldGapDelay ?? (way === "phrases" ? Math.max(correct ? 1.23 : 2.3, actual + (correct ? 0 : 0.7))
        : correct ? 1.23 : 2.3);
      let after = 0;
      while (legacy ? after < oldFeedback : !feedback.step(dt)) {
        time += dt;
        after += dt;
        if (!legacy) car.boost = boat.boost = 1.2;
        if (road) car.drive({ dt, time, x: 0, y: 1, brake: false, blocked: false }, DRIVE_SECONDS, track);
        else boat.drive(dt, 0, 1);
      }
    }
    counts.push(total);
  }
  track.dispose();
  return figures(windows, counts);
}

describe("gate decision window at fastest pace", () => {
  it("waits for the feedback beat, or the end of a correction plus half a second", () => {
    const right = new GateFeedback(true);
    expect(right.step(0.99)).toBe(false);
    expect(right.step(0.01)).toBe(true);

    const clip = new Playback(3.25, 0, 0, "");
    const wrong = new GateFeedback(false, () => new CueClock(clip.actual, clip), 0.7);
    expect(wrong.step(0.69)).toBe(false);
    expect(wrong.step(0.01)).toBe(false);
    clip.elapsed = 3.24;
    expect(wrong.step(3.24)).toBe(false);
    clip.elapsed = 3.25;
    expect(wrong.step(0.01)).toBe(false);
    expect(wrong.step(0.49)).toBe(false);
    expect(wrong.step(0.01)).toBe(true);
  });

  it.each(scenarios)("%s %s", async (game, way) => {
    const { stats, message } = await simulate(game, way);
    process.stdout.write(`${EDITION.helper} ${game} ${way} (forward held + boost, whole run) min / median / p95 / max: ${message}\n`);
    expect(stats[0]).toBeGreaterThanOrEqual(CHOOSE_WINDOW - 1e-7);
    expect(stats[1]).toBeLessThanOrEqual(CHOOSE_WINDOW + 0.35);
    expect(stats[2]).toBeLessThanOrEqual(CHOOSE_WINDOW + 0.9);
  }, 90_000);

  const before = process.env.GATE_WINDOW_BEFORE === "1" ? it : it.skip;
  before.each(scenarios)("before: %s %s at legacy distances and feedback delays", async (game, way) => {
    const { message } = await simulate(game, way, true);
    process.stdout.write(`${game} ${way} before min / median / p95 / max: ${message}\n`);
  }, 90_000);
});
