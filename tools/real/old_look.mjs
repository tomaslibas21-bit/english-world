// The same ten cameras and keys in two builds, with the switch off. Serve each build at / on a separate port.
// CHROME=/usr/bin/chromium node tools/real/old_look.mjs es 5312 5320   (or en and the ports of two English builds)
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { open } from "./browser.mjs";

const [edition, ...ports] = process.argv.slice(2);
const save = (edition === "es" ? "puerto-colibri" : "english-world") + "-progress-v1";
const { page, close } = await open("about:blank", { width: 640, height: 360, ready: null });
try {
  await page.addInitScript((save) => {
    sessionStorage.setItem("ew-play-now", "1");
    localStorage.setItem(save, JSON.stringify({
      version: 1, started: 1, sits: {}, phrases: {}, seenIntro: {}, coach: { done: true, run: true, view: true },
      profile: { name: "Test", gender: "f", lookId: "f1", look: { female: true, skin: "#f2d3bd", hair: { style: "long", color: "#5a3a25" }, top: "#2a9d8f", bottom: "#264653" } },
      settings: { v: 6, play: "town", quality: "low", volume: 0, sounds: 0, phoneCalls: false, cameraFollow: true },
      place: { zone: "town", x: 84, z: -14.5, rot: -1.57 },
    }));
    let seed = 1234;
    Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    // Freeze everybody at the first frame, before the screen refresh rate can make a difference.
    let debug;
    Object.defineProperty(window, "__ew", { configurable: true, get: () => debug, set(value) {
      debug = value;
      value?.game?.renderer?.setAnimationLoop(null);
    } });
  }, save);
  let first;
  for (const port of ports) {
    await page.goto("http://localhost:" + port + "/?style=cinematic", { waitUntil: "commit" });
    await page.waitForFunction(() => window.__ew?.game?.initialDrawn);
    const { counts, path, real } = await page.evaluate(() => {
      const q = window.__ew.game, r = q.renderer, counts = [], path = [];
      if (q.zoneId !== "town" || q.cinematic || q.lookWaits) throw Error("not the old town");
      for (const [x, z, yaw] of [[84,-14.5,-1.57],[117,-10,0],[56,-7,3.14],[13,-6,0],[-10,-6,0],
        [-40,-10,1.57],[-58,-8,0],[-87,-10,3.14],[-22,25,1.57],[0,-40,0]]) {
        q.placeOnFoot(x, z, yaw);
        q.rig.applyPose();
        q.rig.cam.updateMatrixWorld();
        q.town.update(q.t, 0, q.rig.cam.position);
        q.farCull();
        r.render(q.scene, q.rig.cam);
        const { calls, triangles } = r.info.render;
        counts.push([calls, triangles]);
      }
      q.placeOnFoot(84, -14.5, -1.57);
      for (const keys of [["w"], ["w","shift"], ["w","a"], ["d"], ["s"], []]) {
        q.keys.clear();
        keys.forEach((k) => q.keys.add(k));
        for (let i = 0; i < 30; i++) {
          q.t += 1 / 60;
          q.updatePlayer(1 / 60, false);
          path.push([...q.player.root.position.toArray(), q.heading]);
        }
      }
      const real = performance.getEntriesByType("resource").map((e) => e.name).filter((u) => /\/real\/|\/cinematic-/.test(u));
      return { counts, path, real };
    });
    console.log(port, JSON.stringify(counts), createHash("sha256").update(JSON.stringify(path)).digest("hex"), path.at(-1));
    assert.deepEqual(real, []);
    assert.ok(counts.every(([c, t]) => c > 0 && t > 0));
    assert.notDeepEqual(path[0], path.at(-1));
    first ??= { counts, path };
    assert.deepEqual(path, first.path);
    assert.deepEqual(counts, first.counts);
  }
} finally { await close(); }
