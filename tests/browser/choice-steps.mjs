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

const optionIndependent = {
  MH: ["s74-clothes/bag", "s74-clothes/decide", "s74-clothes/fit", "s74-clothes/price",
    "s75-pharmacy/ask", "s75-pharmacy/dose", "s75-pharmacy/accept"],
  PC: ["s74-clothes/bag", "s74-clothes/decide", "s74-clothes/fit", "s74-clothes/price"],
};

// Recorded fallbacks listed in RESULT.md, keyed by scene, prompt and option.
const recordingGaps = {
  MH: {
    "s69-local/spots/trucks": "Where do the locals go?",
    "s71a-rental/size/suv": "I'd like to rent a car, please.",
    "s78-bank/id/id_card": "Sure, here you go.",
    "s78-bank/id/visa": "Here you go.",
    "s78-bank/proof/statement": "Is this okay?",
  },
  PC: {
    "s65a-passport/visit/padres": "Vengo a visitar a mi familia.",
    "s65a-passport/who/padres": "Vengo a visitar a mi familia.",
    "s65b-baggage/declare/food": "¿Cuánto puedo traer sin pagar impuestos?",
    "s69-local/spots/marquesitas": "¿Dónde puedo comer algo dulce?",
    "s69-local/spots/ruinas": "¿Qué vale la pena ver aquí?",
    "s69-local/spots/puestos": "¿Dónde come la gente de aquí?",
    "s69-local/spots/musica": "¿Qué se puede hacer en la noche?",
  },
};

// Natural terms that differ from the selected noun or its regular inflections.
const choiceWords = {
  MH: {
    "s31-doctor/symptom/dizzy": "dizzy",
    "s31-doctor/symptom/fatigue": "tired",
    "s31-doctor/more_sym/dizzy": "dizzy",
    "s31-doctor/more_sym/fatigue": "tired",
    "s70-museum/tickets/child": "kids",
    "s70-museum/types_mix/child": "kids",
    "s76-dentist-call/book/broken": "broke a tooth",
    "s76-dentist-call/book/filling": "lost a filling",
  },
  PC: {
    "p28b-review/goals/mentoring": "mentora",
    "s31-doctor/symptom/dizzy": "mareada",
    "s31-doctor/symptom/fatigue": "cansada",
    "s31-doctor/symptom/cold": "gripa",
    "s31-doctor/more_sym/dizzy": "mareada",
    "s31-doctor/more_sym/fatigue": "cansada",
    "s31-doctor/more_sym/cold": "gripa",
    "s63-party/fun/gardening": "cuidar el jardín",
    "s76-dentist-call/book/broken": "rompió un diente",
    "s78-bank/id/license": "licencia extranjera",
  },
};

const urls = new Map((process.env.WORLD_CHOICE_URLS ?? "").split(",").filter(Boolean).map(pair => pair.split("=")));
assert(urls.size, "Set WORLD_CHOICE_URLS to the Vite dev server URL for each town or layer to test");
for (const town of urls.keys()) assert(inventory.some(row => row.town === town), `Missing ${town} inventory`);

function seedProgress() {
  const profile = { name: "Test", surname: "Tester", gender: "f", lookId: "f1",
    look: { skin: "#f2d3bd", hair: { style: "short", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" } };
  const settings = { v: 6, play: "light", volume: 0, scenes: false, hintsOpen: false };
  const progress = { version: 1, profile, settings, sits: {}, phrases: {}, seenIntro: {}, started: 1 };
  for (const storage of ["english-world", "puerto-colibri"]) {
    localStorage.setItem(storage + "-progress-v1", JSON.stringify(progress));
  }
  sessionStorage.setItem("ew-play-now", "1");
}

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
  await page.addInitScript(seedProgress);

  for (const [town, base] of urls) {
    const rows = inventory.filter(row => row.town === town);
    for (v2 of [true, false]) {
      console.log(`Checking ${town} V2 ${v2 ? "on" : "off"}`);
      await page.goto(base, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => window.__ew?.store.getState().screen === "play" && !!document.querySelector(".lh"));
      const edition = town === "MH" ? "MH" : "PC";
      const errors = await page.evaluate(async ({ rows, v2, independent, gaps, aliases }) => {
        const { loadSituation } = await import("/src/content/situations/catalog.ts");
        const { GLOBAL } = await import(rows[0].town === "MH" ? "/src/content/global.ts" : "/src/editions/es/content/global.ts");
        const { compose, npUnits } = await import("/src/convo/compose.ts");
        const { hintEntityLookup, modelAnswers } = await import("/src/convo/suggest.ts");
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

        const words = (text) => text.normalize("NFKD").toLowerCase().replace(/\p{Mark}/gu, "")
          .replace(/[^\p{Letter}\p{Number}]+/gu, " ").trim();

        function mentionsChoice(sit, group, option, key, reply) {
          const look = hintEntityLookup(sit, group);
          const entity = look(option);
          const candidates = [
            aliases[key], entity?.en, entity?.pl,
            ...["head", "pl"].map(kind => npUnits({ id: option }, kind, "nom", look, true).en.join(" ")),
          ];
          const replyWords = ` ${words(reply)} `;
          return candidates.some(term => {
            if (!term) return false;
            const units = words(term).split(" ");
            const singular = units.join(" ");
            const plural = `${singular}s`;
            return replyWords.includes(` ${singular} `) || replyWords.includes(` ${plural} `);
          });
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
          const replyLists = new Map();
          const prompt = `${situation}/${hint}`;
          const prePickWords = {
            "s79-post/service": spanish ? ["el mas barato"] : ["the cheaper one"],
            "s32-supermarket/ask": ["where s the restroom"],
            "s32-supermarket/found": ["i found everything"],
            "p18-startup/midnight": ["i can t stay late"],
          };
          const composeOptions = { gender: "f", npcGender: "f", formal: true, vars: {} };
          if (prePickWords[prompt]) {
            const initial = modelAnswers(sit, group, undefined, composeOptions, Infinity).map(s => words(s.en));
            for (const text of prePickWords[prompt]) {
              if (!initial.some(s => s.includes(text))) failures.push(`${label}: missing pre-pick phrase "${text}"`);
            }
          }
          const look = hintEntityLookup(sit, group);
          const names = new Map(options.map(({ option }) => [option, [
            look(option)?.en, look(option)?.pl, aliases[`${prompt}/${option}`],
            ...["head", "pl"].map(kind => npUnits({ id: option }, kind, "nom", look, true).en.join(" ")),
          ].filter(Boolean).map(words).filter(Boolean)]));
          for (const [index, { option, count }] of options.entries()) {
            const button = buttons[index];
            button.scrollIntoView({ block: "nearest", behavior: "instant" });
            button.click();
            await tick();
            if (store.getState().conv.chosen[hint] !== option) {
              failures.push(`${label}/${option}: option was not selected`);
              continue;
            }
            const replies = [...scroll.querySelectorAll(".guide-examples .gx")].map((row) =>
              [...row.querySelectorAll(".gx-text .il .u .en")].map((unit) => unit.firstChild?.textContent ?? "").join(" "));
            const key = `${prompt}/${option}`;
            if (replies.length !== count) failures.push(`${label}/${option}: expected ${count} replies, rendered ${replies.length}`);
            if (replies.length && !independent.includes(prompt)) {
              if (gaps[key] ? words(replies[0]) !== words(gaps[key]) : !mentionsChoice(sit, group, option, key, replies[0])) {
                failures.push(`${label}/${option}: first reply does not match the choice: ${replies[0]}`);
              }
              const list = JSON.stringify(replies.map(words));
              if (replyLists.has(list)) failures.push(`${label}/${option}: same replies as ${replyLists.get(list)}`);
              replyLists.set(list, option);
            }
            if (!shownReplyCount(scroll)) {
              await frame();
              await frame();
              if (!shownReplyCount(scroll)) failures.push(`${label}/${option}: no full reply visible`);
            }
            // Inspect the expanded rows themselves after measuring the compact guide.
            let variants = [];
            if (v2) {
              const more = scroll.querySelector(".hint-toggle");
              more.click();
              await tick();
              variants = [...scroll.querySelectorAll(".hints > div > .hint-group > .hint-row .ex")].map(row =>
                [...row.querySelectorAll(".il .u .en")].map(unit => unit.firstChild?.textContent ?? "").join(" "));
              if (!variants.length) failures.push(`${label}/${option}: empty expanded list`);
              more.click();
              await tick();
            }
            for (const reply of new Set([...replies, ...variants])) {
              const own = names.get(option);
              const line = ` ${words(reply)} `;
              const positions = (term) => {
                const spans = [];
                for (let at = line.indexOf(` ${term} `); at >= 0; at = line.indexOf(` ${term} `, at + 1)) {
                  spans.push([at, at + term.length]);
                }
                return spans;
              };
              // "tea" within a chosen "iced tea" is fine. "iced tea" under plain "tea" is a different drink.
              const selectedSpans = own.flatMap(positions);
              for (const [other, terms] of names) {
                // The documented recording for parents uses the broader word for family.
                if (prompt === "s65a-passport/visit" && option === "padres" && other === "familia"
                  && words(reply) === words(gaps[key])) continue;
                const mentionsOther = terms.some(term => positions(term).some(([start, end]) =>
                  !selectedSpans.some(([left, right]) => left <= start && end <= right)));
                if (other !== option && mentionsOther) {
                  failures.push(`${label}/${option}: names ${other}: ${reply}`);
                }
              }
              if ((prompt === "s79-post/service" && option === "express" && /cheap|barat/i.test(reply))
                || (prompt === "s32-supermarket/ask" && /restroom|ATM/i.test(reply))
                || (prompt === "s32-supermarket/found" && /found everything|yes, i did/i.test(reply))
                || (prompt === "p18-startup/midnight" && /can't stay|have plans/i.test(reply))) {
                failures.push(`${label}/${option}: contradicts the choice: ${reply}`);
              }
            }
            if (prompt === "s71a-rental/extras" && option === "child_seat"
              && replies.some((reply) => /\b(phone|celular|móvil)\b/i.test(reply))) {
              failures.push(`${label}/${option}: a GPS phone reply was offered for the child seat`);
            }
          }
        }
        return failures;
      }, { rows, v2, independent: optionIndependent[edition], gaps: recordingGaps[edition], aliases: choiceWords[edition] });
      console.log(`${town} V2 ${v2 ? "on" : "off"}: ${rows.length} choice groups, ${rows.reduce((n, r) => n + r.options.length, 0)} picks, ${errors.length} failures`);
      if (errors.length) {
        console.error(errors.slice(0, 40).join("\n"));
        process.exitCode = 1;
      }
    }
  }
  // Keep the same Chromium context when switching from the phone checks to the desktop check.
  v2 = true;
  const device = await context.newCDPSession(page);
  for (const width of [390, 1440]) {
    const phone = width === 390;
    await device.send("Emulation.setDeviceMetricsOverride", { width, height: phone ? 664 : 900, deviceScaleFactor: 1, mobile: phone });
    await device.send("Emulation.setTouchEmulationEnabled", { enabled: phone });

    for (const [town, base] of urls) {
      await page.goto(base, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => window.__ew?.store.getState().screen === "play");
      await page.evaluate(async () => {
        const { loadSituation } = await import("/src/content/situations/catalog.ts");
        const { sitProgress } = await import("/src/state/progress.ts");
        const sit = await loadSituation("s75-pharmacy");
        const store = window.__ew.store;
        store.getState().updateProgress(progress => { progress.sits[sit.id] = sitProgress(progress, sit.id); });
        const step = sit.steps.find(step => step.id === "need");
        const sentence = {
          units: Array.from({ length: 10 }, () => ({ en: "What do you need?", lt: "Ko Jums reikia?" })),
          en: "What do you need?", nat: "Ko Jums reikia?", say: "What do you need?",
        };
        const run = store.getState().conv.run + 1;
        store.getState().setConv({
          active: true, sitId: sit.id, npcId: sit.npc, hostId: sit.npc, mode: sit.mode ?? "talk",
          stepId: step.id, phase: "you", run, introOpen: false, guideHidden: false, focus: 0,
          typing: false, openHint: null, chosen: {}, mic: { status: "off", heard: "" }, speaking: null,
          suggest: step.suggest, hints: ["symptom", "product"],
          transcript: [{ id: run, who: "npc", npc: sit.npc, sentence }],
        });
      });
      const firstAlternative = page.locator(".guide-alt button").first();
      if (phone) await firstAlternative.tap();
      else await firstAlternative.click();
      // Read the settled geometry before the test driver can scroll the chip on a click.
      await page.waitForTimeout(600);
      const visible = await page.evaluate(() => {
        const chip = document.querySelector(".chips .chip[aria-pressed]");
        const scroll = chip?.closest(".yt-scroll");
        const conv = window.__ew.store.getState().conv;
        if (!chip || !scroll || conv.suggest[conv.focus]?.hint !== "product") return false;
        const rect = chip.getBoundingClientRect(), box = scroll.getBoundingClientRect();
        return rect.top >= box.top - 1 && rect.bottom <= box.bottom + 1
          && chip.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
      });
      assert(visible, `${town} at ${width}px: first product chip clipped or covered`);
      await page.locator(".chips .chip[aria-pressed]").first().click();
      assert.equal(await page.evaluate(() => window.__ew.store.getState().conv.chosen.product), "ibuprofen");
      console.log(`${town} at ${width}px: first pharmacy chip fully visible after switching prompts`);
    }
  }
  assert.deepEqual(pageErrors, [], "The game should run without page errors");
} finally {
  await browser.close();
}
