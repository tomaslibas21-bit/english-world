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
} finally { await close(); }
