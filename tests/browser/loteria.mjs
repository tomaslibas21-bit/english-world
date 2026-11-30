// Run against the Spanish Vite dev server. WORLD_LEARNER=lt selects the Lithuanian UI assertions.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { activatePhraseControl, assertSavedSentence, cardCentre, cardsFor, checkCardList, checkManualSave, fixtureSentence, readCardFile } from "./fixtures/phrase-saves.mjs";

const { chromium } = await import(process.env.WORLD_PLAYWRIGHT_MODULE || "playwright");
const base = process.env.WORLD_TEST_URL || "http://127.0.0.1:8311";
const storage = process.env.WORLD_STORAGE || "puerto-colibri";
const lt = process.env.WORLD_LEARNER === "lt";
const shots = process.env.SHOTS_DIR || process.env.WORLD_SHOTS || "/tmp";
const sizes = process.env.WORLD_SIZES ? process.env.WORLD_SIZES.split(",").map((s) => s.split("x").map(Number)) : [
  [1280, 800],
  ...(process.env.WORLD_PHONE_HEIGHT ? [[390, Number(process.env.WORLD_PHONE_HEIGHT)]] : [[390, 844], [390, 664]]),
];
const sit = "x10-loteria";
const progress = {
  version: 1,
  profile: {
    name: "Ana", surname: "Tester", gender: "f", lookId: "f1",
    look: { skin: "#f2d3bd", hair: { style: "short", color: "#5a3a25" }, top: "#2a9d6f", bottom: "#264653" },
  },
  settings: { v: 6, play: "town", quality: "low", scenes: false, volume: 0, sounds: 0, cameraFollow: true },
  sits: {}, phrases: {}, seenIntro: {}, started: 1, place: { zone: "town", x: 21.28, z: -24.38, rot: 2.41 },
  coach: { done: true, run: true, view: true },
};

function installControls([prefix, save]) {
  localStorage.setItem(`${prefix}-progress-v1`, save);
  localStorage.setItem(`${prefix}-variety`, "default");
  sessionStorage.setItem("ew-play-now", "1");
  let live;
  window.SpeechRecognition = class {
    start() { live = this; setTimeout(() => this.onstart?.(), 0); }
    abort() { if (live === this) live = undefined; setTimeout(() => this.onend?.(), 0); }
    stop() { this.abort(); }
  };
  window.webkitSpeechRecognition = undefined;
  window.__loteriaSay = (text) => {
    if (!live?.onresult) return false;
    live.onspeechstart?.();
    live.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: text }], { isFinal: true })] });
    live.onspeechend?.();
    return true;
  };
  speechSynthesis.speak = (utterance) => setTimeout(() => utterance.onend?.(), 0);

  let now = 1000;
  const frames = [];
  const nativeNow = performance.now.bind(performance);
  const nativeFrame = requestAnimationFrame.bind(window);
  performance.now = () => now;
  requestAnimationFrame = (callback) => { frames.push(callback); return frames.length; };
  cancelAnimationFrame = () => {};
  window.__step = (count) => {
    for (let i = 0; i < count; i++) {
      now += 50;
      for (const frame of frames.splice(0)) frame(now);
    }
  };
  // Use normal browser frames for the handoff. The rest of the test keeps its deterministic clock.
  window.__loteriaMeasureEntry = () => {
    const realStart = nativeNow(), fakeStart = now;
    let darkSince, darkestMs = 0, peak = 0;
    const sample = () => {
      const time = nativeNow();
      now = fakeStart + time - realStart;
      for (const frame of frames.splice(0)) frame(now);
      const fade = document.querySelector(".fade");
      const opacity = fade ? Number(getComputedStyle(fade).opacity) : 0;
      peak = Math.max(peak, opacity);
      if (opacity >= 0.99) darkSince ??= time;
      if (darkSince !== undefined) {
        darkestMs = Math.max(darkestMs, time - darkSince);
        if (opacity < 0.99) darkSince = undefined;
      }
      if (peak > 0 && opacity === 0 && document.querySelector(".loteria-play")) {
        window.__loteriaEntry = { darkestMs, peak };
      } else if (time - realStart < 10000) nativeFrame(sample);
      else window.__loteriaEntry = { timeout: true, darkestMs, peak };
    };
    nativeFrame(sample);
  };
}

const browser = await chromium.launch({
  channel: process.env.WORLD_BROWSER_CHANNEL || "chromium",
  headless: true,
  args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"],
});
try {
  for (const [width, height] of sizes) {
    const phone = width === 390 || height === 390;
    const label = `${width}x${height}`;
    const dir = join(shots, label);
    await mkdir(dir, { recursive: true });
    const context = await browser.newContext({
      viewport: { width, height }, deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: phone,
    });
    try {
      // the lines are voiced now (23 Nov 2026); this test follows them through the device voice it fakes, so the
      // clip list is served empty and every line takes that path (the clips themselves: tests/browser/media.mjs)
      await context.route(/audio-(?:v2|es)\/manifest\.json(?:\?|$)/, (route) => route.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
      await context.route(/\.mp3(?:\?|$)/, (route) => route.fulfill({ status: 204, body: "" }));
      await context.addInitScript(installControls, [storage, JSON.stringify(progress)]);
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(base, { waitUntil: "domcontentloaded" });

      let frame = 0;
      const step = async (n = 1) => {
        await page.evaluate((count) => window.__step(count), n);
        frame += n;
      };
      const state = () => page.evaluate(() => window.__ew?.loteria?.state());
      const roundState = async () => {
        const { deal, ...round } = await state();
        return round;
      };
      const wait = async (predicate, description, frames = 1, attempts = 700) => {
        for (let i = 0; i < attempts; i++) {
          if (await predicate()) return;
          await step(frames);
        }
        const chat = await page.evaluate(() => {
          const { game, store, audio } = window.__ew ?? {};
          const conv = store?.getState().conv;
          return conv && { active: conv.active, sit: conv.sitId, phase: conv.phase, step: conv.stepId,
            line: conv.lineKey, introOpen: conv.introOpen, nearest: game.nearest?.id, audio: audio?.getState() };
        });
        assert.fail(`${label}: ${description}: mode=${JSON.stringify(await state())} chat=${JSON.stringify(chat)}. ${errors.join(", ")}`);
      };
      const shot = async (name) => {
        await page.screenshot({ path: join(dir, `loteria-${name}.png`) });
        if (name.startsWith("phrase-")) await page.screenshot({
          path: join(dir, `PC-${lt ? "lt" : "en"}-${width}x${height}-loteria-${name}-F${frame}.png`),
        });
      };
      const shown = (selector) => page.locator(selector).first().isVisible();
      const cell = (id) => page.locator(`.loteria-cell[data-card="${id}"]`);
      const press = (target) => phone ? target.tap() : target.click();
      const stack = page.getByRole("button", { name: lt ? "Kita korta" : "Next card", exact: true });
      const practice = page.getByRole("button", { name: lt ? "Perskaityk savo kortas" : "Read out your cards", exact: true });
      const winningTiles = page.locator('.loteria-cell[data-winning="true"]');
      const shout = page.locator(".loteria-shout");
      const corners = [0, 3, 12, 15];
      const noPattern = async () => {
        assert.equal(await winningTiles.count(), 0);
        assert.equal(await shout.getAttribute("data-ready"), "false");
      };
      const showPattern = async (indices) => {
        const s = await state();
        assert.equal(await shout.getAttribute("data-ready"), "true");
        assert.deepEqual(await winningTiles.evaluateAll((tiles) => tiles.map((tile) => tile.dataset.card)), indices.map((i) => s.board[i]));
        const inset = (shadow) => shadow.includes("rgb(244, 194, 112) 0px 0px 0px 3px inset")
          && shadow.includes("rgb(82, 51, 32) 0px 0px 0px 4px inset");
        const edge = page.locator(".loteria-winning-edge");
        assert.equal(await edge.count(), 1);
        await shot(`winning-bean-${s.kind}`);
        await step(6); // Advance the recorder across the fourth bean and the edge trace.
        await edge.evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished)));
        const outline = await edge.evaluate((el) => {
          const paths = el.querySelectorAll("path");
          return { opacity: Number(getComputedStyle(el).opacity), shape: paths[1].getAttribute("d"),
            contrast: [...paths].map((p) => getComputedStyle(p).stroke) };
        });
        assert.equal(outline.opacity, 1);
        assert.deepEqual(outline.contrast, ["rgb(77, 36, 31)", "rgb(255, 240, 149)"]);
        assert.equal((outline.shape.match(/M/g) ?? []).length, s.kind === "esquinas" ? 4 : 1);
        if (indices.length === 16) assert.equal(await page.locator(".loteria-board").getAttribute("data-perimeter"), "true");
        await step(6); // The recorder sees the completed edge before the shout.
        assert(inset(await shout.evaluate((button) => getComputedStyle(button).boxShadow)));
      };
      const coverPattern = async (indices) => {
        // Put these cards first in the fixture deck so the real calls, taps and shout need only as many turns as the pattern.
        await page.evaluate((pattern) => {
          const { round } = window.__ew.game.modes.get("loteria").run;
          const first = pattern.map((index) => round.board[index]);
          round.deck = [...first, ...round.deck.filter((card) => !first.includes(card))];
        }, indices);
        const { board } = await state();
        for (const index of indices) {
          const id = board[index];
          await wait(async () => {
            const s = await state();
            return s?.phase === "waiting" && s.calls.includes(id);
          }, `${id} is called`, 2);
          await noPattern();
          await press(cell(id));
        }
        await showPattern(indices);
      };
      const daylight = () => page.evaluate(() => {
        const { sky, sun, hemi, scene } = window.__ew.game;
        return {
          sky: ["top", "mid", "bottom"].map((name) => sky.material.uniforms?.[name]?.value.getHex()),
          sun: sun.intensity, hemi: hemi.intensity, fog: scene.fog?.color.getHex(),
        };
      });

      async function fits(score = false) {
        await step(2);
        const problems = await page.evaluate(({ score, width, height }) => {
          const errors = [];
          const rect = (selector) => document.querySelector(selector)?.getBoundingClientRect();
          const panel = rect(score ? ".mode-score-card" : ".loteria-board-panel");
          const scene = rect(score ? ".loteria-score-scene" : ".loteria-scene");
          const draw = rect(".loteria-draw");
          const exit = rect(".loteria-play .game-exit");
          const inside = (p, r) => r && p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom;
          const contained = (r) => r && r.width > 0 && r.height > 0 && r.top >= -1 && r.left >= -1 && r.right <= width + 1 && r.bottom <= height + 1;
          if (!contained(panel)) errors.push("panel outside viewport");
          if (document.documentElement.scrollWidth > width || document.documentElement.scrollHeight > height) errors.push("page overflow");
          if (score) {
            const el = document.querySelector(".mode-score-card");
            if (el.scrollHeight > el.clientHeight + 1) errors.push("score overflows");
          } else {
            if (!contained(draw)) errors.push("caller panel outside viewport");
            const replay = rect(".loteria-replay");
            if (replay) for (const selector of [".loteria-small-button", ".loteria-stack"]) {
              const action = rect(selector);
              if (!contained(action) || action.width < 44 || action.height < 44 || action.top < draw.top || action.bottom > draw.bottom
                || action.left < draw.left || action.right > draw.right
                || action.top < replay.top - 0.5 || action.bottom > replay.bottom + 0.5) errors.push(`clipped ${selector}`);
            }
            if ((height >= 800 || width >= 1000) && !document.querySelector('.loteria-play[data-phase="reading"]')) {
              const stack = rect(".loteria-stack"), label = rect(".loteria-stack-label");
              if (!contained(label) || label.left < stack?.left || label.right > stack?.right) errors.push("Next card label clipped");
            }
            const board = rect(".loteria-board");
            const cells = [...document.querySelectorAll(".loteria-cell")];
            if (!contained(board) || cells.length !== 16) errors.push("tabla missing or outside viewport");
            for (const cell of cells) {
              const r = cell.getBoundingClientRect();
              const art = cell.querySelector(".loteria-art").getBoundingClientRect();
              if (!contained(r) || r.width < 40 || r.height < 36 || art.height < 12) errors.push(`clipped card ${cell.dataset.card}`);
              if (width === 390 && height === 664 && !cell.disabled
                && (r.width < 44 || r.height < 44 || !cell.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)))) {
                errors.push(`card hit target blocked: ${cell.dataset.card}`);
              }
              for (const label of cell.querySelectorAll(".loteria-tile strong, .loteria-tile small")) {
                const style = getComputedStyle(label);
                if (parseFloat(style.fontSize) < (label.matches("small") ? 12 : 13) || style.overflowWrap !== "normal") {
                  errors.push(`small or broken label ${cell.dataset.card}: ${label.textContent}`);
                }
                const text = document.createRange();
                text.selectNodeContents(label);
                const bounds = text.getBoundingClientRect();
                if (bounds.left < r.left || bounds.right > r.right || bounds.top < r.top || bounds.bottom > r.bottom) {
                  errors.push(`clipped label ${cell.dataset.card}: ${label.textContent}`);
                }
              }
            }
          }
          const { game, loteria } = window.__ew;
          const project = (point) => {
            const { x, y } = point.clone().project(game.rig.cam);
            return { x: (x + 1) * width / 2, y: (1 - y) * height / 2 };
          };
          const live = loteria.state();
          const [beto, tona] = live.heads;
          if (live.faceDown && live.current === "gorrito") {
            const { holder, hand, front } = live.deal;
            for (const point of [holder, hand]) {
              const p = project(point);
              if (!inside(p, scene) || [panel, draw, exit].some((r) => inside(p, r))) errors.push(`deal contact covered at ${p.x}, ${p.y}`);
            }
            if (holder.distanceTo(hand) > 0.34 || project(hand).y - project(holder).y < 9) errors.push("Beto's hand is away from the lower card corner");
            if (front.dot(game.rig.cam.position.clone().sub(holder)) >= 0) errors.push("gorrito art faces the listener before the reveal");
          }
          for (const head of [beto, tona]) {
            const p = project(head);
            if (!inside(p, scene) || [panel, draw, exit].some((r) => inside(p, r))) errors.push(`face covered at ${p.x}, ${p.y}`);
          }
          if (!score && width >= 1000) {
            const waist = project(beto.clone().setY(0.87));
            const hat = project(beto.clone().setY(1.88));
            const scale = (waist.y - hat.y) / scene.height;
            if (!inside(waist, scene) || inside(waist, panel) || scale < 0.26 || scale > 0.45) {
              errors.push(`caller framing: ${Math.round(scale * 100)}% of scene height`);
            }
          }
          return errors;
        }, { score, width, height });
        if (problems.length) await shot(`fail-${Date.now() % 100000}`);
        assert.deepEqual(problems, [], label);
      }

      await wait(() => page.evaluate(() => window.__ew?.store.getState().screen === "play"), "town loads", 2);
      assert.equal(await page.locator("html").getAttribute("lang"), lt ? "lt" : "en");
      assert(await page.evaluate(() => window.__ew.loteria.stage(2, 6)), "stage a seeded game at the zócalo");
      const before = await daylight();
      const talk = async () => {
        await wait(() => page.evaluate(() => {
          const { game, store } = window.__ew;
          return game.nearest?.id === "tona" && store.getState().hud.prompt?.label.includes("Doña Toña");
        }), "Toña's talk prompt");
        if (phone) await press(page.locator(".act-btn"));
        else await page.keyboard.press("e");
        const intro = page.locator(".scene-start");
        await wait(() => intro.isVisible(), "x10 scene intro");
        await press(intro);
      };
      const turn = (id) => wait(() => page.evaluate(([sitId, stepId]) => {
        const { conv } = window.__ew.store.getState();
        return conv.sitId === sitId && conv.hostId === "tona" && conv.phase === "you" && conv.stepId === stepId;
      }, [sit, id]), `chat turn ${id}`);
      const answer = async (text) => {
        if (!await shown(".typebox input")) await press(page.locator(".type-toggle"));
        await page.locator(".typebox input").fill(text);
        await page.locator(".typebox input").press("Enter");
      };

      await talk();
      await turn("play");
      await shot("chat");
      await answer("Sí, claro");
      await turn("know");
      await answer("No. ¿Me explica?");
      await turn("ask");
      await answer("¿Juega seguido?");
      await wait(() => shown(".loteria-cta"), "x10 end card offers lotería");
      assert.equal(await page.locator(".loteria-cta").innerText(), lt ? "Sužaisti loteriją" : "Play lotería");
      await page.evaluate(() => window.__loteriaMeasureEntry());
      await press(page.locator(".loteria-cta"));
      await page.waitForFunction(() => window.__loteriaEntry, null, { polling: 50, timeout: 11000 });
      const entry = await page.evaluate(() => window.__loteriaEntry);
      assert(!entry.timeout && entry.peak > 0 && entry.darkestMs <= 300, `${label}: plaza handoff ${JSON.stringify(entry)}`);
      console.log(`${label}: plaza handoff fully dark for ${Math.round(entry.darkestMs)} ms (peak ${entry.peak.toFixed(2)}) at normal frame speed`);
      await wait(async () => (await state())?.phase === "waiting", "first call");
      assert.notDeepEqual(await daylight(), before, "dusk takes effect");
      await noPattern();

      await wait(async () => {
        const s = await state();
        return s?.phase === "waiting" && s.calls.length === 3 && await shown('.loteria-cell[data-glow="true"]');
      }, "the first matching card glows");
      const third = (await state()).current;
      assert(await stack.isDisabled(), "the third card's glow starts before its landing");
      await wait(async () => {
        const landing = await state();
        assert.equal(landing.current, third, "land on the same third call");
        if (landing.deal.landed === 3) return true;
        assert(await stack.isDisabled(), "the stack stays closed until the third card lands");
        return false;
      }, "step through the third card landing", 1, 8);
      assert(await stack.isEnabled(), "the third card can be advanced after landing");
      assert.equal(await stack.locator(".loteria-stack-landing").count(), 1);
      await shot("third-card-landing");
      await fits();
      const calledName = page.locator(".loteria-caller[data-card-name] .il");
      assert(await calledName.evaluate((line) => parseFloat(getComputedStyle(line).fontSize)) >= 26);
      assert(await calledName.locator(".lt").first().isVisible());
      assert(await stack.isEnabled(), "a present card can be advanced");
      const replay = page.locator(".loteria-replay .loteria-small-button");
      await press(replay);
      assert(await stack.isDisabled(), "replay keeps the stack closed");
      if (!phone) await page.keyboard.press("n");
      assert.equal((await state()).calls.length, 3);
      await wait(() => stack.isEnabled(), "the stack becomes available after replay");
      await shot("first-glow");
      let s = await state();
      const saveState = async () => ({
        round: await roundState(),
        input: await page.evaluate(() => {
          const { game, store } = window.__ew;
          const { round, wrongShout, shout } = game.modes.get("loteria").run;
          const input = document.querySelector(".loteria-replay .say-it");
          return { byEar: [...round.byEar], mic: input?.dataset.status, play: store.getState().progress.play,
            wrongShout, shout, winner: round.winner };
        }),
        shown: await page.locator(".loteria-caller[data-card-name]").count(),
        glows: await page.locator('.loteria-cell[data-glow="true"]').count(),
        readChips: await page.locator(".loteria-read-chip").count(),
        focusCell: await page.locator(".loteria-cell:focus").count(),
      });
      const shoutLine = await fixtureSentence(page, sit, "lt_a_loteria", true);
      const shoutSave = page.locator(".loteria-footer > .loteria-shout-save[data-phrase-save]");
      const saveBounds = await cardCentre(shoutSave, 44);
      assert.deepEqual([saveBounds.width, saveBounds.height], [44, 44]);
      assert(await shout.isEnabled());
      assert.equal(await shoutSave.evaluate((button) => button.nextElementSibling?.matches("button.loteria-shout")), true);
      const claimBounds = await cardCentre(shout);
      assert(saveBounds.x + saveBounds.width / 2 <= claimBounds.x - claimBounds.width / 2, "separate save and claim hit areas");
      const { input: { wrongShout, shout: queuedShout, winner } } = await saveState();
      assert.deepEqual([wrongShout, queuedShout, winner], [false, false, null]);
      assert.equal(await page.locator(".mode-score-card").count(), 0);
      const shoutCard = await checkManualSave(page, shoutSave, phone, shoutLine.en, sit, saveState);
      assertSavedSentence(shoutCard, shoutLine, sit);
      await shot("phrase-shout-kept");
      const nameRow = page.locator(".loteria-caller[data-card-name]");
      const nameKey = await nameRow.getAttribute("data-line");
      assert.match(nameKey, /^lt_c_/);
      const nameLine = await fixtureSentence(page, sit, nameKey);
      const revealedNameCard = await checkManualSave(page, nameRow.locator("[data-phrase-save]"), phone, nameLine.en, sit, saveState);
      assertSavedSentence(revealedNameCard, nameLine, sit);
      await shot("phrase-revealed-name");
      assert.equal(await cell(s.current).getAttribute("data-glow"), "true");
      if (phone) await press(cell(s.current));
      else await cell(s.current).press("Space");
      assert.equal(await cell(s.current).getAttribute("aria-pressed"), "true");
      const beanRatio = await cell(s.current).evaluate((tile) =>
        tile.querySelector(".loteria-bean").offsetWidth / tile.clientWidth);
      assert(beanRatio >= 0.31 && beanRatio <= 0.38, "bean is about a third of the card");
      await press(stack);
      assert(await stack.isDisabled(), "one deal locks the stack during the new call");
      await wait(async () => (await state()).calls.length === 4, "one press on the third card advances exactly once");
      await wait(() => stack.isEnabled(), "the fourth card lands");
      assert.equal((await state()).calls.length, 4);

      await wait(async () => {
        const call = await state();
        return call?.phase === "waiting" && !call.board.includes(call.current) && await stack.isEnabled();
      }, "an absent card has the same deal control");
      const absent = (await state()).calls.length;
      await shot("absent-next-card");
      if (phone) await press(stack);
      else await page.keyboard.press("n");
      await wait(async () => (await state()).calls.length === absent + 1, "the stack advances exactly one call");
      assert.equal(await stack.isEnabled(), false, "the stack waits for the new name to finish");

      await wait(async () => (await state())?.calls.length === 15 && await shown('.loteria-current[data-face-down="true"]'), "listen-first cue");
      assert(await page.locator(".loteria-verse .il").evaluate((line) =>
        parseFloat(getComputedStyle(line).fontSize)) >= 17);
      await step(4);
      await fits();
      await shot("listen-first");
      s = await state();
      assert.equal(s.current, "gorrito");
      const book = page.locator(".loteria-stage-actions .phrase-chooser");
      const opener = book.locator("summary");
      const boardNames = await page.locator(".loteria-cell strong").allTextContents();
      const historyNames = await page.locator(".loteria-history-strip [title]").evaluateAll((nodes) => nodes.map((node) => node.title));
      await activatePhraseControl(page, opener, phone);
      const names = book.getByRole("combobox");
      await names.waitFor({ state: "attached" });
      assert.deepEqual(await names.locator("option").allTextContents(), [...new Set([...boardNames, ...historyNames])],
        "the list uses printed board and revealed history order with no extra answer");
      assert.equal(await names.locator("option:checked").textContent(), boardNames[0]);
      const alternative = boardNames[s.board.findIndex((id) => id !== s.current && !s.calls.includes(id))];
      assert.ok(alternative, "a printed name that has not been called");
      await names.selectOption({ label: alternative });
      const nameCard = await checkManualSave(page, book.locator("[data-phrase-save]"), phone, alternative, sit, roundState);
      await activatePhraseControl(page, opener, phone);
      assert.equal(await page.locator(".loteria-caller[data-card-name]").count(), 0);
      const verseRow = page.locator(".loteria-verse");
      const verseKey = await verseRow.getAttribute("data-line");
      assert.match(verseKey, /^lt_v_/);
      const verse = await fixtureSentence(page, sit, verseKey);
      await verseRow.locator("[data-phrase-save]").scrollIntoViewIfNeeded();
      const verseCard = await checkManualSave(page, verseRow.locator("[data-phrase-save]"), phone, verse.en, sit, saveState, "Space");
      assert.equal(verseCard.lt, verse.nat);
      assertSavedSentence(verseCard, verse, sit);
      assert.equal(await page.locator(".loteria-caller[data-card-name]").count(), 0);
      await shot("phrase-face-down-verse");
      await press(cell(s.current));
      await wait(async () => (await state())?.phase === "waiting" && !(await state()).faceDown, "the name finishes and the card turns over");
      await wait(() => stack.isEnabled(), "the gorrito settles and Next card is hittable");
      await wait(() => page.evaluate(() => {
        const { game, loteria } = window.__ew;
        const { holder, front, art } = loteria.state().deal;
        return art?.endsWith("/gorrito.webp") && front.dot(game.rig.cam.position.clone().sub(holder)) > 0;
      }), "the actual gorrito illustration faces the plaza seat after the landing");
      await cardCentre(stack, 44);
      await cardCentre(page.locator(".loteria-small-button"), 44);
      await shot("listen-first-action-row");

      // Deal by hand after the catch and go past the next card missing from our tabla.
      let passedAbsent = false;
      for (let i = 0; i < 8 && !passedAbsent; i++) {
        const hand = await state();
        const absentNow = !hand.board.includes(hand.current);
        if (absentNow) await shot("absent-after-catch");
        await press(stack);
        await wait(async () => (await state()).calls.length === hand.calls.length + 1, "one more deal after the catch");
        await wait(() => stack.isEnabled(), "the following name and slap finish");
        passedAbsent = absentNow;
      }
      assert(passedAbsent, "an absent call can be skipped immediately after the catch");

      for (let i = 0; i < 54; i++) {
        s = await state();
        for (const id of s.board.filter((id) => s.calls.includes(id))) {
          const mark = cell(id);
          if (await mark.getAttribute("aria-pressed") === "false") await press(mark);
        }
        if ((await state()).ready) break;
        await wait(async () => {
          const now = await state();
          return now?.phase === "waiting" && now.calls.length > s.calls.length;
        }, "next revealed call", 2);
      }

      const lineState = await state();
      assert(lineState.ready, "the shout button can claim a win");
      const lines = [
        ...Array.from({ length: 4 }, (_, row) => Array.from({ length: 4 }, (_, col) => row * 4 + col)),
        ...Array.from({ length: 4 }, (_, col) => Array.from({ length: 4 }, (_, row) => row * 4 + col)),
        [0, 5, 10, 15], [3, 6, 9, 12],
      ];
      const winningLine = lines.find((line) => line.every((index) => lineState.covered.includes(index)));
      assert.equal(winningLine?.length, 4);
      await showPattern(winningLine);
      await fits();
      await shot("shout");
      if (phone) await press(page.locator(".loteria-shout"));
      else await page.keyboard.press("l");
      await wait(async () => (await state()).phase === "finishing", "claim acknowledgment");
      await wait(() => shown('.loteria-caller[data-line="lt_b_buena"]'), "Beto's acknowledgment is visible");
      assert.deepEqual((await state()).winningCells, winningLine);
      assert.equal(await winningTiles.count(), 4);
      assert.equal(await page.locator(".loteria-winning-edge").evaluate((edge) => getComputedStyle(edge).opacity), "1");
      await shot("shout-acknowledgment");
      await wait(async () => {
        if (await shown(".mode-score-card")) return true;
        assert.equal(await page.locator(".loteria-winning-edge").evaluate((edge) => getComputedStyle(edge).opacity), "1");
        return false;
      }, "the score appears after the complete acknowledgment");
      const scoreRows = page.locator(".mode-score-card dd");
      const awardCount = async () => Number((await scoreRows.last().innerText()).trim());
      const beforePractice = await awardCount();
      assert.equal(beforePractice, 8, "the five phrases and three winning names determine the displayed award");
      const pictures = page.locator(".loteria-score-winning .loteria-art img");
      assert.deepEqual(await pictures.evaluateAll((images) => images.map((image) => new URL(image.src).pathname.split("/").at(-1))),
        winningLine.map((i) => `${lineState.board[i]}.webp`));
      await page.waitForFunction(() => {
        const images = [...document.querySelectorAll(".loteria-score-winning img")];
        return images.length === 4 && images.every((img) => img.complete && img.naturalWidth > 0);
      }, null, { polling: 50 });
      const cardsKey = process.env.WORLD_CARDS_KEY || `${storage}-cards-v1`;
      const persistedAward = await readCardFile(page, cardsKey);
      const awardedLines = ["lt_b_check", "lt_b_buena", "lt_t_tiene", "lt_t_casi", ...winningLine.slice(0, 3).map((i) => `lt_c_${lineState.board[i]}`)];
      for (const key of awardedLines) {
        const expected = await fixtureSentence(page, sit, key);
        assert.equal(persistedAward.filter(({ en, situationId }) => en === expected.en && situationId === sit).length, 1,
          `${key} was persisted once`);
      }
      assert.equal(persistedAward.filter(({ en }) => en === shoutLine.en).length, 1);
      await shot("score-before-readback");
      await press(practice);
      await wait(() => shown(".loteria-read-chip"), "Don Beto checks four cards", 2);
      assert.equal(await page.locator(".loteria-read-chip").count(), 4);
      assert.equal(await winningTiles.count(), 4);
      await fits();
      await shot("reading");
      for (let left = 4; left > 0; left--) {
        const playable = page.locator(".loteria-read-chip:enabled");
        await wait(async () => await playable.count() === left, `${left} cards left to read`);
        if (left === 4) {
          await press(page.locator(".loteria-mic"));
          await wait(() => page.locator('.loteria-mic[data-listening="true"]').count().then(Boolean), "readback mic is listening");
          const name = await playable.first().locator("[lang=es]").innerText();
          assert(await page.evaluate((name) => window.__loteriaSay(name), name));
          await page.waitForTimeout(1350);
        } else if (left === 3 && !phone) await page.keyboard.press("1");
        else await press(playable.first());
      }
      await wait(() => shown(".mode-score-card"), "score card", 2);
      assert.equal(await page.locator("#mode-score-title").innerText(), lt ? "Loterija baigta" : "Lotería's over");
      assert.equal(await page.locator(".mode-score-line").innerText(), lt ? "Laimėjai!" : "You won!");
      assert.equal(await awardCount(), beforePractice);
      assert.deepEqual(await readCardFile(page, cardsKey), persistedAward, "practice leaves the persisted award intact");
      assert.equal((await scoreRows.nth(2).innerText()).trim(), "1", "covered a card before it turned over");
      assert.equal((await scoreRows.last().innerText()).trim(), "8", "the original five phrases and three winning names determine the award");
      const review = page.locator(".mode-score-card .phrase-review-row");
      const scoreList = review.getByRole("combobox");
      await scoreList.waitFor({ state: "attached" });
      const listed = await scoreList.locator("option").allTextContents();
      assert.deepEqual(listed.slice(0, 16), boardNames);
      assert(listed.includes(verse.en));
      assert.equal(listed.filter((target) => target === shoutLine.en).length, 1);
      assert.deepEqual(await cardsFor(page, alternative), [nameCard]);
      assert.deepEqual(await cardsFor(page, verse.en), [verseCard]);
      for (const saved of [revealedNameCard, verseCard]) {
        assert(listed.includes(saved.en));
        await scoreList.selectOption({ label: saved.en });
        assert.equal(await review.locator(`small[lang="${lt ? "lt" : "en"}"]`).textContent(), saved.lt);
        assert.equal(await review.locator("[data-phrase-save]").getAttribute("aria-pressed"), "true");
        assert.deepEqual(await cardsFor(page, saved.en), [saved]);
      }
      await step(18);
      await fits(true);
      await shot("score");
      await scoreList.selectOption({ label: shoutLine.en });
      assert.equal(await review.locator(`small[lang="${lt ? "lt" : "en"}"]`).textContent(), shoutLine.nat);
      const reviewSave = review.locator("[data-phrase-save]");
      assert.equal(await reviewSave.getAttribute("aria-pressed"), "true");
      assert.deepEqual(await cardsFor(page, shoutLine.en), [shoutCard], "the automatic award keeps the manual card");
      await activatePhraseControl(page, reviewSave, phone);
      assert.deepEqual(await cardsFor(page, shoutLine.en), [shoutCard]);
      await fits(true);
      await shot("phrase-shout-review");

      await press(page.getByRole("button", { name: lt ? "Dar kartą" : "Again", exact: true }));
      await wait(async () => (await state())?.kind === "esquinas", "Again starts four corners");
      await step(6);
      await shot("again-after-practice");
      assert.equal(await page.locator('.loteria-cell[data-corner="true"]').count(), 4);
      await noPattern();
      await coverPattern(corners);
      assert.equal(await page.locator('.loteria-cell[data-glow="true"]').count(), 0);
      await press(shout);
      await wait(() => shown(".mode-score-card"), "corners score without readback", 2);
      assert.equal(await page.locator(".loteria-read-chip").count(), 0);
      assert(await practice.isVisible(), "four-corner practice is offered and can be skipped");
      const currentBoard = await state().then(({ board }) => board);
      const newNames = await Promise.all(currentBoard.map((id) => fixtureSentence(page, sit, `lt_c_${id}`)));
      await scoreList.waitFor({ state: "attached" });
      assert.deepEqual((await scoreList.locator("option").allTextContents()).slice(0, 16), newNames.map(({ en }) => en),
        "the rematch starts its review in the new board order");
      assert.deepEqual(await cardsFor(page, revealedNameCard.en), [revealedNameCard]);
      assert.deepEqual(await cardsFor(page, verseCard.en), [verseCard]);
      await press(page.getByRole("button", { name: lt ? "Dar kartą" : "Again", exact: true }));
      await wait(async () => (await state())?.kind === "llena", "Again starts a full board");
      await step(6);
      await shot("again-without-practice");
      await noPattern();
      await coverPattern(Array.from({ length: 16 }, (_, i) => i));
      if (phone) await press(page.locator(".loteria-play .game-exit"));
      else await page.keyboard.press("Escape");
      await wait(async () => (await state()) === null, "return to the zócalo");
      assert.deepEqual(await daylight(), before);
      assert(await page.evaluate(() => window.__ew.game.player.root.visible), "learner is visible back in town");
      await talk();
      await turn("play");
      const greeting = await page.evaluate(() => {
        const { lineKey, transcript } = window.__ew.store.getState().conv;
        return [lineKey, transcript[0]?.sentence.en];
      });
      assert.deepEqual(greeting, ["again", "¡Ya volvió! ¿Otra tablita?"]);
      await answer("Sí, claro");
      await turn("know");
      await answer("Sí, ya sé");
      await turn("ask");
      await answer("¿Juega seguido?");
      await wait(() => shown(".loteria-cta"), "x10 end card offers another board");
      await press(page.locator(".loteria-cta"));
      await wait(async () => (await state())?.phase === "waiting", "returns to a playable round");
      await page.reload({ waitUntil: "domcontentloaded" });
      frame = 0;
      await wait(() => page.evaluate(() => {
        const { game, store } = window.__ew ?? {};
        return game && store.getState().screen === "play";
      }), "town reloads", 2);
      // The town title uses a wall-clock timer, independent of the stepped game frames above.
      await page.waitForFunction(() => !window.__ew.store.getState().hud.zoneBanner, null, { polling: 50 });
      await checkCardList(page, { learner: lt ? "lt" : "en", target: "es", cards: [shoutCard], press });
      assert.deepEqual(await cardsFor(page, shoutLine.en), [shoutCard], "the original shout card survives reload");
      await shot("phrase-shout-reloaded");
      assert.deepEqual(errors, []);
      console.log(`${label}: chat, line, score, four corners and replay passed.`);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
