// Slate Cove's first keeper and the three-stone gate. Includes the actual reader and My Cards.
import assert from "node:assert/strict";
import { setTimeout as wall } from "node:timers/promises";
import {
  DEVICES, TIDE, TIDE_LINE, CAVE, DOORS, at, audioKey, bramTalk, calls, cardKey, closeRune, crossIn, cue,
  distance, forward, glyph, inspectPicker, interact, look, openRune, prompt, solve, suite, surface,
  toolbar, trail, watch,
  TOAST_WAIT,
} from "./fixtures/mh-cave.mjs";

const tideKey = audioKey("g_coach_m", 1, TIDE_LINE[0]);
const stored = (run) => run.ev(() => JSON.parse(localStorage.getItem("english-world-cards-v1") || "{}").cards || []);
const tideCredit = (run) => run.ev(() => window.__ew.store.getState().progress.phrases["x08-old-oak:tide_01"]);

async function saveReader(run) {
  const save = run.page.locator(".glyph-card [data-phrase-save]");
  assert.equal(await save.getAttribute("aria-label"), "Į korteles");
  assert.equal((await stored(run)).filter((c) => cardKey(c.en) === cardKey(TIDE_LINE[0])).length, 0);
  await run.press(save);
  const original = (await stored(run)).filter((c) => cardKey(c.en) === cardKey(TIDE_LINE[0]));
  assert.equal(original.length, 1);
  const [card] = original;
  assert.deepEqual([card.en, card.lt, card.sentence.en, card.sentence.lt, card.situationId, card.sourceLabel],
    [...TIDE_LINE, ...TIDE_LINE, "x08-old-oak", CAVE[0]]);
  assert.equal(await save.getAttribute("aria-label"), "Kortelėse");
  await run.press(save);
  assert.deepEqual((await stored(run)).filter((c) => cardKey(c.en) === cardKey(TIDE_LINE[0])), original);
  return original;
}

async function firstRune(run) {
  const q = await openRune(run, "tide-1");
  await run.step(6);
  await inspectPortrait(run, [-8.2, -24.5, Math.PI / 2]);
  const card = run.page.locator(".glyph-card"), reading = card.locator(".glyph-text");
  assert.deepEqual([q.text, q.lt, q.options.length, q.shown, q.solved, q.wrong], [...TIDE_LINE, 3, false, false, []]);
  assert.equal(await reading.count(), 0);
  assert.equal(await card.locator("[data-phrase-save]").count(), 0);
  await run.mark("tide-hidden");
  await run.press(card.locator(".glyph-show"));
  await cue(run, reading, TIDE_LINE[0]);
  await run.press(card.getByRole("button", { name: "IPA", exact: true }));
  const ipa = reading.locator(".ipa:visible");
  assert.equal(await ipa.count(), 5);
  assert((await ipa.allTextContents()).every((s) => s.trim()));
  await run.mark("tide-reveal-ipa");

  const wrong = (q.answer + 1) % 3;
  const choice = card.locator(".glyph-opt").nth(wrong);
  await run.press(choice);
  await run.wait(() => window.__ew.store.getState().hud.glyph?.wrong.length === 1, "wrong meaning is registered", 10_000);
  const incorrect = await glyph(run);
  assert(incorrect.shown && !incorrect.solved && !(await run.state()).cave.lit.length);
  assert(await choice.isDisabled());
  assert.match(await choice.getAttribute("class"), /\bwrong\b/);
  assert.equal(await choice.evaluate((button) => getComputedStyle(button).textDecorationLine), "line-through");
  await surface(run, card, ["Pamėgink pasirinkti kitą reikšmę.", TIDE_LINE[1]]);
  await run.mark("tide-wrong");
  await run.wait(() => window.__ew.voice() === "idle", "the initial clue ends", 6000, undefined, 0);
  const reviewed = (await calls(run)).length;
  await run.press(card.locator(".glyph-play"));
  const fullClue = await run.until(async () => {
    const call = (await calls(run))[reviewed];
    return call?.end && call;
  }, "wrong-meaning review plays the recorded clue", { timeout: 5000, frames: 0 });
  assert.deepEqual([fullClue.text, fullClue.result, fullClue.aborted], [TIDE_LINE[0], true, false]);

  await solve(run, q, TIDE_LINE, { docked: true });
  await run.mark("tide-gold");
  await look(run, Math.PI / 2);
  await replayAndWalk(run, q, card);
  await run.mark("tide-docked-after-replay");
  await run.press(card.locator(".stone-phrase-expand"));
  assert.equal(await reading.locator(".u > .lt").nth(1).innerText(), "potvynis");
  assert.equal(await reading.locator(".u > .lt").nth(3).innerText(), "Jūsų");
  const original = await saveReader(run);
  await run.mark("tide-solved-saved");
  await closeRune(run);
  assert.deepEqual((await watch(run)).hush, [true, false]);
  assert.equal(await run.ev(() => window.__ew.audio.hushed.has("cave-reader")), false);
  assert.equal((await tideCredit(run)).count, 1);
  assert.equal((await run.state()).card.lit, 1);
  return original;
}

async function inspectPortrait(run, [x, z, rot], bluePanel) {
  const shot = await run.ev(([x, z, rot]) => {
    const { game } = window.__ew;
    const card = document.querySelector(".glyph-card").getBoundingClientRect();
    const canvas = game.renderer.domElement.getBoundingClientRect();
    const cam = game.rig.cam;
    const face = game.player.root.position.clone().set(x + Math.sin(rot) * 0.235, 1.45, z + Math.cos(rot) * 0.235);
    const points = [-0.37, 0.37].flatMap((dx) => [-0.37, 0.37].map((dy) => {
      const p = face.clone().add(face.clone().set(dx * Math.cos(rot), dy, -dx * Math.sin(rot))).project(cam);
      return [canvas.left + (p.x + 1) * canvas.width / 2, canvas.top + (1 - p.y) * canvas.height / 2, p.z];
    }));
    return { points, panel: { top: card.top, left: card.left }, avatar: game.player.root.visible, beacon: game.guidance.group.visible,
      title: !!document.querySelector(".cave-card b, .cave-notes .zone-banner"), mic: !!document.querySelector(".glyph-mic") };
  }, [x, z, rot]);
  assert(!shot.avatar && !shot.beacon && !shot.title && (bluePanel || shot.mic), JSON.stringify(shot));
  for (const [px, py, depth] of shot.points) {
    assert(depth > -1 && depth < 1 && px >= 16 && px <= run.width - 16 && py >= 16, JSON.stringify(shot));
    const panel = bluePanel ?? shot.panel;
    assert(run.phone ? py <= panel.top - 16 : px <= panel.left - 16, JSON.stringify(shot));
  }
  return shot;
}

async function steerTo(run, x, z) {
  const from = await run.state();
  await look(run, Math.atan2(x - from.x, z - from.z));
  await forward(run, () => run.wait(([x, z]) => {
    const p = window.__ew.game.player.root.position;
    return Math.hypot(p.x - x, p.z - z) < 0.6;
  }, `steer to ${x}, ${z}`, 20_000, [x, z], 2));
  await run.step(2);
}

async function replayAndWalk(run, q, card) {
  const before = (await calls(run)).length;
  const from = await run.state();
  if (run.phone) await run.press(card.locator(".glyph-play"));
  else await run.page.keyboard.press("r");
  await run.wait(() => window.__ew.voice() === "playing", "replay starts", 5000, undefined, 0);
  await forward(run, () => run.step(12));
  assert(distance(await run.state(), [from.x, from.z]) > 0.15);
  assert((await calls(run))[before]?.glyph === q.id);
  const played = await run.until(async () => (await calls(run))[before]?.end && (await calls(run))[before],
    "docked replay finishes after walking", { frames: 0, timeout: 6000 });
  assert(played.result && !played.aborted);
  assert.equal((await tideCredit(run)).count, 1);
}

async function gateFrame(run) {
  return run.ev(() => {
    const { game } = window.__ew, room = game.scene.getObjectByName("gruta");
    const gate = room.getObjectByName("gate-g2"), sparks = room.getObjectByName("cave-sparks");
    const { uTime, uReward } = sparks.material.uniforms;
    const seeds = sparks.geometry.getAttribute("aSeed"), points = sparks.geometry.getAttribute("position");
    const delays = [];
    for (let i = 0; i < seeds.count; i++) {
      if (seeds.getW(i) === 6 && points.getY(i) > -90) delays.push(seeds.getZ(i));
    }
    return { open: gate.material.uniforms.uOpen.value, visible: gate.visible, age: uTime.value - uReward.value, delays };
  });
}

async function inspectWalkingGate(run) {
  const view = await run.ev(() => {
    const { game } = window.__ew;
    const { cam } = game.rig, space = game.wild.space;
    const dock = document.querySelector(".stone-phrase-docked .glyph-card").getBoundingClientRect();
    const canvas = game.renderer.domElement.getBoundingClientRect();
    const opening = cam.position.clone().set(-9, 1.8, -46.5);
    const sparks = game.scene.getObjectByName("gruta").getObjectByName("cave-sparks");
    const seeds = sparks.geometry.attributes.aSeed, points = sparks.geometry.attributes.position;
    const firstIndex = Array.from({ length: seeds.count }, (_, i) => i)
      .find((i) => seeds.getW(i) === 6 && seeds.getZ(i) === 0 && points.getY(i) > -90);
    const first = cam.position.clone().fromBufferAttribute(points, firstIndex);
    const { root, height } = game.player, { y: heading } = root.rotation;
    const pack = root.position.clone().addScaledVector(cam.position.clone().set(Math.sin(heading), 0, Math.cos(heading)), -0.42);
    pack.y += height * 0.46;
    const project = (point) => {
      const clear = space.free(cam.position, point) >= 0.999;
      const p = point.clone().project(cam);
      const x = canvas.left + canvas.width * (1 + p.x) / 2, y = canvas.top + canvas.height * (1 - p.y) / 2;
      return { x, y, clear, depth: p.z };
    };
    return { clearLens: !space.inside(cam.position), walking: root.visible && !!game.cavePassageUntil,
      opening: project(opening), first: project(first), pack: project(pack), dockTop: dock.top };
  });
  assert(view.clearLens && view.walking, JSON.stringify(view));
  for (const spot of [view.opening, view.first, view.pack]) {
    assert(spot.clear && spot.depth > -1 && spot.depth < 1 && spot.x > 0 && spot.x < run.width && spot.y > 0, JSON.stringify(view));
    if (run.phone) assert(spot.y <= view.dockTop - 12, JSON.stringify(view));
  }
}

async function replayNearDeadline(run, q, card, reading) {
  await solve(run, q, TIDE_LINE, { docked: true });
  const node = await reading.elementHandle();
  assert.equal(await card.locator(".glyph-opt").count(), 0);
  assert.deepEqual((await run.state()).cave.lit, ["tide-1"]);
  assert.equal((await tideCredit(run)).count, 1);
  // 79 frames bring the simulation to 3.95 s while native time tracks the former deadline.
  const solvedAt = (await watch(run)).solvedAt;
  for (let i = 0; i < 79; i += 4) {
    const frames = Math.min(4, 79 - i);
    const elapsed = await run.ev((t) => window.__caveWallNow() - t, solvedAt);
    await wall(Math.max(0, (i + frames) * 50 - elapsed));
    await run.step(frames);
  }
  const before = (await calls(run)).length;
  if (run.phone) await run.press(card.locator(".glyph-play"));
  else await run.page.keyboard.press("r");
  const input = (await watch(run)).input.findLast((event) => run.phone
    ? event.type === "pointerup" && event.pointer === "touch" && event.target?.includes("glyph-play")
    : event.type === "keydown" && event.code === "KeyR");
  assert(input && !input.repeat && input.at - solvedAt >= 3949, JSON.stringify(input));
  const replay = () => calls(run).then((entries) => entries[before]);
  await run.until(replay, "the dock starts the solved line", { timeout: 5000, frames: 0 });
  assert((await replay()).at - solvedAt >= 3950 && (await replay()).at - solvedAt < 4200, JSON.stringify(await replay()));
  await run.wait(() => window.__ew.voice() === "playing", "the actual recorded cue plays", 5000, undefined, 0);
  const recording = await run.ev(() => {
    const { audio } = window.__ew, clip = audio.clip;
    return { key: clip.key, length: clip.el?.duration ?? audio.manifest[clip.key] };
  });
  assert.equal(recording.key, tideKey);
  assert(Math.abs(recording.length - 1.2) < 0.01);
  const from = await run.state();
  await forward(run, () => run.step(13));
  assert(distance(await run.state(), [from.x, from.z]) > 0.15, "walking resumes through the docked replay");
  await wall(350);
  await run.step(7);
  assert(await run.ev((t) => window.__caveWallNow() - t > 4300, solvedAt));
  assert.equal((await replay()).end, null);
  assert(await card.isVisible() && (await glyph(run)).solved);
  const full = await run.until(async () => (await replay())?.end && replay(), "replay settles", { timeout: 5000, frames: 0 });
  assert.deepEqual([full.voice, full.speed, full.text, full.glyph, full.result, full.aborted],
    ["g_coach_m", 1, TIDE_LINE[0], "tide-1", true, false]);
  assert(full.end - full.at >= 1100);
  assert.equal((await calls(run)).filter((c) => c.glyph === "tide-1" && c.solved).length, 1);
  assert(run.requests.some((r) => r.key === tideKey && r.duration === 1.2));
  await wall(910);
  await run.step(19);
  assert(await card.isVisible() && await node.evaluate((el) => el === document.querySelector(".glyph-card.solved .glyph-text")));
}

async function main(run) {
  const course = (await run.state()).course;
  assert(course);
  await inspectPicker(run);
  await trail(run, "main");
  const start = await crossIn(run, "main");
  await run.startAudio();
  assert(start.card.n === 1 && start.card.of === 5 && start.card.open === 1 && /Bram/.test(start.card.next));
  assert(start.calls > 3 && start.calls < 40, JSON.stringify(start));
  await surface(run, run.page.locator(".cave-card"), ["Tide Hall", "1 / 5"]);
  await surface(run, run.page.locator(".town-toasts .toast.tip").first(), ["Radai Skalūnų įlankos olą!", "Pasikalbėk su Bramu ant pilkojo tako."]);

  await forward(run, async () => {
    await prompt(run, "talk", "cave_bram", ["Pasikalbėti su Bramu"]);
    await run.step(50);
    const held = await run.state();
    assert(held.z > -7.6 && held.z < -6.7 && held.mask === 0 && held.path === 0, JSON.stringify(held));
  });
  await run.mark("bram-gate-held");
  await at(run, 0.3, -2.5, Math.PI);
  await prompt(run, "talk", "cave_bram", ["Pasikalbėti su Bramu"], 15_000);
  await interact(run);
  await bramTalk(run);
  await run.wait(() => window.__ew.game.cave?.calling?.id === "tide-1", "Bram primes the first stone", 5000);
  await run.step(6);
  await run.mark("bram-first-stone");
  const passed = await run.state();
  assert.deepEqual(passed.cave.passed, ["bram"]);
  assert(await run.ev(() => {
    const { toasts, townToasts } = window.__ew.store.getState();
    return ![...toasts, ...townToasts.map(({ toast }) => toast)].some(({ caveKeeper }) => caveKeeper === "bram");
  }));
  assert.deepEqual((await watch(run)).events, [["cave-pass", "bram"]]);
  assert.equal(passed.course, course);
  assert(await run.ev(() => {
    const g = window.__ew.game, route = g.orderedSituations();
    return route.length >= 50 && !route.some((q) => q.id === "x06-bram");
  }));
  await steerTo(run, -0.3, -11.5);
  await steerTo(run, -2.6, -20.5);
  await steerTo(run, -6.45, -24.3);
  await look(run, -Math.PI / 2);
  const original = await firstRune(run);
  assert.equal((await watch(run)).toasts["Akmuo sušvito!"].length, 1);

  // Same isolated two-solve gate fixture as the donor. Walk against the collider without a route.
  await run.ev((ids) => window.__ew.store.getState().updateProgress((p) => { p.cave.lit = ids; }), TIDE.slice(0, 2));
  await at(run, -7.4, -43.2, Math.PI);
  await forward(run, () => run.step(50));
  const blocked = await run.state();
  assert(blocked.z > -48.5 && blocked.z < -44 && blocked.mask === 1 && blocked.path === 0 && blocked.card.lit === 2 && blocked.card.open === 1, JSON.stringify(blocked));
  assert.match(blocked.card.count, /2 iš 5/);
  await surface(run, run.page.locator(".cave-card"), ["Tide Hall", "Čia šviečia 2 iš 3 akmenų"]);
  await run.mark("two-stones-gate-held");

  await at(run, 2.05, -37.6, Math.PI + 0.25);
  const q = await openRune(run, "tide-3");
  const masksBefore = (await watch(run)).masks.length;
  await run.step(6);
  const blue = await inspectPortrait(run, [1.6, -39.4, 0.25]);
  await run.mark("third-blue");
  await solve(run, q, ["The oak holds up the sky.", "Ąžuolas laiko dangų."], { docked: true });
  const gold = await inspectPortrait(run, [1.6, -39.4, 0.25], blue.panel);
  assert(gold.points.every((point, i) => point.slice(0, 2).every((pixel, j) => Math.abs(pixel - blue.points[i][j]) < 1)));
  assert.equal((await run.state()).card.lit, 3);
  await run.mark("third-stone-dock");
  for (const [frames, name] of [[2, "gate-first-accent"], [4, "gate-second-accent"], [3, "gate-third-accent"]]) {
    await run.step(frames);
    await run.mark(name);
  }
  const opening = await gateFrame(run);
  assert(opening.visible && opening.open > 0.2 && opening.open < 0.6, JSON.stringify(opening));
  assert.deepEqual(opening.delays.slice(0, 3).map((delay) => Math.round(delay * 1000)), [0, 180, 360]);
  const replayIndex = (await calls(run)).length, beforeWalk = await run.state();
  if (run.phone) await run.press(run.page.locator(".stone-phrase-docked .glyph-play"));
  else await run.page.keyboard.press("r");
  await run.wait(() => window.__ew.voice() === "playing", "the final phrase starts replaying", 5000, undefined, 0);
  await forward(run, async () => {
    await run.step();
    await inspectWalkingGate(run);
    await run.mark("gate-first-steering-frame");
    await run.step(8);
    assert(distance(await run.state(), [beforeWalk.x, beforeWalk.z]) > 0.5);
    await inspectWalkingGate(run);
    await run.mark("gate-half-open-from-path");
    await run.step(12);
  }, { drag: true });
  const opened = await gateFrame(run);
  assert(opened.open === 1 && !opened.visible && opened.age >= 1.4, JSON.stringify(opened));
  assert.equal((await watch(run)).effects.filter(({ name }) => name === "tideGate").length, 1);
  await run.mark("gate-fully-open");
  const played = await run.until(async () => {
    const call = (await calls(run))[replayIndex];
    return call?.end && call;
  }, "the final phrase replays through the turn", { frames: 0, timeout: 6000 });
  assert.deepEqual([played.text, played.result, played.aborted], ["The oak holds up the sky.", true, false]);
  console.log(`gate-sequence ${run.width}x${run.height} ${JSON.stringify({ opening, opened })}`);
  await surface(run, run.page.locator(".town-toasts .toast").filter({ hasText: "Šviečia visi trys akmenys!" }),
    ["Šviečia visi trys akmenys!", "Kelias į Šaknų sodą atviras."], TOAST_WAIT);
  await run.wait(() => window.__ew.store.getState().hud.cave?.open === 2, "Tide opens Root Garden", 15_000);
  assert.deepEqual((await watch(run)).masks.slice(masksBefore), [3]);
  assert.equal((await watch(run)).toasts["Šviečia visi trys akmenys!"].length, 1);
  const third = await run.state();
  assert.deepEqual(third.cave.lit, TIDE);
  assert.equal(third.card.open, 2);
  assert(await run.ev(() => {
    const { game, store } = window.__ew, p = store.getState().progress;
    return !game.orderedSituations().some((sit) => p.sits[sit.id]?.completions);
  }));

  await run.wait(() => !window.__ew.game.cavePassageUntil, "the passage view hands back to walking", 3000);
  await steerTo(run, -9, -46.5);
  await steerTo(run, -13, -55);
  const garden = await run.state();
  assert(garden.z < -49 && garden.card.open === 2 && garden.card.n === 2);
  assert((await glyph(run)).solved && await run.page.locator(".stone-phrase-docked").isVisible());
  assert.equal(await run.page.locator(".stone-phrase-expand").innerText(), q.text);
  await run.mark("gate-crossed-with-phrase");

  const before = (await calls(run)).length;
  await run.press(run.page.locator(".glyph-play"));
  await run.wait(() => window.__ew.voice() === "playing", "real replay begins before expedition exit", 5000, undefined, 0);
  const departure = run.page.locator(".cave-exit");
  assert.equal(await departure.getAttribute("aria-label"), "Baigti");
  await run.press(departure);
  await run.wait(() => window.__ew.game.zoneId === "town" && window.__ew.store.getState().hud.fade === 0, "expedition returns to town", 15_000);
  const cut = await run.until(async () => (await calls(run))[before]?.end && (await calls(run))[before],
    "exit settles the interrupted playback", { timeout: 5000, frames: 0 });
  assert.deepEqual([cut.text, cut.aborted, cut.result], ["The oak holds up the sky.", true, false]);
  assert(cut.end - cut.at < 1200);
  assert.deepEqual((await watch(run)).hush, [true, false, true, false]);
  assert.equal(await run.ev(() => window.__ew.audio.hushed.has("cave-reader")), false);
  assert(distance(await run.state(), DOORS.cleft.out) < 4);
  await run.mark("tide-expedition-exit");
  await crossIn(run, "cleft");
  assert.deepEqual((await run.state()).cave.lit, TIDE);

  await at(run, -3, -30, Math.PI);
  await run.step(8);
  await run.ev(() => window.__ew.game.savePlace());
  const saved = await run.state();
  await run.enter(true);
  const restored = await run.state();
  assert(restored.zone === "gruta" && distance(restored, [saved.x, saved.z]) < 0.1);
  assert.deepEqual(restored.cave, saved.cave);
  assert.equal(restored.course, course);
  assert.equal(restored.visits, saved.visits);
  await toolbar(run, "Kuprinė");
  await run.press(run.page.getByRole("tab", { name: /^Išsaugotos kortelės/ }));
  const row = run.page.locator(".cd-row").filter({ has: run.page.getByText(TIDE_LINE[0], { exact: true }) });
  await surface(run, row, [TIDE_LINE[0]]);
  assert.equal(await row.count(), 1);
  assert.equal(await row.locator(".cd-en").getAttribute("lang"), "en");
  const detail = run.page.locator(".nb-reading");
  if (!(await detail.isVisible())) await run.press(row);
  await surface(run, detail.locator("[data-reading-title]"), [TIDE_LINE[0]]);
  await run.press(detail.getByRole("button", { name: "Rodyti reikšmę", exact: true }));
  await surface(run, detail.locator(".nb-meaning[lang=lt]"), [TIDE_LINE[1]]);
  assert.deepEqual((await stored(run)).filter((c) => cardKey(c.en) === cardKey(TIDE_LINE[0])), original);
  await run.mark("my-cards-reloaded");
}

async function missingMedia(run, listed) {
  await run.wait(() => !window.__ew.audio.initializing, "manifest request finishes", 15_000);
  assert.equal(await run.ev(() => window.__ew.audio.ready), listed);
  const q = await openRune(run, "tide-1");
  if (!listed) assert(q.shown && q.unavailable);
  else await run.wait(() => {
    const q = window.__ew.store.getState().hud.glyph;
    return q?.shown && q.unavailable;
  }, "listed clip fails and reveals the authored cue", 12_000, undefined, 0);
  assert.equal(run.requests.some((r) => r.key === tideKey), listed);
  assert(run.requests.some((r) => r.manifest === (listed ? "listed-missing" : "no-manifest")));
  assert.equal(await run.ev(() => typeof speechSynthesis), "undefined");
  await cue(run, run.page.locator(".glyph-text"), TIDE_LINE[0]);
  await surface(run, run.page.locator(".glyph-card"), ["Perskaityk žodžius ir pasirink jų reikšmę.", TIDE_LINE[1]]);
  if (listed) {
    const played = (await calls(run)).filter((c) => c.glyph === "tide-1");
    assert.equal(played.length, 1);
    assert.deepEqual([played[0].text, played[0].voice, played[0].result], [TIDE_LINE[0], "g_coach_m", false]);
  }
  await solve(run, q, TIDE_LINE);
  await surface(run, run.page.locator(".glyph-card"), ["Čia gali dar kartą perskaityti frazę.", TIDE_LINE[1]]);
  const attempts = (await calls(run)).length;
  await run.press(run.page.locator(".glyph-play"));
  assert.equal((await calls(run)).length, attempts);
  await wall(4300);
  await run.step(86);
  assert(await run.page.locator(".glyph-card.solved").isVisible());
  await run.mark("text-only-solved");
  await closeRune(run);
  assert.deepEqual((await watch(run)).hush, [true, false]);
}

if (process.env.B22_OUT) process.env.B22_EVERY ??= "90";
await suite("mh-cave", async (run) => {
  for (const device of DEVICES) await run(device, "first-visit", {
    normalMotion: true, realMedia: true, save: { settings: { sounds: 0.75, quality: device[0] > 900 ? "high" : "low" } },
  }, main);
  for (const device of DEVICES) {
    await run(device, "deadline-replay", {
      capture: false, save: { cave: { passed: ["bram"], lit: [], seen: true },
        place: { zone: "gruta", x: -9.6, z: -24.1, rot: 2.6 } },
    }, async (view) => {
      const q = await openRune(view, "tide-1");
      await view.wait(() => window.__ew.voice() === "idle", "initial 1.2 s clue finishes", 6000, undefined, 0);
      const card = view.page.locator(".glyph-card");
      await replayNearDeadline(view, q, card, card.locator(".glyph-text"));
      assert.equal((await tideCredit(view)).count, 1);
      console.log(`deadline ${view.width}x${view.height} ${JSON.stringify((await watch(view)).input.filter(({ code, target }) => code === "KeyR" || target?.includes("glyph-play")))}`);
    });
    for (const media of ["no-manifest", "listed-missing"]) {
      await run(device, media, {
        media, save: { cave: { passed: ["bram"], lit: [], seen: true }, place: { zone: "gruta", x: -6.4, z: -24.5, rot: -Math.PI / 2 } },
      }, (view) => missingMedia(view, media === "listed-missing"));
    }
  }
});
