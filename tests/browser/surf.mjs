// The surf lesson in the real game (src/game/surf/), on a computer and two phone sizes: the prompt at the boards, the
// level's choice, a whole lesson played as the conversation it is: she says a line and waits; the learner answers
// aloud (a stand-in for the browser's speech recognition hears the test's words), by a key or by a tap, or makes the
// move she asked for, which is named with its arrow under her line and played on the keyboard or touch pad. The wrong board first; a second lesson by a learner who stands up too early and answers her questions; the
// score card, back on the sand with the score and the cards kept; the end card starts the lesson at the level agreed;
// the way out at any moment; and, where the edition has them, the picture of what each command asks for (beside her
// words, clear of the board, kept when the line is heard often, still with reduced motion). Time is stepped by hand, so
// a lesson takes seconds. Playwright's own Chromium only (never the owner's Chrome). Against a dev server or a built game
// of a town with a surf school (Puerto Colibrí); WORLD_SHOTS=<folder> keeps pictures of its moments:
// WORLD_TEST_URL=http://127.0.0.1:8096 WORLD_STORAGE=puerto-colibri WORLD_PLAYWRIGHT_MODULE=/path/to/playwright-core/index.mjs node tests/browser/surf.mjs
import assert from "node:assert/strict";
import { sampleLanding, tapAdvancedReplay } from "./fixtures/surf-round3.mjs";
import { installSpeechRecognition } from "./speech-recognition.mjs";
import { checkSurfPhraseResult } from "./fixtures/surf-phrase-result.mjs";
import { installSurfRecoveryAudio, saveSurfRecoveryAudio } from "./fixtures/surf-recovery-audio.mjs";
const { chromium } = await import(process.env.WORLD_PLAYWRIGHT_MODULE || "playwright");
const base = process.env.WORLD_TEST_URL || "http://127.0.0.1:8096";
const storage = process.env.WORLD_STORAGE || "puerto-colibri";
const shots = process.env.WORLD_SHOTS || "";
const evidence = process.env.B22_OUT || shots;
const audioEnabled = process.env.WORLD_SURF_AUDIO === "1" || (process.env.WORLD_SURF_AUDIO !== "0" && !!process.env.B22_OUT);
const check = (name, value, detail) => {
  assert(value, `${name}: ${JSON.stringify(detail)}`);
  console.log("ok", name, detail === undefined ? "" : JSON.stringify(detail));
};
const progress = {
  version: 1,
  profile: { name: "Test", surname: "Tester", gender: "f", lookId: "f1", look: { skin: "#f2d3bd", hair: { style: "short", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" } },
  settings: { v: 5, play: "town", quality: "low", scenes: false, cameraFollow: true },
  sits: {}, phrases: {}, seenIntro: {}, started: 1, place: { zone: "town", x: 28, z: -14.6, rot: Math.PI },
  coach: { done: true, run: true },
};
// (the game's clock in the test's hands: every frame is a call of __step)
const INIT = `(() => {
  try { sessionStorage.setItem("ew-play-now", "1"); } catch {}
  let seed = 20261115;
  Math.random = function () { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let now = 1000;
  performance.now = () => now;
  const q = [];
  window.requestAnimationFrame = (cb) => { q.push(cb); return q.length; };
  window.cancelAnimationFrame = () => {};
  window.__step = (n, dt = 1000 / 60) => { for (let i = 0; i < n; i++) { now += dt; const cbs = q.splice(0); for (const cb of cbs) cb(now); } return now; };
})();`;

const runViewport = async (ctx, label, width, height) => {
    const phone = label !== "computer";
    const realAudio = audioEnabled && (label === "phone" || process.env.WORLD_SURF_AUDIO === "1");
    const page = await ctx.newPage();
    const touch = phone ? await ctx.newCDPSession(page) : null;
    const errors = [];
    const audioChecks = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => { if (m.type() === "error" && /WebGLProgram: Shader Error/.test(m.text())) errors.push(m.text()); });
    if (!realAudio) await page.route(/\.mp3(?:\?|$)/, (route) => route.fulfill({ status: 204, body: "" }));
    if (realAudio && evidence) await installSurfRecoveryAudio(page);
    const seeded = { ...progress, settings: { ...progress.settings, volume: realAudio ? 0.8 : 0 } };
    await page.addInitScript(([k, v]) => { if (sessionStorage.getItem("seeded") !== "1") { sessionStorage.setItem("seeded", "1"); localStorage.clear(); localStorage.setItem(k, v); } }, [`${storage}-progress-v1`, JSON.stringify(seeded)]);
    await page.addInitScript(INIT);
    await page.addInitScript(installSpeechRecognition);
    await page.goto(base, { waitUntil: "domcontentloaded" });
    const t0 = Date.now();
    for (;;) {
      const st = await page.evaluate(() => { window.__step?.(2); return window.__ew?.store?.getState().screen ?? "loading"; }).catch(() => "navigating");
      if (st === "play") break;
      assert(Date.now() - t0 < 180000, "the game did not start: " + st);
      await new Promise((r) => setTimeout(r, 300));
    }
    const step = (n) => page.evaluate((k) => window.__step(k), n);
    const real = (ms) => new Promise((r) => setTimeout(r, ms));
    const frameTick = async () => { await real(50); await step(3); };
    const listening = () => page.evaluate(() => window.__listening());
    const speechEvents = () => page.evaluate(() => window.__speechEvents);
    const waitForMic = async () => {
      for (let i = 0; i < 100; i++) {
        const id = await listening();
        if (id) return id;
        await frameTick();
      }
      assert.fail(`microphone did not open: ${JSON.stringify(await speechEvents())}`);
    };
    const fade = async () => { await real(600); await step(20); };
    await page.evaluate(() => { window.__ew.coach?.finish?.(); window.__ew.store.getState().setHud({ panel: null }); });
    const has = await page.evaluate(() => !!window.__ew.game.surf);
    check(`${label}: this town has a surf school`, has);
    await page.evaluate(() => {
      const { audio, game } = window.__ew;
      window.__surfSoundEvents = [];
      window.__surfVoiceEvents = [];
      audio.subscribe(() => {
        const lesson = game.surf.logic;
        if (lesson?.phase === "ride" && audio.getState() === "playing") {
          window.__surfVoiceEvents.push({ cue: lesson.saying, wall: Date.now() });
        }
      });
      for (const method of ["surfStroke", "surfWaveRush", "surfWaveBreak", "surfStand", "surfWipeout"]) {
        const playSound = audio[method].bind(audio);
        audio[method] = (...args) => {
          window.__surfSoundEvents.push({ method, hand: args[0], phase: game.surf.logic?.phase });
          return playSound(...args);
        };
      }
    });
    const sounds = () => page.evaluate(() => window.__surfSoundEvents);
    const L = () => page.evaluate(() => {
      const g = window.__ew.game, { surf, player } = g, l = surf.logic;
      if (!l) return null;
      const scene = surf.scene, coach = scene?.coach;
      return {
        phase: l.phase, pose: l.pose, d: +l.d.toFixed(1), saying: l.saying, choice: l.choice?.id ?? null,
        options: l.choice?.options ?? null, todo: l.todo ? { do: l.todo.do, left: l.todo.left ?? null, cue: l.todo.cue } : null,
        cmd: l.cmd?.c.act ?? null, cmdTime: l.cmd?.t ?? 0, landing: l.landing, landingHold: l.landingHold, opening: l.opening, cleared: l.clearedOpening, marks: l.marks, x: l.x, boost: l.boostT, fallT: l.fallT,
        score: l.score, level: l.level, reason: l.reason, heard: l.heard,
        upOpen: l.upOpen, talking: l.talking, backpack: player.backpackVisible, outfit: g.outfit ?? null, stroke: player.surf?.stroke,
        rideT: l.rideT, pitch: player.root.rotation.x, demo: scene?.demoState,
        coachStance: coach?.surf?.stance, coachZ: coach?.root.position.z, time: performance.now(), wall: Date.now(),
      };
    });
    const ui = () => page.evaluate(() => { const u = window.__ew.surf.getState(); return { mic: u.mic.status, heard: u.mic.heard, micOn: u.micOn, said: u.said?.cue ?? null, todo: u.todo, choice: u.choice?.options.map((o) => ({ cue: o.cue, es: o.s.en })) ?? null }; });
    const rideFrame = (isCoach) => page.evaluate((isCoach) => {
      const g = window.__ew.game, scene = g.surf.scene, camera = g.rig.cam;
      const rider = isCoach ? scene.coach : g.player;
      const { position, rotation } = rider.root;
      const feet = position.clone().project(camera), head = position.clone(), left = position.clone();
      head.y += rider.height;
      left.x += 1; // Shore-facing input moves the learner along world +X.
      const inView = ({ x, y, z }) => Math.abs(x) < 1 && Math.abs(y) < 1 && Math.abs(z) < 1;
      const active = scene.waves.filter(({ mesh }) => mesh.visible);
      return {
        side: camera.position.x - position.x, height: camera.position.y, pitch: rotation.x,
        left: (left.project(camera).x - feet.x) * innerWidth / 2,
        center: [feet.x, feet.y],
        inView: inView(feet) && inView(head.project(camera)),
        waveHeight: Math.max(...active.map(({ u }) => u.uH.value)),
        singlePass: active.length > 0 && active.every(({ mesh }) => mesh.material.forceSinglePass && mesh.geometry.groups.length === 0),
      };
    }, isCoach);
    const boardFrame = () => page.evaluate(() => {
      const g = window.__ew.game, { surf, player } = g, scene = surf.scene, l = surf.logic, camera = g.rig.cam;
      const board = scene.boards.get(l.board), coach = scene.coach.root.position;
      const p = player.root.position, v = p.clone();
      const pixel = (v) => {
        v.project(camera);
        return { x: (v.x + 1) * innerWidth / 2, y: (1 - v.y) * innerHeight / 2, depth: v.z };
      };
      const inView = ({ x, y, depth }) => x >= 0 && x <= innerWidth && y >= 0 && y <= innerHeight && Math.abs(depth) <= 1;
      board.geometry.computeBoundingBox();
      const bounds = board.geometry.boundingBox;
      const nose = pixel(v.set(0, bounds.max.y, bounds.max.z).applyMatrix4(board.matrixWorld));
      const tail = pixel(v.set(0, bounds.max.y, bounds.min.z).applyMatrix4(board.matrixWorld));
      const rider = pixel(v.copy(p).setY(p.y + player.height * 0.45));
      const coachCorners = [];
      for (const x of [-0.5, 0.5]) for (const y of [-0.05, 1.15]) for (const z of [-0.4, 0.4]) {
        coachCorners.push(pixel(v.set(coach.x + x, coach.y + y, coach.z + z)));
      }
      const front = coachCorners.filter((c) => Math.abs(c.depth) <= 1);
      const hidden = (target) => front.length > 0
        && target.x >= Math.min(...front.map((c) => c.x)) && target.x <= Math.max(...front.map((c) => c.x))
        && target.y >= Math.min(...front.map((c) => c.y)) && target.y <= Math.max(...front.map((c) => c.y));
      const gate = l.opening, d = surf.spot.z - p.z;
      const foam = gate ? [-gate.half, gate.half].map((edge) => {
        const x = surf.spot.x - gate.center + edge;
        return pixel(v.set(x, scene.waterAt(x, d, 0, l.waves, p.x).y, p.z));
      }) : [];
      const active = scene.waves.find(({ mesh, u }) => mesh.visible && u.uWake.value.w > 0);
      const from = l.crossing, wake = active?.u.uWake.value;
      const anchored = !!(from && wake && Math.abs(wake.x + from.x) < 1e-6 && Math.abs(wake.y - (surf.spot.z - from.d + 0.25)) < 1e-6);
      return { nose, tail, rider, foam, noseClear: inView(nose) && !hidden(nose), railsClear: foam.every((p) => inView(p) && !hidden(p)),
        spillVisible: board.visible && inView(rider) && inView(nose) && inView(tail), wake: wake?.w, anchored };
    });
    const shot = async (name, scale = "device") => { if (shots) { await step(2); await real(250); await page.screenshot({ path: `${shots}/${label}-${name}.png`, scale }); } };
    const checkpoint = async (name) => {
      if (evidence && label !== "short-phone") await page.screenshot({ path: `${evidence}/${label}-${name}.png`, scale: "css" });
    };
    const hearDirection = async (cue, since) => {
      try {
        const result = await page.waitForFunction(({ cue, since }) =>
          window.__surfVoiceEvents.find((event) => event.cue === cue && event.wall >= since)?.wall,
        { cue, since }, { polling: 20, timeout: 6000 });
        console.log(`${label} actual direction audio`, { cue, afterMs: (await result.jsonValue()) - since });
        await result.dispose();
        return true;
      } catch (error) {
        audioChecks.push(`${cue}: ${error.message}`);
        return false;
      }
    };
    const shown = new Set();
    let checkedHandoff = false;
    const hud = () => page.evaluate(() => window.__ew.store.getState().hud);
    const press = async (dir) => {
      if (phone) { await page.locator(`.surf-pad [data-dir=${dir}]`).tap(); return; }
      const key = "Arrow" + dir[0].toUpperCase() + dir.slice(1);
      await page.keyboard.down(key);
      await step(4);
      await page.keyboard.up(key);
    };
    const hold = async (dir, frames = 45, observe) => {
      const advance = async () => {
        if (!observe) return step(frames);
        for (let elapsed = 0; elapsed < frames;) {
          const span = Math.min(6, frames - elapsed);
          await step(span);
          elapsed += span;
          await observe(elapsed);
        }
      };
      if (!touch) {
        const key = "Arrow" + dir[0].toUpperCase() + dir.slice(1);
        await page.keyboard.down(key);
        try { await advance(); } finally { await page.keyboard.up(key); }
      } else {
        const rect = await page.locator(`.surf-pad [data-dir=${dir}]`).boundingBox();
        assert(rect, `${label}: arrow ${dir} is visible`);
        await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }] });
        try { await advance(); } finally { await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
      }
      await step(1);
    };
    /** The move she asks for, as it is shown under her line: its words, its keys, where it is. */
    const moveNow = () => page.evaluate(() => {
      const m = document.querySelector(".surf-move"), card = document.querySelector(".surf-card");
      if (!m || !card) return null;
      const r = m.getBoundingClientRect(), c = card.getBoundingClientRect(), g = window.__ew.game;
      const p = g.player.root.position.clone().project(g.rig.cam), y = ((1 - p.y) / 2) * innerHeight, x = ((p.x + 1) / 2) * innerWidth;
      const pad = document.querySelector(".surf-pad");
      const replay = card.querySelector(".surf-again");
      const button = replay.getBoundingClientRect();
      const intersects = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      const text = [...card.querySelectorAll(".surf-words .il .u, .surf-words .nat")].flatMap((part) => {
        const box = part.getBoundingClientRect();
        return intersects(button, box) ? [{ text: part.textContent, bounds: box.toJSON() }] : [];
      });
      const hit = document.elementFromPoint(button.x + button.width / 2, button.y + button.height / 2);
      const checks = {
        hit: replay.contains(hit),
        target: button.width >= 44 && button.height >= 44,
        viewport: button.top >= 0 && button.left >= 0 && button.right <= innerWidth + 0.5 && button.bottom <= innerHeight + 0.5,
        card: button.left >= c.left && button.right <= c.right && button.top >= c.top && button.bottom <= c.bottom,
        icon: !!replay.querySelector('svg[width="19"]'),
        move: !intersects(button, r),
        text: text.length === 0,
      };
      const failed = Object.keys(checks).filter((key) => !checks[key]);
      const replayFailure = failed.length ? { failed, button: button.toJSON(), card: c.toJSON(), move: r.toJSON(), text } : null;
      const asked = [...document.querySelectorAll(".surf-pad .ask")].map((el) => el.textContent);
      const board = g.surf.scene?.boards.get(g.surf.logic?.board);
      let boardTop = y, boardBottom = y;
      if (pad && board?.visible) {
        const points = board.geometry.attributes.position;
        for (let i = 0; i < points.count; i++) {
          p.fromBufferAttribute(points, i).applyMatrix4(board.matrixWorld).project(g.rig.cam);
          const boardY = (1 - p.y) * innerHeight / 2;
          boardTop = Math.min(boardTop, boardY);
          boardBottom = Math.max(boardBottom, boardY);
        }
      }
      const padGap = pad ? pad.getBoundingClientRect().top - boardBottom : null;
      return { asked, replayFailure, padGap, boardClear: boardTop - r.bottom, still: !!pad?.classList.contains("still"), text: m.querySelector(".surf-move-text").innerText.replace(/\s+/g, " ").trim(), keys: [...m.querySelectorAll(".surf-key")].map((k) => k.innerText), button: m.tagName === "BUTTON", gap: Math.round(r.top - c.bottom), w: Math.round(r.width), h: Math.round(r.height), font: parseFloat(getComputedStyle(m.querySelector(".surf-move-text")).fontSize), inView: r.left >= 0 && r.right <= innerWidth + 0.5 && r.top >= 0 && r.bottom <= innerHeight, over: x > r.left && x < r.right && y > r.top && y < r.bottom, clear: Math.round(y - r.bottom), dots: m.querySelectorAll(".surf-strokes i").length, done: m.querySelectorAll(".surf-strokes i.done").length, time: !!m.querySelector(".surf-time") };
    });
    const moves = new Map();
    // Exercise the narrow text column in both cue layouts without changing the desktop viewport.
    const wrappedReplay = () => page.evaluate(() => {
      const card = document.querySelector(".surf-card");
      const replay = card.querySelector(".surf-again"), words = card.querySelector(".surf-words");
      const width = card.style.width;
      card.style.width = `${card.getBoundingClientRect().width - words.getBoundingClientRect().width + 94}px`;
      try {
        const button = replay.getBoundingClientRect(), text = words.getBoundingClientRect();
        const hit = document.elementFromPoint(button.x + 22, button.y + 22);
        const fragments = [...words.querySelectorAll(".il .lt, .nat")].flatMap((node) => {
          const range = document.createRange();
          range.selectNodeContents(node);
          return [...range.getClientRects()];
        });
        const rows = new Set(fragments.map((fragment) => Math.round(fragment.y)));
        const overlaps = fragments.some((fragment) => fragment.right > button.left && fragment.left < button.right
          && fragment.bottom > button.top && fragment.top < button.bottom);
        return { rows: rows.size, fits: button.width >= 44 && button.height >= 44 && replay.contains(hit)
          && text.right <= button.left && !overlaps };
      } finally {
        card.style.width = width;
      }
    });
    const replayLayouts = new Set(), replayFailures = new Map(), wrappedLayouts = new Map();
    const steerHelp = async () => ({
      chip: await page.locator(".surf-move").count(),
      arrows: await page.locator(".surf-pad .ask").count(),
    });
    const checkAnswersFit = async (name, choice) => {
      const layout = await page.locator(".surf-choices").evaluate((el) => {
        const answers = el.getBoundingClientRect();
        const cue = document.querySelector(".surf-card").getBoundingClientRect();
        const pad = document.querySelector(".surf-pad").getBoundingClientRect();
        const visible = (r) => r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight;
        const apart = (a, b) => a.right < b.left || b.right < a.left || a.bottom < b.top || b.bottom < a.top;
        const minKey = Math.min(...Array.from(document.querySelectorAll(".surf-pad button"), (el) => {
          const { width, height } = el.getBoundingClientRect();
          return Math.min(width, height);
        }));
        const overflow = el.scrollHeight - el.clientHeight;
        let lastAnswerReachable = overflow <= 1;
        if (!lastAnswerReachable && matchMedia("(orientation: landscape)").matches) {
          const start = el.scrollTop;
          el.scrollTop = el.scrollHeight;
          const last = el.querySelector(".surf-choice:last-child").getBoundingClientRect();
          lastAnswerReachable = last.top >= answers.top && last.bottom <= answers.top + el.clientHeight + 1;
          el.scrollTop = start;
        }
        return { inView: [answers, cue, pad].every(visible), clear: apart(answers, cue) && apart(answers, pad) && apart(cue, pad),
          cueGap: answers.top - cue.bottom, padGap: pad.top - answers.bottom, overflow, lastAnswerReachable, minKey };
      });
      const portrait = name === label;
      check(`${name}: the ${choice} turn fits between the cue and touch controls`, layout.inView && layout.clear && layout.lastAnswerReachable
        && (!portrait || (layout.cueGap >= 0 && layout.padGap > 0)) && layout.minKey >= (name === "phone" ? 60 : 52), layout);
    };

    // ---- at the school's boards: the prompt, the level's choice, and "not now"
    const start = await page.evaluate(() => { const g = window.__ew.game, s = g.surf.spot.start; g.enterZone("town", { x: s.x, z: s.z, rot: s.rot }, true); return s; });
    await step(30);
    check(`${label}: the prompt at the boards is the lesson's`, (await hud()).prompt?.kind === "surf", (await hud()).prompt);
    await checkpoint("rack");
    if (phone) await page.locator(".act-btn").tap(); else await page.keyboard.press("e");
    // (the level's choice is a lazy chunk since stones-cards: wait for it, as surf-find and MH's surf.mjs do)
    await page.locator(".surf-pick .surf-level").first().waitFor();
    await step(5);
    check(`${label}: the level's choice comes up`, await page.locator(".surf-pick .surf-level").count() === 2);
    if (label !== "phone") {
      await page.locator(".surf-pick .game-exit").click();
      await step(5);
      check(`${label}: "not now" closes it`, await page.locator(".surf-pick").count() === 0 && !(await L()));
      if (phone) await page.locator(".act-btn").tap(); else await page.locator(".prompt").click();
      await page.locator(".surf-pick .surf-level").first().waitFor();
      await step(5);
    }
    if (phone) await page.locator(".surf-level").first().tap(); else await page.locator(".surf-level").first().click();
    await fade();
    let s = await L();
    check(`${label}: a beginner's lesson is on, on the sand`, s?.level === "beginner" && s.phase === "intro" && (await hud()).ride === "surf", s);
    check(`${label}: in surf clothes from the start of the lesson, on the sand too, and no backpack`, s?.backpack === false && s?.outfit === "surf", { backpack: s?.backpack, outfit: s?.outfit });
    if (phone) {
      check(`${label}: the lesson replaces the joystick and round buttons with four arrows`,
        await page.locator(".surf-pad button:visible").count() === 4 && await page.locator(".joy:visible, .act-btn:visible, .jump-btn:visible").count() === 0);
      const left = page.locator(".surf-pad [data-dir=left]"), right = page.locator(".surf-pad [data-dir=right]");
      const finger = (id) => ({ pointerType: "touch", pointerId: id, button: 0, buttons: 1 });
      await left.dispatchEvent("pointerdown", finger(31));
      await right.dispatchEvent("pointerdown", finger(32));
      check(`${label}: both thumbs can hold an arrow`, await page.locator(".surf-pad [aria-pressed=true]").count() === 2);
      await left.dispatchEvent("pointerout", finger(31));
      check(`${label}: sliding off releases only that thumb`, await left.getAttribute("aria-pressed") === "false" && await right.getAttribute("aria-pressed") === "true");
      await right.dispatchEvent("pointercancel", finger(32));
      check(`${label}: cancelling releases the other arrow`, await page.locator(".surf-pad [aria-pressed=true], .surf-pad .ask").count() === 0);
    }
    const menu = page.getByRole("button", { name: "Meniu" });
    check(`${label}: the town's tools are tucked into Meniu beside the surf score`,
      await page.locator(".surf-toolbar .icon-btn:visible").count() === 1 && await menu.isVisible()
      && await page.locator(".minimap").count() === 0 && await page.locator(".surf-score").isVisible());
    await menu.click();
    await page.locator(".surf-toolbar .light-mode-btn").waitFor();
    await menu.click();
    await page.locator(".surf-toolbar .light-mode-btn").waitFor({ state: "hidden" });
    const npcHidden = await page.evaluate(() => window.__ew.game.npcs.find((n) => n.id === window.__ew.game.surf.content.npc)?.ch.root.visible === false);
    check(`${label}: the instructor is in the water with the learner, not at her counter too`, npcHidden);

    // ---- a lesson, played by the keys or the phone's buttons. `how`: "good" does what she says (the wrong board
    // first); "fall" takes two wrong rails on the first advanced wave
    // the pictures of what her commands ask for (an edition may have none: Maple Harbor's engine has no lesson yet)
    const hasPics = await page.evaluate(() => !!window.__ew.game.surf.content.pictures);
    const seenPics = new Map();
    /** The card's picture now: its name, whether it has loaded, and how far the card's lower edge is above the
     *  learner's board on the screen (px; null without a picture). */
    const picNow = () => page.evaluate(() => {
      const g = window.__ew.game, img = document.querySelector(".surf-pic img.new"), card = document.querySelector(".surf-card");
      if (!img || !card) return null;
      const p = g.player.root.position.clone().project(g.rig.cam), y = ((1 - p.y) / 2) * innerHeight, x = ((p.x + 1) / 2) * innerWidth;
      const r = card.getBoundingClientRect(), f = document.querySelector(".surf-pic").getBoundingClientRect();
      const cue = window.__ew.game.surf.logic?.saying;
      const wordRows = new Set([...card.querySelectorAll(".surf-words .il .u")].map((word) => word.getBoundingClientRect().top)).size;
      return { name: img.getAttribute("src").split("/").pop().replace(".webp", ""), loaded: img.complete && img.naturalWidth > 0, clear: Math.round(y - r.bottom), over: x > r.left && x < r.right && y > r.top && y < r.bottom, w: Math.round(f.width), h: Math.round(f.height), inView: r.left >= 0 && r.right <= innerWidth + 0.5 && r.top >= 0, cue, phase: g.surf.logic?.phase, wordRows };
    });
    /** What the moves are called (Lithuanian, English) and their keys: what the learner reads under her line. */
    const MOVES = { paddle: [/Irkluok|Paddle/, ["↑"]], duck: [/Nerk|Duck/, ["↓"]], turn: [/Suk lentą|Turn the board/, ["←", "→"]], up: [/Stokis|Stand up/, ["↑"]], left: [/kairę|left/, ["←"]], right: [/dešinę|right/, ["→"]], down: [/Tūpk|Crouch/, ["↓"]], fwd: [/pirmyn|forward/, ["↑"]], jump: [/Šok|Jump/, ["↑"]], steady: [/ramiai|steady/, []] };
    const DIR = { paddle: "up", duck: "down", turn: "right", up: "up", left: "left", right: "right", down: "down", fwd: "up", jump: "up" };
    const play = async (how, level) => {
      let wrongBoard = how === "good", early = how === "early", frames = 0, strokeT = 0, upT = 0, askT = 0, moveT = 0, lastCue = "", spoken = 0, keyed = 0, tapped = 0, prev = "";
      const said = [], mine = [];
      let stoodAt = null, stoodWall, wrongLean = false, firstOpening = false, fallSkids = 0;
      let recordedRecovery = false, takeoffMid = false, finalTick = false, stepOff = false, settled = false, repeated = false;
      const waterPack = {}, demo = { start: null, end: null, z0: null, z1: null, waits: true, stance: 0 };
      let learnerFrame = null, coachFrame = null;
      for (; frames < 60 * 400; frames++) {
        s = await L();
        if (!s) break;
        if (s.pose !== "walk" && s.phase !== "over") waterPack[s.pose] = (waterPack[s.pose] ?? true) && s.backpack === false;
        if (["paddle", "ride", "shore"].includes(s.demo)) {
          demo.start ??= s.time;
          demo.waits &&= !s.saying && !s.choice && !s.todo && s.score.waves === 0 && s.score.asked === 0;
          if (s.demo === "ride") {
            demo.z0 ??= s.coachZ;
            demo.z1 = s.coachZ;
            demo.stance = Math.max(demo.stance, s.coachStance);
            if (!coachFrame && s.coachStance > 0.96) {
              coachFrame = await rideFrame(true);
              if (shots && !shown.has("coach-ride")) { shown.add("coach-ride"); await shot("coach-ride", "css"); }
            }
          }
        } else if (s.demo === "done" && demo.start !== null) demo.end ??= s.time;
        if (shots && !shown.has("paddling") && s.phase === "out" && s.pose === "prone" && s.stroke > 0.25) {
          shown.add("paddling"); await shot("paddling", "css");
        }
        if (!learnerFrame && s.pose === "stand" && s.rideT > 0.65 && s.pitch > 0.15) {
          learnerFrame = await rideFrame(false);
          if (shots && !shown.has("standing-wave")) { shown.add("standing-wave"); await shot("standing-wave", "css"); }
        }
        if (s.phase === "ride" && stoodAt === null) {
          stoodAt = s.time;
          stoodWall = s.wall;
          if (how === "good") {
            if (realAudio && evidence) {
              const state = await page.evaluate(() => window.__startSurfRecoveryAudio());
              if (state !== "running") audioChecks.push(`audio context at takeoff: ${state}`);
            }
            const frame = await boardFrame();
            check(`${label}: Nayeli is clear of the nose as the rider stands`, frame.noseClear && (await rideFrame(false)).side > 3, frame);
            await checkpoint("takeoff");
          }
          await shot("stand", "css");
        }
        if (how === "good" && s.phase === "ride" && s.rideT >= 0.3 && !takeoffMid) {
          takeoffMid = true;
          const frame = await boardFrame();
          check(`${label}: the board stays clear during the first 600 ms upright`, frame.noseClear && (await rideFrame(false)).side > 3, frame);
          await checkpoint("takeoff-300ms");
        }
        if (s.opening && !firstOpening) {
          firstOpening = true;
          check(`${label}: the first opening and direction come within 800 ms of standing`,
            s.time - stoodAt <= 800 && s.opening.half === 0.75 && ["lean_left", "lean_right"].includes(s.saying), s);
          if (how === "good") {
            const frame = await boardFrame();
            check(`${label}: the board nose and both foam edges are in the shoulder view`, frame.noseClear && frame.railsClear && frame.foam.length === 2, frame);
            const help = await steerHelp();
            check(`${label}: the first direction comes with full help`, help.chip === 1 && (!phone || help.arrows === 1), help);
            await checkpoint("first-direction");
          }
          if (how === "fall") {
            const help = await steerHelp();
            check(`${label}: a familiar direction opens in the water before its on-screen help`,
              s.cmdTime < 0.15 && help.chip === 0 && help.arrows === 0, { help, cue: s.saying });
            await checkpoint("familiar-direction");
          }
          if (phone && hasPics) {
            assert.equal(await page.locator(".surf-ride-picture").count(), 0);
            const help = page.locator(".surf-help");
            await help.tap();
            if (how === "fall") {
              const revealed = await steerHelp();
              check(`${label}: tapping help immediately reveals the move and arrow`, revealed.chip === 1 && revealed.arrows === 1, revealed);
            }
            await page.locator(".surf-ride-picture img").waitFor();
            await help.tap();
            await page.locator(".surf-ride-picture").waitFor({ state: "hidden" });
          } else if (how === "fall") {
            const button = page.locator(".surf-help");
            if (phone) await button.tap(); else await button.click();
            const revealed = await steerHelp();
            check(`${label}: the help button immediately reveals the move`, revealed.chip === 1 && (!phone || revealed.arrows === 1), revealed);
          }
          await shot("first-opening", "css");
          if (realAudio && how === "good" && await hearDirection(s.saying, stoodWall)) await page.waitForTimeout(650);
        }
        if (how === "good" && !repeated && s.opening && s.marks.length === 4 && s.marks.slice(0, 3).every((mark) => mark !== "pending")) {
          repeated = true;
          const start = await steerHelp();
          check(`${label}: Nayeli gets the first beat of the repeated turn`,
            s.cmdTime < 0.15 && start.chip === 0 && start.arrows === 0, { start, cue: s.saying });
          await checkpoint("voice-first");
          await step(Math.floor((0.68 - s.cmdTime) * 60));
          const before = await steerHelp();
          check(`${label}: the hint stays hidden just before 700 ms`, before.chip === 0 && before.arrows === 0, before);
          await step(4);
          const after = await steerHelp(), prompt = await ui();
          check(`${label}: the move and arrow appear after 700 ms, with beginner steering untimed`,
            after.chip === 1 && (!phone || after.arrows === 1) && prompt.todo.time === null, after);
          await checkpoint("voice-help-revealed");
        }
        if (how === "good" && !stepOff && s.phase === "ride" && s.landing >= 0.73 && s.landing < 0.79) {
          stepOff = true;
          const frame = await sampleLanding(page);
          check(`${label}: one foot reaches the wash while the rear foot stays on the board`,
            frame.rearOnDeck && frame.feetInView && frame.boardInView && frame.shoulder > 3
            && frame.footError.every((gap) => gap < 0.15) && frame.wash >= 0.95 && frame.crest < 0.04 && !frame.card, frame);
          await checkpoint("step-off");
        }
        if (how === "good" && !settled && s.phase === "ride" && s.landingHold >= 0.18) {
          settled = true;
          const frame = await sampleLanding(page);
          check(`${label}: the planted feet and floating board hold before the shore card`,
            stepOff && frame.feetInView && frame.headInView && frame.boardInView && frame.shoulder > 3
            && frame.footError.every((gap) => gap < 0.15) && Math.abs(frame.roll) < 0.01 && !frame.card, frame);
          await checkpoint("board-settled");
        }
        if (s.saying && said.at(-1) !== s.saying) said.push(s.saying);
        if (s.saying === "prev_mine" || s.saying === "prev_yours") prev = s.saying;
        if (hasPics && s.saying && frames % 3 === 0) { const pn = await picNow(); if (pn?.cue === s.saying) { const o = seenPics.get(pn.cue) ?? { ...pn, clear: Infinity }; seenPics.set(pn.cue, { ...pn, clear: Math.min(o.clear, pn.clear), over: o.over || pn.over, inView: o.inView !== false && pn.inView }); } }
        if (s.phase === "over") break;
        // ---- the learner's turn to speak: aloud (the first ones), then by a key or a tap
        if (s.choice && ++askT > 12) {
          askT = 0;
          const u = await ui();
          if (!u.choice) { await step(2); continue; }
          const pick = s.choice === "board" ? (wrongBoard ? "b_sup" : level === "beginner" ? "b_long" : "b_short")
            : s.choice === "turn" ? (prev === "prev_mine" ? "a_go" : "a_yours")
            : s.choice === "why" ? "a_" + s.reason
            : s.choice === "again" ? (s.score.waves > s.score.falls ? "a_enough" : "a_again")
            : s.options[0];
          if (s.choice === "board") wrongBoard = false;
          const i = s.options.indexOf(pick), es = u.choice[i].es;
          if (label === "short-phone" && s.options.includes("a_and_now") && !shown.has("turn:arrive")) {
            shown.add("turn:arrive");
            const gap = await page.locator(".surf-choices").evaluate((el) => {
              const { player, rig } = window.__ew.game;
              const head = player.headPosition(player.root.position.clone());
              head.y -= player.height * 0.15;
              return el.getBoundingClientRect().top - (1 - head.project(rig.cam).y) * innerHeight / 2;
            });
            check(`${label}: the answers to “Ya estamos…” sit below the surfer's head`, gap > 0, gap);
            await shot("turn-arrive", "css");
          }
          if (!shown.has("turn:" + s.choice)) {
            shown.add("turn:" + s.choice);
            await real(350);
            if (phone) {
              await checkAnswersFit(label, s.choice);
              if (label === "short-phone" && s.choice === "board") {
                for (const [w, h] of [[844, 390], [664, 390], [1280, 800]]) {
                  await page.setViewportSize({ width: w, height: h });
                  await checkAnswersFit(`${w}×${h} touch`, s.choice);
                }
                await page.setViewportSize({ width, height });
              }
            }
            await shot("turn-" + s.choice);
          }
          const aloud = how === "good" ? spoken < 5 || s.choice === "wave" || s.choice === "now" : s.choice === "why" || s.choice === "ok";
          if (aloud) {
            let recogniser = await waitForMic();
            if (!checkedHandoff) {
              checkedHandoff = true;
              check(`${label}: the instructor finishes before the microphone starts`, (await ui()).mic === "listening" &&
                await page.evaluate(() => window.__ew.voice() === "idle"), await ui());

              // A panel pauses the microphone. Close it on the next frame while native abort is still settling.
              await page.evaluate(() => {
                const st = window.__ew.store.getState();
                st.setHud({ panel: "settings" }); window.__step(1);
                st.setHud({ panel: null }); window.__step(1);
              });
              check(`${label}: the panel releases the original microphone`, (await speechEvents()).some((e) => e.id === recogniser && e.event === "abort"));
              const old = recogniser;
              recogniser = await waitForMic();
              const events = await speechEvents();
              const ended = events.findIndex((e) => e.id === old && e.event === "end");
              const started = events.findIndex((e) => e.id === recogniser && e.event === "start");
              check(`${label}: the next recogniser waits for the old onend`, ended >= 0 && started > ended && !events.some((e) => e.event === "overlap"), events);

              const deadline = Date.now() + 3100;
              while (Date.now() < deadline) {
                await frameTick();
                assert.equal(await listening(), recogniser, `${label}: the same mic stays open during running frames`);
              }
              check(`${label}: the mic stayed open for 3+ seconds of running frames`, (await ui()).mic === "listening");
            }
            if (spoken === 0) {
              assert(await page.evaluate(() => window.__speak("buenos días")));
              for (let k = 0; k < 90 && (await ui()).mic !== "unclear"; k++) await frameTick();
              const un = await ui(), still = await L();
              check(`${label}: something else said: it is shown, the turn stays the learner's`, un.mic === "unclear" && /buenos/.test(un.heard) && still.choice === s.choice, un);
              recogniser = await waitForMic();
            }
            assert(await page.evaluate((t) => window.__speak(t), es.toLowerCase().replace(/[¡!¿?.,]/g, "")));
            for (let k = 0; k < 90 && (await ui()).said !== pick; k++) await frameTick();
            check(`${label}: a spoken ${pick} is accepted while frames run`, (await ui()).said === pick, await ui());
            const events = await speechEvents();
            check(`${label}: interim and final results arrived before natural onend`, ["interim", "final", "end"].every((name) => events.some((e) => e.id === recogniser && e.event === name)) &&
              !events.some((e) => e.id === recogniser && ["abort", "stop"].includes(e.event)), events.slice(-12));
            spoken++;
          } else if (phone) { await page.locator(".surf-choice").nth(i).tap(); tapped++; }
          else { await page.keyboard.press(String(i + 1)); keyed++; }
          mine.push(pick);
          await step(2);
          if (s.choice === "board") {
            const badge = page.locator(".surf-card .kit-feedback");
            check(`${label}: the evaluated board choice shows one 16 px badge`,
              (await badge.getAttribute("data-feedback", { timeout: 1000 })) === (pick === "b_sup" ? "retry" : "right")
                && await badge.locator('svg[width="16"]').count() === 1);
          }
          if (!shown.has("said") && (await ui()).said) { shown.add("said"); const sd = await page.locator(".surf-said").innerText().catch(() => ""); check(`${label}: what the learner answered is shown as said`, sd.includes(es.replace(/^[¡¿]/, "").slice(0, 4)), sd); await shot("said"); }
          if (pick === "a_again" || pick === "a_coming" || pick === "a_vamos") { await step(30); await fade(); }
          continue;
        } else if (!s.choice) askT = 0;
        // ---- the learner's turn to act: the move is named under her line, with its key
        const t = s.todo;
        if (t) {
          if (t.cue !== lastCue) { lastCue = t.cue; moveT = 0; }
          moveT++;
          const m = await moveNow();
          if (m && moveT > 2) {
            const layout = s.phase === "ride" ? "compact" : "full";
            if (label === "computer" && !wrappedLayouts.has(layout)) {
              const wrapped = await wrappedReplay();
              if (wrapped.rows >= 2) {
                wrappedLayouts.set(layout, wrapped);
                await checkpoint(`replay-target-${layout}`);
              }
            }
            replayLayouts.add(layout);
            const cue = s.saying ?? t.cue;
            if (m.replayFailure && !replayFailures.has(cue)) {
              const failure = { cue, layout, ...m.replayFailure };
              replayFailures.set(cue, failure);
              console.error(`${label} cue replay bounds`, JSON.stringify(failure));
            }
            const o = moves.get(t.do) ?? { n: 0, ok: true, gapMax: 0, clearMin: Infinity, inView: true, over: false };
            const [name, keys] = MOVES[t.do];
            const right = name.test(m.text) && keys.join("") === m.keys.join("");
            if (phone) {
              assert.deepEqual(m.asked, keys, `${label}: highlighted arrows for ${t.do}`);
              assert.equal(m.still, t.do === "steady");
              assert(!m.button && m.boardClear >= (s.phase === "ride" ? 12 : 6) && m.padGap >= (s.phase === "ride" ? 12 : 0), `${label}: board clears the move label by at least 6 px and stays above the pad for ${t.do} (${m.boardClear}px, ${m.padGap}px)`);
            }
            moves.set(t.do, { n: o.n + 1, ok: o.ok && right, text: m.text, keys: m.keys, button: m.button, font: m.font, h: m.h, w: m.w, gapMax: Math.max(o.gapMax, m.gap), clearMin: Math.min(o.clearMin, m.clear), inView: o.inView && m.inView, over: o.over || m.over, dots: m.dots, time: m.time });
            if (!shown.has("move:" + t.do)) { shown.add("move:" + t.do); await real(300); await shot("move-" + t.do); }
          }
          if (t.do === "paddle") {
            if (++strokeT >= 4) {
              strokeT = 0;
              await press("up");
              if (m && t.left === 1 && !shown.has("last-stroke")) {
                shown.add("last-stroke");
                await step(1);
                check(`${label}: the last stroke finishes the row`, await page.locator(".surf-finished .done").count() === m.dots);
              }
              if (m && m.done === 0 && !shown.has("first-stroke")) {
                shown.add("first-stroke");
                await step(1);
                check(`${label}: the first up press fills one stroke dot`, (await moveNow())?.done === 1);
                if (!phone) check(`${label}: the pressed key lights up`, await page.locator(".surf-move .surf-key.lit").innerText() === "↑");
                if (phone) {
                  await page.emulateMedia({ reducedMotion: "reduce" });
                  const still = await page.locator(".surf-pad .ask span").evaluate((el) => getComputedStyle(el).animationName === "none" && getComputedStyle(el).boxShadow !== "none");
                  check(`${label}: reduced motion leaves a steady glow`, still);
                  await page.emulateMedia({ reducedMotion: "no-preference" });
                }
              }
            }
          } else if (moveT > 6) {
            if (s.phase === "ride" && s.opening && how === "good" && !wrongLean) {
              wrongLean = true;
              const wrongAt = (await L()).wall;
              await hold(s.opening.side < 0 ? "right" : "left", 13);
              const skid = await L();
              check(`${label}: a wrong lean leaves the same opening available`, skid.opening?.side === s.opening.side
                && Math.abs(skid.opening.center - s.opening.center) < 0.16
                && skid.score.followed === 0 && skid.marks[0] === "pending", skid);
              await checkpoint("wrong-lean");
              await shot("skid", "css");
              if (realAudio && await hearDirection(s.opening.side < 0 ? "left_short" : "right_short", wrongAt)) await page.waitForTimeout(400);
              await step(8);
            } else if (s.phase === "ride" && s.opening && how === "fall" && fallSkids < 2) {
              fallSkids++;
              await hold(s.opening.side < 0 ? "right" : "left", 1);
              if (fallSkids === 1) {
                const retry = await steerHelp();
                check(`${label}: a steering mistake shows the move and arrow immediately`,
                  retry.chip === 1 && (!phone || retry.arrows === 1) && (await ui()).todo?.retry === true, retry);
              } else {
                const fell = await L(), frame = await rideFrame(false);
                check(`${label}: the advanced fall begins on the same shoulder`, fell.pose === "swim"
                  && fell.reason === "side" && frame.side > 3 && frame.inView, { fell, frame });
                const spill = [];
                for (let sample = await L(); sample.fallT <= 0.35 + 1e-6; sample = await L()) {
                  spill.push({ t: sample.fallT, ...await boardFrame() });
                  await checkpoint(`spill-${Math.round(sample.fallT * 1000)}ms`);
                  const remaining = Math.round((0.35 - sample.fallT) * 60);
                  if (remaining <= 0) break;
                  await step(Math.min(4, remaining));
                }
                check(`${label}: board and rider stay in frame for the first 350 ms of the spill`,
                  spill.length >= 5 && spill.at(-1).t >= 0.35 - 1e-6 && spill.every((f) => f.spillVisible), spill);
              }
            } else if (s.phase === "ride" && t.do !== "steady") {
              const marks = s.marks.join();
              const recovery = how === "good" && wrongLean && s.opening && s.marks[0] === "pending";
              await hold(DIR[t.do], t.do === "jump" ? 1 : 44, recovery ? async (frames) => {
                await checkpoint(`recovery-${frames}f`);
              } : undefined);
              const carved = await L();
              if (s.opening && carved.marks.join() !== marks) {
                const mark = carved.marks.findIndex((value, index) => value !== s.marks[index]);
                if (carved.marks[mark] === "recovered") {
                  const frame = await boardFrame();
                  check(`${label}: the recovered tick changes in the opening with the wake still visible`,
                    carved.boost > 0 && carved.cleared?.side === s.opening.side && frame.wake > 0.5 && frame.anchored
                    && (carved.x - carved.cleared.center) * s.opening.side >= 0, { carved, frame });
                  await checkpoint("recovered-tick");
                  if (realAudio && evidence && !recordedRecovery) {
                    recordedRecovery = true;
                    await page.waitForTimeout(540);
                    const audio = await saveSurfRecoveryAudio(page, evidence, `${process.env.B22_TAG || "pc-surf"}-${label}`);
                    if (audio.bytes <= 512 || audio.peak < 0.005) audioChecks.push(`silent recovery: ${JSON.stringify(audio)}`);
                  }
                }
                if (how === "good" && carved.marks.every((m) => m !== "pending")) {
                  finalTick = true;
                  await checkpoint("final-tick");
                }
                await shot(`carve-${level}-${mark + 1}-${carved.marks[mark]}`, "css");
              }
            } else if (t.do !== "steady" && !(t.do === "up" && early)) await press(DIR[t.do]);
            moveT = 0;
          }
        } else lastCue = "";
        // (a learner who can't wait for her "¡Ahora!")
        if (s.phase === "catch" && early && !s.upOpen && s.choice === "now" && ++upT > 6) { early = false; upT = 0; await press("up"); }
        await step(how === "good" && s.landing > 0.45 && !stepOff ? 1 : 4);
      }
      if (how === "good") assert(finalTick && repeated && stepOff && settled, `${label}: missing the last turn or landing evidence`);
      return { said, mine, frames, spoken, keyed, tapped, waterPack, demo, learnerFrame, coachFrame };
    };
    // ---- she waits for the learner: a long silence at her first line, and nothing has gone on
    for (let i = 0; i < 400 && !(await L())?.choice; i++) await step(4);
    const first = await L();
    await step(60 * 20);
    const later = await L();
    check(`${label}: she waits: twenty seconds of silence, and it is still the learner's turn to answer her first line`, first?.choice === "ack" && later?.choice === "ack" && later.phase === "intro" && later.heard.length === first.heard.length, { first: first?.heard, later: later?.heard });
    const panel = await page.evaluate(() => ({ turn: !!document.querySelector(".surf-turn"), mic: !!document.querySelector(".surf-turn .surf-mic"), options: [...document.querySelectorAll(".surf-choice .surf-choice-text")].map((e) => [...e.querySelectorAll(".en")].map((w) => w.innerText).join(" ")), helps: [...document.querySelectorAll(".surf-choice")].map((b) => [...b.querySelectorAll(".lt")].map((w) => w.innerText).join(" ")) }));
    check(`${label}: the learner's lines are on show with their words' meaning, under the microphone`, panel.turn && panel.mic && panel.options.length === 2 && /Perfecto/.test(panel.options[0]) && panel.helps.every((h) => h.length > 1), panel);
    let run = await play("good", "beginner");
    s = await L();
    check(`${label}: the lesson ran to its end: a wave ridden to the beach, including a recovered opening`, s?.phase === "over" && s.score.waves === 1 && s.score.falls === 0 && s.score.followed === 3 && s.score.asked === 4 && s.marks.join() === "recovered,first,first,first", s?.score);
    check(`${label}: no backpack paddling, sitting and riding, nor at the score card (the lesson's surf clothes)`, ["prone", "sit", "stand"].every((pose) => run.waterPack[pose]) && s.backpack === false, run.waterPack);
    const d = run.demo;
    check(`${label}: Nayeli rides towards the beach before the first learner wave, while the lesson waits`, d.waits && d.stance > 0.9 && d.z1 - d.z0 > 6 && d.end - d.start > 0 && d.end - d.start < 8000, d);
    const { learnerFrame, coachFrame } = run;
    check(`${label}: both riders fit in the low side view on a tall, single-pass wave`,
      [learnerFrame, coachFrame].every((f) => f?.inView && f.side > 3 && f.height < 2.6 && f.pitch > 0.3 && f.waveHeight >= 1.2 && f.singlePass), { learnerFrame, coachFrame });
    if (phone) {
      const [x, y] = coachFrame.center;
      check(`${label}: Nayeli's board is centered above the touch controls`, Math.abs(x) < 0.3 && y > -0.32 && y < 0.2, coachFrame);
    }
    check(`${label}: the learner's left still projects screen-left in the riding camera`, learnerFrame?.left < -3, learnerFrame);
    const beginnerSounds = await sounds();
    const hands = beginnerSounds.filter((e) => e.method === "surfStroke").map((e) => e.hand);
    check(`${label}: paddling alternates hands and the audio gets the rush, break and stand cues`, hands.length >= 8 && hands.every((hand, i) => hand === (i % 2 ? 1 : -1)) && ["surfWaveRush", "surfWaveBreak", "surfStand"].every((method) => beginnerSounds.some((e) => e.method === method)), beginnerSounds);
    if (shots) check(`${label}: captured the learner standing, Nayeli riding and paddling`, ["standing-wave", "coach-ride", "paddling"].every((name) => shown.has(name)));
    check(`${label}: the wrong board got a word, the wave its call`, ["board_no", "now_up", "lean_left", "shore"].every((c) => s.heard.includes(c)), s.heard.length);
    // ---- a conversation: the learner spoke at every step of it, aloud and by ${phone ? "taps" : "keys"}
    check(`${label}: the learner answered her all the way: on the sand, about the wave, about the moment, in the shallows, at the end`, ["a_perfect", "a_ready", "a_coming", "a_and_now", "a_this", "a_now", "a_allgood", "a_thanks", "a_enough"].every((c) => run.mine.includes(c)) && run.mine.length >= 13, run.mine);
    check(`${label}: answers said aloud were heard (${run.spoken}), and ${phone ? "taps" : "keys"} answered too (${phone ? run.tapped : run.keyed})`, run.spoken >= 5 && (phone ? run.tapped : run.keyed) >= 3, { spoken: run.spoken, keyed: run.keyed, tapped: run.tapped });
    check(`${label}: “¿Ahora?” got “¡Todavía no!” before “¡Ahora!”`, run.said.indexOf("not_yet") > run.said.indexOf("coming") && run.said.indexOf("now_up") > run.said.indexOf("not_yet"), run.said.slice(run.said.indexOf("coming")));
    // ---- every move she asked for was named under her line, large, with its key
    const mv = Object.fromEntries(moves);
    check(`${label}: paddling, the duck, the turn and the stand-up were each named under her line`, ["paddle", "duck", "turn", "up"].every((d) => mv[d]?.n > 0 && mv[d].ok), Object.fromEntries(Object.entries(mv).map(([k, v]) => [k, v.text + " " + v.keys.join("")])));
    check(`${label}: and at least two of the ride's commands`, Object.keys(mv).filter((d) => ["left", "right", "down", "fwd", "steady"].includes(d) && mv[d].ok).length >= 2, Object.keys(mv));
    const checkedReplay = () => check(`${label}: the 44 px replay button clears the gloss and move controls in both cards`,
      replayLayouts.has("compact") && replayLayouts.has("full") && replayFailures.size === 0,
      { layouts: [...replayLayouts], failures: [...replayFailures.values()] });
    if (label === "computer") check(`${label}: the button remains hittable beside wrapped glosses in both cue sizes`,
      ["compact", "full"].every((layout) => wrappedLayouts.get(layout)?.fits), Object.fromEntries(wrappedLayouts));
    check(`${label}: the move is large, right under her line, whole in the picture`, Object.entries(mv).every(([move, v]) => {
      const compact = ["left", "right", "down", "fwd", "jump", "steady"].includes(move);
      return v.font >= (compact ? 16 : phone ? 19 : 22) && v.gapMax <= 14 && v.gapMax >= 0 && v.inView && v.h >= (compact ? 38 : 40);
    }), Object.fromEntries(Object.entries(mv).map(([k, v]) => [k, `${v.font}px gap ${v.gapMax} h ${v.h}`])));
    const replayTarget = await page.locator(".surf-again").count();
    check(`${label}: replay disappears with the cue on the result`, replayTarget === 0);
    check(`${label}: the move never covers the learner on their board`, Object.values(mv).every((v) => !v.over && v.clearMin > 12), Object.fromEntries(Object.entries(mv).map(([k, v]) => [k, v.clearMin])));
    check(`${label}: paddling shows its strokes, the stand-up its time`, mv.paddle.dots >= 4 && mv.up.time, { dots: mv.paddle.dots, time: mv.up.time });
    if (phone) check(`${label}: on a phone the move labels the arrow to tap`, ["paddle", "duck", "turn", "up"].every((d) => !mv[d].button) && /bakstelėk|tap/.test(mv.up.text), mv.up.text);
    else check(`${label}: with keys it says which: “${mv.up.text}”`, /spausk|press/.test(mv.up.text) && mv.up.keys.includes("↑") && mv.paddle.keys.includes("↑"), mv.up);
    await step(20);
    const scoreCard = page.locator(".surf .mode-score-card");
    const checkResult = async (score, waves, seconds) => {
      const values = await scoreCard.locator("dd").allTextContents();
      assert.deepEqual(values, [String(score.waves), String(score.seconds), `${score.followed}/${score.asked}`]);
      const lt = await scoreCard.evaluate((el) => el.closest("[lang]").lang === "lt");
      assert.equal(await scoreCard.locator(".surf-best").innerText(), lt
        ? `Iš viso: bangų – ${waves}, sekundžių ant bangos – ${seconds}`
        : `All time: ${waves} ${waves === 1 ? "wave" : "waves"}, ${seconds} ${seconds === 1 ? "second" : "seconds"} riding`);
      assert.equal(await scoreCard.getByText(lt ? "Frazės, kurias girdėjai, jau tavo kortelėse."
        : "The phrases you heard are in your cards now.", { exact: true }).count(), 1);
      assert.equal(await scoreCard.locator(".mode-score-actions button, .game-exit").count(), 3);
      if (storage === "puerto-colibri") await checkSurfPhraseResult(page, scoreCard, phone, score.waves === waves, shots);
    };
    const beginnerScore = s.score;
    await checkResult(beginnerScore, beginnerScore.waves, beginnerScore.seconds);
    await checkpoint("beginner-phrase-review");
    if (label === "short-phone") {
      const layout = await scoreCard.evaluate((el) => {
        const { left, right, top, bottom } = el.getBoundingClientRect();
        return { inView: left >= 0 && right <= innerWidth && top >= 0 && bottom <= innerHeight, overflow: el.scrollHeight - el.clientHeight };
      });
      await scoreCard.locator(".surf-level.adv").scrollIntoViewIfNeeded();
      check(`${label}: the score card fits on screen and scrolls to its replay levels`, layout.inView
        && await scoreCard.locator(".surf-level.adv").isVisible(), layout);
    }
    await shot("result");
    if (hasPics) {
      const of = await page.evaluate(() => window.__ew.game.surf.content.pictures.of);
      const rows = [...seenPics.entries()];
      await new Promise((r) => setTimeout(r, 300));
      if (label === "short-phone") check(`${label}: “¡Esta sí!” fits on one line beside the picture`, seenPics.get("this_one")?.wordRows === 1);
      check(`${label}: her commands came with their pictures, each the right one`, rows.length >= 8 && rows.every(([cue, v]) => (of[cue] ? v.name === of[cue] : ["good1", "good2", "good3", "r_exact", "not_yet", "ride_q", "easy"].includes(cue))), rows.map(([cue, v]) => `${cue}:${v.name}`).join(" "));
      // (the cards' pictures were fetched ahead as the lesson began)
      const ready = await page.evaluate(() => window.__ew.game.surf.loaded.every((i) => i.complete && i.naturalWidth > 0) && window.__ew.game.surf.loaded.length);
      check(`${label}: all the lesson's pictures are loaded ahead`, ready >= 17, ready);
      const afloat = rows.filter(([, v]) => ["out", "wait", "catch", "ride"].includes(v.phase));
      check(`${label}: the picture's card is whole in the picture, and never over the learner or their board`, afloat.length >= 5 && afloat.every(([, v]) => v.inView && !v.over && v.clear > 40), afloat.map(([cue, v]) => `${cue}:${v.clear}`).join(" "));
      check(`${label}: the picture is big enough to read the move`, rows.every(([, v]) => v.w >= (label === "short-phone" ? 104 : phone ? 250 : 220) && v.h >= (label === "short-phone" ? 78 : 110)), rows[0]?.[1]);
      check(`${label}: praise keeps the command's picture; a line with none shows her words alone`, !of.good1 && !of.again_q && await page.evaluate(() => { const l = window.__ew.game.surf.logic; return l.heard.includes("again_q"); }));
    }
    // ---- another lesson from the card, further out: wipe out on the green wave, answer her, then ride the next
    const started = await tapAdvancedReplay(page, scoreCard.locator(".surf-level.adv"), phone, label, storage);
    s = await L();
    check(`${label}: the replay opens an advanced lesson with the beginner result saved once`,
      started.progress?.lessons === 1 && started.saved?.lessons === 1
      && ["waves", "seconds", "followed", "asked"].every((key) => started.saved[key] === beginnerScore[key])
      && s?.level === "advanced" && s.phase === "intro", started);
    await checkpoint("replay-new-lesson");
    run = await play("fall", "advanced");
    s = await L();
    check(`${label}: a fall was a question, and the next wave was ridden`, s?.phase === "over" && s.score.falls === 1 && s.score.waves === 2 && ["wipeout", "you_ok", "what_happened", "r_exact", "tip_side", "another", "q_go"].every((c) => s.heard.includes(c)), { score: s?.score, heard: s?.heard.length });
    const wipeouts = (await sounds()).filter((e) => e.method === "surfWipeout");
    check(`${label}: the pack stays off through the wipeout and the splash and wash are cued`, run.waterPack.swim === true && wipeouts.some((e) => e.phase === "fall"), wipeouts);
    check(`${label}: the learner said they were fine, what went wrong, and that they understood`, ["a_fine", "a_side", "a_understood", "a_again"].every((c) => run.mine.includes(c)), run.mine);
    await step(20);
    await checkResult(s.score, beginnerScore.waves + s.score.waves, beginnerScore.seconds + s.score.seconds);
    await scoreCard.locator(".game-exit").click();
    await fade();
    const after = await page.evaluate(() => {
      const g = window.__ew.game, p = g.player.root.position, st = window.__ew.store.getState();
      return { x: +p.x.toFixed(1), z: +p.z.toFixed(1), y: +p.y.toFixed(2), on: g.surf.active, mode: g.rig.mode, ride: st.hud.ride, surf: st.progress.surf, npc: g.npcs.find((n) => n.id === g.surf.content.npc)?.ch.root.visible, backpack: g.player.backpackVisible, outfit: g.outfit ?? null, order: g.player.root.rotation.order, cards: (localStorage.getItem(Object.keys(localStorage).find((k) => /cards/.test(k)) ?? "") ?? "").length, mine: /¿Ahora\?/.test(localStorage.getItem(Object.keys(localStorage).find((k) => /cards/.test(k)) ?? "") ?? "") };
    });
    check(`${label}: back on the sand by the boards, walking again, the instructor at her counter`, !after.on && after.mode === "follow" && after.ride === null && after.npc === true && after.order === "XYZ" && Math.hypot(after.x - start.x, after.z - start.z) < 0.5, after);
    check(`${label}: leaving the lesson: own clothes and the backpack again`, after.backpack === true && after.outfit === null, { backpack: after.backpack, outfit: after.outfit });
    check(`${label}: the waves, the seconds and what was heard are kept, and the phrases are cards (the learner's own too)`, after.surf?.waves === beginnerScore.waves + s.score.waves && after.surf.lessons === 2 && after.surf.seconds === beginnerScore.seconds + s.score.seconds && after.surf.seconds >= 4 && after.surf.heard.now_up >= 2 && after.cards > 500 && after.mine, { ...after.surf, heard: Object.keys(after.surf?.heard ?? {}).length, cards: after.cards, mine: after.mine });
    await step(30);
    check(`${label}: the town's buttons are back`, await page.locator(".toolbar").count() === 1);

    if (phone) check(`${label}: leaving restores the town joystick and removes the pad`, await page.locator(".joy").isVisible() && await page.locator(".surf-pad").count() === 0);

    // The conversation's event remembers a level. Its end card still needs the learner's explicit start.
    const sitId = await page.evaluate(() => window.__ew.game.surf.situation);
    if (sitId) {
      await page.evaluate((id) => window.__ew.game.startScenario(id), sitId);
      for (let i = 0; i < 100 && !(await page.locator(".scene-start").count()); i++) await frameTick();
      await page.locator(".scene-start").click();
      await page.waitForFunction(() => window.__ew.store.getState().conv.transcript.length > 0, null, { polling: 50 });
      await page.evaluate(() => {
        const { game, store, audio } = window.__ew;
        game.onSessionEvent("surf", { level: "advanced" });
        audio.stop();
        store.getState().setConv({ phase: "ended" });
      });
      await step(2);
      await page.locator(".surf-cta").click();
      await fade();
      s = await L();
      check(`${label}: the end-card button starts the level the conversation recorded`, s?.level === "advanced", s);
      await step(60);
      if (hasPics) {
        // her first line there has no picture; the board question has one: with glosses, and with the Spanish alone
        for (let i = 0; i < 900; i++) { const q = await L(); if (q?.choice === "board") break; if (q?.choice) { if (phone) await page.locator(".surf-choice").first().tap(); else await page.keyboard.press("1"); } await step(6); }
        await new Promise((r) => setTimeout(r, 350));
        const withHelp = await page.evaluate(() => ({ pic: !!document.querySelector(".surf-card.has-pic .surf-pic img.new"), gloss: !!document.querySelector(".surf-card .u .lt") }));
        check(`${label}: a new line comes with its picture and its glosses`, withHelp.pic && withHelp.gloss, withHelp);
        // heard often: the words keep their translation and the picture (22 Nov 2026: the help no longer fades;
        // the game's translation setting decides it, tests/browser/surf-glosses.mjs)
        const stage = async (support) => { await page.evaluate((n) => window.__ew.surf?.setState?.({ support: n }), support); await step(2); return page.evaluate(() => ({ pic: !!document.querySelector(".surf-pic"), gloss: !!document.querySelector(".surf-card .u .lt"), listen: !!document.querySelector(".surf-listen") })); };
        if (await page.evaluate(() => !!window.__ew.surf)) {
          const one = await stage(1), two = await stage(2);
          check(`${label}: a line heard often keeps its translation and its picture`, one.pic && one.gloss && two.pic && two.gloss && !two.listen, { one, two });
          await stage(0);
        }
        await page.emulateMedia({ reducedMotion: "reduce" });
        const still = await page.evaluate(() => [getComputedStyle(document.querySelector(".surf-pic")).animationName, getComputedStyle(document.querySelector(".surf-pic img.new")).animationName]);
        check(`${label}: with reduced motion the picture does not slide`, still.every((n) => n === "none"), still);
        await page.emulateMedia({ reducedMotion: "no-preference" });
      }
      for (let i = 0; i < 150; i++) {
        s = await L();
        if (s?.phase === "out") break;
        if (s?.choice) await page.evaluate((cue) => window.__ew.game.surfChoose(cue), s.choice === "board" ? "b_short" : s.options[0]);
        await step(12);
      }
      check(`${label}: the learner can leave while still on the water`, s?.phase === "out" && s.backpack === false);
      if (phone) await page.locator(".surf-top .game-exit").tap(); else await page.keyboard.press("Escape");
      await fade();
      check(`${label}: out of it at once, on foot`, !(await L()) && (await hud()).ride === null);
      check(`${label}: leaving from the water: own clothes and the backpack again`, await page.evaluate(() => window.__ew.game.player.backpackVisible === true && window.__ew.game.outfit === null));
    }
    check(`${label}: no errors on the page`, errors.length === 0, errors.slice(0, 3));
    checkedReplay();
    if (realAudio) check(`${label}: both recovery directions played audibly`, audioChecks.length === 0, audioChecks);
};

const browser = await chromium.launch({ channel: process.env.WORLD_BROWSER_CHANNEL || "chromium", headless: true, ...(audioEnabled ? { ignoreDefaultArgs: ["--mute-audio"] } : {}), args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const failures = [];
try {
  // SURF_RUNS=short-phone runs only the named runs (all by default).
  for (const [label, width, height] of [["phone", 390, 844], ["computer", 1280, 800], ["short-phone", 390, 664]]) {
    if (process.env.SURF_RUNS && !process.env.SURF_RUNS.split(",").includes(label)) continue;
    const ctx = await browser.newContext({
      viewport: { width, height }, ...(label !== "computer" ? { deviceScaleFactor: 2, isMobile: true, hasTouch: true } : {}),
    });
    try {
      await runViewport(ctx, label, width, height);
    } catch (error) {
      console.error(`${label} surf run failed`, error);
      failures.push(error);
    } finally {
      await ctx.close();
    }
  }
  if (failures.length) throw new AggregateError(failures, "surf viewport checks failed");
  console.log("surf: all checks passed");
} finally {
  await browser.close();
}
