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

export async function questBrowser({ sound = false } = {}) {
  const { chromium } = await import(process.env.WORLD_PLAYWRIGHT_MODULE || "playwright");
  return chromium.launch({
    headless: true,
    ...(sound && { ignoreDefaultArgs: ["--mute-audio"] }),
    channel: process.env.WORLD_BROWSER_CHANNEL || "chromium",
    args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", ...(!sound ? ["--mute-audio"] : [])],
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

export async function openQuestTown(browser, width, height, speech = false, { sound = false } = {}) {
  const phone = width < 500 || height < 500;
  const context = await browser.newContext({
    viewport: { width, height }, ...(phone ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}),
  });
  try {
    await silenceClips(context, sound);
    await context.addInitScript(({ key, speech, sound }) => {
      localStorage.setItem(key, JSON.stringify({
        version: 1,
        profile: { name: "Test", surname: "Tester", gender: "f", lookId: "f1",
          look: { skin: "#f2d3bd", hair: { style: "long", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" } },
        settings: { v: 6, play: "town", quality: "low", scenes: false, volume: sound ? 0.65 : 0, sounds: sound ? 0.55 : 0, phoneCalls: false },
        sits: {}, phrases: {}, seenIntro: {}, started: 1,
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
    }, { key: progressKey, speech, sound });
    const page = await context.newPage();
    page.setDefaultTimeout(60000);
    await page.goto(questTestUrl, { waitUntil: "domcontentloaded" });
    const languages = await checkEdition(page);
    await page.waitForFunction(() => window.__ew?.store.getState().screen === "play" && document.querySelector(".toolbar"), null, { timeout: 180000 });
    await page.evaluate(() => {
      window.__ew.audio.play = async () => true;
      return document.fonts.ready.then(() => undefined);
    });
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
  const title = await page.evaluate(async () => (await import("/tests/browser/fixtures/quest-content.mjs")).L("Telefonas (P)"));
  await press(page.locator(".toolbar").getByRole("button", { name: title, exact: true }));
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
