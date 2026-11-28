import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { audioKey } from "../../src/audio-key";
import { EDITION } from "../../src/edition";
import { audioDir } from "../../src/content/voices";
import { CHOOSE_WINDOW, CueClock, DRIVE_SECONDS, GateFeedback, estimatedGatesLeft, phraseCue, readingCue, roadCruise, wordCue } from "../../src/game/road/pacer";
import { WRONG_PHRASE_DELAY } from "../../src/game/road/karaoke";
import { loadPhrasePool, phrasePrompt } from "../../src/game/road/phrasePool";
import { pickPrompt, promptId, type GateAnswer } from "../../src/game/road/review";
import { Track } from "../../src/game/road/track";
import { loadPool, starterIds, wordPrompts, type Clip, type Prompt } from "../../src/game/road/words";
import { SEA_SECONDS } from "../../src/game/sea/course";
import { TITLE_SECONDS } from "../../src/game/sea/crossing";
import { emptyProgress, sitProgress } from "../../src/state/progress";

const manifest = JSON.parse(readFileSync(new URL(`../../public/${audioDir()}manifest.json`, import.meta.url), "utf8")) as Record<string, number>;
const clipTime = (clip: Clip, slow = false) => wordCue(clip.say, manifest[audioKey(clip.voice, clip.speed, clip.say)] ?? null, slow);
const seeded = (seed: number) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
const SEEDS = 512;
const dt = 1 / 60;
const scenarios = [["road", "words"], ["road", "phrases"], ["sea", "words"], ["sea", "phrases"]] as const;

function cueLength(prompt: Prompt, slow: boolean) {
  if (prompt.phrase) return phraseCue(prompt.phrase.p);
  return prompt.gap ? readingCue(prompt.gap.full.en) : clipTime(prompt.word.clip, slow);
}

function feedbackLength(prompt: Prompt, correct: boolean, slow: boolean) {
  const speech = prompt.phrase?.t.at(-1)?.[1] ?? (prompt.gap ? clipTime(prompt.gap.clip, slow)
    : !prompt.phrase && !correct ? clipTime(prompt.word.clip, slow) : undefined);
  const feedback = new GateFeedback(correct, speech === undefined ? undefined : () => new CueClock(speech),
    prompt.phrase && !correct ? WRONG_PHRASE_DELAY : 0);
  while (!feedback.step(dt)) { /* the game takes the same feedback steps */ }
  return feedback.elapsed;
}

describe("guaranteed in-run comebacks", () => {
  it.each(scenarios)("%s %s returns every missed item with two later gates across 512 runs", async (game, way) => {
    const road = game === "road", phrases = way === "phrases";
    const duration = road ? DRIVE_SECONDS : SEA_SECONDS;
    const progress = emptyProgress();
    for (const id of starterIds) progress.sits[id] = { ...sitProgress(progress, id), completions: 1 };
    const pool = phrases ? await loadPhrasePool() : wordPrompts(await loadPool(progress, [], (...parts) => !!manifest[audioKey(...parts)], true));
    const track = new Track();
    let verified = 0, gapRetries = 0, reMisses = 0, lastSlot = 0, minGates = Infinity, maxGates = 0;

    for (let seed = 0; seed < SEEDS; seed++) {
      const random = seeded(seed + 8093), outcomes = seeded(seed ^ 0x434f4d45), history: GateAnswer[] = [];
      const firstMiss = 1 + Math.floor(outcomes() * 7), slow = outcomes() < 0.35;
      let elapsed = road ? 0 : TITLE_SECONDS;
      let remaining = road ? 18 : 15;
      while (elapsed < duration) {
        const index = history.length;
        const prompt = pickPrompt(pool, [], [], history, remaining, random);
        if (!prompt) throw new Error(`${game} ${way} seed ${seed}: no prompt at gate ${index + 1}`);
        expect(new Set(prompt.options).size).toBe(3);
        const previous = history.at(-1), due = history.at(-2);
        if (previous && !previous.correct) expect(promptId(prompt)).not.toBe(promptId(previous.prompt));
        if (due && !due.correct) {
          expect(promptId(prompt), `${game} ${way} seed ${seed}, gate ${index + 1}, ${due.prompt.word.en}`).toBe(promptId(due.prompt));
          expect(prompt.options[prompt.right]).toBe(due.prompt.options[due.prompt.right]);
          expect(prompt.practice).toMatch(/^(first|last)Retry$/);
          verified++;
          if (prompt.gap) gapRetries++;
          if (remaining === 1) lastSlot++;
        }

        const correct = index !== firstMiss && outcomes() >= 0.23;
        if (!correct && prompt.practice?.endsWith("Retry")) reMisses++;
        const pace = roadCruise(elapsed);
        // Step the run clock through the authored cue, choice window, and feedback; vary the time spent approaching.
        elapsed = Math.min(duration, elapsed + cueLength(prompt, slow) + CHOOSE_WINDOW + outcomes() * 0.8);
        history.push({ prompt, correct });
        // Road warms at the answer. Sea picks when the feedback and the crossing animation have cleared.
        if (road) remaining = estimatedGatesLeft(duration - elapsed, phrases, history.length);
        let clearance = 0.65;
        if (road) {
          track.scheduleFeedback(0, index);
          clearance = Math.max(0.54, track.clearAfter / pace);
        }
        elapsed += Math.max(clearance, feedbackLength(prompt, correct, slow));
        if (!road) remaining = estimatedGatesLeft(duration - elapsed, phrases, history.length);
      }
      minGates = Math.min(minGates, history.length);
      maxGates = Math.max(maxGates, history.length);
      expect(history.length).toBeGreaterThan(firstMiss + 2);
      for (let at = 0; at + 2 < history.length; at++) if (!history[at].correct) {
        const id = promptId(history[at].prompt);
        const gap = 1 + history.slice(at + 1, at + 5).findIndex(({ prompt }) => promptId(prompt) === id);
        expect(gap).toBeGreaterThanOrEqual(2);
        expect(gap).toBeLessThanOrEqual(4);
      }
    }
    track.dispose();
    expect(verified).toBeGreaterThan(SEEDS);
    if (!phrases) expect(gapRetries).toBeGreaterThan(0);
    expect(reMisses).toBeGreaterThan(0);
    expect(lastSlot).toBeGreaterThan(0);
    process.stdout.write(`${EDITION.id}/${EDITION.helper} ${game} ${way}: ${SEEDS} seeds, ${minGates}–${maxGates} gates/run, ${verified} comebacks at +2, ${reMisses} retries missed again, ${lastSlot} comebacks with one slot left\n`);
  }, 90_000);

  it("reuses a different word for the intervening gate and its saved options on the last slot", async () => {
    const pool = wordPrompts(await loadPool(emptyProgress(), [], (...parts) => !!manifest[audioKey(...parts)], true));
    const [first, missed] = pool.listen;
    const second = { ...missed, alternatives: [] };
    const history: GateAnswer[] = [{ prompt: first, correct: true }, { prompt: second, correct: false }];
    const empty = { listen: [], gaps: [] };
    const spacer = pickPrompt(empty, [], [], history, 2, () => 0)!;
    expect(promptId(spacer)).toBe(promptId(first));
    history.push({ prompt: spacer, correct: false });
    const retried = pickPrompt(empty, [], [], history, 1, () => 0)!;
    expect(promptId(retried)).toBe(promptId(second));
    expect(retried.options.toSorted()).toEqual(second.options.toSorted());
    expect(retried.options[retried.right]).toBe(second.options[second.right]);
    history.push({ prompt: retried, correct: false });
    expect(promptId(pickPrompt(empty, [], [], history, 1, () => 0)!)).toBe(promptId(first));
    history.push({ prompt: first, correct: true });
    expect(pickPrompt(empty, [], [], history, 1, () => 0)?.practice).toBe("lastRetry");
  });

  it("can use a previously authored board option to fill a slot when only the missed phrase remains in the pool", async () => {
    const { phrases } = await loadPhrasePool();
    const available = ["013", "012", "010"].map((id) => phrases!.find((phrase) => phrase.id === `pc-${EDITION.helper}-${id}`)!);
    const first = phrasePrompt(available[0], available, () => 0)!;
    const pool = { listen: [], gaps: [], phrases: [available[0]] };
    const history: GateAnswer[] = [{ prompt: first, correct: false }];
    const spacer = pickPrompt(pool, [], [], history, 2, () => 0)!;
    expect(spacer.phrase?.id).not.toBe(first.phrase?.id);
    expect(spacer.options[spacer.right]).toBe(spacer.phrase?.f);
    history.push({ prompt: spacer, correct: true });
    const comeback = pickPrompt(pool, [], [], history, 1, () => 0)!;
    expect(comeback.phrase?.id).toBe(first.phrase?.id);
    expect(comeback.options.toSorted()).toEqual(first.options.toSorted());
  });
});
