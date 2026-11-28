import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const sitId = "s84-date";
const storage = process.env.WORLD_STORAGE || "english-world";
assert(["english-world", "puerto-colibri"].includes(storage), `Unknown WORLD_STORAGE: ${storage}`);
const pc = storage === "puerto-colibri";
const learner = pc ? process.env.WORLD_LEARNER || "en" : "lt";
assert(["en", "lt"].includes(learner), `Unknown WORLD_LEARNER: ${learner}`);
const layer = pc ? `pc-${learner}` : "mh-lt";
const url = process.env.WORLD_TEST_URL || "http://127.0.0.1:8176";
const shots = path.resolve(process.env.WORLD_SHOTS || fileURLToPath(new URL(`../../.b29/shots/${layer}`, import.meta.url)));
const seed = pc ? 1 : 3;
const viewports = [
  { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true },
  { viewport: { width: 1280, height: 800 } },
];

const progress = {
  version: 1,
  profile: {
    name: "Test", gender: "m", lookId: "m1", datePartner: "emma",
    look: { skin: "#f2d3bd", hair: { style: "short", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" },
  },
  settings: {
    v: 6, play: "light", scenes: true, volume: 0, sounds: 0,
    hintsOpen: false, sayLt: true, sayIpa: false, phoneCalls: false, textMessages: false,
  },
  sits: {}, phrases: {}, seenIntro: {}, started: 1, coach: { done: true, run: true, view: true },
};

// Most turns use the first example in the guide. These choices steer the date
// toward the check game and the requested exchanges. PC's check result has no example.
const answers = pc ? {
  looking_for: "Vamos a ver qué pasa.",
  check_reach: "Sí.",
  check_offer: "¿Un volado?",
  check_counter: "¿Un volado?",
  check_under: "Mejor la dividimos.",
  check_result: "Gracias.",
  closing: "¡Te escribo! ¡Buenas noches!",
} : {
  awkward_pause: "I practiced saying hello.",
  spicy_red_flag: "I take forever to text back.",
  looking_for: "Let's see where it goes.",
  check_negotiation: "Let's play for it.",
  check_counter: "Rock, paper, scissors?",
  check_tie: "Let's just split it.",
  day: "Saturday works for me!",
  closing: "I will! Good night!",
};

// Capture the first turn matching each beat. Use the actual step in the filename.
const beats = [
  /^greet_/, /^food_order$/, /^topic_(job|hobby|travel|music)$/, /^lightning_/,
  /^mishap_/, /^awkward_pause$/, /^spicy_/, /^looking_for$/, /^dessert$/,
  /^check_(throw|coin)$/, /^outside$/, /^(again|again_wait|again_coffee|ending_wait|ending_coffee)$/, /^end-card$/,
];

async function film(page, label, touch) {
  const press = (button) => touch ? button.tap() : button.click();
  const hintToggle = page.locator(".convo .hint-toggle");
  const continueButton = page.locator(".audio-recovery button.link-btn").last();
  const input = page.locator(".typebox input");
  const captured = new Set();

  await page.addInitScript(({ key, progress, sitId, seed }) => {
    sessionStorage.setItem("ew-play-now", "1");
    localStorage.setItem(key, JSON.stringify(progress));
    localStorage.setItem(key.replace("-progress-v1", "-variety"), "default");
    window.SpeechRecognition = window.webkitSpeechRecognition = undefined;
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: undefined });

    // Conversation seeds its PRNG from the low 32 bits of Date.now() in its constructor.
    const now = Date.now.bind(Date);
    const period = 2 ** 32;
    Date.now = () => {
      const game = window.__ew?.game;
      const time = now();
      return game?.lastScenario === sitId && !game.activeSession ? Math.floor(time / period) * period + seed : time;
    };
  }, { key: `${storage}-progress-v1`, progress, sitId, seed });

  await page.goto(url, { waitUntil: "domcontentloaded" });
  assert.equal(await page.locator("html").getAttribute("lang"), learner, `${layer}: check the server's learner layer`);
  const date = page.locator(`.lh-card[data-sit="${sitId}"]`).first();
  await date.waitFor({ timeout: 60_000 });
  await press(date);
  await press(page.locator(".convo .scene-start"));

  async function capture(step) {
    const beat = beats.findIndex((pattern) => pattern.test(step));
    if (beat < 0 || captured.has(beat)) return;
    const stem = `${label}-${String(beat + 1).padStart(2, "0")}-${step}`;
    const save = (suffix = "") => page.screenshot({ path: path.join(shots, `${stem}${suffix}.png`), animations: "disabled" });
    await page.waitForFunction(() => {
      const image = document.querySelector(".scene-backdrop img.on");
      return image?.complete && image.naturalWidth > 0;
    });
    await page.locator(".yt-scroll").evaluateAll((panels) => panels.forEach((panel) => { panel.scrollTop = 0; }));
    await save();
    if (await hintToggle.isVisible()) {
      await press(hintToggle);
      // The panel scrolls independently. Bring a gloss into view on the phone.
      await page.locator(".hints .hint-row .lt:visible").first().scrollIntoViewIfNeeded();
      await save("-hints");
      await press(hintToggle);
    }
    captured.add(beat);
  }

  let continued = null;
  for (;;) {
    const ready = await page.waitForFunction((lastContinued) => {
      const conv = window.__ew.store.getState().conv;
      if (document.querySelector(".convo[data-phase='ended'] .ended-box")) return { ended: true };
      if (document.querySelector(".convo[data-phase='you'] .typebox input:enabled")) return { ended: false };
      const button = document.querySelector(".audio-recovery button.link-btn:last-child");
      if (conv.speaking !== null && conv.speaking !== lastContinued && button?.getClientRects().length) {
        return { continueLine: conv.speaking };
      }
    }, continued);
    const action = await ready.jsonValue();
    await ready.dispose();
    if (action.continueLine !== undefined) {
      await press(continueButton);
      continued = action.continueLine;
      continue;
    }
    if (action.ended) break;

    const turn = await page.evaluate(() => {
      const { game, store } = window.__ew;
      const engine = game.activeSession.conv;
      const { transcript, stepId } = store.getState().conv;
      const before = transcript.at(-1)?.id ?? -1;
      const lastReply = transcript.findLastIndex((line) => line.who === "you");
      const partner = transcript.slice(lastReply + 1).filter((line) => line.who === "npc")
        .map((line) => line.sentence.en).join(" / ");
      return { step: engine.pending?.id ?? engine.effectiveStep()?.id ?? stepId, before, partner };
    });
    assert(turn.step, `${label}: learner turn has no step ID`);
    await capture(turn.step);

    // Extract only the target-language text nodes, excluding glosses and word-tip markers.
    const model = page.locator(".guide-examples:not(.guide-frames) .gx-text .il").first();
    const answer = answers[turn.step] ?? await model.locator(".u > .en").evaluateAll((units) =>
      units.map((unit) => unit.firstChild?.textContent ?? "").join(" ").trim());
    assert(answer && !answer.includes("…"), `${label} ${turn.step}: no complete answer in the guide`);
    await input.fill(answer);
    console.log(`${label} ${turn.step} | ${JSON.stringify(turn.partner)} | ${JSON.stringify(answer)}`);
    await press(page.locator(".typebox button[type=submit]"));
    const accepted = await page.evaluate((before) => {
      const line = window.__ew.store.getState().conv.transcript.find((row) => row.id > before && row.who === "you");
      return line?.via === "typed" && line.understood;
    }, turn.before);
    assert(accepted, `${label} ${turn.step}: game did not understand ${JSON.stringify(answer)}`);
  }

  assert(await page.evaluate((id) => {
    const { conv, progress } = window.__ew.store.getState();
    return conv.sitId === id && conv.completed && progress.sits[id]?.completions === 1;
  }, sitId), `${label}: the date ended without an agreed second date`);
  await capture("end-card");
  assert.equal(captured.size, beats.length, `${label}: missing shots for ${beats.filter((_, i) => !captured.has(i)).join(", ")}`);
}

const { chromium } = await import(process.env.WORLD_PLAYWRIGHT_MODULE || "playwright");
await mkdir(shots, { recursive: true });
const deadline = Date.now() + 6 * 60_000;
const browser = await chromium.launch({
  channel: process.env.WORLD_BROWSER_CHANNEL || "chromium", headless: true, args: ["--mute-audio"],
});
let fail;
const failure = new Promise((_, reject) => { fail = reject; });
const timer = setTimeout(() => fail(new Error("s84-date film did not finish both viewports within six minutes")), deadline - Date.now());
try {
  await Promise.race([failure, (async () => {
    for (const options of viewports) {
      const { width, height } = options.viewport;
      const label = `${width}x${height}`;
      const context = await browser.newContext({ ...options, serviceWorkers: "block", reducedMotion: "reduce" });
      const page = await context.newPage();
      page.on("pageerror", (error) => fail(new Error(`${layer} ${label}: page error`, { cause: error })));
      // Use the app's Continue reading path for every line, without depending on recorded or OS voices.
      await context.route(/\/audio[^/]*\/(?:manifest|repair-versions)\.json(?:\?|$)/, (route) =>
        route.fulfill({ json: {}, headers: { "access-control-allow-origin": "*" } }));
      await film(page, label, options.hasTouch);
      await context.close();
    }
  })()]);
} finally {
  clearTimeout(timer);
  await browser.close();
}
console.log(`Completed ${sitId} for ${layer} in both viewports. PNGs in ${shots}`);
