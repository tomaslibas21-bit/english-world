// Exercise Game.ts's audio entry/exit calls without running graphics or fetching any course music.
// CHROME=/usr/bin/chromium REAL_PORT=5211 node tools/real/check_sound_modes.mjs (sample.config.ts)
import { open } from "./browser.mjs";
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5211}/real-sound.html`, { ready: "window.ready", mobile: true });
try {
  await page.evaluate(async () => {
    const { audio } = await import("/src/game/audio.ts"), { Sound } = await import("/src/game/real/sound/index.ts");
    Object.assign(window, { audio, sound: new Sound(true, false), unbind: audio.bindGestures() });
  });
  await page.touchscreen.tap(40, 40);
  await page.waitForFunction(() => window.audio.lookPlace());
  const r = await page.evaluate(async () => {
    const { MODE_SAMPLES } = await import("/src/game/soundscape.ts"), { TOWN_SOUNDS } = await import("/src/game/townSounds.ts");
    const { audio: a, sound } = window, ctx = a.context(), make = ctx.createBufferSource.bind(ctx);
    const wait = ms => new Promise(ok => setTimeout(ok, ms)), active = new Set(), failures = [], counts = {};
    ctx.createBufferSource = () => {
      const s = make();
      const start = s.start.bind(s);
      s.start = (...args) => { if (s.loop) active.add(s); start(...args); };
      s.addEventListener("ended", () => active.delete(s));
      return s;
    };
    const { WaveSound } = await import("/src/game/real/surf/sound.ts");
    const surf = new WaveSound();
    const modes = new Set([...Object.keys(MODE_SAMPLES), "surf", "karaoke", "library-reading", "friend-meeting"]);
    a.base = "/no-course/";
    for (const id of modes) {
      const bed = TOWN_SOUNDS.beds?.[id];
      if (bed?.music && !bed.music.local) {
        a.bedFiles.set(a.base + bed.music.file + ".mp3", Promise.resolve(ctx.createBuffer(1, 40 * 8000, 8000)));
      }
      a.bed(id);
      a.bed(null); // leave during decode
      a.bed(id);
      a.bed(id); // another frame must not double it
      const ride = id === "sea" || id === "road";
      if (ride) a.startRideSound(id);
      if (bed || ride) {
        await Promise.allSettled([...a.bedFiles.values()]);
        for (let i = 0; a.rideLoads.size && i < 100; i++) await wait(50);
        if (id === "road") a.roadEngine(23, 1, 0, 2, 0.6);
        if (id === "sea") a.seaEngine(12, 16, 49, 0.5, 0.1, 0.4, true);
        await wait(150);
      }
      if (id === "surf") {
        surf.update(1 / 30, 0.9, 0.6, 0);
        surf.update(1 / 30, 0.9, 0.6, 0);
      }
      counts[id] = active.size;
      const expected = Number(!!bed?.room) + Number(!!bed?.music) + (ride ? 3 : id === "surf" ? 2 : 0);
      if (active.size !== expected) failures.push(id + " expected " + expected + ", got " + active.size);
      if (id === "surf") surf.stop();
      if (ride) {
        a.pauseRideSound(id, true);
        a.stopRideSound(id);
        a.motor(null);
        a.rush("wind", 0);
        a.rush("road", 0);
        a.ambience(false);
      }
      a.bed(null);
      if (active.size) await wait(1100);
      if (a.playingBed || active.size) failures.push(id + " left " + active.size);
    }
    sound.dispose();
    window.unbind();
    await ctx.close();
    return { counts, failures };
  });
  console.log(r);
  if (r.failures.length) process.exitCode = 1;
} finally { await close(); }
