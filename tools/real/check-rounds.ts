// Take both sides to the end of a rack, exercise wrong and repeated inputs, and try the spoken moves and calls.
// EDITION=es node --import tsx --import ./tools/edition-hook.mjs tools/real/check-rounds.ts (also EDITION=en)
import assert from "node:assert/strict";
import { EDITION } from "../../src/edition";
import { GYM_LINES } from "../../src/content/gym-lines";
import { BILLIARDS_LINES } from "../../src/content/billiards-lines";
import { BARISTA_MENU } from "../../src/content/barista";
import { GymRound, GYM_MOVES } from "../../src/game/gym/round";
import { LoteriaRoundState } from "../../src/game/loteria/logic";
import { BaristaShift } from "../../src/game/barista/shift";
import { sayItWords } from "../../src/game/kit/sayItWords";
import { parseCall, sayItCall } from "../../src/game/billiards/calls";
import { rand } from "../../src/game/world/util";
import { chooseShot } from "../../src/game/billiards/ai";
import { judgeShot, rack, remaining, respot, type Group, type Side } from "../../src/game/billiards/rules";
import { shoot, stepBalls, moving, FOOT, HEAD, POCKET_IDS, STEP } from "../../src/game/billiards/physics";

const scores = { learner: 0, tina: 0, tie: 0 }, wins = { learner: 0, neighbor: 0 };
function play(seed: number, fps: number) {
  const balls = rack(seed), random = rand(seed);
  let side: Side = "learner", number = 0;
  for (let turn = 0; turn < 100; turn++) {
    const group: Group = side === "learner" ? "solids" : "stripes", eightAllowed = !remaining(balls, group).length;
    const plan = turn === 0 ? { call: null, angle: Math.PI, power: 0.91 } : chooseShot(balls, group, random)!;
    if (side === "learner") number++;
    const active = balls.filter(b => !b.pocket);
    shoot(balls[0], plan.angle, plan.power);
    for (let i = 0; moving(balls); i++) {
      assert(i < fps * 10, "shot never stopped");
      for (let j = 0; j < Math.round(1 / (STEP * fps)) && moving(balls); j++) stepBalls(balls);
    }
    const sunk = new Set(active.filter(b => b.pocket).map(b => b.id));
    const result = judgeShot(balls, { side, group, call: plan.call, sunk, number, eightAllowed });
    if (result.winner) return [result.winner, turn, number] as const;
    if (result.eightBack) respot(balls.find(b => b.id === 8)!, balls, FOOT);
    if (result.scratch) respot(balls[0], balls, HEAD);
    side = result.next;
  }
  throw Error("unfinished rack " + seed);
}
for (let seed = 1; seed <= 100; seed++) {
  const rack60 = play(seed, 60); assert.deepEqual(rack60, play(seed, 15)); scores[rack60[0]]++;
  if (EDITION.id === "es") for (let k = 0; k < 6; k++) {
    const r = new LoteriaRoundState(k, seed);
    assert.equal(r.cover(0), "uncalled"); assert(!r.shout());
    while (!r.winner && r.canDraw) {
      const c = r.draw()!; assert(!r.draw());
      const i = r.board.indexOf(c);
      if (i >= 0) { assert.equal(r.cover(i), "covered"); assert.equal(r.cover(i), "ignored"); }
      if (r.pattern) assert(r.shout());
      r.reveal();
    }
    assert(r.winner); wins[r.winner]++; assert(!r.shout() && !r.draw());
  }
}
for (const mistakes of [false, true]) {
  const s = new BaristaShift();
  do {
    s.step = "build";
    for (const piece of s.order.pieces) s.select(piece);
    if (mistakes) {
      const extra = BARISTA_MENU.food.find(id => !s.built.extras.includes(id))!;
      s.select({ row: "extras", id: extra }); const fix = s.handover()!;
      assert.equal(fix.chip.id, extra); assert(!fix.selected); s.step = "build"; s.select(fix.chip);
    }
    assert(!s.handover()); assert.equal(s.step, "handover"); assert(!s.handover());
  } while (s.next());
  assert.equal(s.served, 6); assert.equal(s.wrong, mistakes ? 6 : 0);
  for (let n = 0; n < 4; n++) {
    const g = new GymRound(n); assert(g.start() && !g.start() && g.listen());
    do {
      assert(g.choose()); const { id, options } = g.call;
      if (mistakes) { assert(g.pick(options.find(o => o !== id)!)); assert(!g.pick(id)); assert(g.listen() && g.choose()); }
      assert(g.pick(id)); assert(g.repeat(id, 0) && !g.repeat(id, 0));
    } while (g.next());
    g.finish(); assert.equal(g.phase, "score"); assert.equal(g.completed, 10); assert.equal(g.wrong, mistakes ? 10 : 0);
  }
}
const variants = (s: string) => [s, s.toUpperCase() + " ", s.toLowerCase().replace(/[.!?¡¿]/g, "") + ". ", s.normalize("NFD").replace(/\p{M}/gu, "")];
const words = (s: string) => s.replace(/ *\| */g, " ");
for (const id of GYM_MOVES) {
  const phrase = words(GYM_LINES[`gy_${id}`][0].en), target = sayItWords([phrase]);
  for (const s of variants(phrase)) assert.equal(target.evaluate(s), "complete", s);
}
for (let ball = 1; ball <= 15; ball++) for (const pocket of POCKET_IDS) {
  const phrase = words(BILLIARDS_LINES["bl_b" + ball][0].en + " " + BILLIARDS_LINES["bl_p_" + pocket][0].en);
  const target = sayItCall({ ball, pocket }, phrase);
  for (const s of variants(phrase)) {
    assert.deepEqual(parseCall(s), { ball, pocket }, s);
    assert.equal(target.evaluate(s), "complete", s);
  }
  assert.notEqual(sayItCall({ ball: ball % 15 + 1, pocket }, phrase).evaluate(phrase), "complete");
}
console.log(EDITION.id, { scores, wins }, "two shifts, eight workouts, 392 answer variants");
