// The rest of the sea in the game itself, played by a script and stepped picture by picture (pictures, rows, films):
//   GAME=http://localhost:5315/ LOOK=cinematic node tools/real/sea-game.mjs OUT_DIR steps.json
// steps.json: a list of { "go": [x, z, heading] }, { "keys": "w,shift", "t": seconds }, { "board": "muelle" }, { "leave": 1 }, { "dive": 1 },
// { "js": "code with g = the game" }; any of them with "shot": "name" (a picture after it) or "row": 8, "every": 0.15, "cols": 4 (pictures while its
// time passes). UI=1: with the game's own panels. SIZE, PHONE, WHO as in surf-game.mjs; the server: VITE_EDITION=es VITE_WORLD_STYLES=1 npx vite --port 5315
import fs from "node:fs";
import { open } from "./browser.mjs";
const dir = process.argv[2] ?? "out", list = JSON.parse(fs.readFileSync(process.argv[3], "utf8")), E = process.env, [w, h] = (E.SIZE ?? (E.PHONE ? "390x844" : "960x540")).split("x").map(Number), url = new URL(E.GAME ?? "http://localhost:5315/"), HZ = +(E.HZ ?? 30), start = E.AT?.split(",").map(Number) ?? [-20, -66, Math.PI];
if (E.LOOK !== "plain") url.searchParams.set("style", "cinematic"); url.searchParams.set("gruta", "all"); if (E.RUN) url.searchParams.set("run", E.RUN); fs.mkdirSync(dir, { recursive: true });
const saved = { version: 1, profile: { name: "Test", gender: E.WHO === "woman" ? "f" : "m", lookId: "m1", look: { ...(E.WHO === "woman" ? { female: true } : {}), skin: "#f2d3bd", hair: { style: "short", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" } }, settings: { v: 6, play: "town", quality: E.QUALITY ?? "high", volume: 0, cameraFollow: true, scenes: false, phoneCalls: false }, sits: {}, phrases: {}, seenIntro: {}, started: 1, place: { zone: "town", x: start[0], z: start[1], rot: start[2] }, coach: { done: true, run: true, view: true } };
const { page, close } = await open("about:blank", { width: w, height: h, dpr: +(E.DPR ?? 1), mobile: !!E.PHONE, ready: null });
await page.addInitScript((s) => { try { sessionStorage.setItem("ew-play-now", "1"); if (!localStorage.getItem("puerto-colibri-progress-v1")) localStorage.setItem("puerto-colibri-progress-v1", JSON.stringify(s)); } catch { /* about:blank */ } window.SpeechRecognition = window.webkitSpeechRecognition = undefined; Object.defineProperty(window, "speechSynthesis", { configurable: true, value: undefined }); }, saved);
await page.goto(url.href, { waitUntil: "commit" }); const t0 = Date.now(), sec = () => ((Date.now() - t0) / 1000) | 0;
await page.waitForFunction(() => window.__ew?.store.getState().screen === "play", null, { timeout: 600000 }); if (E.LOOK !== "plain") { await page.waitForFunction(() => window.__ew.game.cinematic && !window.__ew.game.lookWaits, null, { timeout: 600000 }); await page.waitForTimeout(+(E.WAIT ?? 4000)); } console.log("ready", sec(), "s");
await page.evaluate((HZ) => { const { game: g, store } = window.__ew; g.renderer.setAnimationLoop(null); let now = performance.now(); performance.now = () => now; g.clock.getDelta = () => 1 / HZ; store.getState().setHud({ panel: null, coach: null, zoneBanner: null }); window.STEP = (n) => { for (let i = 0; i < n; i++) { now += 1000 / HZ; g.loop(); } }; window.QUICK = (n) => { const R = g.renderer, r = R.render; R.render = (sc, c) => { const t = R.getRenderTarget(); if (t && !(t.samples > 0)) r.call(R, sc, c); }; try { window.STEP(n); } finally { R.render = r; } }; window.STEP(2); }, HZ);
const pic = async (name) => { const f = `${dir}/${name}.jpg`; if (E.UI) { await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => { window.STEP(1); ok(); }))); await page.screenshot({ path: f, type: "jpeg", quality: 90, timeout: 240000 }); return; } const u = await page.evaluate(() => { const g = window.__ew.game; window.STEP(1); const e = g.cinematic?.eye?.(); void e; const I = g.renderer.info; I.autoReset = false; I.reset(); if (g.modes.active) window.STEP(1); else g.drawTown(); window.TRIS = I.render.triangles; I.autoReset = true; return g.renderer.domElement.toDataURL("image/jpeg", 0.92); }); fs.writeFileSync(f, Buffer.from(u.split(",")[1], "base64")); };
for (const [i, s] of list.entries()) {
  const st = await page.evaluate(async (s) => {
    const { game: g } = window.__ew, p = g.player.root.position; g.keys.clear();
    if (s.go) { p.set(s.go[0], 0, s.go[1]); g.heading = s.go[2] ?? g.heading; g.rig.yaw = g.heading; g.player.root.rotation.y = g.heading; g.hop.land?.(0); g.rig.snap(); window.QUICK(20); }
    if (s.board) { const r = g.rides.list.find((r) => r.id === s.board); p.set(r.m.x + 1.6, 0, r.m.z); window.QUICK(3); g.rides.board(r, s.jump !== 0); }
    if (s.leave) g.rides.leave?.(); if (s.dive) g.jump(); if (s.js) await (0, eval)(`(async (g) => { ${s.js} })`)(g);
    for (const k of (s.keys ?? "").split(",").filter(Boolean)) g.keys.add(k); if (s.yaw !== undefined) g.rig.yaw = s.yaw; window.S0 = s; return 0;
  }, s); void st;
  const n = Math.round((s.t ?? 0) * HZ);
  if (s.row) { const every = Math.max(1, Math.round((s.every ?? 0.15) * HZ)); for (let k = 0; k < s.row; k++) { await page.evaluate((n) => { for (const x of (window.S0.keys ?? "").split(",").filter(Boolean)) window.__ew.game.keys.add(x); window.QUICK(n - 1); }, every); await pic(`${s.name ?? "row" + i}-${String(k).padStart(2, "0")}`); } }
  else for (let k = 0; k < n; k += 15) await page.evaluate((n) => { for (const x of (window.S0.keys ?? "").split(",").filter(Boolean)) window.__ew.game.keys.add(x); window.QUICK(n); }, Math.min(15, n - k));
  if (s.shot) await pic(s.shot); console.log(sec(), "s", s.shot ?? s.name ?? "", await page.evaluate(() => { const g = window.__ew.game, p = g.player.root.position; return JSON.stringify({ x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), swim: g.swimming, wade: +g.wading.depth.toFixed(2), ride: g.rides.riding?.id ?? null, tris: window.TRIS, note: window.NOTE }); }));
}
await close(); process.exit(0);
