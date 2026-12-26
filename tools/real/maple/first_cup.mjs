// Compare Sunny Cup's first phone picture, with the old flight-only upload rule and with walking entries too.
// REAL_PORT=5212 node tools/real/maple/first_cup.mjs /tmp/cup   (English sample server)
import assert from "node:assert/strict";
import fs from "node:fs";
import { open, save } from "../browser.mjs";
const dir = process.argv[2], port = process.env.REAL_PORT;
fs.mkdirSync(dir, {recursive:true});
const {page, close} = await open("about:blank", {width:430, height:932, mobile:true, ready:null});
try {
  let old = true, matched = 0;
  // Change only this condition in Vite's output, for the control page alone.
  await page.route("**/src/game/real/rooms/inside.ts*", async route => {
    const response = await route.fetch(), body = await response.text();
    const re = /if \(paced\(\) \|\| [^\n]*?\) for \(const q of \[m.scene, this.hero.root\]\)/;
    if (re.test(body)) matched++;
    await route.fulfill({response, body:old ? body.replace(re, "if (paced()) for (const q of [m.scene, this.hero.root])") : body});
  });
  await page.addInitScript(() => {
    let seed = 4444;
    Math.random = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
    window.counts = {};
    for (const name of ["texSubImage2D","texImage2D","bufferData","linkProgram","getProgramInfoLog"]) {
      const proto = WebGL2RenderingContext.prototype, f = proto[name];
      proto[name] = function(...args) { counts[name] = (counts[name] ?? 0) + 1; return f.apply(this,args); };
    }
  });
  for (const label of ["before", "after"]) {
    old = label === "before"; matched = 0;
    await page.goto("http://localhost:" + port + "/real-games.html?game=barista&tier=phone", {waitUntil:"commit"});
    await page.waitForFunction(() => window.S, null, {timeout:300000});
    assert.ok(matched, "check Vite's output for the upload condition");
    const result = await page.evaluate(async () => {
      const prepared = counts; window.counts = {};
      const {url, tris, calls, ms} = await S.shot({w:430,h:932,t:0});
      return {url, tris, calls, ms, prepared, first:counts};
    });
    save(dir + "/" + label + ".jpg", result.url); delete result.url;
    console.log(label, result);
  }
  console.log("same JPEG", fs.readFileSync(dir + "/before.jpg").equals(fs.readFileSync(dir + "/after.jpg")));
} finally { await close(); }
