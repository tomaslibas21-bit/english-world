// Mix a busy street on a phone. Compare the desk's count with scheduled sources, filter allocations and retained buffers.
// REAL_PORT=5211 CHROME=/usr/bin/chromium node tools/real/check_sound_load.mjs (sample.config.ts)
import { open } from "./browser.mjs";
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5211}/real-sound.html`, { ready: "window.ready", mobile: true });
try {
  const result = await page.evaluate(async () => {
    const { Ears } = await import("/src/game/real/sound/ears.ts");
    const { Store } = await import("/src/game/real/sound/store.ts");
    const { make, thrifty } = await import("/src/game/real/sound/bank.ts");
    const { NOISY } = await import("/src/game/real/sound/noisy.ts");
    const { SEASON } = await import("/src/game/real/hero-season.ts");
    const { loudness } = await import("/src/game/real/sound/dsp.ts");
    thrifty();
    const ctx = new OfflineAudioContext(2, 48000 * 40, 48000), store = new Store(true, make);
    let filters = 0, peak = 0, most = 0, tried = 0;
    const filter = ctx.createBiquadFilter.bind(ctx), source = ctx.createBufferSource.bind(ctx), ends = new Map();
    ctx.createBiquadFilter = () => { filters++; return filter(); };
    ctx.createBufferSource = () => {
      const s = source(), start = s.start.bind(s), stop = s.stop.bind(s);
      s.start = (...args) => { start(...args); ends.set(s, s.loop ? Infinity : args[0] + s.buffer.duration / s.playbackRate.value); };
      s.stop = t => { stop(t); ends.set(s, Math.min(ends.get(s), t)); };
      return s;
    };
    const ears = new Ears(ctx, ctx.destination, store, true, SEASON ? "boot" : "sneaker"), desk = ears.desk;
    const L = window.walk([15, -14], [{ to: [44, -14], pace: 4.4 }, { to: [15, -14], pace: 4.4 }], { people: [[23,-15],[27,-16],[29,-16],[31,-17],[34,-16],[39,-17]] });
    const cars = [{ x: 23, z: -11, v: 9, model: "taxi" }, { x: 37, z: -6, v: 8, model: "pickup" }];
    for (const [x, loop] of [[22, "bike"], [28, "scooter"], [36, "bike"]]) NOISY.add({ x, z: -12, loop, loud: -20 });
    ears.hear(L[0]);
    store.want("trio", "bike", "scooter", "fry", "carDoor");
    while (!store.done) await new Promise(ok => setTimeout(ok, 20));
    const shot = desk.shot.bind(desk);
    desk.shot = (name, ...args) => { if (name.endsWith("-run")) tried++; return shot(name, ...args); };
    const visits = [], at = (t, fn) => visits.push(ctx.suspend(t).then(() => { try { fn(); } finally { void ctx.resume(); } }));
    for (let i = 1; i < 30 * 36; i++) at(i / 30, () => {
      const t = ctx.currentTime, f = L[i % L.length];
      cars[0].x = -6 + (t * 9) % 70;
      cars[1].x = 65 - (t * 8) % 70;
      ears.hear({ ...f, sea: t, cars, clock: [10, 15], drive: t > 14 && t < 26 ? { v: 9, revs: 0.6, model: "taxi" } : null, down: t > 14 && t < 26 ? null : f.down });
      for (const [s, end] of ends) if (end <= t) ends.delete(s);
      peak = Math.max(peak, ends.size);
      most = Math.max(most, desk.busy);
    });
    at(36, () => ears.hear(null));
    const [b] = await Promise.all([ctx.startRendering(), ...visits]);
    await new Promise(ok => setTimeout(ok, 50));
    const retained = desk.all.filter(q => q.src).length, mix = loudness([b.getChannelData(0), b.getChannelData(1)], ctx.sampleRate);
    return { most, peak, filters, retained, tried, played: ears.feet.count, mix, channels: desk.all.length };
  });
  console.log(result);
  if (result.retained || result.peak > 24 || result.filters > 25 || !result.tried || result.played !== result.tried) process.exitCode = 1;
} finally { await close(); }
