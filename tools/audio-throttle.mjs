// Usage: node tools/audio-throttle.mjs <devUrl> <outdir> <label> [phone|computer] [storage]
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const [base, out, label, device = "computer", storage = "puerto-colibri"] = process.argv.slice(2);
const way = process.env.WORLD_AUDIO_THROTTLE_WAY || "phrases";
if (!base || !out || !label || !["phone", "computer"].includes(device) || !["words", "phrases"].includes(way) || !process.env.WORLD_PLAYWRIGHT_MODULE) {
  throw new Error("Set WORLD_PLAYWRIGHT_MODULE and pass <devUrl> <outdir> <label> [phone|computer] [storage]. WORLD_AUDIO_THROTTLE_WAY can be phrases or words.");
}
const { chromium } = await import(process.env.WORLD_PLAYWRIGHT_MODULE);
const phone = device === "phone";
const viewport = phone ? { width: 390, height: 844 } : { width: 1280, height: 800 };
const url = new URL(base);
url.searchParams.set("audioDebug", "1");
const moduleBase = new URL(url);
if (!moduleBase.pathname.endsWith("/")) moduleBase.pathname += "/";
const mp3 = /\/audio(?:-v2|-es)?\/[^/?]+\.mp3(?:\?|$)/i;
const finished = { visits: 1, completions: 1, used: [], twists: [], memory: {} };
const progress = {
  version: 1,
  profile: { name: "Test", surname: "Tester", gender: "f", lookId: "f1",
    look: { skin: "#f2d3bd", hair: { style: "short", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" } },
  settings: { v: 6, play: "town", quality: phone ? "low" : "high", scenes: false, volume: 0.9, sounds: 0, cameraFollow: true },
  sits: { "s65a-passport": finished, "s65b-baggage": finished, "s66-taxi": finished },
  phrases: {}, seenIntro: {}, started: 1, coach: { done: true, run: true, view: true },
};
const places = {
  road: { zone: "town", x: -40, z: -13.65, rot: 0 },
  sea: { zone: "town", x: 42, z: -73.8, rot: Math.PI },
};

async function reachBriefing(page, game, deadline) {
  const sea = game === "sea";
  const wait = async (stage, predicate, arg) => {
    try { await page.waitForFunction(predicate, arg, { polling: 100, timeout: Math.max(1, deadline - Date.now()) }); }
    catch (error) { throw new Error(`${stage}: ${error.message}`, { cause: error }); }
  };
  await page.evaluate(() => {
    const ew = window.__ew;
    ew.coach?.finish?.();
    ew.store.getState().setHud({ panel: null });
  });
  if (sea) {
    await page.keyboard.down("ArrowUp");
    try {
      await wait("swim to boat", () => {
        const { game, store } = window.__ew;
        return game.swimming && game.nearest?.id === "lancha-afloat-3" && store.getState().hud.prompt?.kind === "boat";
      });
    } finally { await page.keyboard.up("ArrowUp"); }
    await page.keyboard.press("e");
    await wait("board sea", () => { const state = window.__ew.sea(); return state.town?.phase === "on" && state.ready; });
    await page.evaluate(() => {
      const ew = window.__ew, state = ew.sea();
      if (!ew.seaPlaceBoat(state.town.x, state.edge + 34)) throw new Error("Could not place boat inside the edge");
    });
  } else {
    await page.evaluate(() => {
      const ew = window.__ew, { x, z, outward } = ew.road.state().exit;
      const ride = ew.game.rides.find("park");
      const start = { x: x - Math.sin(outward) * 19, z: z - Math.cos(outward) * 19, rot: outward };
      ew.game.rides.resetPosition(ride, start);
      ew.game.placeOnFoot(start.x - Math.cos(outward) * 2, start.z + Math.sin(outward) * 2, outward);
      if (!ew.game.boardRide(ride)) throw new Error("Could not board the park convertible");
    });
    await wait("board road", () => {
      const ew = window.__ew, state = ew.road.state();
      return state.requested && state.ready && ew.game.rides.phase === "on";
    });
  }
  const stick = phone && !sea;
  const joystick = (value) => page.evaluate(y => window.__ew.game.setJoystick(0, y), value);
  if (stick) await joystick(1);
  else await page.keyboard.down("ArrowUp");
  try {
    await wait("reach briefing", sea => (sea ? window.__ew.sea() : window.__ew.road.state()).phase === "briefing", sea);
  } finally {
    if (stick) await joystick(0);
    else await page.keyboard.up("ArrowUp");
  }
}

// Observe both the old media player and the new buffer player through their advancing voice clocks.
// Failed requests and a running AudioContext alone never count as played.
async function installVoiceProbe({ root, game }) {
  const moduleUrl = name => new URL(`src/${name}.ts`, root).href;
  const [{ audioDiagnosticsReport, subscribeAudioDiagnostics }, { loadPhrasePool }, modeStore] = await Promise.all([
    import(moduleUrl("convo/audioDiagnostics")), import(moduleUrl("game/road/phrasePool")),
    import(moduleUrl(`game/${game}/store`)),
  ]);
  const store = game === "road" ? modeStore.useRoad : modeStore.useSea;
  const { phrases = [] } = await loadPhrasePool();
  const cues = new Set(phrases.map(phrase => phrase.pClip));
  const audio = window.__ew.audio;
  const events = [];
  const voices = [];
  let lastSequence = 0, active;
  const capture = () => {
    const report = audioDiagnosticsReport();
    for (const entry of report.events) if (entry.sequence > lastSequence) events.push(entry);
    lastSequence = report.totalEvents;
  };
  capture();
  const unsubscribe = subscribeAudioDiagnostics(capture);
  const sample = () => {
    if (!active) return;
    const { clock, entry } = active;
    if (clock.status === "playing" && clock.currentTime > 0 && entry.delayMs === undefined) {
      entry.delayMs = Math.max(0, performance.now() - entry.began - clock.currentTime * 1000);
    }
    if (clock.status === "ended" || clock.status === "unavailable") finish();
  };
  const finish = () => {
    if (!active) return;
    active.entry.finished = true;
    active = undefined;
  };
  const track = (clock, role, began) => {
    const entry = { role, began, finished: false };
    voices.push(entry);
    active = { clock, entry };
    sample();
  };
  for (const method of ["playGateClip", "playFile"]) {
    if (typeof audio[method] !== "function") continue;
    const play = audio[method].bind(audio);
    audio[method] = (...args) => {
      sample(); finish();
      const began = performance.now();
      const clock = play(...args);
      track(clock, method === "playGateClip" ? args[1] : cues.has(args[0]) ? "cue" : "feedback", began);
      const stop = clock.stop.bind(clock);
      clock.stop = () => { sample(); stop(); sample(); };
      return clock;
    };
  }
  // Legacy word gates return a promise. Their media/buffer diagnostic event identifies a real recording start.
  const play = audio.play.bind(audio);
  audio.play = (...args) => {
    if (!args[3]?.optional) return play(...args);
    sample(); finish();
    const began = performance.now(), baseline = audioDiagnosticsReport().totalEvents;
    const result = play(...args);
    let done = false, completed = false;
    void result.then(value => { completed = value; done = true; }, () => { done = true; });
    const feedback = !!store.getState().feedback;
    track({
      get status() {
        if (done) return completed ? "ended" : "unavailable";
        return events.some(entry => entry.sequence > baseline && ["media.playing", "buffer.playing"].includes(entry.event))
          ? audio.getState() : "loading";
      },
      get currentTime() { return audio.visualElapsed(); },
    }, feedback ? "feedback" : "cue", began);
    return result;
  };
  const timer = setInterval(sample, 20);
  window.__voiceProbe = {
    begin() { sample(); voices.length = 0; events.length = 0; if (active) voices.push(active.entry); },
    finish() { sample(); clearInterval(timer); unsubscribe(); return { voices, events }; },
  };
}

async function run(browser, game, faultRate) {
  const started = Date.now(), deadline = started + 30_000;
  const context = await browser.newContext({ viewport, serviceWorkers: "block",
    ...(phone ? { deviceScaleFactor: 2, isMobile: true, hasTouch: true } : {}) });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  let audioRequests = 0, injectedFailures = 0, retried = 0, seed = 20261129;
  const attempts = new Map(), failureKinds = {};
  const fail = kind => { failureKinds[kind] = (failureKinds[kind] || 0) + 1; };
  try {
    await page.addInitScript(({ key, save, phone }) => {
      localStorage.setItem(key, JSON.stringify(save));
      sessionStorage.setItem("ew-play-now", "1");
      if (!phone && navigator.hardwareConcurrency < 4) Object.defineProperty(navigator, "hardwareConcurrency", { value: 4 });
      let seed = 20261129;
      Math.random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32);
    }, { key: storage + "-progress-v1", save: { ...progress, place: places[game] }, phone });
    page.setDefaultTimeout(30_000);
    await page.goto(url.href, { waitUntil: "domcontentloaded", timeout: 30_000 });
    await page.waitForFunction(game => {
      const ew = window.__ew;
      if (ew?.store.getState().screen !== "play") return false;
      return (game === "sea" ? ew.sea?.() : ew.road.state())?.presented?.scene === "town";
    }, game, { polling: 100, timeout: Math.max(1, deadline - Date.now()) });
    // Invoke the game's unlock from a trusted Playwright key event, before any audio await.
    await page.evaluate(() => document.addEventListener("keydown", () => window.__ew.audio.unlock(), { once: true, capture: true }));
    await page.keyboard.press("Shift");
    await reachBriefing(page, game, deadline);
    await page.evaluate(installVoiceProbe, { root: moduleBase.href, game });
    const wayButton = page.locator(`[data-way="${way}"]`);
    if (phone) await wayButton.tap();
    else await wayButton.click();
    await page.waitForFunction(game => (game === "sea" ? window.__ew.sea() : window.__ew.road.state()).phase === "drive", game,
      { polling: 100, timeout: Math.max(1, deadline - Date.now()) });
    await page.keyboard.press("Shift");

    // Load and enter the mode on the normal network. Only the measured run is throttled.
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false, latency: 400, downloadThroughput: 400_000 / 8, uploadThroughput: 400_000 / 8,
    });
    await page.route(mp3, route => {
      audioRequests++;
      const key = new URL(route.request().url()).pathname.split("/").at(-1);
      if (attempts.has(key)) retried++;
      attempts.set(key, (attempts.get(key) || 0) + 1);
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      if (seed / 2 ** 32 >= faultRate) return route.continue();
      injectedFailures++;
      return route.abort("failed");
    });
    page.on("requestfailed", request => { if (mp3.test(request.url())) fail("network"); });
    page.on("response", response => {
      if (!mp3.test(response.url())) return;
      if (response.status() >= 400) fail(`HTTP-${response.status()}`);
      else if (!/^(audio\/|application\/octet-stream)/i.test(response.headers()["content-type"] || "")) fail("non-audio");
    });
    await page.evaluate(game => {
      window.__voiceProbe.begin();
      window.__answerGateTimer = setInterval(() => {
        const ew = window.__ew, sea = game === "sea";
        const state = sea ? ew.sea() : ew.road.state();
        if (state.right === undefined) return;
        const correct = state.totalGates % 3 !== 1;
        if (sea) ew.seaForceGate(correct);
        else ew.road.forceGate(correct);
      }, 150);
    }, game);
    await delay(60_000);

    const sample = await page.evaluate(game => {
      clearInterval(window.__answerGateTimer);
      const ew = window.__ew, state = game === "sea" ? ew.sea() : ew.road.state();
      return { ...window.__voiceProbe.finish(), gameSeconds: state.elapsed, gatesPassed: state.totalGates, phase: state.phase };
    }, game);
    const played = sample.voices.filter(voice => voice.delayMs !== undefined);
    const cueDelays = played.filter(voice => voice.role === "cue").map(voice => voice.delayMs);
    const summary = {
      game, way, device, faultRate, gameSeconds: sample.gameSeconds, gatesPassed: sample.gatesPassed, phase: sample.phase,
      wallSeconds: Math.round((Date.now() - started) / 1000), cues: sample.voices.filter(voice => voice.role === "cue").length,
      requested: audioRequests, played: played.length,
      failed: sample.voices.filter(voice => voice.finished && voice.delayMs === undefined).length,
      retried, failureKinds,
      maxCueToVoiceMs: cueDelays.length ? Math.round(Math.max(...cueDelays)) : null, audioRequests, injectedFailures,
    };
    console.log(`${label} ${game} ${Math.round(faultRate * 100)}% faults | requested ${summary.requested} / played ${summary.played} / failed ${summary.failed} / retried ${summary.retried} | max cue-to-voice ${summary.maxCueToVoiceMs ?? "n/a"} ms`);
    await writeFile(join(out, `${label}-${game}-${faultRate ? "faults" : "throttle"}.json`), JSON.stringify({ ...summary, events: sample.events, voices: sample.voices, pageErrors }, null, 2) + "\n");
    if (!summary.cues) throw new Error("No gate cues recorded during the run");
    if (!summary.played) throw new Error(`No advancing voice playback: ${JSON.stringify(failureKinds)}`);
  } catch (error) {
    const state = await page.evaluate(game => {
      const ew = window.__ew;
      return ew && (game === "sea" ? ew.sea?.() : ew.road.state());
    }, game).catch(() => undefined);
    throw new Error(`${game}/${faultRate}: ${error.message} | phase ${state?.phase ?? "boot"}${pageErrors.length ? " | " + pageErrors.slice(0, 3).join(" | ") : ""}`, { cause: error });
  } finally { await context.close(); }
}

await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: "chromium", headless: true,
  ignoreDefaultArgs: ["--mute-audio"],
  args: ["--enable-gpu", "--ignore-gpu-blocklist", ...(process.platform === "darwin" ? ["--use-angle=metal"] : [])] });
try {
  for (const faultRate of [0, 0.3]) for (const game of ["road", "sea"]) {
    try { await run(browser, game, faultRate); }
    catch (error) { console.error(error.message); process.exitCode = 1; }
  }
} finally { await browser.close(); }
