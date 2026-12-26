// Start in the library with an empty worker cache. Count the sounds ahead of the room and check the first animal calls.
// CHROME=/usr/bin/chromium REAL_PORT=5211 node tools/real/check_sound_start.mjs (sample.config.ts)
import { open } from "./browser.mjs";
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5211}/real-sound.html`, { ready: "window.ready", mobile: true });
try {
  const result = await page.evaluate(async () => {
    const { Ears } = await import("/src/game/real/sound/ears.ts");
    const { Store } = await import("/src/game/real/sound/store.ts");
    const { NOISY } = await import("/src/game/real/sound/noisy.ts");
    const { SEASON } = await import("/src/game/real/hero-season.ts");
    const ctx = new OfflineAudioContext(2, 96000, 48000), store = new Store(true);
    const ears = new Ears(ctx, ctx.destination, store, true, SEASON ? "boot" : "sneaker");
    const room = window.walk([0, 0], [{ stay: 1, room: "library" }], { cars: false })[0];
    const street = window.walk([0, -8], [{ stay: 1 }], { cars: false })[0];
    const started = performance.now(), order = [], work = store.work.bind(store);
    store.work = name => { order.push(name); return work(name); };
    // Same initial effects as Sound.frame. The learner resumes a save indoors.
    store.want("tap", "door", "air", "palms", "carDoor", "swell");
    ears.hear(room);
    let fanMs = 0;
    while (!store.done) {
      await new Promise(ok => setTimeout(ok, 10));
      if (!fanMs && store.get("fan")) fanMs = Math.round(performance.now() - started);
      if (performance.now() - started > 60000) throw Error("worker did not finish");
    }
    const heard = [], shot = ears.desk.shot.bind(ears.desk);
    ears.desk.shot = (name, ...args) => {
      const length = shot(name, ...args);
      if (length && (name === "cat" || name === "wings")) heard.push(name);
      return length;
    };
    for (const call of ["cat", "wings"]) NOISY.add({ call, x: street.x, z: street.z });
    const resume = ctx.suspend(0.5).then(() => { try { ears.hear(street); } finally { void ctx.resume(); } });
    await Promise.all([ctx.startRendering(), resume]);
    const fan = order.indexOf("fan") + 1, walk = order.findIndex(n => n.endsWith("-walk")) + 1;
    store.dispose();
    return { fan, walk, fanMs, heard };
  });
  console.log(result);
  if (!result.fan || result.fan > 5 || !result.walk || result.walk > 5 || result.heard.join() !== "cat,wings") process.exitCode = 1;
} finally { await close(); }
