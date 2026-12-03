import { existsSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { audioKey } from "../src/audio-key";
import { audioDir } from "../src/content/voices";
import { loadPhrasePool } from "../src/game/road/phrasePool";
import { loadPool, wordPrompts } from "../src/game/road/words";
import { emptyProgress } from "../src/state/progress";

const folder = new URL(`../public/${audioDir()}`, import.meta.url);

it("resolves every shared road and sea phrase cue and answer to an existing recording", async () => {
  const { recordings } = JSON.parse(readFileSync(new URL("phrase-clip-index.json", folder), "utf8")) as { recordings: string[] };
  const names = new Set(recordings);
  const { phrases = [] } = await loadPhrasePool();
  expect(phrases.length).toBeGreaterThan(100);
  for (const { id, p, f, pClip, fClip } of phrases) {
    for (const [spoken, file] of [[p, pClip], [f, fClip]]) {
      const exists = file.startsWith("bundled/") ? existsSync(new URL(file, folder)) : names.has(file);
      expect(exists, `${id}: ${spoken} (${file})`).toBe(true);
    }
  }
});

it("resolves the shared road and sea word prompts to the course voice manifest", async () => {
  const manifest = JSON.parse(readFileSync(new URL("manifest.json", folder), "utf8")) as Record<string, number>;
  const hasClip = (voice: string, speed: number, say: string) => Object.hasOwn(manifest, audioKey(voice, speed, say));
  const progress = emptyProgress();
  const pool = await loadPool(progress, [], hasClip, true, true);
  const { listen, reserve = [] } = wordPrompts(pool);
  expect(listen.length + reserve.length).toBeGreaterThan(0);
  for (const { word } of [...listen, ...reserve]) {
    expect(word.clip && hasClip(word.clip.voice, word.clip.speed, word.clip.say), word.en).toBe(true);
  }
}, 30_000);
