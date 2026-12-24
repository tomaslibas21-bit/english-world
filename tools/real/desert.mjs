// Pictures of the desert road (src/game/real/sample/desert.ts says what each can ask for):
//   VITE_EDITION=es REAL_PORT=5221 npx vite --config tools/real/sample.config.ts
//   REAL_PORT=5221 node tools/real/desert.mjs OUT_DIR '{"name":"noon","s":400,"day":0.1,"gate":45}' '{"name":"right","s":900,"gate":12,"answer":true,"after":0.3}'
// LOOK=plain: as the game always was. TIER=phone SIZE=390x844. `js`: code to run first (D is the page's handle); `cam`,
// `look`: another camera (metres from the car: right, up, ahead).
import fs from "node:fs";
import { open } from "./browser.mjs";
const [dir, ...jobs] = process.argv.slice(2), E = process.env, L = jobs.flatMap((j) => (j.endsWith(".json") ? JSON.parse(fs.readFileSync(j, "utf8")) : [JSON.parse(j)])), [W, H] = (E.SIZE ?? "640x360").split("x").map(Number); fs.mkdirSync(dir, { recursive: true });
const q = new URLSearchParams({ ...(E.LOOK === "plain" ? {} : { style: "cinematic" }), ...(E.TIER ? { tier: E.TIER } : {}), ...(E.QUERY ? Object.fromEntries(new URLSearchParams(E.QUERY)) : {}) }), t0 = Date.now();
const { page, close } = await open(`http://localhost:${E.REAL_PORT ?? 5221}/real-desert.html?${q}`, { width: W, height: H, dpr: +(E.DPR ?? 1), mobile: E.TIER === "phone", ready: "window.READY", wait: 900000 }); console.log("ready", ((Date.now() - t0) / 1000) | 0, "s");
for (const [i, { name = "p" + i, js, answer, after = 0, before = 0, w = W, h = H, cam, look, fov, ...at }] of L.entries()) {
  await page.setViewportSize({ width: w, height: h });
  const r = await page.evaluate(async ({ js, at, answer, before, after, w, h, cam, look, fov }) => { const D = window.D; if (Object.keys(at).length) D.at(at); if (js) await (0, eval)(`(async () => { ${js} })()`); if (before) D.run(before); D.shot({ w, h }); if (answer !== undefined) D.answer(answer); if (after) D.run(after); D.look({ cam, look, fov }); await document.fonts.ready; const r = D.shot({ w, h }); await new Promise((ok) => setTimeout(ok, 120)); return r; }, { js, at, answer, before, after, w, h, cam, look, fov });
  await page.screenshot({ path: `${dir}/${name}.jpg`, type: "jpeg", quality: 92 }); console.log(name, JSON.stringify(r));
}
await close(); process.exit(0);
