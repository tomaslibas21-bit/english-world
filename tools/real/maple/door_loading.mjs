// Break a light map, a light field and a window on the sample server, then reconnect without leaving.
// REAL_EDITION=en REAL_PORT=5212 CHROME=/usr/bin/chromium node tools/real/maple/door_loading.mjs
import { open } from "../browser.mjs";
import assert from "node:assert/strict";

const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5212}/real-room.html?room=town-hall&tier=phone`);
try {
  const tried = new Map();
  await page.route("**/broken-door/*", route => {
    const url = new URL(route.request().url()), name = url.pathname.split("/").pop();
    tried.set(name, (tried.get(name) ?? 0) + 1);
    if (!url.searchParams.has("retry")) return route.fulfill({ contentType: "image/webp", body: "corrupt" });
    return route.continue({ url: new URL("/real/rooms/" + name, url).href });
  });
  const result = await page.evaluate(async () => {
    const { Inside } = await import("/src/game/real/rooms/inside.ts");
    await S.hero("woman");
    const x = new Inside(S.renderer, "phone", "/real/", S.me, undefined, { value: 0 });
    const id = "town-hall", good = x.urls(id);
    x.urls = () => ({ light: "/broken-door/town-hall-s.webp", field: "/broken-door/town-hall-f.webp",
      view: side => side === "front" ? "/broken-door/town-hall-front-s.webp" : good.view(side) });
    try {
      const first = await x.prepare(id);
      Object.defineProperty(navigator, "onLine", { value: false, configurable: true });
      x.fallback(id);
      delete navigator.onLine;
      const during = x.fallback(id);
      await x.opening?.done;
      const ready = x.room, lit = !!ready?.field && !!ready.look.lightMap;
      x.leave();
      const reused = await x.prepare(id) && x.room === ready;
      return { first, during, lit, reused };
    } finally { x.dispose(); }
  });
  console.log(result, tried);
  assert.deepEqual(result, { first: false, during: true, lit: true, reused: true });
  assert.equal(tried.size, 3);
  for (const n of tried.values()) assert.equal(n, 4);
} finally { await close(); }
