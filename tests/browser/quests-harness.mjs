import assert from "node:assert/strict";
import { openPhoneMenu } from "./screen-harness.mjs";

export const questTestUrl = process.env.WORLD_TEST_URL || "http://127.0.0.1:8096";
export const worldStorage = process.env.WORLD_STORAGE || "puerto-colibri";
const progressKey = `${worldStorage}-progress-v1`;

export const questSizes = [[390, 844], [390, 664], [844, 390], [1280, 800]];

export async function checkEdition(page) {
  const { storage, TL, HL, lang } = await page.evaluate(async () => {
    const { EDITION, TL, HL } = await import("/tests/browser/fixtures/quest-content.mjs");
    return { storage: EDITION.storage, TL, HL, lang: document.documentElement.lang };
  });
  assert.equal(storage, worldStorage, "WORLD_STORAGE must match the Vite server's edition");
  assert.equal(lang, HL, "the page language matches the learner layer");
  return { TL, HL };
}

export async function questBrowser({ sound = false, tabTitle } = {}) {
  const { chromium } = await import(process.env.WORLD_PLAYWRIGHT_MODULE || "playwright");
  return chromium.launch({
    headless: true,
    ...(sound && { ignoreDefaultArgs: ["--mute-audio"] }),
    channel: process.env.WORLD_BROWSER_CHANNEL || "chromium",
    args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", ...(!sound ? ["--mute-audio"] : []),
      ...(tabTitle ? [`--auto-select-tab-capture-source-by-title=${tabTitle}`] : [])],
  });
}

// A short silent PCM wave, served in place of recorded clips.
const silentClip = Buffer.alloc(1644);
silentClip.write("RIFF", 0);
silentClip.writeUInt32LE(silentClip.length - 8, 4);
silentClip.write("WAVEfmt ", 8);
silentClip.writeUInt32LE(16, 16);
silentClip.writeUInt16LE(1, 20);
silentClip.writeUInt16LE(1, 22);
silentClip.writeUInt32LE(8000, 24);
silentClip.writeUInt32LE(16000, 28);
silentClip.writeUInt16LE(2, 32);
silentClip.writeUInt16LE(16, 34);
silentClip.write("data", 36);
silentClip.writeUInt32LE(silentClip.length - 44, 40);

export function silenceClips(context, allowLocal = false) {
  return context.route(/\.mp3(?:\?|$)/, (route) => allowLocal && new URL(route.request().url()).origin === new URL(questTestUrl).origin
    ? route.continue() : route.fulfill({
    contentType: "audio/wav", body: silentClip, headers: { "access-control-allow-origin": "*" },
  }));
}

export async function openQuestTown(browser, width, height, speech = false, { sound = false, reducedMotion, url = questTestUrl, firstFrame = false, objective } = {}) {
  const phone = width < 500 || height < 500;
  const context = await browser.newContext({
    viewport: { width, height }, reducedMotion, ...(phone ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}),
  });
  try {
    await silenceClips(context);
    if (sound) await context.route(/\/sfx\/[^/]+\.mp3(?:\?|$)/, (route) => route.continue());
    await context.addInitScript(({ key, speech, sound, objective }) => {
      localStorage.setItem(key, JSON.stringify({
        version: 1,
        profile: { name: "Test", surname: "Tester", gender: "f", lookId: "f1",
          look: { skin: "#f2d3bd", hair: { style: "long", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" } },
        settings: { v: 6, play: "town", quality: "low", scenes: false, volume: sound ? 0.65 : 0, sounds: sound ? 0.55 : 0, phoneCalls: false },
        sits: {}, phrases: {}, seenIntro: {}, started: 1, objective,
        place: { zone: "town", x: 0, z: 0, rot: 0 }, coach: { done: true, view: true },
      }));
      sessionStorage.setItem("ew-play-now", "1");
      delete window.SpeechRecognition;
      delete window.webkitSpeechRecognition;
      if (speech) {
        class Recognition {
          start() { window.__questReader = this; queueMicrotask(() => this.onstart?.()); }
          abort() {
            if (window.__questReader === this) window.__questReader = null;
            queueMicrotask(() => this.onend?.());
          }
          stop() { this.abort(); }
        }
        window.SpeechRecognition = Recognition;
        window.__questSpeak = (text) => {
          const reader = window.__questReader;
          if (!reader?.onresult) return false;
          reader.onspeechstart?.();
          reader.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: text }], { isFinal: true })] });
          reader.onspeechend?.();
          return true;
        };
      }
    }, { key: progressKey, speech, sound, objective });
    if (firstFrame) await context.addInitScript(() => {
      const sample = () => {
        const world = window.__ew;
        if (world?.store.getState().screen === "play" && world.game?.ledges?.ready
          && world.game.renderer?.info.render.frame > 0 && document.querySelector(".toolbar")) {
          window.__firstPlayableFrame = performance.now();
        } else requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    });
    const page = await context.newPage();
    page.setDefaultTimeout(60000);
    await page.goto(url, { waitUntil: "domcontentloaded" });
    const languages = await checkEdition(page);
    await page.waitForFunction(() => window.__ew?.store.getState().screen === "play" && document.querySelector(".toolbar"), null, { timeout: 180000 });
    await page.evaluate((sound) => {
      if (!sound) window.__ew.audio.play = async () => true;
      return document.fonts.ready.then(() => undefined);
    }, sound);
    return { context, page, languages, press: (locator) => phone ? locator.tap() : locator.click() };
  } catch (error) {
    await context.close();
    throw error;
  }
}

export async function approachAndTalk(page, id, situation) {
  await page.evaluate(({ id, situation }) => {
    const { game } = window.__ew;
    const actor = game.npcs.find((npc) => npc.id === id);
    const { x, z } = actor.approach;
    game.enterZone("town", { x, z, rot: Math.atan2(actor.home.x - x, actor.home.z - z) }, true);
    game.talkTo(id, situation);
  }, { id, situation });
}

export async function talkTo(page, id, situation) {
  await approachAndTalk(page, id, situation);
  await page.waitForFunction(({ id, situation }) => {
    const { active, hostId, sitId } = window.__ew.store.getState().conv;
    return active && hostId === id && sitId === situation;
  }, { id, situation });
  await page.locator(".scene-start").click();
}

export async function answer(page, step, text) {
  await page.waitForFunction((step) => {
    const { game, store } = window.__ew;
    return store.getState().conv.phase === "you" && game.activeSession?.conv.effectiveStep()?.id === step;
  }, step);
  await page.evaluate((text) => window.__ew.game.activeSession.submit(text), text);
}

export async function closeChat(page) {
  await page.waitForFunction(() => window.__ew.store.getState().conv.phase === "ended");
  await page.evaluate(() => window.__ew.game.closeConversation());
}

export async function openPhone(page, press) {
  await openPhoneMenu(page);
  await press(page.locator('.toolbar [data-pad-tool="phone"]:visible'));
}

export async function checkGlossStack(line, sentence, { TL, HL }) {
  const gloss = line.locator(".kit-gloss-compact");
  const target = gloss.locator(`span[lang=${TL}]`);
  const helper = gloss.locator(`small[lang=${HL}]`);
  assert.equal(await target.textContent(), sentence.en);
  assert.equal(await helper.textContent(), sentence.nat);
  assert(await gloss.evaluate((gloss) => {
    const target = gloss.querySelector("span");
    const helper = gloss.querySelector("small");
    return helper.getBoundingClientRect().top >= target.getBoundingClientRect().bottom
      && parseFloat(getComputedStyle(helper).fontSize) < parseFloat(getComputedStyle(target).fontSize);
  }), "the smaller gloss sits below the target language");
}

export async function checkHud(page, target) {
  const { box, width, height, obstacles } = await page.evaluate((target) => {
    const selectors = ".objective-card, .coach, .phone-ring, .town-toasts .toast, .zone-banner, .directions-card, .photo-chip, .minimap, .toolbar .icon-btn, .joy, .jump-btn, .act-btn, .prompt";
    const node = document.querySelector(target);
    return {
      box: node.getBoundingClientRect().toJSON(), width: innerWidth, height: innerHeight,
      obstacles: [...document.querySelectorAll(selectors)].filter((el) =>
        el !== node && el.getClientRects().length && getComputedStyle(el).visibility !== "hidden")
        .map((el) => ({ name: el.className, ...el.getBoundingClientRect().toJSON() })),
    };
  }, target);
  assert(box.left >= 0 && box.right <= width && box.top >= 0 && box.bottom <= height, JSON.stringify(box));
  for (const item of obstacles) {
    assert(box.right <= item.left || box.left >= item.right || box.bottom <= item.top || box.top >= item.bottom,
      JSON.stringify({ target, box, obstacle: item }));
  }
}

// The recording is an optional companion to the existing frame sheets. Only the game tab is captured.
export const photoTakeTitle = "Photowalk street take";

export async function startPhotoTake(page) {
  try {
    await page.evaluate((title) => { document.title = title; }, photoTakeTitle);
    await page.evaluate(() => {
      window.__photoTake = {};
      const constraints = { video: { displaySurface: "browser", width: { ideal: innerWidth }, height: { ideal: innerHeight },
        frameRate: { ideal: 60, max: 60 } }, audio: true,
        preferCurrentTab: true, selfBrowserSurface: "include", surfaceSwitching: "exclude", systemAudio: "exclude" };
      navigator.mediaDevices.getDisplayMedia(constraints).then((stream) => {
        const take = window.__photoTake;
        const settings = stream.getVideoTracks()[0]?.getSettings();
        if (take.error || settings?.displaySurface !== "browser" || !stream.getAudioTracks().length) {
          stream.getTracks().forEach((track) => track.stop());
          take.error ||= "Expected the game tab and its audio track";
          return;
        }

        const audioContext = new AudioContext();
        const meter = audioContext.createAnalyser();
        audioContext.createMediaStreamSource(stream).connect(meter);
        void audioContext.resume().catch(() => {});
        const samples = new Float32Array(meter.fftSize);
        take.level = () => {
          meter.getFloatTimeDomainData(samples);
          return Math.sqrt(samples.reduce((sum, value) => sum + value * value, 0) / samples.length);
        };
        const recorder = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp8,opus", videoBitsPerSecond: 5_000_000 });
        const chunks = [];
        recorder.ondataavailable = ({ data }) => chunks.push(data);
        recorder.start();
        take.stop = () => new Promise((resolve, reject) => {
          recorder.onstop = () => {
            stream.getTracks().forEach((track) => track.stop());
            void audioContext.close();
            const reader = new FileReader();
            reader.onerror = () => reject(reader.error);
            reader.onload = () => resolve({ settings, data: String(reader.result).split(",")[1] });
            reader.readAsDataURL(new Blob(chunks, { type: recorder.mimeType }));
          };
          recorder.stop();
        });
      }).catch((error) => { window.__photoTake.error = error.message; });
    });
    await page.waitForFunction(() => window.__photoTake.stop || window.__photoTake.error, null, { timeout: 8000 });
    const error = await page.evaluate(() => window.__photoTake.error);
    if (error) throw new Error(error);
    return true;
  } catch (error) {
    const reason = error.message.split("\n")[0];
    await page.evaluate((reason) => {
      const take = window.__photoTake;
      if (!take) return;
      if (take.stop) void take.stop();
      take.error = reason;
    }, reason).catch(() => {});
    console.warn(`Tab take unavailable: ${reason}`);
    return false;
  }
}

export async function stopPhotoTake(page, path, metrics) {
  try {
    const { settings, data } = await page.evaluate(() => window.__photoTake.stop());
    assert(data.length > 0, "the tab recorder returned media");
    const { writeFile, mkdir } = await import("node:fs/promises");
    const { dirname } = await import("node:path");
    await mkdir(dirname(path), { recursive: true });
    await writeFile(`${path}.webm`, Buffer.from(data, "base64"));
    await writeFile(`${path}.json`, JSON.stringify({ capture: settings, ...metrics }, null, 2));
    console.log(`Saved ${path}.webm with tab audio (${settings.width}×${settings.height}, track rate ${settings.frameRate} fps)`);
    const viewport = page.viewportSize();
    if (settings.width !== viewport.width || settings.height !== viewport.height || settings.frameRate !== 60)
      console.warn(`${path}: capture track differs from the requested viewport or frame rate`);
    for (const voice of metrics.voices) {
      if (!voice.played || voice.signalFrames < 3) console.warn(`${path}: ${voice.id} ${voice.voice} speech unverified in the captured mix`);
    }
  } catch (error) {
    console.warn(`Could not save ${path}.webm: ${error.message.split("\n")[0]}`);
  }
}

export async function watchPhotoStreet(page, sound) {
  const keys = await page.evaluate(async () => {
    const { PHOTO_THINGS, PHOTO_WALK_NPC, PHOTO_WALK_LINES, PHOTO_WALK_SITUATION } = await import("/src/content/photo-walk-lines.ts");
    const { conversationLine } = await import("/src/game/kit/lines.ts");
    const { audioKey } = await import("/src/audio-key.ts");
    const { npcVoice } = await import("/src/content/voices.ts");
    const { NPCS } = await import("/src/content/npcs.ts");
    const { audio, game, store, townQuests } = window.__ew;
    if (!store.getState().settings.volume) store.getState().setSettings({ volume: 0.65 });
    const npc = NPCS[PHOTO_WALK_NPC];
    const lines = new Map(PHOTO_THINGS.flatMap(({ id }) => [["w", "clue"], ["n", "name"]].map(([prefix, voice]) => {
      const text = conversationLine(PHOTO_WALK_SITUATION, PHOTO_WALK_NPC, `pw_${prefix}_${id}`, PHOTO_WALK_LINES, false).say;
      return [text, { id, voice }];
    })));
    const watch = window.__photoStreet = { voices: [], flashes: [], frames: [], filings: [], dialogs: [], empty: 0,
      next: PHOTO_THINGS[PHOTO_THINGS.findIndex(({ id }) => id === "mailbox") + 1].id };
    const play = audio.play.bind(audio);
    audio.play = async (...args) => {
      const voice = lines.get(args[2]);
      const call = voice && args[3]?.optional && { ...voice, at: performance.now(), signalFrames: 0,
        conversation: store.getState().conv.active, modal: game.quests.active, played: null };
      if (call) watch.voices.push(call);
      const ok = await play(...args);
      if (call) call.played = ok;
      return ok;
    };
    townQuests.subscribe(({ feedback, filed, screen }, before) => {
      if (screen && screen !== before.screen) watch.dialogs.push(screen);
      if (feedback?.kind === "empty" && feedback !== before.feedback) watch.empty++;
      if (!filed || filed === before.filed) return;
      if (filed.id === before.filed?.id) {
        watch.filings.at(-1).settled = performance.now();
        return;
      }
      const { x, z } = game.player.root.position;
      const { at } = filed;
      watch.filings.push({ id: filed.id, x, z, at, jpeg: !!filed.jpeg, animated: !!filed.crop, settled: filed.crop ? null : at,
        reduced: matchMedia("(prefers-reduced-motion: reduce)").matches, modal: game.quests.active,
        stick: !!document.querySelector(".hud .joy") });
    });
    const flashNodes = new WeakSet();
    const rect = (node) => node.getBoundingClientRect().toJSON();
    const observer = new MutationObserver(() => {
      const flash = document.querySelector(".photo-flash");
      if (flash && !flashNodes.has(flash)) {
        flashNodes.add(flash);
        const finder = document.querySelector(".photo-finder");
        const style = getComputedStyle(flash);
        watch.flashes.push({ area: rect(flash), finder: finder && rect(finder),
          duration: style.animationDuration, opacity: Number(style.opacity) });
      }
      const print = document.querySelector(".photo-album-print"), filing = watch.filings.at(-1);
      if (print && filing && print.dataset.photoId === filing.id && filing.duration === undefined) {
        const animation = print.getAnimations()[0];
        filing.duration = animation?.effect.getTiming().duration ?? 0;
        filing.thumbnail = rect(print);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["src", "data-photo-id"] });
    const sample = (at) => {
      const { calls, frame } = game.renderer.info.render;
      if (watch.sampling) {
        const voice = watch.voices.at(-1);
        if (voice?.played === null && audio.getState() === "playing" && at - voice.at > 140 && window.__photoTake?.level?.() > 0.004) voice.signalFrames++;
        const { x, z } = game.player.root.position;
        const print = document.querySelector(".photo-album-print");
        if (watch.frames.at(-1)?.frame !== frame) watch.frames.push({ at, frame, calls, x, z,
          printWidth: print?.getBoundingClientRect().width, stick: !!document.querySelector(".hud .joy") });
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
    return [...lines.keys()].map((text) => audioKey(npcVoice(npc), npc.speed ?? 1, text));
  });
  if (sound) await page.route(new RegExp(`/(?:${keys.join("|")})\\.mp3(?:\\?|$)`), (route) =>
    new URL(route.request().url()).origin === new URL(questTestUrl).origin ? route.continue() : route.abort());
}

export async function startMailboxApproach(page) {
  return page.evaluate(() => {
    const { game, store } = window.__ew;
    game.setObjective("s65a-passport");
    const { x, z } = game.town.photoSpots.find(({ id }) => id === "mailbox");
    const door = game.doors.find(({ loc }) => loc === "post-office");
    const turn = Math.sign(x - door.x) || 1;
    game.enterZone("town", { x: x + turn * 1.1, z: z - 8.7, rot: 0 }, true);
    store.getState().setHud({ coach: { step: "walk", ok: false }, zoneBanner: null });
    store.getState().setSettings({ textSize: 1.35, cameraFollow: false });
    window.__photoStreet.sampling = true;
    return { x, z, turn };
  });
}

export async function walkToMailbox(page, { x, z, turn }) {
  const legs = [
    { axis: "z", target: z - 6.6, sign: 1, direction: [0, 0.65] },
    { axis: "x", target: x + turn * 0.28, sign: -turn, direction: [turn * 0.62, 0] },
    { axis: "z", target: z - 4.75, sign: 1, direction: [0, 0.62] },
  ];
  for (const leg of legs) await withStreetInput(page, leg.direction, async (start) => {
    await start();
    await page.waitForFunction(({ axis, target, sign }) => (window.__ew.game.player.root.position[axis] - target) * sign >= 0,
      leg, { timeout: 12000 });
  });
}

async function withStreetInput(page, [dx, dy], run) {
  const phone = await page.evaluate(() => navigator.maxTouchPoints > 0);
  if (!phone) {
    const key = dy > 0 ? "w" : dy < 0 ? "s" : dx > 0 ? "d" : "a";
    try { return await run(() => page.keyboard.down(key)); }
    finally { await page.keyboard.up(key); }
  }
  const center = await page.locator(".hud .joy").evaluate((stick) => {
    const { x, y, width, height } = stick.getBoundingClientRect();
    const center = { x: x + width / 2, y: y + height / 2 };
    if (!stick.contains(document.elementFromPoint(center.x, center.y))) throw new Error("The player's thumb cannot reach the stick");
    return center;
  });
  const touch = await page.context().newCDPSession(page);
  let down = false;
  try {
    return await run(async () => {
      await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [center] });
      down = true;
      await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: center.x + 60 * dx, y: center.y - 60 * dy }] });
    });
  } finally {
    if (down) await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await touch.detach();
  }
}

export async function shootAndStep(page, shutter) {
  await withStreetInput(page, [0, -0.65], async (start) => {
    await shutter();
    await start();
    await page.waitForFunction(() => {
      const { filings, frames } = window.__photoStreet;
      const exposure = filings[0], footstep = frames.at(-1);
      return exposure?.settled != null && footstep?.at >= exposure.settled + 80
        && Math.hypot(footstep.x - exposure.x, footstep.z - exposure.z) > 0.22;
    }, null, { timeout: 6000 });
  });
}

export async function shootNextPhoto(page, press, shutter) {
  const next = await page.evaluate(() => window.__photoStreet.next);
  await page.waitForFunction((id) => window.__ew.townQuests.getState().pinned === id, next);
  await press(page.locator(".hud .photo-replay"));
  await page.waitForFunction((id) => window.__photoStreet.voices.some((call) => call.id === id && call.voice === "clue"), next);
  // Seed the next approach independently of the town's pathfinding. Finish the approach with the normal controls.
  await page.evaluate((id) => {
    const { game } = window.__ew;
    const { x, z } = game.town.photoSpots.find((spot) => spot.id === id);
    const pose = id === "pinata" ? { x: x + 0.4, z: z + 7, rot: Math.PI }
      : { x: x + 7, z: z + 0.4, rot: -Math.PI / 2 };
    game.enterZone("town", pose, true);
  }, next);
  await withStreetInput(page, [0, 0.65], async (start) => {
    await start();
    await page.waitForFunction((id) => {
      const { game } = window.__ew;
      const axis = id === "pinata" ? "z" : "x";
      const spot = game.town.photoSpots.find((spot) => spot.id === id);
      return game.player.root.position[axis] < spot[axis] + 6;
    }, next, { timeout: 12000 });
  });
  await page.locator(`.photo-chip[data-near="${next}"]`).waitFor();
  await page.locator('.photo-finder[data-pinned="true"]').waitFor();
  await shutter();
  await page.waitForFunction((id) => window.__photoStreet.filings.some((filing) => filing.id === id && filing.settled !== null), next);
  const outcome = await page.evaluate(() => {
    const { dialogs, filings } = window.__photoStreet;
    return { dialogs, shots: filings.map(({ id, jpeg, modal }) => ({ id, jpeg, modal })) };
  });
  assert.deepEqual(outcome, { dialogs: [], shots: ["mailbox", next].map((id) => ({ id, jpeg: true, modal: false })) });
  await page.locator(".photo-album-print").evaluate((img) => img.decode());
  return next;
}

export async function checkLandscapeFinder(page) {
  const result = await page.evaluate(() => {
    const { game, store } = window.__ew;
    const viewport = [innerWidth, innerHeight];
    const finder = document.querySelector(".photo-finder");
    const { x, y, z } = game.town.photoSpots.find((spot) => spot.id === "mailbox");
    const subject = game.player.root.position.clone().set(x, y, z).project(game.rig.cam);
    const box = finder.getBoundingClientRect();
    const corners = [...finder.querySelectorAll("i")].map((corner) => {
      const { left, right, top, bottom } = corner.getBoundingClientRect();
      return [(left + right) / 2, (top + bottom) / 2];
    });
    const points = [...corners, [(subject.x + 1) * innerWidth / 2, (1 - subject.y) * innerHeight / 2]];
    const control = document.querySelector(".photo-controls").getBoundingClientRect();
    const coach = document.querySelector(".coach-photo-dock").getBoundingClientRect();
    const blocked = points.map(([px, py]) => {
      const node = document.elementFromPoint(px, py);
      return { inFrame: px > box.left && px < box.right && py > box.top && py < box.bottom,
        overlay: node?.closest(".coach, .objective-card, .photo-controls, .photo-clue, .toolbar, .minimap, .joy, .prompt")?.className ?? null };
    });
    return { viewport, scale: store.getState().settings.textSize, corners: corners.length, blocked,
      docked: coach.right < box.left && coach.top >= 0, separate: control.top >= box.bottom, containsControls: control.bottom <= innerHeight };
  });
  assert.deepEqual(result.viewport, [844, 390]);
  assert(result.scale === 1.35 && result.corners === 4 && result.docked && result.separate && result.containsControls, JSON.stringify(result));
  assert(result.blocked.every(({ inFrame, overlay }) => inFrame && !overlay), JSON.stringify(result));
}

export async function checkStreetFiling(page) {
  await page.waitForFunction(() => {
    const { filings, voices } = window.__photoStreet;
    return filings[0]?.settled != null && voices.some(({ voice, played }) => voice === "name" && played !== null);
  });
  assert(await page.evaluate(() => window.__photoStreet.filings[0].jpeg), "the shutter filed a JPEG");
  const thumbnail = await page.locator(".photo-album-print").evaluate(async (img) => {
    await img.decode();
    return { width: img.naturalWidth, height: img.naturalHeight, animations: img.getAnimations().length,
      box: img.getBoundingClientRect().toJSON() };
  });
  const result = await page.evaluate(() => {
    const { game, store } = window.__ew;
    const watch = window.__photoStreet;
    watch.sampling = false;
    const name = watch.voices.find(({ voice }) => voice === "name");
    const exposure = watch.filings[0];
    const { x, z, at, settled } = exposure;
    const frames = watch.frames;
    const filing = frames.filter((frame) => frame.at >= at && frame.at <= settled);
    const distance = (frame) => Math.hypot(frame.x - x, frame.z - z);
    const printWidths = filing.map((frame) => frame.printWidth).filter(Number.isFinite);
    const deltas = frames.slice(1).map((sample, index) => sample.at - frames[index].at).sort((a, b) => a - b);
    return { exposure, voices: watch.voices, name, moved: Math.max(0, ...filing.map(distance)),
      movedAfterShutter: Math.max(0, ...frames.filter((frame) => frame.at >= at).map(distance)),
      flightWidthChange: printWidths.length ? Math.max(...printWidths) - Math.min(...printWidths) : 0,
      found: store.getState().progress.photoWalk.found, flashes: watch.flashes,
      mode: game.quests.active, thumb: navigator.maxTouchPoints > 0,
      stickThroughFiling: frames.filter((frame) => frame.at >= at).every((frame) => frame.stick),
      performance: { renderedDuringFiling: filing.length,
        medianFrameMs: deltas[Math.floor(deltas.length / 2)], slowestFrameMs: deltas.at(-1),
        peakDrawCalls: Math.max(...frames.map(({ calls }) => calls)) } };
  });
  assert.deepEqual(result.found, ["mailbox"]);
  assert.equal(result.mode, false);
  assert.equal(result.exposure.modal, false);
  assert.deepEqual([thumbnail.width, thumbnail.height, thumbnail.animations], [160, 120, 0]);
  assert.equal(result.name.modal, false);
  assert(result.movedAfterShutter > 0.22, "the player can take a step as the print files");
  if (result.thumb) assert(result.exposure.stick && result.stickThroughFiling, "the stick stays mounted through shutter-down and departure");
  if (result.exposure.reduced) {
    assert.equal(result.exposure.animated, false);
    assert.equal(result.exposure.duration, 0);
    assert.equal(result.flashes.length, 0);
    for (const edge of ["left", "top", "right", "bottom"])
      assert(Math.abs(thumbnail.box[edge] - result.exposure.thumbnail[edge]) < 1, "the reduced-motion thumbnail stays in place");
    return result;
  }
  assert.equal(result.exposure.animated, true);
  assert(result.moved > 0.15, `walked ${result.moved} m during the filing`);
  assert(result.flightWidthChange > 20, `print changed width by ${result.flightWidthChange} px during the flight`);
  assert(result.name.at - result.exposure.at >= 398, "the name follows the filing");
  assert.equal(result.exposure.duration, 400);
  assert.equal(result.flashes.length, 1);
  const [{ area, finder, duration, opacity }] = result.flashes;
  assert.equal(duration, "0.1s");
  assert(opacity <= 0.35, "the subject stays visible through the flash");
  for (const edge of ["left", "top", "right", "bottom"]) assert(Math.abs(area[edge] - finder[edge]) < 1, "the flash stays in the finder");
  return result;
}
