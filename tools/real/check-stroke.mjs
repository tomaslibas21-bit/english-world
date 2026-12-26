// Take an opponent's shot after a missed cast load, then play the break on a second visit with both players.
// REAL_PORT=5211 CHROME=/usr/bin/chromium node tools/real/check-stroke.mjs [pc] [woman]
import { open } from "./browser.mjs";
const tier = process.argv.includes("pc") ? "pc" : "phone", who = process.argv.includes("woman") ? "woman" : "man";
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5211}/real-games.html?game=billiards&tier=${tier}&who=${who}`);
try {
  console.log(await page.evaluate(async () => {
    const { M } = S.D, { cast } = S.rooms, get = cast.get.bind(cast), id = S.D.actors[0].id;
    const { SHOT_VIEW } = await import("/src/game/billiards/mode.ts");
    const shots = [];
    for (const missed of [true, false]) for (const fps of [15, 60]) {
      cast.get = key => missed && key === id ? undefined : get(key);
      S.rooms.held = -20000; // past the room's 15 s grace period
      S.act("talk", "0"); S.act("start", "solids"); await S.run(0.6, 1 / fps);
      if (M.phase !== "break" || !SHOT_VIEW.ready) throw Error("not at break: " + M.phase);
      if (missed) M.round.side = "tina";
      S.act("shoot", "0.95");
      const cue = M.round.balls[0], z = cue.z;
      let frames = 0;
      while (z === cue.z && frames < fps * 8) { await S.run(1 / fps, 1 / fps); frames++; }
      if (z === cue.z) throw Error(`${id} still waiting, windup=${M.shot?.windup}, model=${!!S.scene().who()[1]}`);
      shots.push({ id, missed, fps, frames });
      await S.run(5, 1 / fps);
      if (M.shot) throw Error("balls still moving");
      M.input({ kind: "key", key: "escape" }); S.rooms.unplay();
      if (SHOT_VIEW.ready || M.active || !S.hero.things) throw Error("left with shot active");
    }
    return shots;
  }));
} finally { await close(); }
