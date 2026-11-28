// Run against the dev server. WORLD_PHONE_HEIGHT can select one of the phone sizes.
// WORLD_GOFISH_REALTIME=1 uses the browser clock and audible playback.
// WORLD_GOFISH_FRAMES=1 saves each 60 Hz step of the transfer and pair payoffs to SHOTS_DIR.
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

const { chromium } = await import(process.env.WORLD_PLAYWRIGHT_MODULE || "playwright");
const base = process.env.WORLD_TEST_URL || "http://127.0.0.1:8310";
const storage = process.env.WORLD_STORAGE || "english-world";
const shots = process.env.SHOTS_DIR || "/tmp";
const realtime = process.env.WORLD_GOFISH_REALTIME === "1";
const denseFrames = process.env.WORLD_GOFISH_FRAMES === "1";
const dinner = "s85-dinner";
const start = "Pažaisti „Go Fish“";
const sizes = process.env.WORLD_SIZES ? process.env.WORLD_SIZES.split(",").map((s) => s.split("x").map(Number)) : [
  [1280, 800],
  ...(process.env.WORLD_PHONE_HEIGHT ? [[390, Number(process.env.WORLD_PHONE_HEIGHT)]] : [[390, 844], [390, 664]]),
];
const progress = {
  version: 1,
  profile: {
    name: "Test", surname: "Tester", gender: "f", lookId: "f1",
    look: { skin: "#f2d3bd", hair: { style: "short", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" },
  },
  settings: { v: 6, play: "town", quality: "low", scenes: false,
    volume: realtime ? 0.7 : 0, sounds: realtime ? 0.7 : 0, cameraFollow: true },
  sits: { [dinner]: { visits: 1, completions: 1, used: [], twists: [], memory: {} } },
  phrases: {}, seenIntro: {}, started: 1,
  place: { zone: "dans-house", x: 1.5, z: 0.25, rot: Math.PI },
  coach: { done: true, run: true, view: true },
};

function installControls([key, save, realtime]) {
  localStorage.setItem(key, save);
  sessionStorage.setItem("ew-play-now", "1");
  window.SpeechRecognition = undefined;
  window.webkitSpeechRecognition = undefined;
  if (realtime) return;
  let now = 1000;
  const frames = [];
  performance.now = () => now;
  requestAnimationFrame = (fn) => { frames.push(fn); return frames.length; };
  cancelAnimationFrame = () => {};
  speechSynthesis.speak = (utterance) => requestAnimationFrame(() => utterance.onend?.());
  window.__step = (count, frameMs = 50) => {
    for (let i = 0; i < count; i++) {
      now += frameMs;
      for (const fn of frames.splice(0)) fn(now);
    }
  };
}

const browser = await chromium.launch({
  channel: process.env.WORLD_BROWSER_CHANNEL || "chromium",
  headless: true,
  ignoreDefaultArgs: realtime ? ["--mute-audio"] : undefined,
  args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"],
});
try {
  for (const [width, height] of sizes) {
    const phone = width === 390 || height === 390;
    const label = `${width}x${height}`;
    const dir = phone ? join(shots, label) : shots;
    await mkdir(dir, { recursive: true });
    const context = await browser.newContext({
      viewport: { width, height }, deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: phone,
    });
    // the lines are voiced now (23 Nov 2026); this test follows them through the device voice it fakes, so the
    // clip list is served empty and every line takes that path (the clips themselves: tests/browser/media.mjs)
    if (!realtime) {
      await context.route(/audio-(?:v2|es)\/manifest\.json(?:\?|$)/, (route) => route.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
      await context.route(/\.mp3(?:\?|$)/, (route) =>
        route.fulfill({ status: 204, body: "", headers: { "access-control-allow-origin": "*" } }));
    }
    await context.addInitScript(installControls, [`${storage}-progress-v1`, JSON.stringify(progress), realtime]);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(base, { waitUntil: "domcontentloaded" });

    const step = (n = 5) => realtime ? page.waitForTimeout(n * 50) : page.evaluate((count) => window.__step(count), n);
    const state = () => page.evaluate(() => window.__ew?.gofish?.state());
    const wait = async (predicate, description, attempts = 160, batch = 5) => {
      for (let i = 0; i < attempts; i++) {
        if (await predicate()) return;
        await step(batch);
      }
      assert.fail(`${label}: ${description}: ${JSON.stringify(await state())}; ${errors.join(", ")}`);
    };
    const press = (target) => phone ? target.tap() : target.click();
    const choice = (key) => page.locator(`.gofish-choice[data-line="${key}"]:enabled`);
    const handCard = (word) => page.locator(`.gofish-card[data-word="${word}"]:enabled`);
    const target = (id) => page.locator(`.gofish-person[data-target="${id}"]:enabled`);
    const fish = page.locator(".gofish-fish:enabled");
    const offer = page.locator(".gofish-offer");
    const prompt = page.locator(".prompt").getByText(start);
    const score = page.locator(".gofish-result .mode-score-card");
    const shot = (name) => page.screenshot({ path: join(dir, `gofish-${name}.png`) });
    const motion = () => page.evaluate(() => {
      const { game } = window.__ew;
      const { props, reach } = game.modes.get("gofish").run;
      const moving = props.root.children[1];
      const plates = [...document.querySelectorAll(".gofish-person")].map((button) => button.getBoundingClientRect());
      const faces = [...document.querySelectorAll(".gofish-table-pictures img, .gofish-drawn")].map((image) => image.getBoundingClientRect());
      const active = [...document.querySelectorAll(".gofish-incoming, .gofish-mate, [data-slot=landing]")];
      const activeFaces = active.flatMap((slot) => [...slot.children].map((face) => face.getBoundingClientRect()));
      const piles = [...document.querySelectorAll(".gofish-pair-pictures:not([data-slot=landing])")];
      const pileFaces = piles.flatMap((pile) => [...pile.children].map((face) => face.getBoundingClientRect()));
      const pileClearance = Math.min(...activeFaces.flatMap((face) => pileFaces.map((pile) =>
        Math.max(face.left - pile.right, pile.left - face.right, face.top - pile.bottom, pile.top - face.bottom))));
      const tally = document.querySelector(".gofish-tally");
      const hand = document.querySelector(".gofish-hand");
      const slot = hand?.querySelector("[data-reserved]");
      const bounds = (el) => {
        const rect = el?.getBoundingClientRect();
        return rect ? [rect.left, rect.top, rect.width, rect.height] : null;
      };
      const revealWidths = [];
      for (const mesh of [props.root.children[0], moving, props.mate].filter((mesh) => mesh?.visible)) {
        const points = mesh.geometry.getAttribute("position");
        const p = mesh.position.clone();
        mesh.updateWorldMatrix(true, false);
        for (let i = 0; i < points.count; i += 4) {
          const xs = [], ys = [];
          for (let j = i; j < i + 4; j++) {
            p.fromBufferAttribute(points, j).applyMatrix4(mesh.matrixWorld).project(game.rig.cam);
            xs.push((1 + p.x) * innerWidth / 2);
            ys.push((1 - p.y) * innerHeight / 2);
          }
          const bounds = { left: Math.min(...xs), right: Math.max(...xs), bottom: Math.max(...ys) };
          faces.push(bounds);
          if (mesh !== props.root.children[0]) revealWidths.push(bounds.right - bounds.left);
        }
      }
      return {
        sliding: !!props.travel, landing: !!props.landing?.collecting, owner: props.landing?.owner, elapsed: props.landing?.elapsed,
        reach: reach?.host, revealWidths,
        clearance: Math.min(...plates.flatMap((plate) => faces.map((face) => plate.top - face.bottom))),
        position: moving.position.toArray(), meshVisible: moving.visible,
        vertices: moving.geometry.getAttribute("position")?.count ?? 0,
        tally: +tally.textContent, tallyPosition: bounds(tally.parentElement)?.slice(0, 2),
        hand: bounds(hand), slot: bounds(slot), slotHidden: slot && getComputedStyle(slot).visibility === "hidden",
        activeWord: active[0]?.dataset.word, activeClearance: pileClearance,
        activeFaces: activeFaces.map(({ x, y, width, height }) => [x, y, width, height]),
        pileFaces: pileFaces.map(({ x, y, width, height }) => [x, y, width, height]),
        activeInHand: !!active[0] && !!hand?.querySelector(`[data-word="${active[0].dataset.word}"]`),
        piles: piles.length, compact: piles.filter((pile) => pile.hasAttribute("data-compact")).length,
      };
    });
    const motionFrames = async (name, active) => {
      if (!denseFrames || realtime) return;
      for (let i = 0; i < 26 && (await motion())[active]; i++) {
        await shot(`${name}-${String(i).padStart(2, "0")}`);
        await page.evaluate(([count, ms]) => window.__step(count, ms), [1, 1000 / 60]);
      }
    };
    const opponents = page.locator(".gofish-person");
    const speaking = opponents.filter({ has: page.locator('[data-turn-cue="speaker"] svg[width="16"]') });
    const replay = page.getByRole("button", { name: "Klausyti dar kartą" });
    const countPositions = () => opponents.locator(".gofish-count").evaluateAll((counts) =>
      counts.map((count) => count.getBoundingClientRect().left));
    const checkTarget = async (id) => {
      const selected = opponents.filter({ has: page.locator('[data-turn-cue="target"] svg[width="16"]') });
      assert.equal(await selected.count(), 1);
      assert.equal(await selected.getAttribute("data-target"), id);
      assert.equal(await selected.getAttribute("aria-pressed"), "true");
      assert.equal(await selected.evaluate((el) => getComputedStyle(el).outline), "rgb(37, 121, 107) solid 2px");
      assert.equal(await page.locator('[data-turn-cue="speaker"]').count(), 0);
    };
    const center = async (locator) => {
      const { x, y, width, height } = await locator.boundingBox();
      return { x: Math.round(x + width / 2), y: Math.round(y + height / 2) };
    };
    const touchSession = phone ? await context.newCDPSession(page) : null;
    const ghost = page.locator(".gofish-drag img");
    const checkDock = async (host) => {
      await page.locator(".gofish-drag[data-docked] img").waitFor({ state: "visible", timeout: 2000 });
      assert.equal(await host.getAttribute("data-drag-over"), "true");
      const [picture, button] = await Promise.all([ghost.boundingBox(), host.boundingBox()]);
      assert(Math.abs(button.y - picture.y - picture.height - 8) < 0.05, "the picture docks 8 px above the host");
      assert(Math.abs(picture.x + picture.width / 2 - button.x - button.width / 2) < 0.05, "the picture centers on the host");
    };
    const dragTo = async (card, destination, check, recordLift = false) => {
      const from = await center(card);
      const art = await center(card.locator(".gofish-art"));
      const distance = Math.hypot(destination.x - from.x, destination.y - from.y);
      const lift = { x: from.x + 12 * (destination.x - from.x) / distance, y: from.y + 12 * (destination.y - from.y) / distance };
      const checkFreeDrag = async (point) => {
        await ghost.waitFor({ state: "visible", timeout: 2000 });
        const picture = await center(ghost);
        assert(Math.abs(picture.x - (art.x + point.x - from.x)) <= 1.5
          && Math.abs(picture.y - (art.y + point.y - from.y)) <= 1.5, "the picture follows the pointer at the original grab offset");
        assert.equal(await page.locator(".gofish-person[data-drag-over]").count(), 0);
      };
      if (touchSession) {
        const touch = (type, point) => touchSession.send("Input.dispatchTouchEvent", { type, touchPoints: point ? [point] : [] });
        await touch("touchStart", from);
        await touch("touchMove", lift);
        await checkFreeDrag(lift);
        if (recordLift) {
          await step();
          await shot("drag-lift");
        }
        const midpoint = { x: (from.x + destination.x) / 2, y: (from.y + destination.y) / 2 };
        await touch("touchMove", midpoint);
        if (recordLift) {
          await checkFreeDrag(midpoint);
          await step();
        }
        await touch("touchMove", destination);
        await check();
        await touch("touchEnd");
      } else {
        await page.mouse.move(from.x, from.y);
        await page.mouse.down();
        await page.mouse.move(lift.x, lift.y);
        await checkFreeDrag(lift);
        await page.mouse.move(destination.x, destination.y, { steps: 4 });
        await check();
        await page.mouse.up();
      }
    };

    async function checkLayout(stage) {
      await step(2);
      const check = await page.evaluate(() => {
        const box = (element) => element.getBoundingClientRect();
        const visible = (element) => {
          const bounds = box(element);
          return bounds.width && bounds.height && getComputedStyle(element).visibility !== "hidden";
        };
        const inside = (r) => r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1;
        const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
        const interfaceElements = document.querySelectorAll(".gofish-offer *, .gofish-overlay *, .gofish-result .mode-score-card");
        const overflow = [...interfaceElements].filter((el) => visible(el) && !inside(box(el))).map((el) => ({
          tag: el.tagName, classes: String(el.className), box: box(el).toJSON(),
        }));
        const hand = document.querySelector(".gofish-hand");
        const handCards = Array.from(hand?.children ?? [], (card) => ({ card, bounds: box(card) }));
        const handRows = new Set(handCards.map(({ bounds }) => Math.round(bounds.top))).size;
        const handFits = !hand || (hand.scrollWidth <= hand.clientWidth + 1 && handCards.every(({ card, bounds: r }) => {
          const outer = box(hand);
          return r.left >= outer.left - 1 && r.right <= outer.right + 1 && r.top >= outer.top - 1 && r.bottom <= outer.bottom + 1
            && card.scrollHeight <= card.clientHeight + 1;
        }));
        const range = document.createRange();
        const labelProblems = [...document.querySelectorAll(".gofish-word [lang]")].flatMap((label) => {
          const text = label.firstChild;
          const card = label.closest(".gofish-card, .gofish-drawn");
          const { left, right } = box(card);
          return [...text.textContent.matchAll(/\S+/gu)].flatMap(({ 0: word, index }) => {
            range.setStart(text, index);
            range.setEnd(text, index + word.length);
            const rects = [...range.getClientRects()];
            if (rects.length !== 1 || rects[0].left < left - 1 || rects[0].right > right + 1) return [{ word, splitOrOverflow: true }];
            if (!card.classList.contains("gofish-card")) return [];
            const neighbor = handCards.find((other) => other.card !== card && overlaps(rects[0], other.bounds));
            return neighbor ? [{ word, coveredBy: neighbor.card.dataset.word }] : [];
          });
        });
        const notes = document.querySelector(".gofish-cue .nat-star");
        const replay = document.querySelector(".gofish-replay button");
        const controlsApart = !notes || !replay || (() => {
          const area = getComputedStyle(notes, "::before");
          return box(notes).left + parseFloat(area.left) + parseFloat(area.width) <= box(replay).left;
        })();
        const { game } = window.__ew;
        const run = game.modes.get("gofish").run;
        const cam = game.rig.cam;
        const hosts = [...document.querySelectorAll(".gofish-person")];
        const console = document.querySelector(".gofish-console");
        const hostRow = hosts.every((host) => box(host).height === 44 && (!console || !overlaps(box(host), box(console))));
        const covers = [...document.querySelectorAll(".gofish-top, .gofish-bottom, .gofish-drawn, .gofish-result .mode-score-card")]
          .filter(visible).map((el) => ({ key: el.className, rect: box(el) }));
        const faces = run && ["dan", "nora"].map((id) => {
          const { ch, face } = run.actors[id];
          const projected = [];
          const project = (p) => {
            p.project(cam);
            projected.push({ x: (1 + p.x) * innerWidth / 2, y: (1 - p.y) * innerHeight / 2, depth: p.z });
          };
          // The default character bakes each head part into the skinned mesh.
          const headBones = new Set();
          ch.head?.traverse((bone) => headBones.add(bone));
          for (const { bone, geo } of ch.parts ?? []) {
            if (!geo || !headBones.has(bone)) continue;
            if (!geo.boundingBox) geo.computeBoundingBox();
            const { min, max } = geo.boundingBox;
            for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) {
              project(face.clone().set(x, y, z).applyMatrix4(bone.matrixWorld));
            }
          }
          if (!projected.length) {
            for (const x of [-0.33, 0.33]) for (const y of [-0.29, 0.31]) project(face.clone().set(face.x + x, face.y + y, face.z));
          }
          const r = {
            left: Math.min(...projected.map((p) => p.x)), right: Math.max(...projected.map((p) => p.x)),
            top: Math.min(...projected.map((p) => p.y)), bottom: Math.max(...projected.map((p) => p.y)),
          };
          const ray = game.raycaster, { near, far } = ray;
          const direction = face.clone().sub(cam.position);
          ray.near = 0.05;
          ray.far = direction.length() - 0.16;
          ray.set(cam.position, direction.normalize());
          const obstacles = [run.actors[id === "dan" ? "nora" : "dan"].ch.root,
            ...game.zone.group.children.filter((object) => object.visible)];
          const hit = ray.intersectObjects(obstacles, true)[0]?.object;
          Object.assign(ray, { near, far });
          return {
            ...r, onScreen: inside(r) && projected.every((p) => Math.abs(p.depth) < 1),
            covered: covers.find(({ rect }) => overlaps(rect, r))?.key ?? null,
            blockedBy: hit ? hit.name || hit.type : null,
          };
        });
        return { overflow, handFits, handRows, handCount: handCards.length, labelProblems, controlsApart, hostRow, faces, playerVisible: game.player.root.visible,
          pageFits: document.documentElement.scrollWidth <= innerWidth + 1
          && document.documentElement.scrollHeight <= innerHeight + 1 };
      });
      if (!(check.pageFits && check.handFits && check.controlsApart && !check.overflow.length && !check.labelProblems.length && (check.faces ?? []).every((f) => f.onScreen && !f.covered && !f.blockedBy))) await shot(`fail-${stage}`);
      assert(check.pageFits && check.handFits && check.controlsApart && check.hostRow && !check.overflow.length && !check.labelProblems.length,
        `${label} ${stage} ${JSON.stringify(check)}`);
      if (phone && (check.handCount === 7 || check.handCount === 8 || width < height && stage === "opening")) {
        assert.equal(check.handRows, 2, `${label} ${stage} wraps the hand to two rows`);
      }
      if (stage !== "offer") {
        assert.equal(check.faces?.length, 2, label);
        assert(!check.playerVisible && check.faces[0].right < check.faces[1].left, `${label} ${stage} ${JSON.stringify(check)}`);
        assert(check.faces.every((face) => face.onScreen && !face.covered && !face.blockedBy),
          `${label} ${stage} ${JSON.stringify(check.faces)}`);
      }
    }

    await wait(() => page.evaluate(() => window.__ew?.store.getState().screen === "play"), "house loads", 500);
    const home = await page.evaluate(() => Object.fromEntries(window.__ew.game.npcs.map(({ id, ch }) => [id, ch.root.position.toArray()])));
    await wait(() => prompt.isVisible(), "table prompt appears");
    await press(prompt);
    await wait(() => offer.locator('[data-line="gf_offer"]').isVisible(), "Dan offers a round");
    assert.equal(await offer.locator("header > b").innerText(), "Dan");
    await checkLayout("offer");
    await shot("offer");
    await page.evaluate(() => window.__ew.gofish.seed(229));
    await press(offer.getByRole("button", { name: start }));
    await wait(() => handCard("strawberry").isVisible(), "the seeded hand is dealt");
    assert.equal(await page.locator(".minimap, .objective-card").count(), 0);
    assert.deepEqual(await page.locator(".gofish-person strong").allTextContents(), ["Dan", "Nora"]);
    await checkTarget("dan");
    await checkLayout("opening");
    await shot("opening");
    const initialCounts = await countPositions();
    if (!phone) {
      await page.keyboard.press("ArrowRight");
    } else {
      await press(target("nora"));
    }
    await checkTarget("nora");
    assert.deepEqual(await countPositions(), initialCounts, "opponent counts stay put when the target changes");
    if (!phone) {
      await page.keyboard.press("d");
      await page.keyboard.press("2");
    } else {
      await press(target("dan"));
      await press(handCard("strawberry"));
    }
    const strawberry = choice("gf_ask_strawberry");
    await wait(() => strawberry.isVisible(), "the ask chip appears after selecting the card");
    assert.match(await strawberry.innerText(), /Do you have any strawberries/);
    await checkLayout("ask");
    const tableDrop = await center(opponents.first());
    await dragTo(handCard("strawberry"), { x: tableDrop.x, y: tableDrop.y - 60 }, async () => {
      await page.locator(".gofish-drag img").waitFor({ state: "visible", timeout: 2000 });
      assert.equal(await page.locator(".gofish-person[data-drag-over]").count(), 0);
    });
    assert(await strawberry.isVisible(), "dropping on the table keeps the choice");
    assert.equal((await state()).asks, 0, "dropping on the table doesn't ask");
    await shot("ask");
    const tableProjection = () => page.evaluate(() => window.__ew.game.rig.cam.projectionMatrix.elements.slice());
    const beforeAsk = await tableProjection();
    if (phone) {
      const nora = target("nora");
      await dragTo(handCard("strawberry"), await center(nora), async () => {
        await checkDock(nora);
        assert.equal((await state()).asks, 0, "docking waits for release");
        await step();
      }, true);
    } else await press(target("nora"));
    await wait(() => page.locator('.gofish-cue[data-line="gf_ask_strawberry"]').isVisible(), "asking Nora for strawberries", 250, 1);
    assert.deepEqual(await tableProjection(), beforeAsk, "the long question keeps the same projection");
    await wait(() => page.locator('.gofish-cue[data-line="gf_yes"][data-speaker="nora"]').isVisible(), "Nora says yes", 350, 1);
    const waitingMate = await motion();
    assert(!waitingMate.sliding && waitingMate.clearance >= 8, JSON.stringify(waitingMate));
    if (phone) assert(await page.locator('.gofish-mate[data-word="strawberry"] img').isVisible());
    else assert(waitingMate.revealWidths.length === 1 && waitingMate.revealWidths[0] >= 48, JSON.stringify(waitingMate));
    await wait(async () => (await motion()).sliding, "Nora hands over a strawberry card", 350, 1);
    const departure = await motion();
    assert(departure.position[0] > 1.8 && departure.tally === 0);
    assert.equal(departure.reach, "nora");
    assert(departure.clearance >= 7.9, JSON.stringify(departure));
    if (phone) {
      for (const slot of ["incoming", "mate"]) {
        assert(await page.locator(`.gofish-${slot}[data-word="strawberry"] img`).isVisible());
      }
    } else {
      assert.equal(departure.revealWidths.length, 2);
      assert(departure.revealWidths.every((width) => width >= 48), JSON.stringify(departure));
    }
    await shot("strawberry-transfer");
    await motionFrames("strawberry-transfer", "sliding");

    let widestAsk = 5, manualPairs = 0, wrong = false, revealed = false, hostThanks = false, dragged = false;
    const captures = new Set();
    const capture = async (name) => {
      if (captures.has(name)) return;
      captures.add(name);
      await shot(name);
    };
    const checkPair = async (name, shown) => {
      assert(shown.clearance >= 7.9, JSON.stringify(shown));
      if (phone) {
        assert.equal(shown.meshVisible, false, "phone pair pictures use the DOM");
        const widths = await page.locator('.gofish-pair-pictures[data-slot="landing"] img')
          .evaluateAll((faces) => faces.map((face) => face.getBoundingClientRect().width));
        assert.equal(widths.length, 2);
        assert(widths.every((width) => width >= 48));
      } else {
        assert(shown.meshVisible && shown.vertices === 8, "two atlas faces share the moving mesh");
        assert(shown.revealWidths.every((width) => width >= 48), JSON.stringify(shown));
      }
      await shot(name);
      await motionFrames(name, "landing");
      await wait(async () => {
        const pending = await motion();
        if (pending.tally === shown.tally + 1) return true;
        if (phone) assert(pending.activeClearance >= 8, JSON.stringify(pending));
        return false;
      }, "the pair counts at contact", 30, 1);
      assert(await page.locator(".gofish-hand-caption [data-tally-pulse]").isVisible(), "contact emphasizes the tally");
      if (phone) {
        const contact = await motion();
        assert.deepEqual(contact.hand, shown.hand, "the hand keeps its height at contact");
        assert.deepEqual(contact.slot, shown.slot, "contact retains the matching card's slot");
        assert.deepEqual(contact.tallyPosition, shown.tallyPosition, "the tally stays in place at contact");
        assert.equal(contact.compact, 0, "scored stacks open at contact");
        assert(await page.locator('.gofish-pair-pictures[data-slot="learner"] img').first().isVisible());
      }
      await shot(`${name}-landed`);
    };
    const pairTotal = async () => Object.values((await state()).round.pairs).reduce((sum, pile) => sum + pile.length, 0);
    const laterPairs = new Set();
    for (let i = 0; i < 80; i++) {
      await wait(async () => {
        if (await score.isVisible() || await fish.isVisible() || await choice("gf_yes").isVisible()
          || await choice("gf_pair").isVisible() || await page.locator(".gofish-card:enabled").first().isVisible()) return true;
        const shown = await motion();
        assert(shown.clearance >= 7.9, JSON.stringify(shown));
        if (phone && shown.activeWord) {
          assert.equal(shown.piles, shown.compact, JSON.stringify(shown));
          assert(shown.activeClearance >= 8, JSON.stringify(shown));
          if (shown.landing && shown.owner === "learner" && ["sandwich", "apple"].includes(shown.activeWord)) {
            assert(shown.slotHidden && !shown.activeInHand, "the matching faces are on the table and leave one empty hand slot");
            if (!laterPairs.has(shown.activeWord)) {
              laterPairs.add(shown.activeWord);
              await checkPair(`${shown.activeWord}-pair`, shown);
            }
          }
        }
        if (shown.landing && shown.owner === "learner" && shown.tally === 6 && !captures.has("final-learner-pair")) {
          assert(await page.locator('.gofish-cue[data-line="gf_pair"][data-speaker="learner"]').isVisible());
          assert.equal(await choice("gf_pair").count(), 0);
          captures.add("final-learner-pair");
          await checkPair("final-learner-pair", shown);
        } else if (shown.landing && shown.owner !== "learner" && await pairTotal() === 9 && !captures.has("final-table-pair")) {
          captures.add("final-table-pair");
          await shot("final-table-pair");
          await motionFrames("final-table-pair", "landing");
          await wait(async () => await pairTotal() === 10, "all ten pairs have landed", 30, 1);
          assert(await page.locator(".gofish-opponents [data-tally-pulse]").isVisible());
          await shot("final-table-pair-landed");
        }
        return false;
      }, "next learner action", 800, 1);
      const { step: action, round, asks } = await state();
      if (action === "score") break;
      if (hostThanks) await capture("return");
      if (action === "ask") {
        widestAsk = Math.max(widestAsk, round.hands.learner.length);
        const options = round.hands.learner.flatMap((word) => ["dan", "nora"].filter((id) => round.hands[id].length)
          .map((id) => ({ word, id, hit: round.hands[id].includes(word) })));
        const ask = (widestAsk < 7 && round.pond.length ? options.find((option) => !option.hit) : undefined)
          ?? options.find((option) => option.hit) ?? options[0];
        const chip = choice(`gf_ask_${ask.word}`);
        await press(target(ask.id));
        if (!await chip.isVisible()) await press(handCard(ask.word));
        await wait(() => chip.isVisible(), "ask chip is enabled");
        assert.equal(await chip.evaluate((el) => el.classList.contains("gofish-glow")), asks < 2);
        assert.equal(await chip.locator('small[lang="lt"]').count(), asks < 5 ? 1 : 0);
        if (!revealed && asks >= 5) {
          revealed = true;
          await press(page.getByRole("button", { name: "Rodyti tekstą" }));
          assert.equal(await chip.locator('small[lang="lt"]').count(), 1);
        }
        await checkLayout("ask");
        if (asks === (phone ? 1 : 2)) {
          await dragTo(handCard(ask.word), await center(target(ask.id)), async () => {
            await page.locator(`.gofish-person[data-target="${ask.id}"][data-drag-over="true"]:enabled`)
              .waitFor({ state: "visible", timeout: 2000 });
            assert.equal((await state()).asks, asks, "hovering doesn't ask");
            await checkDock(target(ask.id));
            await step(5);
            await shot("drag-host");
          });
          await wait(() => page.locator(`.gofish-cue[data-line="gf_ask_${ask.word}"]`).isVisible(), "releasing asks the highlighted host");
          dragged = true;
        } else if (!phone && asks === 1) await page.keyboard.press("Enter"); else await press(chip);
      } else if (action === "reply") {
        const cue = page.locator(".gofish-cue");
        const question = await cue.getAttribute("data-line");
        assert.equal(await page.locator('.gofish-person[aria-pressed="true"], [data-turn-cue="target"]').count(), 0);
        assert.equal(await speaking.count(), 0, "the speaker icon clears before the reply chips are enabled");
        assert.deepEqual(await opponents.locator(".gofish-turn-icon").evaluateAll((slots) =>
          slots.map((slot) => slot.getBoundingClientRect().width)), [16, 16], "both opponents reserve icon space");
        const word = question.slice("gf_ask_".length);
        const correct = round.hands.learner.includes(word) ? "gf_yes" : "gf_nope";
        await checkLayout("reply");
        await capture("reply");
        if (!wrong) {
          wrong = true;
          assert.equal(await page.locator(".gofish-speaker").innerText(), "Dan");
          await press(replay);
          assert(await replay.isDisabled(), "replay click begins playback");
          assert.equal(await speaking.getAttribute("data-target"), "dan");
          await wait(() => choice(correct).isVisible(), "replay restores the reply chips");
          assert.equal(await speaking.count(), 0, "the speaker icon clears when replay ends");
          const wrongKey = correct === "gf_yes" ? "gf_nope" : "gf_yes";
          if (phone) await press(choice(wrongKey)); else await page.keyboard.press(wrongKey === "gf_yes" ? "y" : "n");
          await wait(() => page.locator('.gofish-cue[data-line="gf_sure"]').isVisible(), "wrong reply prompts another look");
          assert(await page.locator('.gofish-cue [data-feedback="retry"]').isVisible());
          await capture("retry");
          await wait(() => choice(correct).isVisible(), "corrected reply is ready");
          assert(await page.locator(correct === "gf_yes"
            ? `.gofish-card[data-word="${word}"].gofish-glow` : '.gofish-choice[data-line="gf_nope"].gofish-glow').isVisible());
        }
        await press(choice(correct));
      } else if (action === "fish") {
        await checkLayout("fish");
        assert.equal(await page.locator('.gofish-cue [data-feedback="retry"]').count(), 0, "an ordinary draw has no retry");
        await capture("fish");
        if (phone) await press(fish); else await page.keyboard.press("f");
        await wait(() => page.locator(".gofish-drawn").isVisible(), "drawn card is revealed");
        assert.equal(await page.locator(".gofish-pond").innerText(), `Krūvelėje: ${round.pond.length - 1}`);
        await checkLayout("draw");
        if (wrong && !hostThanks) {
          await wait(async () => await page.locator('.gofish-cue[data-line="gf_thanks"]').isVisible() && (await motion()).sliding,
            "the next host thanks the other during the slide", 500, 1);
          hostThanks = true;
          await capture("host-exchange");
        }
      } else if (action === "pair") {
        manualPairs++;
        assert.equal(round.pairs.learner.length, 0, "only the first pair asks the learner to speak");
        await checkLayout("pair");
        await capture("pair");
        if (!phone) await page.keyboard.press("Enter"); else await press(choice("gf_pair"));
        await wait(async () => (await motion()).landing, "the first pair settles after the pair line", 250, 1);
        const shown = await motion();
        assert.equal(shown.tally, 0);
        await checkPair("strawberry-pair", shown);
      } else assert.fail(`Unexpected action ${action}`);
    }

    await wait(() => score.isVisible(), "score card opens");
    assert.deepEqual([...captures].sort(), ["final-learner-pair", "final-table-pair", "fish", "host-exchange", "pair", "reply", "retry", "return"]);
    assert.equal(widestAsk, 6);
    assert.equal(manualPairs, 1);
    if (phone) assert.deepEqual([...laterPairs].sort(), ["apple", "sandwich"]);
    assert(revealed && wrong && dragged);
    assert.equal(await score.locator("h2").innerText(), "Partija baigta");
    assert.equal(await score.locator(".mode-score-line").innerText(), "Laimėjai!");
    assert.deepEqual(await score.locator("dd").allTextContents(), ["7", "2", "1", "2 iš 3", "5"]);
    assert(await page.evaluate((key) => {
      const cards = JSON.parse(localStorage.getItem(key) ?? "null")?.cards ?? [];
      return ["Do you have any hot dogs?", "Yes, here you go.", "Nope. Go fish!", "I got a pair!", "Your turn!"].every((en) =>
        cards.some((card) => card.situationId === "s85-dinner" && card.sentence.en === en));
    }, `${storage}-cards-v1`), "last ask and game phrases become phrase cards");
    assert.deepEqual(await score.locator(".mode-score-number").evaluateAll((totals) =>
      totals.filter((total) => getComputedStyle(total).visibility === "visible" && getComputedStyle(total).opacity === "1"
        && total.getAnimations({ subtree: true }).length === 0).map((total) => total.textContent)),
    ["7", "2", "1"], "the final pair totals are visible when the score opens");
    await checkLayout("score");
    await shot("score");
    await press(score.getByRole("button", { name: "Baigti", exact: true }));
    await wait(() => page.evaluate(() => !window.__ew.game.transitioning && !window.__ew.gofish.state()), "exit fade completes");
    await shot("exit");
    assert(await page.locator(".minimap").isVisible());
    const restored = await page.evaluate(() => {
      const { game } = window.__ew;
      return {
        home: Object.fromEntries(game.npcs.map(({ id, ch }) => [id, ch.root.position.toArray()])),
        learner: game.player.root.position.toArray(), standing: game.player.anim === "idle" && game.player.root.visible,
        camera: game.rig.mode, dinnerProps: game.zone.group.getObjectByName("dans-house-dinner-props").visible,
      };
    });
    assert.deepEqual(restored, { home, learner: [1.5, 0, 0.25], standing: true, camera: "interior", dinnerProps: true });

    if (!phone) {
      await page.evaluate((id) => window.__ew.game.startScenario(id), dinner);
      await wait(() => page.evaluate(() => !!window.__ew.game.activeSession?.active), "dinner conversation loads");
      await press(page.locator(".scene-start"));
      await page.evaluate(() => {
        window.__ew.audio.stop();
        window.__ew.store.getState().setConv({ phase: "ended", completed: true });
      });
      await press(page.locator(".ended-box").getByRole("button", { name: start }));
      await wait(() => page.locator(".gofish-overlay[data-deck=animals] .gofish-card:enabled").first().isVisible(),
        "the dinner end card starts the next deck");
      assert.equal(await page.locator(".gofish-tip").count(), 0, "second round starts with glosses and without guided tips");
      const pickCard = page.getByText("Pasirink savo kortą ir paklausk", { exact: true });
      assert(await pickCard.isVisible());
      await press(replay);
      assert.equal(await speaking.getAttribute("data-target"), "nora");
      assert.equal(await pickCard.count(), 0, "the pick-card prompt stays hidden during playback");
      await wait(() => pickCard.isVisible(), "the pick-card prompt returns after Nora finishes");
      assert.equal(await speaking.count(), 0);
      await page.keyboard.press("Escape");
      await wait(() => page.locator(".minimap").isVisible(), "Escape exits during a turn");
    }
    assert.deepEqual(errors, []);
    console.log("ok", label, dir);
    await context.close();
  }
} finally {
  await browser.close();
}
