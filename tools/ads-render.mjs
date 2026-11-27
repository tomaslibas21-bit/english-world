// WORLD_PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs WORLD_TEST_URL=http://127.0.0.1:5188/
// node tools/ads-render.mjs [--views=/path/to/additional-views.json]
import { execFileSync } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { adsPage, launchAdsBrowser } from "./ads-browser.mjs";

const ads = JSON.parse(await readFile(new URL("../src/content/ads/ads-mh.json", import.meta.url), "utf8"));
const views = {
  "harbor-surf": { eye: [-94.5, 3.0, -72], look: [-99.5, 1.4, -66.3] },
  airport: { eye: [118.5, 9, 12.5], look: [151, 5.2, -7] },
  hotel: { zone: "hotel", eye: [4.4, 2.25, 1.1], look: [0.1, 1.15, -4.6] },
  museum: { film: true },
  lighthouse: { eye: [74, 5.8, -72], look: [103, 3.2, -87] },
  library: { zone: "library", eye: [-1.6, 2.3, 1.6], look: [3.25, 1.2, -0.85] },
  pier: { eye: [3.6, 3.8, -69.7], look: [-6.6, 0.6, -74.2] },
};
const viewsFile = process.argv.find((arg) => arg.startsWith("--views="))?.slice("--views=".length);
if (viewsFile) Object.assign(views, JSON.parse(await readFile(viewsFile, "utf8")));
const out = new URL("../public/ads/pictures/", import.meta.url);
await mkdir(out, { recursive: true });
const sharp = await import("sharp").then((module) => module.default).catch(() => undefined);
const browser = await launchAdsBrowser();
let missing = false;
try {
  const { page } = await adsPage(browser, 1024, 1024);
  await page.addStyleTag({ content: "#root > :not(.stage), #app > :not(.stage), .hud, .tag-layer, .convo, .overlay, .ad-overlay, .toasts { visibility: hidden !important } .stage { visibility: visible !important }" });
  for (const ad of ads.filter(({ picture }) => picture.kind === "render")) {
    const ref = ad.picture.ref;
    const rendered = await page.evaluate(async ({ view, ref }) => {
      const { game } = window.__ew;
      const { renderer, rig } = game;
      if (view?.film) {
        const cinema = new URL("src/game/cinema/", document.baseURI);
        const [{ HarborFilm }, { exposure }] = await Promise.all([
          import(new URL("film.ts", cinema).href), import(new URL("program.ts", cinema).href),
        ]);
        const film = new HarborFilm();
        renderer.setAnimationLoop(null);
        const { time, shot } = exposure(19, false);
        film.pose(time, shot, 0);
        film.frame(1, false);
        renderer.render(film.scene, film.camera);
        window.__adsFilm = film;
        return true;
      }
      const viewOfPlace = () => {
        const door = game.doors.find((door) => door.loc === ref);
        if (!door) return undefined;
        const nx = door.outX - door.x, nz = door.outZ - door.z;
        const length = Math.hypot(nx, nz) || 1;
        return { eye: [door.outX + nx / length * 12, 5.4, door.outZ + nz / length * 12], look: [door.x, 2.4, door.z] };
      };
      const shot = view ?? viewOfPlace();
      if (!shot) return false;
      const { zone = "town", eye, look } = shot;
      game.enterZone(zone, { x: eye[0], z: eye[2], rot: Math.atan2(look[0] - eye[0], look[2] - eye[2]) }, true);
      if (game.zoneId !== zone) return false;
      if (ref === "lighthouse") await game.loadIsland();
      renderer.setAnimationLoop(null);
      game.player.root.visible = false;
      rig.cam.clearViewOffset();
      rig.cam.position.set(...eye);
      rig.cam.fov = 42;
      rig.cam.updateProjectionMatrix();
      rig.cam.lookAt(...look);
      game.updateViewLights();
      game.drawTown();
      return true;
    }, { view: views[ref], ref });
    if (!rendered) {
      console.error(`${ad.id}: could not frame “${ref}”. Check that the location is enabled or add a view with --views.`);
      missing = true;
      continue;
    }
    const png = await page.locator(".stage canvas").screenshot();
    const file = new URL(`${ad.id}.webp`, out);
    if (sharp) await sharp(png).resize(1024, 1024).webp({ quality: 86 }).toFile(resolve(decodeURIComponent(file.pathname)));
    else execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", "pipe:0", "-vf", "scale=1024:1024", "-c:v", "libwebp", "-quality", "86", decodeURIComponent(file.pathname)], { input: png });
    console.log(`${ad.id} → ${file.pathname}`);
    await page.evaluate(() => {
      const { game } = window.__ew;
      window.__adsFilm?.dispose();
      delete window.__adsFilm;
      game.player.root.visible = true;
      game.renderer.setAnimationLoop(game.loop);
    });
  }
} finally {
  await browser.close();
}
if (missing) process.exitCode = 1;
