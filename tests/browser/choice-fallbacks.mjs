// Run against local production previews using WORLD_CHOICE_URLS and WORLD_PLAYWRIGHT_MODULE.
// Set WORLD_CHOICE_SOURCE_URLS to the corresponding Vite dev URLs to also test the full generic-reply inventory.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const fixtures = readFileSync(process.env.WORLD_CHOICE_STEPS ?? new URL("./fixtures/choice-steps.tsv", import.meta.url), "utf8")
  .trimEnd().split("\n").slice(1).map(row => row.split("\t"));

const towns = new Map((process.env.WORLD_CHOICE_URLS ?? "").split(",").filter(Boolean).map(pair => pair.split("=")));
assert(towns.size, "Set WORLD_CHOICE_URLS to the previews to test");
const sources = new Map((process.env.WORLD_CHOICE_SOURCE_URLS ?? "").split(",").filter(Boolean).map(pair => pair.split("=")));
const { chromium } = await import(process.env.WORLD_PLAYWRIGHT_MODULE || "playwright");
const browser = await chromium.launch({ headless: true, args: ["--disable-crashpad-for-testing", "--single-process", "--no-zygote", "--disable-gpu", "--disable-gpu-compositing", "--mute-audio", "--autoplay-policy=no-user-gesture-required"] });

const bank = { task: "open", opening: true, type: "checking" };
const local = { weatherOpen: false, askFrom: false, topic: undefined, needAsks: 0 };
const bankIdPrompts = [
  ["card_id", { task: "card", card: true, offerCash: true, askPin: false }, "cash_offer"],
  ["cash_id", { task: "cash", cash: "id", customer: true }, "cash_amount"],
  ["other_id", bank, "proof"],
];
const cases = {
  MH: [
    ["s69-local", "which_spot", "spots", "trucks", "Where do the locals go?", local, "topic", "sight"],
    ["s71a-rental", "size", "size", "suv", "I'd like to rent a car, please.", { resv: false, walkin: true }, "size", "days"],
    ["s78-bank", "id", "id", "id_card", "Sure, here you go.", bank, "id", "proof"],
    ["s78-bank", "id", "id", "visa", "Here you go.", bank, "id", "proof"],
    ["s78-bank", "proof", "proof", "statement", "Is this okay?", { ...bank, id: "passport" }, "proof", "ssn"],
    ...bankIdPrompts.flatMap(([step, state, next]) => [
      ["s78-bank", step, "id", "id_card", "Sure, here you go.", state, "id", next],
      ["s78-bank", step, "id", "visa", "Here you go.", state, "id", next],
    ]),
    ["s78-bank", "id", "proof", "statement", "Is this okay?", { ...bank, idProofTogether: true }, "proof", "id"],
    ["s78-bank", "lease_q", "proof", "statement", "Is this okay?", { ...bank, id: "passport" }, "proof", "ssn"],
  ],
  PC: [
    ["s65a-passport", "purpose", "visit", "padres", "Vengo a visitar a mi familia.", { passport: true }, "visitRel", "length"],
    ["s65a-passport", "who", "who", "padres", "Vengo a visitar a mi familia.", { passport: true, purpose: "family", askWho: true }, "visitRel", "length"],
    ["s65b-baggage", "declare", "declare", "food", "¿Cuánto puedo traer sin pagar impuestos?", { itzelDone: true }, "goods", "declare_what"],
    ["s65b-baggage", "food", "declare", "food", "¿Cuánto puedo traer sin pagar impuestos?", { itzelDone: true, declared: "nothing", askFood: true }, "goods", "declare_what"],
    ["s65b-baggage", "declare_what", "declare", "food", "¿Cuánto puedo traer sin pagar impuestos?", { itzelDone: true }, "goods", "declare_what"],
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

const replyTexts = (locator) => locator.evaluateAll(replies => replies.map(reply =>
  Array.from(reply.querySelectorAll(".il .u .en"), word => word.firstChild?.textContent ?? "").join(" ")));

async function submitReply(page, text) {
  const input = page.locator(".convo form input");
  if (!await input.isVisible()) await page.locator(".type-toggle").click();
  await input.fill(text);
  await page.locator(".convo form button[type=submit]").click();
  await waitForLearner(page);
}

async function selectOption(page, row, option) {
  const index = row[4].split(", ").findIndex(entry => entry.split("=")[0] === option);
  assert(index >= 0, row.join("/"));
  const chips = page.locator(".guide .chips .chip[aria-pressed]");
  if (index >= await chips.count()) await page.locator(".chips .chip:not([aria-pressed])").click();
  await chips.nth(index).click();
}

// These follow-up prompts open after a reply to the preceding authored question.
const leadIn = {
  other_id: ["id", "I forgot my passport."],
  lease_q: ["proof", "I just moved here."],
  declare_what: ["declare", "Sí."],
};

async function focusHint(page, hint, step) {
  const focus = await page.evaluate(h => {
    const c = window.__ew.store.getState().conv;
    return [c.stepId, c.focus, c.suggest.findIndex(s => s.hint === h)];
  }, hint);
  assert.equal(focus[0], step);
  assert(focus[2] >= 0, hint);
  if (focus[1] !== focus[2]) await page.locator(".guide-alt button").nth(focus[2] - Number(focus[2] > focus[1])).click();
}

async function expandedReplies(page) {
  const toggle = page.locator(".hint-toggle");
  await toggle.click();
  const replies = await replyTexts(page.locator(".hints .hint-row .ex"));
  await toggle.click();
  return replies;
}

async function checkDinner(page, town, url) {
  const english = town === "MH";
  const general = english ? "These are for you." : "Esto es para ustedes.";
  const smallGift = english ? "Here's a little something for you." : "Es un detallito para ustedes.";
  const gifts = [
    ["arrive", english ? "pie" : "pan_dulce", english ? smallGift : general,
      english ? "I brought you a pie." : "Les traje pan dulce.", english ? "gift_dessert" : "gift_pan", "coat"],
    ["coat", "wine", english ? smallGift : general, english ? "I brought you some wine." : "Les traje un vino.", "gift_wine", "drink"],
    ["arrive", "flowers", general, english ? "I brought you some flowers." : "Les traje flores.", "gift_flowers", "coat"],
    ["coat", "cake", smallGift, english ? "I brought you a cake." : "Les traje un pastel.", "gift_dessert", "drink"],
  ];
  for (const [step, option, reply, named, response, next] of gifts) {
    await page.goto(url + "/?sit=s85-dinner", { waitUntil: "domcontentloaded" });
    await page.locator(".scene-start").click();
    await waitForLearner(page);
    if (step === "coat") await submitReply(page, english ? "Thanks for having me." : "Gracias por invitarme.");
    // Keep the drinks follow-up deterministic when the optional dietary question is enabled.
    await page.evaluate(() => { window.__ew.game.activeSession.conv.s.dietTwist = false; });
    await focusHint(page, "gift", step);
    assert((await expandedReplies(page)).includes(general));
    const row = fixtures.find(([layer, scene, turn, group]) => layer === town && scene === "s85-dinner" && turn === step && group === "gift");
    assert(row);
    await selectOption(page, row, option);
    const compact = await replyTexts(page.locator(".guide-examples .gx-text"));
    const expanded = await expandedReplies(page);
    assert.equal(compact[0], named);
    assert.equal(expanded[0], named);
    assert(compact.includes(reply) && expanded.includes(reply), reply);
    if (english && option !== "flowers") {
      assert(!compact.includes(general) && !expanded.includes(general), "Plural gift phrase for a singular gift");
    }
    await submitReply(page, reply);
    const result = await page.evaluate(() => {
      const dialogue = window.__ew.game.activeSession.conv;
      return { gift: dialogue.s.gift, next: window.__ew.store.getState().conv.stepId,
        lines: dialogue.out.lines.map(line => line.lineId) };
    });
    assert.equal(result.gift, option);
    assert.equal(result.next, next);
    assert(result.lines.includes(response), JSON.stringify(result));
    assert(result.lines.includes(next === "coat" ? "coat" : "ask_drink") || result.lines.includes("what_can_i_get"),
      JSON.stringify(result));
    console.log(`${town} s85-dinner/${step}: ${option} → ${next} · ${result.lines.join(", ")}`);
    if (next === "coat") {
      const suggestions = await page.evaluate(() => window.__ew.store.getState().conv.suggest);
      assert(suggestions.every(s => s.hint !== "gift"), "The coat question still offers a gift after the host accepted one");
      assert.equal(await page.locator(".guide .chips .chip[aria-pressed]").count(), 0);
      const coatReplies = [
        ...await replyTexts(page.locator(".guide-examples .gx-text")),
        ...await expandedReplies(page),
      ];
      assert(coatReplies.length > 0);
      assert(coatReplies.every(text => ![general, smallGift].includes(text) && !/^(I brought you|Les traje) /.test(text)),
        `Gift replies at the coat question: ${coatReplies.join(", ")}`);
      await submitReply(page, english ? "Thanks." : "Gracias.");
      const afterCoat = await page.evaluate(() => ({
        gift: window.__ew.game.activeSession.conv.s.gift,
        next: window.__ew.store.getState().conv.stepId,
      }));
      assert.deepEqual(afterCoat, { gift: option, next: "drink" });
      console.log(`${town} s85-dinner/coat: first gift kept, second gift guide hidden, drink question reached`);
    }
  }
}

async function checkClothesPrice(page, town, url) {
  const english = town === "MH";
  const reply = english ? "How much is it?" : "¿Cuánto cuesta?";
  const firstItem = english ? "jacket" : "guayabera";
  const pickedItem = english ? "scarf" : "sombrero";
  const row = fixtures.find(([layer, scene, turn, group]) => layer === town
    && scene === "s74-clothes" && turn === "tryon" && group === "price");
  assert(row);
  await page.goto(url + "/?sit=s74-clothes", { waitUntil: "domcontentloaded" });
  await page.locator(".scene-start").click();
  await waitForLearner(page);
  // Disable optional stock, discount and color detours so the scene reaches the same question on every seed.
  await page.evaluate(() => Object.assign(window.__ew.game.activeSession.conv.s,
    { soldOut: false, lastOne: false, onSale: false, askColor: false }));
  await submitReply(page, english ? "I'm looking for a jacket." : "Busco una guayabera.");
  await submitReply(page, english ? "Medium, please." : "Mediana, por favor.");

  for (const [option, expected] of english ? [[firstItem, 5999], [pickedItem, 2499]] : [[firstItem, 95000], [pickedItem, 39000]]) {
    await focusHint(page, "price", "tryon");
    await selectOption(page, row, option);
    assert((await replyTexts(page.locator(".guide-examples .gx-text"))).includes(reply));
    await submitReply(page, reply);
    const result = await page.evaluate(() => {
      const dialogue = window.__ew.game.activeSession.conv;
      const quote = dialogue.out.lines.find(line => line.lineId === "price_is");
      return { item: dialogue.s.item.id, price: quote?.vars.price, text: quote?.sentence.en };
    });
    assert.equal(result.price, expected, `Price for ${option}: ${result.text}`);
    assert.equal(result.item, option);
    console.log(`${town} s74-clothes/tryon: ${option} · ${result.text}`);
  }
}

try {
  const width = Number(process.env.WORLD_CHOICE_WIDTH ?? 390);
  const mobile = width === 390;
  const context = await browser.newContext({ viewport: { width, height: mobile ? 664 : 900 }, isMobile: mobile, hasTouch: mobile });
  const page = await context.newPage();
  if (process.env.WORLD_CHOICE_TEST_AUDIO) {
    const body = readFileSync(process.env.WORLD_CHOICE_TEST_AUDIO);
    await context.route(/\.mp3(?:\?|$)/, route => route.fulfill({ contentType: "audio/wav", body }));
  }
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
      await page.goto(url + "/?sit=" + sit, { waitUntil: "domcontentloaded" });
      await page.locator(".scene-start").click();
      await waitForLearner(page);
      // Set up the prerequisites, then ask the real authored question. The chip and form below are the normal UI.
      await page.evaluate(async ({ state, step, english, previous }) => {
        const { game, store } = window.__ew;
        const session = game.activeSession;
        const dialogue = session.conv;
        Object.assign(dialogue.s, state);
        dialogue.pending = null;
        dialogue.out = dialogue.newOut();
        if (step === "which_spot") {
          dialogue.step = "need";
          dialogue.input(english ? "Is it worth a visit?" : "¿Vale la pena?");
        } else if (previous) {
          dialogue.ctx().ask(previous[0]);
          dialogue.input(previous[1]);
        } else dialogue.ctx().ask(step);
        const prompt = dialogue.out.lines.at(-1);
        session.pushLine({ who: "npc", npc: prompt.npc, sentence: prompt.sentence });
        store.getState().setConv({ chosen: {}, guideHidden: false, openHint: null, typing: false });
        await session.play({ ...dialogue.out, lines: [], events: [] });
      }, { state, step, english, previous: leadIn[step] });
      await focusHint(page, hint, step);
      await selectOption(page, row, option);
      const [reply] = await replyTexts(page.locator(".guide-examples .gx-text").first());
      assert.equal(reply, expected);
      await submitReply(page, reply);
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
    await checkDinner(page, town, url);
    await checkClothesPrice(page, town, url);
    if (sources.has(town)) {
      await page.goto(sources.get(town), { waitUntil: "domcontentloaded" });
      const result = await page.evaluate(async ({ rows, spanish }) => {
        const { checkGenericSubmissions } = await import("/tests/browser/choice-generic-submissions.ts");
        return checkGenericSubmissions(rows, spanish);
      }, { rows: fixtures.filter(([layer]) => layer === town), spanish: !english });
      assert(result.groups > 0 && result.submissions > 0, `Missing ${town} generic replies`);
      assert.deepEqual(result.failures, []);
      console.log(`${town} generic inventory: ${result.submissions} submissions across ${result.groups} groups`);
    }
  }
} finally {
  await browser.close();
}
