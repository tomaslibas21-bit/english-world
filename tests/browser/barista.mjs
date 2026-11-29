// Run against the dev server. For VITE_EDITION=es, set WORLD_STORAGE=puerto-colibri.
// SHOTS_DIR defaults to /tmp. Phone screenshots go in size subdirectories. WORLD_PHONE_HEIGHT runs a single phone size.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { activatePhraseControl, assertSavedSentence, cardsFor, checkManualSave } from "./fixtures/phrase-saves.mjs";

const { chromium } = await import(process.env.WORLD_PLAYWRIGHT_MODULE || "playwright");
const base = process.env.WORLD_TEST_URL || "http://127.0.0.1:8310";
const storage = process.env.WORLD_STORAGE || "english-world";
const es = storage === "puerto-colibri";
const targetLang = es ? "es" : "en";
// WORLD_LEARNER=lt: Puerto Colibrí for Lithuanians (a VITE_LEARNER=lt server): Lithuanian UI and glosses.
const ltLayer = es && process.env.WORLD_LEARNER === "lt";
const glossLang = es && !ltLayer ? "en" : "lt";
const shots = process.env.SHOTS_DIR || process.env.B22_OUT || "/tmp";
const audibleSetting = process.env.WORLD_BARISTA_AUDIBLE;
const reducedSetting = process.env.WORLD_BARISTA_REDUCED;
const timing = process.env.WORLD_BARISTA_TIMING;
const cafe = "s72-cafe";
const words = es && !ltLayer ? {
  start: "Try the barista's side", customer: "Customer", of: "of", hear: "Listen", show: "Show the text",
  title: "Shift over", done: "Exit", exit: "Exit", price: "Price",
} : {
  start: "Pabandyti už prekystalio", customer: "Klientas", of: "iš", hear: "Klausyk", show: "Rodyti tekstą",
  title: "Pamaina baigta", done: "Baigti", exit: "Baigti", price: "Kaina",
};
const requestedSizes = process.env.WORLD_SIZES ? process.env.WORLD_SIZES.split(",").map((size) => size.split("x").map(Number)) : [
  [1280, 800],
  ...(process.env.WORLD_PHONE_HEIGHT ? [[390, Number(process.env.WORLD_PHONE_HEIGHT)]] : [[390, 844], [390, 664], [844, 390]]),
];

const sizes = (process.env.B22_TAG || !process.env.WORLD_SIZES) ? [
  ...requestedSizes,
  ...[[390, 664], [844, 390]].filter(([w, h]) => !requestedSizes.some(([x, y]) => x === w && y === h)),
] : requestedSizes;

const progress = {
  version: 1,
  profile: {
    name: "Test", surname: "Tester", gender: "f", lookId: "f1",
    look: { skin: "#f2d3bd", hair: { style: "short", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" },
  },
  settings: { v: 6, play: "town", quality: "low", scenes: false, volume: 0, sounds: 0, cameraFollow: true },
  sits: {}, phrases: {}, seenIntro: {}, started: 1, place: { zone: "sunny-cup", x: -2.55, z: -2.03, rot: Math.PI },
  coach: { done: true, run: true, view: true, seen: { list: true } },
};

const orders = [
  [["drink", "latte"], ["size", "medium"], ["milk", "whole"], ["dine", "here"]],
  [["drink", "cappuccino"], ["size", es ? "medium" : "large"], ["milk", "oat"], ["dine", "togo"]],
  [["drink", "americano"], ["size", "large"], ["milk", "none"], ["extras", "croissant"], ["dine", "togo"]],
  [["drink", es ? "chocolate" : "hot_chocolate"], ["size", "small"], ["dine", "here"]],
  [["drink", "mocha"], ["size", "large"], ["milk", "almond"], ["extras", es ? "donut" : "blueberry_muffin"], ["dine", "togo"]],
  [["drink", "latte"], ["size", "small"], ["extras", "iced"], ["milk", "oat"], ["dine", "here"]],
];
const prices = es ? ["$50", "$60", "$75", "$40", "$95", "$65"] : ["$4.75", "$5.75", "$7.25", "$3.50", "$10.00", "$5.50"];
const revealedOrders = es ? [
  [
    ["Quiero un moka, por favor.", "I'd like a mocha, please."],
    ["Grande, por favor.", "Large, please."],
    ["Leche de almendra, por favor.", "Almond milk, please."],
    ["Y una dona, por favor.", "And a doughnut, please."],
    ["Es para llevar.", "It's to go."],
  ],
  [
    ["Para mí, un latte.", "For me, a latte."],
    ["Chico, por favor.", "Small, please."],
    ["Frío, por favor.", "Iced, please."],
    ["Leche de avena, por favor.", "Oat milk, please."],
    ["Para aquí, por favor.", "For here, please."],
  ],
] : [
  [
    ["I'll have a mocha.", "Imsiu moką."],
    ["Large, please.", "Didelį, prašau."],
    ["Almond milk, please.", "Migdolų pieną, prašau."],
    ["And a blueberry muffin, please.", "Ir mėlynių keksiuką, prašau."],
    ["Can I get it to go?", "Ar galiu išsinešti?"],
  ],
  [
    ["Let me get a latte.", "Paimsiu latę."],
    ["Small, please.", "Mažą, prašau."],
    ["Iced, please.", "Ledinį, prašau."],
    ["Oat milk, please.", "Avižų pieną, prašau."],
    ["For here, please.", "Čia, prašau."],
  ],
];
const cardLines = es
  ? ["¿Me da un latte, por favor?", "Frío, por favor.", "¡De nada! Que tenga buen día."]
  : ["Can I get a latte?", "Iced, please.", "You're welcome! Have a nice day!"];

function installControls([storage, save, audible]) {
  localStorage.setItem(`${storage}-progress-v1`, save);
  if (storage === "puerto-colibri") localStorage.setItem(`${storage}-variety`, "default");
  sessionStorage.setItem("ew-play-now", "1");
  window.SpeechRecognition = undefined;
  window.webkitSpeechRecognition = undefined;

  let seed = 20261122;
  Math.random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  if (audible) return;
  let now = 1000;
  performance.now = () => now;
  const frames = [];
  requestAnimationFrame = (fn) => { frames.push(fn); return frames.length; };
  cancelAnimationFrame = () => {};
  speechSynthesis.speak = (utterance) => requestAnimationFrame(() => utterance.onend?.());
  window.__stepBarista = (n) => {
    for (let i = 0; i < n; i++) {
      now += 50;
      for (const fn of frames.splice(0)) fn(now);
    }
  };
}

// Keep the frame recorder's wall clock and save the game's audio as a separate Opus track.
function installSoundCapture() {
  const outputs = new Map();
  const mediaSources = new Map();
  const connect = AudioNode.prototype.connect;
  let mixer;
  let mix;
  let clips = 0;
  const feed = (stream) => {
    const source = mixer.createMediaStreamSource(stream);
    source.connect(mix);
    return source;
  };
  AudioNode.prototype.connect = function (destination, ...ports) {
    const result = Reflect.apply(connect, this, [destination, ...ports]);
    const context = this.context;
    if (context instanceof AudioContext && context !== mixer && destination === context.destination) {
      if (!outputs.has(context)) {
        const tap = context.createMediaStreamDestination();
        outputs.set(context, tap);
        if (mixer) feed(tap.stream);
      }
      Reflect.apply(connect, this, [outputs.get(context), ports[0] ?? 0, 0]);
    }
    return result;
  };
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    const playing = play.call(this);
    void playing.then(() => {
      if (!mixer || !this.captureStream || !this.currentSrc) return;
      const existing = mediaSources.get(this);
      if (existing?.stream.getAudioTracks().some((track) => track.readyState === "live")) {
        clips++;
        return;
      }
      existing?.source?.disconnect();
      const stream = this.captureStream();
      const media = { stream, source: null };
      mediaSources.set(this, media);
      const connectTrack = () => {
        if (mediaSources.get(this) !== media || media.source || !stream.getAudioTracks().length) return;
        media.source = feed(stream);
        clips++;
      };
      // Chromium can resolve play() before the captured audio track is exposed.
      stream.addEventListener("addtrack", connectTrack);
      connectTrack();
    }).catch(() => {});
    return playing;
  };
  document.addEventListener("click", () => {
    mixer = new AudioContext();
    mix = mixer.createMediaStreamDestination();
    void mixer.resume();
    for (const tap of outputs.values()) feed(tap.stream);
    const recorder = new MediaRecorder(mix.stream, { mimeType: "audio/webm;codecs=opus" });
    const chunks = [];
    const started = performance.now();
    recorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
    recorder.start(1000);
    window.__baristaRecording = {
      stop: () => new Promise((resolve) => {
        recorder.onstop = () => {
          const read = new FileReader();
          read.onload = () => resolve({ sound: read.result.split(",")[1], started, ended: performance.now(), contexts: outputs.size, clips });
          read.readAsDataURL(new Blob(chunks, { type: recorder.mimeType }));
        };
        recorder.stop();
      }),
    };
  }, { capture: true, once: true });
}

// Both phases use a real clock and one fresh context per run. Save the baseline JSON using this same fixture.
async function comparePhoneTiming(browser) {
  assert(["baseline", "compare"].includes(timing));
  const baselineFile = process.env.WORLD_BARISTA_BASELINE || join(shots, "barista-baseline.json");
  const baseline = timing === "compare" ? JSON.parse(await readFile(baselineFile, "utf8")) : null;
  const results = {};
  for (const [width, height] of [[390, 844], [844, 390]]) {
    const label = `${width}x${height}`;
    const runs = results[label] = [];
    for (let run = 0; run < 5; run++) {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      try {
        const save = { ...progress, sits: { [cafe]: { visits: 1, completions: 1, used: [], twists: [], memory: {} } } };
        await context.addInitScript(installControls, [storage, JSON.stringify(save), true]);
        const page = await context.newPage();
        // Browser timestamps avoid charging the game for Playwright's polling intervals.
        await page.addInitScript(() => {
          const marks = window.__baristaTiming = {};
          document.addEventListener("click", (event) => {
            if (event.target.closest(".barista-offer > .btn")) marks.start = performance.now();
          }, true);
          new MutationObserver(() => {
            if (marks.offer === undefined && document.querySelector('.barista-offer [data-line="bs_offer"]')) marks.offer = performance.now();
            if (marks.playable === undefined && document.querySelector('[data-chip][aria-disabled="false"]')) marks.playable = performance.now();
          }).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-disabled"] });
        });
        await page.goto(base, { waitUntil: "domcontentloaded" });
        await page.locator(es ? ".act-btn" : ".prompt").filter({ hasText: words.start }).tap();
        await page.locator(".barista-offer").getByRole("button", { name: words.start }).tap();
        await page.locator('.barista-choice[data-line="bs_a_hi"]').tap();
        await page.waitForFunction(() => window.__baristaTiming.playable !== undefined);
        runs.push(await page.evaluate(() => {
          const { offer, start, playable } = window.__baristaTiming;
          return { coldEntry: offer, firstPlayable: playable - start };
        }));
      } finally { await context.close(); }
    }
  }
  await mkdir(shots, { recursive: true });
  const output = baseline ? join(shots, "barista-timing.json") : baselineFile;
  await writeFile(output, JSON.stringify(results, null, 2));
  if (!baseline) return;
  const median = (values) => values.slice().sort((a, b) => a - b)[2];
  for (const [label, runs] of Object.entries(results)) {
    assert.equal(baseline[label]?.length, runs.length, `five matched baseline runs for ${label}`);
    for (const metric of ["coldEntry", "firstPlayable"]) {
      const before = median(baseline[label].map((run) => run[metric]));
      const after = median(runs.map((run) => run[metric]));
      assert(before > 0 && after / before <= 1.03, `${label} ${metric}: baseline ${before}ms, current ${after}ms`);
    }
  }
}

async function dragServing(page, phone, step, capture) {
  await step(2);
  const grip = () => page.locator(".barista-drag").evaluate((el) => {
    const bounds = el.getBoundingClientRect();
    const x = bounds.x + bounds.width / 2, y = bounds.y + bounds.height / 2;
    return { x, y, angle: parseFloat(el.style.getPropertyValue("--serve-angle")),
      hit: el.contains(document.elementFromPoint(x, y)) };
  });
  const cdp = phone ? await page.context().newCDPSession(page) : null;
  const touch = (type, ...touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  const begin = async () => {
    const { x, y, hit, angle } = await grip();
    assert(hit && Number.isFinite(angle), JSON.stringify({ x, y, hit, angle }));
    if (phone) await touch("touchStart", { x, y });
    else {
      await page.mouse.move(x, y);
      await page.mouse.down();
    }
    return (distance) => {
      const to = { x: x + Math.cos(angle) * distance, y: y + Math.sin(angle) * distance };
      return phone ? touch("touchMove", to) : page.mouse.move(to.x, to.y);
    };
  };
  const release = () => phone ? touch("touchEnd") : page.mouse.up();
  const servingMoved = () => page.evaluate(() => {
    const { step } = window.__ew.barista.state();
    const { drag, serving } = window.__ew.game.modes.get("barista").run;
    return { step, drag, same: serving === window.__workingServing };
  });
  const shortPass = await begin();
  await shortPass(18);
  const partial = await servingMoved();
  assert(partial.same && partial.step === "build" && partial.drag > 0, JSON.stringify(partial));
  await step(2);
  await capture("partial-pass", 0);
  await release();
  for (let frame = 0; frame < 20 && (await servingMoved()).drag > 0; frame++) await step(1);
  const returned = await servingMoved();
  assert(returned.same && returned.step === "build" && returned.drag === 0, JSON.stringify(returned));
  await capture("returned-to-counter", 0);
  const pass = await begin();
  await pass(54);
  await step(2);
  await release();
  await cdp?.detach();
}

const browser = await chromium.launch({
  channel: process.env.WORLD_BROWSER_CHANNEL || "chromium",
  headless: true,
  ...(audibleSetting !== "0" ? { ignoreDefaultArgs: ["--mute-audio"] } : {}),
  args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"],
});
try {
  if (timing) await comparePhoneTiming(browser);
  const views = sizes.map(([width, height]) => [width, height, reducedSetting === "1"]);
  if ((process.env.B22_TAG || !process.env.WORLD_SIZES) && reducedSetting === undefined) views.push([390, 664, true]);
  for (const [width, height, reducedMotion] of timing ? [] : views) {
    const landscapePhone = width > height && height <= 520;
    const audible = audibleSetting === "1" || (audibleSetting !== "0" && !reducedMotion && height >= 800);
    const phone = width === 390 || landscapePhone;
    const label = `${width}x${height}${reducedMotion ? "-reduced" : ""}`;
    const dir = phone || reducedMotion ? join(shots, label) : shots;
    await mkdir(dir, { recursive: true });
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: phone,
      reducedMotion: reducedMotion ? "reduce" : "no-preference" });
    if (!audible) await ctx.route(/\.mp3(?:\?|$)/, (request) => request.fulfill({ status: 204, body: "", headers: { "access-control-allow-origin": "*" } }));
    await ctx.addInitScript(installControls, [storage, JSON.stringify({
      ...progress, settings: { ...progress.settings, quality: phone ? "low" : "high",
        ...(audible ? { volume: 0.8, sounds: 0.65 } : {}) },
    }), audible]);
    const page = await ctx.newPage();
    if (audible) await page.addInitScript(installSoundCapture);
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.goto(base, { waitUntil: "domcontentloaded" });

    const step = (frames = 5) => audible ? page.waitForTimeout(frames * 50) : page.evaluate((n) => window.__stepBarista(n), frames);
    const state = () => page.evaluate(() => window.__ew?.barista?.state());
    const wait = async (predicate, description, attempts = 160) => {
      for (let i = 0; i < attempts; i++) {
        await step();
        if (await predicate()) return;
      }
      assert.fail(`${label}: ${description}: ${JSON.stringify(await state())}, ${errors.join(", ")}`);
    };
    const shot = async (name, frames = 3) => {
      if (frames) await step(frames);
      await page.screenshot({ path: join(dir, `${name}.png`) });
    };
    const press = (target) => phone ? target.tap() : target.click();
    const chip = (row, id) => page.locator(`[data-row="${row}"] [data-chip="${id}"]`);
    const tray = page.locator(".barista-tray");
    const openRow = async (row) => {
      const label = tray.locator(`[data-row="${row}"] .barista-row-label`);
      if (await label.getAttribute("aria-pressed") !== "true") await press(label);
    };
    const selectChip = async (row, id) => {
      if (phone) await openRow(row);
      await press(chip(row, id));
    };
    const trayBook = tray.locator(".barista-tray-actions .phrase-chooser");
    const trayOpener = trayBook.locator("summary");
    let manualTrayCard, fixedCard, orderCard;
    const choice = (key) => page.locator(`.barista-choice[data-line="${key}"]`);
    const give = page.locator(".barista-give button");
    // A poll must return when the tray is absent so the next iteration can advance the game clock.
    const enabledGive = give.and(page.locator(":enabled"));
    const cameraState = () => page.evaluate(() => {
      const { cam } = window.__ew.game.rig;
      const { customer, serving } = window.__ew.game.modes.get("barista").run;
      const pixel = (point) => {
        const p = point.project(cam);
        return { x: (1 + p.x) * innerWidth / 2, y: (1 - p.y) * innerHeight / 2 };
      };
      const cup = serving.getObjectByName("barista-drink");
      const y = serving.getObjectByName("barista-ice")?.parent.visible ? 0.346
        : serving.getObjectByName("barista-cup-lid").visible ? 0.31 : 0.284;
      const at = (x) => pixel(cup.localToWorld(serving.position.clone().set(x, y, 0))).x;
      const bottom = document.querySelector(innerWidth > innerHeight && innerHeight <= 520
        && document.querySelector(".barista-tray") ? ".barista-tray" : ".barista-bottom").getBoundingClientRect().top;
      const drag = document.querySelector(".barista-drag")?.getBoundingClientRect();
      const lowest = (part) => {
        let y = -Infinity;
        part?.traverseVisible((mesh) => {
          const points = mesh.geometry?.attributes.position;
          if (!points) return;
          const point = serving.position.clone();
          for (let i = 0; i < points.count; i++) {
            point.fromBufferAttribute(points, i);
            y = Math.max(y, pixel(mesh.localToWorld(point)).y);
          }
        });
        return y;
      };
      const saucer = lowest(serving.getObjectByName("barista-saucer"));
      const food = lowest(serving.getObjectByName("barista-pastry-box") ?? serving.getObjectByName("barista-plate"));
      return {
        clearance: bottom - Math.max(saucer, food, drag?.bottom ?? -Infinity, pixel(serving.position.clone()).y),
        pose: cam.matrixWorld.toArray(), lens: cam.projectionMatrix.toArray(), rim: Math.abs(at(0.145) - at(-0.145)),
        face: pixel(customer.ch.root.position.clone().setY(customer.ch.height * 0.91)),
        cup: pixel(serving.position.clone()),
      };
    });
    const chipProblems = () => page.locator(".barista-tray").evaluate(async (tray) => {
      await document.fonts.ready;
      const bounds = tray.getBoundingClientRect();
      const scrollTop = tray.scrollTop;
      const range = document.createRange();
      const problems = [...tray.querySelectorAll(".barista-chip")].flatMap((item) => {
        if (!item.getClientRects().length) return [];
        if (tray.scrollHeight > tray.clientHeight) item.scrollIntoView({ block: "nearest" });
        const box = item.getBoundingClientRect();
        const brokenWords = [...item.querySelectorAll(":scope > [lang]")].flatMap((label) => {
          const node = label.firstChild;
          if (!(node instanceof Text)) return [];
          return [...node.data.matchAll(/\S+/gu)].flatMap(({ 0: word, index }) => {
            range.setStart(node, index);
            range.setEnd(node, index + word.length);
            const [first, ...rest] = range.getClientRects();
            return rest.some((rect) => Math.abs(rect.top - first.top) > 1) ? [{ word, lang: label.lang }] : [];
          });
        });
        const typeFits = parseFloat(getComputedStyle(item).fontSize) >= 13
          && (!item.querySelector("small") || parseFloat(getComputedStyle(item.querySelector("small")).fontSize) >= 12);
        const hittable = item.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
        const fits = typeFits && hittable && box.height >= 44 && box.width >= 44 && item.scrollWidth <= item.clientWidth + 1
          && box.left >= bounds.left && box.right <= bounds.right && box.top >= bounds.top && box.bottom <= bounds.bottom
          && getComputedStyle(item).transform === "none" && !brokenWords.length;
        return fits ? [] : [{ chip: item.dataset.chip, brokenWords, box: box.toJSON(), scroll: item.scrollWidth, client: item.clientWidth }];
      });
      tray.scrollTop = scrollTop;
      return problems;
    });
    const offer = page.locator(".barista-offer");
    const prompt = page.locator(es && phone ? ".act-btn" : ".prompt").filter({ hasText: words.start });

    await wait(() => page.evaluate(() => window.__ew?.store.getState().screen === "play"), "town loads", 500);
    assert.equal(await prompt.count(), 0, "counter prompt is locked before completing s72");
    await page.evaluate((id) => window.__ew.store.getState().updateProgress((p) => {
      p.sits[id] = { visits: 1, completions: 1, used: [], twists: [], memory: {} };
    }), cafe);
    await wait(() => prompt.isVisible(), "counter prompt appears");
    await shot("walk-in-case");
    await page.evaluate(() => window.__ew.store.getState().setConv({ sitId: "s65a-passport" }));
    await press(prompt);
    await wait(() => offer.locator('[data-line="bs_offer"]').isVisible(), "Mia gives the offer with its gloss");
    await wait(() => page.locator(".prompt, .act-btn").count().then((count) => !count), "the offer clears the town talk action");
    const exit = page.locator(".barista-header .game-exit");
    const offerExit = await exit.boundingBox();
    assert(offerExit.y <= 15 && offerExit.x + offerExit.width >= width - 16, JSON.stringify(offerExit));
    const offerLine = offer.locator('[data-line="bs_offer"]');
    assert.equal(await offerLine.count(), 1);
    assert.equal(await offerLine.locator(`.nat[lang="${glossLang}"]`).innerText(), glossLang === "lt"
      ? "Norite pabandyti pabūti už prekystalio?"
      : "Want to try my side of the counter?");
    await shot("offer");
    const offerCards = await page.evaluate(async (id) => {
        const { sentenceInput, unitInput } = await import("/src/state/cards.ts");
      const { PHRASE_CARD_UI } = await import("/src/content/phrase-card-ui.ts");
      const { key, sentence } = window.__ew.barista.offerLine();
      if (key !== "bs_offer") throw new Error(`Active café offer was ${key}`);
      return { unit: unitInput(sentence, 1, id), whole: sentenceInput(sentence, id), labels: PHRASE_CARD_UI };
    }, cafe);
    assert.ok(offerCards.unit && offerCards.unit.en !== offerCards.whole.en);
    await press(offerLine.locator('.u[data-i="1"] .en'));
    const popover = page.locator(".wpop");
    await press(popover.getByRole("button", { name: offerCards.labels.add, exact: true }));
    await press(popover.getByRole("button", { name: offerCards.labels.whole, exact: true }));
    for (const expected of [offerCards.unit, offerCards.whole]) {
      const cards = await cardsFor(page, expected.en);
      assert.equal(cards.length, 1);
      const [{ en, lt, situationId, sentence }] = cards;
      assert.deepEqual({ en, lt, situationId, sentence },
        { en: expected.en, lt: expected.lt, situationId: cafe, sentence: expected.sentence });
    }
    await page.keyboard.press("Escape");
    await popover.waitFor({ state: "detached" });
    assert.equal(await offerLine.locator("[data-phrase-save]").getAttribute("aria-pressed"), "true");
    assert.equal((await state()).step, "offer", "the popover saves keep the café offer open");

    if (!phone) {
      await page.evaluate(() => window.__ew.game.player.root.position.set(-2.55, 0, 0.3));
      await wait(() => offer.isHidden(), "moving away dismisses the offer");
      await page.evaluate(() => window.__ew.game.player.root.position.set(-2.55, 0, -2.03));
      await wait(() => prompt.isVisible(), "the offer can be reopened");
      await press(prompt);
      await wait(() => offer.locator('[data-line="bs_offer"]').isVisible(), "the offer is ready again");
    }

    await page.evaluate(() => {
      window.__baristaCues = [];
      window.__originalMia = window.__ew.game.npcs.find(({ id }) => id === "mia").ch;
      new MutationObserver(() => {
        const key = document.querySelector(".barista-cue[data-line]")?.dataset.line;
        if (key && window.__baristaCues.at(-1) !== key) window.__baristaCues.push(key);
      }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-line"] });
    });
    const heard = (key) => page.evaluate((line) => window.__baristaCues.includes(line), key);
    await press(offer.getByRole("button", { name: words.start }));
    assert.equal((await state())?.step, "starting");
    await wait(() => heard("bs_intro"), "the shift fades in with Mia's intro", audible ? 48 : 12);
    const gameExit = await exit.boundingBox();
    assert(Math.abs(gameExit.y - offerExit.y) <= 1 &&
      Math.abs(gameExit.x + gameExit.width - offerExit.x - offerExit.width) <= 1, "Exit stays at the upper-right corner");
    assert.equal(await page.locator(".minimap, .objective-card").count(), 0);
    const staged = await page.evaluate(() => {
      const { game } = window.__ew;
      const { mia, customer } = game.modes.get("barista").run;
      const player = game.player.root;
      return {
        behind: player.visible && Math.abs(player.position.x + 1.2) < 0.01 && Math.abs(player.position.z + 4.2) < 0.01
          && Math.cos(player.rotation.y) > 0.99,
        camera: game.rig.mode === "stage" && game.rig.cam.position.x > 2
          && game.rig.cam.position.y > player.position.y + 2,
        mia: mia.ch === window.__originalMia && mia.ch.root.visible && mia.ch.root.position.x > player.position.x + 0.4,
        customerZ: customer.ch.root.position.z,
      };
    });
    assert(staged.behind && staged.camera && staged.mia && Math.abs(staged.customerZ + 1.95) < 0.01, JSON.stringify(staged));
    if (phone && !landscapePhone) {
      const intro = await page.locator('.barista-cue[data-line="bs_intro"]').evaluate((cue) => {
        const { game } = window.__ew;
        const { mia } = game.modes.get("barista").run;
        const p = mia.ch.root.position.clone().setY(mia.ch.height * 0.91).project(game.rig.cam);
        const y = (1 - p.y) * innerHeight / 2;
        const x = (1 + p.x) * innerWidth / 2;
        const box = cue.getBoundingClientRect();
        const panel = cue.querySelector(".barista-cue-text");
        return { width: box.width, bottom: innerHeight - box.bottom, visible: x > 0 && x < innerWidth && y > 0 && y < box.top,
          textFits: panel.scrollWidth <= panel.clientWidth + 1 && panel.scrollHeight <= panel.clientHeight + 1 };
      });
      assert(Math.abs(intro.width - Math.min(width * 0.94, 440)) <= 1 && Math.abs(intro.bottom - 12) <= 1
        && intro.visible && intro.textFits, JSON.stringify(intro));
    }
    await step(20);
    assert(await page.evaluate((z) => window.__ew.game.modes.get("barista").run.customer.ch.root.position.z === z, staged.customerZ),
      "the first customer waits at the counter through the welcome");
    for (const [i, order] of orders.entries()) {
      await wait(() => choice("bs_a_hi").isVisible(), `customer ${i + 1} arrives`);
      assert.equal(await page.locator(".barista-counter").innerText(), `${words.customer} ${i + 1} ${words.of} 6`);
      await press(choice("bs_a_hi"));

      if (i < 4) {
        for (const [j, [row, id]] of order.entries()) {
          const item = chip(row, id);
          await wait(async () => {
            const s = await state();
            return s?.step === "order" && s.piece === j
              && await item.and(page.locator('[aria-disabled="false"]')).isVisible();
          }, `piece ${j + 1} of order ${i + 1}`);
          assert.equal(await page.locator(".barista-chip-glow").count(), i < 2 ? 1 : 0);
          await press(item);
        }
        await wait(() => enabledGive.isVisible(), "the last spoken piece finishes before serving");
      } else {
        await wait(() => tray.locator(".barista-row-active [aria-disabled=false][data-chip]").first().isVisible(), "whole-order choices open during speech");
        const sizeTab = tray.locator('[data-row="size"] .barista-row-label');
        await press(sizeTab);
        const rowStays = () => sizeTab.getAttribute("aria-pressed");
        await wait(() => enabledGive.isVisible(), `order ${i + 1} plays back to back`);
        assert.equal(await rowStays(), "true", "the next spoken piece preserves the manually opened row");
        assert.deepEqual(await page.locator(".barista-row").evaluateAll((rows) => rows.map((row) => row.dataset.row)),
          ["size", "drink", "milk", "extras", "dine"]);
        assert.equal(await page.locator(".barista-cue, .barista-order-text").count(), 0);
        if (i === 4) {
          await press(page.getByRole("button", { name: words.hear, exact: true }));
          await wait(async () => (await state())?.step === "order", "the full order replays");
        }
        const text = page.locator(".barista-order-text");
        const lines = text.locator("li");
        await press(page.getByRole("button", { name: words.show }));
        await wait(() => lines.first().isVisible(), "revealed order appears");
        await wait(() => enabledGive.isVisible(), "the tray returns with the revealed order");
        assert.equal(await rowStays(), "true", "the row stays put through replay");
        const revealed = await lines.evaluateAll((rows, [target, gloss]) => rows.map((row) => [
          row.querySelector(`span[lang="${target}"]`).innerText,
          row.querySelector(`small[lang="${gloss}"]`)?.innerText ?? "",
        ]), [targetLang, glossLang]);
        if (ltLayer) {
          // the Lithuanian glosses come from the es-lt tables: same Spanish, a Lithuanian gloss on every piece
          assert.deepEqual(revealed.map(([target]) => target), revealedOrders[i - 4].map(([target]) => target));
          assert(revealed.every(([, gloss]) => gloss && !/[a-z]+ please/i.test(gloss)), JSON.stringify(revealed));
        } else assert.deepEqual(revealed, revealedOrders[i - 4]);
        const textFits = await text.evaluate((list) => {
          const bounds = list.getBoundingClientRect();
          const tray = document.querySelector(".barista-tray").getBoundingClientRect();
          list.scrollTop = list.scrollHeight;
          const last = list.lastElementChild.getBoundingClientRect();
          list.scrollTop = 0;
          return {
            clearOfTray: bounds.top >= 0 && bounds.bottom <= innerHeight && (bounds.bottom <= tray.top || bounds.right <= tray.left),
            scrollsToLastLine: last.bottom <= bounds.bottom + 1,
            fitsWidth: list.scrollWidth <= list.clientWidth + 1,
          };
        });
        assert(textFits.clearOfTray && textFits.scrollsToLastLine && textFits.fitsWidth, JSON.stringify(textFits));
        if (width === 390 && height === 664) {
          await step();
          const face = await page.evaluate(() => {
            const { game } = window.__ew;
            const { ch } = game.modes.get("barista").run.customer;
            const screenY = (scale) => (1 - ch.root.position.clone().setY(ch.height * scale).project(game.rig.cam).y) * innerHeight / 2;
            return { top: screenY(1.07), bottom: screenY(0.82), panel: document.querySelector(".barista-bottom").getBoundingClientRect().top };
          });
          assert(face.bottom - face.top >= 44 && face.top > 54 && face.bottom < face.panel,
            `the customer's head remains readable above the order: ${JSON.stringify(face)}`);
        }
        if (es && i === 4) {
          const sentence = await page.evaluate(async () => {
            const { shift, cafe } = window.__ew.game.modes.get("barista").run;
            const { baristaPieceLine } = await import("/src/game/barista/menu.ts");
            return baristaPieceLine(cafe, shift.order.pieces[0], shift.order.gender).sentence;
          });
          const book = page.locator(".barista-listen-actions .phrase-chooser");
          await activatePhraseControl(page, book.locator("summary"), phone);
          const selector = book.getByRole("combobox");
          await selector.selectOption({ label: sentence.en });
          assert.equal(await book.locator(`small[lang="${glossLang}"]`).textContent(), sentence.nat);
          orderCard = await checkManualSave(page, book.locator("[data-phrase-save]"), phone, sentence.en, cafe, state);
          assertSavedSentence(orderCard, sentence, cafe);
          await activatePhraseControl(page, book.locator("summary"), phone);
          assert(await enabledGive.isVisible(), "saving expanded order text leaves Give available");
        }
        for (const [row, id] of order) await selectChip(row, id);
        if (phone && height <= 664) {
          const book = tray.locator(".phrase-chooser summary");
          await press(book);
          const panel = tray.locator(".phrase-chooser-panel");
          await panel.waitFor({ state: "visible" });
          await step(1);
          assert(await give.isEnabled());
          const targets = await panel.evaluate((node) => {
            const hit = (element) => {
              const r = element.getBoundingClientRect();
              const target = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
              return { hit: r.width >= 44 && r.height > 0 && element.contains(target),
                bounds: r.toJSON(), target: target?.className };
            };
            const handle = document.querySelector(".barista-drag");
            const cue = handle.querySelector("i").getBoundingClientRect();
            return {
              chooser: hit(node.querySelector("select")), footer: hit(document.querySelector(".barista-give button")),
              drag: hit(handle), summary: hit(node.closest("details").querySelector("summary")),
              chevron: { hit: handle.contains(document.elementFromPoint(cue.x + cue.width / 2, cue.y + cue.height / 2)),
                bounds: cue.toJSON() },
            };
          });
          await shot(i === 5 ? "walter-glass-and-chooser" : "reveal-and-chooser", 0);
          assert(Object.values(targets).every(({ hit }) => hit), JSON.stringify(targets));
          await press(book);
        }
        assert.deepEqual(await chipProblems(), [], "every chip remains on the tray with the transcript open");
      }

      if (i === 0) {
        const fixedGlosses = glossLang === "lt" ? ["čia", "išsinešti", "be pieno"] : ["for here", "to go", "no milk"];
        for (const [[row, id], expected] of [
          [["dine", "here"], fixedGlosses[0]],
          [["dine", "togo"], fixedGlosses[1]],
          [["milk", "none"], fixedGlosses[2]],
        ]) {
          assert.equal(await chip(row, id).locator(`small[lang="${glossLang}"]`).textContent(), expected);
        }
        if (phone) await openRow("drink");
        await step();
        const layout = await page.evaluate(() => {
          const { game } = window.__ew;
          const mode = game.modes.get("barista");
          const { customer, serving, mia, props } = mode.run;
          const { cam, stage } = game.rig;
          const tray = document.querySelector(".barista-tray").getBoundingClientRect();
          const pixel = (p) => {
            const q = p.project(game.rig.cam);
            return { x: (1 + q.x) * innerWidth / 2, y: (1 - q.y) * innerHeight / 2 };
          };
          const ray = game.raycaster;
          const { far, near } = ray;
          const openSightline = (target) => {
            const direction = target.clone().sub(cam.position);
            ray.near = 0.1;
            ray.far = direction.length() - 0.05;
            ray.set(cam.position, direction.normalize());
            return ray.intersectObjects([props.root, mia.ch.root, game.player.root], true).length === 0;
          };
          const clear = [0.68, 0.91].every((y) =>
            openSightline(customer.ch.root.position.clone().setY(customer.ch.height * y)))
            && openSightline(serving.position.clone().setY(serving.position.y + 0.18));
          Object.assign(ray, { far, near });
          const drinkRow = document.querySelector('[data-row="drink"] .barista-chips');
          const bubble = document.querySelector(".barista-cue")?.getBoundingClientRect();
          const face = pixel(customer.ch.root.position.clone().setY(customer.ch.height * 0.91));
          return {
            tray: tray.top,
            clear,
            cameraPitch: Math.asin(cam.position.clone().sub(stage.look).normalize().y) * 180 / Math.PI,
            drinkCount: drinkRow.children.length,
            drinkRowFits: drinkRow.scrollWidth <= drinkRow.clientWidth + 1,
            shoulder: pixel(game.player.root.position.clone().setY(game.player.height * 0.85)),
            freeBottom: document.querySelector(".barista-bottom").getBoundingClientRect().top,
            customerFacesBarista: Math.cos(customer.ch.root.rotation.y) < -0.99 && customer.ch.root.position.z > -2.6,
            face,
            bubbleClearsFace: !bubble || face.x < bubble.left || face.x > bubble.right,
            mia: pixel(mia.ch.root.position.clone().setY(mia.ch.height * 0.91)),
            cup: pixel(serving.position.clone()),
            rim: Math.abs(pixel(serving.position.clone().add({ x: 0.145, y: 0.284, z: 0 })).x
              - pixel(serving.position.clone().add({ x: -0.145, y: 0.284, z: 0 })).x),
          };
        });
        assert.deepEqual(await chipProblems(), [], "every chip is a 44px target inside the tray with unbroken words");
        assert(layout.customerFacesBarista && layout.clear && layout.bubbleClearsFace, JSON.stringify(layout));
        assert(layout.cameraPitch >= 25 && layout.cameraPitch <= 30, JSON.stringify(layout));
        assert(Math.abs(layout.mia.x - layout.face.x) >= Math.min(width, height) * 0.15, JSON.stringify(layout));
        assert(layout.shoulder.x < Math.min(layout.face.x, layout.cup.x) && layout.shoulder.y > layout.face.y, JSON.stringify(layout));
        assert.equal(layout.drinkCount, es ? 7 : 8);
        assert(layout.drinkRowFits && layout.face.y < layout.cup.y, JSON.stringify(layout));
        for (const { x, y } of [layout.face, layout.cup, ...(!phone ? [layout.mia] : [])]) {
          assert(x > 0 && x < width && y > 54 && y < layout.freeBottom - 12 && y < layout.tray, JSON.stringify(layout));
        }
        assert(layout.rim >= 30, JSON.stringify(layout));
        await shot("building");
        await activatePhraseControl(page, trayOpener, phone);
        const panel = trayBook.locator(".phrase-chooser-panel");
        const select = panel.getByRole("combobox");
        await select.waitFor({ state: "attached" });
        const visibleChips = await tray.locator(`[data-chip] span[lang="${targetLang}"]`).allTextContents();
        assert.deepEqual(await select.locator("option").allTextContents(), [...new Set(visibleChips)]);
        const targetChip = es ? chip("drink", "horchata") : chip("dine", "here");
        const target = await targetChip.locator(`span[lang="${targetLang}"]`).textContent();
        const helper = await targetChip.locator("small").textContent();
        await select.selectOption({ label: target });
        assert.equal(await panel.locator(`small[lang="${glossLang}"]`).textContent(), helper);
        const fitsChooser = () => panel.evaluate((element) => {
          const box = element.getBoundingClientRect();
          const button = document.querySelector(".barista-give button");
          const r = button.getBoundingClientRect();
          const separates = box.right <= r.left || box.bottom <= r.top;
          return separates && box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight
            && button.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
        });
        assert(await give.isEnabled() && await fitsChooser());
        if (phone && height === 844) {
          await page.setViewportSize({ width: 844, height: 390 });
          assert(await fitsChooser(), "the open list clears Give in landscape");
          await page.setViewportSize({ width, height });
        }
        const snapshot = () => tray.evaluate((element) => {
          const row = element.querySelector(".barista-row-active").dataset.row;
          const page = Number(element.dataset.page);
          return { state: window.__ew.barista.state(), row, page, chips: [...element.querySelectorAll("[data-chip]")]
            .map((item) => [item.dataset.chip, item.getAttribute("aria-pressed")]) };
        });
        manualTrayCard = await checkManualSave(page, panel.locator("[data-phrase-save]"), phone, target, cafe, snapshot);
        assert.equal(manualTrayCard.lt, helper);
        if (es) {
          await select.selectOption({ label: "Para aquí" });
          fixedCard = await checkManualSave(page, panel.locator("[data-phrase-save]"), phone, "Para aquí", cafe, snapshot);
          assert.equal(fixedCard.lt, fixedGlosses[0]);
        }
        await activatePhraseControl(page, trayOpener, phone);

        await selectChip("size", "large");
        await press(give);
        await wait(() => heard("bs_c_sorry"), "customer apologizes for the wrong size");
        await wait(async () => (await state())?.step === "correction" && await chip("size", "medium").getAttribute("aria-disabled") === "false"
          && await chip("size", "medium").evaluate((el) => el.classList.contains("barista-chip-glow")), "recorded size repeats and the correction glows");
        assert.equal((await state()).wrong, 1);
        assert.equal(await chip("size", "medium").locator(".barista-repair-mark").textContent(), "+");
        assert.equal(await page.locator(".barista-counter .kit-feedback[data-feedback=retry]").count(), 1);
        assert.equal(await chip("size", "medium").getAttribute("aria-pressed"), "false");
        assert.equal(await chip("size", "medium").getAttribute("data-repair"), "add");
        assert.equal(await chip("size", "medium").evaluate((el) => getComputedStyle(el).outlineWidth), "2px");
        assert(await chip("size", "medium").evaluate((el) => {
          const mark = el.querySelector(".barista-repair-mark").getBoundingClientRect();
          const label = el.querySelector("span[lang]").getBoundingClientRect();
          const keyboard = el.querySelector("kbd")?.getBoundingClientRect();
          return mark.bottom <= label.top && (!keyboard || keyboard.right < mark.left);
        }), "the correction marker clears the word and key hint");
        await shot("wrong");
        await press(chip("size", "medium"));
        assert.equal(await page.locator("[data-repair]").count(), 0, "one correct tap clears the add marker");
        await wait(() => enabledGive.isVisible(), "the size repair finishes once");
        const extra = chip("extras", "iced");
        const selectedFill = async () => extra.evaluate((el) => getComputedStyle(el).backgroundColor);
        await selectChip("extras", "iced");
        const fill = await selectedFill();
        await press(give);
        await wait(async () => (await state())?.wrong === 2 && (await state())?.step === "correction"
          && await extra.getAttribute("aria-disabled") === "false",
          "the requested order is repeated and the extra can be removed");
        assert.equal(await extra.locator(".barista-repair-mark").textContent(), "−");
        assert.equal(await extra.getAttribute("data-repair"), "remove");
        assert.equal(await extra.getAttribute("aria-pressed"), "true");
        assert.equal(await selectedFill(), fill, "removal cue preserves the selected fill");
        assert.equal(await extra.evaluate((el) => getComputedStyle(el).outlineWidth), "2px");
        await press(extra);
        assert.equal(await extra.getAttribute("aria-pressed"), "false");
        assert.equal(await page.locator("[data-repair]").count(), 0, "one correct tap clears the remove marker");
        await wait(() => enabledGive.isVisible(), "the extras repair finishes once");
        await step();
      }

      if (i === 3) {
        assert.equal(await page.locator('[data-row="milk"]').count(), 0);
        await activatePhraseControl(page, trayOpener, phone);
        const list = trayBook.getByRole("combobox");
        await list.waitFor({ state: "attached" });
        const labels = await list.locator("option").allTextContents();
        assert(!labels.includes(es ? "Sin leche" : "No milk"));
        assert(labels.includes(es ? "Para aquí" : "For here"));
        await activatePhraseControl(page, trayOpener, phone);
      }
      if (i === 2) {
        assert.equal(await page.evaluate(() => {
          const { serving } = window.__ew.game.modes.get("barista").run;
          return !!serving.getObjectByName("barista-served-pastry") && !serving.getObjectByName("barista-pastry-box");
        }), true);
        await shot("croissant");
      }
      if (i === 4) await shot("fifth-serving");
      if (i === 5) {
        await selectChip("milk", "whole");
        await press(give);
        const oat = chip("milk", "oat");
        await wait(async () => (await state())?.step === "correction"
          && (await oat.getAttribute("aria-disabled")) === "false", "Walter identifies the milk while the repair is open");
        assert.equal(await oat.getAttribute("data-repair"), "add");
        await shot("walter-milk-repair", 0);
        await press(oat);
        await wait(() => enabledGive.isVisible(), "Walter's milk repair completes");
        await shot("walter-iced-oat");
      }
      if (i === 0 || i === 2 || i >= 4) await shot(`order-${i + 1}-ready`, 1);
      await step(1);
      const beforeHandover = await cameraState();
      assert(beforeHandover.clearance >= 12, JSON.stringify(beforeHandover));
      await page.evaluate(() => {
        window.__workingServing = window.__ew.game.modes.get("barista").run.serving;
      });
      if (i === 2 || i === 5) {
        await dragServing(page, phone, step, (name, frames) => shot(`order-${i + 1}-${name}`, frames));
        await shot(i === 5 ? "walter-glass-pass" : "player-pass", 0);
      } else if (i === 1 && !phone) {
        await page.keyboard.press("Enter");
      } else await press(give);
      await wait(() => page.evaluate(() => window.__ew.game.modes.get("barista").run.contact),
        `order ${i + 1} reaches the customer's hand`);
      assert(await page.evaluate((pastry) => {
        const { serving, customer } = window.__ew.game.modes.get("barista").run;
        const offset = serving.position.clone().set(-0.135, 0.18, 0.018);
        const hand = customer.ch.rightHand.getWorldPosition(offset.clone());
        return serving === window.__workingServing && customer.serving === serving
          && serving.position.clone().add(offset).distanceTo(hand) < 0.001
          && (!pastry || (serving.getObjectByName("barista-pastry-box")?.visible
            && serving.getObjectByName("barista-served-pastry")?.visible));
      }, i === 2 || i === 4), "the customer collects the exact serving that was built");
      await shot(`order-${i + 1}-collection`, 0);
      const landing = await cameraState();
      assert.deepEqual(landing.pose, beforeHandover.pose, "the camera stays on the order axis");
      assert.deepEqual(landing.lens, beforeHandover.lens, "the order framing holds through collection");
      assert(landing.rim >= 30 && landing.face.x > 0 && landing.face.x < width && landing.face.y > 54
        && landing.cup.x > 0 && landing.cup.x < width && landing.cup.y > landing.face.y
        && landing.cup.y < height * 0.78, JSON.stringify(landing));
      const priceLine = choice(`bs_a_price_${i + 1}`);
      await wait(() => priceLine.isVisible(), "the till presents the price");
      assert.equal(await page.locator(".barista-price span").innerText(), words.price);
      assert.equal(await page.locator(".barista-price strong").innerText(), prices[i]);
      await shot(`order-${i + 1}-payment`, 0);
      assert.deepEqual((await cameraState()).lens, beforeHandover.lens, "the order framing holds at payment");
      await press(priceLine);
      await wait(() => choice("bs_a_welcome").isVisible(), "customer says thanks and learner can reply");
      assert.equal(await page.evaluate(() => !!window.__ew.game.modes.get("barista").run.customer.leaving), i > 0);
      if (i === 0 || i === 1) await press(choice("bs_a_welcome"));
      else assert.equal(await page.locator(".barista-price").count(), 0, "payment clears the till while courtesy is optional");
    }

    const card = page.locator(".mode-score-card");
    await wait(() => card.isVisible(), "score card opens");
    await step();
    assert(await card.evaluate((el) => {
      const { game } = window.__ew;
      const { mia, customer } = game.modes.get("barista").run;
      const face = mia.ch.root.position.clone().setY(mia.ch.height * 0.91).project(game.rig.cam);
      const faceY = (1 - face.y) * innerHeight / 2;
      return mia.ch === window.__originalMia && mia.path.length === 0 && customer.leaving
        && Math.abs(face.x) < 0.5 && faceY > 55 && faceY + 32 < el.getBoundingClientRect().top;
    }), "the barista steps to the counter above the score card");
    assert.equal(await card.locator("h2").innerText(), words.title);
    assert.deepEqual((await card.locator("dd").allTextContents()).slice(0, 2), ["6/6", "4/6"]);
    assert.equal(await card.locator("dd .kit-feedback[data-feedback=retry]").innerText(), "4/6");
    if (es) assert.equal(await card.locator("dd").nth(2).innerText(), "30", "manual saves leave the recorded shift award count intact");
    const review = card.locator(".phrase-review-row");
    await review.getByRole("combobox").selectOption({ label: manualTrayCard.en });
    assert.equal(await review.locator(`small[lang="${glossLang}"]`).textContent(), manualTrayCard.lt);
    assert.deepEqual(await cardsFor(page, manualTrayCard.en), [manualTrayCard]);
    for (const saved of [fixedCard, orderCard].filter(Boolean)) {
      await review.getByRole("combobox").selectOption({ label: saved.en });
      assert.equal(await review.locator(`small[lang="${glossLang}"]`).textContent(), saved.lt);
      assert.deepEqual(await cardsFor(page, saved.en), [saved]);
    }
    assert(await page.evaluate(({ key, cardLines }) => {
      const cards = JSON.parse(localStorage.getItem(key) ?? "null")?.cards ?? [];
      return cardLines.every((en) =>
        cards.some((card) => card.situationId === "s72-cafe" && card.sentence.en === en));
    }, { key: `${storage}-cards-v1`, cardLines }), "recorded pieces and learner lines become phrase cards");
    await shot("score");
    if (audible) {
      const { sound, ...audioClock } = await page.evaluate(() => window.__baristaRecording.stop());
      assert(sound.length > 0 && audioClock.contexts > 0, "the shift captures the game audio bus");
      await writeFile(join(dir, "barista-sound.webm"), Buffer.from(sound, "base64"));
      await writeFile(join(dir, "barista-sound.json"), JSON.stringify(audioClock, null, 2));
    }
    await press(card.getByRole("button", { name: words.done }));
    await wait(() => page.evaluate(() => !window.__ew.game.transitioning), "exit fade finishes on stepped frames", 12);
    assert(await page.locator(".minimap").isVisible(), "closing restores the town HUD");
    assert(await page.evaluate(() => {
      const { game, barista } = window.__ew;
      const player = game.player.root, mia = window.__originalMia.root;
      return barista.state() === null && game.rig.mode === "interior" && game.rig.cam.zoom === 1
        && player.visible && player.position.z > -2.6 && Math.abs(mia.position.x + 1.2) < 0.01
        && Math.abs(mia.position.z + 4.2) < 0.01 && mia.visible;
    }), "Baigti restores the player, Mia, and the café camera");

    if (!phone) {
      await page.evaluate((id) => window.__ew.game.startScenario(id), cafe);
      const start = page.locator(".scene-start");
      await wait(() => start.isVisible(), "the café scene card opens");
      await press(start);
      await page.evaluate(() => {
        const { audio, store } = window.__ew;
        audio.stop();
        store.getState().setConv({ phase: "ended", completed: true });
      });
      await press(page.locator(".ended-box").getByRole("button", { name: words.start }));
      await wait(() => choice("bs_a_hi").isVisible(), "the A3 payoff launches the shift directly");
      await page.keyboard.press("1");
      await wait(() => chip("drink", "latte").and(page.locator('[aria-disabled="false"]')).isVisible(), "keyboard accepts the greeting");
      await page.keyboard.press("1");
      await wait(async () => (await state())?.piece === 1, "keyboard selects a chip in the active row");
      await press(page.getByRole("button", { name: words.exit }));
      await wait(() => page.locator(".minimap").isVisible(), "exit works during an order");
      await wait(() => page.evaluate(() => !window.__ew.game.transitioning), "exit fade finishes");
      assert(await page.evaluate(() => window.__ew.barista.start()), "developer API starts the shift");
      await wait(() => choice("bs_a_hi").isVisible(), "developer API reaches the first learner turn");
      assert.equal(await review.count(), 0);
      assert.deepEqual(await cardsFor(page, manualTrayCard.en), [manualTrayCard]);
    }
    assert.deepEqual(errors, []);
    console.log("ok", label, dir);
    await ctx.close();
  }
} finally {
  await browser.close();
}
