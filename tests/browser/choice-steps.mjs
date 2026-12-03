// Run against the towns' Vite dev servers with Playwright available.
// WORLD_CHOICE_URLS=MH=http://127.0.0.1:5188,PC-EN=http://127.0.0.1:5189,PC-LT=http://127.0.0.1:5190
// WORLD_CHOICE_STEPS can point to the combined inventory; the local fixture is the default.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const contents = readFileSync(process.env.WORLD_CHOICE_STEPS || new URL("./fixtures/choice-steps.tsv", import.meta.url), "utf8");
const inventory = contents.trimEnd().split("\n").slice(1).map((line) => {
  const [town, situation, step, hint, entries] = line.split("\t");
  const options = entries.split(", ").map((entry) => {
    const [option, count] = entry.split("=");
    assert(Number(count) > 0, `${town}/${situation}/${step}/${hint}/${option} must have expected replies`);
    return { option, count: Number(count) };
  });
  return { town, situation, step, hint, options };
});

const urls = new Map((process.env.WORLD_CHOICE_URLS ?? "").split(",").filter(Boolean).map(pair => pair.split("=")));
assert(urls.size, "Set WORLD_CHOICE_URLS to the Vite dev server URL for each town or layer to test");
for (const town of urls.keys()) assert(inventory.some(row => row.town === town), `Missing ${town} inventory`);

const { chromium } = await import(process.env.WORLD_PLAYWRIGHT_MODULE || "playwright");
const browser = await chromium.launch({
  headless: true,
  args: [
    "--disable-crashpad-for-testing", "--single-process", "--no-zygote", "--disable-gpu",
    "--disable-gpu-compositing", "--mute-audio",
  ],
});

try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error));
  let v2 = true;
  await context.route(/\/src\/ui\/answerPanel\.ts(\?|$)/, route => v2
    ? route.continue()
    : route.fulfill({ contentType: "application/javascript", body: "export const ANSWER_PANEL_V2 = false;" }));
  await page.addInitScript(() => {
    const profile = { name: "Test", surname: "Tester", gender: "f", lookId: "f1",
      look: { skin: "#f2d3bd", hair: { style: "short", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" } };
    const settings = { v: 6, play: "light", volume: 0, scenes: false, hintsOpen: false };
    const progress = { version: 1, profile, settings, sits: {}, phrases: {}, seenIntro: {}, started: 1 };
    for (const storage of ["english-world", "puerto-colibri"]) {
      localStorage.setItem(storage + "-progress-v1", JSON.stringify(progress));
    }
    sessionStorage.setItem("ew-play-now", "1");
  });

  for (const [town, base] of urls) {
    const rows = inventory.filter(row => row.town === town);
    for (v2 of [true, false]) {
      console.log(`Checking ${town} V2 ${v2 ? "on" : "off"}`);
      await page.goto(base, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => window.__ew?.store.getState().screen === "play" && !!document.querySelector(".lh"));
      const errors = await page.evaluate(async ({ rows, v2 }) => {
        const { loadSituation } = await import("/src/content/situations/catalog.ts");
        const { GLOBAL } = await import(rows[0].town === "MH" ? "/src/content/global.ts" : "/src/editions/es/content/global.ts");
        const { compose } = await import("/src/convo/compose.ts");
        const store = window.__ew.store;
        const { sitProgress } = await import("/src/state/progress.ts");
        store.getState().updateProgress(progress => {
          for (const { situation } of rows) progress.sits[situation] = sitProgress(progress, situation);
        });
        const frame = () => new Promise(requestAnimationFrame);
        const tick = () => new Promise(resolve => setTimeout(resolve, 0));
        const failures = [];
        const spanish = rows[0].town !== "MH";
        const text = spanish ? "Sí, | ¿qué | necesita?" : "Yes, | what | do | you | need?";
        const help = spanish ? "Yes, | what | do you need?" : "Taip, | ko | — | Jums | reikia?";
        const sentence = compose({ en: text, lt: help, nat: help.replaceAll(" | ", " ") }, {}, { look: () => undefined });
        await document.fonts.ready;

        function shownReplyCount(scroll) {
          const box = scroll.getBoundingClientRect();
          const clip = getComputedStyle(scroll).clipPath.match(/inset\(([\d.]+)px [\d.]+px ([\d.]+)px/);
          const top = box.top + Number(clip?.[1] ?? 0);
          const bottom = box.bottom - Number(clip?.[2] ?? 0);
          return [...scroll.querySelectorAll(".guide-examples .gx-text")].filter(reply => {
            const words = [...reply.querySelectorAll(".il .u .en")];
            return words.length && words.every(word => {
              const rect = word.getBoundingClientRect();
              return rect.height > 0 && rect.top >= top - 1 && rect.bottom <= bottom + 1;
            });
          }).length;
        }

        for (const { situation, step, hint, options } of rows) {
          const sit = await loadSituation(situation);
          const group = sit?.hints[hint] ?? GLOBAL.hints[hint];
          const label = `${situation}/${step}/${hint}`;
          if (!sit || !group) { failures.push(`${label}: missing situation or hint`); continue; }
          const run = store.getState().conv.run + 1;
          store.getState().setConv({
            active: true, sitId: situation, npcId: sit.npc, hostId: sit.npc, mode: sit.mode ?? "talk",
            stepId: step, run, phase: "you", introOpen: false, guideHidden: false, focus: 0, typing: false,
            openHint: null, chosen: {}, mic: { status: "off", heard: "" }, speaking: null,
            suggest: [{ hint, lt: group.lt, options: options.map(({ option }) => option) }], hints: [hint],
            transcript: [{ id: run, who: "npc", npc: sit.npc, sentence }],
          });
          await tick();
          if (!document.querySelector(".convo .yt-scroll")) { await frame(); await frame(); }
          const panel = document.querySelector(".convo");
          const scroll = panel?.querySelector(".yt-scroll");
          if (!scroll || panel.hasAttribute("data-answer-panel-v2") !== v2) throw new Error(`${label}: expected V2=${v2}, actual=${panel?.hasAttribute("data-answer-panel-v2")}, scroll=${!!scroll}`);
          const showAll = scroll.querySelector(".chips .chip:not([aria-pressed])");
          if (showAll) { showAll.click(); await tick(); }
          const buttons = [...scroll.querySelectorAll(".chips .chip[aria-pressed]")];
          if (buttons.length !== options.length) { failures.push(`${label}: expected ${options.length} options, found ${buttons.length}`); continue; }
          for (const [index, { option, count }] of options.entries()) {
            const button = buttons[index];
            button.scrollIntoView({ block: "nearest", behavior: "instant" });
            button.click();
            await tick();
            if (store.getState().conv.chosen[hint] !== option) {
              failures.push(`${label}/${option}: option was not selected`);
              continue;
            }
            const rendered = scroll.querySelectorAll(".guide-examples .gx").length;
            if (rendered !== count) failures.push(`${label}/${option}: expected ${count} replies, rendered ${rendered}`);
            if (!shownReplyCount(scroll)) {
              await frame();
              await frame();
              if (!shownReplyCount(scroll)) failures.push(`${label}/${option}: no full reply visible`);
            }
          }
        }
        return failures;
      }, { rows, v2 });
      console.log(`${town} V2 ${v2 ? "on" : "off"}: ${rows.length} choice groups, ${rows.reduce((n, r) => n + r.options.length, 0)} picks, ${errors.length} failures`);
      if (errors.length) {
        console.error(errors.slice(0, 40).join("\n"));
        process.exitCode = 1;
      }
    }
  }
  assert.deepEqual(pageErrors, [], "The game should run without page errors");
} finally {
  await browser.close();
}
