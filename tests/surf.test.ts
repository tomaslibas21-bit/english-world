// The surf lesson's rules (src/game/surf/logic.ts): a conversation on the water. Played by a learner who answers her
// and does what she says, and by ones who don't: she waits for their turn, and a fall is a question, never the end.
import { describe, expect, it } from "vitest";
import { ANSWERS, CFG, COMMANDS, CUES, SurfLogic, type Act, type Level, type Reason, type SurfHost, type SurfInput, type SurfOpts } from "../src/game/surf/logic";

function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

interface Bot {
  /** Answers her (false: stays silent), paddles (strokes a second), ducks, turns, stands up when called (after this
   *  many seconds; null: never; "early": before the call), follows the ride's commands (false: never; "wrong": the
   *  other way). */
  speak?: boolean; strokes?: number; duck?: boolean; turn?: boolean; up?: number | null | "early"; follow?: boolean | "wrong";
  /** What they answer to "¿Qué pasó?" (true: the real reason), and to "¿Otra vez?". */
  honest?: boolean; again?: boolean;
}

function play(level: Level, bot: Bot, seed = 1, maxS = 300, rides = 0, rideTest?: { hz: number; clip: number; busy: boolean; heardCues?: SurfOpts["heardCues"] }) {
  const said: string[] = [], fx: string[] = [], mine: string[] = [];
  let run = 0, longest = 0;
  const at: number[] = [];
  let now = 0;
  let discarded = 0;
  const host: SurfHost = {
    say: (cue) => { said.push(cue); at.push(now); run++; longest = Math.max(longest, run); return L.phase === "ride" ? rideTest?.clip ?? 1.1 : 1.1; },
    answer: (cue) => { mine.push(cue); return 0; }, fx: (name) => { fx.push(name); }, rnd: rng(seed),
    busy: () => !!rideTest?.busy && L.phase === "ride",
    endRideCue: () => { discarded++; },
  };
  const L = new SurfLogic(host, { level, rides, heardCues: rideTest?.heardCues });
  const dt = 1 / (rideTest?.hz ?? 30);
  let strokeT = 0, upAt = -1, todoAt = 0, lastTodo: unknown = null, catchT = 0, turnT = 0;
  const reasons: (Reason | null)[] = [];
  for (let t = 0; t < maxS && L.phase !== "over"; t += dt) {
    now = t;
    const inp: SurfInput = { x: 0, y: 0, stroke: false, up: false };
    // (her lines in a row are counted from one turn of the learner's to the next)
    if (L.choice || L.todo) run = 0;
    if (L.choice) turnT += dt; else turnT = 0;
    // (a moment to think, as a learner would take)
    if (L.choice && bot.speak !== false && turnT > 0.4) {
      const c = L.choice;
      if (c.id === "board") L.choose(level === "beginner" ? "b_long" : "b_short", true);
      else if (c.id === "turn") L.choose(said.lastIndexOf("prev_mine") > said.lastIndexOf("prev_yours") ? "a_go" : "a_yours", true);
      else if (c.id === "why") { reasons.push(L.reason); L.choose(bot.honest === false ? c.options.find((o) => o !== "a_" + L.reason)! : "a_" + L.reason, true); }
      else if (c.id === "again") L.choose(bot.again ? "a_again" : "a_enough", true);
      else L.choose(c.options[0], true);
    }
    const todo = L.todo;
    if (todo !== lastTodo) { lastTodo = todo; todoAt = t; }
    if (todo?.do === "paddle") {
      strokeT += dt;
      if (bot.strokes && strokeT > 1 / bot.strokes) { strokeT = 0; inp.stroke = true; }
    }
    if (todo?.do === "duck" && bot.duck !== false && t - todoAt > 0.5) inp.y = -1;
    if (todo?.do === "turn" && bot.turn !== false && t - todoAt > 0.5) inp.x = 1;
    if (L.phase === "catch") {
      catchT += dt;
      if (bot.up === "early" && catchT > 0.6 && !L.upOpen) inp.up = true;
      if (typeof bot.up === "number" && todo?.do === "up") { if (upAt < 0) upAt = t; if (t - upAt >= bot.up) inp.up = true; }
    } else { catchT = 0; upAt = -1; }
    if (L.phase === "ride" && L.cmd && todo && bot.follow !== false) {
      const since = L.cmd.t, wrong = bot.follow === "wrong";
      // (a moment to react; a wrong move is let go and made again)
      if (since > 0.5 && (!wrong || Math.floor(since / 0.4) % 2 === 1)) {
        const act: Act = L.cmd.c.act;
        if (act === "left") inp.x = wrong ? 1 : -1;
        if (act === "right") inp.x = wrong ? -1 : 1;
        if (act === "down") inp.y = wrong ? 1 : -1;
        if (act === "fwd") inp.y = wrong ? -1 : 1;
        if (act === "jump") inp.up = !wrong;
        if (act === "steady" && wrong) inp.x = 1;
      }
    }
    L.step(dt, inp);
    if (rideTest && L.phase === "ride") break;
  }
  return { L, said, fx, mine, reasons, longest, at, get discarded() { return discarded; } };
}

describe("the surf lesson", () => {
  it("brings the beach a few seconds after her last command: no long ride with nothing to do or hear", () => {
    const cues = new Set<string>(COMMANDS.map((c) => c.cue));
    for (const level of ["beginner", "advanced"] as const) for (let seed = 1; seed <= 12; seed++) {
      const { said, at } = play(level, { strokes: 3, up: 0.6, follow: true }, seed, 200);
      const shore = said.indexOf("shore");
      expect(shore).toBeGreaterThan(0);
      let last = shore - 1;
      while (last >= 0 && !cues.has(said[last])) last--;
      expect(at[shore] - at[last]).toBeLessThanOrEqual(3.5);
    }
  });

  it("a learner who answers her and does what she says rides the wave to the beach, on every seed, at both levels", () => {
    for (const level of ["beginner", "advanced"] as Level[]) for (let seed = 1; seed <= 12; seed++) {
      const { L, said, mine, reasons } = play(level, { strokes: 3, up: 0.4, follow: true }, seed);
      expect(L.phase, `${level} seed ${seed}`).toBe("over");
      expect(L.score.waves).toBe(1);
      expect(L.score.seconds).toBeGreaterThanOrEqual(2);
      expect(L.score.seconds).toBeLessThan(L.rideT);
      expect(L.score.falls).toBe(0);
      expect(reasons).toEqual([]);
      expect(L.score.followed, `${level} seed ${seed}: ${L.score.followed}/${L.score.asked}`).toBe(L.score.asked);
      expect(L.score.asked).toBe(CFG[level].cmds);
      for (const cue of ["board_ask", "leash", "go_in", "paddle", "wave_duck", "duck_ok", "arrive", "paddle_now", "coming", "not_yet", "now_up", "lean_left", "ride_q", "shore", "first_wave", "again_q", "bye"]) expect(said, `${level} seed ${seed}: ${cue}`).toContain(cue);
      expect(said).not.toContain("wipeout");
      // the wave is called theirs: "¡Esta sí!", or in the line-up "¡Dale! Es tuya."
      expect(said.includes("this_one") || said.includes("et_go_ok"), `${level} seed ${seed}`).toBe(true);
      if (level === "advanced") expect(said).toContain("q_go");
      // every word she says, and every word the learner says, is one of the edition's lines
      for (const cue of said) expect(CUES).toContain(cue);
      for (const cue of mine) expect(cue.startsWith("b_") || ANSWERS.includes(cue), cue).toBe(true);
      // the learner had their say: on the sand, on the way out, about the wave, about the moment, in the ride, at the end
      for (const cue of ["a_perfect", "a_understood", "a_ready", "a_coming", "a_and_now", "a_this", "a_this2", "a_now", "a_allgood", "a_thanks", "a_enough"]) expect(mine, `${level} seed ${seed}: ${cue}`).toContain(cue);
      expect(mine.length).toBeGreaterThanOrEqual(13);
    }
  });

  it("is a conversation: she never says more than three lines before it is the learner's turn again", () => {
    for (const level of ["beginner", "advanced"] as Level[]) for (let seed = 1; seed <= 12; seed++) {
      for (const bot of [{ strokes: 3, up: 0.4, follow: true }, { strokes: 3, up: "early", follow: true, again: true }, { strokes: 3, up: null, honest: false }, { strokes: 3, up: 0.4, follow: "wrong" }] as Bot[]) {
        const { longest } = play(level, bot, seed, 200);
        expect(longest, `${level} seed ${seed} ${JSON.stringify(bot)}`).toBeLessThanOrEqual(3);
      }
    }
  });

  it.each([30, 60])("at %i Hz an opening ignores a stale hold and scores a physical crossing once", (hz) => {
    const run = play("beginner", { strokes: 3, up: 0.4 }, 1, 180, 0, { hz, clip: 1, busy: true });
    const { L, said, fx } = run;
    const dt = 1 / hz, left = { x: -1, y: 0, stroke: false, up: false };
    expect(L.phase).toBe("ride");
    while (!L.opening && L.rideT < 0.8) L.step(dt, left);
    const gate = L.opening!;
    expect(gate?.center).toBeCloseTo(L.x - 1.3, 0);
    expect(gate.half * 2).toBe(1.5);
    expect(said.at(-1)).toBe("lean_left");
    expect(L.rideT).toBeLessThan(0.8);
    for (let n = 0; n < hz; n++) L.step(dt, left);
    expect(L.score.followed).toBe(0);
    expect(L.x).toBeGreaterThan(gate.center);
    L.step(dt);
    L.step(dt, left);
    expect(L.lean).toBeLessThan(-0.1);
    L.step(dt);
    expect(L.score.followed).toBe(0);
    const framesBeforeCrossing = Math.ceil(0.35 * hz) - 1;
    for (let n = 0; n < framesBeforeCrossing; n++) L.step(dt, left);
    expect(L.score.followed).toBe(0);
    for (let n = 0; n < hz && L.opening === gate; n++) L.step(dt, left);
    expect(L.x).toBeLessThanOrEqual(gate.center);
    expect(L.score.followed).toBe(1);
    expect(L.marks).toEqual(["first", "pending", "pending", "pending"]);
    expect(L.boostT).toBeCloseTo(0.6);
    expect(L.clearedOpening).toBe(gate);
    expect(fx.filter((name) => name === "carve")).toHaveLength(1);
    expect(run.discarded).toBe(1);
    const resolvedAt = L.rideT;
    while (!L.opening && L.rideT - resolvedAt < 0.8) L.step(dt);
    expect(L.rideT - resolvedAt).toBeLessThan(0.8);
    expect(L.opening?.side).toBe(1);
    expect(L.clearedOpening).toBe(gate);
    expect(said.at(-1)).toBe("lean_right");
    while (L.rideT - resolvedAt < 0.61) L.step(dt);
    expect(L.clearedOpening).toBeNull();
    expect(fx.filter((name) => name === "carve")).toHaveLength(1);
  });

  it.each([30, 60])("at %i Hz idle audio adds no active seconds and a missed opening stays available", (hz) => {
    const { L, fx, said } = play("beginner", { strokes: 3, up: 0.4 }, 1, 180, 1, { hz, clip: 0, busy: true });
    const dt = 1 / hz;
    while (!L.opening && L.rideT < 0.8) L.step(dt);
    const gate = L.opening!;
    expect(gate.side).toBe(1);
    expect(said.at(-1)).toBe("lean_right");
    const from = L.foamTravel;
    for (let n = 0; n < 20 * hz; n++) L.step(dt);
    expect(L.score.seconds).toBe(0);
    expect(L.opening).toBe(gate);
    expect(L.foamTravel - from).toBeCloseTo(20);
    const { d, x } = L, center = gate.center;
    for (let n = 0; n < hz * 2; n++) L.step(dt);
    expect(Math.abs(L.x - x)).toBeCloseTo(0.8);
    expect(gate.center - center).toBeCloseTo(L.x - x);
    expect(L.d).toBe(d);
    expect(L.score.seconds).toBe(0);
    const wrong = { x: -1, y: 0, stroke: false, up: false };
    L.step(dt, wrong);
    expect(L.skidT).toBe(0.25);
    for (let n = 0; n < hz / 2; n++) L.step(dt, wrong);
    expect(L.balance).toBeCloseTo(1 - CFG.beginner.miss);
    expect(said.at(-1)).toBe("right_short");
    expect(L.opening).toBe(gate);
    expect(fx.filter((name) => name === "skid")).toHaveLength(1);
    L.step(dt);
    expect(L.assistMove("right")).toBe(true);
    for (let n = 0; n < hz || (L.opening === gate && n < hz * 1.6); n++) L.step(dt);
    expect(L.marks[0]).toBe("recovered");
    expect(L.score.followed).toBe(0);
    expect(L.score.asked).toBeLessThanOrEqual(2);
    expect(L.score.seconds).toBeGreaterThan(0);
    expect(fx.filter((name) => name === "carve")).toHaveLength(1);
  });

  it("passes the near foam edge before the hold and center both qualify the carve", () => {
    const dt = 1 / 60;
    const { L } = play("beginner", { strokes: 3, up: 0.4 }, 1, 180, 0, { hz: 60, clip: 0, busy: false });
    while (!L.opening && L.rideT < 0.8) L.step(dt);
    const gate = L.opening!;
    const lean = { x: gate.side, y: 0, stroke: false, up: false };
    for (let frame = 0; frame < 20; frame++) L.step(dt, lean);
    const offset = (L.x - gate.center) * gate.side;
    expect(offset).toBeGreaterThan(-gate.half + 0.1);
    expect(offset).toBeLessThan(0);
    expect(L.score.followed).toBe(0);
    while (L.opening === gate && L.rideT < 2) L.step(dt, lean);
    expect((L.x - gate.center) * gate.side).toBeGreaterThanOrEqual(0);
    expect(L.score.followed).toBe(1);
    const crossing = { opening: gate, x: L.x, d: L.d };
    expect(L.crossing).toEqual(crossing);
    for (let i = 0; i < 35; i++) L.step(dt);
    expect(L.crossing).toEqual(crossing);
    L.step(dt);
    expect(L.crossing).toBeNull();
  });

  it("gives familiar steer cues 700 ms before prompting, while a new direction has full help", () => {
    const dt = 1 / 60;
    const fresh = play("beginner", { strokes: 3, up: 0.4 }, 1, 180, 0, { hz: 60, clip: 0, busy: false }).L;
    const known = play("beginner", { strokes: 3, up: 0.4 }, 1, 180, 0, {
      hz: 60, clip: 0, busy: false, heardCues: { left_short: 1 },
    }).L;
    for (const round of [fresh, known]) while (!round.opening && round.rideT < 0.8) round.step(dt);
    expect(fresh.opening?.side).toBe(-1);
    expect(known.opening?.side).toBe(-1);
    expect(fresh.directionHelp).toBe(true);
    expect(known.directionHelp).toBe(false);
    expect(known.todo?.win).toBeUndefined();
    while (known.cmd!.t < 0.66) known.step(dt);
    expect(known.directionHelp).toBe(false);
    while (known.cmd!.t + 1e-6 < 0.70) known.step(dt);
    expect(known.directionHelp).toBe(true);
    expect(known.opening).toBeTruthy();
    expect(known.score.followed).toBe(0);
  });

  it.each(["help", "mistake"] as const)("reveals a familiar direction immediately after %s", (action) => {
    const dt = 1 / 60;
    const { L } = play("beginner", { strokes: 3, up: 0.4 }, 1, 180, 0, {
      hz: 60, clip: 0, busy: false, heardCues: { lean_left: 1 },
    });
    while (!L.opening && L.rideT < 0.8) L.step(dt);
    const gate = L.opening!;
    expect(L.directionHelp).toBe(false);
    if (action === "help") L.revealDirectionHelp();
    else L.step(dt, { x: -gate.side, y: 0, stroke: false, up: false });
    expect(L.opening).toBe(gate);
    expect(L.directionHelp).toBe(true);
    expect(L.todo?.win).toBeUndefined();
  });

  it("shows the missed direction during an advanced skid without extending its command", () => {
    const dt = 1 / 60;
    const { L } = play("advanced", { strokes: 3, up: 0.4 }, 1, 180, 0, {
      hz: 60, clip: 0, busy: false, heardCues: { lean_left: 1 },
    });
    while (!L.opening && L.rideT < 0.8) L.step(dt);
    expect(L.directionHelp).toBe(false);
    L.step(dt, { x: 1, y: 0, stroke: false, up: false });
    expect(L.recoveryHelp?.do).toBe("left");
    expect(L.opening).toBeNull();
    expect(L.marks[0]).toBe("missed");
    for (let i = 0; i < 16; i++) L.step(dt);
    expect(L.recoveryHelp).toBeNull();
  });

  it("holds the finished step for 250 ms before starting the shore conversation", () => {
    const hz = 60, dt = 1 / hz;
    const { L, said } = play("beginner", { strokes: 3, up: 0.4 }, 2, 180, 0, { hz, clip: 0, busy: true });
    const directions: number[] = [];
    let atLimit = false;
    for (let n = 0; n < 6 * hz && L.marks[3] === "pending"; n++) {
      if (L.opening) {
        if (!directions.length || directions.at(-1) !== L.opening.side || L.marks[2] === "first") {
          if (directions.length < 3) directions.push(L.opening.side);
        }
        if (!atLimit && L.marks[2] !== "pending") {
          for (let i = 0; i < 2 * hz; i++) L.step(dt);
          expect(L.d).toBeCloseTo(3.7);
          atLimit = true;
        }
        L.step(dt, { x: L.opening.side, y: 0, stroke: false, up: false });
      } else L.step(dt, { x: 0, y: L.todo?.do === "down" ? -1 : 0, stroke: false, up: false });
    }
    expect(directions).toEqual([-1, 1, -1]);
    expect(atLimit).toBe(true);
    expect(L.marks).toEqual(["first", "first", "first", "first"]);
    expect(L.boostT).toBeCloseTo(0.6);
    for (let n = 0; n < 0.5 * hz; n++) L.step(dt);
    expect(L.boostT).toBeCloseTo(0.1);
    expect(L.d).toBeLessThan(3.2);
    expect(said).not.toContain("ride_q");
    for (let n = 0; n < 0.2 * hz; n++) L.step(dt);
    expect(L.landing).toBeCloseTo(0);
    for (let n = 0; n < 0.25 * hz; n++) L.step(dt);
    expect(L.landing).toBeCloseTo(0.5);
    expect(L.pose).toBe("stand");
    expect(said).not.toContain("shore");
    for (let n = 0; n < 0.25 * hz; n++) L.step(dt);
    expect(L.phase).toBe("ride");
    expect(L.landing).toBe(1);
    expect(L.landingHold).toBeCloseTo(0);
    expect(said).not.toContain("shore");
    const landed = { d: L.d, x: L.x, score: { ...L.score } };
    for (let n = 0; n < 14; n++) L.step(dt);
    expect(L.phase).toBe("ride");
    expect(L.d).toBeCloseTo(landed.d);
    expect(L.x).toBeCloseTo(landed.x);
    expect(L.score).toEqual(landed.score);
    expect(said).not.toContain("shore");
    L.step(dt);
    expect(L.phase).toBe("again");
    expect(L.landingHold).toBeCloseTo(0.25);
    expect(said).toContain("shore");
    for (let n = 0; n < 4 * hz && !L.choice; n++) L.step(dt);
    expect(L.choice?.id).toBe("check");
    const score = { ...L.score };
    for (let n = 0; n < 20 * hz; n++) L.step(dt);
    expect(L.choice?.id).toBe("check");
    expect(L.score).toEqual(score);
  });

  it("she waits: with a learner who says nothing, nothing goes on", () => {
    const { L, said } = play("beginner", { speak: false }, 1, 90);
    expect(L.phase).toBe("intro");
    expect(said).toEqual(["start_beg"]);
    expect(L.choice?.id).toBe("ack");
    expect(L.choice?.options).toEqual(["a_perfect", "a_ok"]);
  });

  it("she waits for the paddling too: a word now and then, and the learner is where they were", () => {
    const { L, said } = play("beginner", { strokes: 0 }, 1, 60);
    expect(L.phase).toBe("out");
    expect(L.todo?.do).toBe("paddle");
    expect(L.todo?.left).toBe(CFG.beginner.strokes);
    expect(L.d).toBeLessThan(3);
    const nags = said.filter((c) => c === "paddle_hard" || c === "paddle_more").length;
    expect(nags).toBeGreaterThanOrEqual(1);
    expect(nags).toBeLessThanOrEqual(5);
  });

  it("the first lesson, a wave is asked about before it is taken, and the moment too: “¿Esta?” – “Esta no…”, “¿Ahora?” – “¡Todavía no!”", () => {
    const { said, mine } = play("beginner", { strokes: 3, up: 0.4, follow: true }, 3);
    const no = said.findIndex((c) => ["not_this", "too_small", "let_pass"].includes(c));
    expect(no).toBeGreaterThan(0);
    expect(said.indexOf("this_one")).toBeGreaterThan(no);
    expect(said.indexOf("not_yet")).toBeGreaterThan(said.indexOf("coming"));
    expect(said.indexOf("now_up")).toBeGreaterThan(said.indexOf("not_yet"));
    expect(mine.filter((c) => c === "a_now").length).toBe(2);
  });

  it("is played in about two minutes at most, the first wave", () => {
    const first = play("beginner", { strokes: 3, up: 0.4, follow: true }, 3, 130);
    expect(first.L.phase).toBe("over");
  });

  it("standing up before the call is a fall she asks about: the learner says they are fine, names it, and it is over or again", () => {
    const { L, said, mine, reasons } = play("beginner", { strokes: 3, up: "early", follow: true, again: false }, 2);
    expect(reasons[0]).toBe("early");
    for (const cue of ["wipeout", "you_ok", "nothing", "what_happened", "r_exact", "tip_early"]) expect(said).toContain(cue);
    for (const cue of ["a_fine", "a_early", "a_understood"]) expect(mine).toContain(cue);
    expect(L.score.falls).toBe(1);
    expect(L.phase).toBe("over");
  });

  it("standing up too late: the wave goes by, nobody falls, and she says why when the learner doesn't", () => {
    const late = play("beginner", { strokes: 3, up: null, honest: false }, 5);
    expect(late.reasons[0]).toBe("late");
    expect(late.said).toContain("missed");
    expect(late.said).not.toContain("wipeout");
    expect(late.said).toContain("r_no");
    expect(late.said).toContain("r_late");
    expect(late.said).toContain("tip_late");
    expect(late.L.score.falls).toBe(0);
  });

  it("a wave not ducked sweeps them back a little and comes again: no penalty", () => {
    const { L, said } = play("beginner", { strokes: 3, duck: false }, 1, 80);
    expect(L.phase).toBe("out");
    expect(said).toContain("duck_miss");
    expect(said.filter((c) => c === "wave_duck").length).toBeGreaterThanOrEqual(2);
    expect(L.score.falls).toBe(0);
  });

  it("wrong moves cost balance: three for a beginner, two further out; the fall is blamed on the last one", () => {
    for (const [level, misses] of [["beginner", 3], ["advanced", 2]] as [Level, number][]) {
      const { L, reasons, said } = play(level, { strokes: 3, up: 0.4, follow: "wrong" }, 6);
      expect(L.score.falls, level).toBe(1);
      expect(L.score.asked - L.score.followed, level).toBeGreaterThanOrEqual(level === "beginner" ? 1 : misses);
      expect(["back", "knees", "feet", "lean", "side", "trick"]).toContain(reasons[0]);
      expect(L.score.seconds).toBeGreaterThan(0);
      expect(said).toContain("wipeout");
    }
  });

  it("no move at all: a beginner's command waits (she says it again), a green wave doesn't", () => {
    const beg = play("beginner", { strokes: 3, up: 0.4, follow: false }, 6, 150);
    expect(beg.L.phase).toBe("ride");
    expect(beg.L.score.falls).toBe(0);
    expect(beg.L.todo).toBeTruthy();
    expect(beg.L.cmd).toBeTruthy();
    const adv = play("advanced", { strokes: 3, up: 0.4, follow: false }, 6, 260);
    expect(adv.L.score.falls).toBe(1);
    expect(adv.said).toContain("wipeout");
  });

  it("leaning the other way is told apart from not leaning", () => {
    let side = 0;
    for (let seed = 1; seed <= 8; seed++) { const { reasons } = play("beginner", { strokes: 3, up: 0.4, follow: "wrong" }, seed); if (reasons[0] === "side") side++; expect(reasons.length).toBe(1); }
    expect(side).toBeGreaterThan(0);
  });

  it("another wave after a fall starts from the line-up: no paddling out again", () => {
    const said: string[] = [];
    const L = new SurfLogic({ say: (c) => { said.push(c); return 1; }, answer: () => 0, fx: () => {}, rnd: rng(9) }, { level: "beginner", rides: 3 });
    const dt = 1 / 30;
    let rounds = 0, strokeT = 0;
    for (let t = 0; t < 300 && L.phase !== "over"; t += dt) {
      const inp: SurfInput = { x: 0, y: 0, stroke: false, up: false };
      if (L.choice?.id === "board") L.choose("b_long");
      else if (L.choice?.id === "again") { rounds++; L.choose(rounds < 3 ? "a_again" : "a_enough"); }
      else if (L.choice) L.choose(L.choice.options[0]);
      strokeT += dt;
      if (L.todo?.do === "paddle" && strokeT > 0.33) { strokeT = 0; inp.stroke = true; }
      if (L.todo?.do === "duck") inp.y = -1;
      if (L.todo?.do === "turn") inp.x = -1;
      if (L.phase === "catch" && !L.upOpen && L.todo?.do !== "paddle") inp.up = true; // always too early
      L.step(dt, inp);
    }
    expect(L.phase).toBe("over");
    expect(L.score.falls).toBe(3);
    expect(said.filter((c) => c === "another").length).toBe(2);
    expect(said.filter((c) => c === "lie").length).toBe(1);
    // waves ridden before: no "listen" again
    expect(said).not.toContain("listen");
  });

  it("the wrong board is handed back with a word, not a penalty", () => {
    const said: string[] = [];
    const L = new SurfLogic({ say: (c) => { said.push(c); return 1; }, answer: () => 0, fx: () => {}, rnd: rng(1) }, { level: "beginner" });
    const go = (s: number) => { for (let t = 0; t < s; t += 0.05) L.step(0.05); };
    const until = (id: string) => { for (let t = 0; t < 20 && L.choice?.id !== id; t += 0.05) { if (L.choice) L.choose(L.choice.options[0]); L.step(0.05); } };
    until("board");
    expect(L.choice?.id).toBe("board");
    L.choose("b_sup");
    go(5);
    expect(said).toContain("board_no");
    expect(L.phase).toBe("board");
    expect(L.choice?.id).toBe("board");
    L.choose("b_long");
    go(5);
    expect(L.board).toBe("long");
    // the leash, then the water: each with a word from the learner
    expect(L.choice?.options).toEqual(["a_ready", "a_ok"]);
    L.choose("a_ready");
    go(3);
    expect(L.choice?.options).toEqual(["a_coming", "a_vamos"]);
    L.choose("a_coming");
    go(3);
    expect(L.phase).toBe("out");
    expect(L.todo?.do).toBe("paddle");
  });

  it("turning the board without a word for a wave that isn't the one: “¡Espera! Esa no era.”, and the next wave", () => {
    const said: string[] = [];
    const L = new SurfLogic({ say: (c) => { said.push(c); return 1; }, answer: () => 0, fx: () => {}, rnd: rng(1) }, { level: "beginner" });
    const dt = 1 / 30;
    let strokeT = 0, done = false;
    for (let t = 0; t < 200 && !done; t += dt) {
      const inp: SurfInput = { x: 0, y: 0, stroke: false, up: false };
      if (L.choice?.id === "wave") { inp.x = 1; done = true; }
      else if (L.choice?.id === "board") L.choose("b_long");
      else if (L.choice) L.choose(L.choice.options[0]);
      strokeT += dt;
      if (L.todo?.do === "paddle" && strokeT > 0.33) { strokeT = 0; inp.stroke = true; }
      if (L.todo?.do === "duck") inp.y = -1;
      L.step(dt, inp);
    }
    for (let t = 0; t < 6; t += dt) L.step(dt);
    expect(said).toContain("not_that");
    expect(L.phase).toBe("wait");
    expect(L.choice?.options).toEqual(["a_this2"]);
  });

  it("every command names what it asks for and what a miss is blamed on; the learner's lines are lines of the lesson", () => {
    for (const c of COMMANDS) { expect(CUES).toContain(c.cue); expect(CUES).toContain("a_" + c.reason); expect(CUES).toContain("r_" + c.reason); expect(CUES).toContain("tip_" + c.reason); }
    for (const a of ANSWERS) expect(CUES).toContain(a);
    expect(new Set(CUES).size).toBe(CUES.length);
  });
});
