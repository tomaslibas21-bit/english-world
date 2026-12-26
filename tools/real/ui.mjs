// The interface over the picture, screen by screen, in the old clothes and the new ones:
//   GAME_PORT=5201 node tools/real/ui.mjs OUT_DIR 1440x900,1280x720,430x932,932x430,360x740 [screens] [--old] [--lt]
// Screens: walk, prompt, awake, calm, hint, the pages, then a talk from its scene to its end (see SCREENS). Phones' pictures are used
// for the town at every size, or the machine runs out of memory; the interface is the computer's or the phone's own.
import fs from "node:fs";
import { open } from "./browser.mjs";
const [out, sizes = "1280x720", names] = process.argv.slice(2).filter((a) => !a.startsWith("--")), has = (f) => process.argv.includes("--" + f), only = names ? names.split(",") : null; fs.mkdirSync(out, { recursive: true });
/** Presses the talk's button that begins with these words (by code: at a few pictures a second a real press takes its time). */
const hit = (p, re) => p.evaluate((re) => { const b = [...document.querySelectorAll(".convo button")].find((b) => new RegExp(re).test(b.textContent.trim())); b?.click(); return !!b; }, re);
const st = (f) => `(() => { const S = window.__ew.store, s = S.getState(); ${f} })()`, hud = (o) => st(`s.setHud(${o})`);
/** name: [what to do (code in the page, or a function of the page), seconds to wait] */
const innerH = (p) => p.viewportSize().height;
export const SCREENS = {
  walk: [[hud("{panel:null}"), 1.2]],
  prompt: [["__at(-46.6,-1.2,0.4)", 3]],
  // the interface while one walks (look.ts): buttons after a movement of the mouse, gone some seconds later, there again at a key; a hint, and the same hint folded
  awake: [[async (p) => { const b = await p.locator('.toolbar .icon-btn').first().boundingBox(); await p.mouse.move(b.x + 9, b.y + 9); await p.mouse.move(b.x + 20, b.y + 20); }, 0.6]] /* (the mouse stays on a button: a picture takes seconds here) */, calm: [[(p) => p.mouse.move(500, 400), 6]],
  hint: [[hud("{panel:null,coach:{step:'run',ok:false}}"), 1.5]], small: [[async () => {}, 10]], open: [[(p) => p.mouse.move(40, innerH(p) - 34), 1]], nohint: [[hud("{coach:null}"), 0.4]],
  thumb: [["document.documentElement.dataset.thumb = ''", 1.2], ["delete document.documentElement.dataset.thumb", 0]] /* (seen as while the thumb is on the stick) */,
  tasks: [[hud("{panel:'scenarios'}"), 1.6]], map: [[hud("{panel:'map'}"), 11]], diary: [[hud("{panel:'journal'}"), 1.6]], phone: [[hud("{panel:'phone'}"), 1.6]], settings: [[hud("{panel:'settings'}"), 1.6]],
  notebook: [[async (p) => { await p.evaluate(async () => { const m = await import("/src/state/cards.ts"), one = (en, lt, all) => ({ en, lt, sentence: { en: all, lt, units: [] }, situationId: "s72-cafe" }); m.useCards.getState().addMany([one("¿Me da un café de olla, por favor?", "Man duodate kavos iš puodo, prašau?", "¿Me da un café de olla, por favor?"), one("la cuenta", "sąskaita", "¿Me trae la cuenta?"), one("Quisiera un latte", "Norėčiau latės", "Quisiera un latte, por favor.")]); }); }, 0.5], [hud("{panel:'phrasebook'}"), 2]],
  passport: [[hud("{panel:'passport'}"), 6]],
  back: [[hud("{panel:null}"), 0.6]],
  // a talk from its scene to its end (the recordings aren't here: one goes on by reading)
  scene: [["__ew.game.startScenario('s72-cafe')", 1], [async (p) => { await p.locator(".convo .scene-start").first().waitFor({ timeout: 60000 }); }, 9]],
  said: [[(p) => hit(p, "^(Start|Pradėti)"), 5]],
  answer: [[async (p) => { for (let i = 0; i < 14 && !(await hit(p, "Keep going by reading|Tęsti skaitant")); i++) await p.waitForTimeout(1000); }, 5]],
  type: [[(p) => p.evaluate(() => document.querySelector(".convo .type-toggle")?.click()), 1.5]],
  ended: [["__ew.store.getState().setConv({ phase: 'ended', completed: true })", 2.5]],
};
const SAVE = JSON.stringify({ version: 1, profile: null, sits: {}, phrases: {}, objective: null, place: { zone: "town", x: -30, z: -3, rot: 1.6 }, seenIntro: {}, started: 1, coach: { done: true } });
for (const size of sizes.split(",")) {
  const [w, h] = size.split("x").map(Number), phone = Math.min(w, h) < 500, t0 = Date.now();
  const { page: p, close } = await open("about:blank", { width: w, height: h, mobile: phone, ready: null });
  await p.addInitScript((v) => { try { for (const k of ["puerto-colibri", "puerto-colibri-lt"]) if (!localStorage.getItem(k + "-progress-v1")) localStorage.setItem(k + "-progress-v1", v); } catch { /* (no store on an empty page) */ } }, SAVE);
await p.addInitScript(() => { const m = window.matchMedia.bind(window); window.matchMedia = (q) => (q === "(pointer: coarse)" && /real\/cinematic/.test(new Error().stack ?? "") ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : m(q)); });
  await p.goto(`http://localhost:${process.env.GAME_PORT ?? 5311}/?style=cinematic${has("old") ? "&ui=old" : ""}`); await p.waitForTimeout(5000);
  if (await p.locator("input").count()) { await p.locator("input").first().fill("Tomas"); await p.getByText(/^(Man|Vyras)$/).first().click().catch(() => {}); } if (phone) await p.getByText(/^(3D town|3D miestas)$/).first().click({ timeout: 4000 }).catch(() => {}); await p.locator("button.ts-go").click({ timeout: 20000 }).catch((e) => console.log("start:", String(e).slice(0, 90)));
  await p.waitForFunction(() => !!window.__ew?.game?.cinematic, null, { timeout: 240000 }); for (let i = 0; i < 40; i++) { const f = await p.evaluate(() => { const g = window.__ew.game; if (window.__ew.store.getState().hud.flight) { if ((window.__c = (window.__c ?? 0) + 1) > 6) g.lookWaits = null; g.endFlight?.(); } return !!window.__ew.store.getState().hud.flight || i0(); function i0() { return (window.__n = (window.__n ?? 0) + 1) < 4; } }); await p.waitForTimeout(1000); if (!f) break; } await p.evaluate(() => { const g = window.__ew.game; g.exitInterior(); window.__at = (x, z, yaw) => { g.player.root.position.set(x, g.player.root.position.y, z); g.heading = g.player.root.rotation.y = yaw; g.rig.yaw = yaw; }; }); await p.waitForTimeout(2500); await p.evaluate(() => window.__at(-30, -3, 1.6)); await p.waitForTimeout(3000); /* (the loading picture still lies over everything on a slow machine) */ await p.waitForFunction(() => !document.documentElement.classList.contains("real-wait"), null, { timeout: 300000 }).catch(() => console.log("the loading picture stays")); await p.waitForTimeout(2000);
  console.log(size, "ready after", Math.round((Date.now() - t0) / 1000), "s");
  for (const [n, L] of Object.entries(SCREENS)) { if (only && !only.includes(n)) continue; for (const [f, s] of L) { try { if (typeof f === "string") await p.evaluate(f); else await f(p); } catch (e) { console.log(n, String(e).slice(0, 160)); } await p.waitForTimeout(s * 1000); } await p.screenshot({ path: `${out}/${size}-${n}.jpg`, type: "jpeg", quality: 90, timeout: 120000 }).catch((e) => console.log(n, String(e).slice(0, 90))); }
  await close(); console.log(size, "done", Math.round((Date.now() - t0) / 1000), "s");
}
process.exit(0);
