// Leave during applause, a page turn or a workout, then go straight back in. Check the first and last poses at 15 and 60 fps.
// REAL_PORT=5211 CHROME=/usr/bin/chromium node tools/real/check-exits.mjs karaoke phone man (or gym/reading, pc, woman)
import { open } from "./browser.mjs";
const [id, tier = "phone", who = "man"] = process.argv.slice(2);
if (!["karaoke", "gym", "reading"].includes(id)) throw Error("choose karaoke, gym or reading");
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5211}/real-games.html?game=${id}&tier=${tier}&who=${who}`,
  tier === "phone" ? { width: 390, height: 844 } : {});
try {
  console.log(id, tier, who, await page.evaluate(async (id) => {
    const { rooms, hero, act } = S, scene = S.scene(), out = [];
    const { SINGER_NOW } = await import("/src/game/real/games/marks.ts");
    const { HandAt } = await import("/src/game/real/games/hands.ts");
    const { GYM_DRAWN } = await import("/src/game/gym/drawn.ts");
    if (id === "gym") {
      const get = rooms.cast.get;
      rooms.cast.get = () => undefined; rooms.held = -20000;
      await S.run(0.1); rooms.cast.get = get;
      if (GYM_DRAWN.on) throw Error("missing trainer silenced the mat");
      rooms.unplay();
    }
    let reaches = 0;
    const start = HandAt.prototype.do;
    HandAt.prototype.do = function (...steps) { reaches++; return start.apply(this, steps); };
    for (const fps of [15, 60]) {
      const run = t => S.run(t, 1 / fps);
      await run(0.5);
      if (id === "karaoke") {
        for (const a of ["pick", "lead", "sing", "wait", "listen", "clap", "end"]) { act(a); await run(a === "sing" ? 3 : 1.2); }
        const held = [...scene.cheer.keys()].flatMap(o => o.life?.things.map(h => h.m) ?? []);
        if (!held.some(o => !o.visible)) throw Error("no applause");
        rooms.unplay();
        if (held.some(o => !o.visible) || SINGER_NOW.t || SINGER_NOW.near) throw Error("applause survived exit");
        out.push({ fps, returned: held.length });
      } else if (id === "gym") {
        for (const trainer of ["squats", "lunges"]) {
          rooms.unplay();
          act("do", "squats", trainer); await run(0.5);
          const [a, b] = scene.pair();
          if (!GYM_DRAWN.on || a.does !== "squats" || b?.does !== trainer) throw Error("lost answer while loading");
          out.push({ fps, learner: a.does, trainer: b.does });
        }
      } else {
        const book = rooms.room.scene.getObjectByName("book"), leaf = book.getObjectByName("leaf");
        const spread = () => Array.from(book.children.find(c => c.material?.name === "real-pic").geometry.attributes.uv.array).join();
        const before = spread(); reaches = 0;
        act("sit", fps === 15 ? "0" : "1"); await run(7.25);
        if (!leaf.visible || before === spread()) throw Error("no page underneath");
        const during = spread(); await run(2);
        if (reaches !== 1 || leaf.visible || [before, during].includes(spread())) throw Error("page did not settle");
        await run(21);
        if (reaches !== 2 || before !== spread()) throw Error("return to first spread");
        out.push({ fps, reaches });
      }
      rooms.unplay();
      if (GYM_DRAWN.on || !hero.things || hero.over || hero.root.getObjectByName("headphones")) throw Error("learner still busy");
    }
    return out;
  }, id));
} finally { await close(); }
