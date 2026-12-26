// The last steps, sitting down and getting up again, through Inside at 30 Hz, one picture every 0.2 s.
// CHROME=/usr/bin/chromium REAL_PORT=5211 node tools/real/seat_rows.mjs OUT the-pier [--pc] [--who=man] [--key=emma] [--wide] [--skin] [--panel] [--move] [--check]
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
      console.log(dir, await page.evaluate(async ({ key, tier, tall, panel, move }) => {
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
        // Panel sizes from tests/es/talk-face.test.ts. Project the whole
        // learner through the camera the game used for this frame.
        const [width, height, right, bottom] = tall ? [390, 844, 390, 211] : [844, 390, 211, 390];
        const free = panel ? { width, height, picture: { x0: 10, x1: right - 10, y0: 10, y1: bottom - 10 } } : null;
        const size = panel ? new T.Vector2(width / 2, height / 2) : tall ? new T.Vector2(216, 384) : new T.Vector2(384, 216);
        const rig = { yaw: me.rotation.y, pitch: 0.1, mode: "talk" };
        r.setSize(size.x, size.y, false); S.cam.aspect = size.x / size.y; S.cam.updateProjectionMatrix();
        const render = r.render;
        if (reading) {
          const s = await (await import("/src/game/real/games/reading.ts")).readingScene({ r, tier, room: R, hero: h, cast: S.talkers, folk: S.folk, at: "/real/", time: I.time });
          await s.ready;
          I.scenes.set("reading", { id: "reading", s, on: false });
        }
        window.end = () => { window.measure = null; I.leave(); I.scenes.get("reading")?.s?.dispose(); I.soft?.dispose(); };
        let peak = 0, moving = 0, outside = 0;
        window.frame = (i, draw) => {
          const on = i > 0 && i <= 84;
          r.render = draw ? render : () => {};
          r.info.reset(); I.time.value += 1 / 30; h.pose = null;
          if (reading && i > 84) me.rotation.y = point.rot;
          const previous = I.chair, lastEye = I.cam.position.clone();
          if (move && i === 94) me.position.z += 0.045;
          if (reading && on) I.play({ id: "reading", now: { chair: +key } }, S.cam, actors, null, null, size, 1 / 30, false);
          else I.draw(R.id, me, rig, actors, on ? { id: key, free } : null, guide, null, null, size, 1 / 30, i === -12, 0.1);
          r.render = render;
          if (free && !reading && on && I.chair?.time > 0 && I.chair.time < I.chair.total) {
            for (const p of [h.head.clone().add(new T.Vector3(0, 0.19, 0)), ...[12, 13, 20, 21].map(j => h.move.P[j].clone().applyMatrix4(h.root.matrixWorld).setY(0))]) {
              p.project(I.cam);
              const X = (1 + p.x) * width / 2, Y = (1 - p.y) * height / 2;
              if (X < 10 || X > right - 10 || Y < 10 || Y > bottom - 10) throw Error(`under the panel at ${i} (${X}, ${Y})`);
            }
          }
          if (previous && !I.chair && (previous.cut || move)) {
            if (!I.melt.last || lastEye.distanceTo(I.cam.position) > 0.01) throw Error("wrong last frame before the cut");
          }
          if (move && i === 94 && I.chair) throw Error("held the walking controls");
          window.measure?.(i, I.chair);
          if (i === 84 && (!I.chair || I.chair.time !== I.chair.total || (reading && !I.scene.on))) throw Error("not seated");
          if (i === 162 && (I.chair || h.move.chair)) throw Error("not free");
          if (draw) {
            peak = Math.max(peak, r.info.render.triangles);
            if (I.chair && I.chair.time < I.chair.total) moving = Math.max(moving, r.info.render.triangles);
            if (!I.chair) outside = Math.max(outside, r.info.render.triangles);
            return { moving, outside, url: r.domElement.toDataURL("image/jpeg", 0.93), peak, at: h.root.position.toArray(), eye: I.cam.position.toArray() };
          }
        };
        for (let i = -12; i <= 0; i++) frame(i, false);
        return [R.id, S.lit, R.group.children.filter(o => o.name.includes("#seat-")).length];
      }, { key, tier, tall, panel: flags.includes("--panel"), move: flags.includes("--move") }));
      if (flags.includes("--skin") && !tall) await page.evaluate(contacts);
      let peak = 0, moving = 0, outside = 0;
      if (flags.includes("--check")) {
        // Same 30 Hz updates and checks, without saving pictures.
        await page.evaluate(() => { for (let i = 0; i <= 162; i++) frame(i, false); });
      } else for (let i = 0; i <= 162; i += 6) {
        const data = await page.evaluate(i => {
          if (i) for (let j = i - 5; j < i; j++) frame(j, false);
          return frame(i, true);
        }, i);
        save(`${dir}/${String(i / 6).padStart(2, "0")}.jpg`, data.url);
        if (flags.includes("--trace")) console.log(i, ...data.at.concat(data.eye).map(v => +v.toFixed(2)));
        peak = data.peak; moving = data.moving; outside = data.outside;
      }
      if (peak) console.log("peak", peak, "moving", moving, "walking", outside);
      const hits = await page.evaluate(() => window.measure?.());
      if (hits) {
        console.log("contacts (mm)", JSON.stringify(hits));
        if (Object.keys(hits).length) process.exitCode = 1;
      }
      await page.evaluate(() => window.end());
    }
  }
} finally { await close(); }

// Check the visible skin and clothes, including the fingers and the hem,
// against the hard surfaces in furniture.ts. Coordinates are chair-local.
function contacts() {
  const { me, room, THREE } = S;
  const p = new THREE.Vector3(), parts = [];
  me.root.traverseVisible(o => {
    if (!o.isSkinnedMesh) return;
    const g = o.geometry, a = g.attributes.position;
    const indices = g.index ? new Set(g.index.array) : Array.from({ length: a.count }, (_, i) => i);
    const lower = [...indices].filter(i => a.getY(i) < 1.43);
    if (lower.length) parts.push({ o, a, lower });
  });
  const pier = room.id === "the-pier", hits = {};
  window.measure = (frame, pose) => {
    if (!pose) return hits;
    const [x0, z0, angle, H] = pose.chair, motion = pose.parts[0]?.position, si = Math.sin(angle), co = Math.cos(angle);
    let bone = "", point;
    const hit = (where, d) => {
      const mm = Math.round(d * 1000);
      if (mm < (hits[where]?.mm ?? 0)) hits[where] = { frame, mm, bone, at: point.toArray().map(x => Math.round(1000 * x)) };
    };
    me.root.updateMatrixWorld(true);
    for (const { o, a, lower } of parts) for (const i of lower) {
      o.applyBoneTransform(i, p.fromBufferAttribute(a, i)).applyMatrix4(o.matrixWorld);
      const y = p.y;
      if (y > 0.88 && room.id !== "office") continue;
      point = p;
      bone = o.skeleton.bones[o.geometry.attributes.skinIndex.getX(i)]?.name;
      if (room.id === "office" && y < 2) {
        const x = p.x - 8.02, z = p.z + 3.36, along = -x * Math.sin(0.1) - z * Math.cos(0.1);
        hit("door", Math.hypot(x * Math.cos(0.1) - z * Math.sin(0.1), Math.max(0, -along, along - 0.95)) - 0.026);
      }
      if (y > 0.88) continue;
      const X = p.x - x0 - (motion?.x ?? 0), Z = p.z - z0 - (motion?.z ?? 0);
      const r = Math.abs(X * co - Z * si), z = X * si + Z * co;
      if (pose.reading) {
        // The sofa's soft front curls down. Above z=.34 all eight
        // rows in shapes.soft lie below y=.44 - .4*(z-.34).
        if (r < 0.36 && y >= 0.12 && z > -0.5) hit("cushion", Math.max(z - (y < 0.32 ? 0.43 : 0.396), y - 0.44 + 0.4 * Math.max(0, z - 0.34)));
        if (r < 0.53 && z > -0.39 && z < 0.43 && y > 0.14 && y < 0.61) hit("arm", 0.36 - r);
        continue;
      }
      if (y > (pier ? 0.736 : 0.722) && y < (pier ? 0.77 : 0.76)) hit("table", pier ? Math.hypot(p.x, p.z + 3.5) - 0.74 : Math.max(Math.abs(p.x - 8.6) - 1.25, Math.abs(p.z + 5.7) - 0.5));
      if (z > 0.07 && z < 0.25 && r < 0.27 && y < H + 0.23) {
        const u = Math.min(1, y / H), v = Math.max(0, (y - H) / 0.232);
        hit("leg", Math.hypot(r - (0.222 - 0.019 * u + 0.043 * v), z - (0.212 - 0.042 * u - 0.078 * v * v)) - 0.015);
      }
      if (r < 0.219 && Math.abs(z) < 0.2 && y > H - 0.027) hit("board", y - H - 0.004);
      if (y >= H + 0.19 && r < 0.31 && r > 0.21 && z > -0.16 && z < 0.115) hit("rail", Math.hypot(r - 0.248, y - H - 0.254 + 0.245 * z) - 0.015);
      if (r < 0.2 && y >= H + 0.09 && y <= H + 0.336) hit("back", z + 0.25 - 0.055 * (r / 0.205) ** 2);
    }
    return hits;
  };
}
