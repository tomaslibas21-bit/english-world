// Puerto Colibrí: identical retries should both move the learner's lips. A reconnect continues the current attempt.
// npx tsx tools/real/check_talk_voice.ts
import assert from "node:assert/strict";
import { EMPTY_CONV, useStore } from "../../src/state/store";
import { OwnVoice, type Said } from "../../src/game/real/ownvoice";
import type { Hero } from "../../src/game/real/hero";

const voice = new OwnVoice(), starts: string[] = [];
const hero = { move: { mood: { words: "", said: 0 } }, say(s: Said | null) { if (s) starts.push(s.text); } } as unknown as Hero;
const { setConv } = useStore.getState();
setConv({ ...EMPTY_CONV, active: true, run: 1, phase: "you" });
function hear(status: "listening" | "starting" | "reconnecting" | "off", heard = "", frames = 1) {
  setConv({ mic: { status, heard } });
  for (let i = 0; i < frames; i++) voice.tick(1/60, hero);
}
hear("starting");
hear("listening", "Un café", 100);
hear("reconnecting", "Un café");
hear("listening", "Un café");
assert.deepEqual(starts, ["Un café"]);
hear("off");
hear("starting");
hear("listening", "Un café", 100);
assert.deepEqual(starts, ["Un café", "Un café"]);
setConv({ active: false });
voice.tick(1/60, hero);
assert.equal(hero.move.mood.words, "");
