// The last steps, sitting down and getting up again, through Inside at 30 Hz, one picture every 0.2 s.
// CHROME=/usr/bin/chromium REAL_PORT=5211 node tools/real/seat_rows.mjs OUT the-pier [--pc] [--who=man] [--key=emma] [--wide]
import fs from "node:fs";
import { open, save } from "./browser.mjs";
const [out, room, ...flags] = process.argv.slice(2);
const arg = k => flags.find(f => f.startsWith("--" + k + "="))?.split("=")[1];
const tier = flags.includes("--pc") ? "pc" : "phone";
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5211}/real-room.html?room=${room}&tier=${tier}`);
try {
  const keys = await page.evaluate(async () => {
    await S.guests();
    window.Inside = (await import("/src/game/real/rooms/inside.ts")).Inside;
    return Object.keys(S.spec.chairs ?? { 0: null, 1: null });
  });
  for (const who of arg("who") ? [arg("who")] : ["man", "woman"]) {
    await page.evaluate(w => S.hero(w), who);
    for (const key of arg("key") ? [arg("key")] : keys) for (const tall of flags.includes("--wide") ? [false] : [false, true]) {
      const dir = `${out}/${key}-${who}-${tall ? "tall" : "wide"}`;
      fs.mkdirSync(dir, { recursive: true });
      console.log(dir, await page.evaluate(async ({ key, tier, tall }) => {
        const { room: R, renderer: r, me: h, THREE: T } = S;
        const I = new Inside(r, tier, "/real/", h, R.field, { value: 0 });
        Object.assign(I, { room: R, cast: S.talkers, folk: S.folk });
        const actors = R.plan.npcs.filter(n => !["sam", "emma"].includes(n.npc) || n.npc === key).map(n => {
          const root = new T.Group(); root.position.set(n.x, 0, n.z); root.rotation.y = n.rot;
          return { id: n.npc, ch: { root } };
        });
        const reading = R.id === "library", me = new T.Group(), guide = new T.Group();
        const n = R.plan.npcs.find(n => n.npc === key);
        const point = reading ? (await import("/src/game/world/libraryRoom.ts")).LIBRARY_CHAIRS[+key] : null;
        const [x, z] = R.spec.stands?.[key] ?? (point ? [point.approach.x, point.approach.z] : [n.ax, n.az]);
        me.position.set(x, 0, z); me.rotation.y = point ? point.rot + Math.PI : Math.atan2(n.x - x, n.z - z);
        const size = tall ? new T.Vector2(216, 384) : new T.Vector2(384, 216);
        const rig = { yaw: me.rotation.y, pitch: 0.1, mode: "talk" };
        r.setSize(size.x, size.y, false); S.cam.aspect = size.x / size.y; S.cam.updateProjectionMatrix();
        const render = r.render;
        if (reading) {
          const s = await (await import("/src/game/real/games/reading.ts")).readingScene({ r, tier, room: R, hero: h, cast: S.talkers, folk: S.folk, at: "/real/", time: I.time });
          await s.ready;
          I.scenes.set("reading", { id: "reading", s, on: false });
        }
        window.end = () => { I.leave(); I.scenes.get("reading")?.s?.dispose(); I.soft?.dispose(); };
        let peak = 0;
        window.frame = (i, draw) => {
          const on = i > 0 && i <= 84;
          r.render = draw ? render : () => {};
          r.info.reset(); I.time.value += 1 / 30; h.pose = null;
          if (reading && i > 84) me.rotation.y = point.rot;
          if (reading && on) I.play({ id: "reading", now: { chair: +key } }, S.cam, actors, null, null, size, 1 / 30, false);
          else I.draw(R.id, me, rig, actors, on ? { id: key, free: null } : null, guide, null, null, size, 1 / 30, i === -12, 0.1);
          r.render = render;
          if (i === 84 && (!I.chair || I.chair.time !== I.chair.total || (reading && !I.scene.on))) throw Error("not seated");
          if (i === 162 && (I.chair || h.move.chair)) throw Error("not free");
          if (draw) {
            peak = Math.max(peak, r.info.render.triangles);
            return { url: r.domElement.toDataURL("image/jpeg", 0.93), peak, at: h.root.position.toArray(), eye: I.cam.position.toArray() };
          }
        };
        for (let i = -12; i <= 0; i++) frame(i, false);
        return [R.id, S.lit, R.group.children.filter(o => o.name.includes("#seat-")).length];
      }, { key, tier, tall }));
      let peak = 0;
      for (let i = 0; i <= 162; i += 6) {
        const data = await page.evaluate(i => {
          if (i) for (let j = i - 5; j < i; j++) frame(j, false);
          return frame(i, true);
        }, i);
        save(`${dir}/${String(i / 6).padStart(2, "0")}.jpg`, data.url);
        if (flags.includes("--trace")) console.log(i, ...data.at.concat(data.eye).map(v => +v.toFixed(2)));
        peak = data.peak;
      }
      console.log("peak", peak);
      await page.evaluate(() => window.end());
    }
  }
} finally { await close(); }
