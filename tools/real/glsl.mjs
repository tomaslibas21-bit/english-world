// Save each shaderSource pair once at linkProgram. Use --offline with glsl_limits.py to compile the texts separately.
// CHROME=/usr/bin/chromium GAME_PORT=5311 node tools/real/glsl.mjs DIR es phone town inside games out tables extras people drive --offline (also en, pc)
import { open } from "./browser.mjs";
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import fs from "node:fs";
const [dir, edition, tier, ...parts] = process.argv.slice(2), phone = tier === "phone", url = "http://localhost:" + (process.env.GAME_PORT ?? 5311);
if (!dir || !["es", "en"].includes(edition) || !["phone", "pc"].includes(tier)) throw Error("Expected DIR es|en phone|pc [parts]");
fs.mkdirSync(dir, { recursive: true });
const { page, close } = await open("about:blank", { width: phone ? 430 : 1280, height: phone ? 932 : 720, mobile: phone, ready: null });
const pause = ms => page.waitForTimeout(ms), seen = new Set(), go = f => page.evaluate(f);
await page.addInitScript(offline => {
  const P = WebGL2RenderingContext.prototype, { createShader, shaderSource, attachShader, linkProgram, getExtension } = P;
  const vertex = new WeakSet(), src = new WeakMap(), both = new WeakMap(), all = window.programs = [];
  // For offline checks pass the full text to glslang afterwards. Save the software GPU the work of
  // generating its own machine code for hundreds of materials. No pixels from this run are used.
  P.createShader = function (type) {
    const s = createShader.call(this, type);
    if (s && type === this.VERTEX_SHADER) vertex.add(s);
    return s;
  };
  P.shaderSource = function (s, text) {
    src.set(s, text);
    if (offline) text = vertex.has(s) ? "#version 300 es\nvoid main(){gl_Position=vec4(0.);}" : "#version 300 es\nout highp vec4 c; void main(){c=vec4(0.);}";
    shaderSource.call(this, s, text);
  };
  P.attachShader = function (p, s) {
    const pair = both.get(p) ?? [];
    pair[vertex.has(s) ? 0 : 1] = src.get(s);
    both.set(p, pair);
    attachShader.call(this, p, s);
  };
  P.linkProgram = function (p) {
    all.push(both.get(p));
    linkProgram.call(this, p);
  };
  P.getExtension = function (name) {
    const e = getExtension.call(this, name);
    if (e && name === "WEBGL_multi_draw") for (const k in e) if (k.startsWith("multiDraw")) e[k] = () => {};
    return e;
  };
  // Only the driver needs the actual drawings. Leave all material setup, compilation and linking in place.
  for (const n of ["drawArrays", "drawElements", "drawRangeElements", "drawArraysInstanced", "drawElementsInstanced"]) P[n] = () => {};
}, process.argv.includes("--offline"));
const chunk = async () => {
  const b64 = await go(async () => {
    const data = new Blob([JSON.stringify(programs.splice(0, 100))]).stream().pipeThrough(new CompressionStream("gzip"));
    const file = new FileReader();
    file.readAsDataURL(await new Response(data).blob());
    return new Promise(ok => { file.onload = () => ok(file.result.split(",")[1]); });
  });
  return JSON.parse(gunzipSync(Buffer.from(b64, "base64")));
};
const save = async name => {
  const count = seen.size;
  while (await go(() => programs.length)) for (const [v, f] of await chunk()) {
    const key = createHash("sha256").update(v + "\0" + f).digest("hex").slice(0, 20);
    if (seen.has(key)) continue;
    seen.add(key);
    fs.writeFileSync(dir + "/" + key + ".vert", v);
    fs.writeFileSync(dir + "/" + key + ".frag", f);
    fs.appendFileSync(dir + "/" + edition + "-" + tier + ".txt", key + " " + name + "\n");
  }
  console.log(edition, tier, name, seen.size, "+" + (seen.size - count));
};
async function town() {
  await page.addInitScript(es => {
    sessionStorage.setItem("ew-play-now", "1");
    localStorage.setItem((es ? "puerto-colibri" : "english-world") + "-progress-v1", JSON.stringify({ version: 1, profile: { name: "Test", gender: es ? "f" : "m", lookId: es ? "f1" : "m1", look: { female: es, skin: "#f2d3bd", hair: { style: "short", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" } }, settings: { v: 6, play: "town", quality: "high", volume: 0, sounds: 0, cameraFollow: true, scenes: false, phoneCalls: false }, sits: {}, phrases: {}, seenIntro: {}, started: 1, place: { zone: "town", x: 84, z: -14.5, rot: -1.57 }, coach: { done: true, run: true, view: true } }));
  }, edition === "es");
  // The lists used by the background worker are checked separately.
  await page.route(/shaders(-s)?\.bin/, r => r.fulfill({ status: 404 }));
  await page.goto(url + "/?style=cinematic&gruta=all");
  for (let i = 0; ; i++) {
    await pause(5000);
    if (await go(() => window.__ew?.game?.cinematic && !__ew.game.lookWaits)) break;
    if (await go(() => programs.length > 10)) await save("loading");
    if (i > 90) throw Error(await go(() => document.body.innerText.slice(0, 250)));
  }
  await save("start");
  await go(() => { if (__ew.game.flight) __ew.game.endFlight(); });
  await pause(6000);
  await save(await go(() => __ew.game.zone.id));
  await go(() => { if (__ew.game.zone.id !== "town") __ew.game.exitInterior(); });
  await pause(4000);
  for (const [name, x, z] of [["town", 84, -14], ["square", 22, -27], ["school", -44, -68], ["sea", 3, -79], ["pool", -106, -30], ["west", -130, -6]]) {
    await page.evaluate(([x,z]) => __ew.game.placeOnFoot(x, z, Math.PI), [x,z]);
    await pause(7000);
    await save(name);
  }
}
async function samples() {
  // Use the game server's edition overlay, even for the look's own small pages.
  await page.route(/\/real-\w+\.html\?/, r => r.fulfill({ path: "." + new URL(r.request().url()).pathname }));
  const load = async (id, args = "") => {
    await page.goto(url + "/real-" + id + ".html?tier=" + tier + "&who=" + (edition === "es" ? "woman" : "man") + args);
    await page.waitForFunction(() => window.S || window.READY, null, { timeout: 180000 });
  };
  if (parts.includes("games") || parts.includes("inside")) {
    for (const id of ["barista", "karaoke", "gym", "reading", "billiards", "arcade"]) {
      await load("games", "&game=" + id);
      await go(async () => { await S.shot({ w: 480, h: 270, t: 0.1 }); });
      await save(id);
      if (id === "barista" && parts.includes("inside")) {
        for (const room of await go(async () => Object.keys((await import("/src/game/real/rooms/index.ts")).ROOMS))) {
          await page.evaluate(async id => {
            if (!(await S.rooms.prepare(id, true))) throw Error(id);
            const r = S.rooms.room;
            r.scene.add(S.hero.root);
            r.update(1 / 30);
            S.renderer.render(r.scene, S.rooms.cam);
          }, room);
          await save(room);
        }
      }
      if (!parts.includes("games")) break;
    }
  }
  if (parts.includes("people")) {
    await load("studio");
    await go(async () => {
      for (const who of ["woman", "man", "rigo"]) {
        await S.put(who);
        S.shot({ w: 240, h: 270, dist: .8 });
        if (who === "rigo") continue;
        await S.put({ who, swim: 1, under: true });
        S.shot({ w: 240, h: 270, dist: 3 });
      }
    });
    await save("studio");
    await load("surfer");
    await go(async () => {
      for (const [who, board] of [["man", "long"], ["woman", "short"], ["coach", "coach"], ["man", "sup"]]) {
        await S.put({ who, board });
        S.shot({ w: 240, h: 270 });
      }
    });
    await save("surfer");
    await load("cast");
    const ids = await go(async () => Object.keys((await import("/src/game/real/cast/people.ts")).PEOPLE));
    // Reload between groups since this page keeps every high-detail figure it has used.
    for (let i = 0; i < ids.length; i += 12) {
      if (i) await load("cast");
      await page.evaluate(async ids => {
        for (const id of ids) {
          await S.put(id);
          for (const light of ["sun", "room"]) await S.shot({ w: 240, h: 270, dist: .7, light });
        }
      }, ids.slice(i, i + 12));
      await save("cast" + i);
    }
  }
  if (parts.includes("drive")) {
    // At rest the taxi lane and most wheel effects are hidden. Ask three to prepare
    // their real materials without starting a fare. Only the constructors are needed.
    await load("life");
    await page.evaluate(async tier => {
      const { Marks } = await import("/src/game/real/drive/marks.ts");
      const { Effects } = await import("/src/game/real/drive/effects.ts");
      const signs = new Marks({}), fx = new Effects({ tier, time: { value: 0 } }, {});
      fx.group.add(signs.band, new S.THREE.Mesh(new S.THREE.PlaneGeometry(), signs.bay));
      S.renderer.compile(fx.group, S.cam, S.scene);
    }, tier);
    await save("drive");
  }
  if (parts.includes("extras")) for (const id of ["cars", "life", "wheels", "riders"]) {
    await load(id);
    await page.evaluate(async ([id, who]) => {
      const o = { w: 240, h: 144, n: 1 };
      if (id === "life") for (const { name } of S.C) S.row({ ...o, who: name });
      if (id === "wheels") S.row({ ...o, of: 1 });
      if (id === "riders") { await S.put({ who }); S.shot(o); }
      if (id === "cars") for (const lod of [0, 1, 2]) S.shot({ ...o, lod, lights: true });
    }, [id, edition === "es" ? "woman" : "man"]);
    await save(id);
  }
  if (parts.includes("tables")) {
    await load("sample", "&folk=0&pool=1&loteria=1");
    await page.waitForFunction(() => S.pool && S.table);
    await go(async () => {
      S.pool(1, [-103.2, 5, -24], [-106, .4, -29], 50, 480, 270, { aim: true });
      await S.table(1, { card: "gallo", n: 1, calls: 3 }, 480, 270, null);
    });
    await save("pool-loteria");
  }
  if (parts.includes("out")) {
    // The cinema and the surf lesson use Puerto Colibrí's NPCS.surf. The water itself is shared.
    const pages = ["surf", "grotto", "west", "tour", "desert"];
    if (edition === "es") pages.push("cinema");
    for (const id of pages) {
      await load(id, "&style=cinematic&open=1&cells=0,1,2,3,4" + (phone ? "&phone" : ""));
      await page.evaluate(async ([id, es]) => {
        if (id === "desert") { D.run(1); D.shot(); }
        if (id === "cinema") await S.shot(9, 480, 270);
        if (id === "surf") { S.shot(); if (es) await S.play({ level: "beginner", to: { phase: "ride", t: 1 } }); S.shot(); }
        if (id === "grotto") S.shot([0, 1.7, 2], [0, 1, -3], 60, 480, 270, { focus: 2 });
        if (id === "west") S.shot([-130, 5, -4], [-136, 0, -6], 60, 480, 270, {});
      }, [id, edition === "es"]);
      await save(id);
    }
  }
}
try {
  const sample = parts.some(x => ["inside", "games", "out", "tables", "extras", "people", "drive"].includes(x));
  if (sample) await samples();
  if (!sample || parts.includes("town")) await town();
} finally { await close(); }
