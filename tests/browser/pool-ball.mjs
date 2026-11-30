// The PC hotel pool, with actual keyboard and touchscreen movement and action events.
// WORLD_SHOTS (or B22_OUT) saves the sequence, timestamped inputs and contact keyframes at 60 fps.
import assert from "node:assert/strict";
import { capturePoolAudio, launchPoolBrowser, poolPage, poolViewports } from "./pool-browser.mjs";
import { assertSavedSentence, cardsFor, checkManualSave, fixtureSentence } from "./fixtures/phrase-saves.mjs";

const sizes = process.env.WORLD_SIZES?.split(",").map((size) => size.split("x").map(Number))
  ?? [...poolViewports, [844, 390]];
const reduced = process.env.WORLD_REDUCED_MOTION === "1";
const browser = await launchPoolBrowser();
try {
  for (const viewport of sizes) {
    const sideways = viewport[0] === 844 && viewport[1] === 390;
    const shortPortrait = viewport[0] === 390 && viewport[1] === 664;
    const slowVoice = shortPortrait;
    const { page, context, phone, label, errors, open, shot, timeline, audio } =
      await poolPage(browser, viewport, { completed: true, sound: true, slowVoice, reducedMotion: reduced ? "reduce" : "no-preference" });
    await page.addInitScript(() => {
      let seed = 20261128;
      Math.random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32);
      let now = 1000;
      let id = 0;
      const frames = new Map();
      performance.now = () => now;
      window.requestAnimationFrame = (fn) => { frames.set(++id, fn); return id; };
      window.cancelAnimationFrame = (key) => { frames.delete(key); };
      window.__step = (n, ms) => {
        let peak = 0;
        for (let frame = 0; frame < n; frame++) {
          now += ms;
          const batch = [...frames.values()];
          frames.clear();
          for (const fn of batch) fn(now);
          peak = Math.max(peak, window.__ew?.game?.drawStats().calls ?? 0);
        }
        return peak;
      };
    });
    const coldStart = Date.now();
    await open();
    await page.waitForFunction(() => window.__ew?.game?.zoneId === "town", null, { polling: 50 });
    const townReadyMs = Date.now() - coldStart;
    await page.evaluate(() => {
      const { audio } = window.__ew;
      const palm = audio.poolPalm.bind(audio);
      const poolCall = audio.playPoolCall.bind(audio);
      const play = audio.play.bind(audio);
      window.__poolPalm = [];
      window.__poolVoice = [];
      window.__poolRecorded = [];
      window.__poolSpeech = [];
      window.__poolNames = [];
      let previousCue;
      const cueObserver = new MutationObserver(() => {
        const key = document.querySelector(".pool-cue")?.dataset.line;
        if (key === previousCue) return;
        previousCue = key;
        if (/^pl_(vale|diego|santi)$/.test(key)) window.__poolNames.push({ key, wall: Date.now() });
      });
      cueObserver.observe(document.body, { childList: true, subtree: true, attributeFilter: ["data-line"] });
      const track = (log, event, playback) => {
        log.push(event);
        void playback.then((completed) => {
          event.completed = completed;
          event.endedWall = Date.now();
        });
        return playback;
      };
      audio.poolPalm = (intensity, ...options) => {
        window.__poolPalm.push({ t: performance.now(), wall: Date.now(), intensity });
        palm(intensity, ...options);
      };
      audio.playPoolCall = (name, slow, visual) => {
        const wall = Date.now();
        const played = poolCall(name, slow, visual);
        return track(window.__poolVoice, { name, slow, wall, started: audio.getState() === "playing", t: performance.now() }, played);
      };
      audio.play = (voice, speed, text, options) => {
        if (options?.recordingOnly) window.__poolRecorded.push(text);
        const event = { name: text, slow: options?.slow, wall: Date.now(), t: performance.now() };
        return track(window.__poolSpeech, event, play(voice, speed, text, options));
      };
    });
    const learner = process.env.WORLD_LEARNER || "en";
    assert.equal(await page.locator("html").getAttribute("lang"), learner);
    const state = () => page.evaluate(() => window.__ew.game.pool.debug());
    let peakCalls = 0;
    let checkFlightFrame;
    const step = async (n = 1, ms = 50) => {
      const batch = checkFlightFrame ? 1 : n;
      for (let frame = 0; frame < n; frame += batch) {
        peakCalls = Math.max(peakCalls, await page.evaluate(([frames, duration]) => window.__step(frames, duration),
          [batch, checkFlightFrame ? 1000 / 60 : ms]));
        await checkFlightFrame?.();
      }
    };
    const waitFor = async (predicate, description, batch = 5, limit = 180, ms = 50) => {
      for (let i = 0; i < limit; i++) {
        const s = await state();
        if (predicate(s)) return s;
        await step(batch, ms);
      }
      assert.fail(`${label}: ${description}: ${JSON.stringify({ state: await state(), errors })}`);
    };
    const events = [];
    const mark = async (action) => {
      events.push({ action, ...await page.evaluate(() => ({ t: performance.now(), wall: Date.now(), pool: window.__ew.game.pool.debug() })) });
    };
    const exitName = learner === "lt" ? "Baigti" : "Exit";
    const click = (locator) => phone ? locator.tap() : locator.click();
    const action = async () => {
      await mark("hit press");
      if (phone) await page.locator(".pool-hit").tap(); else await page.keyboard.press("Space");
    };
    const cdp = phone ? await context.newCDPSession(page) : null;
    const moveToRing = async (direction) => {
      const before = (await state()).directions;
      const directions = { left: ["a", -1, 0], right: ["ArrowRight", 1, 0], forward: ["w", 0, -1], back: ["ArrowDown", 0, 1] };
      const [key, dx, dy] = directions[direction];
      await mark(`move ${direction}`);
      if (cdp) {
        const joy = await page.locator(".pool-stick .joy").boundingBox();
        assert(joy, `${label}: phone keeps the existing joystick in the pool`);
        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [
          { x: joy.x + joy.width / 2 + 56 * dx, y: joy.y + joy.height / 2 + 56 * dy },
        ] });
      } else await page.keyboard.down(key);
      try {
        await waitFor((s) => s.inRange && s.directions > before, "wade in the called direction", 1, 54, 1000 / 60);
      } finally {
        if (cdp) await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
        else await page.keyboard.up(key);
        await mark("release movement");
      }
    };

    assert(await page.evaluate(() => window.__ew.game.poolTeleport()));
    await step(4);
    assert(await page.evaluate(() => window.__ew.game.player.backpackVisible));
    const world = () => page.evaluate(() => {
      const { game, store } = window.__ew;
      const ball = game.scene.getObjectByName("hotel-pool-ball");
      return { view: game.rig.mode, p: game.player.root.position.toArray(), backpack: game.player.backpackVisible,
        prompt: store.getState().hud.prompt?.kind, ball: ball.visible && ball.position.toArray() };
    });
    const idle = await world();
    const audioStartedAt = (process.env.WORLD_SHOTS || process.env.B22_OUT) && await page.evaluate(capturePoolAudio);
    await page.keyboard.down("w");
    try {
      for (let f = 0; f < 100 && (await world()).prompt !== "pool"; f++) await step(2);
    } finally { await page.keyboard.up("w"); }
    await step(6);
    const fed = await world();
    assert.equal(fed.view, "follow");
    assert.equal(fed.prompt, "pool");
    assert.equal(fed.backpack, false);
    assert(Array.isArray(fed.ball));
    assert.notDeepEqual(fed.ball, idle.ball);
    await shot("idle");

    const start = async () => {
      assert(await page.evaluate(() => window.__ew.game.modes.start("pool")));
      await page.waitForFunction(() => window.__ew.game.pool.debug().phase === "opening"
        && window.__ew.store.getState().hud.fade === 0, null, { polling: 50 });
      await step(2);
    };
    await start();
    const exit = page.getByRole("button", { name: exitName, exact: true });
    const bounds = await exit.boundingBox();
    assert(bounds && bounds.width >= 44 && bounds.height >= 44);
    assert(bounds.y >= 10 && Math.abs(viewport[0] - bounds.x - bounds.width - 10) <= 2);
    const rules = page.locator('[data-line="pl_rules"]');
    const ruleBounds = await rules.boundingBox(), menu = await page.locator(".ride-menu").boundingBox();
    assert(ruleBounds && menu && menu.x - (ruleBounds.x + ruleBounds.width) >= 3, `${label}: Vale's speech clears the menu`);
    await shot("rules");
    await mark("exit during rules");
    await click(exit);
    const deck = await world();
    assert.equal((await state()).phase, null);
    assert.equal(deck.view, "follow");
    assert.equal(deck.backpack, true);
    assert(Math.hypot(deck.p[0] + 104.8, deck.p[2] + 26) < 0.01);
    const directionFixture = sideways ? "forward" : !phone ? "left" : shortPortrait ? "back" : "right";
    await page.evaluate(({ roll, sideways }) => {
      // Cover all four calls across the recording viewports, including a sideways release from Diego.
      const pool = window.__ew.game.pool;
      if (sideways) {
        const serve = pool.serve;
        pool.serve = function (round) {
          pool.serve = serve;
          round.flight.from = "diego";
          serve.call(this, round);
        };
      }
      const original = pool.call;
      pool.call = function (flight, delay) {
        pool.call = original;
        const random = Math.random;
        try {
          Math.random = () => roll;
          original.call(this, flight, delay);
        } finally { Math.random = random; }
      };
    }, { sideways, roll: { left: 0.1, right: 0.35, forward: 0.6, back: 0.85 }[directionFixture] });
    await start();

    const opener = await waitFor((s) => s.phase === "play", "normal opener", 1);
    assert.deepEqual([opener.receiver, opener.height, opener.seconds], ["learner", "normal", 2.55]);
    assert.equal(opener.phaseTime, 0, "the opener is sampled from release");
    if (sideways) assert.equal(await page.evaluate(() => window.__ew.game.pool.round.flight.from), "diego");
    assert(Math.abs(opener.opensAt - (2.55 - (phone ? 0.75 : 0.6))) < 1e-8);
    let dock, minimumHudGap = Infinity, flightFrames = 0, clearedInstructionFrames = 0;
    if (sideways || shortPortrait) {
      checkFlightFrame = async () => {
        const frame = await page.evaluate((sideways) => {
          const { game } = window.__ew;
          const { hits, directions, contactTime, phaseTime } = game.pool.debug();
          const instruction = document.querySelector('.pool-instruction[data-help="first-pass"]');
          const data = { hits, directions, contactTime, phaseTime, helpVisible: !!instruction?.getClientRects().length };
          if (!sideways) return data;
          const overlay = document.querySelector(".pool-overlay").getBoundingClientRect();
          const point = game.rig.cam.position.clone();
          const radius = game.pool.projectBall(point) * overlay.height / 2;
          const x = overlay.x + (1 + point.x) * overlay.width / 2, y = overlay.y + (1 - point.y) * overlay.height / 2;
          let gap = Infinity, panel;
          for (const el of document.querySelectorAll(".pool-cue, .pool-aside, .pool-counter, .pool-counter .kit-feedback, .pool-call, .pool-help, .pool-ready, .game-exit, .mode-hud .toolbar button, .pool-stick .joy, .pool-hit")) {
            if (!el.getClientRects().length || getComputedStyle(el).visibility === "hidden") continue;
            const rect = el.getBoundingClientRect();
            const dx = Math.max(rect.left - x, x - rect.right, 0), dy = Math.max(rect.top - y, y - rect.bottom, 0);
            const distance = Math.hypot(dx, dy) - radius - (el.matches(".pool-call") ? 9 : 0);
            if (distance < gap) { gap = distance; panel = el.className; }
          }
          const card = document.querySelector('[data-line="pl_tuya"]')?.getBoundingClientRect();
          return { ...data, radius, gap, panel, dock: card && [card.x, card.y] };
        }, sideways);
        flightFrames++;
        if (sideways) {
          const { radius, gap, panel, phaseTime, contactTime } = frame;
          assert(radius > 0 && gap >= 8, `${label}: ball clearance from ${panel} is ${gap}px at flight ${phaseTime}s / contact ${contactTime}s`);
          minimumHudGap = Math.min(minimumHudGap, gap);
          if (!frame.hits) {
            assert(frame.dock && frame.dock[0] < viewport[0] / 3 && frame.dock[1] < viewport[1] / 3,
              `${label}: the receiver card is docked on the upper left`);
            dock ??= frame.dock;
            assert.deepEqual(frame.dock, dock, `${label}: the receiver card stays in place until contact`);
          }
        } else if (frame.directions > 0) {
          assert(!frame.helpVisible, `${label}: first-pass instructions clear the learner from direction credit through contact`);
          clearedInstructionFrames++;
        } else {
          assert(frame.helpVisible, `${label}: first-pass instructions are visible before direction credit`);
        }
        if (frame.hits > 0) checkFlightFrame = undefined;
      };
      await checkFlightFrame();
    }
    const readRing = () => page.evaluate(() => {
      const { game } = window.__ew;
      const { visible, material: { uniforms } } = game.scene.getObjectByName("hotel-pool-rings");
      return { visible, ready: uniforms.ready.value, spread: uniforms.spread.value, credit: uniforms.credit.value };
    });
    const heard = await waitFor((s) => s.directionCalls === 1, "direction early in the flight", 1);
    assert(heard.bufferOpensAt - heard.directionOnset >= 0.9);
    assert.equal(heard.direction, directionFixture);
    const bubble = page.locator(`.pool-call[data-call="${heard.direction}"]`);
    assert(await bubble.isVisible());
    assert.match(await bubble.locator("strong").textContent(), /^¡(A la izquierda|A la derecha|Adelante|Atrás)!$/);
    assert.equal(await bubble.locator("small").getAttribute("lang"), learner);
    const cue = page.locator('.pool-cue[data-line="pl_tuya"]');
    assert.match(await cue.textContent(), /Yours!|Tavo!/);
    const sit = "x09-alberca";
    const saved = () => page.evaluate(async () => {
      const { usePool } = await import("/src/game/pool/store.ts");
      const { game, store } = window.__ew;
      const { play, pool } = store.getState().progress;
      return { round: game.pool.debug(), result: usePool.getState().result, kept: [...game.pool.kept.keys()], play, pool };
    });
    const kept = await checkManualSave(page, cue.locator("[data-phrase-save]"), phone, "¡Tuya!", sit, saved, "Space");
    assertSavedSentence(kept, await fixtureSentence(page, sit, "pl_tuya"), sit);
    if (!phone) await page.evaluate(() => document.activeElement.blur());
    const before = await readRing();
    assert(before.visible && !before.ready);
    const assertClearBubble = async () => {
      const overlap = await bubble.evaluate((el) => {
        const { game } = window.__ew;
        const point = game.rig.cam.position.clone();
        const radius = game.pool.projectBall(point) * innerHeight / 2 + 4;
        const x = (point.x + 1) * innerWidth / 2, y = (1 - point.y) * innerHeight / 2;
        const box = el.getBoundingClientRect();
        const clear = (left, top, right, bottom) => box.right <= left || box.left >= right || box.bottom <= top || box.top >= bottom;
        const cue = document.querySelector(".pool-cue").getBoundingClientRect();
        return { card: clear(cue.left, cue.top, cue.right, cue.bottom), ball: clear(x - radius, y - radius, x + radius, y + radius), side: el.dataset.side };
      });
      assert(overlap.card && overlap.ball, `${label}: the bubble leaves the real cue card and padded ball clear: ${JSON.stringify(overlap)}`);
      return overlap;
    };
    const placement = await assertClearBubble();
    if (sideways) {
      assert(["left", "right"].includes(placement.side), `${label}: Diego's call belongs beside his head`);
    }
    const directionWords = await bubble.locator("strong").textContent();
    await shot("direction");
    await moveToRing(heard.direction);
    assert.equal((await state()).directions, 1);
    assert((await readRing()).credit > 0);
    assert.equal((await readRing()).ready, 0);
    await shot("direction-credit");
    const catchCall = page.locator('.pool-call[data-call="catch"]');
    const heardCatch = await waitFor((s) => s.phaseTime >= s.bufferOpensAt, "first frame of the catch call", 1, 100, 1000 / 60);
    assert(heardCatch.phaseTime - heardCatch.bufferOpensAt <= 1 / 60 + 1e-8);
    assert(heardCatch.inRange && !heardCatch.canHit);
    await catchCall.waitFor({ timeout: 5000 });
    const { voices, recorded } = await page.evaluate(() => ({ voices: window.__poolVoice, recorded: window.__poolRecorded }));
    const expectedVoice = "poolCall" + heard.direction[0].toUpperCase() + heard.direction.slice(1);
    for (const [voice, words] of [[expectedVoice, directionWords], ["poolCallCatch", "¡Atrápala!"]]) {
      const synthesized = voices.find((event) => event.name === voice);
      assert(synthesized?.started || recorded.includes(words), `${label}: ${voice} is sent to the voice channel`);
    }
    const later = await readRing();
    assert(reduced ? later.spread === before.spread : later.spread < before.spread);
    assert.equal(later.credit, 0);
    assert.equal(later.ready, 0);
    assert.equal(await page.locator('.pool-instruction[data-help="first-pass"]').isVisible(), !shortPortrait);

    const framing = await page.evaluate(() => window.__ew.game.poolFraming());
    assert.deepEqual(framing.subjects.map(({ id }) => id).sort(), ["ball", "diego", "learner", "santi", "vale"]);
    for (const { id, point: [x, y, z], blockers } of framing.subjects) {
      assert(Math.abs(x) < 0.97 && Math.abs(y) < 0.9 && Math.abs(z) < 1, `${label}: ${id} in frame at ${[x, y, z]}`);
      assert.deepEqual(blockers, [], `${label}: clear sightline to ${id}`);
    }
    assert.deepEqual(framing.foreground, []);
    await shot("contact-00-buffer");
    await action();
    for (let f = 1; f <= 15; f++) {
      await step(1, 1000 / 60);
      await shot(`contact-${String(f).padStart(2, "0")}`);
    }
    assert.equal((await state()).hits, 1);
    const learnerPalms = await page.evaluate(() => window.__poolPalm.filter((event) => event.intensity === 1));
    assert.equal(learnerPalms.length, 1);
    if (sideways || shortPortrait) assert(flightFrames >= 100, `${label}: the opener was sampled at 60 fps through contact`);
    if (shortPortrait) assert(clearedInstructionFrames > 0);
    if (!phone) {
      const ballPixels = await page.evaluate(() => {
        const { game } = window.__ew;
        const { cam } = game.rig;
        const center = game.scene.getObjectByName("hotel-pool-ball").position.clone();
        const edge = center.clone().setFromMatrixColumn(cam.matrixWorld, 0).multiplyScalar(0.25).add(center);
        return Math.abs(edge.project(cam).x - center.project(cam).x) * innerWidth;
      });
      assert(ballPixels >= 18, `learner contact ball is ${ballPixels}px wide`);
    }
    assert.equal(await page.locator(".pool-instruction").count(), 0);
    assert(await page.locator('.pool-counter [data-feedback="right"]').isVisible());
    assert.equal((await world()).backpack, false);
    const completedCall = async (sample, text) => {
      const handle = await page.waitForFunction(([sample, text]) =>
        [...window.__poolVoice, ...window.__poolSpeech].find((event) =>
          event.completed && (event.name === sample || event.name === text)),
      [sample, text], { polling: 50, timeout: 5000 });
      try { return await handle.jsonValue(); }
      finally { await handle.dispose(); }
    };
    // Web Audio runs at wall-clock speed even while the fixture advances the rally a frame at a time.
    const catchVoice = await completedCall("poolCallCatch", "¡Atrápala!");
    await step(1, 1000 / 60);
    const goodVoice = await completedCall("poolCallGood", "¡Bien!");
    assert.equal(catchVoice.slow, slowVoice);
    assert.equal(goodVoice.slow, slowVoice);
    assert(goodVoice.wall >= catchVoice.endedWall, `${label}: Vale finishes before Diego begins`);
    const contactDelay = learnerPalms[0].t - catchVoice.t;
    assert(contactDelay > 0 && contactDelay <= 200, `${label}: the palm sound plays on the buffered contact`);
    assert(learnerPalms[0].wall <= goodVoice.wall, `${label}: contact feedback is immediate`);
    const named = await waitFor((s) => s.receiver !== "learner" && s.phaseTime >= 0.65, "named teammate call", 1);
    assert(await page.locator(`[data-line="pl_${named.receiver}"]`).isVisible());
    const teammateNames = await page.evaluate(() => window.__poolNames);
    assert.deepEqual(teammateNames.map(({ key }) => key), [`pl_${named.receiver}`]);
    assert(teammateNames[0].wall >= goodVoice.endedWall, `${label}: Diego finishes before the teammate is named`);
    await shot("teammate");
    // Make the next learner pass reproducible. The extra-short-phone fixture covers the fast window
    // only after the guaranteed normal opener has been checked and returned.
    const fast = viewport[1] === 664;
    await page.evaluate((fast) => { window.__ew.game.pool.round.random = () => fast ? 0.1 : 0.5; }, fast);
    const next = await waitFor((s) => s.streak === 2 && s.receiver === "learner" && s.canHit, "next timing window", 1);
    assert.equal(next.height, fast ? "fast" : "normal");
    assert(Math.abs(next.seconds - next.opensAt - (fast ? 0.5 : phone ? 0.75 : 0.6)) < 1e-8);
    assert.equal(next.inRange, false);
    assert(next.bufferOpensAt - next.directionOnset >= 0.9);
    assert.equal((await readRing()).ready, 0);
    assert.equal(await catchCall.count(), 0);
    if (phone) assert.equal(await page.locator(".pool-hit").getAttribute("data-can-hit"), "false");
    await action();
    await page.locator('.pool-call[data-call="no"]').waitFor({ timeout: 5000 });
    await waitFor((s) => s.flightPhase === "fall", "out-of-position swing misses", 1, 40);
    await waitFor((s) => s.drops === 1, "splash", 1);
    assert.equal((await state()).streak, 0);
    assert.equal((await state()).hits, 1);
    assert(await page.locator('[data-line="pl_cayo"]').isVisible());
    if (!reduced) assert(await page.evaluate(() => window.__ew.game.splashes.drops.visible));
    await shot("splash");

    const third = await waitFor((s) => s.drops === 1 && s.directionCalls === 3, "the next serve announces a direction", 1);
    await moveToRing(third.direction);
    await waitFor((s) => s.inRange && s.canHit, "the player reaches the next open window", 1);
    assert.equal((await readRing()).ready, 1);
    if (phone) assert.equal(await page.locator(".pool-hit").getAttribute("data-can-hit"), "true");
    else assert(await page.locator(".pool-ready").isVisible());
    await shot("ready");
    await waitFor((s) => s.phase === "result", "score after three drops", 10);
    const card = page.getByRole("dialog");
    assert.match(await card.textContent(), /Your hits\s*1|Tavo smūgiai\s*1/);
    assert.match(await card.textContent(), /Best run\s*2|Geriausia serija\s*2/);
    assert.match(await card.textContent(), /(?:Directions|Nurodymai)\s*2\/4/);
    assert(await card.locator(".game-exit-header").getByRole("button", { name: exitName, exact: true }).isVisible());
    assert.equal((await state()).drops, 3);
    const review = card.locator(".phrase-review-row");
    const ruleText = "Hay que tener la pelota en el aire.";
    await review.getByRole("combobox").selectOption({ label: ruleText });
    const savedRule = await checkManualSave(page, review.locator("[data-phrase-save]"), phone, ruleText, sit, saved);
    assertSavedSentence(savedRule, await fixtureSentence(page, sit, "pl_rules"), sit);
    await review.getByRole("combobox").selectOption({ label: kept.en });
    assert.equal(await review.locator(`small[lang="${learner}"]`).textContent(), kept.lt);
    assert.deepEqual(await cardsFor(page, kept.en), [kept]);
    const record = await page.evaluate(() => window.__ew.store.getState().progress.pool);
    assert.deepEqual(record, { best: 2, rounds: 1, rulesHeard: true });
    await shot("score");
    await mark("result exit");
    await click(card.locator(".game-exit-header").getByRole("button", { name: exitName, exact: true }));
    assert.equal((await state()).phase, null);
    await start();
    await waitFor((s) => s.phase === "play" && s.phaseTime > 0.5, "fresh rally mid-flight", 3);
    await shot("fresh-rally");
    await mark("Escape mid-flight");
    await page.keyboard.press("Escape");
    assert.equal((await state()).phase, null);
    assert((await world()).backpack);
    assert.deepEqual(errors, []);
    await timeline({ townReadyMs, audioStartedAt, peakCalls, events, learnerPalms, flightFrames, minimumHudGap: sideways ? minimumHudGap : undefined,
      catchVoice, goodVoice, teammateNames, voices: await page.evaluate(() => window.__poolVoice) });
    await audio();
    console.log(`${label}: directed movement, buffer, palm, teammate, miss, score, and exits. Peak draws: ${peakCalls}.`);
    if (sideways) console.log(`${label}: ${flightFrames} flight frames checked, minimum HUD clearance ${minimumHudGap.toFixed(1)} CSS px.`);
    if (shortPortrait) console.log(`${label}: instruction clear on ${clearedInstructionFrames} frames from direction credit through contact.`);
    await context.close();
  }
} finally {
  await browser.close();
}
