// The conversation's phrase rows: the controls sit side by side at the left when they fit with the phrase on one line.
// Check the layout, the touch targets, and practice at the three text sizes and all gloss/IPA settings.
// WORLD_TEST_URL=http://127.0.0.1:5188 WORLD_STORAGE=english-world WORLD_SIT=s69-local WORLD_PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs node tests/browser/phrase-rows.mjs
import assert from "node:assert/strict";
const { chromium } = await import(process.env.WORLD_PLAYWRIGHT_MODULE || "playwright");
const base = process.env.WORLD_TEST_URL || "http://127.0.0.1:5188";
const storage = process.env.WORLD_STORAGE || "english-world";
const sit = process.env.WORLD_SIT || "s69-local";
const check = (name, value, detail) => {
  assert(value, `${name}: ${JSON.stringify(detail)}`);
  console.log("ok", name);
};
const viewports = [
  [375, 667, true], [390, 844, true], [430, 932, true], [844, 390, true],
  [820, 1180, true], [1280, 800, false],
];
const close = (a, b) => Math.abs(a - b) < 1;
const centerX = (box) => (box.l + box.r) / 2;
const centerY = (box) => (box.t + box.b) / 2;
const inside = (box, row) => box.l >= row.l - 0.5 && box.r <= row.r + 0.5 && box.t >= row.t - 0.5 && box.b <= row.b + 0.5;
const layoutSettled = (page) => page.evaluate(async () => {
  await new Promise(requestAnimationFrame);
  await document.fonts.ready;
  await new Promise(requestAnimationFrame);
  await new Promise(requestAnimationFrame);
});

function readRows(page, touch) {
  return page.evaluate((touch) => [...document.querySelectorAll(".guide-examples .gx:has(.gx-btns)")].map((r) => {
    const rect = (el) => {
      const b = el.getBoundingClientRect();
      return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height };
    };
    const buttons = r.querySelector(".gx-btns");
    const play = buttons.querySelector(".play"), rp = buttons.querySelector(".rp-btn");
    const text = r.querySelector(".gx-text"), phrase = text.querySelector(".il");
    const keeper = r.querySelector("[data-keeper-answer]");
    const starRight = (phrase) => {
      const star = phrase.querySelector(".nat-star");
      if (!star) return null;
      const hit = getComputedStyle(star, "::before");
      return rect(star).l + parseFloat(hit.left) + parseFloat(hit.width);
    };
    // Take an independent reading of the unwrapped phrase in the same CSS context.
    const probe = phrase.cloneNode(true);
    Object.assign(probe.style, { position: "fixed", inlineSize: "max-content", visibility: "hidden" });
    text.append(probe);
    const unwrapped = rect(probe);
    const starExtent = starRight(probe);
    const savedExtent = probe.querySelector(".u:last-child .u-dot")?.getBoundingClientRect().right;
    probe.remove();
    const rowGap = parseFloat(getComputedStyle(r).columnGap);
    const inlineActions = rect(play).w + (rp ? rect(rp).w + parseFloat(getComputedStyle(buttons).columnGap) : 0);
    const available = rect(r).w - inlineActions - (keeper ? rect(keeper).w + rowGap : 0);
    const needed = Math.max(unwrapped.w, (starExtent ?? unwrapped.l) - unwrapped.l, (savedExtent ?? unwrapped.l) - unwrapped.l) + rowGap;
    const parts = [...phrase.querySelectorAll(".u > :is(.en, .lt, .ipa)")].flatMap((word) => {
      if (!word.firstChild) return [];
      const range = document.createRange();
      range.selectNodeContents(word.firstChild);
      return [...range.getClientRects()].map((b) => ({ en: word.matches(".en"), t: b.top, l: b.left, r: b.right }));
    });
    const wordRects = parts.filter((b) => b.en);
    const oneLine = wordRects.every((b) => Math.abs(b.t - wordRects[0].t) < 1);
    const textBox = rect(phrase);
    const textFits = parts.every((b) => b.l >= textBox.l - 0.5 && b.r <= textBox.r + 0.5);
    // Scroll each target into view before probing it, including in the short landscape scroller.
    const reach = (el) => {
      el.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
      const b = el.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
      const hit = (dx, dy) => { const e = document.elementFromPoint(cx + dx, cy + dy); return e === el || el.contains(e); };
      let up = 0, down = 0, side = 0;
      while (up < 40 && hit(0, -(up + 1))) up++;
      while (down < 40 && hit(0, down + 1)) down++;
      while (side < 40 && hit(side + 1, 0) && hit(-(side + 1), 0)) side++;
      return { up, down, side };
    };
    const result = text.querySelector(".rp-res");
    return {
      row: rect(r), play: rect(play), rp: rp && rect(rp), phrase: textBox, result: result && rect(result),
      needed, available, fits: needed <= available, oneLine, textFits, starRight: starRight(phrase),
      playReach: touch && reach(play), rpReach: touch && rp && reach(rp),
      name: rp?.getAttribute("aria-label"), tip: rp?.getAttribute("title"), words: rp?.innerText.trim(),
      playName: play.getAttribute("aria-label"), playTip: play.getAttribute("title"),
      focusable: text.tabIndex === 0 && text.getAttribute("role") === "region",
    };
  }), touch);
}

function checkRows(label, rows, touch) {
  check(`${label}: each phrase has a pair of buttons`, rows.length > 0 && rows.every((r) => r.rp), rows.length);
  for (const [i, r] of rows.entries()) {
    const name = `${label}: row ${i + 1}`;
    check(`${name}: both buttons and the phrase are inside the row`, r.textFits && [r.play, r.rp, r.phrase].every((b) => inside(b, r.row)), r);
    if (r.fits) {
      check(`${name}: the inline speaker and mic lead the phrase with 4 px and 8 px gaps`,
        r.oneLine && close(r.play.l, r.row.l)
        && close(r.rp.l - r.play.r, 4) && close(r.phrase.l - r.rp.r, 8)
        && close(centerY(r.play), centerY(r.phrase)) && close(centerY(r.rp), centerY(r.phrase))
        && (r.starRight === null || r.starRight <= r.phrase.r + 0.5), r);
    } else {
      check(`${name}: the buttons are stacked at the left of the phrase`,
        r.rp.t >= r.play.b && close(centerX(r.rp), centerX(r.play))
        && close(r.play.l, r.row.l) && close(r.phrase.l - Math.max(r.play.r, r.rp.r), 8), r);
    }
    check(`${name}: both buttons have names and tooltips, and the phrase region is focusable`,
      r.words === "" && r.name && r.tip && r.playName && r.playTip && r.focusable, r);
    if (touch) {
      check(`${name}: each button takes a 44 px finger`,
        [r.play, r.rp].every((b) => b.w >= 44 && b.h >= 44)
        && [r.playReach, r.rpReach].every(({ up, down, side }) => up + down + 1 >= 43 && side * 2 + 1 >= 43), r);
    }
  }
}

const browser = await chromium.launch({ channel: process.env.WORLD_BROWSER_CHANNEL || "chromium", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });
try {
  for (const [width, height, touch] of viewports) {
    const label = `${width}×${height}`;
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: touch ? 2 : 1, isMobile: touch, hasTouch: touch });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const progress = {
      version: 1,
      profile: { name: "Test", gender: "m", lookId: "m1", look: { skin: "#f2d3bd", hair: { style: "short", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" } },
      settings: { v: 5, play: "town", quality: "low", scenes: false, volume: 0, sounds: 0, textSize: 1, suggestions: true, sayLt: true, sayIpa: false, lt: true },
      sits: {}, phrases: {}, seenIntro: {}, started: 1, place: { zone: "town", x: 28, z: -14.6, rot: Math.PI }, coach: { done: true, run: true },
    };
    await page.addInitScript(([k, v, seedWeather]) => {
      localStorage.setItem(k, v); try { sessionStorage.setItem("ew-play-now", "1"); } catch {}
      // (a browser that can listen, so the repeat button shows; it hears nothing)
      if (!window.SpeechRecognition && !window.webkitSpeechRecognition) window.webkitSpeechRecognition = class { start() {} stop() {} abort() {} addEventListener() {} removeEventListener() {} };
      if (seedWeather) {
        // Seed Rosa's weather opener so the short replies are available on both small phones.
        const now = Date.now.bind(Date), period = 2 ** 32;
        const weatherDate = Math.floor(now() / period) * period + 4;
        Date.now = () => window.__ew?.game?.conversationLoads ? weatherDate : now();
      }
    }, [`${storage}-progress-v1`, JSON.stringify(progress), sit === "s69-local"]);
    await page.goto(base, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => window.__ew?.store?.getState().screen === "play", null, { timeout: 120000 });
    await page.evaluate((id) => { window.__ew.coach?.finish?.(); window.__ew.game.startScenario(id); }, sit);
    // the learner's turn (past the scene's card, and reading on where a voice clip is not there to play)
    let turn = false;
    for (let i = 0; i < 100 && !turn; i++) {
      turn = await page.evaluate(() => { const c = window.__ew.store.getState().conv; return c.active && c.phase === "you" && c.suggest.length > 0 && !!document.querySelector(".gx"); });
      if (turn) break;
      const next = page.locator("button").filter({ hasText: /^(Pradėti|Tęsti skaitant|Start|Keep going by reading)$/ }).first();
      if (await next.count()) await next.click({ timeout: 800 }).catch(() => {});
      await page.waitForTimeout(350);
    }
    check(`${label}: the learner's turn shows its phrases`, turn);
    await page.evaluate(() => window.__ew.game.activeSession?.stopListening?.());
    const setSettings = async (settings) => {
      await page.evaluate((settings) => window.__ew.store.getState().setSettings(settings), settings);
      await layoutSettled(page);
    };
    for (const textSize of [1, 1.15, 1.3]) {
      for (const sayLt of [true, false]) for (const sayIpa of [false, true]) {
        await setSettings({ textSize, sayLt, sayIpa });
        const rows = await readRows(page, touch);
        checkRows(`${label}, text ×${textSize}, LT ${sayLt}, IPA ${sayIpa}`, rows, touch);
        if (sit === "s69-local" && (width === 375 || width === 390) && textSize === 1 && !sayLt && !sayIpa) {
          check(`${label}: the plain-English fixture exercises the inline layout`, rows.some((r) => r.fits), rows);
        }
      }
    }
    await setSettings({ textSize: 1, sayLt: false, sayIpa: false });
    // the repeat button still starts a practice (it listens to the example first) and cancels it; from the keyboard too
    const before = await readRows(page, false);
    const practiceRow = Math.max(0, before.findIndex((r) => r.fits));
    const rp = page.locator(".guide-examples .gx .rp-btn").nth(practiceRow);
    await rp.scrollIntoViewIfNeeded();
    await rp.click();
    await page.waitForTimeout(250);
    const busy = await rp.getAttribute("aria-pressed");
    const during = await readRows(page, false);
    const practiced = during[practiceRow];
    check(`${label}: the practice status stays below the phrase and keeps the controls in place`,
      practiced.result && practiced.result.t >= practiced.phrase.b - 0.5
      && close(practiced.play.l, before[practiceRow].play.l)
      && close(practiced.play.t - practiced.row.t, before[practiceRow].play.t - before[practiceRow].row.t), practiced);
    await rp.focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(250);
    const idle = await rp.getAttribute("aria-pressed");
    check(`${label}: the repeat button starts a practice and cancels it`, busy === "true" && idle === "false", { busy, idle });
    if (width === 390) {
      await page.setViewportSize({ width: 844, height: 390 });
      await layoutSettled(page);
      checkRows(`${label} rotated to 844×390`, await readRows(page, touch), touch);
    }
    check(`${label}: no page errors`, errors.length === 0, errors.slice(0, 3));
    await ctx.close();
  }
  console.log("phrase rows: all ok");
} finally {
  await browser.close();
}
