// Follow Puerto Colibrí's live graphics, heap, listeners and sounds through repeat visits. Indexed draws suppressed as in machine.mjs.
// GAME_PORT=5321 node tools/real/weight.mjs [--walk=1] [--games=1 or --games=road,sea] [--dry] [--quick | --control] [--pc] [--rooms=market,hotel] [--laps=2] [--talks=200] (serve a Spanish build with world styles).
import fs from "node:fs";
import { open } from "./browser.mjs";
import { blind } from "./weigh.mjs";
const flag = (k, d) => process.argv.find(a => a.startsWith("--" + k + "="))?.slice(k.length + 3) ?? d;
const rooms = flag("rooms")?.split(",") ?? [...fs.readFileSync(new URL("../../src/game/real/rooms/index.ts", import.meta.url), "utf8").matchAll(/^  "?([\w-]+)"?: \(\) => import/gm)].map(m => m[1]);
// --control measures the same calls without the cinematic layer. --quick substitutes trivial shaders only in the test page.
const quick = process.argv.includes("--quick"), control = process.argv.includes("--control");
const phone = !process.argv.includes("--pc"), start = Date.now();
const { page, close } = await open("about:blank", { ready: null, mobile: phone, width: phone ? 430 : 1200, height: phone ? 932 : 750 });
const c = await page.context().newCDPSession(page), run = (f, x) => page.evaluate(f, x), wait = ms => page.waitForTimeout(ms);
const log = (...a) => console.log(Math.round((Date.now() - start) / 1000), ...a);
await page.addInitScript(blind);
if (quick || process.argv.includes("--dry")) await page.addInitScript(() => {
  // For counting on a very slow software renderer. Materials, programs and uploads still run.
  window.__mute = true;
  const p = WebGL2RenderingContext.prototype;
  p.drawArrays = p.drawArraysInstanced = () => {};
});
if (quick) await page.addInitScript(() => {
  // Resource-lifetime fallback on software GL only. Keep the Three program keys, skip shader compilation cost.
  // Active uniforms and texture uploads are NOT representative in this mode.
  const p = WebGL2RenderingContext.prototype, shader = p.shaderSource;
  p.shaderSource = function(s, source) {
    return shader.call(this, s, this.getShaderParameter(s, this.SHADER_TYPE) === this.VERTEX_SHADER ?
      "#version 300 es\nin vec3 position; void main(){gl_Position=vec4(position,1.);}" :
      "#version 300 es\nprecision mediump float; out vec4 c; void main(){c=vec4(0.);}");
  };
  window.__quick = true;
});
await page.addInitScript(() => {
  sessionStorage.setItem("ew-play-now", "1");
  localStorage.setItem("puerto-colibri-progress-v1", JSON.stringify({ version: 1, profile: { name: "Test", gender: "f", lookId: "f1",
    look: { female: true, skin: "#f2d3bd", hair: { style: "long", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" } },
    settings: { v: 6, play: "town", quality: "high", volume: 0.3, sounds: 0.3, cameraFollow: true, scenes: false, phoneCalls: false },
    sits: {}, phrases: {}, seenIntro: {}, started: 1, place: { zone: "town", x: 84, z: -14.5, rot: -1.57 }, coach: { done: true, run: true, view: true } }));
  window.stops = []; window.audioCount = { started: 0, ended: 0 };
  new PerformanceObserver(l => { for (const e of l.getEntries()) stops.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: "longtask" });
  for (const p of [AudioBufferSourceNode.prototype, OscillatorNode.prototype, ConstantSourceNode.prototype]) {
    const begin = p.start;
    p.start = function (...args) { begin.apply(this, args); audioCount.started++; this.addEventListener("ended", () => audioCount.ended++, { once: true }); };
  }
});
await page.goto("http://localhost:" + (process.env.GAME_PORT ?? 5321) + "/?style=" + (control ? "blocks" : "cinematic") + "&gruta=all", { waitUntil: "commit" });
await page.locator("button.ts-go").click({ timeout: 5000 }).catch(() => {});
await page.waitForFunction(old => window.__ew?.game?.zone && (old || (__ew.game.cinematic && !__ew.game.lookWaits)), control, { timeout: 1500000 });
await page.mouse.click(10, 10);
await run(() => { window.g = __ew.game; window.__mute = true; g.clock.getDelta = () => 0.05; });
log("ready", control ? "control" : "cinematic", quick ? "quick" : "normal");
const measure = async name => {
  await c.send("HeapProfiler.collectGarbage");
  const mem = await c.send("Runtime.getHeapUsage"), dom = await c.send("Memory.getDOMCounters");
  const data = await run(() => {
    const r = g.renderer, a = stops.splice(0);
    if (r.getContext().isContextLost()) throw Error("lost graphics context");
    return { t: Math.round(g.t), zone: g.zone.id, ...r.info.memory, programs: r.info.programs.length, starts: audioCount.started,
      sounds: audioCount.started - audioCount.ended, long: a.length, worst: Math.max(0, ...a.map(q => q[1])), eye: !!g.cinematic?.eye() };
  });
  const mb = b => +(b / 1048576).toFixed(1);
  log(name, JSON.stringify({ ...data, heap: mb(mem.usedSize), arrays: mb(mem.backingStorageSize), listeners: dom.jsEventListeners, nodes: dom.nodes }));
};
const town = async () => {
  await run(() => g.enterZone("town", { x: 84, z: -14.5, rot: -1.57 }, true));
  await wait(1000);
};
async function talk(count) {
  await run(() => { g.placeOnFoot(122, -1.4, Math.PI / 2); });
  await wait(800);
  if (quick || control) await run(() => g.renderer.setAnimationLoop(null));
  for (let i = 0; i < count; i++) {
    await run(async () => {
      const until = async check => {
        for (let i = 0; i < 200; i++) { if (check()) return; await new Promise(ok => setTimeout(ok, 30)); }
        throw Error("talk did not change");
      };
      g.talkTo("vinnie", "s66-taxi");
      await until(() => g.session?.active && __ew.store.getState().conv.active);
      await new Promise(ok => requestAnimationFrame(ok));
      g.closeConversation();
      await until(() => !g.session?.active && !__ew.store.getState().conv.active);
    });
    if ((i + 1) % 50 === 0) await measure("talk " + (i + 1));
  }
}
await wait(6000);
await measure("start");
if (flag("talks")) {
  try { await talk(+flag("talks")); } catch (e) { log(String(e)); }
  if (quick || control) await run(() => g.renderer.setAnimationLoop(g.loop));
  await town();
}
if (flag("walk")) await (await import("./weight_walk.mjs")).walk({ run, c, log, wait, measure, town }).catch(e => log(String(e)));
if (flag("games")) await (await import("./weight_games.mjs")).outside({ run, log, wait, measure, town });
for (let lap = 1; lap <= +flag("laps", 2); lap++) {
  for (const id of rooms) {
    log("preparing", id);
    try {
      await run(async id => {
        if (!g.cinematic) {
          if (!g.getZone(id)) throw Error("room unavailable in this build: " + id);
          return g.enterZone(id, undefined, true);
        }
        if (window.__quick) g.renderer.setAnimationLoop(null);
        try { if (!await g.cinematic.prepare(id, true)) throw Error("could not prepare " + id); }
        finally { if (window.__quick) g.renderer.setAnimationLoop(g.loop); }
        g.enterZone(id, undefined, true);
      }, id);
      await wait(1500);
      await page.waitForFunction(id => g.zone.id === id && (!g.cinematic || !!g.cinematic.eye()), id, { timeout: 20000 });
      await measure(lap + " " + id);
      if (flag("games") && lap === 1) await (await import("./weight_games.mjs")).inside({ run, log, wait, measure, town }, id);
    } catch (e) { log(String(e)); }
    await town();
  }
  await wait(5000);
  await measure("out " + lap);
}
await close();
