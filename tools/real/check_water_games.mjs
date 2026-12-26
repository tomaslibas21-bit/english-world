// Play the surf lesson and hotel rallies with delays measured in seconds, including misses.
// VITE_EDITION=es node --import tsx --import ./tools/edition-hook.mjs tools/real/check_water_games.mjs
import assert from "node:assert/strict";
import { SurfLogic } from "../../src/game/surf/logic.ts";
import { PoolRound } from "../../src/game/pool/logic.ts";

const random = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
function lesson(level, step, seed, outcome) {
  let prev, age = 0, stroke = 0, wait = 0, last;
  const phases = new Set(), host = {
    say: cue => { if (cue.startsWith("prev_")) last = cue; return 1.1; },
    answer: () => 0.6, fx() {}, rnd: random(seed),
  };
  const s = new SurfLogic(host, { level, rides: 0 });
  for (let t = 0; t < 300 && s.phase !== "over"; t += step) {
    phases.add(s.phase);
    const input = { x: 0, y: 0, up: false, stroke: false }, todo = s.todo;
    if (s.choice) {
      wait += step;
      if (wait >= 0.8) {
        const options = { board: level === "beginner" ? "b_long" : "b_short", again: "a_enough",
          turn: last === "prev_mine" ? "a_go" : "a_yours", why: "a_" + s.reason };
        s.choose(options[s.choice.id] ?? s.choice.options[0]);
        wait = 0;
      }
    }
    if (todo !== prev) { prev = todo; age = 0; }
    age += step;
    if (todo?.do === "paddle" && (stroke += step) >= 0.35) { input.stroke = true; stroke -= 0.35; }
    if (age >= 0.5) {
      switch (todo?.do) {
        case "up": input.up = outcome === "ride"; break;
        case "jump": input.up = true; break;
        case "turn": case "right": input.x = 1; break;
        case "left": input.x = -1; break;
        case "duck": case "down": input.y = -1; break;
        case "fwd": input.y = 1; break;
      }
    }
    if (outcome === "early" && s.phase === "catch" && todo?.do === "paddle") input.up = true;
    s.step(step, input);
  }
  assert.equal(s.phase, "over", JSON.stringify([...phases]));
  if (outcome !== "ride") { assert.equal(s.reason, outcome); assert.ok(phases.has("ask")); assert.equal(phases.has("fall"), outcome === "early"); }
  else { assert.ok(phases.has("ride")); assert.ok(s.score.waves > 0); }
  return s.score;
}

function rally(touch, step, seed, miss) {
  const r = new PoolRound(touch, 0, random(seed));
  let window = 99, lead = 99;
  for (let t = 0; t < 100 && r.phase !== "ended"; t += step) {
    if (r.phase === "rally" && r.flight.to === "learner") {
      window = Math.min(window, r.window.end - r.window.start);
      lead = Math.min(lead, r.window.start - r.directionCueAt);
      if (!miss && r.phaseTime >= r.window.start + 0.2) {
        assert.equal(r.press(true).kind, "swing");
        assert.equal(r.press(true).kind, "ignored");
      }
    }
    r.update(step, true);
  }
  assert.equal(r.phase, "ended");
  assert.equal(r.drops, miss ? 3 : 0);
  assert.equal(r.elapsed === 90, !miss);
  return { hits: r.learnerHits, window, lead };
}

for (const hz of [15, 60]) {
  const dt = Math.min(1 / hz, 0.05); // Game.loop caps the step.
  for (const level of ["beginner", "advanced"]) {
    for (const outcome of ["ride", "early", "late"]) {
      const results = Array.from({ length: 12 }, (_, i) => lesson(level, dt, i + 1, outcome));
      if (outcome === "ride") for (const score of results) assert.equal(score.followed, score.asked);
      console.log(hz, level, outcome, "waves/followed/asked",
        ...["waves", "followed", "asked"].map(k => results.reduce((n, r) => n + r[k], 0)));
    }
  }
  for (const touch of [false, true]) {
    const results = Array.from({ length: 12 }, (_, i) => rally(touch, dt, i + 1, false));
    rally(touch, dt, 3, true);
    console.log(hz, touch ? "touch" : "keys", "hits, shortest window and lead",
      results.reduce((n, r) => n + r.hits, 0), ...["window", "lead"].map(k => Math.min(...results.map(r => r[k])).toFixed(2)));
  }
}
