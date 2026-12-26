// Take one phone through every room in sequence. Check which sources survive a change of place.
// REAL_PORT=5211 CHROME=/usr/bin/chromium node tools/real/check_sound.mjs (sample.config.ts)
import { open } from "./browser.mjs";
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5211}/real-sound.html`, { ready: "window.ready", mobile: true });
try {
  const result = await page.evaluate(async () => {
    const { Ears } = await import("/src/game/real/sound/ears.ts");
    const { PLANS } = await import("/src/game/real/rooms/room.ts");
    const rooms = Object.keys(PLANS), failures = [];
    // One short stand-in per sound. Keep the actual mixer, audio clock, filters, room echoes and source lifetimes.
    const ctx = new OfflineAudioContext(2, 48000 * (rooms.length * 6 + 45), 48000);
    const buf = ctx.createBuffer(1, 12000, 48000);
    const store = { want() {}, first() {}, drop() {}, get: () => ({ bufs: [buf], last: -1 }) };
    const ears = new Ears(ctx, ctx.destination, store, true, "sneaker"), desk = ears.desk;
    const town = window.walk([30, -30], [{ stay: 1 }], { cars: false })[0];
    const visits = [], at = (t, f) => visits.push(ctx.suspend(t).then(() => { try { f(); } finally { void ctx.resume(); } }));
    let most = 0, t = 0;
    for (const id of rooms) {
      const room = window.walk([0, 0], [{ stay: 1, room: id }], { cars: false })[0];
      at(++t, () => {
        ears.hear(room);
        if (!desk.all.some(q => q.key && q.way === "room")) failures.push(id + " silent");
      });
      at(++t, () => ears.hear(town));
      t += 4;
      at(t, () => {
        ears.hear(town);
        most = Math.max(most, desk.busy);
        const left = [...desk.loops.keys()].filter(k => /^(hum |talk|wireless)/.test(k));
        if (left.length) failures.push(id + " left " + left);
      });
    }
    at(++t, () => ears.hear({ ...town, where: "cave" }));
    at(++t, () => { if (desk.busy) failures.push("town in cave: " + [...desk.loops.keys()]); });
    at(++t, () => ears.hear(null));
    at(++t, () => { if (desk.busy) failures.push("busy after hush"); });
    const noon = { ...town, x: 46, z: -41, clock: [12, 0] };
    const get = store.get;
    let bells = 0;
    store.get = name => { if (name === "bell") bells++; return get(name); };
    at(++t, () => ears.hear(noon));
    at(++t, () => ears.hear(null));
    t += 30;
    at(t, () => {
      ears.hear(noon);
      if (bells) failures.push("late strokes after talk: " + bells);
    });
    at(++t, () => ears.hear(null));
    await Promise.all([ctx.startRendering(), ...visits]);
    return { rooms: rooms.length, most, failures };
  });
  console.log(result);
  if (result.failures.length) process.exitCode = 1;
} finally { await close(); }
