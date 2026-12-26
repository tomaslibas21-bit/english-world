// Leave a room while a game is coming, lose the file, come straight back. The next visit must get its own try.
// GAME_PORT=5311 node tools/real/late_scene.mjs   (Vite game server, either edition)
import { open } from "./browser.mjs";
import assert from "node:assert/strict";

const { page, close } = await open("about:blank", { ready: null });
try {
  await page.route("**/late-scene", r => r.fulfill({ contentType: "text/html", body: "<title>Late scene</title>" }));
  await page.goto("http://localhost:" + (process.env.GAME_PORT ?? 5311) + "/late-scene");
  const games = await page.evaluate(async () => {
    const { Inside } = await import("/src/game/real/rooms/inside.ts");
    const { GAMES } = await import("/src/game/real/games/index.ts");
    const out = [];
    for (const [id, game] of Object.entries(GAMES)) {
      const room = new Inside({}, "phone", "", { root: {} }, undefined, { value: 0 });
      room.room = { id: game.room }; room.cast = {};
      let fail, calls = 0, drops = 0;
      const make = game.make;
      game.make = async () => ({ ready: ++calls === 1 ? new Promise((_, no) => { fail = no; }) : Promise.resolve(), dispose() { drops++; } });
      room.call(id);
      await Promise.resolve();
      room.leave();
      const released = drops;
      fail(Error("lost after leaving"));
      await new Promise(ok => setTimeout(ok));
      room.call(id);
      await new Promise(ok => setTimeout(ok));
      out.push({ id, released, drops, calls, ready: !!room.scene?.s });
      room.unplay(true); game.make = make;
    }
    return out;
  });
  for (const { id, ...result } of games) {
    console.log(id, result);
    assert.deepEqual(result, { released: 1, drops: 1, calls: 2, ready: true });
  }

  // One silent shop window must not prevent the rest loading, or replace a new town's windows after disposal.
  const windows = await page.evaluate(async () => {
    const { Peeks } = await import("/src/game/real/town/peek.ts");
    const ticks = [];
    let aborted = false;
    window.setInterval = f => ticks.push(f);
    window.clearInterval = i => { ticks[i - 1] = null; };
    window.fetch = (_, init) => new Promise((_, no) => init?.signal?.addEventListener("abort", () => { aborted = true; no(Error("lost")); }));
    const first = new Peeks({}, "", "phone");
    void first.fetch(0, 0);
    for (let i = 0; i < 30; i++) for (const tick of ticks) tick?.();
    await new Promise(ok => setTimeout(ok));
    const busy = first.loading;
    first.dispose();

    const canvas = document.createElement("canvas");
    canvas.width = 80; canvas.height = 30;
    const raw = await new Promise(ok => canvas.toBlob(ok, "image/webp"));
    window.fetch = async () => new Response(raw);
    const late = new Peeks({}, "", "phone");
    const work = late.fetch(0, 0);
    late.dispose(); await work;
    return { busy, aborted, allocated: !!late.rt, failed: late.bad.size };
  });
  console.log("windows", windows);
  assert.deepEqual(windows, { busy: false, aborted: true, allocated: false, failed: 0 });
} finally { await close(); }
