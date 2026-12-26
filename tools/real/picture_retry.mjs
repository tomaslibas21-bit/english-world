// An HTTP 200 error page can stay in the browser cache. Playwright routing turns that cache off, so use a local server.
// CHROME=/usr/bin/chromium GAME_PORT=5311 node tools/real/picture_retry.mjs   (game dev server)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { open } from "./browser.mjs";

const picture = readFileSync("public/real/clouds-s.webp"), hits = [];
const server = createServer((req, res) => {
  hits.push(req.url);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "public, max-age=600");
  const bad = hits.length < 3;
  res.setHeader("Content-Type", bad ? "text/html" : "image/webp");
  res.end(bad ? "<html>Offline</html>" : picture);
});
const { page, close } = await open("http://localhost:" + (process.env.GAME_PORT ?? 5311) + "/loading.css", { ready: null });
try {
  await new Promise(ok => server.listen(0, "127.0.0.1", ok));
  const width = await page.evaluate(async port => {
    const { loadPicture } = await import("/src/game/real/thrift.ts");
    const texture = await loadPicture("http://127.0.0.1:" + port + "/clouds-s.webp?v=2#sky");
    return texture.image.width;
  }, server.address().port);
  assert.ok(width > 0);
  assert.deepEqual(hits, ["/clouds-s.webp?v=2", "/clouds-s.webp?v=2&retry=1", "/clouds-s.webp?v=2&retry=2"]);
  console.log("Decoded after two cached errors", hits);
} finally { server.close(); await close(); }
