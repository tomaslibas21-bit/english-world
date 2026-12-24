// The surf lesson in the game itself, played by a script and stepped picture by picture (for pictures and films):
//   GAME=http://localhost:5311/ LOOK=cinematic LEVEL=beginner node tools/real/surf-game.mjs OUT_DIR
// LOOK: cinematic or plain. SHOTS="0,40,80": which pictures to keep (numbers of steps), or EVERY=30. SIZE=1280x720, PHONE=1.
// The game's server: VITE_EDITION=es VITE_WORLD_STYLES=1 npx vite --port 5311
import fs from "node:fs";
import { open } from "./browser.mjs";
const dir = process.argv[2] ?? "out", E = process.env, [w, h] = (E.SIZE ?? (E.PHONE ? "390x844" : "960x540")).split("x").map(Number), url = new URL(E.GAME ?? "http://localhost:5311/"), HZ = +(E.HZ ?? 30), steps = +(E.STEPS ?? 3000), every = +(E.EVERY ?? 45), from = +(E.FROM ?? 0), ui = E.UI !== "0";
if ((E.LOOK ?? "cinematic") === "cinematic") url.searchParams.set("style", "cinematic"); url.searchParams.set("gruta", "all"); fs.mkdirSync(dir, { recursive: true });
const saved = { version: 1, profile: { name: "Test", gender: E.WHO === "woman" ? "f" : "m", lookId: "m1", look: { ...(E.WHO === "woman" ? { female: true } : {}), skin: "#f2d3bd", hair: { style: "short", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" } }, settings: { v: 6, play: "town", quality: E.QUALITY ?? "high", volume: 0, cameraFollow: true, scenes: false, phoneCalls: false }, sits: {}, phrases: {}, seenIntro: {}, started: 1, place: { zone: "town", x: -44.6, z: -68, rot: Math.PI }, coach: { done: true, run: true, view: true } };
const { page, close } = await open("about:blank", { width: w, height: h, dpr: +(E.DPR ?? 1), mobile: !!E.PHONE, ready: null });
await page.addInitScript((s) => { try { sessionStorage.setItem("ew-play-now", "1"); if (!localStorage.getItem("puerto-colibri-progress-v1")) localStorage.setItem("puerto-colibri-progress-v1", JSON.stringify(s)); } catch { /* about:blank */ } window.SpeechRecognition = window.webkitSpeechRecognition = undefined; Object.defineProperty(window, "speechSynthesis", { configurable: true, value: undefined }); }, saved);
await page.goto(url.href, { waitUntil: "commit" }); const t0 = Date.now();
await page.waitForFunction(() => window.__ew?.store.getState().screen === "play", null, { timeout: 600000 }); console.log("game open", ((Date.now() - t0) / 1000) | 0, "s");
if (E.LOOK !== "plain") await page.waitForFunction(() => window.__ew.game.cinematic, null, { timeout: 600000 }), await page.waitForTimeout(+(E.WAIT ?? 15000)); console.log("look ready", ((Date.now() - t0) / 1000) | 0, "s");
// from here on time only passes when the script says so
await page.evaluate(({ HZ, level }) => { const { game: g, store } = window.__ew; g.renderer.setAnimationLoop(null); let now = performance.now(); performance.now = () => now; g.clock.getDelta = () => 1 / HZ; store.getState().setHud({ panel: null, coach: null, zoneBanner: null }); window.STEP = (n) => { for (let i = 0; i < n; i++) { now += 1000 / HZ; g.loop(); } }; window.QUICK = (n) => { /* (everything moves, only the sea's foam is really drawn) */ const R = g.renderer, r = R.render; R.render = (sc, c) => { if (sc.children?.[0]?.material?.uniforms?.tPrev) r.call(R, sc, c); }; try { window.STEP(n); } finally { R.render = r; } }; window.__level = level; }, { HZ, level: E.LEVEL ?? "beginner" });
await page.evaluate(() => { window.STEP(2); window.__ew.game.surfStart(window.__level); }); for (let i = 0; i < 80 && !(await page.evaluate(() => { window.QUICK(4); return !!window.__ew.game.surf?.active; })); i++) await page.waitForTimeout(150);
const seen = []; for (let i = 0; i < steps; i++) {
  const keep = i >= from && (i - from) % every === 0, st = await page.evaluate((keep) => {
    const { game: g, surf } = window.__ew, u = surf.getState(), p = g.surf, L = p.logic; if (!L) return null; window.__wait = (window.__wait ?? 0) + 1;
    // a calm learner: answers after a second, does what is asked
    if (u.choice && L.choice && window.__wait > 34) { const right = { board: L.level === "beginner" ? "b_long" : "b_short", again: "a_enough" }[L.choice.id]; p.choose(right ?? L.choice.options[0]); window.__wait = 0; }
    else if (L.todo) { const d = L.todo.do; if (d === "paddle") { if (window.__wait > 22) { p.stroke(); window.__wait = 0; } } else if (d === "up") { if (window.__wait > 14) { p.up(); window.__wait = 0; } } else if (d === "duck" || d === "turn") { if (window.__wait > 26) { p.act(d); window.__wait = 0; } } else if (window.__wait > 40) { const k = { left: "left", right: "right", down: "down", fwd: "up", jump: "up" }[d]; if (k) p.arrow(k, true); window.__held = k; } }
    if (window.__held && !L.todo) { p.arrow(window.__held, false); window.__held = null; window.__wait = 0; }
    keep ? window.STEP(1) : window.QUICK(1); return { phase: L.phase, pose: L.pose, todo: L.todo?.do, d: +L.d.toFixed(2), x: +L.x.toFixed(2), choice: L.choice?.id, waves: L.waves.map((w) => [+w.d.toFixed(1), w.h, w.white]) };
  }, keep); if (!st) break; if (keep) { const f = `${dir}/${String(i).padStart(5, "0")}-${st.phase}.jpg`; if (ui) await page.screenshot({ path: f, type: "jpeg", quality: 90, timeout: 240000 }); else fs.writeFileSync(f, Buffer.from((await page.evaluate(() => { window.__ew.game.drawTown(); return window.__ew.game.renderer.domElement.toDataURL("image/jpeg", 0.92); })).split(",")[1], "base64")); seen.push([i, st]); console.log(i, JSON.stringify(st)); } if (st.phase === "over") break;
}
await close(); process.exit(0);
