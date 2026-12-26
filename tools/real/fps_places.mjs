// Pictures a second as somebody gets them, in the streets and in rooms, one after the other (the game chooses its step of quality by itself; its own server, a real window, a screen with fine points):
//   WINDOW=1 GAME_PORT=5403 node tools/real/fps_places.mjs [town,airport,sunny-cup,trattoria,salon,hotel] [--size=1440x810] [--dpr=2] [--secs=4] [--wait=14] [--woman]
import { open } from "./browser.mjs";
const flag = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, places = (process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "town,airport,sunny-cup,trattoria,salon,hotel").split(","), [w, h] = flag("size", "1440x810").split("x").map(Number), secs = +flag("secs", 4), wait = +flag("wait", 14);
const { page: p, close } = await open("about:blank", { width: w, height: h, dpr: +flag("dpr", 2), ready: null }); await p.addInitScript(() => { try { sessionStorage.setItem("ew-play-now", "1"); } catch { /**/ } });
await p.goto(`http://localhost:${process.env.GAME_PORT ?? 5402}/?style=cinematic`, { waitUntil: "commit" }); await p.waitForTimeout(5000);
if (await p.locator("input").count().catch(() => 0)) await p.locator("input").first().fill("Laura").catch(() => {}); await p.getByText(process.argv.includes("--woman") ? /^(Woman|Moteris)$/ : /^(Man|Vyras)$/).first().click({ timeout: 3000 }).catch(() => {}); await p.locator("button.ts-go").click({ timeout: 8000 }).catch(() => {});
await p.waitForFunction(() => window.__ew?.game?.cinematic && !window.__ew.game.lookWaits, null, { timeout: 120000 }); await p.waitForTimeout(20000);
for (const z of places) {
  await p.evaluate((z) => { const g = window.__ew.game; if (g.zone.id !== "town") g.exitInterior(); void z; }, z); await p.waitForTimeout(3500); if (z !== "town") await p.evaluate((z) => window.__ew.game.enterZone(z, undefined, false, "in"), z); await p.waitForTimeout(wait * 1000);
  const r = await p.evaluate((ms) => new Promise((ok) => { const g = window.__ew.game, R = g.renderer, own = R.render; let n = 0, t0 = 0, worst = 0, was = 0, tris = 0; R.render = function (s, c) { const a = R.info.render.triangles; own.call(R, s, c); if (c.isPerspectiveCamera) tris = Math.max(tris, R.info.render.triangles, a); };
    const f = (t) => { if (!t0) t0 = t; else { n++; worst = Math.max(worst, t - was); } was = t; if (t - t0 < ms) requestAnimationFrame(f); else { R.render = own; ok({ fps: (n * 1000) / (t - t0), worst, tris, size: `${R.domElement.width}x${R.domElement.height}`, zone: g.zone.id, step: JSON.stringify(g.cinematic?.pace?.() ?? null) }); } }; requestAnimationFrame(f); }), secs * 1000);
  console.log(`${z}: ${r.fps.toFixed(0)} pictures a second, the longest took ${r.worst.toFixed(0)} ms; ${(r.tris / 1e6).toFixed(2)} million triangles, ${r.size}${r.zone !== z ? " (in " + r.zone + ")" : ""}`);
}
await close(); process.exit(0);
