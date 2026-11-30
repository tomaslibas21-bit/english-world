// Puerto Colibrí's grotto under Cenote Ka'an, in the real game: swum into through the cave's mouth; Kin keeps the way
// until his conversation (x02) is talked through; a glyph stone's card is answered and the stone lights; three lit
// stones open the gate to the next chamber (two are not enough; nothing from the town is asked for); the way back out
// is the water one came through. Run against each Puerto Colibrí learner layer:
// WORLD_TEST_URL=http://127.0.0.1:8176 WORLD_PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs node tests/browser/cave.mjs [--shots=<dir>]
import assert from "node:assert/strict";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { questSizes } from "./quests-harness.mjs";
if (process.env.B22_OUT) process.env.B22_EVERY ??= "90";
const { chromium } = await import(process.env.WORLD_PLAYWRIGHT_MODULE || "playwright");
const base = process.env.WORLD_TEST_URL || "http://127.0.0.1:8176";
const storage = process.env.WORLD_STORAGE || "puerto-colibri";
const shots = process.argv.find((a) => a.startsWith("--shots="))?.slice(8) || process.env.WORLD_SHOTS || process.env.B22_OUT;
if (shots) mkdirSync(shots, { recursive: true });
/** Local fallback for dev servers that have the manifest but lack individual voice files. */
const silence = (seconds) => { const n = Math.round(seconds * 8000), b = Buffer.alloc(44 + n * 2); b.write("RIFF", 0); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(n * 2, 40); return b; };
const cues = new Set(["88512d9b42a5", "a75fdaf8b303"]);
const shortFixture = silence(0.25), cueFixture = silence(1.2);
const check = (name, value, detail) => {
  assert(value, `${name}: ${JSON.stringify(detail)}`);
  console.log("ok", Math.round(performance.now()) + "ms", name, detail === undefined ? "" : JSON.stringify(detail));
};
const progress = {
  version: 1,
  profile: { name: "Test", gender: "m", lookId: "m1", look: { skin: "#f2d3bd", hair: { style: "short", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" } },
  settings: { v: 5, play: "town", quality: "low", scenes: false, volume: 0.8, sounds: 0.75, cameraFollow: true },
  sits: {}, phrases: {}, seenIntro: {}, started: 1, place: { zone: "town", x: 28, z: -14.6, rot: Math.PI },
  coach: { done: true, run: true },
};

function captureCaveAudio() {
  const { audio } = window.__ew;
  const context = audio.context();
  if (!context || !globalThis.MediaRecorder) return;
  const streamBus = context.createMediaStreamDestination();
  const buses = [audio.out(context), audio.fx(context)];
  for (const bus of buses) bus.connect(streamBus);
  const voice = audio.media();
  let voiceIn;
  const addVoice = () => {
    try {
      const stream = voice.captureStream();
      if (!stream.getAudioTracks().length) return;
      voiceIn?.disconnect();
      voiceIn = context.createMediaStreamSource(stream);
      voiceIn.connect(streamBus);
    } catch { /* A non-capturable voice can still play locally. */ }
  };
  voice.addEventListener("playing", addVoice);
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (destination, ...ports) {
    const result = connect.call(this, destination, ...ports);
    if (this.context === context && destination === context.destination) connect.call(this, streamBus, ...ports);
    return result;
  };
  const recorder = new MediaRecorder(streamBus.stream, { mimeType: "audio/webm" });
  const parts = [], startedAt = Date.now();
  recorder.ondataavailable = ({ data }) => parts.push(data);
  recorder.start();
  window.__stopCaveAudio = () => new Promise((resolve) => {
    recorder.onstop = () => {
      const reader = new FileReader();
      reader.onload = () => resolve({ startedAt, data: String(reader.result).split(",")[1] });
      reader.readAsDataURL(new Blob(parts, { type: recorder.mimeType }));
    };
    voice.removeEventListener("playing", addVoice);
    AudioNode.prototype.connect = connect;
    recorder.stop();
    voiceIn?.disconnect();
    for (const bus of buses) bus.disconnect(streamBus);
  });
}

function installTrace() {
  const { game, audio, store } = window.__ew;
  const trace = window.__caveTrace = { input: [], voice: [], directional: [], bearings: [], chimes: [], gate: [], timeOrigin: performance.timeOrigin, peakCalls: 0, unlocks: 0 };
  for (const type of ["keydown", "keyup", "pointerdown", "pointermove", "pointerup", "touchend"]) {
    document.addEventListener(type, (event) => {
      if (!event.isTrusted || (type === "pointermove" && !event.buttons)) return;
      trace.input.push({ type, at: performance.now(), key: event.key, pointer: event.pointerType,
        x: event.clientX, y: event.clientY, target: event.target?.closest?.("button, .joy, canvas")?.className });
    }, true);
  }
  const play = audio.play;
  audio.play = function (speaker, speed, text, options) {
    const glyph = store.getState().hud.glyph;
    if (!glyph || text !== glyph.text) return play.call(this, speaker, speed, text, options);
    const line = { text, id: glyph.id, solved: glyph.solved, at: performance.now() };
    trace.voice.push(line);
    options?.signal?.addEventListener("abort", () => { line.aborted = true; }, { once: true });
    return play.call(this, speaker, speed, text, options).then((result) => {
      Object.assign(line, { end: performance.now(), result, steeringAtEnd: game.steer.held });
      return result;
    });
  };
  const chime = audio.chime;
  audio.chime = function (kind, ...args) {
    trace.chimes.push({ kind, at: performance.now() });
    return chime.call(this, kind, ...args);
  };
  const callFrom = audio.callFrom;
  audio.callFrom = function (speaker, speed, text, at, signal) {
    const p = game.player.root.position;
    const line = { text, t: game.t, x: p.x, z: p.z, quiet: store.getState().conv.active, ...at() };
    trace.directional.push(line);
    return callFrom.call(this, speaker, speed, text, at, signal).then((result) => {
      line.result = result;
      return result;
    });
  };
  store.subscribe((state, old) => {
    if (state.hud.caveBearing === old.hud.caveBearing) return;
    trace.bearings.push({ show: !!state.hud.caveBearing, at: game.t, mark: state.hud.caveBearing });
  });
  const sample = () => {
    if (game.zoneId === "gruta") trace.peakCalls = Math.max(trace.peakCalls, game.renderer.info.render.calls);
    requestAnimationFrame(sample);
  };
  requestAnimationFrame(sample);
}

async function portrait(page, coordinates, width, height, blue) {
  const view = await page.evaluate(([x, z, rot]) => {
    const { game, store } = window.__ew, cam = game.rig.cam;
    const panel = document.querySelector(".glyph-card").getBoundingClientRect();
    const canvas = game.renderer.domElement.getBoundingClientRect();
    const vector = game.player.root.position.clone();
    const corners = [-0.37, 0.37].flatMap((dx) => [-0.37, 0.37].map((dy) => {
      const p = vector.set(x + Math.sin(rot) * 0.235 + Math.cos(rot) * dx, 1.45 + dy,
        z + Math.cos(rot) * 0.235 - Math.sin(rot) * dx).project(cam);
      return [canvas.left + (p.x + 1) * canvas.width / 2, canvas.top + (1 - p.y) * canvas.height / 2, p.z];
    }));
    return { corners, top: panel.top, left: panel.left, pose: cam.position.toArray(), player: game.player.root.position.toArray(),
      beacon: game.guidance.group.visible, avatar: game.player.root.visible,
      title: !!document.querySelector(".cave-card b, .in-cave .zone-banner"),
      mic: !!document.querySelector(".glyph-mic"), glyph: store.getState().hud.glyph?.id };
  }, coordinates);
  assert(!view.beacon && !view.avatar && !view.title && (blue || view.mic), JSON.stringify(view));
  const panel = blue ?? view;
  for (const [x, y, depth] of view.corners) {
    assert(depth > -1 && depth < 1 && x >= 16 && x <= width - 16 && y >= 16, JSON.stringify(view));
    assert(width < height ? y <= panel.top - 16 : x <= panel.left - 16, JSON.stringify(view));
  }
  if (blue) {
    assert(blue.pose.every((coord, i) => Math.abs(coord - view.pose[i]) < 0.03), JSON.stringify(view));
    assert(view.corners.every((corner, i) => corner.slice(0, 2).every((pixel, j) => Math.abs(pixel - blue.corners[i][j]) < 1)), JSON.stringify(view));
  }
  return view;
}

function watchGate() {
  const { game } = window.__ew, cave = game.cave, trace = window.__caveTrace;
  trace.gateChimeStart = trace.chimes.length;
  const gates = cave.hooks.gates;
  cave.hooks.gates = (...args) => { trace.unlocks++; return gates?.(...args); };
  const room = game.scene.getObjectByName("gruta");
  const gate = room.getObjectByName("gate-g2"), sparks = room.getObjectByName("cave-sparks");
  const seeds = sparks.geometry.getAttribute("aSeed"), points = sparks.geometry.getAttribute("position");
  const { uTime, uReward } = sparks.material.uniforms;
  const cam = game.rig.cam, world = cam.position.clone();
  const sample = () => {
    const open = gate.material.uniforms.uOpen.value, age = uTime.value - uReward.value;
    if (open > 0) {
      const delays = [];
      const visibleLights = [];
      const portrait = game.stoneFraming !== undefined;
      const walking = !!game.caveWalkShotUntil && game.player.root.visible;
      const visible = (point) => {
        const clear = game.wild.space.free(cam.position, point) >= 0.999;
        point.project(cam);
        const x = (point.x + 1) * innerWidth / 2, y = (1 - point.y) * innerHeight / 2;
        return clear && point.z > -1 && point.z < 1 && document.elementFromPoint(x, y) === game.renderer.domElement;
      };
      for (let i = 0; i < seeds.count; i++) {
        if (seeds.getW(i) !== 6 || points.getY(i) < -90) continue;
        const delay = seeds.getZ(i);
        visibleLights.push(age >= delay + 0.04 && age < delay + 0.77 && visible(world.fromBufferAttribute(points, i)));
        delays.push(delay);
      }
      trace.gate.push({ open, age, t: game.t, delays, visibleLights, portrait, walking,
        passageVisible: walking && !game.wild.space.inside(cam.position) && visible(world.set(-9, 1.8, -46.5)) });
    }
    if (open < 1) requestAnimationFrame(sample);
  };
  requestAnimationFrame(sample);
}

const browser = await chromium.launch({ channel: process.env.WORLD_BROWSER_CHANNEL || "chromium", headless: true, ignoreDefaultArgs: process.env.B22_OUT ? ["--mute-audio"] : undefined, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
try {
  const devices = process.env.B22_OUT ? [[390, 844], [1280, 800]] : questSizes;
  for (const [width, height] of devices) {
    const bootAt = performance.now();
    const phone = width < 500 || height < 500;
    const ctx = await browser.newContext({ viewport: { width, height }, serviceWorkers: "block", reducedMotion: "no-preference", ...(phone ? { deviceScaleFactor: 2, isMobile: true, hasTouch: true } : {}) });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const realSource = new Set(), fallbackSource = new Set();
    await page.route(/\/[a-f0-9]{12}\.mp3(?:\?.*)?$/i, (route) => {
      const url = new URL(route.request().url());
      const key = path.basename(url.pathname, ".mp3");
      if (url.origin === new URL(base).origin && existsSync(new URL("../../public" + url.pathname, import.meta.url))) {
        realSource.add(key);
        return route.continue();
      }
      fallbackSource.add(key);
      return route.fulfill({ status: 200, contentType: "audio/wav", headers: { "access-control-allow-origin": "*" }, body: cues.has(key) ? cueFixture : shortFixture });
    });
    // (the saved game is put in once: a reload keeps what the test has done since)
    await page.addInitScript(([k, v]) => {
      window.SpeechRecognition = class {
        start() { queueMicrotask(() => this.onstart?.()); }
        stop() { this.abort(); }
        abort() { queueMicrotask(() => this.onend?.()); }
      };
      try { sessionStorage.setItem("ew-play-now", "1"); if (sessionStorage.getItem("cave-seeded")) return; sessionStorage.setItem("cave-seeded", "1"); } catch {}
      localStorage.setItem(k, v);
    }, [`${storage}-progress-v1`, JSON.stringify({ ...progress, settings: {
      ...progress.settings, ...(process.env.B22_OUT && !phone ? { quality: "high" } : {}),
    } })]);
    await page.goto(base, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => window.__ew?.store?.getState().screen === "play" && window.__ew.game?.ledges?.ready, null, { timeout: 120000 });
    await page.evaluate(() => { window.__ew.coach?.finish?.(); window.__ew.store.getState().setHud({ panel: null }); });
    const learner = await page.evaluate(() => document.documentElement.lang);
    assert.ok(["en", "lt"].includes(learner));
    if (process.env.VITE_LEARNER) assert.equal(learner, process.env.VITE_LEARNER);
    const label = `pc-${learner}-${width}x${height}`;
    const coldReadyMs = Math.round(performance.now() - bootAt);
    await page.evaluate(installTrace);
    const trace = () => page.evaluate(() => window.__caveTrace);
    const lt = learner === "lt";
    const snap = async (name) => { if (shots) await page.screenshot({ path: path.join(shots, `cave-${name}-${label}.png`) }); };
    const tap = (locator) => phone ? locator.tap() : locator.click();
    const state = () => page.evaluate(() => {
      const g = window.__ew.game, p = g.player.root.position, st = window.__ew.store.getState();
      return { zone: g.zoneId, x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), swim: g.swimming, prompt: st.hud.prompt?.kind ?? null, label: st.hud.prompt?.label ?? null, card: st.hud.cave, cave: st.progress.cave ?? null, calls: g.renderer.info.render.calls };
    });
    const press = async () => { if (phone) await page.locator(".act-btn").tap(); else await page.keyboard.press("e"); };
    const touch = phone ? await ctx.newCDPSession(page) : null;
    const go = async (on, direction = 1) => {
      if (!touch) return page.keyboard[on ? "down" : "up"](direction > 0 ? "w" : "s");
      if (!on) return touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      const joy = page.locator(".joy");
      await joy.waitFor();
      const box = await joy.boundingBox();
      const point = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 0 };
      await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point] });
      point.y -= direction * Math.min(50, box.height / 2 - 2);
      await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [point] });
    };
    const steerTo = async (x, z) => {
      await page.evaluate(([x, z]) => {
        const g = window.__ew.game, p = g.player.root.position;
        g.rig.yaw = Math.atan2(x - p.x, z - p.z);
        g.rig.yawVel = 0; g.rig.slideYaw = g.rig.standYaw = null;
        g.rig.snap();
      }, [x, z]);
      await go(true);
      try {
        await page.waitForFunction(([x, z]) => {
          const p = window.__ew.game.player.root.position;
          return Math.hypot(x - p.x, z - p.z) < 0.6;
        }, [x, z], { timeout: 15000 });
      } finally { await go(false); }
      await page.waitForFunction(() => !window.__ew.game.steer.held);
    };
    const place = (zone, x, z, rot) => page.evaluate(([zone, x, z, rot]) => { const g = window.__ew.game; g.keys.clear(); g.setJoystick(0, 0); g.enterZone(zone, { x, z, rot }, true); g.rig.yaw = rot; g.rig.snap(); }, [zone, x, z, rot]);

    // ---- in the cenote, swimming towards the cave's mouth at its far side
    await place("town", -137.5, -6, -Math.PI / 2);
    await page.waitForFunction(() => window.__ew.game.swimming, null, { timeout: 15000 });
    await go(true);
    await page.waitForFunction(() => window.__ew.store.getState().hud.prompt?.kind === "enter", null, { timeout: 20000 });
    let s = await state();
    check(`${label}: swimming up to the cave's mouth, the way in is offered`, s.zone === "town" && /Gruta/.test(s.label), s);
    // (swimming on goes in by itself)
    await page.waitForFunction(() => window.__ew.game.zoneId === "gruta", null, { timeout: 20000 });
    await go(false);
    await page.waitForFunction(() => window.__ew.store.getState().hud.fade === 0 && !!window.__ew.store.getState().hud.cave, null, { timeout: 15000 });
    s = await state();
    check(`${label}: in the grotto: its card says the chamber and that Kin comes first`, s.card?.n === 1 && s.card.of === 5 && s.card.open === 1 && /Kin/.test(s.card.next), s);
    check(`${label}: the grotto is light to draw`, s.calls > 3 && s.calls < 40, s.calls);

    check(label + ": exterior notices are retired at the threshold", await page.evaluate(() => {
      const { toasts, townToasts } = window.__ew.store.getState();
      return ![...toasts, ...townToasts.map(({ toast }) => toast)].some(({ caveApproach }) => caveApproach);
    }));
    if (process.env.B22_OUT) await page.evaluate(captureCaveAudio);
    // ---- Kin keeps the way: his gate holds until his conversation is talked through
    await go(true);
    await page.waitForFunction(() => window.__ew.store.getState().hud.prompt?.kind === "talk", null, { timeout: 20000 });
    await page.waitForTimeout(2500);
    await go(false);
    s = await state();
    check(`${label}: Kin's gate holds the way`, s.z > -7.6, s);
    await place("gruta", 0.3, -2.5, Math.PI);
    await page.waitForFunction(() => window.__ew.store.getState().hud.prompt?.kind === "talk", null, { timeout: 15000 });
    await press();
    await page.waitForFunction(() => window.__ew.store.getState().conv.active, null, { timeout: 15000 });
    check(`${label}: talking to Kin starts his conversation, off the route`, await page.evaluate(() => { const c = window.__ew.store.getState().conv, g = window.__ew.game; return c.sitId === "x02-alux-kin" && !g.orderedSituations().some((q) => q.id === c.sitId) && g.orderedSituations().length >= 50; }));
    const start = page.locator(".scene-start");
    if (phone) await start.tap(); else await start.click();
    const say = async (text) => {
      await page.waitForFunction(() => window.__ew.store.getState().conv.phase === "you", null, { timeout: 30000 });
      await page.evaluate((t) => window.__ew.game.activeSession.submit(t, [], "typed"), text);
    };
    for (const line of ["Me llamo Test.", "Soy de Canadá.", "Quiero ver la gruta.", "¿Dónde están las piedras?", "Muchas gracias."]) await say(line);
    await page.waitForFunction(() => window.__ew.store.getState().progress.cave?.passed?.includes("kin"), null, { timeout: 30000 });
    await page.evaluate(() => window.__ew.game.closeConversation());
    await page.waitForFunction(() => !window.__ew.store.getState().conv.active, null, { timeout: 15000 });
    s = await state();
    check(`${label}: Kin let the learner pass: saved, and the town's task is as it was`, s.cave.passed.includes("kin") && await page.evaluate(() => !window.__ew.store.getState().progress.sits["x02-alux-kin"]?.completions || window.__ew.game.currentObjective()?.id !== "x02-alux-kin"), s.cave);
    check(label + ": Kin's instructions leave both notice lists", await page.evaluate(() => {
      const { toasts, townToasts } = window.__ew.store.getState();
      return ![...toasts, ...townToasts.map(({ toast }) => toast)].some(({ caveKeeper }) => caveKeeper === "kin");
    }));
    await page.waitForFunction(() => window.__caveTrace.directional.length > 0 && window.__ew.audio.calling, null, { timeout: 10000 });
    const [firstCall] = (await trace()).directional;
    check(label + ": Kin hands straight over to the stone on the left, before the gate",
      firstCall.text === "El agua guarda la memoria." && !firstCall.quiet && firstCall.z > -7.6 && firstCall.pan < 0, firstCall);
    await snap("kin-audible-call");
    await steerTo(0, -11.6);
    check(`${label}: and his gate is open`, (await state()).z < -11);
    await steerTo(-2.6, -20.5);
    await page.waitForFunction(() => window.__caveTrace.directional[0]?.result === true, null, { timeout: 10000 });

    // On desktop, the guided arrival opens Listen. On phone, steer up and tap the action.
    if (phone) {
      await steerTo(-6.45, -24.3);
      await page.waitForFunction(() => window.__ew.store.getState().hud.prompt?.kind === "listen", null, { timeout: 20000 });
      await press();
    } else {
      await page.evaluate(() => window.__ew.game.walkTo(-6.45, -24.3, { kind: "glyph", id: "agua-1" }));
    }
    await page.waitForFunction(() => window.__ew.game.rig.stoneShotSettled);
    await page.locator(".glyph-card").waitFor();
    const beforePortrait = await portrait(page, [-8.2, -24.5, Math.PI / 2], width, height);
    await snap("wall-side-engravings");
    let q = await page.evaluate(() => window.__ew.store.getState().hud.glyph);
    check(`${label}: the stone's card: its own line about the grotto (stones.ts), three meanings to choose from`, q.text === "El agua guarda la memoria." && q.options.length === 3 && q.options[q.answer] === q.lt && q.text.length > 2 && !q.shown, q);
    check(`${label}: the card is on the screen, its words hidden until asked for`, await page.locator(".glyph-card").count() === 1 && await page.locator(".glyph-text").count() === 0 && await page.locator(".glyph-opt").count() === 3);
    if (height === 390) {
      const card = page.locator(".glyph-card");
      const reachable = async (button) => {
        await button.scrollIntoViewIfNeeded();
        return button.evaluate((el) => {
          const card = el.closest(".glyph-card").getBoundingClientRect(), r = el.getBoundingClientRect();
          const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          return card.top >= 0 && card.bottom <= innerHeight && r.top >= card.top && r.bottom <= card.bottom && el.contains(hit);
        });
      };
      for (const answer of await card.locator(".glyph-opt").all()) assert.ok(await reachable(answer), `${label}: answer is reachable`);
      const mic = card.getByRole("button", { name: lt ? "Pasakyk tai balsu" : "Say it aloud" });
      check(`${label}: the microphone is reachable by scrolling the card`, await reachable(mic) && await card.evaluate((el) => el.scrollTop > 0));
      await snap("microphone");
      check(`${label}: Close is reachable at the top of the card`, await reachable(card.getByRole("button", { name: lt ? "Uždaryti" : "Close", exact: true })));
    }
    const reviewBefore = (await trace()).voice.length;
    await tap(page.locator(".glyph-opt").nth((q.answer + 1) % 3));
    await page.waitForFunction(() => window.__ew.store.getState().hud.glyph?.wrong.length === 1, null, { timeout: 10000 });
    check(`${label}: a wrong meaning: struck out, the words shown, the stone still waits`, await page.evaluate(() => { const g = window.__ew.store.getState().hud.glyph; return g.shown && !g.solved && !(window.__ew.store.getState().progress.cave?.lit ?? []).length; }));
    await snap("wrong-meaning");
    await page.waitForFunction((count) => window.__caveTrace.voice[count]?.result === true, reviewBefore, { timeout: 10000 });
    const readyPortrait = await portrait(page, [-8.2, -24.5, Math.PI / 2], width, height);
    if (!phone) await page.keyboard.press(String(q.answer + 1));
    else await tap(page.locator(".glyph-opt").nth(q.answer));
    await page.waitForFunction(() => window.__ew.store.getState().progress.cave?.lit?.includes("agua-1"), null, { timeout: 10000 });
    await page.locator(".stone-phrase-docked .stone-phrase-expand").waitFor();
    await portrait(page, [-8.2, -24.5, Math.PI / 2], width, height, readyPortrait);
    assert.equal(beforePortrait.glyph, q.id);
    await snap("first-solve-dock");
    const from = await state(), beforeReplay = (await trace()).voice.length;
    if (phone) await tap(page.locator(".stone-phrase-docked .glyph-play"));
    else await page.keyboard.press("r");
    await page.waitForFunction(() => window.__ew.voice() === "playing", null, { timeout: 5000 });
    await go(true, -1);
    try {
      await page.waitForFunction(([x, z, index]) => {
        const p = window.__ew.game.player.root.position;
        return Math.hypot(p.x - x, p.z - z) > 0.15 && window.__ew.voice() === "playing" && !window.__caveTrace.voice[index]?.end;
      }, [from.x, from.z, beforeReplay], { timeout: 5000 });
      await snap("solved-walking");
      await page.waitForFunction((index) => window.__caveTrace.voice[index]?.result === true, beforeReplay, { timeout: 8000 });
    } finally { await go(false, -1); }
    const replay = (await trace()).voice[beforeReplay];
    check(label + ": the same recorded line completes while the dock allows walking",
      replay.solved && replay.id === "agua-1" && replay.steeringAtEnd && !replay.aborted && replay.end - replay.at >= 1100, replay);
    check(label + ": the same phrase remains available", await page.locator(".glyph-card.solved").isVisible());
    assert.equal(await page.evaluate(() => window.__ew.store.getState().progress.phrases["x04-yaxche:agua_01"].count), 1);
    await tap(page.locator(".stone-phrase-expand"));
    assert.equal(await page.locator(".glyph-card.solved h2").textContent(), lt ? "Akmuo užsidegė!" : "The stone is lit!");
    const natural = page.locator('.glyph-line .nat[lang="' + learner + '"]');
    assert.equal(await natural.count(), 0, "natural translation defaults off");
    const glosses = await page.locator(".glyph-line .u .lt").allTextContents();
    assert(glosses.length >= 5 && (lt || glosses.includes("water")), JSON.stringify(glosses));
    await page.keyboard.press("n");
    assert.equal(await natural.textContent(), lt ? "Vanduo saugo atmintį." : "The water keeps the memory.");
    await snap("solved-expanded");
    if (phone) await page.locator(".glyph-x").tap(); else await page.keyboard.press("Escape");
    await page.waitForFunction(() => !window.__ew.store.getState().hud.glyph, null, { timeout: 5000 });
    s = await state();
    check(`${label}: the right one: the stone is lit, the card says two are left`, s.cave.lit.length === 1 && s.card.lit === 1, s.card);

    // ---- the gate to the second chamber: the chamber's own three stones are its key (nothing from the town: this
    // learner has finished no conversation there)
    await page.evaluate(() => {
      const { store, game: g } = window.__ew;
      store.getState().updateProgress((p) => { p.cave.lit = ["agua-1", "agua-2"]; });
      g.enterZone("gruta", { x: -7.4, z: -43.2, rot: Math.PI }, true);
    });
    await go(true);
    await page.waitForTimeout(2500);
    await go(false);
    s = await state();
    check(`${label}: two of the three stones lit: the gate stays shut, and the card says one stone is left`, s.z > -48.5 && s.card.lit === 2 && /1/.test(s.card.next) && s.card.open === 1, s);
    // the third stone, answered on its card as before: in front of it, by the falls
    await page.evaluate(() => window.__ew.game.enterZone("gruta", { x: 2.05, z: -37.6, rot: Math.PI + 0.25 }, true));
    await page.waitForFunction(() => window.__ew.store.getState().hud.prompt?.kind === "listen", null, { timeout: 20000 });
    await press();
    await page.waitForFunction(() => !!window.__ew.store.getState().hud.glyph, null, { timeout: 12000 });
    q = await page.evaluate(() => window.__ew.store.getState().hud.glyph);
    await page.waitForFunction(() => window.__ew.game.rig.stoneShotSettled);
    const lastBlue = await portrait(page, [1.6, -39.4, 0.25], width, height);
    await snap("last-glyph-blue");
    await page.evaluate(watchGate);
    await tap(page.locator(".glyph-opt").nth(q.answer));
    await page.locator(".stone-phrase-docked").waitFor();
    const lastGold = await portrait(page, [1.6, -39.4, 0.25], width, height, lastBlue);
    await snap("last-glyph-gold");
    await go(true);
    try {
      await page.waitForFunction(([x, , z]) => {
        const p = window.__ew.game.player.root.position;
        return window.__caveTrace.gate.some(({ walking, passageVisible, open }) => walking && passageVisible && open < 1)
          && Math.hypot(x - p.x, z - p.z) > 0.5;
      }, lastGold.player, { timeout: 4000 });
      await snap("opening-veil");
      await page.waitForFunction(() => window.__caveTrace.gate.at(-1)?.open === 1, null, { timeout: 12000 });
    } finally { await go(false); }
    await snap("veil-fully-open");
    check(`${label}: the physical gate and navigation unlock once while the card is docked`, await page.evaluate(() => {
      const { hud, progress } = window.__ew.store.getState();
      return progress.cave?.lit?.includes("agua-3") && hud.cave?.open === 2 && hud.cave?.lit === 3
        && hud.glyph?.solved && !hud.glyph.expanded && window.__caveTrace.unlocks === 1;
    }));
    const reward = await trace();
    const firstGate = reward.gate[0], finalGate = reward.gate.at(-1);
    const openingTime = finalGate.t - firstGate.t + firstGate.open * 1.4;
    assert(openingTime >= 1.399 && openingTime <= 1.451, JSON.stringify({ firstGate, finalGate }));
    assert.deepEqual(finalGate.delays.map((delay) => Math.round(delay * 1000)), [0, 180, 360]);
    assert(reward.gate.some(({ visibleLights, portrait, walking }) => (portrait || walking) && visibleLights[0]),
      "the nearest gold light appears at the carving or on the first turn");
    for (const light of [1, 2]) assert(reward.gate.some(({ visibleLights }) => visibleLights[light]), `path light ${light + 1} is visible`);
    assert.equal(reward.chimes.slice(reward.gateChimeStart).filter(({ kind }) => kind === "gate").length, 1);
    const openingMessage = page.locator(".toast p").filter({ hasText: lt ? /Kelias atviras.*El Jardín de Raíces/i : /The way is open.*El Jardín de Raíces/i });
    await openingMessage.waitFor({ timeout: 20000 });
    await snap("chamber-opening");
    s = await state();
    check(`${label}: the third stone lit without finishing any of the town's route`, s.cave.lit.length === 3 && s.card.open === 2
      && await page.evaluate(() => { const sits = window.__ew.store.getState().progress.sits; return !window.__ew.game.orderedSituations().some((q) => sits[q.id]?.completions); }), s.card);
    await page.waitForFunction(() => !window.__ew.game.caveWalkShotUntil, null, { timeout: 3000 });
    await steerTo(-9, -46.5);
    await steerTo(-13, -55);
    s = await state();
    check(`${label}: the learner walks through it with the same phrase available`, s.z < -49 && s.card.open === 2 && s.card.n === 2
      && await page.locator(".stone-phrase-docked .stone-phrase-expand").innerText() === q.text, s);
    await snap("garden-with-phrase");

    const cutIndex = (await trace()).voice.length;
    await tap(page.locator(".glyph-play"));
    await page.waitForFunction(() => window.__ew.voice() === "playing");
    await tap(page.locator(".glyph-x"));
    await page.waitForFunction((index) => window.__caveTrace.voice[index]?.result === false, cutIndex);
    const cut = await trace();
    check(label + ": local Close interrupts replay with no new unlock", cut.voice[cutIndex].aborted && cut.unlocks === 1);
    console.log("cave-media", label, JSON.stringify({ recordings: [...realSource], fixture: [...fallbackSource] }));
    console.log("cave-timeline", label, JSON.stringify({ ...cut, coldReadyMs }));

    // The expedition button uses the same exit as the water entrance even from the next chamber.
    const exit = page.locator(".cave-exit");
    assert.equal(await exit.getAttribute("aria-label"), lt ? "Baigti" : "Exit");
    await exit.click();
    await page.waitForFunction(() => window.__ew.game.zoneId === "town" && window.__ew.store.getState().hud.fade === 0, null, { timeout: 20000 });
    await page.waitForTimeout(600);
    s = await state();
    check(`${label}: back in the cenote's water by the cave's mouth, the grotto's card gone`, s.zone === "town" && s.swim && !s.card && Math.hypot(s.x + 139, s.z + 6) < 4, s);
    await snap("expedition-exit");
    if (process.env.B22_OUT) {
      const audio = await page.evaluate(() => window.__stopCaveAudio?.());
      if (audio) {
        const file = path.join(process.env.B22_OUT, label + ".webm");
        writeFileSync(file, Buffer.from(audio.data, "base64"));
        console.log("cave-audio", label, audio.startedAt, file);
      }
    }
    // (and the place is remembered: a reload down there comes back down there)
    await place("gruta", -3, -30, Math.PI);
    await page.waitForTimeout(400);
    await page.evaluate(() => window.__ew.game.savePlace());
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => window.__ew?.store?.getState().screen === "play" && window.__ew.game?.zoneId, null, { timeout: 120000 });
    s = await state();
    check(`${label}: reloaded in the grotto: still there, its stones and gates as left`, s.zone === "gruta" && s.cave.lit.length === 3 && s.cave.passed.includes("kin"), { zone: s.zone, cave: s.cave });
    check(`${label}: no page errors`, errors.length === 0, errors);
    await ctx.close();
  }
  console.log("cave: all checks passed");
} finally {
  await browser.close();
}
