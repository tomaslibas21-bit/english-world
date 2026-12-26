// Confirm that the drawn grounds and both editions' floors agree with the sounds at foot contact.
// REAL_PORT=5211 CHROME=/usr/bin/chromium node tools/real/check_steps.mjs (sample.config.ts)
import { open } from "./browser.mjs";
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5211}/real-sound.html`, { ready: "window.ready" });
try {
  const result = await page.evaluate(async () => {
    const { groundAt, wades } = await import("/src/game/real/sound/index.ts");
    const { Feet } = await import("/src/game/real/sound/steps.ts");
    const { groundY } = await import("/src/game/real/town/ground.ts");
    const { STEPS } = await import("/src/game/real/town/plan.ts");
    const { GROUNDS, make, thrifty } = await import("/src/game/real/sound/bank.ts");
    const { EDITION } = await import("/src/edition.ts");
    const { SEASON } = await import("/src/game/real/hero-season.ts");
    const maple = EDITION.id === "en", failures = [];
    const check = (v, msg) => { if (!v) failures.push(msg); };
    check(maple === !!SEASON, "wrong edition");
    const at = (x, z, want, y = groundY(x, z)) => {
      const have = groundAt(x, z, y, null);
      check(have === want, [x, z, have, want].join(" "));
    };
    at(-30, -65, "wood");
    at(-30, -68, "wood");
    at(-34, -70, "wood");
    at(-21, -75, "wood");
    at(-35, -68, "sand");
    at(0, -69, "sand");
    at(0, -71.5, "damp");
    at(-20, -8, "paving");
    at(-80, -8, "asphalt");
    at(117, -23.5, "asphalt");
    at(130, -65.55, "asphalt");
    check(groundAt(90, -35, 0, { on: () => true }) === "grass", "lawn");
    at(30, -24.5, "paving");
    for (const [a, b] of STEPS) if (b - a < 4) at((a + b) / 2, -66.65, "paving");
    if (!maple) { at(-129.6, -6, "wood"); at(-127, -6, "wood"); }
    check(!wades(-30, 0.3, -74, 0) && wades(0, -2, -80, 0), "sea depth");
    const { floorAt } = await import("/src/game/real/sound/rooms.ts");
    const floor = (id, x, z, want) => {
      const have = floorAt(id, x, z);
      check(have === want, [id, x, z, have, want].join(" "));
    };
    floor("library", 0, 3, "boards");
    floor("library", 3, 0, "carpet");
    floor("office", 2, -1, "carpet");
    floor("office", 0, 4, maple ? "boards" : "tile");
    floor("sunny-cup", 0, 0, maple ? "boards" : "tile");
    floor("hotel", -5, 3, "carpet");
    floor("gym", -5, 4, "boards");
    floor("the-pier", 0, 0, "boards");
    const shots = [], ctx = { currentTime: 1 };
    const f = new Feet({ ctx, shot(name) { shots.push(name); return 1; } }, maple ? "boot" : "sandal");
    const walk = (down, speed, wet = false, air = null) => {
      ctx.currentTime += 0.3;
      f.update(0.1, { down: s => s || down }, { speed, wet, air, ground: "tile", leaves: 0 });
    };
    walk(false, 0); walk(true, 0);
    check(!shots.length, "standing " + shots);
    walk(false, 2, true); walk(true, 2, true); walk(false, 2, true, 2); walk(true, 2, true);
    check(!shots.length && !f.count, "wet " + shots);
    shots.length = 0;
    walk(false, 2); walk(true, 2); walk(true, 2); walk(false, 2, false, 2); walk(true, 2, false, -2); walk(true, 0);
    check(shots.length === 3 && shots[0].endsWith("-walk") && shots[1] === "push" && shots[2].endsWith("-land"), "contact " + shots);
    thrifty();
    for (const g of GROUNDS) for (const shoe of maple ? ["boot"] : ["sandal", "sneaker"]) for (const gait of ["walk", "run", "land"]) {
      const key = [g, shoe, gait].join("-");
      for (const t of make(key)) check(t.ch[0].every(Number.isFinite) && t.ch[0].some(v => Math.abs(v) > 0.01), key);
    }
    return { edition: EDITION.id, grounds: GROUNDS.length, failures };
  });
  console.log(result);
  if (result.failures.length) process.exitCode = 1;
} finally { await close(); }
