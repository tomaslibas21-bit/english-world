// The page thread from Go to the hall, across town on foot and by car, through three doors. Use a VITE_WORLD_STYLES=1 build with --minify false.
// CHROME=/usr/bin/chromium node tools/real/smooth.mjs BUILD OUT.json [--cpu: as frame.mjs, omit geometry raster on software GL] [--flight] [--steps=32] [--until=ISO-time]
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { open } from "./browser.mjs";
import { blind } from "./weigh.mjs";

const steps = +(process.argv.find(s => s.startsWith("--steps="))?.slice(8) ?? 32);
const dir = path.resolve(process.argv[2]), out = process.argv[3], cpu = process.argv.includes("--cpu");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".woff2": "font/woff2" };
const server = http.createServer((q, a) => {
  const name = decodeURIComponent(new URL(q.url, "http://localhost").pathname), f = path.resolve(dir, "." + (name === "/" ? "/index.html" : name));
  if (!f.startsWith(dir + path.sep)) return a.writeHead(404).end();
  fs.readFile(f, (e, b) => e ? a.writeHead(404).end() : a.writeHead(200, { "content-type": types[path.extname(f)] ?? "application/octet-stream" }).end(b));
});
await new Promise(ok => server.listen(0, "127.0.0.1", ok));
const { page, close } = await open("about:blank", { width: 1728, height: 920, ready: null });
const c = await page.context().newCDPSession(page), trace = [];
c.on("Tracing.dataCollected", ({ value }) => {
  for (const e of value) if (e.name.startsWith("smooth:")) trace.push([e.name, e.tid, e.ts]);
});
const log = (...args) => console.log(new Date().toISOString().slice(11, 19), ...args);
try {
  if (cpu) {
    await page.addInitScript(blind);
    await page.addInitScript(() => {
      const P = WebGL2RenderingContext.prototype;
      for (const n of ["drawArrays", "drawArraysInstanced"]) {
        const f = P[n]; P[n] = function (...a) { if (a[2] <= 6 && !window.__mute) return f.apply(this, a); };
      }
      window.__mute = true;
    });
  }
  await page.addInitScript(() => {
    // First rAF of each refresh, including all work until the next one.
    window.part = ""; let last = "", n = 0;
    function picture() {
      const g = window.__ew?.game;
      if (window.part === "start" && g?.cinematic && !g.lookWaits) window.part = "flight";
      if (window.part === "flight" && g?.zone.id === "airport" && !g.flight && g.rig.mode === "follow") window.part = "hall";
      if (window.part) {
        if (last !== window.part) { last = window.part; n = 0; }
        performance.mark("smooth:" + last + ":" + ++n);
      }
      requestAnimationFrame(picture);
    }
    requestAnimationFrame(picture);
    addEventListener("click", e => {
      if (e.target.closest?.(".ts-go")) { window.part = "start"; performance.mark("smooth:start:0"); }
    }, true);
  });
  await page.goto("http://127.0.0.1:" + server.address().port + "/?style=cinematic&picture=full");
  await page.addStyleTag({ content: ".stage { width:96px!important; height:54px!important }" });
  await page.locator("input").first().fill("Laura");
  await page.getByText(/^(Woman|Moteris)$/).first().click();
  await page.waitForTimeout(10000);
  await c.send("Profiler.enable");
  await c.send("Profiler.setSamplingInterval", { interval: 500 });
  await c.send("Tracing.start", { categories: "blink.user_timing", options: "record-continuously" });
  await c.send("Profiler.start");
  page.on("console", m => { if (m.text().startsWith("at ")) log(m.text()); });
  await page.evaluate(() => setInterval(() => {
    const g = window.__ew?.game;
    console.log("at " + [window.part, performance.getEntriesByType("mark").filter(m => m.name.startsWith("look:")).at(-1)?.name, g?.flight?.t, g?.zone.id, g?.rig.mode].join(" "));
  }, 10000));
  const until = process.argv.find(s => s.startsWith("--until="))?.slice(8);
  if (!until) await journey();
  else {
    let timer;
    const stop = new Promise(ok => { timer = setTimeout(() => { log("stopping early"); ok(); }, Date.parse(until) - Date.now()); });
    try { await Promise.race([journey(), stop]); } finally { clearTimeout(timer); }
  }
} finally {
  const local = await page.evaluate(() => {
    window.part = ""; performance.mark("smooth:end:0");
    return performance.getEntriesByType("mark").filter(m => m.name.startsWith("smooth:")).map(m => [m.name, m.startTime]);
  }).catch(() => []);
  const { profile } = await c.send("Profiler.stop");
  const done = new Promise(ok => c.once("Tracing.tracingComplete", ok));
  await c.send("Tracing.end"); await done;
  const tid = trace.find(e => e[0] === "smooth:end:0")?.[1], main = trace.filter(e => e[1] === tid).sort((a,b) => a[2] - b[2]);
  // A long recording can wrap Chrome's trace buffer. Recover missing marks on the same clock, aligned at the last one.
  if (main.length && main.length < local.length && main.at(-1)[0] === local.at(-1)[0]) {
    const zero = main.at(-1)[2] - 1000 * local.at(-1)[1];
    const seen = new Set(main.map(m => m[0]));
    for (const [name, t] of local) if (!seen.has(name)) main.push([name, tid, Math.round(zero + 1000 * t)]);
    main.sort((a,b) => a[2] - b[2]);
  }
  fs.writeFileSync(out, JSON.stringify({ profile, main, cpu }));
  log(out, main.length, "events", main[0]);
  await close(); server.close();
}

async function journey() {
  log("Go"); await page.locator("button.ts-go").click();
  const wait = (f, arg) => page.waitForFunction(f, arg, { timeout: 900000, polling: 150 });
  await wait(() => window.part === "flight" || window.part === "hall");
  log("flight", await page.evaluate(() => { const r = window.__ew.game.renderer; return [r.domElement.width, r.domElement.height]; }));
  await wait(() => window.part === "hall");
  log("hall"); await page.waitForTimeout(1200);
  if (!process.argv.includes("--flight")) {
    const town = async () => {
      await page.evaluate(() => { window.__ew.game.exitInterior(); });
      await wait(() => { const g = window.__ew.game; return g.zone.id === "town" && !g.transitioning; });
      await page.waitForTimeout(700);
    };
    await town();
    // Reset at waypoints so that a passing taxi cannot change the run. Hold the controls between them.
    const roads = [
      ["avenue", [[126,-9],[96,-9],[65,-9],[34,-9],[0,-9],[0,-32],[0,-55]]],
      ["promenade", [[-30,-55],[0,-55],[35,-55],[70,-55]]],
      ["plaza", [[70,-55],[70,-8],[35,-8],[0,-8],[0,-55],[35,-55],[70,-55]]],
    ];
    for (const drive of [false, true]) {
      if (drive) {
        await page.evaluate(() => {
          window.part = "board"; const g = window.__ew.game, car = g.rides.list.find(r => r.kind === "car");
          g.placeOnFoot(car.m.x + 1.6, car.m.z, 0); g.rides.board(car);
        });
        await wait(() => window.__ew.game.rides.phase === "on");
      }
      for (const [part, points] of roads) {
        log(drive ? "car" : "run", part);
        const spans = await page.evaluate(async ({ drive, part, points, steps }) => {
          const g = window.__ew.game, p = g.player.root.position, m = g.rides.riding?.m, spans = [];
          window.part = (drive ? "car-" : "run-") + part;
          const frame = () => new Promise(ok => requestAnimationFrame(ok));
          for (let i = 1; i < points.length; i++) {
            let [x,z] = points[i-1]; const [a,b] = points[i], heading = Math.atan2(a-x,b-z);
            if (!drive && part === "promenade") z = -63;
            if (drive) Object.assign(m, { x, z, heading, speed: 9, slip: 0, steer: 0 });
            else g.placeOnFoot(x,z,heading);
            g.rig.yaw = heading; g.rig.snap(); g.keys.add("w"); if (!drive) g.keys.add("shift");
            for (let k = 0; k < steps; k++) await frame();
            spans.push(+Math.hypot((m ?? p).x-x, (m ?? p).z-z).toFixed(1)); g.keys.clear();
          }
          return spans;
        }, { drive, part, points, steps });
        log("metres", spans);
      }
      if (drive) {
        await page.evaluate(() => { window.part = "leave"; const r = window.__ew.game.rides; r.riding.m.speed = 0; r.leave(); });
        await wait(() => !window.__ew.game.rides.riding);
      }
    }
    for (const [room,x,z,yaw] of [["sunny-cup",-58,-4,0],["market",-52,-50,0],["bank",13,-4,0]]) {
      log(room);
      await page.evaluate(([room,x,z,yaw]) => {
        window.part = room; const g = window.__ew.game; g.placeOnFoot(x,z,yaw); g.keys.add("w");
      }, [room,x,z,yaw]);
      await page.waitForTimeout(1300);
      await page.evaluate(id => { const g = window.__ew.game; g.keys.clear(); if (g.zone.id === "town" && !g.transitioning) g.enterZone(id, undefined, false, "in"); }, room);
      await wait(id => { const g = window.__ew.game; return g.zone.id === id && !g.transitioning && !!g.cinematic.eye(); }, room);
      await page.keyboard.down("w"); await page.waitForTimeout(1500); await page.keyboard.up("w");
      await town();
    }
  }
}
