// Run against a local production preview using WORLD_CHOICE_URLS and WORLD_PLAYWRIGHT_MODULE.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const fixtures = readFileSync(process.env.WORLD_CHOICE_STEPS ?? new URL("./fixtures/choice-steps.tsv", import.meta.url), "utf8")
  .trimEnd().split("\n").slice(1).map(row => row.split("\t"));

const towns = new Map((process.env.WORLD_CHOICE_URLS ?? "").split(",").filter(Boolean).map(pair => pair.split("=")));
assert(towns.size, "Set WORLD_CHOICE_URLS to the previews to test");
const { chromium } = await import(process.env.WORLD_PLAYWRIGHT_MODULE || "playwright");
const browser = await chromium.launch({ headless: true, args: ["--disable-crashpad-for-testing", "--single-process", "--no-zygote", "--disable-gpu", "--disable-gpu-compositing", "--mute-audio", "--autoplay-policy=no-user-gesture-required"] });

const bank = { task: "open", opening: true, type: "checking" };
const local = { weatherOpen: false, askFrom: false, topic: undefined, needAsks: 0 };
const cases = {
  MH: [
    ["s69-local", "which_spot", "spots", "trucks", "Where do the locals go?", local, "topic", "sight"],
    ["s71a-rental", "size", "size", "suv", "I'd like to rent a car, please.", { resv: false, walkin: true }, "size", "days"],
    ["s78-bank", "id", "id", "id_card", "Sure, here you go.", bank, "id", "proof"],
    ["s78-bank", "id", "id", "visa", "Here you go.", bank, "id", "proof"],
    ["s78-bank", "proof", "proof", "statement", "Is this okay?", { ...bank, id: "passport" }, "proof", "ssn"],
  ],
  PC: [
    ["s65a-passport", "purpose", "visit", "padres", "Vengo a visitar a mi familia.", { passport: true }, "visitRel", "length"],
    ["s65a-passport", "who", "who", "padres", "Vengo a visitar a mi familia.", { passport: true, purpose: "family", askWho: true }, "visitRel", "length"],
    ["s65b-baggage", "declare", "declare", "food", "¿Cuánto puedo traer sin pagar impuestos?", { itzelDone: true }, "goods", "declare_what"],
    ...[
      ["marquesitas", "¿Dónde puedo comer algo dulce?", "sight"],
      ["ruinas", "¿Qué vale la pena ver aquí?", "food"],
      ["puestos", "¿Dónde come la gente de aquí?", "food"],
      ["musica", "¿Qué se puede hacer en la noche?", "food"],
    ].map(([option, reply, next]) => ["s69-local", "which_spot", "spots", option, reply, local, "topic", next]),
  ],
};

// A missing NPC greeting can offer the same reading control a learner would use.
async function waitForLearner(page) {
  const reading = page.getByRole("button", { name: /^(Keep going by reading|Tęsti skaitant)$/ });
  for (let lines = 0; lines < 8; lines++) {
    await page.waitForFunction(() => window.__ew.store.getState().conv.phase === "you"
      || !!document.querySelector(".audio-recovery .link-btn:last-child"));
    if (await page.evaluate(() => window.__ew.store.getState().conv.phase === "you")) return;
    await reading.click();
  }
  throw new Error("The learner did not receive the next turn");
}

try {
  const context = await browser.newContext({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.addInitScript(() => {
    const profile = { name: "Test", surname: "Tester", gender: "f", lookId: "f1",
      look: { skin: "#f2d3bd", hair: { style: "short", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" } };
    for (const key of ["english-world", "puerto-colibri"]) {
      localStorage.setItem(key + "-progress-v1", JSON.stringify({ version: 1, profile, settings: {
        v: 6, play: "light", volume: 0.5, scenes: true, hintsOpen: false,
      }, sits: {}, phrases: {}, seenIntro: {}, started: 1 }));
    }
  });
  for (const [town, url] of towns) {
    const english = town === "MH";
    for (const [sit, step, hint, option, expected, state, field, next] of cases[english ? "MH" : "PC"]) {
      const row = fixtures.find(([layer, scene, turn, group]) => layer === town && scene === sit && turn === step && group === hint);
      assert(row, `Missing ${town}/${sit}/${step}/${hint}`);
      const index = row[4].split(", ").findIndex(pair => pair.split("=")[0] === option);
      assert(index >= 0);
      await page.goto(url + "/?sit=" + sit, { waitUntil: "domcontentloaded" });
      await page.locator(".scene-start").click();
      await waitForLearner(page);
      // Set up the prerequisites, then ask the real authored question. The chip and form below are the normal UI.
      await page.evaluate(async ({ state, step, english }) => {
        const { game, store } = window.__ew;
        const session = game.activeSession;
        const dialogue = session.conv;
        Object.assign(dialogue.s, state);
        dialogue.pending = null;
        dialogue.out = dialogue.newOut();
        if (step === "which_spot") {
          dialogue.step = "need";
          dialogue.input(english ? "Is it worth a visit?" : "¿Vale la pena?");
        } else dialogue.ctx().ask(step);
        const prompt = dialogue.out.lines.at(-1);
        session.pushLine({ who: "npc", npc: prompt.npc, sentence: prompt.sentence });
        store.getState().setConv({ chosen: {}, guideHidden: false, openHint: null, typing: false });
        await session.play({ ...dialogue.out, lines: [], events: [] });
      }, { state, step, english });
      const focus = await page.evaluate(h => {
        const c = window.__ew.store.getState().conv;
        return [c.stepId, c.focus, c.suggest.findIndex(s => s.hint === h)];
      }, hint);
      assert.equal(focus[0], step);
      assert(focus[2] >= 0);
      if (focus[1] !== focus[2]) await page.locator(".guide-alt button").nth(focus[2] - Number(focus[2] > focus[1])).click();
      const chips = page.locator(".guide .chips .chip[aria-pressed]");
      if (index >= await chips.count()) await page.locator(".chips .chip:not([aria-pressed])").click();
      await chips.nth(index).click();
      const reply = await page.locator(".guide-examples .gx-text").first().locator(".il .u .en").evaluateAll(
        words => words.map(w => w.firstChild?.textContent ?? "").join(" "));
      assert.equal(reply, expected);
      const input = page.locator(".convo form input");
      if (!await input.isVisible()) await page.locator(".type-toggle").click();
      await input.fill(reply);
      await page.locator(".convo form button[type=submit]").click();
      await waitForLearner(page);
      const result = await page.evaluate(field => {
        const dialogue = window.__ew.game.activeSession.conv;
        return { recorded: dialogue.s[field], next: window.__ew.store.getState().conv.stepId,
          signed: dialogue.s.signed, question: dialogue.out.lines.at(-1)?.sentence.en };
      }, field);
      assert.deepEqual(result.recorded, field === "goods" ? [option] : option, JSON.stringify(result));
      assert.equal(result.next, next, JSON.stringify(result));
      assert(result.question, "Missing next question");
      if (field === "proof") assert(!result.signed, "Presenting proof also signed the form");
      console.log(`${town} ${sit}/${step}: ${option} → ${next} · ${result.question}`);
    }
  }
} finally {
  await browser.close();
}
