// Café La Ceiba review against an existing local es server. Set WORLD_LEARNER=lt for es-lt.
// Configure VITE_RADIO_INDEX=/songs/index.json, VITE_RADIO_FILES=/karaoke-files,
// VITE_RADIO_RECORDINGS=https://audio.dvikalbesdainos.lt/spanish-master.
// WORLD_TEST_URL and WORLD_SHOTS select the review origin and output directory.
// WORLD_VIEWPORT optionally selects one matrix size (e.g. 1280x800) for a repeat capture.
// Course lyrics, artwork and recordings are read locally. A WAV fallback exercises the media clock when a recording is unavailable.
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { keepRadioLocal, silence } from "./radio-fixtures.mjs";
import { freezeConfettiBurst } from "./fixtures/confetti.mjs";

const { chromium } = await import(process.env.WORLD_PLAYWRIGHT_MODULE || "playwright");
const base = new URL(process.env.WORLD_TEST_URL || "http://127.0.0.1:5188");
const lt = process.env.WORLD_LEARNER === "lt";
const profile = lt ? "sm" : "sme";
const shots = join(process.env.WORLD_SHOTS || "/tmp/karaoke-pc", profile);
const course = process.env.WORLD_COURSE_PUBLIC || join(homedir(), lt ? "spanish-master/public" : "spanish-master-english/public");
const readJson = async (path) => JSON.parse(await readFile(join(course, path), "utf8"));
const index = await readJson("songs/index.json");
assert.equal(index.songs.length, lt ? 130 : 186);
const ids = lt ? ["SG01", "SV64"] : ["SG01", "SV64", "SB01"];
const texts = new Map(await Promise.all(ids.map(async (id) => [id, await readJson(`songs/data/${id}.json`)])));
const recordings = process.env.WORLD_KARAOKE_AUDIO || join(homedir(), "claude-work/lan/b7-song-cache-pc");
const tracks = new Map(await Promise.all(ids.map(async (id) => {
  const { a, d } = index.songs.find((song) => song.id === id);
  const file = new URL(a).pathname.split("/").at(-1);
  try { return [file, { bytes: await readFile(join(recordings, file)), type: "audio/mpeg" }]; }
  catch (error) {
    if (process.env.WORLD_KARAOKE_AUDIO && id === "SG01") throw error;
    return [file, { bytes: silence(d), type: "audio/wav" }];
  }
})));
const token = "karaoke-pc+fixture &";
const words = lt ? {
  enter: "Dainuoti karaokę", start: "Pradėti dainą", show: "Rodyti reikšmę", hide: "Slėpti reikšmę",
  preparing: "Ruošiama tavo daina…",
  back: "Grįžti", mode: "Praktikos būdas", repeat: "Klausytis dar kartą",
  more: "Daugiau", another: "Pasirinkti kitą dainą",
  next: "Tęsti", resume: "Tęsti", leave: "Baigti", clap: "Suploti", missing: "Praleistas žodis", reveal: "Parodyti žodį", speed: "Greitis",
} : {
  enter: "Sing karaoke", start: "Start song", show: "Show meaning", hide: "Hide meaning",
  preparing: "Getting your song ready…",
  back: "Go back", mode: "Practice mode", repeat: "Replay line",
  more: "More", another: "Choose another song",
  next: "Continue", resume: "Resume", leave: "Exit", clap: "Clap", missing: "Missing word", reveal: "Reveal word", speed: "Speed",
};
const sizes = [[390, 844], [390, 664], [844, 390], [1280, 800]];
const reviewSizes = sizes.filter((size) => !process.env.WORLD_VIEWPORT || size.join("x") === process.env.WORLD_VIEWPORT);
assert(reviewSizes.length, "WORLD_VIEWPORT must be one of the four review sizes");
await mkdir(shots, { recursive: true });

function install({ token, short, microphone, phone }) {
  localStorage.setItem("puerto-colibri-progress-v1", JSON.stringify({
    version: 1,
    profile: { name: "Test", surname: "Singer", gender: "f", lookId: "f1",
      look: { skin: "#f2d3bd", hair: { style: "short", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" } },
    settings: { v: 6, play: "town", quality: phone ? "low" : "high", scenes: false, volume: 0.5, sounds: 1, textSize: short ? 1.3 : 1, cameraFollow: false, phoneCalls: false },
    sits: {}, phrases: {}, seenIntro: {}, started: 1,
    place: { zone: "town", x: -58, z: -6, rot: 0 }, coach: { done: true, run: true, view: true },
  }));
  localStorage.setItem("fs-files-token", JSON.stringify({ token, exp: Math.floor(Date.now() / 1000) + 3600 }));
  localStorage.setItem("fluentsteps.songs.favorites.v1", JSON.stringify({ SG01: { liked: true, at: 1 } }));
  sessionStorage.setItem("ew-play-now", "1");
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    if (window.__karaokeRejectSong && /SG01\.mp3(?:\?|$)/.test(this.src)) {
      window.__karaokeRejectSong = false;
      return Promise.reject(new DOMException("Fixture gesture rejection", "NotAllowedError"));
    }
    return play.call(this);
  };
  window.SpeechRecognition = undefined;
  window.webkitSpeechRecognition = undefined;
  if (microphone) {
    // A complete fake local service, never the headless browser's native recognizer. Production keeps its guard.
    Object.defineProperty(navigator, "userAgent", { get: () => "Chrome/143.0" });
    Object.defineProperty(navigator, "userAgentData", { get: () => ({ brands: [{ brand: "Google Chrome" }] }) });
    window.__karaokeMicStarts = 0; window.__karaokeRemoteStarts = 0; window.__karaokeMicInstalls = 0;
    window.SpeechRecognition = class {
      static async available(options) {
        assertLocal(options); return "available";
      }
      static async install() { window.__karaokeMicInstalls++; return false; }
      local = false; lang = "";
      get processLocally() { return this.local; }
      set processLocally(value) { this.local = value === true; }
      start() {
        if (this.processLocally === true && this.lang === "es-MX") window.__karaokeMicStarts++;
        else window.__karaokeRemoteStarts++;
        window.__karaokeActiveRecognizer = this;
        queueMicrotask(() => this.onstart?.());
      }
      abort() { queueMicrotask(() => this.onend?.()); }
    };
    function assertLocal(options) {
      if (options.processLocally !== true || options.langs.length !== 1 || options.langs[0] !== "es-MX") throw new Error("unexpected local pack probe");
    }
  }
}

async function serveTrack(route, { bytes: recording, type }) {
  const headers = {
    "content-type": type, "access-control-allow-origin": "*", "accept-ranges": "bytes", "content-length": String(recording.length),
  };
  const range = /^bytes=(\d+)-(\d*)$/.exec(route.request().headers().range ?? "");
  if (!range) return route.fulfill({ headers, body: recording });
  const start = Number(range[1]), end = Math.min(range[2] ? Number(range[2]) : recording.length - 1, recording.length - 1);
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end) {
    return route.fulfill({ status: 416, headers: {
      "accept-ranges": "bytes", "content-range": `bytes */${recording.length}`, "content-length": "0",
    }, body: "" });
  }
  // The recording is requested at its indexed MP3 URL. Chromium seeks with Range and needs a partial response.
  return route.fulfill({ status: 206, headers: {
    ...headers, "content-range": `bytes ${start}-${end}/${recording.length}`, "content-length": String(end - start + 1), "content-length": String(end - start + 1),
  }, body: recording.subarray(start, end + 1) });
}

const browser = await chromium.launch({
  headless: true, ignoreDefaultArgs: ["--mute-audio"], executablePath: process.env.WORLD_CHROMIUM_PATH, channel: process.env.WORLD_BROWSER_CHANNEL || undefined,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--autoplay-policy=document-user-activation-required"],
});
try {
  for (const [width, height] of reviewSizes) {
    const label = `${width}x${height}`, phone = width < 900, reduced = process.env.WORLD_REDUCED_MOTION === "1";
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: phone, deviceScaleFactor: 1,
      reducedMotion: reduced ? "reduce" : "no-preference" });
    const microphone = height === 664 || width === 1280;
    await context.addInitScript(install, { token, short: height === 664, microphone, phone });
    const page = await context.newPage(), errors = [], routes = [];
    let releaseTiming;
    const startGate = new Promise((resolve) => { releaseTiming = resolve; });
    const directRecordings = new Set(index.songs.filter(({ id }) => ids.includes(id)).map(({ a }) => new URL(a).href));
    page.on("pageerror", (error) => errors.push(error.message));
    await keepRadioLocal(page, base.href);
    await page.route((url) => url.origin === base.origin && url.pathname === "/songs/index.json", (route) => route.fulfill({ json: index }));
    await page.route((url) => url.origin === base.origin && /\/songs\/data\/[^/]+\.json$/.test(url.pathname), async (route) => {
      const url = new URL(route.request().url());
      const lyric = texts.get(url.pathname.split("/").at(-1).replace(".json", ""));
      routes.push({ origin: url.origin, path: url.pathname, signed: url.searchParams.get("t") === token });
      if (url.pathname.endsWith("/SG01.json")) await startGate;
      return lyric ? route.fulfill({ json: lyric }) : route.fulfill({ status: 404, body: "" });
    });
    await page.route((url) => directRecordings.has(url.origin + url.pathname) ||
      (url.origin === base.origin && /^\/karaoke-files\/songs\/v1\/[^/]+\.mp3$/.test(url.pathname)), (route) => {
      const url = new URL(route.request().url()), track = tracks.get(url.pathname.split("/").at(-1));
      routes.push({ origin: url.origin, path: url.pathname, signed: url.searchParams.get("t") === token });
      return track ? serveTrack(route, track) : route.fulfill({ status: 404, body: "" });
    });
    await page.route((url) => url.origin === base.origin && url.pathname.startsWith("/art/s/songs/"), async (route) => {
      const url = new URL(route.request().url()), name = url.pathname.split("/").at(-1);
      assert.equal(url.search, "");
      if (!/^[A-Z]+\d+\.[a-f0-9]+\.(160|320|640)\.webp$/.test(name)) return route.fulfill({ status: 404, body: "" });
      try { await route.fulfill({ contentType: "image/webp", body: await readFile(join(course, "art/s/songs", name)) }); }
      catch { await route.fulfill({ status: 404, body: "" }); }
    });

    const shot = (state) => page.screenshot({ path: join(shots, `${label}-${state}.png`) });
    const press = (locator) => phone ? locator.tap() : locator.click();
    const button = (name) => page.getByRole("button", { name, exact: true });
    const until = (predicate, timeout = 30000) => page.waitForFunction(predicate, null, { timeout });
    const beats = async (schedule) => {
      const played = await page.waitForFunction((schedule) => {
        const take = window.__ew.radio.store.getState().karaoke;
        const target = document.querySelector(".karaoke-clap");
        const heard = window.__karaokeBeats;
        const [beat, expected, tap] = schedule[heard.length];
        if (take.position() < beat) return;
        const cue = take.cues();
        const { game } = window.__ew;
        heard.push({ expected, at: take.position(), state: cue?.clap, ring: target.dataset.clap,
          hand: game.player.joint("foreL").rotation.x, lamp: game.karaoke.lampStrength,
          ringFill: expected === "ready" ? getComputedStyle(target, "::before").backgroundImage : undefined });
        if (tap) {
          window.__karaokeTap = performance.now();
          target.click();
        }
        return heard.length === schedule.length ? heard.splice(0) : undefined;
      }, schedule, { polling: 12, timeout: 35_000 });
      const frames = await played.jsonValue();
      for (const { at, expected, state, ring, hand, lamp } of frames) {
        assert.equal(state, expected, `cue at ${at}`);
        assert.equal(ring, expected, `ring at ${at}`);
        if (expected === "call") {
          assert(reduced ? hand > -0.45 && lamp === 0.55 : hand < -0.5 && lamp > 0, `singer lamp and pose at ${at}`);
        }
      }
      const fills = frames.filter(({ expected }) => expected === "ready").map(({ ringFill }) => ringFill);
      if (reduced && fills.length) assert(fills.every((fill) => fill === fills[0] && fill.startsWith("conic-gradient")), "reduced motion uses one steady lead ring");
    };
    const choose = async (id) => {
      const row = page.locator(`.karaoke-picker [data-song="${id}"]`);
      await row.scrollIntoViewIfNeeded();
      await press(row);
      await page.locator(`.karaoke-detail[data-song-detail="${id}"]`).waitFor();
    };
    const decodeCover = async (image) => {
      await image.scrollIntoViewIfNeeded();
      await image.evaluate(async (element) => {
        // A newly mounted lazy image may not have started loading when decode() is called.
        if (!element.complete) await new Promise((resolve) => {
          const loaded = () => {
            element.removeEventListener("load", loaded);
            element.removeEventListener("error", loaded);
            resolve();
          };
          element.addEventListener("load", loaded);
          element.addEventListener("error", loaded);
        });
        if (!element.naturalWidth) throw new Error(`Cover failed to load: ${element.currentSrc || element.src}`);
        await element.decode();
      });
    };
    const anotherSong = async (id) => {
      await press(button(words.more));
      await press(page.locator(".karaoke-more").getByRole("button", { name: words.another, exact: true }));
      await page.locator(".karaoke-picker").waitFor();
      if (id) await choose(id);
    };
    const pauseAt = (seconds) => page.evaluate(async (at) => {
      const take = window.__ew.radio.store.getState().karaoke;
      await take.seek(at);
      take.pause();
      return take.position();
    }, seconds);

    try {
      await page.goto(base.href, { waitUntil: "domcontentloaded" });
      await until(() => window.__ew?.store.getState().screen === "play", 90000);
      await page.evaluate((touch) => window.__ew.store.getState().setHud({ panel: null, showTouch: touch }), phone);
      await until(() => window.__ew.radio.store.getState().ready);
      await page.evaluate(() => {
        const game = window.__ew.game, door = game.town.doors.find((door) => door.loc === "sunny-cup");
        game.walkTo(door.outX, door.outZ, { kind: "door", id: door.loc });
      });
      await until(() => window.__ew.store.getState().hud.minimap.zone === "sunny-cup" && !window.__ew.game.transitioning, 90000);
      await shot("cafe");
      await page.evaluate(() => window.__ew.game.walkTo(4.2, 2.8, { kind: "point" }));
      await until(() => window.__ew.store.getState().hud.prompt?.kind === "karaoke" && !window.__ew.game.autoPath, 90000);
      assert.equal(await page.locator(".prompt-text").textContent(), words.enter);

      const snapshot = () => page.evaluate(() => {
        const { game } = window.__ew;
        return { position: game.player.root.position.toArray(), guests: game.extras.slice(0, 2).map((guest) => guest.root.position.toArray()) };
      });
      const before = await snapshot();
      await press(page.locator(".prompt"));
      const picker = page.locator(".karaoke-picker");
      await picker.waitFor();
      await decodeCover(picker.locator('[data-song="SG01"] img'));
      assert.equal(await picker.locator("[data-song]").count(), index.songs.length);
      const firstRows = await picker.locator("[data-song]").evaluateAll((rows) => rows.slice(0, 3).map((row) => {
        const bounds = row.getBoundingClientRect(), cover = row.querySelector(".karaoke-cover").getBoundingClientRect();
        const title = row.querySelector(".karaoke-titles").getBoundingClientRect();
        return { top: bounds.top, bottom: bounds.bottom, contentBottom: Math.max(cover.bottom, title.bottom) };
      }));
      assert(firstRows.every((row) => row.contentBottom <= row.bottom + 1), "covers and titles fit their song buttons");
      assert(firstRows[2].top >= firstRows[0].bottom - 1, "the next catalog row clears the first");
      await shot("picker");
      assert.equal(routes.length, 0, "browsing requests no words or recording");
      await picker.locator("select").selectOption("favorites");
      assert.equal(await picker.locator("[data-song]").count(), 1);
      await picker.locator("select").selectOption("all");
      await choose(index.songs.at(-1).id);
      await press(picker.locator(".karaoke-picker-back"));
      assert.equal(await page.evaluate(() => document.activeElement?.dataset.song), index.songs.at(-1).id);

      if (!lt) {
        await choose("SB01");
        const sleeve = picker.locator(".karaoke-jacket .karaoke-sleeve");
        assert.match(await sleeve.textContent(), /SB01/);
        assert.equal(await picker.locator(".karaoke-jacket img").count(), 0);
        await shot("sb01-sleeve");
        await press(picker.locator(".karaoke-picker-back"));
      }

      await choose("SG01");
      await decodeCover(picker.locator('[data-song-detail="SG01"] .karaoke-jacket img'));
      await shot("sg01-details");
      const size = await button(words.start).boundingBox();
      assert(size && size.height >= 44 && size.y >= 0 && size.y + size.height <= height);
      await page.evaluate((reject) => { window.__karaokeRejectSong = reject; }, width !== 844);
      await press(button(words.start));
      const performance = page.locator(".karaoke-performance");
      await performance.waitFor();
      const stageExit = performance.locator(".game-exit");
      assert.equal(await stageExit.getAttribute("aria-label"), words.leave);
      const primaryAction = performance.locator(".karaoke-transport-primary");
      assert.equal(await primaryAction.textContent(), words.preparing);
      assert.equal(await performance.getByText(words.preparing, { exact: true }).count(), 1);
      assert.equal(await primaryAction.getAttribute("aria-disabled"), "true");
      const preparingBounds = await primaryAction.boundingBox();
      await primaryAction.evaluate((button) => { window.__karaokePrimary = button; });
      assert(await page.evaluate(() => window.__ew.radio.store.getState().karaoke?.store.getState().status === "loading"));
      assert(await page.evaluate(() => window.__ew.game.rig.cam.position.distanceTo(window.__ew.game.rig.stage.pos) < 0.001));
      await page.evaluate(() => {
        const { radio, game } = window.__ew;
        const take = radio.store.getState().karaoke;
        game.modeAction("karaoke", "start");
        if (radio.store.getState().karaoke !== take || take.store.getState().status !== "loading") throw new Error("Duplicate Start changed the take");
      });
      await shot("preparing");
      releaseTiming();
      if (width !== 844) {
        await until(() => window.__ew.radio.store.getState().karaoke?.store.getState().status === "blocked");
        assert(await primaryAction.evaluate((button) => button === window.__karaokePrimary && button === document.activeElement));
        assert.deepEqual(await primaryAction.boundingBox(), preparingBounds);
        await shot("blocked");
        assert(await stageExit.isVisible());
        await press(button(words.resume));
      }
      await until(() => window.__ew.radio.store.getState().karaoke?.position() > 0.1);
      const files = await page.evaluate(async () => (await import("/src/radio/songs.ts")).radioConfig()?.files);
      const signedTiming = lt && !!files;
      assert(routes.some((request) => request.origin === base.origin
        && request.path === `${signedTiming ? files : ""}/songs/data/SG01.json` && request.signed === signedTiming));
      const checkedAudio = (file) => routes.some((request) => request.path.endsWith("/songs/v1/" + file)
        && (request.origin === base.origin ? request.signed : !request.signed));
      assert(checkedAudio("SG01.mp3"));
      const clap = button(words.clap);
      const target = await clap.boundingBox();
      assert(target.width >= 48 && target.height >= 48);
      if (!phone) await clap.focus();
      await page.evaluate(() => {
        const { audio, radio } = window.__ew, sample = audio.sample.bind(audio);
        window.__karaokeClapClocks = []; window.__karaokeBeats = [];
        window.__karaokeAccents = new Set();
        const target = document.querySelector(".karaoke-clap");
        new MutationObserver(() => {
          const accent = target.querySelector(".karaoke-pickup[style]");
          if (accent) window.__karaokeAccents.add(accent.dataset.accent);
        }).observe(target, { subtree: true, childList: true, attributes: true, attributeFilter: ["style"] });
        audio.sample = (name, ...args) => {
          const played = sample(name, ...args);
          if (name === "karaokeClap") {
            window.__karaokeClapClocks.push({ played, at: radio.store.getState().karaoke.position(), delay: performance.now() - window.__karaokeTap });
          }
          return played;
        };
      });
      await beats([[6.51, "now", true]]);
      await clap.locator('xpath=self::*[@data-clap="hit"]').waitFor();
      assert.deepEqual(await page.evaluate(() => [...window.__karaokeAccents]), ["1", "2"]);
      const firstWord = page.locator('.karaoke-current-line[data-line="0"][data-word="0"] .karaoke-word.now');
      await firstWord.waitFor();
      assert.equal((await firstWord.textContent()).trim(), texts.get("SG01").L[0].wt[0]);
      await shot("audible-first-line");
      await beats([
        [15.55, "call"], [16.19, "call"], [16.48, "ready"], [16.83, "now", true], [17.48, "now", true],
        [25.46, "call"], [26.10, "call"], [26.41, "ready"], [26.73, "now", true], [27.37, "now", true],
      ]);
      const claps = await page.evaluate(() => window.__karaokeClapClocks);
      assert.equal(claps.length, 5);
      assert(claps.every(({ played, delay }) => played && delay < 100), JSON.stringify(claps));
      assert(claps[0].at + 0.11 < texts.get("SG01").L[0].w[0][0], "the pickup sample finishes before ¡Wepa!");
      const entry = await page.waitForFunction(() => {
        const word = document.querySelector('.karaoke-current-line[data-line="2"][data-word="0"] .karaoke-word.now');
        const count = document.querySelector(".karaoke-section-tally");
        const card = document.querySelector(".karaoke-reader");
        if (!word || !count || !card) return;
        const tally = count.getBoundingClientRect(), reader = card.getBoundingClientRect();
        return { word: word.textContent.trim(), count: count.textContent.trim(), gap: reader.top - tally.bottom,
          rightOffset: reader.right - tally.right };
      }, null, { polling: 12 });
      const tally = await entry.jsonValue();
      assert.equal(tally.word, texts.get("SG01").L[2].wt[0]);
      assert.deepEqual(tally.count.match(/\d+/g), ["2", "58"], "the two continuously sung lines count toward the tally");
      if (height === 844 || width === 1280) {
        if (width === 1280) {
          assert(tally.gap >= 8 && tally.gap <= 12, `desktop tally is ${tally.gap}px above the lyric`);
          assert(Math.abs(tally.rightOffset) <= 1, "desktop tally aligns with the lyric's right edge");
        } else assert(Math.abs(tally.gap) <= 8, `the portrait tally is ${tally.gap}px above the lyric`);
      }
      await shot("section-tally");
      assert(Math.abs(await pauseAt(7.1) - 7.1) < 0.15);
      await page.locator('.karaoke-current-line[data-line="0"] .karaoke-word.now').waitFor();
      await until(() => {
        const { rig } = window.__ew.game;
        return rig.stage && rig.cam.position.distanceTo(rig.stage.pos) < 0.03;
      });
      assert(await page.evaluate(() => !!window.__ew.game.player.rightHand.getObjectByName("karaoke-hand-mic")));
      await shot("sg01-line");
      const primaryBefore = await page.locator(".karaoke-transport-primary").boundingBox();
      if (width <= 600) {
        const unitText = (await page.locator(".karaoke-current-line .karaoke-units").textContent()).trim().replace(/\s+/g, " ");
        assert.equal(unitText, texts.get("SG01").L[0].src, "wrapped units preserve their word boundaries");
      }
      await press(button(words.show));
      const natural = page.locator(".karaoke-natural");
      assert.equal(await natural.textContent(), texts.get("SG01").L[0].lt);
      assert.equal(await natural.getAttribute("lang"), lt ? "lt" : "en");
      if (width <= 600) {
        const card = await page.locator(".karaoke-reader").boundingBox();
        const controls = await page.locator(".karaoke-stage-bottom").boundingBox();
        const body = await page.locator(".karaoke-reader-body").boundingBox();
        const hide = await button(words.hide).boundingBox();
        assert(body.y + body.height <= hide.y + 1, "scrolling glosses stay clear of the meaning toggle");
        await natural.scrollIntoViewIfNeeded();
        const sentence = await natural.boundingBox();
        assert(sentence.y + sentence.height <= hide.y + 1, "the natural meaning can scroll fully into view");
        await page.locator(".karaoke-reader-body").evaluate((body) => { body.scrollTop = 0; });
        assert(card.height <= height * 0.46 + 1);
        assert(card.y + card.height <= controls.y, "meaning card stays above the controls");
      }
      await shot("sg01-meaning");
      await press(button(words.hide));
      assert.equal(await page.evaluate(() => window.__ew.radio.store.getState().karaoke.store.getState().status), "paused");

      await press(button(words.more));
      await page.keyboard.press("Escape");
      await page.locator(".karaoke-more").waitFor({ state: "detached" });
      assert.equal(await page.evaluate(() => document.activeElement?.classList.contains("karaoke-transport-more")), true);
      await anotherSong("SG01");
      await picker.getByRole("combobox", { name: words.mode }).selectOption("word");
      await press(button(words.start));
      await until(() => window.__ew.radio.store.getState().karaoke?.store.getState().status === "playing");
      await pauseAt(7.1);
      const blank = page.locator('.karaoke-current-line[data-line="0"] .karaoke-blank');
      await blank.waitFor();
      assert.equal((await blank.textContent()).trim(), "");
      assert.equal(await page.locator(".karaoke-natural, .karaoke-next").count(), 0);
      const missing = page.locator(".karaoke-current-line .karaoke-accessible").first().locator("span");
      assert.equal(await missing.textContent(), words.missing);
      assert.equal(await missing.getAttribute("lang"), lt ? "lt" : "en");
      const widthBefore = (await blank.boundingBox()).width;
      await shot("word-blank");
      await press(button(words.reveal));
      await blank.waitFor({ state: "detached" });
      const revealed = page.locator('.karaoke-current-line[data-line="0"] .karaoke-revealed');
      await revealed.waitFor();
      assert(Math.abs((await revealed.boundingBox()).width - widthBefore) < 1);
      assert.equal(await page.locator(".karaoke-current-line .karaoke-accessible").first().textContent(), texts.get("SG01").L[0].src);
      await until(() => document.activeElement?.classList.contains("karaoke-reading"));
      await shot("word-revealed");
      await page.evaluate(async (at) => {
        const take = window.__ew.radio.store.getState().karaoke;
        await take.seek(at);
        await take.resume();
      }, texts.get("SG01").L[1].s);
      await page.locator('.karaoke-current-line[data-line="1"] .karaoke-blank').waitFor();
      await page.locator('.karaoke-current-line[data-line="1"] .karaoke-revealed').waitFor();
      await page.evaluate(() => window.__ew.radio.store.getState().karaoke.pause());
      assert.equal(await page.evaluate(() => window.__ew.radio.store.getState().karaoke.store.getState().practice.completed), 1);
      await pauseAt(7.1);
      const speed = page.getByRole("combobox", { name: words.speed, exact: true });
      const canSlow = await page.evaluate(() => window.__ew.radio.store.getState().karaoke.store.getState().canSlow);
      if (canSlow) {
        await speed.selectOption("0.8");
        await page.evaluate(() => window.__ew.radio.store.getState().karaoke.resume());
        // Exclude output startup after the seek, then measure several media-clock ticks.
        await until(() => window.__ew.radio.store.getState().karaoke.position() > 7.3);
        const clock = await page.evaluate(async () => {
          const take = window.__ew.radio.store.getState().karaoke;
          const from = take.position(), wall = performance.now();
          await new Promise((resolve) => setTimeout(resolve, 2500));
          const elapsed = (performance.now() - wall) / 1000, media = take.position() - from;
          take.pause();
          return { elapsed, media, rate: take.store.getState().rate };
        });
        assert.equal(clock.rate, 0.8);
        assert(Math.abs(clock.media / clock.elapsed - 0.8) < 0.15, JSON.stringify(clock));
      } else {
        assert(await speed.isDisabled());
        assert.equal(await speed.locator('option[value="0.8"]').count(), 0);
      }
      await shot("slow");
      await anotherSong("SV64");
      // Practice mode carries between songs; this recording check needs the full lyric.
      const practiceMode = picker.getByRole("combobox", { name: words.mode });
      assert.equal(await practiceMode.inputValue(), "word");
      await practiceMode.selectOption("along");
      await press(button(words.start));
      await page.locator(".karaoke-performance").waitFor();
      await until(() => window.__ew.radio.store.getState().karaoke?.store.getState().status === "playing");
      assert.equal(await page.evaluate(() => window.__ew.radio.store.getState().karaoke.store.getState().rate), 1);
      const alternate = lt ? "SV64.mp3" : "SV64-en.mp3";
      assert(checkedAudio(alternate));
      const sv64 = texts.get("SV64").L[0];
      await pauseAt(sv64.s + 0.25);
      assert.equal(await page.locator(".karaoke-current-line .karaoke-accessible").first().textContent(), sv64.src);
      await anotherSong();

      const echoId = lt ? "SG01" : "SB01", lyric = texts.get(echoId);
      await choose(echoId);
      await picker.getByRole("combobox", { name: words.mode }).selectOption("echo");
      await press(button(words.start));
      if (!lt) {
        const helper = page.locator('.karaoke-current-line .karaoke-accessible[lang="en"]');
        await helper.waitFor();
        assert.equal(await helper.textContent(), lyric.L[0].lt);
        await shot("sb01-helper");
        const target = page.locator('.karaoke-current-line .karaoke-accessible[lang="es-MX"]');
        await target.waitFor();
        assert.equal(await target.textContent(), lyric.L[0].src);
        await shot("sb01-target");
      }
      const turn = page.locator(".karaoke-turn");
      const progress = () => page.evaluate(() => window.__ew.radio.store.getState().karaoke.store.getState().practice);
      await turn.waitFor();
      assert.equal((await progress()).completed, 1);
      if (width <= 600) {
        const primary = await page.locator(".karaoke-transport-primary").boundingBox();
        assert(Math.abs(primary.y - primaryBefore.y) < 1 && Math.abs(primary.height - primaryBefore.height) < 1);
        const controls = await page.locator(".karaoke-transport-grid > button, .karaoke-transport-grid > .karaoke-rate")
          .evaluateAll((nodes) => nodes.map((node) => ({ y: Math.round(node.getBoundingClientRect().top), h: node.getBoundingClientRect().height })));
        assert.equal(new Set(controls.map((control) => control.y)).size, 2);
        assert(controls.every((control) => control.h >= 44));
      }
      if (microphone) await button(lt ? "Naudoti mikrofoną šiai eilutei" : "Use microphone for this line").focus();
      await shot("echo-turn");
      if (microphone) {
        const mic = button(lt ? "Naudoti mikrofoną šiai eilutei" : "Use microphone for this line");
        await mic.waitFor();
        await mic.focus();
        await page.locator("#karaoke-mic-privacy").scrollIntoViewIfNeeded();
        if (height === 664) {
          assert((await page.locator(".karaoke-reader").boundingBox()).y >= height * 0.35 - 1);
          assert(await page.locator(".karaoke-reader-body").evaluate((body) => body.clientHeight <= body.scrollHeight));
        }
        await shot("mic-optin");
        await press(mic);
        await until(() => window.__ew.radio.store.getState().karaoke.store.getState().microphone.phase === "listening");
        assert.equal(await page.evaluate(() => window.__ew.radio.store.getState().karaoke.store.getState().held), true);
        assert.equal(await page.evaluate(() => window.__karaokeMicStarts), 1);
        assert.equal(await page.locator(".karaoke-count-in, .karaoke-clap[data-clap=now]").count(), 0);
        assert.equal(await page.evaluate(() => window.__karaokeRemoteStarts), 0);
        assert.equal(await page.evaluate(() => window.__karaokeMicInstalls), 0);
        await page.evaluate((sentence) => {
          const rec = window.__karaokeActiveRecognizer;
          rec.onresult?.({ results: [Object.assign([{ transcript: sentence }], { isFinal: true })] });
          rec.onend?.();
        }, lyric.L[0].src);
        await until(() => {
          const take = window.__ew.radio.store.getState().karaoke.store.getState();
          return !take.held && take.microphone.phase === "done" && take.microphone.matches.length > 0;
        });
        await page.locator(".karaoke-word.heard").first().waitFor();
        await page.locator(".karaoke-heard").scrollIntoViewIfNeeded();
        await shot("mic-heard");
        assert.equal(await page.evaluate(() => window.__ew.radio.store.getState().karaoke.store.getState().status), "paused");
      }
      await press(button(words.repeat));
      await turn.waitFor({ state: "detached" });
      await turn.waitFor();
      assert.equal((await progress()).completed, 1);
      if (microphone) assert.equal(await page.evaluate(() => window.__karaokeMicStarts), 1);
      await page.evaluate(() => {
        const audio = window.__ew.audio, sfx = audio.sfx.bind(audio);
        window.__karaokeCheers = 0;
        audio.sfx = (name, ...args) => { if (name === "karaokeApplause") window.__karaokeCheers++; return sfx(name, ...args); };
      });
      await press(button(words.next));
      const last = lyric.L.at(-1);
      await page.evaluate(async (seconds) => { await window.__ew.radio.store.getState().karaoke.seek(seconds); }, last.en?.s ?? last.s);
      await page.waitForFunction((index) => {
        const state = window.__ew.radio.store.getState().karaoke?.store.getState();
        return state?.practice?.turn?.rows.some((row) => state.timeline.lines[row].i === index);
      }, lyric.L.length - 1);
      await shot("final-echo");
      await page.waitForTimeout(550);
      await press(button(words.next));
      await page.locator(".karaoke-finish").waitFor({ timeout: 2500 });
      const result = await progress();
      assert.equal(result.total, lyric.L.length);
      assert(result.completed >= 2 && result.completed < result.total);
      assert.equal(await page.evaluate(() => window.__karaokeCheers), 1);
      if (!reduced) {
        await page.locator(".confetti").waitFor({ state: "attached" });
        await page.waitForFunction(freezeConfettiBurst);
      } else assert.equal(await page.locator(".confetti").count(), 0);
      await shot("finish");
      await page.waitForTimeout(850);
      if (!phone && !reduced) {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.locator(".confetti").waitFor({ state: "detached" });
        await shot("finish-reduced");
      }
      await press(button(words.leave));
      await until(() => window.__ew.store.getState().hud.prompt?.kind === "karaoke");
      if (!phone) await until(() => document.activeElement?.classList.contains("prompt"));
      { // The guests come back exactly; the learner may be nudged a few centimetres by the stand's collider (as in MH).
        const after = await snapshot(), near = (a, b, e) => a.every((v, i) => Math.abs(v - b[i]) < e);
        assert(near(after.position, before.position, 0.25) && after.guests.every((g, i) => near(g, before.guests[i], 1e-3)),
          `leaving restores the learner and both guests: ${JSON.stringify({ before, after })}`);
      }
      assert.equal(await page.evaluate(() => window.__ew.radio.store.getState().karaoke), null);
      await page.evaluate(() => window.__ew.game.walkTo(-1.2, -2.05, { kind: "point" }));
      await until(() => window.__ew.store.getState().hud.prompt?.kind === "talk" && !window.__ew.game.autoPath, 90000);
      await shot("walk");
      await page.keyboard.press("e");
      await until(() => window.__ew.store.getState().conv.active && window.__ew.store.getState().conv.sitId === "s72-cafe");
      assert.deepEqual(errors, []);
      console.log(`ok ${profile} ${label} Café La Ceiba, jackets, recordings, Echo, finish and counter`);
    } catch (error) {
      await shot("failure").catch(() => {});
      throw error;
    } finally { await context.close(); }
  }
} finally { await browser.close(); }
